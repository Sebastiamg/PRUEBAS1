# Migración de Vue CLI + Webpack a Vite (Vue 2.7.16)

Rama de trabajo: `migracion-vite`. Desde E8 (22-dic-2026) Vue CLI y webpack están retirados de este clon y Vite es la única herramienta. Antes de E7 los comandos `serve` y `build` eran de Vue CLI y Vite usaba solo los `:vite`:

| Comando | Herramienta | Salida |
|---|---|---|
| `npm run serve` / `npm run build` / `npm run preview` (alias: `dev:vite`, `build:vite`, `preview:vite`) | Vite 7.3.8 + `@vitejs/plugin-vue2` 2.3.4 (por defecto desde E7 y única herramienta desde E8, 22-dic-2026) | `dist/` |

`serve` y `dev:vite` son el mismo comando; usan el puerto 8080 con `strictPort` (el que acepta el backend), así que solo puede haber un servidor de desarrollo a la vez.

**Documentos y herramientas:**
- `GUIA-MIGRAR-REAL-A-VITE.md`: procedimiento paso a paso para migrar el proyecto real, con la lista de archivos, versiones, problemas conocidos y lista de verificación.
- Este documento: el registro de cada hallazgo y de las pruebas que lo respaldan.
- `tools/`: scripts de revisión y de sincronización con el real (sección "Herramientas del proyecto").

## Estado de la migración por etapa

Las etapas E0-E9 son el plan de ejecución aprobado sobre las Fases 1-13 del documento de trabajo.

| Etapa | Contenido | Estado |
|---|---|---|
| E0 Línea base | Build de Vue CLI (790 s con caché vacía), `serve` (191 s), sha256 del CSS, browserslist, auditoría | Completada |
| E1 Instalación | Vite 7.3.8, `@vitejs/plugin-vue2` 2.3.4, PostCSS 8 aislado en `tools/vite-postcss` | Completada |
| E2 Configuración | `vite.config.mjs`, `index.html` en la raíz, scripts `dev:vite`, `build:vite` y `preview:vite` | Completada |
| E3 Código | Archivos compatibles con los dos bundlers | Completada |
| E4 Pruebas en navegador (desarrollo) | Ver abajo | Cerrada, con pendientes |
| E5 Producción | Build y `preview` de Vite en navegador, comparado con Vue CLI | Completada (22-dic-2026); queda una revisión con datos reales a cargo del usuario (ver "Pendiente en E5") |
| E6 Informe parcial | Resultados, riesgos aceptados y recomendación (sección "Informe parcial (E6)") | Completada (22-dic-2026) |
| E7 Build por defecto | `npm run build` con Vite (`outDir: 'dist'`) y Vue CLI de respaldo | Aplicada en este clon (22-dic-2026, aprobada por el usuario); ver "E7: build por defecto con Vite" |
| E8 Retirar Vue CLI y webpack | Fase 12 | Aplicada en este clon (22-dic-2026, aprobada por el usuario con la condición de que las pruebas por rol salieran bien); ver "E8: retirada de Vue CLI y webpack" |
| E9 Optimización (opcional) | Fase 13 | — |

**Cierre de E4:**
- **Verificado:**
  - Carga de los 2449 módulos en desarrollo (Chrome, Edge y Firefox).
  - Login, responsive, acceso directo y recarga en las rutas probadas, imágenes, Excel, gráficos, MenuDescuentos y CSS del calendario.
  - Correcciones B1, B2, P3a y pdfmake.
  - Lotes 1 y 2 de rendimiento.
  - Con sesión (HAR del 11-11, 12:31): login, GET autenticados, `POST /historico` y ausencia de 419.
- **Aceptado sin verificar:** el lote 2 con sesión real.
- **Sin probar:**
  - Safari 14.0/14.1 (no hay dispositivo). Después se descartó del alcance por decisión del usuario (ver "Pendiente en E5").
  - PDF en Firefox.
  - PDF de capacitaciones con datos reales.
  - Logout y formularios con sesión.
- **Node en CI:** el workflow fija `node-version: [20.x]` con `actions/setup-node`, de modo que el job usa ese Node y no el instalado en el servidor (22.23.4). Para E7 hay que confirmar que la 20.x que resuelve el job es `>=20.19` (el mínimo de Vite 7), o bien cambiar la matriz, lo que supone modificar el despliegue. Esto bloquea E7, no E5.

## Decisiones

- **Vite 7.3.8**, no 8.x: `@vitejs/plugin-vue2` 2.3.4 solo declara compatibilidad hasta `vite ^7`. Vite 7 requiere Node `^20.19 || >=22.12`.
- **Navegadores (opción B):** `build.target = ['es2020', 'chrome87', 'edge88', 'firefox78', 'safari14']`, para no excluir tablets con iOS 14/15. Sin `@vitejs/plugin-legacy`.
- **PostCSS en paralelo:** Vue CLI usa PostCSS 7 (`postcss` 7.0.39, `autoprefixer` 9.8.8 y `postcss-rtl` 1.7.3 en la raíz). Vite usa PostCSS 8 con los plugins de `tools/vite-postcss` (`autoprefixer` 10.6.2, `postcss-rtl` 2.0.0, `postcss` 8.5.32), cargados inline desde `vite.config.mjs`. No pueden estar los dos en la raíz porque `postcss-rtl@1.7.3` usa `postcss` sin declararlo y falla con PostCSS 8 (`Cannot read properties of undefined (reading 'unprefixed')`). En Vite, `postcss-rtl` no procesa el CSS de `vuesax` ni de `vue-simple-calendar`, igual que en Vue CLI (ver "Reglas de vuesax que no se aplicaban: postcss-rtl").
- **`package.json` referencia `file:tools/vite-postcss`:** `package.json` y la carpeta `tools/` deben commitearse juntos; si no, `npm install` falla.
- **`index.html` de Vite en la raíz.** Vue CLI sigue usando `public/index.html`. Si se cambia uno, hay que cambiar el otro.

## Cambios de código para Vite (E3)

Todos funcionan igual con Vue CLI/webpack 4 y con Vite.

| Cambio | Archivos | Motivo |
|---|---|---|
| `require()` de imágenes estáticas → `import` | `src/store/state.js`, `src/views/docentes/chat/moduleChatState.js`, `src/components/upload/upload.vue`, `src/layouts/components/navbar/components/SearchBar.vue`, `src/layouts/components/navbar/components/I18n.vue`, `src/views/contenidos/editar.vue`, `src/views/contenidos/nuevo.vue`, `src/views/institucion/addlibro.vue`, `src/views/materialapoyo/material_subir/components/upload.vue`, `src/views/pedidos2/pedidos/cobranzas/components/RetencionUpload.vue`, `src/views/asesor/encuestas/EncuestaCertificadoProlipa.vue` | `require` no existe en el navegador con Vite |
| `require()` de imágenes dinámicas → mapa de `import` + método | `src/views/juegos/cartas.vue` (25 archivos de `src/assets/cartas`), `src/views/varios/Varios.vue` (5 de `enlaces/`) | Igual que el contexto de webpack; `import.meta.glob` no compila en webpack 4 |
| `require()` de CSS → `import` | `src/main.js` (iconfont) y 5 vistas con `vue-simple-calendar/static/css/default.css` (como último import, para conservar el orden del CSS) | Igual que arriba |
| `require('jquery')` → `import jQuery from 'jquery'` | `src/main.js` | Se mantiene `window.$ = window.jQuery` en la misma posición |
| `require('./gemaApi')` → `await import('./gemaApi')` | `src/services/gema/gemaSesion.js` | Con Vite fallaba en silencio (el `catch` lo ocultaba) |
| `require('file-saver')` → `import` | `src/views/codigos/combos/components/asignacion/CombosGeneradosImportAsignacionErrorNivel.vue` | Igual que arriba |
| `require('script-loader!file-saver')` → `import { saveAs } from 'file-saver'` | `src/vendor/Export2Excel.js` | Sintaxis exclusiva de webpack; además rompía el escaneo de dependencias de Vite (causa de los 504 y recargas en desarrollo) |
| `require.ensure` → `import().then()` | `src/views/salle/administrador/evaluaciones/PreguntasComponent.vue` | API exclusiva de webpack |
| `import()` con variable → import explícito | `src/views/temporadas/components/Pedidos/Descuentos/MenuDescuentos.vue` | Vite no resuelve imports variables a la propia carpeta (quedaba un 404 en producción) |
| Se quitan imports sin uso de módulos de Node | `src/views/admin/reporteria/material/ReporteTareas.vue` (`http`), `src/views/librosserie/series.vue` (`path`) | Rompían el build de Vite |
| `<template lang="html">` → `<template>` | 13 componentes de `admin/`, `nee_documentos/`, `asesor/planificaciones_agenda/`, `talento_humano/`, `pedidos2/pedidos/proforma/` y `pedidos2/pedidos/reportes/` | `@vitejs/plugin-vue2` busca un preprocesador "html"; vue-loader lo ignoraba |

**Código nuevo del real (dic-2026).** El código que llega del real con cada sincronización puede traer otra vez sintaxis de webpack. Se revisa con `node tools/vite-compat-check/check.js` (ver "Herramientas del proyecto"); así se detectaron y adaptaron los `require` de imágenes de `mentor/`, `desglose_curso.vue` y `desgloselibro.vue`.

Sin cambios en el código: los imports `.vue` sin extensión (los resuelve `resolve.extensions`), los CSS de mathlive (alias), los SCSS (`loadPaths` y alias `~`) y los usos de `process.env` (`define`).

## Pruebas funcionales y correcciones (E4)

Las pruebas de E4 ejecutan en el navegador cada módulo que sirve Vite (Chrome, Edge y Firefox), no solo su transformación. Así aparecieron fallos que el rastreo HTTP de E3 no detectaba. Correcciones autorizadas:

| Cambio | Archivos | Motivo |
|---|---|---|
| `optimizeDeps.include: ['lodash/debounce', 'echarts/lib/echarts']` | `vite.config.mjs` | `vue-echarts/components/ECharts.vue` es un `.vue` dentro de `node_modules`; Vite no escanea sus imports y estas dos dependencias CommonJS llegaban sin convertir al navegador (los gráficos no cargaban) |
| Se quita el import y el registro sin uso de `NotificationDropDown.vue` | `src/views/Home.vue` | Formaba un ciclo con `NotificationDropDown.vue`, que importa `Home.vue`. Con ESM nativo el ciclo lanza `Cannot access ... before initialization`; con webpack quedaba `undefined` en silencio. Home no usaba ese componente en su plantilla |
| `var pdfFonts = require ('pdfmake/build/vfs_fonts.js')` → `import pdfFonts from 'pdfmake/build/vfs_fonts.js'` | `Listado-docentes.vue`, `pdfdocente.vue`, `pdfinstitucion.vue`, `reporteestudiantebarra.vue` (en `src/views/institucion/reportes/components/`) y `src/views/librosserie/gestionliquidacion.vue` | El espacio en `require (` hizo que no se detectaran en E3 |
| `pdfMake.vfs = pdfFonts.pdfMake.vfs` → `pdfMake.vfs = pdfFonts.pdfMake ? pdfFonts.pdfMake.vfs : pdfFonts` | Los mismos 5 archivos | Ver "pdfmake" |

### pdfmake

**Causa (previa a la migración).** pdfmake 0.2.15 (2024-11-02) cambió el formato de `build/vfs_fonts.js`: hasta 0.2.14 hacía `this.pdfMake.vfs = {...}`, y desde 0.2.15 exporta las fuentes directamente (`module.exports = vfs`). `package.json` declara `"pdfmake": "^0.2.0"` y `package-lock.json` está en `.gitignore`, así que cada instalación resuelve la última 0.2.x (hoy 0.2.23, de 2026-01-11). Con ella, `pdfFonts.pdfMake` es `undefined` y la línea `pdfMake.vfs = pdfFonts.pdfMake.vfs` lanza `Cannot read properties of undefined (reading 'vfs')` al cargar el módulo, igual con Vue CLI que con Vite. Fallaban `/reporte/institucion/`, `/reporte/docente/listado`, `/reporte/estudiantes/listado` y `/facturadores/codigos`: la pantalla no llegaba a cargar.

**Solución.** Se mantiene pdfmake 0.2.23; no hace falta actualizarlo ni sustituirlo. La línea nueva acepta los dos formatos (anterior y posterior a 0.2.15), por lo que sigue funcionando aunque una instalación resuelva otra versión 0.2.x.

**Otros usos de pdfmake (sin cambios):**
- `AdminListaCapacitaciones.vue` y `AdminListaEncuestas.vue` (pantalla `/capacitaciones_prolipa_admin`) importan `* as pdfFonts` y solo asignan `pdfMake.vfs` si existe `pdfFonts.pdfMake`, cosa que con 0.2.23 nunca ocurre. Aun así generan PDF correctos: el build de pdfmake publica `window.pdfMake` y, al cargarse después, `vfs_fonts.js` registra las fuentes por su cuenta con `addVirtualFileSystem`.
- `MetricasGlobales.vue` usa el mismo patrón, pero ningún componente lo importa.
- `liquidacionCodigosBarras.vue` importa pdfmake sin usarlo: la descarga está comentada.
- `videos.vue` y `ticketCerrado.vue` solo tienen código comentado.

**Pruebas.** Se ejecutaron con los dev servers de Vite (8080) y de Vue CLI (`vue-cli-service serve --port 8081`), en Chrome y en Edge; no en Firefox. En cada caso, el arnés:
1. Carga el componente con el cargador lazy del router.
2. Genera el PDF:
   - En los 6 casos de los reportes y la liquidación llama al método real de PDF del componente, sin montarlo, con un `this` de prueba que incluye acentos y ñ.
   - En los 2 de capacitaciones, cuyos métodos piden datos al backend, genera un documento sintético con la misma instancia de pdfmake que configura el módulo.
3. Captura la descarga real de `.download()`.
4. Abre el archivo con PyMuPDF.

Resultado en las 4 combinaciones:
- Los 8 casos generan un PDF válido de una página, con Roboto incrustada (Regular, Medium e Italic), el texto completo con acentos, el logo y las tablas.
- En los 6 casos corregidos, `pdfMake.vfs` queda asignado con las fuentes.
- No hay errores de consola nuevos.
- Antes de la corrección fallaban esos mismos 6 casos en ambos bundlers.
- La carga de los 2449 módulos con Vite pasó de 8 fallos a 0.

Quedan pendientes:
- Probar el PDF sobre los builds de producción (E5).
- Probar en Firefox.
- Probar los métodos de capacitaciones con datos reales (requiere sesión).

**Recomendación (sin aplicar):** fijar la versión de pdfmake o versionar `package-lock.json`, para que QA no resuelva otra versión distinta a la probada.

### Rendimiento de la API en desarrollo (diagnóstico, sin cambios)

Las peticiones de 2-3 s con respuestas pequeñas no se deben a la red ni al bundler. Las causa el servidor de desarrollo de la API, que atiende las peticiones de una en una, y el frontend lo agrava con muchas peticiones simultáneas, cada una con su preflight. Fuentes: el HAR de un inicio de sesión real con Vite (admin, `idgrupo=1`) y mediciones con curl y Chrome sin sesión.

