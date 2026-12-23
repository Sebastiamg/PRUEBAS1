# Guía para migrar el proyecto real (Vue CLI + webpack) a Vite

Esta guía resume, como procedimiento, todo lo que se hizo y se probó en este clon (`RENEW`, rama `migracion-vite`, repositorio `Sebastiamg/PRUEBAS1`) para pasar la plataforma de Vue CLI 3 + webpack 4 a Vite 7 con Vue 2.7. El detalle de cada hallazgo, con sus pruebas, está en `MIGRACION-VITE.md`; aquí está el orden de los pasos y las decisiones que se necesitan.

Última revisión: 22-dic-2026. Estado del clon: **E0 a E8 hechas**: E5 cerrada, E6 (informe) escrita, E7 (Vite por defecto) y E8 (Vue CLI y webpack retirados) aprobadas por el usuario y aplicadas el 22-dic-2026. El proyecto real sigue en Vue CLI: esta guía es para migrarlo.

## 0. Para empezar con una sesión nueva (después de `/clear`)

**Dónde está todo.** Estos dos proyectos son repositorios distintos, con historial distinto:

| | Ruta en este equipo | Repositorio y rama |
|---|---|---|
| **Clon con Vite (fuente de todo lo que hay que copiar)** | `C:\laragon\www\RENEW\plataformaprolipa_vue` | `github.com/Sebastiamg/PRUEBAS1`, rama `migracion-vite` |
| **Proyecto real (el que se va a migrar)** | `C:\laragon\www\plataformaprolipa_vue` | `github.com/Prolipa/plataformaprolipa_vue`, ramas `qa` y `development` |
| Backend (no se toca en esta migración) | `C:\laragon\www\plataformaprolipa_server` | `github.com/Prolipa/plataformaprolipa_server`, rama `qa` |

**Qué leer, en este orden** (todo está en la raíz del clon):
1. **Esta guía**, completa. Es el procedimiento.
2. `CLAUDE.md` del clon: reglas de trabajo y comandos.
3. `MIGRACION-VITE.md`, solo estas secciones cuando haga falta el detalle: "Estado de la migración por etapa", "Cambios de código para Vite (E3)", "Estilos globales de Vue CLI: archivo de compatibilidad y CSS de librerías", "Pruebas por rol: Vue CLI frente a Vite", "Informe parcial (E6)" y "E9: optimización de chunks". El resto es el historial de cada prueba y de cada hallazgo (se consulta por tema con `grep`).
4. Los scripts de `tools/` (cada uno explica su uso en el encabezado del archivo).

**Qué se copia o se genera en el real** (detalle en las secciones 3 a 6): `vite.config.mjs`, `index.html` de la raíz, `tools/` (`vite-postcss`, `vite-compat-check` y, mientras convivan, `sync-con-real`), los cambios de `package.json` y `.gitignore`, y las adaptaciones de `src/`. **No se copia** `src/assets/css/compat-vue-cli.css`: se genera con un build de Vue CLI del propio real. Tampoco se copian los archivos de `src/` que solo cambian por la sincronización: se adaptan con `check.js`.

**Reglas de trabajo** (acordadas con el usuario):
- Los builds de pruebas van **siempre a una carpeta temporal** (`--outDir` en Vite, `--dest` en Vue CLI), nunca a `dist/`.
- No hacer commit ni push sin que el usuario lo pida.
- Antes de retirar Vue CLI (E8) o de cambiar el despliegue (E7), pedir aprobación expresa.
- Contífico, el backend y las bases de datos no forman parte de esta migración.
- No usar Python en este equipo (se cuelga); los scripts son de Node. Para editar archivos con CRLF, normalizar `\r\n`.
- Git Bash convierte los argumentos que empiezan por `/` en rutas de Windows: pasar las rutas del navegador sin la barra inicial o por variables de entorno.

**Texto para pegar al empezar la sesión nueva** (ajustar la última línea según el paso):

> Voy a migrar el proyecto real `C:\laragon\www\plataformaprolipa_vue` (Vue CLI) a Vite. Lee primero `C:\laragon\www\RENEW\plataformaprolipa_vue\GUIA-MIGRAR-REAL-A-VITE.md` completa y el `CLAUDE.md` de esa carpeta. El clon `RENEW` ya está migrado y probado; el real no se ha tocado. No hagas commit ni push sin que te lo pida, y los builds de prueba van a una carpeta temporal. Estamos en el paso N de la sección 7: …

**Comprobaciones al retomar** (1 minuto): `git status` y `git log -3` en el clon y en el real; `node tools/vite-compat-check/check.js` en el clon (debe dar 0 bloqueantes) y en el real (hoy da 52, ver la sección 5).

