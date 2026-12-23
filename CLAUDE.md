# CLAUDE.md — Clon con Vite del frontend de Plataforma Prolipa

Este archivo se carga al iniciar una sesión abierta en esta carpeta. Es corto a propósito: dice qué es este proyecto, qué leer y qué reglas seguir.

## 1. Qué es

- Clon del frontend real (Vue 2.7 + Vuesax) **ya migrado de Vue CLI + webpack a Vite 7**. Repositorio `github.com/Sebastiamg/PRUEBAS1`, rama `migracion-vite`. Ruta: `C:\laragon\www\RENEW\plataformaprolipa_vue`.
- El **proyecto real** sigue en Vue CLI: `C:\laragon\www\plataformaprolipa_vue` (repositorio `github.com/Prolipa/plataformaprolipa_vue`, ramas `qa` y `development`). Los dos repositorios no comparten historial.
- Backend: `C:\laragon\www\plataformaprolipa_server` (Laravel; su `CLAUDE.md` explica el proyecto y la integración con Contífico, que también tiene pantallas aquí).
- Estado de la migración (23-dic-2026): etapas E0 a E8 hechas en este clon (E7 Vite por defecto y E8 Vue CLI retirado, aprobadas por el usuario). **Falta migrar el proyecto real.** E9 (optimizar chunks) está analizada y no aplicada.

## 2. Qué leer

1. **`GUIA-MIGRAR-REAL-A-VITE.md`**: el procedimiento completo para migrar el real, con la sección 0 para retomar con una sesión nueva. Empezar por ahí.
2. **`MIGRACION-VITE.md`**: el registro de cada hallazgo y de sus pruebas (informe E6, estilos globales, pruebas por rol, E7, E8, E9, sincronizaciones). Se consulta por tema con `grep`.
3. `tools/` (cada script explica su uso en el encabezado):
   - `vite-compat-check/check.js`: lista el código que no funciona con Vite. Debe dar 0 bloqueantes.
   - `vite-compat-check/barrido-dev.js`: con el servidor de desarrollo levantado, comprueba que todos los módulos de `src/` se transforman.
   - `vite-compat-check/css-global-vuecli.js`, `css-equivalencia.js`, `visual-por-rol.js`, `espacios-blanco.js`: comparan con un build de Vue CLI (que ya no se puede hacer aquí: se hace en el proyecto real).
   - `sync-con-real/sync.js`: trae los cambios nuevos del real a este clon (fusión de 3 vías por archivo).
   - `vite-postcss/`: paquete local con `autoprefixer` 10 y `postcss-rtl` 2.

## 3. Comandos

- `npm run serve`: servidor de desarrollo de Vite en el puerto 8080 (`strictPort`; es el origen que acepta el backend). Alias: `dev:vite`.
- `npm run build`: build de producción en `dist/`. **Para pruebas, siempre a una carpeta temporal:** `PRODUCTION_API_PROLIPA=http://localhost:8000/ npm run build -- --outDir <carpeta-temporal> --emptyOutDir`.
- `npm run preview`: sirve el build en el 8080.
- Node `^20.19` o `>=22.12`. `npm install --legacy-peer-deps` (ver el README).

## 4. Reglas de trabajo (acordadas con el usuario)

- Sin commit ni push si el usuario no lo pide. El push de este clon es a `Sebastiamg/PRUEBAS1`, rama `migracion-vite`.
- No tocar el proyecto real ni el backend sin que el usuario lo diga explícitamente. La migración del real es una tarea aparte (guía, sección 2b: rama nueva, no `qa`).
- Los builds de prueba van a una carpeta temporal, nunca a `dist/`.
- No usar Python en este equipo (se cuelga): scripts de Node. Muchos archivos son CRLF: normalizar `\r\n` al editarlos.
- Git Bash convierte los argumentos que empiezan por `/` en rutas de Windows (`/home` → `C:/Program Files/Git/home`): pasar las rutas sin la barra inicial.
- Documentar cada cambio en `MIGRACION-VITE.md` y, si cambia el procedimiento, en `GUIA-MIGRAR-REAL-A-VITE.md`.
- Pruebas con Contífico: solo la cuenta de pruebas (ver el `CLAUDE.md` del backend).

## 5. Después de sincronizar con el real

Siempre: `node tools/vite-compat-check/check.js` (0 bloqueantes), `node tools/vite-compat-check/barrido-dev.js` con el servidor levantado, un build de prueba y, si el real trajo CSS sin `scoped`, regenerar `src/assets/css/compat-vue-cli.css` (guía, sección 6). Anotar la revisión sincronizada en `MIGRACION-VITE.md` ("Sincronización con el real").