- **Servidor de un solo hilo (comprobado).**
  - La API local corre con `php -S 127.0.0.1:8000 server.php` (`php artisan serve`), que atiende las peticiones de una en una; en Windows no admite varios workers.
  - Con curl, 6 peticiones simultáneas terminan escalonadas (TTFB de 0,28 / 0,52 / 0,72 / 0,94 / 1,16 / 1,36 s) y tardan casi lo mismo que en secuencia (1,53 s frente a 1,85 s).
  - En el HAR, las 30 peticiones de la carga de Home terminan una tras otra, con una mediana de 269 ms entre cada una.
  - Una petición sola tarda unos 0,20 s (`sanctum/csrf-cookie`, sin base de datos) y entre 0,22 y 0,27 s con las consultas de `cant_preguntas`, `cant_juegos` o `menu`. La base de datos (10.10.3.201) está en la LAN a menos de 10 ms.
  - El retraso viene de la cola, no de cada petición: cant_preguntas, por ejemplo, esperó 7,7 s en cola y tuvo 3,2 s de TTFB.
- **Un preflight CORS por cada petición (comprobado).**
  - `axios.defaults.withXSRFToken = true` (anterior a la migración) añade `X-XSRF-TOKEN` a las peticiones hacia otro origen (8080 → 8000). Los 28 `OPTIONS` del HAR piden solo esa cabecera.
  - `config/cors.php` responde `Access-Control-Max-Age: 0`, así que no se guarda ningún preflight.
  - Resultado: 28 GET/POST y 28 OPTIONS pasan por el mismo único hilo, es decir, el doble de trabajo. Desde el clic en "Ingresar" hasta la última petición pasaron 18 s.
- **Esperas en el frontend (comprobado en el HAR y el código).**
  - `Main.vue` (`mounted`) hace `await` de `mixin_FormatoNewId()`, que pide `Gettablaconfiguracionparanuevoformato` con `$vs.loading()` a pantalla completa, antes de pedir el menú, el periodo, la institución activa, `userInfo`, los permisos y las configuraciones 9 y 10. En el HAR, esas peticiones salen 8,5 s más tarde que las de Home.
  - Ninguna de esas llamadas lee el resultado del mixin: solo lo usan otras pantallas, desde localStorage. Por tanto podrían lanzarse en paralelo sin alterar dependencias de datos, con un matiz: hoy, si esa petición falla, `mounted` se corta y no se cargan ni el menú ni los permisos.
- **Peticiones repetidas o inútiles.**
  - `permisos/{id}` se pide dos veces, desde `NotificationDropDown.vue` y desde `Main.vue`.
  - `verNotificacionPedidos?tipo=1` se pide dos veces, desde `NotificationDropDown.vue` y desde `screenNotificacion.vue`.
  - `screenNotificacion.vue` pide `mostrarMensajesPedido?id_pedido=undefined`.
  - `user` (al iniciar sesión) y `userInfo` (en `Main.vue`) devuelven el usuario autenticado con distinto contenido (1,5 KB y 2,7 KB), y `userInfo` ejecuta además `Cache::flush()` en el backend.
- **Probables, sin aislar.** El servidor tarda unos 0,2 s por petición, aunque sea trivial. Posibles causas: PHP 7.4.19 sin OPcache (`php_opcache.dll` existe pero no está cargado), la ausencia de `config:cache` y `route:cache` con un `routes/web.php` de 2775 líneas, y `APP_DEBUG=true`.
- **Red y navegador (descartados).** En el HAR, la conexión dura menos de 5 ms y la recepción menos de 8 ms. El tiempo `blocked` es la espera por el servidor. Solo curl tarda unos 0,2 s en conectar con `localhost` (frente a 1 ms con `127.0.0.1`), y Chrome no tiene ese problema.
- **Vite frente a Vue CLI.**
  - Sin sesión, las dos peticiones de la pantalla de login tienen TTFB del mismo orden con ambos (3 corridas), y Vite las lanza antes: entre 0,9 y 1,5 s tras la navegación, frente a 1,7-3,1 s con Vue CLI en desarrollo.
  - Las peticiones las define el código fuente, que es el mismo. Falta comparar el flujo con sesión en Vue CLI: solo hay HAR de Vite.

**Recomendaciones (sin aplicar, requieren autorización):**
- Backend y entorno de desarrollo:
  - Servir la API local con Apache/Nginx de Laragon en lugar de `php artisan serve`. Es la medida principal, porque elimina la cola.
  - Medir después el efecto de OPcache, `config:cache` y `route:cache`.
  - Quitar `Cache::flush()` de `userInfo`.
  - Subir `max_age` en `config/cors.php`. Ayuda poco, porque el preflight se guarda por URL: evita los repetidos, no los de la primera carga.
- Frontend:
  - Lanzar en paralelo las peticiones de `Main.vue` que no dependen del mixin, conservando el manejo de errores.
  - Eliminar los duplicados y la petición con `id_pedido=undefined`.

### Optimizaciones de frontend: lote 1 (O1 y O5 aplicados)

Solo se cambió el frontend; el backend, las dependencias y el despliegue no se tocaron.

**O1 (aplicado).** En `src/main.js`, `axios.defaults.withXSRFToken` pasa de `true` a una función que devuelve `false` para GET y HEAD:
- Los GET dejan de enviar `X-XSRF-TOKEN` y, por tanto, de requerir un preflight `OPTIONS`.
- Las cookies de sesión se siguen enviando (`withCredentials`).
- POST, PUT, PATCH y DELETE conservan el token, que es lo único que verifica `VerifyCsrfToken`.

Verificación sin sesión (Vite en 8080, Chrome, antes y después):
- Los GET pasaron de 3 `OPTIONS` a 0, sin la cabecera y con la cookie de sesión.
- `POST /logout` como invitado responde 204, sin 419; el mismo POST forzado sin token responde 419.
- 6 GET en paralelo tardan 1,44-1,48 s, frente a 2,56-2,71 s antes (3 rondas). Está medido con el backend de desarrollo de un solo hilo; en producción el ahorro es una ida y vuelta por GET, sin medir.
- La carga de 2449 módulos no tiene fallos y solo muestra los errores preexistentes.

Queda pendiente verificar con sesión el login, los formularios reales, el logout y la ausencia de 419, usando los HAR por rol.

**O5 (aplicado y probado).** Se eliminan las peticiones `mostrarMensajesPedido?id_pedido=undefined` sin cambiar el comportamiento cuando hay un pedido seleccionado. Son tres cambios de una línea en dos archivos:

| Archivo | Cambio | Motivo |
|---|---|---|
| `src/views/pedidos/notificaciones/screenNotificacion.vue` (`mounted`) | `if (this.datosEnviar)` → `if (this.datosEnviar && this.datosEnviar.id_pedido)` | La prop vale `{}` por defecto. Las 7 instancias que no reciben un pedido pedían `id_pedido=undefined` y luego la lista |
| `src/views/pedidos/notificaciones/screenNotificacion.vue` (`updatechat`) | `if (me.pedido)` → `if (me.pedido && me.pedido.id_pedido)` | En la vista de lista, `pedido` vale `{}`: una notificación de Pusher con el popup abierto pedía `id_pedido=undefined` |
| `src/layouts/components/navbar/components/NotificationDropDown.vue:621` | `contadorNoLeidos += resultado` → `contadorNoLeidos = resultado` | El hijo oculto emite el mismo total (`ChangecantidadMensajes`, que asigna con `=`). Con `+=`, el resultado dependía del orden de llegada de las respuestas |

**Por qué `=` es correcto en todos los usos de `contadorNoLeidos`** (solo existe en `NotificationDropDown.vue`):
- Se escribe en el valor inicial (`0`), en el evento del hijo (`= e`), en `ejecutarNotificacion` (`= 0` antes de recargar) y en `getNotificaciones`.
- La última siempre recibe el total completo del mismo endpoint (las proformas se suman aparte, en la plantilla).
- Ningún flujo suma valores parciales.

**Por qué el cambio en `updatechat` no altera el caso con pedido.** `pedido` solo toma tres valores:
- `{}`: valor inicial, botón de volver a la lista y `watch` de `cambiarNotificacion`.
- `datosEnviar`: solo cuando trae `id_pedido`.
- La fila pulsada: las notificaciones de pedido siempre traen `id_pedido`.

Con pedido seleccionado se sigue la misma rama que antes. Sin pedido se llama a `getNotificaciones()` directamente, cuando antes se llamaba después de la petición inútil.

**Pruebas** (Vite en 8080, Chrome, sin sesión):
- `NotificationDropDown` se montó con un usuario falso de los grupos 11, 22 y 23.
- Las respuestas de `verNotificacionPedidos` y `mostrarMensajesPedido` fueron datos de prueba simulados en el navegador, con N conocido.
- Pusher estuvo simulado y los POST se abortaron.
- Para forzar el orden de llegada se retrasó 1,5 s la respuesta del padre o la del hijo.

| Prueba (grupos 11, 22 y 23) | Código original | Con O5 |
|---|---|---|
| 5 sin leer, la respuesta del padre se retrasa 1,5 s | 10 | 5 |
| 5 sin leer, la respuesta del hijo se retrasa 1,5 s | 5 | 5 |
| Abrir una notificación | Pedido 1, 2 mensajes | Pedido 1, 2 mensajes |
| Cerrar el popup (2 sin leer) | 2 | 2 |
| Campana o Pusher (4 sin leer), una vez / dos seguidas | 4 / 8 | 4 / 4 |
| `updatechat()` con pedido seleccionado (directo y vía `handleNotification`) | Mensajes del pedido 1 | Mensajes del pedido 1 |
| `updatechat()` en la vista de lista | 1 petición `undefined` | 0; solo recarga la lista |
| Peticiones `id_pedido=undefined` al montar | 1 (grupos 22 y 23) / 3 (grupo 11) | 0 |

Los errores JS son idénticos antes y después, y la carga de los 2449 módulos no tiene fallos. Una versión intermedia que solo cambiaba `mounted` (sin el `=`) duplicaba el contador sin necesidad de forzar el orden, porque la respuesta del hijo pasaba a llegar primero; por eso se revirtió hasta incluir el cambio de `NotificationDropDown.vue`.

Queda pendiente verificarlo con sesión real y eventos reales de Pusher mediante los HAR por rol.

### Optimizaciones de frontend: lote 2 (O2, O3 y O4)

Nomenclatura del lote: O2 = Home oculto, O3 = notificaciones y permisos, O4 = inicialización de `Main.vue`. Solo se cambió el frontend.

| Cambio | Archivo | Efecto |
|---|---|---|
| O4: las peticiones de inicio salen en paralelo; `mixin_FormatoNewId(false)` ya no se espera | `src/layouts/main/Main.vue`, `src/mixins/FormatoNewmix.js` (parámetro `mostrarCarga = true`; `ListadoCombosxTemporada.vue` no cambia) | Ninguna petición posterior dependía del formato: solo lo leen pantallas de pedidos desde localStorage, y Vue monta los hijos antes de `Main.mounted` |
| O4: overlay de carga inicial protegido | `Main.vue` (`iniciarCargaProtegida`, `terminarCargaProtegida`, `finCargaProtegida`) | Ver detalle abajo |
| O3: `userRoot` se lee de la store; se elimina la petición `permisos/{id}` de la campana y su overlay | `src/layouts/components/navbar/components/NotificationDropDown.vue` | Solo `Main.getUserRoot` escribe `userRoot` (`setRoot`), y `limpiarValues` lo pone en `false` en login y logout. Antes, la campana conservaba `true` tras `limpiarValues` |
| O3: se elimina la instancia oculta de `screenNotificacion` de la campana; `RecargarNotificaciones()` llama a `getNotificaciones()` | `NotificationDropDown.vue` | Esa instancia solo refrescaba el contador al cerrar el chat; su evento `rechargeVerificaciones` solo se emitía desde código comentado |
| O3: la instancia del chat del popup se monta solo al abrirlo (`v-if="popupNotificaciones"`) | `src/views/home/asesorHome.vue` | Al cerrar el popup ya se reiniciaba a la lista; no hay cambio visible |
| O2: se elimina `<screenHome>` (Home.vue completo, oculto) de la campana, con su import, sus datos sin uso y la ref | `NotificationDropDown.vue` | Para el grupo 11 montaba un segundo Home en cada pantalla: duplicaba ~14 endpoints y popups |
| Popup obligatorio de cambio de contraseña: lo gestiona solo `Main.vue`, en todas las rutas | `Main.vue` (añadido), `src/views/Home.vue` (se quita su popup, sus datos y sus métodos `handleClose`, `changeRecarge` y `changePassword`) | Una sola instancia que no se destruye al navegar. Vuesax mueve los `vs-popup` al `<body>` y no los retira al destruirse el componente: el popup de Home quedaba huérfano y sin función al salir de `/home` |

**Overlay de carga inicial (O4):**
- Se abre un único overlay al montar `Main` y se cierra cuando terminan, con éxito o con error, `Gettablaconfiguracionparanuevoformato`, el menú y los permisos (`Promise.all` con un `catch` por petición). Un `try/finally` asegura el cierre aunque `mounted` lance una excepción.
- Está dentro de un contenedor propio (`.main-carga-inicial`). Por eso el `$vs.loading.close()` sin argumentos de otros componentes, que solo cierra `body > .con-vs-loading`, no lo alcanza. Mantiene el aspecto del overlay original, con los mismos parámetros.
- Tiene un tope de 60 s: si alguna petición no responde, se libera la pantalla con los permisos mínimos (`userRoot = false`). Si las peticiones terminan después del tope, sus resultados se aplican sin reabrir ni cerrar nada más.
- Se libera en `beforeDestroy`. `revisarCambioClave()` no actúa si el componente ya fue destruido.
- Las peticiones de periodo e institución activa, la configuración del chat y la del fichero no entran en el bloqueo, igual que antes.

**Popup de cambio de contraseña:**
- Se muestra si `id_group != 4` y `change_password == 1`, leído de localStorage (`popupChangePassword.vue` lo actualiza al guardar).
- Se evalúa al terminar la carga inicial y en cada cambio de ruta.
- Si se cierra con un clic en el fondo, vuelve a abrirse. Usa `button-close-hidden`, que da el mismo resultado que la clase `hide-close` de Home. La regla CSS `.hide-close` de Home se conserva porque la usan otros componentes.

**Consultas de notificaciones del asesor (decisión).** Quedan 2 consultas a `verNotificacionPedidos`, con responsabilidades distintas:
1. La campana (`NotificationDropDown`): lista y contador global en todas las pantallas.
2. La tarjeta de mensajes del Home (`asesorHome`, instancia oculta): su contador `cantidadMensajes` y la recarga al cerrar el chat.

Unificarlas exigiría compartir el dato vía store y queda fuera de este lote. La consulta del chat del popup solo se hace al abrirlo. Antes eran 6 (con el Home oculto).

**Pruebas** (Vite en 8080, Chrome, sin sesión; API simulada en el navegador con retardos fijos, POST abortados y Pusher simulado). Se montó el layout `Main.vue` y se tomaron muestras del DOM cada 25 ms.

