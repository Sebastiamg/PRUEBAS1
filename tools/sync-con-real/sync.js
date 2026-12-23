#!/usr/bin/env node
/*
  Trae a este proyecto (clon con Vite) los cambios nuevos del proyecto real (Vue CLI/webpack).

  Los dos repositorios NO comparten historial de git, asi que no sirve `git merge`. Se hace una fusion de 3 vias
  archivo por archivo con `git merge-file`:
      base   = el archivo del real en la ultima revision sincronizada (--base)
      ours   = el archivo de este proyecto (puede tener adaptaciones a Vite)
      theirs = el archivo del real en la revision nueva (--theirs)

  Uso:
    node tools/sync-con-real/sync.js --real <ruta-del-repo-real> --base <rev> --theirs <rev> [--aplicar] [--excluir .github,otra/ruta]   (por defecto excluye .github, vue.config.js, babel.config.js, postcss.config.js y public/index.html)

  Sin --aplicar solo informa (simulacion). Despues de aplicar:
    1. node tools/vite-compat-check/check.js          (detecta codigo solo de webpack que llego del real)
    2. node tools/vite-compat-check/barrido-dev.js    (con `npm run dev:vite` levantado: todos los modulos deben dar 200)
    3. Resolver a mano los archivos que el informe marque como CONFLICTO (no se escribe nada en ellos). Una forma rapida:
       git merge-file -p --ours -L este -L base -L real <nuestro> <base> <real>  (toma nuestro lado en los conflictos y fusiona lo demas)
       y despues repasar el hueco a mano; si el real rehizo el archivo entero, tomar su version y pasar check.js.
    3b. Si el real cambio vue.config.js (por ejemplo productionSourceMap) o public/index.html, trasladar el efecto a vite.config.mjs o
       a index.html a mano: esos archivos no se copian.
    4. Anotar la nueva revision sincronizada (--theirs) en MIGRACION-VITE.md, seccion "Sincronizacion con el real".

  Que hace con cada archivo que cambio en el real entre --base y --theirs:
    copiar    : aqui no existe, o es identico a la base (sin cambios propios) -> se copia la version del real.
    iguales   : ya es igual a la version del real.
    fusion    : cambios en los dos lados que no se pisan -> se fusionan.
    conflicto : cambios que se pisan -> NO se toca; hay que resolverlo a mano.
    borrar    : el real lo elimino y aqui sigue; solo se informa, nunca se borra.
  Respeta el fin de linea (CRLF/LF) que ya tenia cada archivo de este proyecto.
*/
const fs = require('fs')
const path = require('path')
const cp = require('child_process')
const os = require('os')

const arg = (n) => { const i = process.argv.indexOf('--' + n); return i > -1 ? process.argv[i + 1] : null }
const REAL = arg('real')
const BASE = arg('base')
const THEIRS = arg('theirs')
const APLICAR = process.argv.includes('--aplicar')
// Por defecto no se copia lo que es del despliegue del real (.github) ni lo propio de Vue CLI, que este clon ya no tiene desde E8.
const EXCLUIR = (arg('excluir') || '.github,vue.config.js,babel.config.js,postcss.config.js,public/index.html').split(',').filter(Boolean)
if (!REAL || !BASE || !THEIRS) { console.error('Faltan --real, --base y --theirs. Ver el encabezado del archivo.'); process.exit(2) }
const raiz = process.cwd() + path.sep

const git = (args) => cp.execFileSync('git', ['-C', REAL].concat(args), { maxBuffer: 1 << 29, stdio: ['ignore', 'pipe', 'ignore'] })
const show = (rev, f) => { try { return git(['show', rev + ':' + f]) } catch (e) { return null } }
const norm = (b) => b.toString('latin1').replace(/\r\n/g, '\n')
const esCrlf = (b) => { const s = b.toString('latin1'); return (s.match(/\r\n/g) || []).length > (s.match(/(?<!\r)\n/g) || []).length }

const cambios = git(['diff', '--name-status', BASE, THEIRS]).toString().split(/\r?\n/).filter(Boolean).map((l) => l.split('\t'))
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sync-real-'))
const res = { copiar: [], iguales: [], fusion: [], conflicto: [], borrar: [], excluidos: [] }

for (const [st, f] of cambios) {
  if (EXCLUIR.some((x) => f === x || f.startsWith(x.replace(/\/?$/, '/')))) { res.excluidos.push(f); continue }
  const destino = path.join(raiz, f)
  const existe = fs.existsSync(destino)
  if (st[0] === 'D') { existe ? res.borrar.push(f) : res.iguales.push(f); continue }
  const th = show(THEIRS, f)
  const ba = show(BASE, f)
  if (!existe) { res.copiar.push(f); if (APLICAR) { fs.mkdirSync(path.dirname(destino), { recursive: true }); fs.writeFileSync(destino, th) } continue }
  const ours = fs.readFileSync(destino)
  if (norm(ours) === norm(th)) { res.iguales.push(f); continue }
  if (!ba || norm(ours) === norm(ba) || th.includes(0)) { res.copiar.push(f); if (APLICAR) fs.writeFileSync(destino, th); continue }
  fs.writeFileSync(path.join(tmp, 'o'), norm(ours), 'latin1')
  fs.writeFileSync(path.join(tmp, 'b'), norm(ba), 'latin1')
  fs.writeFileSync(path.join(tmp, 't'), norm(th), 'latin1')
  const r = cp.spawnSync('git', ['merge-file', '-p', '-L', 'este-proyecto', '-L', 'base', '-L', 'real', path.join(tmp, 'o'), path.join(tmp, 'b'), path.join(tmp, 't')], { maxBuffer: 1 << 29 })
  if (r.status === 0) {
    res.fusion.push(f)
    if (APLICAR) { let o = r.stdout.toString('latin1'); if (esCrlf(ours)) o = o.replace(/\n/g, '\r\n'); fs.writeFileSync(destino, o, 'latin1') }
  } else res.conflicto.push(f + ' (' + r.status + ' conflicto(s))')
}
fs.rmSync(tmp, { recursive: true, force: true })

console.log((APLICAR ? 'APLICADO' : 'SIMULACION') + ' | real ' + BASE + ' -> ' + THEIRS + ' | ' + cambios.length + ' archivos cambiaron en el real')
for (const k of ['copiar', 'fusion', 'conflicto', 'iguales', 'borrar', 'excluidos']) {
  console.log('== ' + k + ': ' + res[k].length)
  if (k !== 'iguales') res[k].forEach((x) => console.log('   ' + x))
}
process.exit(res.conflicto.length ? 1 : 0)
