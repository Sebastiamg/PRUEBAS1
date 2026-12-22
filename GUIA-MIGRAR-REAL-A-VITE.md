# Guía para migrar el proyecto real (Vue CLI + webpack) a Vite

Esta guía resume, como procedimiento, todo lo que se hizo y se probó en este clon (`RENEW`, rama `migracion-vite`, repositorio `Sebastiamg/PRUEBAS1`) para pasar la plataforma de Vue CLI 3 + webpack 4 a Vite 7 con Vue 2.7. El detalle de cada hallazgo, con sus pruebas, está en `MIGRACION-VITE.md`; aquí está el orden de los pasos y las decisiones que se necesitan.

Última revisión: 22-dic-2026. Estado del clon: E0 a E7 hechas (E7 aprobada por el usuario el 22-dic-2026) y E6 (informe) escrita; E8 aún no se aplica porque el plan exige aprobación expresa (ver la sección 8).

## 1. Qué cambia y qué no

- **No cambia** el código funcional de la aplicación, el backend, las rutas, el estado (Vuex), las librerías de interfaz (Vuesax, Tailwind, SCSS) ni el despliegue en Apache.
- **Cambia** la herramienta que compila y sirve el frontend: Vite en lugar de webpack. En desarrollo el servidor arranca en segundos y recarga en caliente; la compilación de producción pasó de unos 800 s a unos 180 s (medición de este clon, caché vacía).
- **Cambia** un número limitado de archivos de `src/` que usaban sintaxis que solo existe en webpack (`require`, `require.context`, `<template lang="html">`, etc.). La revisión automática de la sección 5 da la lista exacta.
- Vue CLI y Vite **conviven** hasta E8. Durante la migración (pasos 1 a 8) `npm run serve` y `npm run build` siguen siendo Vue CLI y Vite usa `npm run dev:vite`, `npm run build:vite` y `npm run preview:vite`, así el despliegue actual no se interrumpe mientras se prueba. Al aplicar E7 (paso 9) se invierte: `serve`/`build`/`preview` pasan a Vite y Vue CLI queda como `serve:vuecli`/`build:vuecli`. Este clon ya está en ese estado.

## 2. Requisitos previos

| Requisito | Detalle |
|---|---|
| Node.js | `^20.19` o `>=22.12` (mínimo de Vite 7). El equipo de desarrollo usa 22.23.4. **El job de despliegue fija `node-version: [20.x]`**: antes del paso 9 hay que comprobar que esa 20.x resuelve a 20.19 o superior en el runner (añadir un paso `node -v` al workflow) o cambiar la matriz. |
| Backend | Debe aceptar el origen del frontend (CORS / Sanctum). Vite usa el puerto 8080, igual que Vue CLI, por lo que no hay que cambiar nada. |
| Rama | Trabajar en una rama nueva (por ejemplo `migracion-vite`) creada desde `qa`. No se toca `qa` hasta el paso 9. |
| Respaldo | Antes de empezar: `git status` limpio y una copia de `package.json` y `package-lock.json`. |
| Línea base | Anotar el tiempo de `npm run build`, el tamaño de `dist/` y una captura de las pantallas clave, para comparar al final. |

## 3. Archivos que se añaden o se modifican

| Archivo | Acción | Para qué |
|---|---|---|
| `vite.config.mjs` | Nuevo | Configuración de Vite (alias, `define` de las variables de entorno, PostCSS, `build.target`, `sourcemap`). Los comentarios del archivo explican cada decisión. |
| `index.html` (raíz) | Nuevo | Entrada de Vite. Es una copia de `public/index.html` sin las plantillas `<%= BASE_URL %>` y con `<script type="module" src="/src/main.js">`. **Mientras convivan los dos, si se cambia uno hay que cambiar el otro.** |
| `tools/vite-postcss/` | Nuevo | Paquete local con `autoprefixer` 10 y `postcss-rtl` 2 (PostCSS 8). En la raíz quedan las versiones de PostCSS 7 que necesita Vue CLI. `package.json` lo referencia como `file:tools/vite-postcss`, así que **`package.json` y `tools/` se commitean juntos**. |
| `tools/vite-compat-check/` | Nuevo | Revisión automática de compatibilidad (`check.js`) y barrido de módulos (`barrido-dev.js`). Ver la sección 5. |
| `tools/sync-con-real/` | Nuevo | Script para traer cambios del proyecto real a un clon con Vite. Solo hace falta mientras existan los dos proyectos. |
| `src/assets/css/compat-vue-cli.css` | Nuevo | 56 reglas globales de Vue CLI que Vite no carga junto con las pantallas (sección 6). Se importa al final de los estilos de `src/main.js`. **Se genera a partir del `chunk-common.css` de un build de Vue CLI del propio proyecto real** (comando en la sección 5), no se copia de este clon. |
| `package.json` | Modificado | Scripts, dependencias y versiones (sección 4). |
| `package-lock.json` | Se regenera | Ver el paso 3. |
| `.gitignore` | Modificado | Añadir `dist-vite/`, `*.har` y `*.patch`; **quitar `package.json` de la lista de ignorados** (el real lo ignora). |
| `src/` | Modificado | Adaptaciones de la sección 6. |
| `public/index.html`, `vue.config.js`, `babel.config.js`, `postcss.config.js` | Sin cambios | Siguen siendo de Vue CLI hasta el paso 10. |

