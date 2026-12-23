<template>
<div class="rf">
    <EncabezadoCurso titulo="Respuestas del foro" :subtitulo="foro.tema || ''" icono="MessageCircleIcon" color="violeta" :regresarA="rutaForos" />

    <!-- Datos del foro -->
    <vx-card class="rf-tarjeta">
        <h2 class="rf-foro-titulo">{{ foro.tema }}</h2>
        <div class="rf-datos">
            <div class="rf-dato">
                <feather-icon icon="CalendarIcon" svgClasses="w-4 h-4" />
                <span>Fecha inicio: <b>{{ fechaLarga(foro.fecha_inicio) }}</b></span>
            </div>
            <div class="rf-dato">
                <feather-icon icon="FlagIcon" svgClasses="w-4 h-4" />
                <span>Fecha fin: <b>{{ fechaLarga(foro.fecha_final) }}</b></span>
            </div>
            <div class="rf-dato rf-dato-ancho">
                <feather-icon icon="UsersIcon" svgClasses="w-4 h-4" />
                <span v-if="ver_coments">Todos los estudiantes pueden visualizar los comentarios de sus compañeros</span>
                <span v-else>Ningún estudiante puede ver los comentarios de sus compañeros</span>
            </div>
        </div>
        <quill-editor :disabled="true" class="rf-consigna" v-model="foro.descripcion" :options="editorOption"></quill-editor>
    </vx-card>

    <!-- Respuestas de los estudiantes -->
    <h2 class="rf-seccion-titulo">Respuestas <vs-chip color="primary" transparent>{{ respuestas.length }}</vs-chip></h2>

    <div v-if="respuestas.length" class="rf-respuestas">
        <vx-card class="rf-respuesta" v-for="(item,$indexs) in respuestas" :key="$indexs+'a'">
            <div class="rf-resp-cab">
                <vs-avatar :text="iniciales(item)" color="primary" aria-hidden="true" />
                <div class="rf-resp-autor">
                    <p class="rf-resp-nombre">{{item.nombres}} {{item.apellidos}}</p>
                    <span class="rf-resp-fecha">{{fechaCorta(item.created_at)}}</span>
                </div>
            </div>
            <quill-editor class="rf-resp-texto" :disabled="true" v-model="item.respuesta" :options="editorOption"></quill-editor>
            <div class="rf-resp-pie">
                <span class="rf-puntaje-label">Puntaje:</span>
                <star-rating v-model="item.nota" :active-on-click="false" :star-size="30" @rating-selected="calificar(item,item.nota)"></star-rating>
            </div>
        </vx-card>
    </div>
    <vx-card v-else class="rf-vacio">Aún no hay respuestas de los estudiantes.</vx-card>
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
import EncabezadoCurso from "@/views/docentes/components/EncabezadoCurso.vue";
Vue.use(VueYoutube);
Vue.use(axios);
import moment from "moment";
Vue.filter('fecha', function (value) {
    if (value) {
        return moment(String(value)).format('YYYY-MM-DD HH:mm')
    }
});
export default {
    components: {
        EncabezadoCurso,
        StarRating,
        quillEditor,
        flatPickr,
        'v-select': vSelect,
    },
    data() {
        return {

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
            foro: [],
            respuestas: [],
            foro: {
                descripcion: ""
            },
            configdateTimePicker: {
                enableTime: true,
                dateFormat: 'M-D-Y H:i'
            },
            ver_coments: '',

        };
    },
    computed: {
        rutaForos() {
            return this.usuario && this.usuario.id_group == 10
                ? '/director/institucion/docentes/contenidos/libro/curso/foro'
                : '/docente/foros_curso'
        },
    },
    created() {
        this.usuario = JSON.parse(localStorage.getItem("usuario"));
    },
    mounted() {
        this.getForo();
    },
    methods: {
        iniciales(item) {
            return ((item.nombres || '').trim().charAt(0) + (item.apellidos || '').trim().charAt(0)).toUpperCase() || '?'
        },
        getForo() {
            let me = this;
            this.$http.get(this.$server_url+'foros/'+ localStorage.idForo)
                .then(function (response) {
                    me.foro = response.data[0];
                    me.ver_coments = me.foro.ver_comentarios;
                    me.getEstudiantesRespuestas(me.foro.id_foro);
                })
                .catch(function (error) {});
        },
        getEstudiantesRespuestas(id) {
            let me = this;
            me.$vs.loading()
            
            this.$http.get(this.$server_url+'get_respuestas_foro/'+ id)
            .then(function (response) {
                me.respuestas = response.data
                me.$vs.loading.close()
            })
            .catch(function (error) { me.$vs.loading.close() });
        },

        calificar(item, nota) {
            let me = this;

            let formData = new FormData();
            formData.append('id', item.id);
            formData.append('nota', nota);

            this.$http.post(this.$server_url+'guardar_nota_foro', formData)
                .then(function (response) {
                    me.getEstudiantesRespuestas(item.id_foro);
                    me.$vs.notify({
                        text: 'Calificación actualizada al estudiante ' + item.nombres + ' ' + item.apellidos,
                        color: 'success',
                        iconPack: 'feather',
                        icon: 'icon-check'
                    })
                })
                .catch(function (error) {})
        },

    },
};
</script>

<style scoped>
/* Solo acomodo (flex/grid/espaciado); el aspecto lo ponen los componentes Vuexy */
.rf-tarjeta { margin-bottom: 24px; }
.rf-foro-titulo { margin: 0 0 14px; font-size: 1.05rem; font-weight: 600; overflow-wrap: anywhere; }
.rf-datos { display: grid; grid-template-columns: 1fr; gap: 8px; margin: 0 0 16px; }
.rf-dato { display: flex; align-items: center; gap: 8px; font-size: 0.85rem; }
.rf-seccion-titulo { display: flex; align-items: center; gap: 8px; margin: 0 0 10px; font-size: 1rem; font-weight: 600; }
.rf-respuestas { display: grid; grid-template-columns: 1fr; gap: 14px; }
.rf-respuesta { margin: 0; }
.rf-respuesta >>> .vx-card__body { display: flex; flex-direction: column; gap: 12px; }
.rf-resp-cab { display: flex; align-items: center; gap: 12px; }
.rf-resp-autor { min-width: 0; }
.rf-resp-nombre { margin: 0; font-size: 0.875rem; font-weight: 500; }
.rf-resp-fecha { font-size: 0.75rem; opacity: 0.7; }
.rf-resp-pie { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding-top: 12px; border-top: 1px solid rgba(128, 128, 128, 0.2); }
.rf-puntaje-label { font-size: 0.8rem; font-weight: 600; }
.rf-vacio { text-align: center; font-size: 0.875rem; opacity: 0.8; }

@media (min-width: 640px) {
    .rf-datos { grid-template-columns: 1fr 1fr; }
    .rf-dato-ancho { grid-column: 1 / -1; }
}
</style>

<style>
/* Texto del foro y de las respuestas (editor de solo lectura) */
.rf .rf-consigna, .rf .rf-resp-texto { border: 1px solid rgba(128, 128, 128, 0.25); border-radius: 8px; }
.rf .rf-consigna .ql-container, .rf .rf-resp-texto .ql-container { border: 0; font-size: 0.9rem; }
</style>
