#!/usr/bin/env node
/*
  Revision de compatibilidad con Vite del codigo de src/ (MIGRACION-VITE.md, "Cambios de codigo para Vite (E3)").

  Sirve para dos cosas:
    1. Despues de traer cambios del proyecto real (que todavia usa Vue CLI/webpack), detectar el codigo
       que solo funciona con webpack antes de abrir la aplicacion.
    2. Antes de migrar el proyecto real a Vite, ver todo lo que hay que adaptar.

  Uso (desde la raiz del proyecto):   node tools/vite-compat-check/check.js [carpeta]   (por defecto: src)
  Sale con codigo 1 si hay hallazgos BLOQUEANTES. No modifica ningun archivo ni construye el proyecto.

  Hallazgos BLOQUEANTES (rompen el build o la ejecucion con Vite):
    require        require('...') en .js/.vue (no existe en el navegador con Vite). Imagenes -> import; modulos -> import.
    ctx            require.context / require.ensure / import.meta.webpackContext (API de webpack).
    loader         require('script-loader!x'): sintaxis de loader de webpack.
    nodo           import de modulos de Node (http, path, fs...) sin uso real: rompen el build.
    img-vacia      <img src=""> o srcset="": @vitejs/plugin-vue2 los convierte en require("") y falla al renderizar.
    plantilla-html <template lang="html">: el plugin busca un preprocesador "html"; usar <template>.
    import-no-res  import relativo o con @/ que no resuelve a un archivo.
    paquete        paquete importado que no esta en package.json ni en node_modules.
  Hallazgos a REVISAR (no bloquean):
    import-var     import() con una variable o plantilla: Vite no la resuelve igual que webpack.
    ~scss          @import "~paquete" en SCSS (lo cubre el alias de vite.config.mjs).
*/
const fs = require('fs')
const path = require('path')

const raiz = process.cwd()
const carpeta = process.argv[2] || 'src'
let compiler = null
try { compiler = require(path.join(raiz, 'node_modules', 'vue-template-compiler')) } catch (e) { /* sin SFC: se revisa el archivo completo */ }
const pkg = JSON.parse(fs.readFileSync(path.join(raiz, 'package.json'), 'utf8'))
const declarados = Object.assign({}, pkg.dependencies, pkg.devDependencies)
const modulosNode = new Set(['http', 'https', 'path', 'fs', 'os', 'url', 'util', 'stream', 'zlib', 'child_process', 'net', 'tls', 'crypto'])
const extensiones = ['', '.js', '.vue', '.json', '.css', '.scss', '/index.js', '/index.vue']

function listar(dir, acc) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) listar(p, acc)
    else if (/\.(vue|js)$/.test(e.name)) acc.push(p)
  }
  return acc
}
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1')
const existe = (base) => extensiones.some((x) => { try { return fs.statSync(base + x).isFile() } catch (e) { return false } })

const hallazgos = []
const anota = (tipo, bloqueante, archivo, detalle) => hallazgos.push({ tipo, bloqueante, archivo: path.relative(raiz, archivo).replace(/\\/g, '/'), detalle })

for (const archivo of listar(path.join(raiz, carpeta), [])) {
  const bruto = fs.readFileSync(archivo, 'utf8')
  let script = bruto
  let plantilla = ''
  if (archivo.endsWith('.vue') && compiler) {
    const sfc = compiler.parseComponent(bruto)
    script = sfc.script ? sfc.script.content : ''
    plantilla = sfc.template ? sfc.template.content : ''
    if (/<template[^>]*\blang=["']html["']/.test(bruto)) anota('plantilla-html', true, archivo, '<template lang="html">')
    for (const st of sfc.styles || []) {
      if (/@import\s+(url\()?["']~/.test(st.content)) anota('~scss', false, archivo, '@import con ~')
    }
  }
  const codigo = sinComentarios(script)
  const plant = plantilla.replace(/<!--[\s\S]*?-->/g, '')

  if (/(^|[^.\w$])require\s*\(/.test(codigo)) {
    const m = codigo.match(/(^|[^.\w$])require\s*\(\s*['"`]([^'"`)]*)/)
    anota(m && /\w+!/.test(m[2]) ? 'loader' : 'require', true, archivo, m ? "require('" + m[2] + "')" : 'require(...)')
  }
  if (/\brequire\.(context|ensure)\b|import\.meta\.webpackContext/.test(codigo)) anota('ctx', true, archivo, 'require.context/ensure')
  if (/:?(src|srcset)=["']\s*require\(/.test(plant)) anota('require', true, archivo, 'require(...) en la plantilla')
  if (/<img\b[^>]*\s(src|srcset)=(""|'')/.test(plant)) anota('img-vacia', true, archivo, '<img src="" / srcset="">')

  const re = /(?:^|[\s;])import\s+(?:[^'"\n;]*?\s+from\s+)?['"]([^'"]+)['"]|import\(\s*(['"`])([^'"`]+)\2\s*\)|import\(\s*([^'"`\s)][^)]*)\)/gm
  let m
  while ((m = re.exec(codigo))) {
    if (m[4]) { anota('import-var', false, archivo, 'import(' + m[4].trim().slice(0, 50) + ')'); continue }
    const spec = m[1] || m[3]
    if (!spec) continue
    if (/\$\{/.test(spec)) { anota('import-var', false, archivo, 'import con plantilla: ' + spec.slice(0, 50)); continue }
    if (spec.startsWith('.') || spec.startsWith('@/')) {
      const base = spec.startsWith('@/') ? path.join(raiz, 'src', spec.slice(2)) : path.resolve(path.dirname(archivo), spec)
      if (!existe(base)) anota('import-no-res', true, archivo, spec)
    } else if (!spec.startsWith('~') && !spec.startsWith('/') && !spec.startsWith('data:')) {
      const nombre = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]
      if (modulosNode.has(nombre)) anota('nodo', true, archivo, "import de '" + nombre + "'")
      else if (!declarados[nombre] && !fs.existsSync(path.join(raiz, 'node_modules', nombre))) anota('paquete', true, archivo, nombre)
    }
  }
}

const bloqueantes = hallazgos.filter((h) => h.bloqueante)
const revisar = hallazgos.filter((h) => !h.bloqueante)
const porTipo = {}
hallazgos.forEach((h) => { porTipo[h.tipo] = (porTipo[h.tipo] || 0) + 1 })
console.log('Revision de compatibilidad con Vite sobre ' + carpeta + '/')
console.log('Bloqueantes: ' + bloqueantes.length + ' | A revisar: ' + revisar.length + (hallazgos.length ? '  ' + JSON.stringify(porTipo) : ''))
bloqueantes.forEach((h) => console.log('  BLOQUEANTE [' + h.tipo + '] ' + h.archivo + ' -> ' + h.detalle))
revisar.forEach((h) => console.log('  revisar    [' + h.tipo + '] ' + h.archivo + ' -> ' + h.detalle))
process.exit(bloqueantes.length ? 1 : 0)