## 4. `package.json`

**Scripts (se añaden, no se reemplazan):**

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
| `postcss` | `7.0.39` | Para Vue CLI, en la raíz. |
| `autoprefixer` | `9.8.8` | Para Vue CLI, en la raíz. |
| `vue` y `vue-template-compiler` | `^2.7.16` | `@vitejs/plugin-vue2` exige Vue 2.7. |

**Otras versiones que se cambiaron en este clon** (se probaron juntas; Vue 2.7 es la única estrictamente necesaria): `apexcharts` `^3.54.1`, `axios` `^1.21.0`, `file-saver` `^2.0.5`, `vue-apexcharts` `^1.6.0`, `vue-perfect-scrollbar` `^0.2.1`.

**Dependencias que se quitaron por no usarse** (commit `deleted no used deps`; es opcional y se puede hacer en un commit aparte): `@chenfengyuan/vue-countdown`, `ag-grid-vue`, `algoliasearch`, `apollo-boost`, `apollo-link`, `apollo-link-ws`, `apollo-utilities`, `auth0-js`, `compressorjs`, `dotenv`, `idle-session-timeout`, `idle-vue`, `instantsearch.css`, `jsonwebtoken`, `pusher-js`, `react`, `react-player`, `socket.io`, `subscriptions-transport-ws`, `vee-validate`, `vue-acl`, `vue-awesome-swiper`, `vue-axios`, `vue-axios-cors`, `vue-clipboard2`, `vue-context`, `vue-fullcalendar`, `vue-i18n`, `vue-instantsearch`, `vue-property-decorator`, `vue-socket.io`, `vue-tour`, `vue-tree-halower`, `vue-video`, `vue-video-player`, `vue2-filters`, `vue2-google-maps`, `@fullhuman/postcss-purgecss`, `axios-mock-adapter`, `purgecss` y `vue-element-loading`. Antes de quitar cualquiera en el real, comprobar con `node tools/vite-compat-check/check.js` (informa de los paquetes importados que faltan).

**No quitar `tableexport`** sin declarar antes `xlsx` de forma explícita: `src/vendor/Export2Excel.js` usa `xlsx` por esa vía.

## 5. Revisión automática: `tools/vite-compat-check`

Dos scripts de Node, sin dependencias nuevas y que no modifican nada:

| Comando | Qué hace |
|---|---|
| `node tools/vite-compat-check/check.js` | Recorre `src/` y lista el código que no funciona con Vite. **Bloqueantes:** `require(...)`, `require.context`/`require.ensure`, loaders de webpack (`script-loader!x`), imports de módulos de Node (`http`, `path`...), `<img src="">` y `srcset=""`, `<template lang="html">`, imports relativos o `@/` que no resuelven y paquetes que no están en `package.json`. **A revisar:** `import()` con variable y `@import "~paquete"` en SCSS. Sale con código 1 si hay bloqueantes. |
| `node tools/vite-compat-check/css-global-vuecli.js <ruta>/chunk-common.css` | Genera las reglas de `compat-vue-cli.css` desde el `chunk-common.css` de un build de Vue CLI. |
| `node tools/vite-compat-check/css-equivalencia.js <builds>` | Compara estilos calculados de 21 sondas entre un build de Vue CLI y uno de Vite (requiere `puppeteer-core` instalado fuera del proyecto). Resultado de referencia: sin el archivo de compatibilidad, 17 sondas distintas; con él, 0. |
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