## 1. Qué cambia y qué no

- **No cambia** el código funcional de la aplicación, el backend, las rutas, el estado (Vuex), las librerías de interfaz (Vuesax, Tailwind, SCSS) ni el despliegue en Apache.
- **Cambia** la herramienta que compila y sirve el frontend: Vite en lugar de webpack. En desarrollo el servidor arranca en segundos y recarga en caliente; la compilación de producción pasó de unos 800 s a unos 180 s (medición de este clon, caché vacía).
- **Cambia** un número limitado de archivos de `src/` que usaban sintaxis que solo existe en webpack (`require`, `require.context`, `<template lang="html">`, etc.). La revisión automática de la sección 5 da la lista exacta.
- Vue CLI y Vite **conviven** hasta E8. Durante la migración (pasos 1 a 8) `npm run serve` y `npm run build` siguen siendo Vue CLI y Vite usa `npm run dev:vite`, `npm run build:vite` y `npm run preview:vite`, así el despliegue actual no se interrumpe mientras se prueba. Al aplicar E7 (paso 11) se invierte: `serve`/`build`/`preview` pasan a Vite y Vue CLI queda como `serve:vuecli`/`build:vuecli`. Con E8 (paso 12) Vue CLI desaparece. Este clon ya está en el estado final (solo Vite).
- **Orden obligatorio:** el archivo `compat-vue-cli.css` y las comparaciones con Vue CLI (sección 5) necesitan un build de Vue CLI del proyecto real. Se hacen en los pasos 5 y 8, antes de E8; después de E8 Vue CLI ya no existe en esa rama.

## 2. Requisitos previos

| Requisito | Detalle |
|---|---|
| Node.js | `^20.19` o `>=22.12` (mínimo de Vite 7). El equipo de desarrollo usa 22.23.4. **El job de despliegue fija `node-version: [20.x]`**: antes del paso 11 hay que comprobar que esa 20.x resuelve a 20.19 o superior en el runner. Con `setup-node` y un runner propio, `20.x` puede usar una Node 20 antigua que ya esté guardada en el servidor en lugar de bajar la última; lo más seguro es fijar `22.x`. Para verlo en el registro, en este clon el script `build` empieza por `node -v &&`. |
| Backend | Debe aceptar el origen del frontend (CORS / Sanctum). Vite usa el puerto 8080, igual que Vue CLI, por lo que no hay que cambiar nada. |
| Rama | Trabajar en una rama nueva (`migracion-vite`) creada desde `qa`, sin tocar `qa` hasta el paso 11. Ver la sección 2b. |
| Respaldo | Antes de empezar: `git status` limpio y una copia de `package.json` y `package-lock.json`. |
| Línea base | Anotar el tiempo de `npm run build`, el tamaño de `dist/` y una captura de las pantallas clave, para comparar al final. |

## 2b. Ramas y despliegue en el proyecto real

**Sí: la migración se hace en una rama nueva del repositorio real, distinta de `qa`**, creada desde `qa`. La razón es que `qa` es donde el equipo hace commits todos los días (en la semana del 15 al 23 de diciembre entraron más de 25 commits) y desde donde se despliega; no debe cambiar de herramienta de compilación a mitad de una semana de trabajo de los demás.

Orden recomendado:
1. **Crear la rama** `migracion-vite` desde `qa` en `github.com/Prolipa/plataformaprolipa_vue`.
2. **Fase A, adaptaciones de `src/` (compatibles con Vue CLI y con Vite).** Llevar `check.js` de 52 bloqueantes a 0 (sección 6). Esos cambios funcionan igual con webpack, así que se pueden **commitear en commits propios y mandar a `qa` por pull request** antes que el resto. Eso reduce la diferencia de la rama de Vite y los conflictos con el trabajo del equipo, y deja la migración más pequeña.
3. **Fase B, infraestructura de Vite** (solo en la rama): `vite.config.mjs`, `index.html`, `tools/`, `package.json`, `compat-vue-cli.css`. Es aditiva: `npm run build` sigue siendo Vue CLI hasta E7.
4. **Mantener la rama al día con `qa`:** `git merge qa` en la rama de Vite cada pocos días. Aquí sí sirve `git merge` (es el mismo repositorio; `sync-con-real` solo hace falta para el clon). Después de cada merge: `check.js` (el equipo puede traer `require` nuevos) y, si hubo CSS sin `scoped` nuevo, regenerar `compat-vue-cli.css`.
5. **Probar en QA sin tocar `qa`:** desde la rama, ejecutar el workflow de despliegue a mano (hoy `workflow_dispatch`, que permite elegir la rama). Verificar en el registro la versión de Node.
6. **Fusionar a `qa` con pull request** cuando todo esté probado (E7). **E8 va en otro pull request posterior**, después de unos días estables en QA: así hay una vuelta atrás sencilla.