| Escenario | Antes | Después |
|---|---|---|
| Admin: overlay | 97-1077 y 1303-2107 ms; pantalla libre antes de tener permisos | Continuo de 81 a 1277 ms; nunca libre antes |
| Admin: formato, menú y permisos listos | 2311 ms (en secuencia) | 1277 ms (en paralelo) |
| Otro componente llama a `$vs.loading.close()` | Overlay cerrado a los 309 ms | Sin efecto |
| Fallan formato, menú y permisos | No se pedía el menú y quedaba un overlay colgado | Se libera a los 1276 ms con `userRoot = false` |
| Permisos sin respuesta / responden a los 62 s | — | Se libera a los 60 s; al llegar los permisos se aplican sin errores ni nuevos overlays |
| Logout (`limpiarValues`) | La campana seguía en `userRoot = true` | `false` |
| Peticiones al montar el layout (admin / asesor) | 14 / 28 | 12 / 12 |
| `permisos/{id}` y `verNotificacionPedidos` (layout del admin) | 2 y 2 | 1 y 1 |
| Periodo inactivo (barra lateral de bloqueo) | Aparece | Aparece |
| Popup de contraseña con navegación real `/home` → `/perfil` → `/home` y `/home` → `/soporte` → `/home` (admin y asesor con `change_password = 1`) | 2 visibles fuera de `/home` (uno huérfano) | 1 visible siempre; 0 huérfanos de contraseña; se reabre tras un clic en el fondo; tras un cambio exitoso desaparece y no vuelve |
| `change_password = 0` (admin y asesor) y estudiante con `change_password = 1` | — | 0 popups |
| Chat de pedido, contadores, campana y `updatechat` (grupos 11, 22 y 23); chat y contador de `asesorHome` | — | Correctos, sin `id_pedido=undefined` |
| Carga de los 2449 módulos | 0 fallos | 0 fallos, mismos errores preexistentes |

**Verificaciones adicionales:**
- **Cobertura del overlay protegido:** su rectángulo coincide con el viewport (1366×768) y `elementFromPoint` cae en el overlay en 5 puntos. Su estilo calculado es idéntico al de `$vs.loading()`: `fixed`, `z-index` 300000, fondo `rgba(255,255,255,0.6)`. La regla `position:absolute!important` de Vuesax solo aplica dentro de `.vs-con-loading__container`.
- **Entrada directa a `/perfil`,** sin cargar Home ni su CSS: 1 popup con la misma geometría que en `/home`. `.holamundo` no tiene CSS en el proyecto.
- **Sesión bloqueada (`session_locked`):** redirige a `/`, limpia la sesión local, no abre el overlay y no pide formato, menú ni permisos.
- **`$destroy()` de `Main` a mitad de la carga:** el contenedor se retira; al llegar las respuestas no reaparece nada y el popup no cambia.
- **Navegación real por los 3 roles:** `periodo_id`, `region` y `descripcion_periodo` se escriben al entrar en `/home`; Home se monta solo en `/home`.
- **Cambio de contraseña:** el backend devuelve el usuario con `change_password = "0"` y `popupChangePassword.vue` lo guarda en localStorage. `Main` lo relee y no vuelve a mostrar el popup.

Los tiempos son de una API simulada con retardos fijos. Cuando fallan las peticiones esenciales, la pantalla se libera con el menú vacío y `userRoot = false`, sin aviso al usuario. Mostrar un aviso queda pendiente de decisión.

Siguen acumulándose huérfanos de otros popups ocultos (inactivos) al destruirse Home u otras pantallas. Es la misma fuga de Vuesax, previa a la migración, y no se tocó.

Queda pendiente la verificación con sesión real mediante los HAR de admin, asesor y estudiante, y la revisión visual del overlay y del popup.

### Build de producción: vue-youtube y `require("")`

Revisión de un parche externo (`vite_fix_vue_youtube.patch`) que proponía `optimizeDeps.include: ['vue-youtube']` y `build.commonjsOptions.transformMixedEsModules: true`.

**Diagnóstico (comprobado):**
- `node_modules/vue-youtube/dist/vue-youtube.esm.js` (v1.4.0) es ESM, pero en la línea 66 hace `var player = require('youtube-player')` a nivel de módulo.
- **Build:** Rollup deja ese `require` sin convertir. Con `vite preview` y cargando el componente lazy de las 544 rutas del router, **31 rutas fallaban** con `require is not defined`: foros, videos, desglose de tema y unidad, proyectos, `/v/:env`, `/listaActividades`, etc. Son las 23 vistas que importan vue-youtube.
- **Desarrollo:** no fallaba. Vite ya pre-empaquetaba `vue-youtube` con esbuild, que incluye `youtube-player`: 0 fallos en las 544 rutas y el reproductor se monta. Por eso la línea `optimizeDeps.include` del parche no hace falta.
- **Vue CLI:** no le afecta.

**Corrección aplicada (`vite.config.mjs`):** un alias `vue-youtube` → `vue-youtube/dist/vue-youtube.common.js`. Es el build CommonJS del mismo paquete; Rollup sí lo convierte, y exporta `default`, `Youtube` y `getIdFromUrl` (en `src` solo se usan `default` y `getIdFromUrl`).

**Por qué no se aplicó `transformMixedEsModules`:** también corrige el fallo, pero es global. Cambió 142 chunks (todos importan un nuevo `_commonjs-dynamic-modules`) y alteró el código de `moment`, `html2pdf.es` y crypto-js, que no tenían relación con el fallo. El alias solo cambia los chunks que importan vue-youtube y renombres al minificar.

| Prueba (544 rutas lazy, montaje de `<youtube>`) | Build base | Build con parche | Build con alias | Desarrollo base | Desarrollo con alias |
|---|---|---|---|---|---|
| Rutas con fallo | 31 (`require is not defined`) | 0 | 0 | 0 | 0 |
| Reproductor de YouTube (iframe y `player`) | No registrado | Sí | Sí | Sí | Sí |
| Chunks distintos frente al base | — | 142 | 31 | — | — |

**Limitaciones de la prueba del reproductor:**
- Se comprobó que `<youtube>` se monta, que se crea el iframe `youtube.com/embed/...?enablejsapi=1` y que el componente obtiene su objeto `player`. Para eso hace falta que el navegador alcance `youtube.com`, porque la API del iframe se descarga de internet.
- No se reprodujo ningún video completo ni se probaron controles, eventos de reproducción ni sesión.

En estas corridas el único error de página registrado fue N1 (`Cannot access 'server'`, minificado como `Yn`). **Corrección posterior:** solo se escuchaba `pageerror`; los `console.error` no se registraban y ocultaron el fallo de vuesax (ver "vuesax y las copias de Vue" en E5).

**`require("")` en imágenes con atributos vacíos (corregido en E5).** En el build, `@vitejs/plugin-vue2` convierte un `src=""` o un `srcset=""` de `<img>` en `require("")`, que falla al renderizar. En desarrollo quedan como `""` y en Vue CLI no ocurre. Se eliminaron los atributos vacíos, sin cambiar nada más:
- `src/views/estudiantes/cursos.vue`: los 9 `srcset=""` (líneas 63 a 95).
- `src/views/gestion_matricula/administrador/listado_matriculas.vue:625`: `<img src="" alt="">` → `<img alt="">`.

Después del cambio ninguno de los dos builds contiene `require("")`.

## Producción (E5)

Builds hechos en el scratchpad, sin tocar `dist/` ni `dist-vite/`:
- Se pasó `PRODUCTION_API_PROLIPA=http://localhost:8000/` en el comando para no apuntar a la API de QA. `loadEnv` de Vite y el dotenv de Vue CLI dan prioridad a la variable del entorno sobre `.env`.
- Ambos se sirvieron con `vite preview`: el de Vite en el puerto 8091 y el de Vue CLI en el 8092, porque el 8080 lo ocupaba el servidor de desarrollo.
- Se probaron en Chrome, con la API local simulada en el navegador o abortada (no se tocó ningún backend) y Pusher simulado.

| Prueba | Vue CLI | Vite |
|---|---|---|
| Build | OK, 797 s (caché invalidada) | OK, 161 s |
| Carga del componente lazy de las 544 rutas | 0 fallos | 0 fallos |
| `<youtube>` (iframe y `player`) | Sí | Sí |
| PDF (8 casos de pdfmake) | 8 válidos | 8 válidos, **idénticos** a los de Vue CLI (bytes, texto y fuentes) |
| Gráficos: vue-echarts, vue-apexcharts y vue-chartjs montados con datos de prueba | Dibujan | Dibujan; mismo número de píxeles pintados |
| Excel (`exportToExcel` real de `listadoAcortador`, descarga abierta con openpyxl) | `.xlsx` válido (15 501 bytes, encabezado y 2 filas) | Igual |
| Render de las pantallas corregidas (`/estudiante/cursos` con su modal y `/matricula/listado_matriculas`) | Se dibujan, 7 y 1 imágenes | Se dibujan, 7 y 1 imágenes. El build anterior a la corrección daba `require is not defined` en ambas |
| Navegación directa y F5 sin sesión (8 rutas) | Protegidas → `/`; `/gema` → `/gema/login`; inexistente → 404 | Igual |
| JS/CSS transferidos en el login (gzip de `vite preview`) | JS 4 archivos / 3077 KB; CSS 287 KB | **JS 3 archivos / 314 KB**; CSS 265 KB |
| Añadido por la primera ruta autenticada (`/home` de admin) | JS 3 peticiones / 800 KB; CSS 3 / 102 KB | JS **41 peticiones** / 783 KB; CSS 17 / 33 KB |
| Peticiones a la API en esa ruta | 21 | 21 |
| Errores de página (solo `pageerror`; incompleto, ver la corrección más abajo) | Sin sesión: `Cannot read properties of null` (usuario `null`, ya documentado) | Lo mismo, más N1 (`Cannot access 'Yn'`), igual que en desarrollo. No registró el fallo de vuesax, que salía por `console.error` |

**Comparación de capturas** (1366×768, mismas respuestas simuladas; porcentaje de píxeles distintos):

| Pantalla | Diferencia |
|---|---|
| Login, Home de admin y Home de estudiante | 0 % |
| Perfil, soporte y reporte de institución | 0,08-0,6 %; 0 % tras la corrección de `postcss-rtl` (ver "Reglas de vuesax que no se aplicaban") |
| Home del asesor | 3,9 %; 0 % tras la corrección del punto 2 |
| 404 | 93 %; 0 % tras la corrección del punto 1 |

**Diferencias encontradas:**
1. **Fondo de las páginas de página completa (`.layout--full-page .bg-img`), visible en el 404. Corregido.**
   - `src/assets/scss/vuexy/_misc.scss` usaba `url("../images/pages/bg_plataforma.jpg")`, escrita relativa a `main.scss` (como espera webpack).
   - Vite resuelve las `url()` relativas de los parciales Sass desde el propio parcial: no encontraba la imagen, lo avisaba en el build (`didn't resolve at build time`) y la página quedaba sin fondo.
   - Era la única `url()` sin resolver del build.
   - **Probado antes `url("../../images/pages/bg_plataforma.jpg")` (relativa al parcial), descartado:**
     - Vite la resuelve.
     - **El build de Vue CLI falla:** `Can't resolve '../../images/pages/bg_plataforma.jpg' in '...\src\assets\scss'`. css-loader resuelve desde `main.scss`.
     - Se revirtió.
   - También se descartó `url("~@/assets/images/pages/bg_plataforma.jpg")`, por usar la convención `~` de webpack.
   - **Corrección aplicada** (Sass estándar, sin convenciones de un bundler):
     ```scss
     $bg-plataforma: "../images/pages/bg_plataforma.jpg";
     // ...
     background-image: url($bg-plataforma);
     ```
     - Vite no reescribe las `url()` que empiezan por una variable sin comillas (`skipRebaseUrls`), así que la resuelve desde `main.scss`.
     - Sass produce el mismo `url("../images/...")` que ya usaba webpack.
   - **Validación** (builds nuevos servidos en los puertos 8097 y 8098):
     - Vite 138 s, OK, y ya no da el aviso `didn't resolve at build time`. Resuelve a `/assets/bg_plataforma-BYCc8Y3N.jpg`.
     - Vue CLI 151 s, OK, con los mismos avisos que antes. Resuelve a `../img/bg_plataforma.5d6694cd.jpg`.
     - La captura del 404 coincide al 0,0 % entre los dos builds. En Vite, frente al build anterior, solo cambia el 404; en Vue CLI no cambia nada (0-0,01 %).
     - Los errores de página son los mismos de antes.
     - En desarrollo también resuelve: `/src/assets/images/pages/bg_plataforma.jpg`, 200.
2. **Home del asesor: las tarjetas de la primera fila miden 270 px en Vite y 360 px en Vue CLI. Corregido.**
   - `src/views/proyectos/crearWebQ.vue` define `.alto { height: 360px; display: inline-block; }` en un `<style>` sin `scoped`.
   - Vue CLI lo empaqueta en `chunk-common.css`, que se carga en todas las pantallas, y esa regla alcanza a las tarjetas del asesor, que también usan la clase `alto`.
   - Vite solo carga ese CSS al abrir esa pantalla.
   - **Corrección:** en el `<style scoped>` de `src/views/home/asesorHome.vue` se añadió `.vx-card.alto { height: 360px; display: inline-block; }`. Solo alcanza a las tarjetas `<vs-card class="p-5 vx-card alto">` de ese componente:
     - 5 activas, que se muestran: Evidencias, Comentarios - pedido, Solicitudes de docentes, Escuelas y Contratos.
     - 2 dentro de un comentario HTML, que no se renderizan: Planificaciones y Tickets abiertos.
   - No se tocó `crearWebQ.vue` ni se añadieron estilos globales.
   - **Validación** (builds nuevos servidos en los puertos 8095 y 8096):
     - Las 5 tarjetas activas miden 315×360 px con `inline-block` en los dos builds, y la captura del Home del asesor coincide al 0,0 %.
     - En Vite, frente a la captura anterior, solo cambia esa pantalla; en Vue CLI no cambia nada (0-0,01 %).
     - Los errores de página son los mismos de antes y las 544 rutas cargan sin fallos.

**Notas de medición:**
- Los KB son gzip de `vite preview`. El `.htaccess` de QA no configura compresión, así que Apache podría servir los tamaños sin comprimir: unos 9 MB de JS inicial en Vue CLI frente a 1,2 MB en Vite.
- El tiempo del build de Vue CLI (797 s frente a 316 s en el diagnóstico) seguramente se debe a que la caché se invalidó al cambiar el código y la variable de entorno; no se aisló la causa.
- El render en el build solo se probó en las pantallas citadas. Las capturas usan una API simulada que devuelve casi todo vacío.

