<template>
<div class="dt">
    <vs-popup title="Ver video" :active.sync="popupVideoActive" class="dt-popup-video" @close="youtube = ''">
        <div class="dt-video-caja">
            <youtube v-if="popupVideoActive && youtube" :video-id="youtube" class="dt-video"></youtube>
        </div>
    </vs-popup>

    <vs-button class="dt-volver" color="primary" type="border" icon-pack="feather" icon="icon-arrow-left" title="Regresar a la pantalla anterior" aria-label="Regresar a la pantalla anterior" @click="volver">Regresar</vs-button>

    <!-- Encabezado: unidad y libro, y el tema -->
    <vx-card class="dt-cab-card">
        <p class="dt-eyebrow text-primary">Unidad {{ valUnidad }} · {{ nombrelibroSelec }}</p>
        <h1 class="dt-titulo">{{ tituloTema }}</h1>
        <p class="dt-sub">Toca un recurso para abrirlo.</p>
    </vx-card>

    <!-- Secciones con su cantidad -->
    <vs-tabs v-if="secciones.length" v-model="tabIdx" color="primary" class="dt-tabs" alignment="left">
        <vs-tab v-for="s in secciones" :key="s.id" :label="s.nombre + ' (' + s.cantidad + ')'" icon-pack="feather" :icon="s.icono"></vs-tab>
    </vs-tabs>

    <vs-alert v-if="cargando" active="true" color="primary" icon-pack="feather" icon="icon-info" role="status">Cargando los recursos del tema…</vs-alert>
    <vs-alert v-else-if="!secciones.length" active="true" color="primary" icon-pack="feather" icon="icon-info">Este tema todavía no tiene recursos.</vs-alert>

    <!-- ACTIVIDADES -->
    <vx-card v-if="tabActiva === 1">
        <vs-list>
            <vs-list-item v-for="(item, $index) in librosunidades" :key="'a' + $index" :title="item.nombre_tema" :subtitle="'pág. ' + item.page">
                <template slot="avatar"><vs-avatar color="primary" icon-pack="feather" icon="icon-file-text" /></template>
                <vs-button color="primary" type="filled" @click="verActividad(item.link, 'actividades')">Ver</vs-button>
            </vs-list-item>
        </vs-list>
    </vx-card>

    <!-- ANIMACIONES -->
    <vx-card v-if="tabActiva === 2">
        <vs-list>
            <vs-list-item v-for="(item, $index) in librosunidades_anim" :key="'n' + $index" :title="item.nombre_tema" :subtitle="'pág. ' + item.page">
                <template slot="avatar"><vs-avatar color="primary" icon-pack="feather" icon="icon-play-circle" /></template>
                <vs-button color="primary" type="filled" @click="verActividad(item.link, 'animaciones')">Ver</vs-button>
            </vs-list-item>
        </vs-list>
    </vx-card>

    <!-- TELETAREAS -->
    <vx-card v-if="tabActiva === 4">
        <vs-list>
            <vs-list-item v-for="(item, $index) in teletareasunidades" :key="'t' + $index" :title="item.nombre">
                <template slot="avatar"><vs-avatar color="primary" icon-pack="feather" icon="icon-file" /></template>
                <vs-button color="primary" type="filled" @click="verTeletarea(item)">Ver</vs-button>
            </vs-list-item>
        </vs-list>
    </vx-card>

    <!-- JUEGOS -->
    <vx-card v-if="tabActiva === 5">
        <vs-list>
            <vs-list-item v-for="(item, $index) in juegos" :key="'j' + $index" :title="item.nombre">
                <template slot="avatar"><vs-avatar color="primary" icon-pack="feather" icon="icon-award" /></template>
                <vs-button color="primary" type="filled" @click="verJuego(item.carpeta)">Ver</vs-button>
            </vs-list-item>
        </vs-list>
    </vx-card>

    <!-- MATERIAL DE APOYO -->
    <vx-card v-if="tabActiva === 6">
        <vs-list>
            <vs-list-item v-for="(item, $index) in materialapoyo" :key="'m' + $index" :title="item.nombrematerial">
                <template slot="avatar"><vs-avatar color="primary" icon-pack="feather" icon="icon-folder" /></template>
                <vs-button color="primary" type="filled" @click="verMaterial(item.webmaterial)">Ver</vs-button>
            </vs-list-item>
        </vs-list>
    </vx-card>

    <!-- VIDEOS -->
    <vx-card v-if="tabActiva === 7">
        <vs-list>
            <vs-list-item v-for="(item, $index) in videos" :key="'v' + $index" :title="item.nombrevideo">
                <template slot="avatar"><vs-avatar color="primary" icon-pack="feather" icon="icon-video" /></template>
                <vs-button color="primary" type="filled" @click="verVideo(item.webvideo)">Ver</vs-button>
            </vs-list-item>
        </vs-list>
    </vx-card>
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
    // vs-popup se mueve a <body>: al salir de la pantalla se quita para que no quede abierto sobre la siguiente
    beforeDestroy() {
        this.$children.forEach(c => { if (c.$options.name === 'VsPopup' && c.$el && c.$el.parentNode) c.$el.parentNode.removeChild(c.$el) })
    },
    computed: {
        // sección activa para vs-tabs
        tabIdx: {
            get() { return Math.max(0, this.secciones.findIndex(x => x.id === this.tabActiva)) },
            set(i) { const x = this.secciones[i]; if (x) this.tabMostrar = x.id },
        },
        tituloTema() {
            const n = this.nombre_tema
            return (n && n !== 'null' && n !== 'undefined') ? n : 'Tema'
        },
        // Solo las secciones que tienen contenido
        secciones() {
            return [
                { id: 1, nombre: 'Actividades', icono: 'icon-file-text', cantidad: this.librosunidades.length },
                { id: 2, nombre: 'Animaciones', icono: 'icon-play-circle', cantidad: this.librosunidades_anim.length },
                { id: 4, nombre: 'Teletareas', icono: 'icon-file', cantidad: this.teletareasunidades.length },
                { id: 5, nombre: 'Juegos', icono: 'icon-award', cantidad: this.juegos.length },
                { id: 6, nombre: 'Material de apoyo', icono: 'icon-folder', cantidad: this.materialapoyo.length },
                { id: 7, nombre: 'Videos', icono: 'icon-video', cantidad: this.videos.length },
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
.dt-popup-video .vs-popup { width: min(900px, 95vw, calc((100vh - 170px) * 1.7778)) !important; max-width: 95vw; }
</style>

<style scoped>
/* Solo acomodo (espaciado); el aspecto lo ponen los componentes Vuexy */
.dt-volver { margin-bottom: 12px; }
.dt-cab-card { margin-bottom: 20px; }
.dt-eyebrow { margin: 0; font-size: 0.75rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; }
.dt-titulo { margin: 4px 0 0; font-size: 1.4rem; font-weight: 600; letter-spacing: -0.01em; }
.dt-sub { margin: 6px 0 0; font-size: 0.875rem; opacity: 0.7; }
.dt-tabs { margin-bottom: 20px; }
.dt-video-caja { position: relative; width: 100%; padding-top: 56.25%; }
.dt-video-caja >>> iframe { position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: 0; }
</style>
