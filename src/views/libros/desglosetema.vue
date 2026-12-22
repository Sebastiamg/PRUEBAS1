<template>
<div class="dt">
    <vs-popup title="Ver video" :active.sync="popupVideoActive" class="dt-popup-video" @close="youtube = ''">
        <div class="dt-video-caja">
            <youtube v-if="popupVideoActive && youtube" :video-id="youtube" class="dt-video"></youtube>
        </div>
    </vs-popup>

    <!-- Volver -->
    <button type="button" class="dt-volver" title="Regresar a la pantalla anterior" aria-label="Regresar a la pantalla anterior" @click="volver">
        <feather-icon icon="ArrowLeftIcon" svgClasses="w-5 h-5" /> Regresar
    </button>

    <!-- Encabezado: unidad y libro, y el tema -->
    <div class="dt-cab">
        <p class="dt-eyebrow">Unidad {{ valUnidad }} · {{ nombrelibroSelec }}</p>
        <h1 class="dt-titulo">{{ tituloTema }}</h1>
        <p class="dt-sub">Toca un recurso para abrirlo.</p>
    </div>

    <!-- Secciones con su cantidad -->
    <div v-if="secciones.length" class="dt-tabs" role="tablist">
        <button v-for="s in secciones" :key="s.id" type="button" role="tab" class="dt-tab"
            :class="{ 'dt-tab-activa': tabActiva === s.id }" :aria-selected="String(tabActiva === s.id)" @click="tabMostrar = s.id">
            <feather-icon :icon="s.icono" svgClasses="w-4 h-4" /> {{ s.nombre }}
            <span class="dt-cuenta">{{ s.cantidad }}</span>
        </button>
    </div>

    <p v-if="cargando" class="dt-vacio" role="status">Cargando los recursos del tema…</p>
    <p v-else-if="!secciones.length" class="dt-vacio">Este tema todavía no tiene recursos.</p>

    <!-- ACTIVIDADES -->
    <ul v-if="tabActiva === 1" class="dt-lista">
        <li v-for="(item, $index) in librosunidades" :key="'a' + $index" class="dt-fila">
            <span class="dt-fila-icono"><feather-icon icon="FileTextIcon" svgClasses="w-5 h-5" /></span>
            <span class="dt-fila-texto"><span class="dt-fila-nombre">{{ item.nombre_tema }}</span><span class="dt-fila-sub">pág. {{ item.page }}</span></span>
            <button type="button" class="dt-btn dt-btn-pri" @click="verActividad(item.link, 'actividades')">Ver</button>
        </li>
    </ul>

    <!-- ANIMACIONES -->
    <ul v-if="tabActiva === 2" class="dt-lista">
        <li v-for="(item, $index) in librosunidades_anim" :key="'n' + $index" class="dt-fila">
            <span class="dt-fila-icono"><feather-icon icon="PlayCircleIcon" svgClasses="w-5 h-5" /></span>
            <span class="dt-fila-texto"><span class="dt-fila-nombre">{{ item.nombre_tema }}</span><span class="dt-fila-sub">pág. {{ item.page }}</span></span>
            <button type="button" class="dt-btn dt-btn-pri" @click="verActividad(item.link, 'animaciones')">Ver</button>
        </li>
    </ul>

    <!-- TELETAREAS -->
    <ul v-if="tabActiva === 4" class="dt-lista">
        <li v-for="(item, $index) in teletareasunidades" :key="'t' + $index" class="dt-fila">
            <span class="dt-fila-icono"><feather-icon icon="FileIcon" svgClasses="w-5 h-5" /></span>
            <span class="dt-fila-texto"><span class="dt-fila-nombre">{{ item.nombre }}</span></span>
            <button type="button" class="dt-btn dt-btn-pri" @click="verTeletarea(item)">Ver</button>
        </li>
    </ul>

    <!-- JUEGOS -->
    <ul v-if="tabActiva === 5" class="dt-lista">
        <li v-for="(item, $index) in juegos" :key="'j' + $index" class="dt-fila">
            <span class="dt-fila-icono"><feather-icon icon="AwardIcon" svgClasses="w-5 h-5" /></span>
            <span class="dt-fila-texto"><span class="dt-fila-nombre">{{ item.nombre }}</span></span>
            <button type="button" class="dt-btn dt-btn-pri" @click="verJuego(item.carpeta)">Ver</button>
        </li>
    </ul>

    <!-- MATERIAL DE APOYO -->
    <ul v-if="tabActiva === 6" class="dt-lista">
        <li v-for="(item, $index) in materialapoyo" :key="'m' + $index" class="dt-fila">
            <span class="dt-fila-icono"><feather-icon icon="FolderIcon" svgClasses="w-5 h-5" /></span>
            <span class="dt-fila-texto"><span class="dt-fila-nombre">{{ item.nombrematerial }}</span></span>
            <button type="button" class="dt-btn dt-btn-pri" @click="verMaterial(item.webmaterial)">Ver</button>
        </li>
    </ul>

    <!-- VIDEOS -->
    <ul v-if="tabActiva === 7" class="dt-lista">
        <li v-for="(item, $index) in videos" :key="'v' + $index" class="dt-fila">
            <span class="dt-fila-icono"><feather-icon icon="VideoIcon" svgClasses="w-5 h-5" /></span>
            <span class="dt-fila-texto"><span class="dt-fila-nombre">{{ item.nombrevideo }}</span></span>
            <button type="button" class="dt-btn dt-btn-pri" @click="verVideo(item.webvideo)">Ver</button>
        </li>
    </ul>