**Alcance de los estilos globales (hallazgo corregido el 22-dic-2026; ver "Estilos globales de Vue CLI: archivo de compatibilidad").**
- El `chunk-common.css` de Vue CLI tiene 532 reglas sin `scoped`, que se aplican a todas las pantallas una vez cargado. 520 de ellas no están en el CSS inicial de Vite, sino repartidas en 63 CSS de pantallas.
- Por eso, en Vite el aspecto de una pantalla puede depender de qué pantallas se visitaron antes en la sesión.
- La mayoría tienen nombres específicos; el riesgo real está en las clases genéricas (`.alto`, `.enlace`, `.disabled-link`...).
- **Análisis por clase (E5):** se cruzaron esas reglas con las plantillas que usan cada clase y con las rutas que cargan cada componente.
  - Es un análisis estático. Solo se comprobaron en el navegador los casos de `.alto` en `/home` (abajo).
  - Cada regla de `chunk-common.css` se asigna al archivo cuyo `<style>` sin `scoped` contiene sus declaraciones; si no se encuentra (29 selectores), se asigna por clases.
  - Se validó con el `asesorHome.vue` anterior a su corrección: detecta `.alto` en `/home`.
  - 44 clases (o grupos de clases) se usan en pantallas que no cargan el componente que las define. En la mayoría, el componente que las usa ya tiene su propia regla para esa clase, así que solo cambia lo que no redefine.
  - En 12 casos el componente usa la clase sin ninguna regla propia. Ahí, al abrir la ruta directamente (URL + F5), Vite no aplica nada de esa clase y Vue CLI sí:
    - `.tabla`: `/tablero/gerencia` (`gema/TableroN3.vue`); `/formatos_pedidos`, `/listadoObsequios`, `/listadoPedidos/pedidos/bodega` y `/pedidos/gerencia/` (`Pagos2Listado.vue`).
    - `.borde-unidad`: `/admin/editarDocumentos`, `/verpropuesta`, `/verpropuestaAdmin`, `/verpropuesta2`, `/verpropuestaAdmin2`, `/colegios/verpropuesta2` y las de propuestas del director.
    - `.alto` (la misma clase que movía las tarjetas del asesor): `/home` (director y admin de Salle, confirmado abajo), `/estudiante/ver_proyecto`, `/estudiante/ver_proyecto2`, `/ver_quest2`, `/verProyectosAdmin2`, las de proyectos del director y `/salle/preguntas`.
    - `.loading-spinner`: `/pedido/administrador/todoPedidos` (`pedidos/facturacion/Ventas/DocumentoVenta.vue`).
    - `.informacionformhijo2` (`z-index` de un popup): `/formatos_pedidos`, `/listadoObsequios`, `/listadoPedidos/pedidos/bodega`, `/pedidos/gerencia/`.
    - `.letra2`: actas de guías de bodega en `/formatos_pedidos`, `/home/bodega`, `/listadoObsequios`, `/pedidos/gerencia/`.
    - `.asig-select`: `/matricula/niveles`, `/matricula/listado_matriculas`, `/usuarios`, `/nee_documentos`.
    - `.label_inputs`: `/home`, `/revisiones/verificaciones`, `/listado_pedidos_asesor/:id/:label`.
    - `.text`: `/docente/curso/necesidad/educativas`, `/estudiante/necesidades-educativas`.
    - `.button-7`: `/salle/docente/evaluacion`.
    - Solo al imprimir: `.no-print` (`/asis_gerencia/general`, `/asis_gerencia/orden_trabajo`, `/home`, `/formatos_pedidos`, `/listadoObsequios`, `/listado_pedidos_asesor/:id/:label`, `/pedidos/gerencia/`) y `.mi-clase-de-tabla` (`/panel-administrativo`).
  - Clases con varias definiciones distintas sin `scoped` (`.alto`, `.tabla1`, `.tabla2`, `.label_inputs`, `.enlace`): en Vue CLI se aplican todas y en Vite solo las de los componentes que la ruta ya cargó. Hay 23 combinaciones de componente y ruta que cargan alguna definición pero no todas, casi todas en plantillas de impresión o exportación de pedidos.
  - Se descartó el menú horizontal (`layouts/components/horizontal-nav-menu`): usa `.menu-header` y `.menu-items`, pero no se pinta porque `themeConfig.js` tiene `mainLayoutType: 'vertical'`.
  - **Confirmado en el navegador** (Chrome, sesión simulada, `/home` abierto directamente). Es el mismo caso que las tarjetas del asesor: `.alto { height: 360px; display: inline-block; }` de `crearWebQ.vue` llega en Vue CLI y en Vite no. **Corregido el 22-dic-2026.**

| Rol (`id_group`) | Componente | Vue CLI (8098) | Vite (8105) |
|---|---|---|---|
| Director (10) | `src/views/homesGroup/HomeDirectorExtras.vue` (1 tarjeta) | 324×360, `inline-block` | 324×190, `block` |
| Admin Salle (12) | `src/views/homesGroup/HomeSalleAdmin.vue` (5 tarjetas) | 329×360, `inline-block` | 329×190, `block` |
| Docente (6) | `src/views/home/docenteHome.vue` ("Libros" y "Evaluaciones") | 124×206, `inline-block`: tarjetas estrechas, del ancho del contenido | 315×204, `block`: ocupan la columna |

  - El docente tiene su propia regla `.alto` (`height: 100%`, en `<style scoped>`). Solo le llega el `display: inline-block`, que en Vue CLI encoge las tarjetas.
  - Corrección: se eligió un CSS que se carga siempre (`src/assets/css/compat-vue-cli.css`), no llevar cada regla a su componente; ver la sección siguiente.

**Fondo `.bg-img` (punto 1):**
- Lo usan `src/views/pages/Error404.vue` y su copia (`pages - copia/Error404.vue`).
- Antes de la corrección también fallaba en desarrollo: Vite servía `url("images/pages/bg_plataforma.jpg")`. E4 no lo detectó porque solo capturó el login.

### Estilos globales de Vue CLI: archivo de compatibilidad y CSS de librerías (E5, corregido)

**Decisión (22-dic-2026).** El objetivo de la migración es que la plataforma se vea igual que con Vue CLI. Vue CLI aplicaba a toda la aplicación el CSS sin `scoped` de los componentes compartidos (archivo `chunk-common.css`) y el CSS de librerías que importan varias pantallas; Vite lo reparte por pantalla. Se descartaron dos alternativas:
- **`build.cssCodeSplit: false`:** metería todo el CSS de la aplicación en el archivo inicial. El CSS total del build es de unos 6,7 MB (607 archivos) y el inicial ya pesa 2,4 MB; sería inaceptable.
- **Llevar cada regla al componente que la usa:** son decenas de clases y de ids usados en decenas de rutas, con varias definiciones por clase; habría que tocar muchos componentes y repetir las reglas.

**Archivo de compatibilidad.**
- `src/assets/css/compat-vue-cli.css` (303 reglas, unos 26 KB, unos 5 KB comprimidos; 317 con el código del 22-dic, 303 con el del 23-dic: el número cambia porque el real mueve CSS entre componentes) recoge, en el orden original, las reglas sin `scoped` de `chunk-common.css` cuyo selector es de elementos HTML, de Vuesax (`.vs-table`, `.vs-dialog`...) o de clases e ids que usan 2 o más archivos de `src/` (`.alto`, `.tabla`, `.label_inputs`, `#botonreporte`...). Las clases que solo existen en un componente se quedan donde están. Incluye los `@keyframes` que esas reglas usan.
- Se importa en `src/main.js` después del resto de estilos, así que queda dentro del CSS inicial y gana a las reglas de igual especificidad que se cargan antes.
- Se genera con `node tools/vite-compat-check/css-global-vuecli.js <ruta>/chunk-common.css` a partir de un build de Vue CLI: convierte las reglas compiladas a forma de código fuente (quita el prefijo `[dir]`, que `postcss-rtl` vuelve a generar, y los prefijos de proveedor, que vuelve a poner `autoprefixer`). Pegar reglas compiladas habría producido `[dir] [dir]`, que nunca coincide. Con Vue CLI retirado de este clon (E8), ese build se hace en el proyecto real, que sigue usando Vue CLI, o en una rama anterior a E8.
- La primera versión (56 reglas, solo 12 clases elegidas a mano) no bastó: la prueba por rol (sección siguiente) encontró otros dos efectos que esa lista no cubría. Por eso la selección pasó a ser automática.
- Con Vue CLI las reglas quedan duplicadas con las de sus componentes (mismos valores), sin efecto.

**CSS de librerías.** `src/main.js` importa `flatpickr/dist/flatpickr.css`, `katex/dist/katex.min.css` y `mathlive/mathlive-static.css`. Comparación de selectores de cada CSS de librería con el CSS inicial de cada build:

| CSS de librería | Selectores | En Vue CLI (app + vendors + common) | En el CSS inicial de Vite (antes) | Pantallas que usan la librería sin importar su CSS |
|---|---|---|---|---|
| `flatpickr` | 167 | 163 | 8 | **23** |
| `katex` | 369 | 369 | 1 | 1 (`src/utils/renderLatex.js`, que usan varias pantallas) |
| `mathlive-static` | 140 | 140 | 1 | 1 (`renderLatex.js`) |
| `filepond`, `vue2-dropzone`, `quill`, `vue-form-wizard`, `vue-simple-calendar` | 139 / 66 / 117-323 / 73 / 19 | todos | 0-1 | 0 (cada pantalla que los usa importa su CSS) |
| `vue-select`, `prismjs` | 55 / 37 | todos | todos | — |

Sin esos tres `import`, el calendario de flatpickr de `/perfil` se pintaba **sin estilo, pegado al final de la página** (`display: block`, `position: static`, 334×196 px debajo del contenido); con Vue CLI estaba oculto. Los otros CSS no hacen falta globalmente porque todas las pantallas que usan esas librerías importan su CSS; si se añade una pantalla que no lo haga, hay que importarlo en la propia pantalla o en `main.js`.

**Verificación 1: sondas de estilo calculado** (`tools/vite-compat-check/css-equivalencia.js`, Chrome, sin sesión). Cada una de las 19 sondas es un elemento con una clase global (las tablas incluyen su `td`); se comparan 36 propiedades entre el build de Vue CLI con su `chunk-common.css` y el de Vite:

| Build de Vite | Sondas iguales a Vue CLI | Sondas distintas |
|---|---|---|
| Sin el archivo de compatibilidad | 4 | **15** |
| Con el archivo de compatibilidad | **19** | **0** |

No hay sondas de `.button-7` ni `.disabled-link`: la selección automática no las incluye a propósito, porque solo las usa el componente que las define.

**Verificación 2: pruebas por rol** (sección siguiente): 30 de 30 rutas sin diferencias.

### Pruebas por rol: Vue CLI frente a Vite (E5, 22-dic-2026)

**Qué es.** Para cada perfil, las mismas pantallas se abren en el build de Vue CLI y en el de Vite, con la misma sesión simulada, y se comparan. No necesita backend, base de datos ni credenciales: `tools/vite-compat-check/visual-por-rol.js` sirve los dos builds desde disco y responde en el navegador a toda petición de la API.

**Método.**
- Perfiles (`id_group`): admin (1), asesor (11), docente (6), estudiante (4), director (10), admin de Salle (12), facturador (22) y sin sesión. En total, 30 rutas: `/home`, `/perfil`, `/soporte`, `/usuarios`, `/unidadesTemas`, `/a_periodos`, `/asis_gerencia/general`, `/p_pedidos`, `/reporte/institucion/`, `/matricula/listado_matriculas`, `/admin/nuevoDocumento`, `/capacitaciones_prolipa_admin`, `/asesor/planificaciones`, `/docente/cursos`, `/docente/libro/desgloselibro`, `/estudiante/cursos`, `/estudiante/libros`, `/restaurar` y una ruta inexistente.
- Sesión: `localStorage` (`usuario`, `tk`, `last_activity`) y respuestas simuladas de `user` y `userInfo`; `periodoInstitucion` devuelve `1` e `institucionActiva` `[{estado:1}]` (si no, `Main.vue` tapa toda la pantalla con la barra de bloqueo). El resto de la API devuelve `[]`, así que las tablas salen vacías. Las hojas de estilo y los scripts de otros hosts (CDN, Google Fonts) se responden vacíos, con un `Pusher` falso.
- Se compara, por ruta y en cada build: captura de **página completa** de 1366 px de ancho (píxeles distintos con `pixelmatch`), alto de la página, longitud del texto visible, URL final, errores de consola y de página.
- Los builds se hicieron con `PRODUCTION_API_PROLIPA=http://localhost:8000/`, que es el host que simula el script.

**Qué se aprendió del propio método** (las tres primeras pasadas no valían):
1. Un `@import` de Google Fonts abortado hace que Chrome dispare error en el `<link>` de `chunk-common.css`: Vue CLI mostraba la pantalla en blanco. Hay que responder vacío, no abortar.
2. Sin `periodoInstitucion` e `institucionActiva`, las 30 pantallas quedaban tapadas por la barra de bloqueo: los píxeles salían iguales porque solo se veía esa barra. La longitud del texto visible (casi 0) lo delató.
3. La captura solo de la ventana (768 px) no ve lo que hay más abajo. La diferencia del calendario de flatpickr estaba bajo el pliegue y solo la mostró el texto visible y, después, la página completa.

**Hallazgos** (todos corregidos; el resultado final está abajo):

| Hallazgo | Dónde | Causa | Corrección |
|---|---|---|---|
| Calendario de flatpickr sin estilo, al final de la página (en Vue CLI estaba oculto) | `/perfil` de los 5 perfiles con sesión | 23 pantallas usan `flat-pickr` sin importar `flatpickr.css`; en Vue CLI el CSS llegaba por otras pantallas | `import 'flatpickr/dist/flatpickr.css'` en `main.js` (y los de katex y mathlive) |
| Cabecera, relleno y bordes de las tablas de Vuesax (`vs-table`) distintos | `/home`, `/unidadesTemas` y `/usuarios` del admin (835 frente a 820 px de alto en `/home`) | Un componente tiene reglas `.vs-table ...` sin `scoped`; en Vue CLI afectaban a todas las tablas | Archivo de compatibilidad (selección automática) |
| Botón con icono de carpeta visible | `/reporte/institucion/` (1345 frente a 1383 px de alto) | 5 componentes definen `#botonreporte { display: none }` sin `scoped` y Vue CLI lo ocultaba en todas partes; Vite lo mostraba | Archivo de compatibilidad |

**Resultado final** (build de Vite con las correcciones frente a Vue CLI, 22-dic-2026): **30 de 30 rutas con 0 píxeles distintos, el mismo alto de página y el mismo texto visible**, y 0 errores que existan solo en Vue CLI. La única diferencia de errores es una en Vite en las 30 rutas: `Cannot access 'Or' before initialization` (ciclo `main.js` ↔ `store/actions.js`, ya documentado como N1; no cambia lo que se ve).

**Repetición tras la sincronización del 23-dic-2026** (222 archivos nuevos del real). El build de Vue CLI se hizo **en el proyecto real** (ya no existe en este clon), con su propio `node_modules`, y se regeneró `compat-vue-cli.css` de su `chunk-common.css` (de 317 a 303 reglas: entró CSS nuevo de timeline, calendario y preguntas, y salieron reglas que el real movió a sus componentes). Resultado: **29 de 30 rutas idénticas** (0 píxeles, mismo alto y mismo texto). La trigésima, `/reporte/institucion/` del admin, sale **en blanco con Vue CLI** (`Cannot read properties of undefined (reading 'vfs')`: el error de pdfmake 0.2.15 que ya existía en el real, ver pdfmake) y con contenido en Vite, que lleva la corrección. No es una regresión: Vite muestra la pantalla que el real no puede mostrar. Además hay 28 errores de página que solo salen en el build de Vue CLI del real (`reading 'protocol'` en `chunk-vendors`, de alguna dependencia vieja del real; no impiden pintar nada) y 1 error de consola solo en Vite en esa misma ruta (`reading 'filter'`, por los datos vacíos del script).

**Qué no cubre.** Las pantallas se probaron sin datos (tablas vacías) y sin interacción: no se abrieron popups, selects ni formularios, no se subieron archivos y no hubo pruebas en Edge ni Firefox en esta ronda (sí en las de E5 anteriores). Lo más probable que aparezca con datos reales son nuevas fugas de CSS global como las anteriores; el método para encontrarlas y la herramienta para corregirlas están descritos arriba.

### Cinco pantallas con `white-space: pre-line` y `pre-wrap` (E5, 22-dic-2026)