| Archivo `compat-vue-cli.css` + `import` en `main.js` | Estilos globales de Vue CLI (12 clases genéricas: `.alto`, `.tabla`, `.label_inputs`...). Ver la sección 9. Hay que hacer un build de Vue CLI del real y extraer sus reglas con `css-global-vuecli.js`. |

**Optimizaciones propias del clon (lotes 1 y 2, en `MIGRACION-VITE.md`).** No son requisito de Vite: `main.js` (token CSRF solo en métodos que modifican datos), `Main.vue`, `FormatoNewmix.js`, `NotificationDropDown.vue`, `screenNotificacion.vue`, `asesorHome.vue` y `Home.vue`. Se pueden migrar después, en commits aparte, para no mezclar el cambio de herramienta con cambios de comportamiento.

## 7. Orden recomendado de trabajo

1. **Rama y línea base** (sección 2).
2. **Infraestructura:** copiar `vite.config.mjs`, `index.html`, `tools/` y los cambios de `.gitignore`.
3. **Dependencias:** editar `package.json` (sección 4) y ejecutar `npm install`. Revisar con `npm ls vue` que hay una sola copia de Vue. El `package-lock.json` del real está en `.gitignore`: decidir si se versiona (recomendado, para que QA instale exactamente lo probado; ver el caso de pdfmake en `MIGRACION-VITE.md`).
4. **Adaptar `src/`:** ejecutar `node tools/vite-compat-check/check.js` y corregir hasta tener 0 bloqueantes (sección 6).
5. **Desarrollo:** `npm run dev:vite`, y en otra terminal `node tools/vite-compat-check/barrido-dev.js` (1760 módulos en este clon). Abrir login, home de cada rol y las pantallas con gráficos, PDF y Excel.
6. **Build y vista previa:** `npm run build:vite` y `npm run preview:vite`. Pasar la variable de la API para no apuntar a QA por accidente: `PRODUCTION_API_PROLIPA=http://localhost:8000/ npm run build:vite`. El build de este clon tarda unos 180 s, deja 0 apariciones de `require("")` y no debe mostrar avisos `didn't resolve at build time`.
7. **Pruebas funcionales con sesión real por rol** (admin, asesor, estudiante): login, navegación, F5, logout, formularios, 0 respuestas 419/404/5xx. Detalle de qué se probó en `MIGRACION-VITE.md`, sección "Pruebas con sesión real (E5)".
8. **Navegadores:** Chrome, Edge y Firefox. Safari 14 se descartó del alcance por decisión del usuario; `build.target` lo sigue incluyendo.
9. **E7, build por defecto con Vite** (requiere aprobación aparte): ver la sección 8.
10. **E8, retirar Vue CLI y webpack** (requiere aprobación expresa): ver la sección 8, subsección E8.

## 8. E7 y E8: Vite por defecto y retirada de Vue CLI

En este clon **E7 está aplicada** (aprobada por el usuario el 22-dic-2026) y **E8 no**: el plan exige aprobación expresa para retirar Vue CLI. En el proyecto real, ninguna de las dos.

### E7: que `npm run build` use Vite

Cambios (aplicados en este clon; ver `MIGRACION-VITE.md`, "E7: build por defecto con Vite"):

- `package.json`: `"build": "vite build"`, `"preview": "vite preview"`, `"build:vuecli": "vue-cli-service build"` (respaldo), `"serve": "vite"`, `"serve:vuecli": "vue-cli-service serve"`, y `"engines": { "node": "^20.19.0 || >=22.12.0" }`. Se pueden conservar los alias `dev:vite`, `build:vite` y `preview:vite`.
- `vite.config.mjs`: `build.outDir` de `dist-vite` a `dist`, porque el workflow copia `dist/` a `/var/www`. Quitar `dist-vite/` del `.gitignore` solo si deja de usarse.
- `.github/workflows/...yml`: añadir un paso `node -v` antes de `npm install` y confirmar la versión de Node (sección 2); valorar `npm ci` en lugar de `npm install` si se versiona `package-lock.json`.
- `public/.htaccess` ya se copia a `dist/`: reescritura de SPA, `index.html` sin caché y `assets/` con `max-age=31536000, immutable` (los nombres llevan hash). Apache no comprime por defecto: sin compresión, el JS inicial de Vite ronda 1,2 MB y el de Vue CLI 9 MB.
- `public/index.html` no pisa el `index.html` de Vite en la salida (comprobado: la salida contiene `type="module"` y ninguna plantilla `BASE_URL`).
- Probar el despliegue en QA con el respaldo `build:vuecli` a mano antes de dar el cambio por bueno.

