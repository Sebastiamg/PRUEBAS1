/*=========================================================================================
  Configuracion de Vite (Vue 2.7). Desde E8 (22-dic-2026) es la unica herramienta de compilacion:
  `npm run serve`, `npm run build` y `npm run preview` (y sus alias `dev:vite`, `build:vite` y
  `preview:vite`) usan este archivo. Vue CLI y webpack se retiraron (vue.config.js, babel.config.js
  y postcss.config.js ya no existen). Ver MIGRACION-VITE.md.
==========================================================================================*/
import { defineConfig, loadEnv, normalizePath } from 'vite'
import vue2 from '@vitejs/plugin-vue2'
import { fileURLToPath } from 'node:url'
import tailwindcss from 'tailwindcss'
// autoprefixer 10 + postcss-rtl 2 (PostCSS 8) viven en tools/vite-postcss: en la raiz quedan
// las versiones de PostCSS 7 que necesita Vue CLI.
import postcss8 from 'vite-postcss-plugins'

const src = normalizePath(fileURLToPath(new URL('./src', import.meta.url)))
const nodeModules = normalizePath(fileURLToPath(new URL('./node_modules', import.meta.url)))

// vuesax y vue-simple-calendar traen su propia config de PostCSS (solo autoprefixer, en su package.json) y Vue CLI
// la usa para su CSS, sin postcss-rtl. Aqui se salta igual: postcss-rtl convierte `.vuesax-app-is-ltr .x` en
// `[dir=ltr] .vuesax-app-is-ltr .x`, que no coincide nunca porque dir y esa clase estan los dos en <html>
// (E5: iconos de vs-input y flechas de vs-collapse quedaban a la izquierda, encima del texto).
const sinRtl = /[\\/]node_modules[\\/](vuesax|vue-simple-calendar)[\\/]/
const rtl = postcss8.postcssRtl()
const postcssRtl = {
    postcssPlugin: 'postcss-rtl-sin-paquetes',
    Once(root, helpers) {
        if (!sinRtl.test(root.source?.input.file || '')) return rtl.Once(root, helpers)
    }
}

export default defineConfig(({ mode }) => {
    // Mismo .env que Vue CLI. El tercer argumento '' carga todas las variables en la config,
    // pero al navegador solo llegan las que se listan en `define`.
    const env = loadEnv(mode, process.cwd(), '')
    const prefijo = mode.toUpperCase() // DEVELOPMENT_* con `vite`, PRODUCTION_* con `vite build`
    // Igual que el DefinePlugin de vue.config.js: si falta la variable queda `undefined`
    const valor = (v) => (v === undefined ? 'undefined' : JSON.stringify(v))

    return {
        base: '/',
        plugins: [vue2()],
        resolve: {
            // 133 imports de .vue sin extension (85 archivos) que webpack resolvia solo
            extensions: ['.mjs', '.js', '.mts', '.ts', '.jsx', '.tsx', '.json', '.vue'],
            alias: [
                // Una sola copia de Vue (E5). @vitejs/plugin-vue2 agrega su alias 'vue' en configResolved, cuando
                // Vite ya copio las entradas del plugin de alias del build: en el build no se aplicaba y el
                // require('vue') de vuesax.common.js (CommonJS) tomaba vue.runtime.common.prod.js, una segunda copia
                // a la que el tree-shaking de Rollup le quita el argumento de getTagNamespace(): $vs.loading,
                // $vs.notify y $vs.dialog no se pintaban.
                { find: /^vue$/, replacement: 'vue/dist/vue.runtime.esm.js' },
                // vue-youtube.esm.js es ESM pero hace require('youtube-player') a nivel de modulo: en el build
                // Rollup no lo convierte y 31 rutas fallaban con "require is not defined". Su build CommonJS si
                // se convierte (en desarrollo esbuild ya lo resolvia). src solo usa el default y getIdFromUrl.
                { find: /^vue-youtube$/, replacement: 'vue-youtube/dist/vue-youtube.common.js' },
                // vue-filepond.esm.js importa 'vue/dist/vue.esm' (build completo): se lleva al mismo runtime de la
                // app para no meter otra copia de Vue; su componente solo usa render() (Vue CLI usa su UMD, que pide
                // 'vue'). Va antes del alias 'vue' que agrega @vitejs/plugin-vue2, que si no lo convierte en una ruta rota.
                { find: /^vue\/dist\/vue\.esm$/, replacement: 'vue/dist/vue.runtime.esm.js' },
                // `@import "~paquete/..."` en SCSS, sintaxis de webpack
                { find: /^~(?=[^/])/, replacement: '' },
                // mathlive no publica estos CSS en su campo "exports": webpack 4 lo ignora, Vite no
                { find: /^mathlive\/mathlive-(static|fonts)\.css$/, replacement: `${nodeModules}/mathlive/mathlive-$1.css` },
                { find: '@', replacement: src }
            ]
        },
        define: {
            'process.env.apiProlipa': valor(env[`${prefijo}_API_PROLIPA`]),
            'process.env.apiProlipaData': valor(env[`${prefijo}_API_PROLIPA_DATA`]),
            'process.env.socket': valor(env[`${prefijo}_SOCKET`]),
            'process.env.webSocketPort': valor(env.WEB_SOCKET_PORT || 6001),
            'process.env.wsKey': valor(env.ws_key || 'local'),
            'process.env.wsCluster': valor(env.ws_cluster || 'mt1'),
            'process.env.BASE_URL': valor('/'),
            'process.env.NODE_ENV': valor(mode === 'production' ? 'production' : 'development')
        },
        css: {
            // Config inline: Vite no lee postcss.config.js (ese es el de Vue CLI, con PostCSS 7)
            postcss: { plugins: [tailwindcss, postcss8.autoprefixer, postcssRtl] },
            preprocessorOptions: {
                // `@import "vuexy/..."` es relativo a src/assets/scss
                scss: { loadPaths: [`${src}/assets/scss`] }
            }
        },
        optimizeDeps: {
            // Su entrada (src/main.js) importa un .vue: esbuild no puede pre-empaquetarlo
            exclude: ['vue-backtotop'],
            // vue-echarts/components/ECharts.vue es un .vue dentro de node_modules: Vite no escanea
            // sus imports y estos dos (CommonJS) llegaban sin convertir al navegador (E4, B1)
            include: ['lodash/debounce', 'echarts/lib/echarts']
        },
        // 8080 como Vue CLI: es el origen que el backend acepta (CORS / Sanctum)
        server: { port: 8080, strictPort: true },
        preview: { port: 8080, strictPort: true },
        build: {
            // E7: dist/, que es lo que copia el workflow de despliegue (Vue CLI usaba la misma carpeta)
            outDir: 'dist',
            // Opcion B aprobada: Safari/iOS 14 como minimo (tablets de colegios)
            target: ['es2020', 'chrome87', 'edge88', 'firefox78', 'safari14'],
            // Sin .map en produccion, como el proyecto real desde el 22-dic-2026 (productionSourceMap: false en vue.config.js,
            // 'Build: desactivar source maps para acortar el despliegue'). Para diagnosticar un build: npm run build -- --sourcemap
            sourcemap: false
        }
    }
})