Prueba de la decisión (a) de "Diferencia detectada en Firefox: espacios en blanco". `tools/vite-compat-check/espacios-blanco.js` compila el HTML exacto de cada pantalla con las dos configuraciones (`{ preserveWhitespace: false }` de Vue CLI y `{ whitespace: 'condense' }` de Vite), con el CSS de su archivo, en Chrome y con 3 textos (una línea, varias líneas con una línea en blanco y sangría, y un párrafo largo): 15 casos.

| Pantalla | Texto de varias líneas, alto con Vue CLI | Alto con Vite | Diferencia |
|---|---|---|---|
| `Home.vue`: observación del admin (`pre-line`) | 207,6 px | 183,8 px | 1 línea en blanco más con Vue CLI |
| `ResponderEncuesta.vue`: enunciado (`pre-line`) | 248 px | 186 px | 2 líneas en blanco más |
| `compra_orden_trabajo.vue`: observación (`pre-line`) | 144 px | 126 px | 1 línea en blanco más |
| `Visualizar_Fichero_Para_Copiar.vue`: observación (`pre-wrap`) | 179,1 px | 134,3 px | 2 líneas en blanco más y la sangría de la plantilla en la primera línea |
| `preFacturas.vue`: motivo de anulación (`pre-wrap`) | 152 px | 120 px | 2 líneas en blanco más |

**Conclusión:** no es un defecto de Vite. Con Vue CLI el texto sale con 1 o 2 líneas en blanco arriba y abajo (y, con `pre-wrap`, con la sangría del código de la plantilla en la primera línea); con Vite empieza directamente. El texto no se pierde ni se corta en ningún caso. Las pantallas de Vite quedan algo más compactas que las actuales. Si se quisiera la apariencia exacta de Vue CLI, la alternativa (b) sigue disponible (`whitespace: 'preserve'`), con el efecto de imitar también los espacios en el resto de la aplicación.

### vuesax y las copias de Vue en el build (E5, corregido)

**Síntoma (solo en el build de Vite, en Chrome y en Edge):**
- `$vs.loading()`, `$vs.loading({ container })`, `$vs.notify()` y `$vs.dialog()` no se pintaban. Cada llamada daba `TypeError: Cannot read properties of undefined (reading 'toLowerCase')`.
- Tampoco se pintaba el spinner del overlay de carga inicial de `Main.vue` (lote 2): el contenedor se creaba, pero el spinner no.
- Alcance en `src`: `$vs.loading(` 2467 llamadas en 940 archivos, `$vs.notify(` 6262 en 920 y `$vs.dialog(` 334 en 236 (231 con `accept:`, es decir, confirmaciones que no se podían completar).
- Estaba en todos los builds de Vite, también en `dist-vite/` del 10-11. Vue CLI no lo tiene.
- En desarrollo `$vs` funcionaba con la config anterior (pruebas del lote 2). Con la corrección también funciona en desarrollo: se probó con la config experimental C, con caché propia.

**Causa de la duplicación (comprobada):**
- `src/main.js` importa `vuesax`. Su único punto de entrada es `dist/vuesax.common.js` (CommonJS), que hace `module.exports = require("vue")` (línea 2316).
- La app importa `vue` con `import`, que resuelve a `vue/dist/vue.runtime.esm.js`. El `require('vue')` usa la condición `"require"` del `package.json` de vue: `vue.runtime.common.js`, que en producción carga `vue.runtime.common.prod.js`. Eran dos copias de Vue en el chunk de entrada, comprobado en los sourcemaps.
- El alias `vue` que agrega `@vitejs/plugin-vue2` no se aplicaba en el build:
  - El plugin lo añade en `configResolved` (`node_modules/@vitejs/plugin-vue2/dist/index.mjs`, línea 1041).
  - Vite ya había creado antes el plugin de alias del build con una copia de las entradas (`resolvePlugins` en la línea 35928 de `node_modules/vite/dist/node/chunks/config.js`, `configResolved` en la 35932).
  - Sonda sobre la config real: `config.resolve.alias` contiene `vue`, pero el plugin de alias del build devuelve `null` para `vue` y sí reescribe `@/x` y `vue/dist/vue.esm`.
- `vue-filepond.esm.js` importa `vue/dist/vue.esm` (build completo): era una tercera copia, solo en Vite. Vue CLI usa el UMD de vue-filepond, que pide `vue`, y queda con una sola copia.
- El `vue` 2.3.3 anidado en `vue-backtotop/node_modules` no aparece en ningún sourcemap.

**Causa del fallo de Rollup (comprobada; el mecanismo exacto es hipótesis):**
- En la copia CommonJS, el `createElement` del build llama a `getTagNamespace()` sin argumento. `getTagNamespace(undefined)` hace `undefined.toLowerCase()`.
- Mini-build con Vite 7.3.8 / Rollup 4.68.2 y solo `vue.runtime.common.prod.js`, sin duplicación: el argumento desaparece también con `minify: false` y la instancia no se pinta.
- Con `vue.runtime.esm.js` se conserva y se pinta.
- Con `rollupOptions.treeshake: false` la copia CommonJS conserva el argumento y se pinta. Lo elimina el tree-shaking de Rollup, no esbuild.
- Hipótesis no demostrada: Rollup toma `config.getTagNamespace` por la función vacía (`noop`) inicial y no ve que se reasigna a través del getter `Vue.config`.
- La duplicación no causa el fallo; es la vía por la que entra la copia afectada. Sin esa copia, el fallo desaparece.

**Alternativas evaluadas:**

| Alternativa | Resultado |
|---|---|
| `resolve.dedupe: ['vue']` | Descartada: siguen las tres copias y `getTagNamespace()` sin argumento (no cambia la condición `require`) |
| Solo alias `/^vue$/` → `vue/dist/vue.runtime.esm.js` | Arregla vuesax, pero sigue la copia `vue.esm.js` de vue-filepond |
| Alias `/^vue$/` + `vue/dist/vue.esm` al mismo runtime (C) | **Aplicada.** Cumple todos los criterios |
| `build.commonjsOptions`, desactivar el tree-shaking global, parchear vuesax | No probadas |

**Corrección aplicada en `vite.config.mjs` (solución C):**
- Nuevo alias, el primero de la lista: `{ find: /^vue$/, replacement: 'vue/dist/vue.runtime.esm.js' }`.
- El alias existente de `vue/dist/vue.esm` pasa de `vue/dist/vue.esm.js` a `vue/dist/vue.runtime.esm.js`. El componente de vue-filepond solo usa `render()`, así que no necesita el compilador.
- El alias de `vue-youtube` sigue igual.
- No cambió ningún otro archivo de configuración, dependencia ni archivo de `src`. Vue CLI no se ve afectado.

**Validación del build con la corrección** (servido en el puerto 8102, comparado con Vue CLI en el 8098, Edge 157.0.4341.42):
- Build 130 s, OK.
- En los 1091 sourcemaps la única fuente de Vue es `vue/dist/vue.runtime.esm.js`, en el chunk de entrada. El chunk de FilePond ya no contiene ninguna, no hay `compileToFunctions` y hay 0 `getTagNamespace()` sin argumento.
- `toLowerCase` no aparece en ningún resultado.

| Prueba | Vue CLI | Vite con la corrección |
|---|---|---|
| `$vs.loading()` pantalla completa | Se pinta | Se pinta |
| `$vs.loading({ container })` | Se pinta | Se pinta |
| `$vs.notify()` | Se pinta | Se pinta |
| `$vs.dialog()` con botón aceptar | Se pinta; el `accept` se ejecuta y el diálogo se cierra | Igual |
| Instancias de vuesax y FilePond de la misma clase Vue que la app (`instanceof`) | Sí | Sí |
| Overlay de carga inicial de `Main.vue` | Se pinta | Se pinta |
| FilePond en `/admin/nuevoDocumento` | Se muestra; al seleccionar un PDF pasa por `processing` → `processing-complete`, `onprocessfile` añade el archivo a `myFiles` | Igual |
| Carga de las 544 rutas y `<youtube>` (iframe y `player`) | 0 fallos; sí | 0 fallos; sí |
| 22 rutas públicas sin sesión | Destino correcto | Mismo destino; capturas 0-0,14 %. No era suavizado de texto: eran reglas de vuesax sin aplicar (0 % tras la corrección de `postcss-rtl`) |
| Login: escribir en los campos sin enviar y enlace "Olvidé mi contraseña" | Funciona | Funciona |
| 8 capturas: 6 pantallas con sesión simulada (Home, perfil, soporte y reporte de institución de admin; Home de estudiante y de asesor), más el login y el 404 sin sesión | — | 0-0,61 %, igual que antes; 0 % tras la corrección de `postcss-rtl` |
| `/estudiante/cursos` (modal) y `/matricula/listado_matriculas`, con sesión simulada | 7 y 1 imágenes | Igual |
| Navegación directa y F5 (8 rutas) | — | Idéntica |
| Gráficos (echarts, apex, chartjs) | Dibujan | Mismos píxeles y barras |
| Excel | `.xlsx` de 15 501 bytes, 3 filas × 6 columnas | Igual |
| PDF (8 casos) | Válidos | Texto, render de todas las páginas y tamaño iguales; los bytes solo cambian en la fecha de creación y el `/ID` |
| Tarjetas del Home del asesor | 5 de 315×360 | Igual |
| JS transferido en el login (gzip) | 4 archivos / 3077 KB | 3 archivos / 288 KB (antes de la corrección, 314 KB) |

- En la prueba de FilePond, la subida (`POST …/api/uploadDocuemntos`, `multipart/form-data`) se interceptó en el navegador y se respondió con un JSON simulado. No llegó al backend ni creó registros, y el `POST /historico` de la pantalla se abortó.
- **Errores:**
  - Único error exclusivo de Vite: N1, que ya existía. Ahora se minifica como `Or`; los sourcemaps confirman que es `server`.
  - El resto de errores son los mismos en los dos builds: lecturas de un usuario `null` sin sesión, `foto_user`, `filter`, `Invalid attempt to spread non-iterable instance` y `getBoundingClientRect`.
- **Tamaños:** el chunk de entrada baja 71,5 KB (26 KB con gzip) y el de FilePond 102 KB.
- **"Sesión simulada":** se rellena `localStorage` y la API se responde en el navegador. No se envía ningún login ni credenciales; no equivale a una sesión real.

**Riesgos y vigilancia:**
- Las instancias de vuesax heredan ahora los mixins y plugins globales de la app, como en Vue CLI.
- FilePond solo se probó con la subida simulada, no contra el servidor real.
- El primer arranque de desarrollo tras el cambio vuelve a optimizar las dependencias.
- El fallo de Rollup volvería si otra dependencia CommonJS llegara a `vue.runtime.common.*`. Conviene comprobar en cada build que en los sourcemaps solo hay una fuente de Vue y que no hay `getTagNamespace()` sin argumento.

**Corrección de informes anteriores de E5:**
- Hasta esta ronda, las comparaciones de errores solo escuchaban `pageerror`; los `console.error` no se registraban.
- Por eso eran incompletas las afirmaciones de que "el único error de página es N1" y de que "los errores de página son los mismos de antes" (validaciones del fondo del 404 y de las tarjetas del asesor). En todas esas corridas el build de Vite ya tenía el fallo de vuesax.
- Desde la ronda de Edge se registran también `console.error`, peticiones fallidas y respuestas HTTP ≥ 400.

### Edge (E5)

- Edge 157.0.4341.42 sobre el build con todas las correcciones: resultados en la tabla de la sección anterior.
- Las capturas de las pantallas clave son idénticas en Edge y en Chrome (0 %), comparando los builds de los puertos 8097 y 8098.
- Ningún error de red ni HTTP ≥ 400 en archivos del propio build.
- No son defectos, sino efecto del bloqueo de `*.prolipadigital` y de la API simulada en las pruebas:
  - `ERR_FAILED`, el 401;
  - 36 imágenes rotas en `/libro/demo/prolipa` y 1 en `/docente/encuesta`;
  - el `POST estudiantesEvalCurso` abortado.
- Las imágenes externas de `*.prolipadigital` no se comprobaron en esta ronda; después sí (ver "Imágenes externas de `*.prolipadigital`").

### Firefox (E5)

Firefox 151.0.3. Se comparó el build de Vite con la corrección de vuesax (puerto 8102) con el de Vue CLI (8098).

**Cómo se probó:**
- Firefox se controla por WebDriver BiDi, que no tiene CDP. Los scripts de prueba se ejecutaron con un módulo de precarga (en el scratchpad, fuera del proyecto) que hace tres cosas:
  - cambia la espera `networkidle0` por `load` más una espera de red inactiva;
  - sustituye la sesión CDP por una vacía;
  - recoge las descargas reales de Firefox (PDF y Excel).
- Los bytes descargados por la red no se midieron en Firefox (requiere CDP).
- La API se simula en el navegador (sesión simulada, sin credenciales). Los POST se abortan y Pusher se simula.
- La subida de FilePond se responde en el navegador con un JSON simulado: no llega al backend.

| Prueba | Vue CLI | Vite |
|---|---|---|
| `$vs.loading()` pantalla completa y en contenedor, `$vs.notify()`, `$vs.dialog()` (botón aceptar, callback y cierre) | Se pintan y funcionan; misma clase Vue que la app | Igual |
| Overlay de carga inicial de `Main.vue` | Se pinta | Se pinta |
| FilePond en `/admin/nuevoDocumento`: se muestra; al seleccionar un PDF pasa por `processing` → `processing-complete` y `onprocessfile` lo añade a `myFiles` | Funciona | Igual |
| Carga de las 544 rutas y `<youtube>` (iframe y `player`) | 0 fallos; sí | 0 fallos; sí |
| Navegación directa y F5 (8 rutas) | Protegidas → `/`; `/gema` → `/gema/login`; inexistente → 404 | Idéntica |
| 22 rutas públicas sin sesión | Destino correcto | Mismo destino |
| Login: escribir en los campos sin enviar y enlace "Olvidé mi contraseña" | Funciona | Funciona |
| Capturas: 6 pantallas con sesión simulada, más el login y el 404 | — | 0-0,65 %, salvo el login: 2,01 % (diferencia de espacios en blanco, abajo). Tras la corrección de `postcss-rtl`: 0-0,05 %, salvo el login |
| Capturas de las 22 rutas públicas | — | 0-0,14 %, salvo `/` (2,01 %) y el login con texto escrito (2,25 %), por la misma causa. Tras la corrección de `postcss-rtl`: 0-0,09 %, salvo esas dos |
| `/estudiante/cursos` (modal) y `/matricula/listado_matriculas` | 7 y 1 imágenes | Igual |
| Tarjetas del Home del asesor | 5 de 315×360 | Igual |
| Gráficos (echarts, apex, chartjs) | Dibujan | Mismos píxeles y barras |
| Excel (descarga real) | 15 501 bytes, 3 filas × 6 columnas | Mismas celdas; también iguales a las de Edge |
| PDF (8 casos, descarga real) | Válidos | Texto, render y tamaño idénticos; los bytes solo cambian en la fecha de creación y el `/ID`. Iguales a los de Edge |
| Peticiones a la API en la primera ruta autenticada | 21 | 21 |

**Errores en Firefox:**
- **Solo en Vite:** N1 (ciclo `main.js` ↔ `store/actions.js`, ya documentado).
  - En Firefox aparece como `can't access lexical declaration 'Or' before initialization` y como el `console.error` "Error al obtener empresa de la plataforma".
  - Es el único error exclusivo de Vite.
