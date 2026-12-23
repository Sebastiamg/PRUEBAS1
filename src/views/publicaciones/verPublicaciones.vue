<template>
<div class="vp">
    <encabezado-curso titulo="Artículos pedagógicos" subtitulo="Lecturas para tu práctica docente." icono="FileTextIcon" color="azul" regresar-a="/docente/cursos_asig_docente" />

    <!-- Áreas -->
    <vs-tabs v-model="tabIdx" color="primary" class="vp-tabs" alignment="left">
        <vs-tab v-for="t in areas" :key="t.id" :label="t.nombre + ' (' + cantidadDe(t.id) + ')'"></vs-tab>
    </vs-tabs>

    <div v-if="cargando" class="vp-aviso">Cargando artículos…</div>
    <vx-card v-else-if="!delArea.length">
        <div class="vp-vacio">
            <feather-icon icon="FileTextIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="{ background: 'rgba(var(--vs-primary),.15)' }" />
            <p class="vp-vacio-titulo">Todavía no hay artículos en esta área</p>
            <p class="vp-desc">Cuando se publiquen aparecerán aquí.</p>
        </div>
    </vx-card>
    <ul v-else class="vp-grid">
        <li v-for="item in delArea" :key="item.id || item.nombre" class="vp-item">
            <vx-card class="vp-card" role="button" tabindex="0" :aria-label="'Abrir ' + item.nombre" @click="verPublicacion(item)" @keyup.enter.self="verPublicacion(item)">
                <template slot="no-body">
                    <div class="vp-portada-caja">
                        <img class="vp-portada" :src="portadaDe(item)" :alt="'Portada de ' + item.nombre" @error="$event.target.style.visibility = 'hidden'">
                    </div>
                    <div class="vp-card-cuerpo">
                        <span class="vp-fecha">{{ item.updatedAt | fecha }}</span>
                        <span class="vp-nombre">{{ item.nombre }}</span>
                    </div>
                </template>
            </vx-card>
        </li>
    </ul>
</div>
</template>

<script>
import Vue from 'vue'

import axios from 'axios'
import vSelect from 'vue-select'
import moment from "moment";
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
Vue.filter('fecha', function (value) {
    if (value) {
        return moment(String(value)).format('YYYY-MM-DD HH:mm')
    }
});
export default {
    components: {
        'v-select': vSelect,
        EncabezadoCurso,
    },
    computed: {
        // área activa para vs-tabs
        tabIdx: {
            get() { return Math.max(0, this.areas.findIndex(t => t.id === this.area)) },
            set(i) { const t = this.areas[i]; if (t) this.area = t.id },
        },
        delArea() {
            return this.publicaciones.filter(p => p.asignatura && p.asignatura.id == this.area)
        },
    },
    data() {
        return {
            publicaciones: [],
            area: 1,
            cargando: true,
            areas: [{
                'id': 1,
                'nombre': 'Lengua'
            }, {
                'id': 2,
                'nombre': 'Matemática'
            }, {
                'id': 3,
                'nombre': 'Ciencias Naturales'
            }, {
                'id': 4,
                'nombre': 'Ciencias Sociales'
            }, {
                'id': 5,
                'nombre': 'Enseñanza educación'
            }],
            tituloTab: '',
            modalPDF: false,
            documentoUrl: '',
            formatoDoc: 0,
            grupo_admin: '',
            contenido: '',

        }
    },
    mounted() {
        localStorage.removeItem('verArticulo');
        this.usuario = JSON.parse(localStorage.getItem('usuario'))
        this.grupo_admin = this.usuario.id_group
        this.modalPDF = false;
        this.getPublicaciones();
    },
    methods: {
        getPublicaciones() {
            let me = this;
            axios.get('https://foro.prolipadigital.com.ec/publicaciones?estado=true')
                .then(res => {
                    me.publicaciones = res.data;
                    me.cargando = false;
                })
                .catch(error => {
                    me.cargando = false;
                    console.log(error)
                })
        },
        cantidadDe(id) {
            return this.publicaciones.filter(p => p.asignatura && p.asignatura.id == id).length
        },
        portadaDe(item) {
            return item.portada == undefined
                ? 'https://foro.prolipadigital.com.ec/uploads/portada_publicaciones_cfefb0594c.jpg'
                : 'https://foro.prolipadigital.com.ec' + item.portada.url
        },
        volver() {
            this.$router.go(-1);
        },
        volverDocentes() {
            this.$router.back();
        },
        verPublicacion(item) {
            let me = this;
            if (item.archivo[0].length == 0) {
                me.$vs.notify({
                    text: 'Este archivo no existe',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return
            }
            window.open('https://docs.google.com/viewer?url=https://foro.prolipadigital.com.ec' + item.archivo[0].url, '_blank')
            // localStorage.setItem('verArticulo', JSON.stringify(item.archivo[0]));
            // me.$vs.loading.close()
            // this.$router.push('/articulo');

            // me.modalPDF = true;
        },

    }
}
</script>

<style scoped>
/* Solo acomodo (flex/grid/espaciado); el aspecto lo ponen los componentes Vuexy */
.vp { max-width: 1100px; }
.vp-desc { margin: 2px 0 0; font-size: 0.875rem; opacity: 0.7; }
.vp-tabs { margin-bottom: 20px; }
.vp-aviso { padding: 24px; text-align: center; font-size: 0.875rem; opacity: 0.7; }
.vp-vacio { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 16px; text-align: center; }
.vp-vacio-titulo { margin: 0; font-weight: 600; }
.vp-grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr; gap: 16px; }
.vp-item { display: flex; }
.vp-card { width: 100%; margin-bottom: 0; cursor: pointer; }
.vp-card >>> .vx-card__body { display: flex; flex-direction: column; height: 100%; padding: 0; border-radius: inherit; overflow: hidden; }
.vp-portada-caja { display: block; height: 150px; background: #f1f5f9; }
.vp-portada { display: block; width: 100%; height: 100%; object-fit: cover; }
.vp-card-cuerpo { display: flex; flex-direction: column; gap: 4px; padding: 12px 14px 14px; }
.vp-fecha { font-size: 0.72rem; opacity: 0.6; }
.vp-nombre { font-size: 0.95rem; font-weight: 600; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
@media (min-width: 640px) { .vp-grid { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1024px) { .vp-grid { grid-template-columns: repeat(3, 1fr); } }
/* ==== modo oscuro (solo lo propio: fondo de la portada) ==== */
body.theme-dark .vp-portada-caja { background: #222a5c; }
/* ==== fin modo oscuro ==== */
</style>
