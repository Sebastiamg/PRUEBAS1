<template>
<div class="mp">
    <encabezado-curso titulo="Material de apoyo" subtitulo="Abre los materiales digitales de tus libros." icono="FolderIcon" color="verde" regresar-a="/docente/desglose_curso" />

    <div v-if="cargando" class="mp-aviso">Cargando material…</div>
    <vx-card v-else-if="!materials.length">
        <div class="mp-vacio">
            <feather-icon icon="FolderIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="{ background: 'rgba(var(--vs-primary),.15)' }" />
            <p class="mp-vacio-titulo">Todavía no hay material de apoyo</p>
            <p class="mp-desc">Cuando se agregue aparecerá aquí.</p>
        </div>
    </vx-card>
    <ul v-else class="mp-grid">
        <li v-for="(item,$index) in materials" :key="$index" class="mp-item">
            <vx-card class="mp-card">
                <template slot="no-body">
                    <div class="mp-portada-caja">
                        <img class="mp-portada" :src="$data_url+'tareas/img/'+item.imagenmaterial" :alt="'Portada de ' + item.nombrematerial" @error="$event.target.style.visibility = 'hidden'">
                    </div>
                    <div class="mp-cuerpo">
                        <h3 class="mp-nombre">{{ item.nombrematerial }}</h3>
                        <p v-if="item.descripcionmaterial" class="mp-detalle">{{ item.descripcionmaterial }}</p>
                        <vs-button class="mp-btn" color="primary" icon-pack="feather" icon="icon-book-open" @click="datomaterial(item.webmaterial)">Abrir material</vs-button>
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
import 'vue-select/dist/vue-select.css';
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
Vue.use(axios)
export default {
    components: {
        'v-select': vSelect,
        EncabezadoCurso,
    },
    data() {
        return {
            activePrompt: false,
            activePrompt2: false,
            val: '',
            idmaterial: '',
            valMultipe: {
                value1: '',
                value2: ''
            },
            select: [],
            materials: [],
            usuario: [],
            cargando: true,
        }
    },
    computed: {
        validName() {
            return (this.valMultipe.value1.length > 0 && this.valMultipe.value2.length > 0)
        }
    },
    created() {
        this.usuario = JSON.parse(localStorage.getItem('usuario'));
    },
    mounted() {
        this.getLibros()
    },
    methods: {
        async getLibros() {
            let me = this;
            this.$http.get(this.$server_url+'material?idusuario=' + me.usuario.idusuario)
                .then(function (response) {
                    me.materials = response.data
                    me.cargando = false
                })
                .catch(function (error) { me.cargando = false })
        },
        datomaterial(url) {
            localStorage.url = url;
            this.$router.push('/docente/material/digital');
        },
    },
}
</script>

<style scoped>
/* Solo acomodo (flex/grid/espaciado); el aspecto lo ponen los componentes Vuexy */
.mp { max-width: 1100px; }
.mp-desc { margin: 2px 0 0; font-size: 0.875rem; opacity: 0.7; }
.mp-aviso { padding: 24px; text-align: center; font-size: 0.875rem; opacity: 0.7; }
.mp-vacio { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 16px; text-align: center; }
.mp-vacio-titulo { margin: 0; font-weight: 600; }
.mp-grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr; gap: 16px; }
.mp-item { display: flex; }
.mp-card { width: 100%; margin-bottom: 0; }
.mp-card >>> .vx-card__body { display: flex; flex-direction: column; height: 100%; padding: 0; border-radius: inherit; overflow: hidden; }
.mp-portada-caja { display: block; height: 160px; background: #f1f5f9; }
.mp-portada { display: block; width: 100%; height: 100%; object-fit: cover; }
.mp-cuerpo { display: flex; flex: 1; flex-direction: column; gap: 6px; padding: 14px; }
.mp-nombre { margin: 0; font-size: 0.98rem; font-weight: 600; line-height: 1.3; }
.mp-detalle { margin: 0; font-size: 0.85rem; line-height: 1.4; opacity: 0.7; }
.mp-btn { margin-top: auto; }
@media (min-width: 640px) { .mp-grid { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1024px) { .mp-grid { grid-template-columns: repeat(3, 1fr); } }
/* ==== modo oscuro (solo lo propio: fondo de la portada) ==== */
body.theme-dark .mp-portada-caja { background: #222a5c; }
/* ==== fin modo oscuro ==== */
</style>