- **En los dos builds (ya existían en el código):**
  - Lecturas de un usuario `null` sin sesión (`institucion_idInstitucion`).
  - `getBoundingClientRect` de `$refs.ul` indefinido.
  - "No se encontró la URL del simulador".
  - Mismo error con distinto nombre minificado (`n.usuario` / `e.usuario`).
- **Provocados por los scripts de prueba (no son defectos de la aplicación):**
  - `Permission denied to access property "length"`: lo genera el Pusher simulado, que en Firefox se inyecta desde otro contexto. Comprobado: sin él no aparece en ninguno de los dos builds.
  - "Solicitud de origen cruzado bloqueada": peticiones a la API abortadas o simuladas por la prueba.
  - "Firefox no puede establecer una conexión con el servidor en `ws://server1.prolipadigital.com.ec:6001`": el WebSocket de Echo no es alcanzable desde esta red (ya documentado).
  - Cookie `__Secure-YEC` rechazada (iframe de YouTube).
  - `JSHandle@error`: Firefox no convierte a texto el objeto de error de algunos `console.error`.
- No hubo errores de red ni respuestas HTTP ≥ 400 en archivos del propio build.

**Diferencia detectada en Firefox: espacios en blanco de las plantillas (no corregida; decisión: opción a).**
- **Síntoma:**
  - En Firefox, con Vue CLI el enlace "Olvidé mi contraseña" del login ocupa dos líneas (39 px); con Vite, una (19,5 px).
  - Por eso el formulario queda 9 px más abajo en Vite (`top` 135 frente a 126).
  - Es estable a 1, 3 y 8 s; no es una animación.
  - En Chrome y Edge el login es idéntico en los dos builds.
- **Causa (comprobada):**
  - `@vitejs/plugin-vue2` compila las plantillas con `whitespace: "condense"` (`node_modules/@vitejs/plugin-vue2/dist/index.mjs`, línea 521).
  - Vue CLI usa `preserveWhitespace: false` (`node_modules/@vue/cli-service/lib/config/base.js`, línea 87), que conserva el espacio en blanco dentro de los textos.
  - En el DOM, Vue CLI deja `" Olvidé mi contraseña\r\n                        "` y Vite `" Olvidé mi contraseña "`.
  - Firefox cuenta el espacio final al calcular el ancho del `inline-flex` (`.forgot-lnk`) y, con Vue CLI, el texto salta de línea.
  - Las reglas CSS que le llegan al enlace son las mismas en los dos builds.
- **Alcance:**
  - El DOM difiere en todos los navegadores, pero solo se nota donde el espacio en blanco afecta al render.
  - En este caso Vite se ve como en Chrome; es Vue CLI el que salta de línea en Firefox.
- **Riesgo (revisado en E5 compilando la misma plantilla con `vue/compiler-sfc` en los dos modos):**
  - Texto dentro de `<pre>`: igual en los dos builds, porque el compilador lo conserva en los dos modos. Las plantillas con `<pre>` son 26 (antes se contaron 27: una coincidencia era `<pregsRecorrer`, código JS) y no tienen riesgo.
  - Texto o `{{ }}` con saltos de línea alrededor (`<p>⏎  {{ t }}⏎</p>`): Vue CLI conserva el salto y la sangría; Vite los deja en un espacio. Solo se nota con `white-space: pre`, `pre-wrap` o `pre-line`, y en el enlace del login en Firefox (arriba).
  - De los 19 archivos con `white-space: pre*`, solo 5 pantallas tienen ese caso (tabla abajo). En los otros 14, el contenido es solo `{{ }}` en la misma línea, el elemento es un `<pre>`, la clase no se usa en la plantilla o está en un comentario.
  - Espacio entre dos etiquetas en línea en la misma línea (`<b>A</b> <i>B</i>`): Vue CLI lo quita ("AB") y Vite lo deja ("A B"), en cualquier navegador. Aparece en 93 archivos (205 líneas). Se vería como unos 4 px entre un icono y su texto o entre dos botones. En las 31 capturas comparadas en Edge no se vio ninguno.
- **Pantallas con `white-space: pre*` que pueden verse distintas** (mirar con un dato real que tenga texto). Con Vue CLI el texto sale con una línea en blanco antes y después (y, con `pre-wrap`, la sangría); con Vite empieza directamente:

| Dónde verlo | Qué mirar | Archivo | `white-space` |
|---|---|---|---|
| `/home` → modal "Capacitaciones - Detalles" | Observación del admin (`cap.observacion_admin`) | `src/views/Home.vue:212` | `pre-line` |
| `/capacitaciones_prolipa/usuario` → responder una encuesta | Enunciado de cada pregunta (`.pregunta-enunciado`) | `src/views/capacitaciones_prolipa/users_panel/ResponderEncuesta.vue:569` | `pre-line` |
| `/asis_gerencia/orden_trabajo` (y `/asis_gerencia/general`) | Columna de observación (`tr.or_observacion`) | `src/views/facturacion/10_10_1_4/orden_pedido/compra_orden_trabajo.vue:72` | `pre-line` |
| `/pedido/administrador/todoPedidos` → fichero de mercado | Observación del fichero (`.observation-text`) | `src/views/pedidos2/fichero_mercado/Visualizar_Fichero_Para_Copiar.vue:2038` | `pre-wrap` |
| `/pedido/administrador/todoPedidos` → prefacturas, popup "Motivo de Anulación" | Texto del motivo (`motivoAnulacionSeleccionado`) | `src/views/pedidos2/pedidos/proforma/preFacturas.vue:302` | `pre-wrap` |

- **Decisión: opción (a).**
  - No se cambia `whitespace` en `vite.config.mjs` ni ninguna plantilla o CSS.
  - Queda pendiente la revisión visual de las 5 pantallas y del espacio entre etiquetas en línea.
  - La alternativa (b), `whitespace: 'preserve'` para imitar a Vue CLI, no se aplicó.

### Reglas de vuesax que no se aplicaban: postcss-rtl (E5, corregido)

**Síntoma (solo en Vite, en cualquier navegador; lo detectó el usuario con sesión real):**
- `/docente/libro/desgloselibro`: el icono de cada `vs-collapse-item` quedaba a la izquierda, encima del título.
- Prompts "Agregar Curso" (`/estudiante/cursos`) y "Agregar libro" (`/estudiante/libros`): el icono del `vs-input` (`icon-after`) quedaba a la izquierda, encima del texto escrito. En el de libros también se descolocaban la etiqueta flotante y la X de cerrar.

**Causa (comprobada):**
- `vuesax/package.json` y `vue-simple-calendar/package.json` traen su propia config de PostCSS (`"postcss": { "plugins": { "autoprefixer": {} } }`).
- Vue CLI (`postcss-loader`) busca la config desde la carpeta de cada CSS: para esos dos paquetes usa la suya, así que su CSS no pasa por `postcss-rtl` (ni por Tailwind).
- Vite aplicaba `css.postcss` de `vite.config.mjs` (Tailwind, autoprefixer y `postcss-rtl`) a todo el CSS, también al de esos paquetes.
- `postcss-rtl` convierte `.vuesax-app-is-ltr .vs-input--icon.icon-after { right: 5px }` en `[dir=ltr] .vuesax-app-is-ltr .vs-input--icon.icon-after`. Esa regla no coincide nunca: `App.vue` pone `dir` en `<html>` y vuesax pone la clase `vuesax-app-is-ltr` también en `<html>`, y el selector pide un antepasado con `dir`.
- Además, el reset `* { margin-left: 0; ... }` de vuesax pasaba a `[dir] *`, con más especificidad.
- **Alcance:** las 151 reglas `.vuesax-app-is-ltr` de vuesax (iconos de inputs, flechas de collapse, botón de cerrar de los diálogos, etiquetas flotantes, selects, chips...). En total, 1323 selectores que en Vue CLI no llevan prefijo `[dir]` lo llevaban en Vite.
- Estaba en todos los builds de Vite y en desarrollo.

**Corrección aplicada en `vite.config.mjs`:**
- `postcss-rtl` se envuelve en un plugin que no procesa los archivos de `node_modules/vuesax/` ni de `node_modules/vue-simple-calendar/`; el resto del CSS sigue pasando por `postcss-rtl` como antes.
- Esos dos paquetes son los únicos, entre los CSS de `node_modules` que importa `src`, con config de PostCSS propia.
- No cambió ningún archivo de `src`, dependencia, script ni la config de Vue CLI.

**Validación** (Edge 157.0.4341.42 y Firefox 151.0.3, frente a Vue CLI en el 8098; sesión simulada):
- Se probó primero con una config experimental en el scratchpad (puerto 8103) y después con la config del proyecto (puerto 8105). Los dos builds son idénticos byte a byte.
- El build solo omite `postcss-rtl` en esos 2 archivos: `vuesax/dist/vuesax.css` y `vue-simple-calendar/static/css/default.css`.

| Prueba | Antes (8102) | Con la corrección (8105) | Vue CLI (8098) |
|---|---|---|---|
| Reglas `.vuesax-app-is-ltr` sin prefijo `[dir]` | 0 (302 con prefijo) | 151 | 151 |
| Selectores con prefijo `[dir]` que en Vue CLI no lo llevan | 1323 | 72: utilidades de Tailwind `object-left` y `object-right`, que sí coinciden | — |
| Icono del input en "Agregar Curso" y "Agregar libro" | Izquierda (x = 497) | Derecha (x = 845, `right: 5px`) | Igual que con la corrección |
| Icono de `vs-collapse` en el desglose de libro | Izquierda (x = 336) | Derecha (x = 1283, `right: 0`) | Igual que con la corrección |
| Capturas en Edge: 8 pantallas clave y 23 capturas de rutas públicas | Hasta 0,61 % | 0,0 % en todas (una repetición da 0,01 % en `/evaluacion_imprimir`) | — |
| Capturas en Firefox | Hasta 0,65 % | Perfil, soporte, registro, formularios, certificados y libros de institución a 0 %. Quedan el login y `/` (2,01 %), el login escrito (2,25 %) y `/restaurar` (0,09 %), por los espacios en blanco; "Total visitas" en dos líneas en el reporte de institución (0,05 %), por la misma causa; y 0,01-0,06 % de suavizado de letras | — |
| `$vs.loading`, `$vs.notify`, `$vs.dialog`, FilePond, tarjetas del asesor | Funcionan | Igual | Igual |
| JavaScript | — | Idéntico al de 8102 salvo los nombres con hash | — |

- Errores: los mismos que antes, incluido N1.
- En desarrollo (servidor temporal, ya detenido): `vuesax.css` se sirve con las 151 reglas sin prefijo y el SCSS del proyecto sigue con `[dir]`.
- **Corrección de informes anteriores:** las diferencias de 0,05-0,65 % entre Vite y Vue CLI de las tablas de E5 (perfil, soporte, reporte de institución, registro, formularios...) no eran suavizado de texto, sino estas reglas. Ya están anotadas en cada tabla.

**Riesgo:** si se instala otro paquete con config de PostCSS propia cuyo CSS dependa de la dirección, habría que añadirlo a la lista. Al retirar Vue CLI (E8), la lista se puede mantener tal cual.

### Imágenes externas de `*.prolipadigital` (E5)

- Edge, builds de Vite (8102) y de Vue CLI (8098). 29 rutas: 20 públicas y 9 con sesión simulada (admin: `/home`, `/perfil`, `/soporte`, `/reporte/institucion/`, `/matricula/listado_matriculas` y `/admin/nuevoDocumento`; estudiante: `/home` y `/estudiante/cursos`; asesor: `/home`).
- Solo se dejaron pasar peticiones GET de imagen o vídeo a `*.prolipadigital.com.ec`, que solo leen. Cualquier otra petición a esos hosts se abortó.
- **Las 29 rutas dan el mismo resultado en los dos builds:**
  - `/libro/demo/prolipa`: cargan las 36 portadas de `data.prolipadigital.com.ec`.
  - `/docente/encuesta`: carga la imagen de `plataforma.prolipadigital.com.ec`.
  - Cada pantalla con sesión simulada tiene una imagen rota: el avatar, que pide `data.prolipadigital.com.ec/archivos/perfil/undefined` (`net::ERR_BLOCKED_BY_ORB`) porque el usuario simulado no tiene foto. Con sesión real (HAR) no se pide esa ruta, y los logos de institución y las imágenes de configuración responden 200.
  - `/libro/digital`, `/juego/digital` y `/estudiante/libros/planlector` cargan un documento de `data.prolipadigital.com.ec` en un iframe. La prueba lo bloqueó por no ser una imagen, igual en los dos builds, así que no se comprobó.

### Pruebas con sesión real (E5)

**Método:**
- El usuario hizo login real por rol (admin, asesor y estudiante) y guardó un HAR por recorrido.
- Se analizaron solo método, host, ruta (de la query, solo los nombres de parámetro), estado y tiempos. No se leyeron cabeceras, cookies ni cuerpos.
- Los HAR contienen cookies de sesión y la contraseña del login: no se suben al repositorio (`*.har` está en `.gitignore`).

**Ronda 1** (build 8102, 11:31-12:23 hora local):
- Login, navegación, F5 y logout en los 3 roles: `csrf-cookie` 204, `POST /login` 200, `/user` 200, `POST /logout` 204 y después `/user` 401.
- 0 × 419, 0 × 404 y 0 × 5xx; ninguna petición a `apitest`. Las 409 peticiones a `/assets` existen en el build.
- F5 en `/estudiante/cursos` (×2) y en `/home` del asesor: la sesión se mantiene.
- `POST /login` 412 antes del 200 en los 3 roles: es la respuesta del backend a contraseña incorrecta, usuario inexistente o usuario bloqueado (`LoginController.php`, líneas 58, 78 y 82).
- Pusher (`ws-us2.pusher.com`) conecta (101). El WebSocket de `server1.prolipadigital.com.ec:6001` no es alcanzable desde esta red.
- Peticiones de 5 a 10 s: la mayor parte es espera en el navegador (`blocked`, 5-7 s), porque `php -S` atiende de una en una.

**Ronda 2** (Vite 8102 y Vue CLI 8098, 14:00-14:45 hora local):
- **Popup de cambio de contraseña:** el admin reseteó un usuario de prueba (`POST /restaurarPasswordXIdUser` 200), y ese usuario, asesor, entró con la clave por defecto y la cambió (`POST /changePassword` 200, que solo llama `popupChangePassword.vue`).
- **Formularios del asesor** (`/asesor/planificaciones`): se creó una planificación (`POST /agenda-planificacion` 201), se editó 4 veces (`_method=PUT`) y cambió de estado 2 veces.
- **Formularios del estudiante:** `addClase`, `codigoslibros` ×3, `ticket` (reporte de código en `/estudiante/libros`) y las consultas de evaluaciones responden 200.
- En Vue CLI (8098), el estudiante envió los mismos formularios con los mismos estados. La comparación con Vue CLI es parcial, aceptada por el usuario: el HAR del asesor quedó vacío y el del admin cortado (166 entradas, sin el logout).
- 0 × 419, 0 × 404 y 0 × 5xx en los dos builds.
- Los datos de prueba (planificación, ticket y el usuario reseteado) los limpia el usuario.