No hay que crear ramas en el backend: esta migración no lo toca.

## 3. Archivos que se añaden o se modifican

| Archivo | Acción | Para qué |
|---|---|---|
| `vite.config.mjs` | Nuevo | Configuración de Vite (alias, `define` de las variables de entorno, PostCSS, `build.target`, `sourcemap`). Los comentarios del archivo explican cada decisión. |
| `index.html` (raíz) | Nuevo | Entrada de Vite. Es una copia de `public/index.html` sin las plantillas `<%= BASE_URL %>` y con `<script type="module" src="/src/main.js">`. **Mientras convivan los dos, si se cambia uno hay que cambiar el otro.** |
| `tools/vite-postcss/` | Nuevo | Paquete local con `autoprefixer` 10 y `postcss-rtl` 2 (PostCSS 8). En la raíz quedan las versiones de PostCSS 7 que necesita Vue CLI. `package.json` lo referencia como `file:tools/vite-postcss`, así que **`package.json` y `tools/` se commitean juntos**. |
| `tools/vite-compat-check/` | Nuevo | Revisión automática de compatibilidad (`check.js`), barrido de módulos (`barrido-dev.js`) y comparaciones con Vue CLI (`css-global-vuecli.js`, `css-equivalencia.js`, `visual-por-rol.js`, `espacios-blanco.js`). Ver la sección 5. |
| `tools/sync-con-real/` | Nuevo | Script para traer cambios del proyecto real a un clon con Vite. Solo hace falta mientras existan los dos proyectos. |
| `src/assets/css/compat-vue-cli.css` | Nuevo | Unas 300 reglas CSS globales (303 con el código del 23-dic-2026) que Vue CLI aplicaba a toda la aplicación y Vite no carga junto con las pantallas (sección 6). Se importa al final de los estilos de `src/main.js`. **Se genera a partir del `chunk-common.css` de un build de Vue CLI del propio proyecto real** (comando en la sección 5), no se copia de este clon. || `package.json` | Modificado | Scripts, dependencias y versiones (sección 4). |
| `package-lock.json` | Se regenera | Ver el paso 3. |
| `.gitignore` | Modificado | Añadir `dist-vite/`, `*.har` y `*.patch`; **quitar `package.json` de la lista de ignorados** (el real lo ignora). |
| `src/` | Modificado | Adaptaciones de la sección 6. |
| `public/index.html`, `vue.config.js`, `babel.config.js`, `postcss.config.js` | Sin cambios hasta E8 | Siguen siendo de Vue CLI hasta el paso 12, donde se borran. |

## 4. `package.json`

**Scripts durante la migración (se añaden, no se reemplazan):**

```json
"dev:vite": "vite",
"build:vite": "vite build",
"preview:vite": "vite preview"
```

**Dependencias necesarias para Vite** (`devDependencies`):

| Paquete | Versión | Nota |
|---|---|---|
| `vite` | `7.3.8` | No usar 8.x: `@vitejs/plugin-vue2` 2.3.4 solo declara compatibilidad hasta `vite ^7`. |
| `@vitejs/plugin-vue2` | `2.3.4` | |
| `vite-postcss-plugins` | `file:tools/vite-postcss` | PostCSS 8 aislado. |
| `postcss` | `7.0.39` | En la raíz: lo necesita `tailwindcss` 1. También lo usa Vue CLI. |
| `autoprefixer` | `9.8.8` | Solo para Vue CLI, en la raíz; se quita en E8. |
| `vue` y `vue-template-compiler` | `^2.7.16` | `@vitejs/plugin-vue2` exige Vue 2.7. |

**Otras versiones que se cambiaron en este clon** (se probaron juntas; Vue 2.7 es la única estrictamente necesaria): `apexcharts` `^3.54.1`, `axios` `^1.21.0`, `file-saver` `^2.0.5`, `vue-apexcharts` `^1.6.0`, `vue-perfect-scrollbar` `^0.2.1`.

