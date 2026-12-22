#!/usr/bin/env node
/*
  Extrae del `chunk-common*.css` de un build de Vue CLI las reglas sin `scoped` de las clases genericas que muchas
  pantallas usan sin definir (.alto, .tabla, .label_inputs...) y las devuelve en forma de codigo fuente (sin el
  prefijo [dir] que agrega postcss-rtl), listas para pegar en src/assets/css/compat-vue-cli.css.

  Por que existe (MIGRACION-VITE.md, "Alcance de los estilos globales"): Vue CLI junta el CSS sin `scoped` de los
  componentes compartidos en un archivo comun que se aplica a toda la aplicacion; Vite carga ese CSS solo al abrir
  la pantalla que lo define. Las pantallas que usan la clase sin definirla se ven distinto.

  Uso:  node tools/vite-compat-check/css-global-vuecli.js <ruta/a/chunk-common.css> [clase1,clase2,...] > salida.css
  Las clases por defecto son las de la lista documentada. Requiere `postcss` (esta en la raiz del proyecto).
*/
const fs = require('fs')
const postcss = require('postcss')

const archivo = process.argv[2]
if (!archivo) { console.error('Falta la ruta a chunk-common.css'); process.exit(2) }
const clases = (process.argv[3] || 'tabla,tabla1,tabla2,enlace,disabled-link,borde-unidad,alto,loading-spinner,informacionformhijo2,letra2,asig-select,label_inputs,text,button-7,no-print,mi-clase-de-tabla').split(',')
const esc = (c) => c.replace(/[-]/g, '\\-')
const usaClase = new RegExp('\\.(' + clases.map(esc).join('|') + ')(?![\\w-])')

const prefijoDir = /\[dir(=(ltr|rtl))?\]\s*/g
const salida = []
postcss.parse(fs.readFileSync(archivo, 'utf8')).walkRules((r) => {
  if (/\[data-v-/.test(r.selector) || !usaClase.test(r.selector)) return
  const enMedia = r.parent && r.parent.type === 'atrule'
  if (enMedia && !/^(media|supports)$/.test(r.parent.name)) return // keyframes y similares
  // [dir=rtl] .x {...} lo regenera postcss-rtl desde la declaracion [dir=ltr]/[dir]
  const sels = r.selectors.filter((s) => !/^\[dir=rtl\]/.test(s))
  if (!sels.length) return
  const selector = [...new Set(sels.map((s) => s.replace(prefijoDir, '').trim()))].join(', ')
  const decl = r.nodes.filter((d) => d.type === 'decl' && !/^-(webkit|moz|ms|o)-/.test(d.prop) && !/-(webkit|moz)-(fit-content|box|flex)/.test(d.value))
  if (!decl.length) return
  const cuerpo = decl.map((d) => '    ' + d.prop + ': ' + d.value + ';').join('\n')
  const regla = selector + ' {\n' + cuerpo + '\n}'
  salida.push(enMedia ? '@' + r.parent.name + ' ' + r.parent.params + ' {\n' + regla.replace(/^/gm, '  ') + '\n}' : regla)
})
console.log(salida.join('\n'))
