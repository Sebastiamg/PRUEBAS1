<template>
<div class="mp">
    <encabezado-curso titulo="Material de apoyo" subtitulo="Abre los materiales digitales de tus libros." icono="FolderIcon" color="verde" regresar-a="/docente/desglose_curso" />

    <div v-if="cargando" class="mp-aviso">Cargando material…</div>
    <div v-else-if="!materials.length" class="mp-vacio">
        <span class="mp-vacio-icono"><feather-icon icon="FolderIcon" svgClasses="w-6 h-6" /></span>
        <p class="mp-vacio-titulo">Todavía no hay material de apoyo</p>
        <p class="mp-desc">Cuando se agregue aparecerá aquí.</p>
    </div>
    <ul v-else class="mp-grid">
        <li v-for="(item,$index) in materials" :key="$index">
            <article class="mp-card">
                <span class="mp-portada-caja">
                    <img class="mp-portada" :src="$data_url+'tareas/img/'+item.imagenmaterial" :alt="'Portada de ' + item.nombrematerial" @error="$event.target.style.visibility = 'hidden'">
                </span>
                <div class="mp-cuerpo">
                    <h3 class="mp-nombre">{{ item.nombrematerial }}</h3>
                    <p v-if="item.descripcionmaterial" class="mp-detalle">{{ item.descripcionmaterial }}</p>
                    <button type="button" class="mp-btn" @click="datomaterial(item.webmaterial)">
                        <feather-icon icon="BookOpenIcon" svgClasses="w-4 h-4" /> Abrir material
                    </button>
                </div>
            </article>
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
.mp{ max-width: 1100px; }
.mp-desc{ margin: 2px 0 0; font-size: 0.875rem; color: #64748b; }
.mp-aviso{ padding: 24px; text-align: center; font-size: 0.875rem; color: #64748b; }
.mp-vacio{ display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 32px 16px; text-align: center; border: 1px dashed #cbd5e1; border-radius: 16px; background: #fff; }
.mp-vacio-icono{ display: grid; place-items: center; width: 48px; height: 48px; border-radius: 999px; background: #f1f5f9; color: #94a3b8; }
.mp-vacio-titulo{ margin: 0; font-weight: 600; color: #334155; }
.mp-grid{ list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr; gap: 16px; }
.mp-card{ display: flex; flex-direction: column; height: 100%; overflow: hidden; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease; }
.mp-card:hover{ transform: translateY(-2px); border-color: #7dd3fc; box-shadow: 0 6px 18px rgba(15, 23, 42, 0.1); }
.mp-portada-caja{ display: block; height: 160px; background: #f1f5f9; }
.mp-portada{ display: block; width: 100%; height: 100%; object-fit: cover; }
.mp-cuerpo{ display: flex; flex: 1; flex-direction: column; gap: 6px; padding: 14px; }
.mp-nombre{ margin: 0; font-size: 0.98rem; font-weight: 600; line-height: 1.3; color: #0f172a; }
.mp-detalle{ margin: 0; font-size: 0.85rem; line-height: 1.4; color: #64748b; }
.mp-btn{ display: inline-flex; align-items: center; justify-content: center; gap: 6px; margin-top: auto; padding: 9px 14px; font-family: inherit; font-size: 0.85rem; font-weight: 600; color: #fff; background: #0284c7; border: 1px solid #0284c7; border-radius: 10px; cursor: pointer; transition: background 0.15s ease; }
.mp-btn:hover{ background: #0369a1; border-color: #0369a1; }
@media (min-width: 640px){ .mp-grid{ grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1024px){ .mp-grid{ grid-template-columns: repeat(3, 1fr); } }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .mp-desc { color: #c2c6dc; }
body.theme-dark .mp-aviso { color: #c2c6dc; }
body.theme-dark .mp-vacio { border: 1px dashed #414561; background: #171e49; }
body.theme-dark .mp-vacio-icono { background: #222a5c; color: #9aa3c7; }
body.theme-dark .mp-vacio-titulo { color: #ebeefd; }
body.theme-dark .mp-card { background: #171e49; border: 1px solid #414561; }
body.theme-dark .mp-card:hover { border-color: hsla(199,70%,60%,.45); }
body.theme-dark .mp-portada-caja { background: #222a5c; }
body.theme-dark .mp-nombre { color: #ebeefd; }
body.theme-dark .mp-detalle { color: #c2c6dc; }
/* ==== fin modo oscuro ==== */
</style>