**Dependencias que se quitaron por no usarse** (commit `deleted no used deps`; es opcional y se puede hacer en un commit aparte): `@chenfengyuan/vue-countdown`, `ag-grid-vue`, `algoliasearch`, `apollo-boost`, `apollo-link`, `apollo-link-ws`, `apollo-utilities`, `auth0-js`, `compressorjs`, `dotenv`, `idle-session-timeout`, `idle-vue`, `instantsearch.css`, `jsonwebtoken`, `pusher-js`, `react`, `react-player`, `socket.io`, `subscriptions-transport-ws`, `vee-validate`, `vue-acl`, `vue-awesome-swiper`, `vue-axios`, `vue-axios-cors`, `vue-clipboard2`, `vue-context`, `vue-fullcalendar`, `vue-i18n`, `vue-instantsearch`, `vue-property-decorator`, `vue-socket.io`, `vue-tour`, `vue-tree-halower`, `vue-video`, `vue-video-player`, `vue2-filters`, `vue2-google-maps`, `@fullhuman/postcss-purgecss`, `axios-mock-adapter`, `purgecss` y `vue-element-loading`. Antes de quitar cualquiera en el real, comprobar con `node tools/vite-compat-check/check.js` (informa de los paquetes importados que faltan).

**No quitar `tableexport`** sin declarar antes `xlsx` de forma explícita: `src/vendor/Export2Excel.js` usa `xlsx` por esa vía.

## 5. Revisión automática: `tools/vite-compat-check`

Scripts de Node que no modifican el proyecto. `check.js` y `barrido-dev.js` no necesitan nada más; los de comparación con Vue CLI (`css-equivalencia.js`, `visual-por-rol.js`, `espacios-blanco.js`) necesitan `puppeteer-core`, `pixelmatch@5` y `pngjs` instalados **fuera** del proyecto (por ejemplo `npm i puppeteer-core pixelmatch@5 pngjs` en una carpeta temporal y `NODE_PATH=<esa carpeta>/node_modules`), y Chrome (`CHROME_PATH`).

| Comando | Qué hace |
|---|---|
| `node tools/vite-compat-check/check.js` | Recorre `src/` y lista el código que no funciona con Vite. **Bloqueantes:** `require(...)`, `require.context`/`require.ensure`, loaders de webpack (`script-loader!x`), imports de módulos de Node (`http`, `path`...), `<img src="">` y `srcset=""`, `<template lang="html">`, imports relativos o `@/` que no resuelven y paquetes que no están en `package.json`. **A revisar:** `import()` con variable y `@import "~paquete"` en SCSS. Sale con código 1 si hay bloqueantes. |
| `node tools/vite-compat-check/css-global-vuecli.js <ruta>/chunk-common.css > salida.css` | Genera las reglas de `compat-vue-cli.css` desde el `chunk-common.css` de un build de Vue CLI: toma las que tocan elementos, clases de Vuesax y clases o ids usados en 2 o más archivos. |
| `node tools/vite-compat-check/css-equivalencia.js <builds> <vite> <vuecli>` | Compara estilos calculados de 19 sondas entre un build de Vue CLI y uno de Vite. Resultado de referencia: sin el archivo de compatibilidad, 15 sondas distintas; con él, 0. |
| `node tools/vite-compat-check/visual-por-rol.js <builds> <vuecli> <vite> <salida>` | **La prueba principal.** Abre 30 rutas de 8 perfiles en los dos builds con sesión y API simuladas y compara captura de página completa, alto, texto visible y errores. Resultado de referencia: 0 diferencias. Los builds se hacen con `PRODUCTION_API_PROLIPA=http://localhost:8000/`. |
| `node tools/vite-compat-check/espacios-blanco.js node_modules/vue/dist/vue.js <salida>` | Pinta las 5 pantallas con `white-space: pre*` compiladas como Vue CLI y como Vite. |
| `node tools/vite-compat-check/barrido-dev.js` | Con `npm run dev:vite` levantado, pide a Vite cada `.vue` y `.js` de `src/` y comprueba que todos dan 200. Detecta errores de sintaxis, imports rotos y SCSS roto sin abrir el navegador. |

Resultados de referencia (22-dic-2026):

| Proyecto | `check.js` | `barrido-dev.js` |
|---|---|---|
| Este clon (`RENEW`) | 0 bloqueantes | 1760 de 1760 módulos, 48-94 s |
| Proyecto real (`qa`, webpack) | **52 bloqueantes** (33 `require`, 13 `<template lang="html">`, 2 `<img src="">`, 2 imports de módulos de Node, 1 loader de webpack, 1 `require.context`) y 1 a revisar | No aplica (no usa Vite) |

La cifra de 52 es el trabajo de adaptación de `src/` para el real. Se repite la revisión después de cada sincronización o merge.

## 6. Adaptaciones de `src/`

Todas funcionan igual con Vue CLI y con Vite, por eso se pueden hacer antes de migrar y se pueden commitear aparte.