### E8: retirar Vue CLI y webpack (solo después de que E7 lleve un tiempo estable en QA)

Cambios previstos, todos reversibles con git:

| Qué | Detalle |
|---|---|
| `devDependencies` que se quitan | `@vue/cli-service`, `@vue/cli-plugin-babel`, `sass-loader`, `script-loader` (sintaxis de webpack que ya no se usa). Revisar si algo en `src/` importa `core-js` antes de quitarlo. |
| Archivos que se borran | `vue.config.js`, `babel.config.js`, `postcss.config.js` (el de Vue CLI; Vite lleva su PostCSS inline en `vite.config.mjs`) y `public/index.html` (queda solo el `index.html` de la raíz). `.eslintrc.js` y el script `lint` dependen de `vue-cli-service`: decidir si se conserva ESLint por separado o se retira. |
| PostCSS | Con Vue CLI fuera, ya no hace falta tener `postcss` 7, `autoprefixer` 9 y `postcss-rtl` 1.7 en la raíz. `tools/vite-postcss` se sustituye por `autoprefixer` 10 y `postcss-rtl` 2 declarados directamente en `devDependencies`, y se borra la carpeta. La lista de paquetes sin `postcss-rtl` de `vite.config.mjs` (`vuesax`, `vue-simple-calendar`) se mantiene tal cual. `tailwindcss` se conserva. |
| Scripts | Quedan `dev`/`serve`, `build` y `preview` de Vite; se borran los `:vuecli`. |
| Efecto en `npm audit` | Desaparece la mayoría de las críticas, que son del toolchain de Vue CLI/webpack. Las de runtime (`jspdf`, `xlsx`...) siguen y se tratan aparte (`MIGRACION-VITE.md`, "Hallazgos de seguridad"). |
| Antes de borrar nada | Tag o rama de respaldo del último commit con Vue CLI funcionando. |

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
| Una pantalla se ve distinta según qué pantallas se abrieron antes | CSS sin `scoped` de componentes que Vite carga por ruta y Vue CLI agrupa en `chunk-common` | Archivo de compatibilidad `src/assets/css/compat-vue-cli.css` (sección 3). Detalle en `MIGRACION-VITE.md`, "Estilos globales de Vue CLI: archivo de compatibilidad" |
| Texto con saltos de línea distinto en Firefox | Vite compila plantillas con `whitespace: "condense"`; Vue CLI conserva el espacio | Decisión (a): no se cambia; revisión de 5 pantallas en `MIGRACION-VITE.md` |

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
- No se copia `.github/` (es el despliegue del real).
- Los archivos con conflicto no se tocan: se resuelven a mano. Cada vez que el real vuelva a usar `require` en un archivo que aquí ya es `import`, saldrá un conflicto; la solución es tomar la lógica del real y convertir el `require` otra vez.
- Anotar en `MIGRACION-VITE.md` la revisión del real sincronizada (en esta fecha: `d2daeb1c4`, 22-dic-2026).
- Después de cada sincronización, `check.js` debe dar 0 bloqueantes antes del commit.

## 11. Lista de verificación final antes de dar la migración por buena

- [ ] `check.js`: 0 bloqueantes. `barrido-dev.js`: todos los módulos con 200.
- [ ] `npm run build:vite` termina sin errores ni avisos nuevos; ningún `require("")` en la salida.
- [ ] Carga de las rutas lazy del router sin fallos (en este clon: 544).
- [ ] Login, navegación, F5 y logout con sesión real en admin, asesor y estudiante; 0 respuestas 419, 404 y 5xx.
- [ ] PDF (reportes y capacitaciones), Excel, gráficos, FilePond, `$vs.loading/notify/dialog` y reproductor de YouTube.
- [ ] Comparación visual con el build de Vue CLI en las pantallas clave, y `css-equivalencia.js` con 0 sondas distintas (CSS global, sección 9).
- [ ] Revisión manual de las 5 pantallas con `white-space: pre*` (lista en `MIGRACION-VITE.md`).
- [ ] Chrome, Edge y Firefox.
- [ ] Versión de Node del job de despliegue `>= 20.19`.
- [ ] Respaldo `build:vuecli` probado.
