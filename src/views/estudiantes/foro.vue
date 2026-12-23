<template>
<div class="ce-foros">
    <encabezado-curso titulo="Foros" :subtitulo="subtituloCurso" icono="MessageCircleIcon" color="verde" regresar-a="/estudiante/cursos" />

    <div v-if="!cargando && forosXcurso.length > 1" class="ce-barra">
        <vs-chip color="primary" transparent>{{ forosXcurso.length }} foros</vs-chip>
        <ToggleVista v-model="vista" clave="foros" />
    </div>

    <!-- Cargando -->
    <ul v-if="cargando" class="ce-items" :class="{ 'ce-en-grilla': vista === 'cuadricula' }" aria-busy="true" aria-label="Cargando foros">
        <li v-for="n in 3" :key="'sk' + n">
            <vx-card class="ce-foro ce-esqueleto">
                <span class="ce-sk ce-sk-icono"></span>
                <span class="ce-foro-cuerpo"><span class="ce-sk ce-sk-linea"></span><span class="ce-sk ce-sk-linea ce-sk-corta"></span></span>
            </vx-card>
        </li>
    </ul>

    <!-- Foros -->
    <ul v-else-if="forosXcurso.length > 0" class="ce-items" :class="{ 'ce-en-grilla': vista === 'cuadricula' }" aria-label="Foros del curso">
        <li v-for="(item,$index) in forosXcurso" :key="$index">
            <vx-card class="ce-foro">
                <feather-icon icon="MessageCircleIcon" svgClasses="w-5 h-5" class="ce-icono p-3 inline-flex rounded-full text-success" :style="estiloIcono('success')" />
                <div class="ce-foro-cuerpo">
                    <h3 class="ce-foro-titulo">{{ item.tema || resumen(item.descripcion, 80) }}</h3>
                    <p v-if="item.tema && resumen(item.descripcion, 180)" class="ce-foro-desc">{{ resumen(item.descripcion, 180) }}</p>
                    <div class="ce-foro-meta">
                        <vs-chip :color="estadoForo(item).color" :transparent="!!estadoForo(item).color"><feather-icon :icon="estadoForo(item).icono" svgClasses="w-4 h-4" class="mr-1" /> {{ estadoForo(item).texto }}</vs-chip>
                        <span class="ce-meta"><feather-icon icon="CalendarIcon" svgClasses="w-4 h-4" /> Inicia: <b>{{ fechaLarga(item.fecha_inicio) }}</b></span>
                        <span class="ce-meta"><feather-icon icon="FlagIcon" svgClasses="w-4 h-4" /> Finaliza: <b>{{ fechaLarga(item.fecha_final) }}</b></span>
                    </div>
                </div>
                <vs-button class="ce-foro-btn" color="primary" icon-pack="feather" icon="icon-arrow-right" icon-after @click="respuestasForo(item.id_foro)">Entrar al foro</vs-button>
            </vx-card>
        </li>
    </ul>

    <!-- Sin foros -->
    <vx-card v-else class="ce-vacio">
        <feather-icon icon="MessageCircleIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="estiloIcono('primary')" />
        <p class="ce-vacio-titulo">Tu docente aún no ha creado foros</p>
        <p class="ce-vacio-texto">Cuando haya un foro para este curso aparecerá aquí para que participes.</p>
    </vx-card>
</div>
</template>