| Cambio | Cuándo aplica |
|---|---|
| `require('@/assets/x.png')` → `import img from '@/assets/x.png'` y usar `img` | Imágenes estáticas en `.js` y `.vue` (`store/state.js`, `moduleChatState.js`, `upload.vue`, `SearchBar.vue`, `I18n.vue`, `contenidos/editar.vue` y `nuevo.vue`, `addlibro.vue`, `RetencionUpload.vue`, `EncuestaCertificadoProlipa.vue`, `mentor/*`, `desglose_curso.vue`, `desgloselibro.vue`...). |
| `require('../assets/cartas/' + x)` → mapa de `import` + método | Imágenes cuyo nombre se arma en tiempo de ejecución (`juegos/cartas.vue`, `varios/Varios.vue`). `import.meta.glob` no compila en webpack 4. |
| `require('x.css')` → `import 'x.css'` | CSS de `vue-simple-calendar` en 5 vistas (como **último** import, para conservar el orden del CSS) y el iconfont de `main.js`. |
| `require('jquery')` → `import jQuery from 'jquery'` | `main.js`; se mantiene `window.$ = window.jQuery`. |
| `require('./gemaApi')` → `await import('./gemaApi')` | `services/gema/gemaSesion.js`. |
| `require('file-saver')` → `import` y `require('script-loader!file-saver')` → `import { saveAs } from 'file-saver'` | `CombosGeneradosImportAsignacionErrorNivel.vue`, `vendor/Export2Excel.js`. |
| `require.ensure(...)` → `import().then(...)` | `salle/administrador/evaluaciones/PreguntasComponent.vue`. |
| `var pdfFonts = require('pdfmake/build/vfs_fonts.js')` → `import pdfFonts from '...'` y `pdfMake.vfs = pdfFonts.pdfMake ? pdfFonts.pdfMake.vfs : pdfFonts` | 5 archivos de reportes. Esto además corrige un fallo previo a la migración (pdfmake 0.2.15 cambió el formato de `vfs_fonts.js`). |
| `import()` con variable → import explícito | `MenuDescuentos.vue`. |
| Quitar imports sin uso de módulos de Node | `ReporteTareas.vue` (`http`), `series.vue` (`path`), `screen_component_crud.vue` (`react`). |
| `<template lang="html">` → `<template>` | 13 componentes (`admin/`, `nee_documentos/`, `asesor/planificaciones_agenda/`, `talento_humano/`, `pedidos2/pedidos/proforma/`, `pedidos2/pedidos/reportes/`). |
| `<img src="">` → `<img>` y `srcset=""` → quitar | `estudiantes/cursos.vue`, `listado_matriculas.vue`. El plugin los convierte en `require("")`, que falla al renderizar. |
| `url()` relativa a `main.scss` en un parcial | `assets/scss/vuexy/_misc.scss`: `$bg-plataforma: "../images/pages/bg_plataforma.jpg"; ... url($bg-plataforma)`. Es la forma que resuelven los dos bundlers. |
| Quitar el import de `NotificationDropDown` sin uso en `Home.vue` | Rompía el ciclo de importaciones que con webpack quedaba `undefined` en silencio. |
| Archivo `compat-vue-cli.css` + `import` en `main.js` | CSS global que Vue CLI aplicaba a toda la aplicación: clases e ids genéricos (`.alto`, `.tabla`, `#botonreporte`...) y reglas sobre Vuesax (`.vs-table`). Sin esto, las tablas de Vuesax, algunas tarjetas y un botón se ven distintos. Hay que hacer un build de Vue CLI del real y extraer sus reglas con `css-global-vuecli.js` (sección 5). |
| `import 'flatpickr/dist/flatpickr.css'`, `katex/dist/katex.min.css` y `mathlive/mathlive-static.css` en `main.js` | 23 pantallas usan `flat-pickr` y `renderLatex.js` usa katex y mathlive sin importar su CSS; con Vue CLI les llegaba por otras pantallas. Sin el import, el calendario de fechas sale sin estilo al final de la página. Repetir el análisis de CSS de librerías (`MIGRACION-VITE.md`) con los paquetes del real. |

**Optimizaciones propias del clon (lotes 1 y 2, en `MIGRACION-VITE.md`).** No son requisito de Vite: `main.js` (token CSRF solo en métodos que modifican datos), `Main.vue`, `FormatoNewmix.js`, `NotificationDropDown.vue`, `screenNotificacion.vue`, `asesorHome.vue` y `Home.vue`. Se pueden migrar después, en commits aparte, para no mezclar el cambio de herramienta con cambios de comportamiento.

## 7. Orden recomendado de trabajo

