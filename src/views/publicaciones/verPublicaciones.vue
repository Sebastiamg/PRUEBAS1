<template>
<div class="vp">
    <encabezado-curso titulo="Artículos pedagógicos" subtitulo="Lecturas para tu práctica docente." icono="FileTextIcon" color="azul" regresar-a="/docente/cursos_asig_docente" />

    <!-- Áreas -->
    <div class="vp-tabs" role="tablist">
        <button v-for="t in areas" :key="t.id" type="button" role="tab" class="vp-tab" :class="{ 'vp-tab-activa': area === t.id }" :aria-selected="String(area === t.id)" @click="area = t.id">
            {{ t.nombre }} <span class="vp-cuenta">{{ cantidadDe(t.id) }}</span>
        </button>
    </div>

    <div v-if="cargando" class="vp-aviso">Cargando artículos…</div>
    <div v-else-if="!delArea.length" class="vp-vacio">
        <span class="vp-vacio-icono"><feather-icon icon="FileTextIcon" svgClasses="w-6 h-6" /></span>
        <p class="vp-vacio-titulo">Todavía no hay artículos en esta área</p>
        <p class="vp-desc">Cuando se publiquen aparecerán aquí.</p>
    </div>
    <ul v-else class="vp-grid">
        <li v-for="item in delArea" :key="item.id || item.nombre">
            <a href="#" class="vp-card" @click.prevent="verPublicacion(item)">
                <span class="vp-portada-caja">
                    <img class="vp-portada" :src="portadaDe(item)" :alt="'Portada de ' + item.nombre" @error="$event.target.style.visibility = 'hidden'">
                </span>
                <span class="vp-card-cuerpo">
                    <span class="vp-fecha">{{ item.updatedAt | fecha }}</span>
                    <span class="vp-nombre">{{ item.nombre }}</span>
                </span>
            </a>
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
.vp{ max-width: 1100px; }
.vp-desc{ margin: 2px 0 0; font-size: 0.875rem; color: #64748b; }
.vp-tabs{ display: flex; gap: 4px; margin-bottom: 20px; overflow-x: auto; border-bottom: 1px solid #e2e8f0; scrollbar-width: none; }
.vp-tabs::-webkit-scrollbar{ display: none; }
.vp-tab{ display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; margin-bottom: -1px; padding: 10px 16px; font-size: 0.9rem; font-weight: 500; color: #64748b; background: none; border: 0; border-bottom: 2px solid transparent; cursor: pointer; transition: color 0.15s ease, border-color 0.15s ease; }
.vp-tab:hover{ color: #0f172a; }
.vp-tab-activa{ color: #0369a1; border-bottom-color: #0284c7; font-weight: 600; }
.vp-cuenta{ padding: 0 7px; font-size: 0.72rem; font-weight: 600; line-height: 1.4rem; color: #475569; background: #f1f5f9; border-radius: 999px; }
.vp-tab-activa .vp-cuenta{ color: #0369a1; background: #e0f2fe; }
.vp-aviso{ padding: 24px; text-align: center; font-size: 0.875rem; color: #64748b; }
.vp-vacio{ display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 32px 16px; text-align: center; border: 1px dashed #cbd5e1; border-radius: 16px; background: #fff; }
.vp-vacio-icono{ display: grid; place-items: center; width: 48px; height: 48px; border-radius: 999px; background: #f1f5f9; color: #94a3b8; }
.vp-vacio-titulo{ margin: 0; font-weight: 600; color: #334155; }
.vp-grid{ list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr; gap: 16px; }
.vp-card{ display: flex; flex-direction: column; height: 100%; overflow: hidden; color: inherit; text-decoration: none; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease; }
.vp-card:hover{ transform: translateY(-2px); border-color: #7dd3fc; box-shadow: 0 6px 18px rgba(15, 23, 42, 0.1); }
.vp-portada-caja{ display: block; height: 150px; background: #f1f5f9; }
.vp-portada{ display: block; width: 100%; height: 100%; object-fit: cover; }
.vp-card-cuerpo{ display: flex; flex-direction: column; gap: 4px; padding: 12px 14px 14px; }
.vp-fecha{ font-size: 0.72rem; color: #94a3b8; }
.vp-nombre{ font-size: 0.95rem; font-weight: 600; line-height: 1.3; color: #0f172a; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
@media (min-width: 640px){ .vp-grid{ grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1024px){ .vp-grid{ grid-template-columns: repeat(3, 1fr); } }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .vp-desc { color: #c2c6dc; }
body.theme-dark .vp-tabs { border-bottom: 1px solid #414561; }
body.theme-dark .vp-tab { color: #c2c6dc; }
body.theme-dark .vp-tab:hover { color: #ebeefd; }
body.theme-dark .vp-tab-activa { color: hsl(201,75%,74%); }
body.theme-dark .vp-cuenta { color: #c2c6dc; background: #222a5c; }
body.theme-dark .vp-tab-activa .vp-cuenta { color: hsl(201,75%,74%); background: hsla(204,94%,60%,.16); }
body.theme-dark .vp-aviso { color: #c2c6dc; }
body.theme-dark .vp-vacio { border: 1px dashed #414561; background: #171e49; }
body.theme-dark .vp-vacio-icono { background: #222a5c; color: #9aa3c7; }
body.theme-dark .vp-vacio-titulo { color: #ebeefd; }
body.theme-dark .vp-card { background: #171e49; border: 1px solid #414561; }
body.theme-dark .vp-card:hover { border-color: hsla(199,70%,60%,.45); }
body.theme-dark .vp-portada-caja { background: #222a5c; }
body.theme-dark .vp-fecha { color: #9aa3c7; }
body.theme-dark .vp-nombre { color: #ebeefd; }
/* ==== fin modo oscuro ==== */
</style>
