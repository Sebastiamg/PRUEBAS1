#!/usr/bin/env node
/*
  Extrae del `chunk-common*.css` de un build de Vue CLI las reglas CSS "globales" (sin `scoped`) y las devuelve en forma
  de codigo fuente, listas para guardar en src/assets/css/compat-vue-cli.css.

  Por que existe (MIGRACION-VITE.md, "Alcance de los estilos globales"): Vue CLI junta el CSS sin `scoped` de los
  componentes compartidos en un archivo comun que se aplica a toda la aplicacion; Vite lo reparte por pantalla y solo
  lo carga con la pantalla que lo define. Una pantalla que usa una clase generica, un id o una clase de Vuesax
  (.alto, .tabla, #botonreporte, .vs-table...) sin definirla se ve distinta con Vite.

  Que reglas toma: las de chunk-common que no llevan [data-v-...] y cuyo selector solo usa
    - elementos HTML (sin clases ni ids), o
    - clases/ids de Vuesax y del tema (vs-, vx-, con-vs, vuesax, v-select, theme-dark...), o
    - clases/ids que aparecen en 2 o mas archivos de src/ (plantilla o script).
  Las reglas con una clase o id que solo existe en un componente (.pe-header, .cj-panel) se dejan fuera: solo se ven
  donde ese componente esta. El CSS de librerias (quill, katex, flatpickr...) tampoco entra: se importa en main.js.
  Si una regla usa una animacion, se copia tambien su @keyframes.

  Uso:  node tools/vite-compat-check/css-global-vuecli.js <ruta/a/chunk-common.css> [carpeta-src] > salida.css
        (desde la raiz del proyecto; requiere `postcss` y `vue-template-compiler`, que estan en node_modules)
*/
const fs = require('fs')
const path = require('path')
const postcss = require('postcss')
const compiler = require('vue-template-compiler')

const archivo = process.argv[2]
const carpetaSrc = process.argv[3] || 'src'
if (!archivo) { console.error('Falta la ruta a chunk-common.css'); process.exit(2) }

const FRAMEWORK = /^(vs|vx|con-vs|vuesax|v-select|vs__|vs--|theme-dark|vuexy)(?![a-z])/
const prefijoDir = /\[dir(=(ltr|rtl))?\]\s*/g

// Texto de plantilla + script de cada archivo de src (para contar en cuantos archivos aparece cada clase o id)
const textos = []
;(function listar(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name)
    if (e.isDirectory()) listar(p)
    else if (/\.(vue|js)$/.test(e.name)) {
      let t = fs.readFileSync(p, 'utf8')
      if (e.name.endsWith('.vue')) { const s = compiler.parseComponent(t); t = (s.template ? s.template.content : '') + '\n' + (s.script ? s.script.content : '') }
      textos.push(t)
    }
  }
})(carpetaSrc)
const cache = new Map()
const usos = (tok) => {
  if (cache.has(tok)) return cache.get(tok)
  const re = new RegExp('(?<![\\w-])' + tok.replace(/[-]/g, '\\-') + '(?![\\w-])')
  let n = 0
  for (const t of textos) if (re.test(t)) n++
  cache.set(tok, n)
  return n
}
const esGlobal = (selector) => {
  const sinPseudos = selector.replace(/\[[^\]]*\]/g, ' ').replace(/::?[\w-]+(\([^)]*\))?/g, ' ')
  const tokens = [...sinPseudos.matchAll(/[.#](-?[_a-zA-Z][\w-]*)/g)].map((m) => m[1])
  if (!tokens.length) return true // solo elementos
  return tokens.every((t) => FRAMEWORK.test(t) || usos(t) >= 2)
}

const raiz = postcss.parse(fs.readFileSync(archivo, 'utf8'))
const keyframes = new Map()
raiz.walkAtRules(/keyframes$/, (a) => keyframes.set(a.params, a))
const animaciones = new Set()
const salida = []
let totales = 0
let incluidas = 0
raiz.walkRules((r) => {
  if (/\[data-v-/.test(r.selector)) return
  const enAt = r.parent && r.parent.type === 'atrule'
  if (enAt && !/^(media|supports)$/.test(r.parent.name)) return
  const sels = r.selectors.filter((s) => !/^\[dir=rtl\]/.test(s)) // lo regenera postcss-rtl desde [dir=ltr]/[dir]
  if (!sels.length) return
  totales++
  const limpios = [...new Set(sels.map((s) => s.replace(prefijoDir, '').trim()))]
  if (!limpios.some(esGlobal)) return
  const decl = r.nodes.filter((d) => d.type === 'decl' && !/^-(webkit|moz|ms|o)-/.test(d.prop) && !/-(webkit|moz)-(fit-content|box|flex)/.test(d.value))
  if (!decl.length) return
  decl.forEach((d) => { if (/^animation(-name)?$/.test(d.prop)) d.value.split(/[\s,]+/).forEach((v) => keyframes.has(v) && animaciones.add(v)) })
  incluidas++
  const cuerpo = decl.map((d) => '    ' + d.prop + ': ' + d.value + (d.important ? ' !important' : '') + ';').join('\n')
  const regla = limpios.join(', ') + ' {\n' + cuerpo + '\n}'
  salida.push(enAt ? '@' + r.parent.name + ' ' + r.parent.params + ' {\n' + regla.replace(/^/gm, '  ') + '\n}' : regla)
})
animaciones.forEach((n) => {
  const a = keyframes.get(n)
  const pasos = []
  a.walkRules((p) => pasos.push('  ' + p.selector + ' {\n' + p.nodes.filter((d) => d.type === 'decl' && !/^-(webkit|moz|ms|o)-/.test(d.prop)).map((d) => '    ' + d.prop + ': ' + d.value + ';').join('\n') + '\n  }'))
  salida.push('@keyframes ' + n + ' {\n' + pasos.join('\n') + '\n}')
})
console.error('Reglas sin scoped en chunk-common: ' + totales + ' | globales incluidas: ' + incluidas + ' | @keyframes: ' + animaciones.size)
console.log(salida.join('\n'))