1. **Rama y línea base** (sección 2).
2. **Infraestructura:** copiar `vite.config.mjs`, `index.html`, `tools/` y los cambios de `.gitignore`.
3. **Dependencias:** editar `package.json` (sección 4) y ejecutar `npm install`. Revisar con `npm ls vue` que hay una sola copia de Vue. El `package-lock.json` del real está en `.gitignore`: decidir si se versiona (recomendado, para que QA instale exactamente lo probado; ver el caso de pdfmake en `MIGRACION-VITE.md`).
4. **Adaptar `src/`:** ejecutar `node tools/vite-compat-check/check.js` y corregir hasta tener 0 bloqueantes (sección 6).
5. **Build de Vue CLI del real, y CSS global:** hacer `npm run build` (Vue CLI, todavía intacto) con `PRODUCTION_API_PROLIPA=http://localhost:8000/ ... --dest <carpeta temporal>`, generar `compat-vue-cli.css` con `css-global-vuecli.js` e importar el CSS de las librerías que falten (sección 6). **Es el último momento en que el build de Vue CLI es útil: se necesita otra vez en el paso 8.**
6. **Desarrollo:** `npm run dev:vite`, y en otra terminal `node tools/vite-compat-check/barrido-dev.js` (1760 módulos en este clon). Abrir login, home de cada rol y las pantallas con gráficos, PDF y Excel.
7. **Build y vista previa:** `npm run build:vite` y `npm run preview:vite`. Pasar la variable de la API para no apuntar a QA por accidente: `PRODUCTION_API_PROLIPA=http://localhost:8000/ npm run build:vite`. El build de este clon tarda unos 180 s, deja 0 apariciones de `require("")` y no debe mostrar avisos `didn't resolve at build time`.
8. **Comparación por rol con Vue CLI:** `visual-por-rol.js` con el build de Vue CLI del paso 5 y el de Vite; debe dar 0 diferencias en todas las rutas (en este clon hubo que corregir 3 fugas de CSS global hasta llegar ahí). Repetirla con las rutas del real que importen más.
9. **Pruebas funcionales con sesión real por rol** (admin, asesor, estudiante): login, navegación, F5, logout, formularios, 0 respuestas 419/404/5xx. Detalle de qué se probó en `MIGRACION-VITE.md`, sección "Pruebas con sesión real (E5)".
10. **Navegadores:** Chrome, Edge y Firefox. Safari 14 se descartó del alcance por decisión del usuario; `build.target` lo sigue incluyendo.
11. **E7, build por defecto con Vite** (requiere aprobación aparte): ver la sección 8.
12. **E8, retirar Vue CLI y webpack** (requiere aprobación expresa; solo cuando todo lo anterior esté bien): ver la sección 8, subsección E8.

## 8. E7 y E8: Vite por defecto y retirada de Vue CLI

En este clon **E7 y E8 están aplicadas** (aprobadas por el usuario el 22-dic-2026; E8, con la condición de que la comparación por rol saliera bien). En el proyecto real, ninguna de las dos.

### E7: que `npm run build` use Vite

Cambios (aplicados en este clon; ver `MIGRACION-VITE.md`, "E7: build por defecto con Vite"):

- `package.json`: `"build": "vite build"` (en este clon, `node -v && vite build`), `"preview": "vite preview"`, `"serve": "vite"`, respaldo `"build:vuecli"` y `"serve:vuecli"` hasta E8, y `"engines": { "node": "^20.19.0 || >=22.12.0" }`. Se pueden conservar los alias `dev:vite`, `build:vite` y `preview:vite`.
- `vite.config.mjs`: `build.outDir` de `dist-vite` a `dist`, porque el workflow copia `dist/` a `/var/www`. Quitar `dist-vite/` del `.gitignore` solo si deja de usarse.
- `.github/workflows/...yml`: confirmar la versión de Node (sección 2): fijar `22.x` es lo más seguro; valorar `npm ci` en lugar de `npm install` si se versiona `package-lock.json`.
- `public/.htaccess` ya se copia a `dist/`: reescritura de SPA, `index.html` sin caché y `assets/` con `max-age=31536000, immutable` (los nombres llevan hash). Apache no comprime por defecto: sin compresión, el JS inicial de Vite ronda 1,2 MB y el de Vue CLI 9 MB.
- `public/index.html` no pisa el `index.html` de Vite en la salida (comprobado: la salida contiene `type="module"` y ninguna plantilla `BASE_URL`).
- Probar el despliegue en QA con el respaldo `build:vuecli` a mano antes de dar el cambio por bueno.