**Validación manual del usuario sobre el build final (8105):**
- Prompts "Agregar Curso" y "Agregar libro", `/docente/libro/desgloselibro` y calendarios del asesor: correctos.
- 419: la aplicación lo gestiona correctamente.
- PDF de capacitaciones (`/capacitaciones_prolipa_admin`) con datos reales: correcto.
- Sin errores en la consola.

**No probado, por decisión del usuario:** FilePond con subida real (sube el archivo al servidor de datos real y no se borra). Solo se probó con la respuesta simulada.

**Sesión real:** el backend local acepta los orígenes `http://localhost:8091`, `8095`, `8097`, `8102`, `8103` y `8105`. `csrf-cookie` responde 204, `POST /logout` como invitado responde 204 (sin 419) y `/user` 401. El build de Vite con todas las correcciones (vuesax y `postcss-rtl`) está en el 8105; el 8102 es el anterior a la corrección de `postcss-rtl`. Los servidores de preview anteriores se detuvieron; siguen el 8098 (Vue CLI) y el 8105 (Vite).

**Cierre de E5 (22-dic-2026).** Chrome, Edge y Firefox ya se probaron sobre el build, y la sesión real, en "Pruebas con sesión real". El 22-dic se rehicieron los builds con el código sincronizado con el real (ver "Sincronización con el real") y se probó por rol: Vite 160-179 s y 0 apariciones de `require("")`, Vue CLI 324 s, 19 de 19 sondas de CSS iguales y **30 de 30 rutas por rol idénticas** (ver "Pruebas por rol: Vue CLI frente a Vite"). Quedó resuelto:
- Las tarjetas `.alto`, las tablas de Vuesax, el botón `#botonreporte` y el resto de las reglas globales de Vue CLI (archivo de compatibilidad).
- El calendario de flatpickr, katex y mathlive sin CSS (imports en `main.js`).
- Las 5 pantallas con `white-space: pre-line`/`pre-wrap`: probadas, Vite no pierde ni corta texto y deja de añadir líneas en blanco (ver "Cinco pantallas con `white-space`").
- La versión de Node del job de CI ya no es una duda de E5; sigue siendo requisito para desplegar (ver "Cierre de E4").

**Pendiente en E5: revisión con datos reales, a cargo del usuario** (no requiere cambios de código): las pruebas por rol usaron datos vacíos y no abrieron popups ni formularios. Conviene recorrer con datos reales y con un usuario de cada perfil las pantallas con tablas, popups, selects y formularios. Si algo se ve distinto, lo más probable es otra fuga de CSS global: se regenera `compat-vue-cli.css` con `css-global-vuecli.js` (ver "Estilos globales de Vue CLI") y se repite `visual-por-rol.js`.

**Fuera del alcance:** Safari 14 queda descartado por decisión del usuario. No es una prueba pendiente, no bloquea el cierre de E5 y no se retomará con dispositivos físicos ni servicios en la nube. `build.target` no cambia (sigue incluyendo `safari14`); simplemente no se valida.

## E7: build por defecto con Vite

**Aprobada por el usuario el 22-dic-2026** y aplicada solo en este clon. El proyecto real no se ha tocado.

| Archivo | Cambio |
|---|---|
| `package.json` | `serve` → `vite`, `build` → `vite build` (el usuario le añadió `node -v &&` delante, para que el registro del despliegue muestre la versión de Node), nuevo `preview` → `vite preview`. Respaldo: `serve:vuecli` y `build:vuecli`. Se conservan `dev:vite`, `build:vite` y `preview:vite` como alias. Nuevo `engines.node`: `^20.19.0 || >=22.12.0` (mínimo de Vite 7; npm solo avisa si la versión no cumple) |
| `vite.config.mjs` | `build.outDir`: de `dist-vite` a `dist`, la carpeta que copia el workflow de despliegue |
| `.github/workflows/npm-publish-github-packages.yml` | Paso nuevo `node -v` antes de `npm install`, para dejar en el registro del job la versión de Node que resuelve `20.x`. **Sigue pendiente confirmar que sea 20.19 o superior** (bloquea desplegar este cambio) |
| `README.md` | Lista de comandos |

Lo que **no** cambia: `public/.htaccess` (Vite copia `public/` a `dist/`), el paso de copia del workflow, `vue.config.js`, `babel.config.js`, `postcss.config.js` y `public/index.html` (los usa el respaldo). El `.gitignore` conserva `dist-vite/` por los builds anteriores.

**Verificación** (22-dic-2026): ver la tabla de abajo.

| Comprobación | Resultado |
|---|---|
| `npm run build` (Vite, salida redirigida a una carpeta temporal con `-- --outDir`) | Termina bien en 183 s |
| `outDir` por defecto resuelto por Vite | `dist` |
| Salida del build de Vite | `index.html` con `type="module"` y sin plantillas `BASE_URL`; `.htaccess` copiado; 0 apariciones de `require("")`; `.alto{height:360px;display:inline-block}` en el CSS inicial |
| `npm run build:vuecli` (respaldo, `-- --dest` a una carpeta temporal) | Termina bien en 237 s: el respaldo sigue funcionando con los scripts y el `engines` nuevos |
| `check.js` y `barrido-dev.js` | 0 bloqueantes; 1760 de 1760 módulos con 200 |
| No se probó | El despliegue por el workflow (`npm install` con la Node del runner, `cp` a `/var/www`) ni `npm run serve` (el puerto 8080 estaba ocupado por el servidor de desarrollo ya levantado, que es Vite) |

**Cómo volver atrás:** revertir el commit de E7; no hay otros efectos.

## E8: retirada de Vue CLI y webpack

**Aprobada por el usuario el 22-dic-2026, con la condición de que las pruebas por rol salieran bien** (salieron: 30 de 30 rutas sin diferencias). Aplicada solo en este clon. El proyecto real no se ha tocado.

| Qué | Cambio |
|---|---|
| `package.json`, `devDependencies` | Se quitan `@vue/cli-service`, `@vue/cli-plugin-babel`, `sass-loader`, `script-loader` y `autoprefixer` 9 (solo lo usaba el `postcss.config.js` de Vue CLI) |
| `package.json`, `dependencies` | Se quita `postcss-rtl` 1.7 (Vite usa el `postcss-rtl` 2 de `tools/vite-postcss`) |
| `package.json`, scripts | Se quitan `serve:vuecli`, `build:vuecli` y `lint` (`lint` ya no funcionaba: nunca estuvo instalado el plugin de ESLint de Vue CLI) |
| Archivos borrados | `vue.config.js`, `babel.config.js`, `postcss.config.js` y `public/index.html` (queda solo el `index.html` de la raíz) |
| `node_modules` | `npm prune` quitó 1122 paquetes (de 2108 MB a 2002 MB); ya no hay `vue-cli-service` ni `webpack` |
| Se conservan | `core-js` (4 archivos de `src/` importan módulos suyos), `sass`, `tailwindcss`, `postcss` 7.0.39 (lo necesita `tailwindcss` 1), `filepond` y `vue-filepond` (se usan en `src/`; estaban mal ubicados como `devDependencies`), `.eslintrc.js` (inerte) y `tools/vite-postcss` |

**Verificación** (22-dic-2026):

| Comprobación | Resultado |
|---|---|
| `npm run build` después de E8 frente al build justo anterior | Termina bien en 164 s; **los 1902 archivos de la salida (sin mapas) tienen exactamente los mismos nombres, que llevan el hash de su contenido**: la salida es idéntica, así que las pruebas por rol siguen siendo válidas |
| `check.js` y `barrido-dev.js` | 0 bloqueantes; 1760 de 1760 módulos con 200 |
| `vue-cli-service` y `webpack` en `node_modules/.bin` | 0 |

**Efecto en `npm audit`:** no se midió; se espera que desaparezcan la mayoría de las críticas del toolchain de Vue CLI (ver "Hallazgos de seguridad"). Conviene repetirlo con `npm audit` en una instalación limpia.

**Cómo volver atrás:** revertir el commit de E8 (`git revert`) y ejecutar `npm install`. Hasta que se confirme el despliegue en QA con Vite, el proyecto real sigue en Vue CLI.

## Herramientas del proyecto (`tools/`)

| Herramienta | Qué hace | Cuándo usarla |
|---|---|---|
| `tools/vite-postcss/` | Paquete local con `autoprefixer` 10 y `postcss-rtl` 2 (PostCSS 8) | Lo instala `npm install` (`file:tools/vite-postcss`) |
| `tools/vite-compat-check/check.js` | Revisa `src/` y lista el código que solo funciona con webpack (`require`, `require.context`, loaders, `<template lang="html">`, `<img src="">`, imports de módulos de Node, imports que no resuelven y paquetes que faltan). No modifica nada. Sale con código 1 si hay bloqueantes | Después de cada sincronización con el real y antes de cada commit; en el proyecto real, para saber qué adaptar |
| `tools/vite-compat-check/barrido-dev.js` | Con `npm run dev:vite` levantado, pide a Vite cada `.vue` y `.js` de `src/` y comprueba que todos dan 200 | Igual que el anterior, como segunda comprobación sin navegador |
| `tools/vite-compat-check/css-global-vuecli.js` | Extrae de `chunk-common.css` de un build de Vue CLI las reglas globales (elementos, Vuesax, clases e ids usados en 2 o más archivos), en forma de código fuente | Para regenerar `src/assets/css/compat-vue-cli.css` |
| `tools/vite-compat-check/css-equivalencia.js` | Compara los estilos calculados de 19 sondas entre un build de Vue CLI y uno de Vite (requiere `puppeteer-core` instalado fuera del proyecto) | Para comprobar la corrección de estilos globales |
| `tools/vite-compat-check/visual-por-rol.js` | Compara, por perfil y ruta, captura de página completa, alto, texto y errores entre un build de Vue CLI y uno de Vite, con sesión y API simuladas (requiere `puppeteer-core`, `pixelmatch@5` y `pngjs` fuera del proyecto) | Antes de dar por buena una migración o una sincronización grande: sale 0 diferencias en las 30 rutas |
| `tools/vite-compat-check/espacios-blanco.js` | Pinta las 5 pantallas con `white-space: pre*` con las dos configuraciones de plantilla | Para repetir la prueba de espacios en blanco |
| `tools/sync-con-real/sync.js` | Fusión de 3 vías, archivo por archivo, de los cambios del proyecto real a este clon | Para sincronizar con el real (sección siguiente) |

**Después de E8, las pruebas que comparan con Vue CLI (`css-global-vuecli.js`, `css-equivalencia.js` y `visual-por-rol.js`) necesitan un build de Vue CLI: hay que hacerlo en el proyecto real o en una rama anterior a E8.**

Resultados de referencia del 22-dic-2026: `check.js` en este clon, 0 bloqueantes; en el proyecto real (`qa`, webpack), **52 bloqueantes** (33 `require`, 13 `<template lang="html">`, 2 `<img src="">`, 2 imports de módulos de Node, 1 loader de webpack, 1 `require.context`) y 1 a revisar. `barrido-dev.js`: 1760 de 1760 módulos con 200.

## Sincronización con el real

Los dos repositorios no comparten historial (este clon es otro repositorio), así que `git merge` no sirve. Se usa `tools/sync-con-real/sync.js`, que hace una fusión de 3 vías por archivo con `git merge-file`: base = el archivo del real en la última revisión sincronizada, nuestro = el archivo de este clon (con sus adaptaciones a Vite) y de ellos = el archivo del real en la revisión nueva. Los archivos con conflicto no se tocan. Procedimiento y reglas en `GUIA-MIGRAR-REAL-A-VITE.md`, sección 10.

| Fecha | Revisión del real (rama `qa`) | Qué entró | Adaptaciones a Vite |
|---|---|---|---|
| 2-dic-2026 | `93e02c234` | Contífico: pre-facturas, notas, actas, movimientos y cobranzas | — |
| 15-dic-2026 | `dda9404f0` | 167 archivos nuevos o actualizados del real (docentes, Gema, Mentor, Plan Lector, Capacitaciones, banco de preguntas, simulador, convenios, `Información contratos`, pagos, permisos) y la integración de Contífico (cobranzas unificadas y sistema contable por período) | 6 archivos con `require` de imágenes pasados a `import` (`desglose_curso.vue`, `desgloselibro.vue` y 4 de `mentor/`) |
| 22-dic-2026 | `d2daeb1c4` | 76 archivos: login nuevo, notificaciones con historial de leídas, home docente, Eri con descarga de planificaciones, ajuste de convenios y pantallas del docente rediseñadas | 1 conflicto en `desgloselibro.vue` (la lógica de carga diferida del real, con las imágenes como `import`). Se dejó fuera `.github/workflows` |
| 23-dic-2026 | `51a8179f4` | 222 archivos: rediseño del estudiante y del docente con Vuexy y modo oscuro, menú «Cursos» del docente, simuladores nuevos, Mi Perfil con creador de avatar, campana de pendientes del docente, carga masiva de preguntas y `productionSourceMap: false` en `vue.config.js` | 3 conflictos resueltos a mano: `Main.vue` (se conserva la carga protegida de RENEW y el estudiante queda sin la pantalla de carga completa, que era el cambio del real), `desglose_curso.vue` (título «Necesidades educativas» con el icono como `import`) y `estudiantes/cursos.vue` (el real lo rehízo entero: se tomó su versión, que ya no tiene `srcset=`). `vue.config.js` no se copia: el efecto de `productionSourceMap: false` se trasladó a `build.sourcemap: false` en `vite.config.mjs` |

Desde el 13-nov el real no cambió `package.json`, `public/index.html` ni `babel.config.js`: no hubo dependencias ni configuración nuevas que migrar. `vue.config.js` cambió una vez (`productionSourceMap: false`, 22-dic-2026) y se trasladó a `vite.config.mjs`. Los cambios del real en `.github/workflows` (22-dic-2026: despliegue manual en `qa`) no se copian: este clon no despliega.

## Informe parcial (E6)

**Fecha:** 22-dic-2026. **Alcance:** Vue CLI 3 + webpack 4 → Vite 7.3.8 con Vue 2.7.16, en este clon del proyecto (`migracion-vite`). El proyecto real no se ha tocado; su migración sigue `GUIA-MIGRAR-REAL-A-VITE.md`.

**Resumen.** La aplicación compila, se sirve y se comporta con Vite igual que con Vue CLI en todo lo que se comprobó: Chrome, Edge y Firefox, sesión real en admin, asesor y estudiante, y la comparación pantalla por pantalla de 30 rutas de 8 perfiles, que dio 0 diferencias. El build de producción es de 2 a 5 veces más rápido según la caché de Vue CLI y el JS inicial comprimido pesa una décima parte (279 KB frente a 3065 KB). Las diferencias encontradas se corrigieron o se documentaron con su decisión. **Estado:** E7 y E8 aplicadas en este clon (Vue CLI y webpack retirados). **Recomendación:** repetir el procedimiento de `GUIA-MIGRAR-REAL-A-VITE.md` en el proyecto real y, antes de desplegar a QA, confirmar la versión de Node del job de despliegue.

**Resultados medidos**