<script>
import "quill/dist/quill.core.css";
import "quill/dist/quill.snow.css";
import "quill/dist/quill.bubble.css";
import {
    quillEditor
} from "vue-quill-editor";
import Vue from "vue";
import axios from "axios";
import vSelect from "vue-select";
import "vue-select/dist/vue-select.css";
import Datepicker from "vuejs-datepicker";
import flatPickr from "vue-flatpickr-component";
import "flatpickr/dist/flatpickr.css";
import StarRating from "vue-star-rating";
import {
    getIdFromUrl
} from "vue-youtube";
import VueYoutube from "vue-youtube";
Vue.use(VueYoutube);
Vue.use(axios);
import moment from "moment";
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
import ToggleVista from '@/views/estudiantes/componentes/ToggleVista.vue'
Vue.filter('fecha', function (value) {
    if (value) {
        return moment(String(value)).format('YYYY-MM-DD HH:mm')
    }
});
export default {
    components: {
        EncabezadoCurso,
        ToggleVista,
        StarRating,
        quillEditor,
        flatPickr,
        'v-select': vSelect,
    },
    data() {
        return {
            popupActive: false,
            popupEditar: false,
            usuario: [],
            fecha_inicio: "",
            fecha_final: "",
            descripcion: "",
            estado: true,
            e_fecha_inicio: "",
            e_fecha_final: "",
            e_descripcion: "",
            e_estado: true,
            idtarea: "",
            editorOption: {
                theme: "bubble",
            },
            respuestas: [],
            estudiantes: [],
            foro: {
                descripcion: ""
            },
            configdateTimePicker: {
                enableTime: true,
                dateFormat: 'm-d-Y H:i'
            },
            tmpForo: '',
            forosXcurso: [],
            cargando: true,
            vista: 'lista',
        };
    },
    computed: {
        subtituloCurso() {
            const c = this.tmpForo || {}
            return [c.nombre, c.seccion, c.aula].filter(Boolean).join(' · ')
        },
    },
    created() {
        this.usuario = JSON.parse(localStorage.getItem("usuario"));
        this.tmpForo = JSON.parse(localStorage.getItem("curso_foro"));
    },
    mounted() {
        this.getForos();
    },
    methods: {
        getForos() {
            let me = this;
            if (!me.tmpForo) { me.cargando = false; return }
            this.$http.get(this.$server_url+'foros_curso/'+me.tmpForo.codigo)
                .then(function (response) {
                    me.forosXcurso = response.data || [];
                    me.cargando = false
                })
                .catch(function (error) { me.cargando = false });
        },
        // fondo suave del ícono, como las tarjetas de estadísticas de Vuexy
        estiloIcono(color) {
            return { background: 'rgba(var(--vs-' + color + '),.15)' }
        },
        // texto plano de una descripción con HTML, recortado
        resumen(html, max) {
            const t = String(html || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
            return t.length > max ? t.substring(0, max) + '…' : t
        },
        // abierto / cerrado / aún no inicia, según las fechas
        estadoForo(item) {
            const ahora = new Date()
            const ini = new Date(String(item.fecha_inicio || '').replace(' ', 'T'))
            const fin = new Date(String(item.fecha_final || '').replace(' ', 'T'))
            if (!isNaN(fin) && ahora > fin) return { color: null, icono: 'LockIcon', texto: 'Cerrado' }
            if (!isNaN(ini) && ahora < ini) return { color: 'primary', icono: 'ClockIcon', texto: 'Aún no inicia' }
            return { color: 'success', icono: 'UnlockIcon', texto: 'Abierto' }
        },
        respuestasForo(id_foro) {
            localStorage.setItem('idForo', id_foro)
            this.$router.push('/estudiante/respuestas');
        },
    },
};
</script>

<style scoped>
/* Solo acomodo (flex/grid/espaciado); el aspecto lo ponen los componentes Vuexy */
.ce-barra { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.ce-items { display: flex; flex-direction: column; gap: 16px; margin: 0; padding: 0; list-style: none; }
.ce-foro { margin: 0; }
.ce-foro >>> .vx-card__body { display: flex; align-items: center; gap: 14px; height: 100%; padding: 16px; }
.ce-icono { flex-shrink: 0; }
.ce-foro-cuerpo { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.ce-foro-titulo { margin: 0; font-size: 1rem; font-weight: 600; line-height: 1.35; }
.ce-foro-desc { margin: 0; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: 0.85rem; line-height: 1.45; opacity: 0.75; }
.ce-foro-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; }
.ce-meta { display: inline-flex; align-items: center; gap: 4px; font-size: 0.8rem; opacity: 0.8; }
.ce-foro-btn { flex-shrink: 0; }

.ce-vacio { text-align: center; }
.ce-vacio >>> .vx-card__body { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 40px 16px; }
.ce-vacio-titulo { margin: 0; font-size: 1rem; font-weight: 600; }
.ce-vacio-texto { margin: 0; max-width: 420px; font-size: 0.875rem; opacity: 0.75; }

/* Vista en cuadrícula: tarjetas verticales */
.ce-en-grilla { display: grid; grid-template-columns: 1fr; gap: 20px; }
.ce-en-grilla > li { display: flex; }
.ce-en-grilla .ce-foro { flex: 1; }
.ce-en-grilla .ce-foro >>> .vx-card__body { flex-direction: column; align-items: stretch; gap: 12px; }
.ce-en-grilla .ce-icono { align-self: flex-start; }
.ce-en-grilla .ce-foro-cuerpo { flex: 1 1 auto; }
.ce-en-grilla .ce-foro-btn { width: 100%; margin-top: auto; }
@media (min-width: 700px) { .ce-en-grilla { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1280px) { .ce-en-grilla { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 700px) { .ce-foro >>> .vx-card__body { flex-wrap: wrap; } .ce-foro-cuerpo { flex-basis: calc(100% - 60px); } .ce-foro-btn { width: 100%; } }

/* Esqueletos de carga */
.ce-esqueleto { pointer-events: none; }
.ce-sk { display: block; background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%); background-size: 200% 100%; border-radius: 8px; animation: ce-brillo 1.4s ease-in-out infinite; }
.ce-sk-icono { width: 44px; height: 44px; border-radius: 50%; flex-shrink: 0; }
.ce-sk-linea { height: 14px; width: 70%; margin-bottom: 4px; }
.ce-sk-corta { width: 45%; }
@keyframes ce-brillo { from { background-position: 200% 0; } to { background-position: -200% 0; } }
@media (prefers-reduced-motion: reduce) { .ce-sk { animation: none; } }
body.theme-dark .ce-sk { background: linear-gradient(90deg, #1b2252 25%, #262e63 50%, #1b2252 75%); background-size: 200% 100%; }
</style>