### E8: retirar Vue CLI y webpack (aplicada en este clon; solo después de que E7 lleve un tiempo estable en QA)

Cambios, todos reversibles con git. En este clon, la salida del build después de E8 fue **idéntica** a la de antes (1902 archivos con los mismos nombres, que llevan el hash de su contenido):

| Qué | Detalle |
|---|---|
| `devDependencies` que se quitan | `@vue/cli-service`, `@vue/cli-plugin-babel`, `sass-loader`, `script-loader` (sintaxis de webpack que ya no se usa) y `autoprefixer` 9. |
| `dependencies` que se quita | `postcss-rtl` 1.7 (Vite usa el 2, de `tools/vite-postcss`). |
| Se conservan | `core-js` (4 archivos de `src/` importan módulos suyos: **comprobarlo con `grep` en el real antes de quitarlo**), `sass`, `tailwindcss`, `postcss` 7.0.39 (lo necesita `tailwindcss` 1), `filepond` y `vue-filepond` (se usan en `src/`). |
| Archivos que se borran | `vue.config.js`, `babel.config.js`, `postcss.config.js` (el de Vue CLI; Vite lleva su PostCSS inline en `vite.config.mjs`) y `public/index.html` (queda solo el `index.html` de la raíz). `.eslintrc.js` queda inerte: ESLint ya no está instalado en el clon. |
| Scripts | Quedan `serve`, `build` y `preview` de Vite (y los alias `:vite`); se borran `serve:vuecli`, `build:vuecli` y `lint` (nunca funcionó: faltaba el plugin de ESLint de Vue CLI). |
| `node_modules` | `npm prune --legacy-peer-deps`: en este clon quitó 1122 paquetes. |
| Efecto en `npm audit` | Se espera que desaparezca la mayoría de las críticas, que son del toolchain de Vue CLI/webpack; las de runtime (`jspdf`, `xlsx`...) siguen (`MIGRACION-VITE.md`, "Hallazgos de seguridad"). Falta medirlo. |
| Antes de borrar nada | Tag o rama de respaldo del último commit con Vue CLI funcionando. Después de E8, las pruebas que comparan con Vue CLI necesitan esa rama o el proyecto real. |

## 9. Problemas ya conocidos y su solución

| Síntoma | Causa | Dónde está resuelto |
|---|---|---|
| `$vs.loading`, `$vs.notify` y `$vs.dialog` no se pintan en el build | Segunda copia de Vue (la de `vuesax.common.js`); el tree-shaking le quita un argumento | Alias `^vue$` → `vue/dist/vue.runtime.esm.js` en `vite.config.mjs` |
| 31 rutas fallan con `require is not defined` (foros, videos, desglose...) | `vue-youtube.esm.js` hace `require('youtube-player')` en un módulo ESM | Alias `vue-youtube` → `vue-youtube/dist/vue-youtube.common.js` |
| Iconos de `vs-input` y flechas de `vs-collapse` a la izquierda, encima del texto | `postcss-rtl` prefijaba con `[dir]` las 151 reglas `.vuesax-app-is-ltr` de vuesax | Plugin que salta `postcss-rtl` en `node_modules/vuesax/` y `node_modules/vue-simple-calendar/` (como hace Vue CLI) |
| Gráficos que no cargan | `vue-echarts` es un `.vue` dentro de `node_modules` y Vite no escanea sus imports CommonJS | `optimizeDeps.include: ['lodash/debounce', 'echarts/lib/echarts']` |
| `Cannot read properties of undefined (reading 'vfs')` al abrir reportes con PDF | pdfmake 0.2.15 cambió el formato de `vfs_fonts.js` (error previo a la migración) | Sección 6 (pdfmake) |
| Fondo de las páginas de página completa (404) ausente | `url()` relativa a `main.scss` dentro de un parcial | Sección 6 (`_misc.scss`) |
| `mathlive/mathlive-static.css` no se encuentra | No está en el campo `exports` del paquete | Alias en `vite.config.mjs` |
| `@import "~paquete/..."` en SCSS | Convención de webpack | Alias `^~` en `vite.config.mjs` |
| `Cannot access 'server' before initialization` (consola) | Ciclo `main.js` ↔ `store/actions.js`; con webpack `server` vale `undefined` y da un 404 a `/undefinedempresa` | Preexistente, sin corregir (mismo efecto en los dos bundlers) |
| Calendario de fechas (flatpickr) sin estilo, al final de la página | Las pantallas con `flat-pickr` no importan su CSS; en Vue CLI llegaba por otras pantallas | `import` de `flatpickr/dist/flatpickr.css` (y katex y mathlive) en `main.js` (sección 6) |
| Tablas de Vuesax con otra cabecera o relleno; un botón que debería estar oculto aparece | CSS sin `scoped` de otros componentes (`.vs-table ...`, `#botonreporte { display: none }`) que Vue CLI aplicaba a toda la aplicación | Archivo de compatibilidad (selección automática de reglas globales) |
| Una pantalla se ve distinta según qué pantallas se abrieron antes | CSS sin `scoped` de componentes que Vite carga por ruta y Vue CLI agrupa en `chunk-common` | Archivo de compatibilidad `src/assets/css/compat-vue-cli.css` (sección 3). Detalle en `MIGRACION-VITE.md`, "Estilos globales de Vue CLI: archivo de compatibilidad" |
| Texto con saltos de línea distinto (1 o 2 líneas en blanco menos en Vite; en Firefox, el enlace del login) | Vite compila plantillas con `whitespace: "condense"`; Vue CLI conserva el espacio | Decisión (a): no se cambia. Probado en las 5 pantallas con `white-space: pre*`: Vite se ve más compacto, sin pérdida de texto (`MIGRACION-VITE.md`) |
| Al probar con un navegador automatizado, una hoja de estilo o un script de otro host abortado deja la pantalla en blanco en Vue CLI (error `Loading CSS chunk chunk-common failed`) | Un `@import` externo (Google Fonts) que falla hace que Chrome dispare error en el `<link>` | Responder vacío a esas peticiones en lugar de abortarlas (ya lo hace `visual-por-rol.js`) |

