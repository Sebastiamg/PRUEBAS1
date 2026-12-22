#!/usr/bin/env node
/*
  Pide al servidor de desarrollo de Vite (`npm run dev:vite`) cada archivo .vue y .js de src/ y comprueba que Vite
  los transforma sin error (HTTP 200). Detecta errores de sintaxis, imports que no resuelven y SCSS/CSS rotos
  sin abrir el navegador. No sustituye a las pruebas en navegador: no ejecuta los modulos.

  Uso:  node tools/vite-compat-check/barrido-dev.js [url-base] [carpeta]
        por defecto: http://localhost:8080  src
  Sale con codigo 1 si algun modulo no da 200. Resultado de referencia (22-dic-2026): 1760 de 1760 en ~94 s.
*/
const fs = require('fs')
const path = require('path')

const base = (process.argv[2] || 'http://localhost:8080').replace(/\/$/, '')
const carpeta = process.argv[3] || 'src'
const archivos = []
;(function listar(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.posix.join(d.replace(/\\/g, '/'), e.name)
    if (e.isDirectory()) listar(p)
    else if (/\.(vue|js)$/.test(e.name)) archivos.push(p)
  }
})(carpeta)

let i = 0
let ok = 0
const mal = []
async function trabajador() {
  while (i < archivos.length) {
    const f = archivos[i++]
    try {
      const r = await fetch(base + '/' + f.split('/').map(encodeURIComponent).join('/'))
      if (r.status === 200) { await r.text(); ok++ } else mal.push(r.status + ' ' + f)
    } catch (e) { mal.push('SIN RESPUESTA ' + f + ' (' + e.message + ')') }
  }
}
const t0 = Date.now()
Promise.all(Array.from({ length: 6 }, trabajador)).then(() => {
  console.log('Modulos transformados por Vite: ' + ok + ' de ' + archivos.length + ' en ' + Math.round((Date.now() - t0) / 1000) + ' s')
  mal.forEach((m) => console.log('  FALLA ' + m))
  process.exit(mal.length ? 1 : 0)
})