</div>
</template>

<script>
import Vue from 'vue'
import axios from 'axios'
import { getIdFromUrl } from 'vue-youtube'
import VueYoutube from 'vue-youtube'
Vue.use(VueYoutube)
Vue.use(axios)

export default {
    data() {
        return {
            idlibro: '',
            valUnidad: '',
            nombrelibroSelec: '',
            idtemaSelec: '',
            nombre_tema: '',
            carpeta: '',
            usuario: {},
            cargando: true,
            librosunidades: [],
            librosunidades_anim: [],
            teletareasunidades: [],
            juegos: [],
            materialapoyo: [],
            videos: [],
            tabMostrar: 1,
            popupVideoActive: false,
            youtube: '',
        }
    },
    computed: {
        tituloTema() {
            const n = this.nombre_tema
            return (n && n !== 'null' && n !== 'undefined') ? n : 'Tema'
        },
        // Solo las secciones que tienen contenido
        secciones() {
            return [
                { id: 1, nombre: 'Actividades', icono: 'FileTextIcon', cantidad: this.librosunidades.length },
                { id: 2, nombre: 'Animaciones', icono: 'PlayCircleIcon', cantidad: this.librosunidades_anim.length },
                { id: 4, nombre: 'Teletareas', icono: 'FileIcon', cantidad: this.teletareasunidades.length },
                { id: 5, nombre: 'Juegos', icono: 'AwardIcon', cantidad: this.juegos.length },
                { id: 6, nombre: 'Material de apoyo', icono: 'FolderIcon', cantidad: this.materialapoyo.length },
                { id: 7, nombre: 'Videos', icono: 'VideoIcon', cantidad: this.videos.length },
            ].filter(s => s.cantidad > 0)
        },
        // Si la sección elegida no tiene contenido, se muestra la primera que sí
        tabActiva() {
            if (!this.secciones.length) return 0
            return this.secciones.some(s => s.id === this.tabMostrar) ? this.tabMostrar : this.secciones[0].id
        },
    },
    created() {
        this.usuario = JSON.parse(localStorage.getItem('usuario')) || {}
        this.idlibro = localStorage.getItem('idlibro')
        this.valUnidad = localStorage.getItem('valUnidad')
        this.nombrelibroSelec = localStorage.getItem('nombrelibroSelec')
        this.carpeta = localStorage.getItem('carpetaLibroSelec')
        this.idtemaSelec = localStorage.getItem('idtemaSelec')
        this.nombre_tema = localStorage.getItem('nombre_tema')
    },
    mounted() {
        this.getRecursos()
    },
    methods: {
        // Flecha: vuelve a la unidad
        volver() {
            if (window.history.length > 1) this.$router.back()
            else this.$router.push('/docente/libro/desgloseunidad')
        },
        getRecursos() {
            const me = this
            const base = this.$server_url
            const pedir = (ruta, asignar) => this.$http.get(base + ruta + me.idtemaSelec)
                .then((r) => { asignar(Array.isArray(r.data) ? r.data : []) })
                .catch(() => {})
            me.cargando = true
            Promise.all([
                pedir('actividades_libros_unidad_tema/', (d) => { me.librosunidades = d }),
                pedir('animaciones_libros_unidad_tema/', (d) => { me.librosunidades_anim = d }),
                pedir('teletareasunidades_tema/', (d) => { me.teletareasunidades = d }),
                pedir('juegos_tema/', (d) => { me.juegos = d }),
                pedir('materialapoyolibro_tema/', (d) => { me.materialapoyo = d }),
                pedir('videos_libro_tema/', (d) => { me.videos = d }),
            ]).then(() => { me.cargando = false })
        },
        verActividad(link, folder) {
            localStorage.vistalibro = 'todo'
            localStorage.url_actividad = this.carpeta + '/' + folder + '/' + link + '.html';
            this.$router.push('/docente/libro/digital');
        },
        verTeletarea(item) {
            const esPdf = String(item.nombre).substr(-3).toLowerCase() === 'pdf'
            if (this.usuario.id_group == 9 && esPdf) {
                this.$vs.notify({
                    text: 'El archivo no esta disponible en la version DEMO',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return
            }
            if (esPdf) {
                window.open(this.$data_url + 'tareas/' + item.url, '_blank');
            } else {
                window.open('https://view.officeapps.live.com/op/embed.aspx?src=' + this.$data_url + 'tareas/' + item.url, '_blank');
            }
        },
        verJuego(carpeta) {
            localStorage.url_juego = carpeta;
            this.$router.push('/docente/juego/digital');
        },
        verMaterial(webmaterial) {
            localStorage.url_material = webmaterial
            this.$router.push('/docente/material/digital');
        },
        verVideo(url) {
            this.youtube = getIdFromUrl(url)
            this.popupVideoActive = true
        }
    },
}
</script>

<style>
.dt-popup-video .vs-popup { width: 900px !important; max-width: 95vw; }
</style>

<style scoped>
.dt-volver { display: inline-flex; align-items: center; gap: 6px; margin-bottom: 12px; padding: 7px 14px 7px 10px; font-size: 0.875rem; font-weight: 500; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 999px; cursor: pointer; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06); transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease; }
.dt-volver:hover { color: #0369a1; background: #f0f9ff; border-color: #bae6fd; }
.dt-cab { margin-bottom: 20px; }
.dt-eyebrow { margin: 0; font-size: 0.75rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #0284c7; }
.dt-titulo { margin: 4px 0 0; font-size: 1.4rem; font-weight: 600; letter-spacing: -0.01em; color: #0f172a; }
.dt-sub { margin: 6px 0 0; font-size: 0.875rem; color: #64748b; }

/* Secciones */
.dt-tabs { display: flex; gap: 4px; margin-bottom: 20px; overflow-x: auto; overflow-y: hidden; border-bottom: 1px solid #e2e8f0; scrollbar-width: none; -ms-overflow-style: none; }
.dt-tabs::-webkit-scrollbar { display: none; }
.dt-tab { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; margin-bottom: -1px; padding: 10px 14px; font-size: 0.9rem; font-weight: 500; color: #64748b; background: none; border: 0; border-bottom: 2px solid transparent; cursor: pointer; transition: color 0.15s ease, border-color 0.15s ease; }
.dt-tab:hover { color: #0f172a; }
.dt-tab-activa { color: #0369a1; border-bottom-color: #0284c7; font-weight: 600; }
.dt-cuenta { padding: 0 7px; font-size: 0.72rem; font-weight: 600; line-height: 1.4rem; color: #475569; background: #f1f5f9; border-radius: 999px; }
.dt-tab-activa .dt-cuenta { color: #0369a1; background: #e0f2fe; }

/* Listas */
.dt-vacio { margin: 0; padding: 28px 16px; text-align: center; font-size: 0.875rem; color: #64748b; border: 1px dashed #cbd5e1; border-radius: 12px; background: #fff; }
.dt-lista { margin: 0; padding: 0; list-style: none; overflow: hidden; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; }
.dt-fila { display: flex; align-items: center; gap: 12px; padding: 12px 16px; }
.dt-fila + .dt-fila { border-top: 1px solid #f1f5f9; }
.dt-fila:hover { background: #f8fafc; }
.dt-fila-icono { flex-shrink: 0; display: grid; place-items: center; width: 36px; height: 36px; color: #64748b; background: #f1f5f9; border-radius: 8px; }
.dt-fila-texto { flex: 1; min-width: 0; }
.dt-fila-nombre { display: block; font-size: 0.875rem; font-weight: 500; color: #0f172a; }
.dt-fila-sub { display: block; margin-top: 1px; font-size: 0.75rem; color: #64748b; }
.dt-btn { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; padding: 6px 14px; font-size: 0.8rem; font-weight: 500; color: #334155; background: #fff; border: 1px solid #cbd5e1; border-radius: 8px; cursor: pointer; }
.dt-btn:hover { background: #f8fafc; }
.dt-btn-pri { color: #fff; background: #0284c7; border-color: #0284c7; }
.dt-btn-pri:hover { background: #0369a1; }

.dt-video-caja { position: relative; width: 100%; padding-top: 56.25%; }
.dt-video-caja >>> iframe { position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: 0; }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .dt-volver { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .dt-volver:hover { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); border-color: hsla(201,70%,60%,.45); }
body.theme-dark .dt-eyebrow { color: hsl(200,75%,74%); }
body.theme-dark .dt-titulo { color: #ebeefd; }
body.theme-dark .dt-sub { color: #c2c6dc; }
body.theme-dark .dt-tabs { border-bottom: 1px solid #414561; }
body.theme-dark .dt-tab { color: #c2c6dc; }
body.theme-dark .dt-tab:hover { color: #ebeefd; }
body.theme-dark .dt-tab-activa { color: hsl(201,75%,74%); }
body.theme-dark .dt-cuenta { color: #c2c6dc; background: #222a5c; }
body.theme-dark .dt-tab-activa .dt-cuenta { color: hsl(201,75%,74%); background: hsla(204,94%,60%,.16); }
body.theme-dark .dt-vacio { color: #c2c6dc; border: 1px dashed #414561; background: #171e49; }
body.theme-dark .dt-lista { background: #171e49; border: 1px solid #414561; }
body.theme-dark .dt-fila + .dt-fila { border-top: 1px solid #414561; }
body.theme-dark .dt-fila:hover { background: #1b2252; }
body.theme-dark .dt-fila-icono { color: #c2c6dc; background: #222a5c; }
body.theme-dark .dt-fila-nombre { color: #ebeefd; }
body.theme-dark .dt-fila-sub { color: #c2c6dc; }
body.theme-dark .dt-btn { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .dt-btn:hover { background: #1b2252; }
/* ==== fin modo oscuro ==== */
</style>