## 10. Sincronizar este clon con el proyecto real

Mientras el real siga en Vue CLI, el clon debe recibir sus cambios. Los repositorios no comparten historial, así que no sirve `git merge`; se usa la fusión de 3 vías por archivo de `tools/sync-con-real/sync.js`:

```bash
# simulación (no escribe nada); --base es la última revisión del real ya sincronizada
node tools/sync-con-real/sync.js --real C:/ruta/al/proyecto-real --base <rev-anterior> --theirs <rev-nueva>
# aplicar
node tools/sync-con-real/sync.js --real C:/ruta/al/proyecto-real --base <rev-anterior> --theirs <rev-nueva> --aplicar
node tools/vite-compat-check/check.js
node tools/vite-compat-check/barrido-dev.js
```

Reglas del procedimiento:
- Antes de empezar, hacer `git pull` en el proyecto real.
- No se copian `.github/` (es el despliegue del real) ni, después de E8, `vue.config.js`, `babel.config.js`, `postcss.config.js` y `public/index.html` (el script los excluye por defecto). Si el real cambia alguno, se traslada el efecto a mano: por ejemplo, el 22-dic-2026 el real puso `productionSourceMap: false` en `vue.config.js` y aquí se puso `build.sourcemap: false` en `vite.config.mjs`.
- Los archivos con conflicto no se tocan: se resuelven a mano. Cada vez que el real vuelva a usar `require` en un archivo que aquí ya es `import`, saldrá un conflicto; la solución es tomar la lógica del real y convertir el `require` otra vez.
- Anotar en `MIGRACION-VITE.md` la revisión del real sincronizada (en esta fecha: `51a8179f4`, 23-dic-2026).
- Después de cada sincronización, `check.js` debe dar 0 bloqueantes antes del commit.

## 11. Lista de verificación final antes de dar la migración por buena

- [ ] `check.js`: 0 bloqueantes. `barrido-dev.js`: todos los módulos con 200.
- [ ] `npm run build` (Vite) termina sin errores ni avisos nuevos; ningún `require("")` en la salida.
- [ ] Carga de las rutas lazy del router sin fallos (en este clon: 544).
- [ ] **`visual-por-rol.js`: 0 diferencias en todas las rutas** (píxeles, alto, texto), con un build de Vue CLI hecho en el paso 5. `css-equivalencia.js`: 0 sondas distintas.
- [ ] Login, navegación, F5 y logout con sesión real en admin, asesor y estudiante; 0 respuestas 419, 404 y 5xx.
- [ ] PDF (reportes y capacitaciones), Excel, gráficos, FilePond, `$vs.loading/notify/dialog` y reproductor de YouTube.
- [ ] Recorrido con datos reales y un usuario de cada perfil (tablas, popups, selects y formularios): las pruebas automáticas usan datos vacíos y no interactúan.
- [ ] Chrome, Edge y Firefox.
- [ ] Versión de Node del job de despliegue `>= 20.19` (mejor `22.x`).
- [ ] Antes de E8: despliegue en QA con Vite funcionando y respaldo de Vue CLI (`build:vuecli`) probado; rama o tag con Vue CLI.