| Medida | Vue CLI (webpack 4) | Vite 7 |
|---|---|---|
| Build de producción, caché vacía | 797 s (13-nov); 790 s (E0) | 161 s (13-nov) |
| Build de producción, 22-dic | 324 s (caché parcialmente caliente) | 160-179 s |
| Carga inicial (login), sin comprimir | 11,3 MB (4 archivos: JS y CSS) | 3,4 MB (2 archivos) |
| Carga inicial (login), gzip | JS 3065 KB + CSS 280 KB | JS 279 KB + CSS 253 KB |
| JS + CSS totales del build | 31,1 MB (1360 archivos) | 29,4 MB (1733 archivos) |
| Rutas lazy cargadas sin fallo (13-nov) | 544 de 544 | 544 de 544 |
| Módulos de `src/` transformados en desarrollo (22-dic) | — | 1760 de 1760 |
| PDF (8 casos), Excel, gráficos, `<youtube>` | Válidos | Idénticos (bytes, texto y fuentes en PDF; mismas celdas en Excel; mismos píxeles en gráficos) |
| Comparación por rol, 30 rutas (22-dic): píxeles, alto de página y texto visible | — | **0 diferencias** (tras corregir 3 fugas de CSS global) |
| 5 pantallas con `white-space: pre*` (15 casos) | 1-2 líneas en blanco de más | Texto sin líneas de más; no se pierde texto |
| Peticiones a la API en la primera ruta autenticada | 21 | 21 |
| Sesión real: login, F5, logout, formularios | Correcto | Correcto; 0 respuestas 419, 404 y 5xx |

**Correcciones hechas durante la migración** (cada una con su análisis en este documento):
1. Las adaptaciones de código a Vite, resumidas en "Cambios de código para Vite (E3)" y revisables con `tools/vite-compat-check/check.js`.
2. pdfmake 0.2.15 (error previo a la migración que ya rompía 6 reportes con Vue CLI).
3. `optimizeDeps` para `vue-echarts` (gráficos).
4. Alias de `vue-youtube` (31 rutas con `require is not defined` en el build).
5. `src=""` y `srcset=""` convertidos en `require("")` por el plugin.
6. Segunda copia de Vue en el build (`$vs.loading`, `$vs.notify` y `$vs.dialog` no se pintaban).
7. `postcss-rtl` aplicado a vuesax (iconos de inputs y flechas de collapse a la izquierda).
8. Fondo de las páginas de página completa (`url()` relativa en un parcial de Sass).
9. CSS global que Vue CLI aplicaba a toda la aplicación y Vite no: tarjetas `.alto`, tablas de Vuesax, `#botonreporte` y otras 300 reglas (archivo de compatibilidad), y el CSS de flatpickr, katex y mathlive (imports en `main.js`).
10. Optimizaciones de frontend de los lotes 1 y 2 (no son requisito de Vite; ver su sección).

**Diferencias y riesgos aceptados**
- **Espacios en blanco de las plantillas** (decisión (a)): Vite usa `whitespace: "condense"` y Vue CLI conserva los espacios. Probado en las 5 pantallas con `white-space: pre*`: Vite se ve más compacto, sin pérdida de texto. Queda sin medir el espacio de unos 4 px entre etiquetas en línea en 93 archivos; en las 31 capturas de Edge y en las 30 rutas por rol no apareció.
- **Orden del CSS sin `scoped`:** Vite carga el CSS por pantalla; Vue CLI lo agrupa. Se cubre con el archivo de compatibilidad (generado de un build de Vue CLI) y los imports de librerías. Una pantalla que use una clase global nueva sin definirla puede mostrar una fuga nueva; el procedimiento para detectarla y corregirla está en la sección de estilos globales.
- **Ciclo `main.js` ↔ `store/actions.js`:** da `Cannot access 'server' before initialization` con Vite y un 404 a `/undefinedempresa` con webpack. Preexistente, mismo efecto visible, sin corregir (aparece en la consola de Vite en todas las pantallas).
- **No probado:** Safari 14 (descartado por decisión del usuario), subida real con FilePond (decisión del usuario), el WebSocket de Echo (`server1.prolipadigital.com.ec:6001`, no alcanzable desde la red de desarrollo) y la interacción con datos reales (ver "Pendiente en E5").
- **Seguridad:** `xlsx` 0.14.5 y el `npm audit` (146 → 147 hallazgos, el único nuevo es `@vitejs/plugin-vue2`) están en "Hallazgos de seguridad". E8 retira el toolchain de Vue CLI, que concentraba la mayoría de las críticas; falta medirlo.

**Pendiente**
- *Del usuario (no bloquea):* revisar con datos reales y con un usuario de cada perfil las pantallas con tablas, popups, selects y formularios (ver "Pendiente en E5").
- *Bloquea desplegar a QA:* el job de despliegue debe usar Node 20.19 o superior (el `node -v` del script `build` lo mostrará en el registro; si es menor, `engines` y Vite avisan) o cambiar la matriz a `22.x` (ver "Cierre de E4" y "E7").
- *Para migrar el real:* seguir `GUIA-MIGRAR-REAL-A-VITE.md`; el `compat-vue-cli.css` debe generarse del build de Vue CLI del propio proyecto real.
- *Opcional (E9):* optimización de chunks: análisis y plan en "E9: optimización de chunks (análisis y plan; no aplicado)" (JS inicial de 279 KB gzip a unos 130-170 KB), y medir `npm audit` tras E8.

## E9: optimización de chunks (análisis y plan; no aplicado)

**Estado:** el análisis está hecho y es reproducible; el plan está listo, pero **no se ha aplicado ningún cambio de código**: es opcional y cada punto cambia comportamiento, así que se hace aparte y con aprobación. Se puede hacer en este clon y repetir en el real con el mismo procedimiento (ver abajo).

**Qué avisa el build.** `(!) Some chunks are larger than 500 kB after minification` y dos avisos de módulos que se importan a la vez de forma estática y dinámica (`gemaApi.js`, `PreguntasTable.vue`). Medición del build del 22-dic-2026 (con mapas de código, que permiten atribuir el peso a cada paquete; ahora el build no los genera, para repetirlo: `npm run build -- --sourcemap --outDir <carpeta temporal>`):

| Chunk | Tamaño (gzip) | Qué lleva | Cuándo se descarga |
|---|---|---|---|
| `index` (carga inicial) | 1141 KB (279 KB) | vuesax 452 KB, vue-feather-icons 375 KB, vue 298 KB, jquery 279 KB, `router.js` 233 KB, axios 191 KB, graphql 125 KB, apollo-client 99 KB, vue-router 82 KB, hammerjs 72 KB, vue-apollo 61 KB, prismjs 57 KB (tamaños de fuente antes de minificar) | Siempre |
| `vfs_fonts` | 2161 KB (1024 KB) | Las fuentes Roboto de pdfmake en base64 | Solo al generar un PDF |
| `mathlive-fonts` | 1056 KB (297 KB) | mathlive y katex | Solo al mostrar fórmulas |
| `xlsx` | 820 KB (299 KB) | xlsx | Solo al exportar a Excel |
| `vue-apexcharts` | 530 KB (139 KB) | apexcharts | Solo en pantallas con esos gráficos |

Cuatro de los cinco chunks de más de 500 kB **ya son de carga diferida**: el aviso es informativo y no afecta a quien no use esas pantallas. El único que pesa en la primera visita es `index`.

**Candidatos, de mayor a menor beneficio** (el ahorro es una estimación; hay que medirlo con el build):

| # | Cambio | Ahorro estimado en la carga inicial | Riesgo | Cómo comprobarlo |
|---|---|---|---|---|
| 1 | **vue-feather-icons**: `src/components/FeatherIcon.vue` hace `import * as icons` (los 280 iconos) porque el nombre llega por texto. Usar un mapa con los iconos que aparecen en `src/` (unos 100 con nombre fijo) y cargar el resto de forma diferida con `import()`. **Ojo:** el menú lateral trae el nombre del icono desde el backend (`icon: 'UsersIcon'`), así que el resto debe seguir funcionando | ~250-300 KB brutos (~50-60 KB gzip) | Medio: un icono que falte se ve como hueco | `visual-por-rol.js` con el menú de cada perfil (el script simula el menú vacío: añadir un `menu` con los iconos reales del backend) y revisar la consola |
| 2 | **Apollo/GraphQL** (graphql, apollo-client, vue-apollo, apollo-cache-inmemory, apollo-utilities: unos 360 KB brutos): solo `src/views/docentes/estudiantes.vue` tiene un bloque `apollo:` (una *subscription*); los otros tres archivos tienen el código comentado. En `main.js` el enlace WebSocket (`apollo-link-ws`) está comentado y la dependencia se quitó, por lo que esa suscripción probablemente no funciona hoy. Si el usuario confirma que esa pantalla no la necesita: quitar Apollo de `main.js`, el bloque `apollo:` y las dependencias; si la necesita, crear el proveedor solo en esa pantalla | ~360 KB brutos (~90-100 KB gzip) | Medio: hay que confirmar con el usuario que la pantalla de estudiantes del docente no usa la suscripción | Abrir `/docente/estudiantes` (o la ruta de `docentes/estudiantes.vue`) con datos reales antes y después |
| 3 | **prismjs** (57 KB): `main.js` hace `import 'prismjs'` y el tema; no se encontró ningún uso real (`Prism.`, `language-`) en `src/`. Quitarlo | ~57 KB brutos | Bajo: confirmar con `grep` en el real antes | `grep -rn "Prism\." src` |
| 4 | Los dos avisos de import estático y dinámico a la vez (`gemaApi.js`, `PreguntasTable.vue`): dejar un solo tipo de import | 0 KB (limpia el aviso; el módulo ya viaja en su chunk) | Bajo | El build deja de avisar |
| 5 | `build.chunkSizeWarningLimit` a 2500 si se decide aceptar los 4 chunks diferidos | 0 KB (solo silencia el aviso) | Ninguno | — |

**No tocar:** jquery (279 KB: el código antiguo usa `window.$`), vuesax, vue, axios y `router.js` (233 KB: son las 544 rutas, ya con carga diferida). Las fuentes de pdfmake (2,1 MB) solo se pueden reducir con subconjuntos de fuente, lo que cambia los PDF.

**Resultado esperado:** el JS inicial comprimido baja de unos 279 KB a unos 130-170 KB (de un 40 % a un 50 % menos) aplicando 1, 2 y 3.

**Procedimiento para aplicarlo (en este clon o en el real, después de migrar):**
1. Medir la línea base: `npm run build -- --sourcemap --outDir <temporal>` y repetir la tabla de arriba (el script de la sección "Herramientas" no la genera; es un `node -e` sobre los `.map`).
2. Aplicar **un** cambio por commit, en el orden 3, 4, 2, 1 (de menos a más riesgo).
3. Después de cada uno: `check.js`, `barrido-dev.js`, build, y `visual-por-rol.js` comparando el build anterior con el nuevo (los dos son de Vite; el script sirve con cualquier par de carpetas): debe dar 0 diferencias.
4. Probar a mano lo que el script no ve: los iconos del menú de cada perfil (1) y la pantalla de estudiantes del docente (2).
5. Anotar en esta sección el tamaño inicial antes y después de cada cambio.

## Hallazgos de seguridad (documentados, sin cambios en esta migración)

### xlsx 0.14.5

- Llega de forma transitiva por `tableexport@5.2.0` y la importa `src/vendor/Export2Excel.js` (`import XLSX from 'xlsx'`), que usan las exportaciones a Excel de muchas vistas. **No quitar `tableexport`** sin antes declarar `xlsx` explícitamente.
- Advisories que la afectan (npm audit, severidad alta):
  - Prototype Pollution — GHSA-4r6h-8v6p-xvw6 (CVE-2023-30533), corregido en 0.19.3.
  - ReDoS — GHSA-5pgg-2g8v-p4x9 (CVE-2024-22363), corregido en 0.20.2.
  - DoS en SheetJS Pro — GHSA-g973-978j-2c3p, GHSA-3x9f-74h4-2fqr, GHSA-8vcr-vxm8-293m, corregidos en 0.17.0.
- SheetJS dejó de publicar en npm: las versiones corregidas solo están en `https://cdn.sheetjs.com`. Actualizarla requiere analizar aparte la API que usa `Export2Excel.js` (`XLSX.SSF._table`, `XLSX.utils`, `XLSX.write`).
- Además `index.html` carga `xlsx@0.15.1` desde unpkg como global `XLSX`, también afectada.

### npm audit

| Momento | low | moderate | high | critical | total |
|---|---|---|---|---|---|
| Antes de la migración (E0) | 22 | 77 | 38 | 9 | 146 |
| Tras instalar Vite (E1) | 23 | 77 | 38 | 9 | 147 |

- La única entrada nueva es `@vitejs/plugin-vue2` (low), heredada de su peer `vue` 2.7 (Vue 2 está fuera de soporte). `vite` 7.3.8 no tiene hallazgos.
- Críticas actuales: `@vue/cli-service`, `ejs`, `form-data`, `html-webpack-plugin`, `jspdf` (directa), `loader-utils`, `request`, `webpack-bundle-analyzer`, `xmldom`. La mayoría son del toolchain de Vue CLI/webpack y desaparecen al retirarlo (fase final); `jspdf` es de runtime y requiere su propio análisis.
- Altas directas de runtime: `ag-grid-community`, `jspdf`, `tableexport`, `vue-apollo`, `vue-doc-preview`, `vue-html2pdf`.

## Otros hallazgos (previos a la migración, sin cambios)

- `src/views/salle/administrador/evaluaciones/PreguntasComponent.vue` (`exportarErroresExcel`) llama `export_json_to_excel(tHeader, data, nombre)` con argumentos posicionales, pero la función espera un objeto `{ header, data, filename }`: esa exportación ya fallaba antes de la migración.

- `src/views/pedidos/components/formato/FormatoPedidosModify.vue:234` usa `eval` (Rollup lo advierte).
- Algunas reglas con `/deep/` están en bloques `<style>` sin `scoped`, por lo que quedan literales en el CSS y el navegador las descarta (pasa igual con Vue CLI).
- `src/main.js` exporta `server` en la línea 362, pero `src/store/actions.js` lo importa y lo usa antes, desde `getUsuario` (`main.js:240`) y `getEmpresaPlataforma` (`App.vue:105`), por el ciclo `main.js` ↔ `store/actions.js`. Con Vite da `Cannot access 'server' before initialization`; con webpack `server` vale `undefined` y produce un 404 a `/undefinedempresa`. El efecto es el mismo.
- El WebSocket de Echo (`server1.prolipadigital.com.ec:6001`) no es alcanzable desde la red de desarrollo; la configuración es igual en Vite y en `vue.config.js`.
- `[vue-router] Duplicate named routes` (`digitallibro`, `digitaljuego`, `page-formulario`).
- `src/views/home/neet/NeetAsignados.vue` tiene un `@import url(...)` después de otras reglas: el navegador lo ignora.
- Sin sesión, `Main.vue` y la navbar se renderizan un instante con el usuario en `null` antes de redirigir (`Cannot read properties of null`).
- Visto en los HAR con sesión real (código sin cambios en la migración):
  - El logo del menú (`VerticalNavMenu.vue:40`, `to="/"`) lleva a `ingreso.vue`, que redirige a `/home`. `Main.vue` se vuelve a montar y repite `/user`, `/userInfo`, `/menu` e `/historico`.
  - En cada montaje, `NotificationDropDown.vue` crea en `created()` un `NotificationService` por canal (3 para el asesor), cada uno con su conexión Pusher. No tiene `beforeDestroy` ni llama a `stopListening()`, así que las conexiones se acumulan: 15 al final de un recorrido de asesor de 2 minutos.
- QA despliega en Apache con `public/.htaccess` (reescritura SPA, `index.html` sin caché, assets con `max-age=31536000, immutable`). El `Dockerfile` y `cloud_config/` no corresponden al despliegue actual.
