<template>
<div class="rf">
    <EncabezadoCurso titulo="Respuestas del foro" :subtitulo="foro.tema || ''" icono="MessageCircleIcon" color="violeta" :regresarA="rutaForos" />

    <!-- Datos del foro -->
    <section class="rf-tarjeta">
        <h2 class="rf-foro-titulo">{{ foro.tema }}</h2>
        <dl class="rf-datos">
            <div class="rf-dato">
                <dt>Fecha inicio</dt>
                <dd>{{ fechaLarga(foro.fecha_inicio) }}</dd>
            </div>
            <div class="rf-dato">
                <dt>Fecha fin</dt>
                <dd>{{ fechaLarga(foro.fecha_final) }}</dd>
            </div>
            <div class="rf-dato rf-dato-ancho">
                <dt>Ver comentarios</dt>
                <dd>
                    <span v-if="ver_coments">Todos los estudiantes pueden visualizar los comentarios de sus compañeros </span>
                    <span v-if="!ver_coments">Ningún estudiante puede ver los comentarios de sus compañeros </span>
                </dd>
            </div>
        </dl>
        <quill-editor :disabled="true" class="foro-detalle" v-model="foro.descripcion" :options="editorOption"></quill-editor>
    </section>

    <!-- Respuestas de los estudiantes -->
    <h2 class="rf-seccion-titulo">Respuestas <span class="rf-cuenta">{{ respuestas.length }}</span></h2>

    <div v-if="respuestas.length" class="rf-respuestas">
        <article class="rf-respuesta" v-for="(item,$indexs) in respuestas" :key="$indexs+'a'">
            <header class="rf-resp-cab">
                <span class="rf-avatar">{{ iniciales(item) }}</span>
                <div class="rf-resp-autor">
                    <p class="rf-resp-nombre">{{item.nombres}} {{item.apellidos}}</p>
                    <span class="rf-resp-fecha">{{fechaCorta(item.created_at)}}</span>
                </div>
            </header>
            <quill-editor class="rf-resp-texto" :disabled="true" v-model="item.respuesta" :options="editorOption"></quill-editor>
            <footer class="rf-resp-pie">
                <span class="rf-puntaje-label">Puntaje:</span>
                <star-rating v-model="item.nota" :active-on-click="false" :star-size="30" @rating-selected="calificar(item,item.nota)"></star-rating>
            </footer>
        </article>
    </div>
    <div v-else class="rf-vacio">Aún no hay respuestas de los estudiantes.</div>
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
.rf-tarjeta, .rf-respuesta { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.rf-tarjeta { padding: 18px; margin-bottom: 24px; }
.rf-foro-titulo { margin: 0 0 14px; font-size: 1.05rem; font-weight: 600; color: #0f172a; overflow-wrap: anywhere; }
.rf-datos { display: grid; grid-template-columns: 1fr; gap: 10px; margin: 0 0 16px; }
.rf-dato { padding: 10px 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; }
.rf-dato dt { font-size: 0.72rem; font-weight: 600; letter-spacing: 0.03em; text-transform: uppercase; color: #64748b; }
.rf-dato dd { margin: 2px 0 0; font-size: 0.85rem; color: #0f172a; }

.rf-seccion-titulo { display: flex; align-items: center; gap: 8px; margin: 0 0 10px; font-size: 1rem; font-weight: 600; color: #0f172a; }
.rf-cuenta { padding: 1px 8px; font-size: 0.72rem; font-weight: 600; color: #64748b; background: #f1f5f9; border-radius: 999px; }
.rf-respuestas { display: grid; grid-template-columns: 1fr; gap: 14px; }
.rf-respuesta { display: flex; flex-direction: column; gap: 12px; padding: 16px; }
.rf-resp-cab { display: flex; align-items: center; gap: 12px; }
.rf-avatar { flex-shrink: 0; display: grid; place-items: center; width: 36px; height: 36px; font-size: 0.8rem; font-weight: 600; color: #6d28d9; background: #f5f3ff; border-radius: 50%; }
.rf-resp-autor { min-width: 0; }
.rf-resp-nombre { margin: 0; font-size: 0.875rem; font-weight: 500; color: #0f172a; }
.rf-resp-fecha { font-size: 0.75rem; color: #64748b; }
.rf-resp-pie { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding-top: 12px; border-top: 1px solid #f1f5f9; }
.rf-puntaje-label { font-size: 0.8rem; font-weight: 600; color: #475569; }
.rf-vacio { padding: 28px 16px; font-size: 0.875rem; color: #64748b; text-align: center; border: 1px dashed #cbd5e1; border-radius: 14px; }

@media (min-width: 640px) {
    .rf-datos { grid-template-columns: 1fr 1fr; }
    .rf-dato-ancho { grid-column: 1 / -1; }
}
/* ==== modo oscuro (generado) ==== */
body.theme-dark .rf-tarjeta,
body.theme-dark .rf-respuesta { background: #171e49; border: 1px solid #414561; }
body.theme-dark .rf-foro-titulo { color: #ebeefd; }
body.theme-dark .rf-dato { background: #1b2252; border: 1px solid #414561; }
body.theme-dark .rf-dato dt { color: #c2c6dc; }
body.theme-dark .rf-dato dd { color: #ebeefd; }
body.theme-dark .rf-seccion-titulo { color: #ebeefd; }
body.theme-dark .rf-cuenta { color: #c2c6dc; background: #222a5c; }
body.theme-dark .rf-avatar { color: hsl(263,75%,74%); background: hsla(250,100%,60%,.16); }
body.theme-dark .rf-resp-nombre { color: #ebeefd; }
body.theme-dark .rf-resp-fecha { color: #c2c6dc; }
body.theme-dark .rf-resp-pie { border-top: 1px solid #414561; }
body.theme-dark .rf-puntaje-label { color: #c2c6dc; }
body.theme-dark .rf-vacio { color: #c2c6dc; border: 1px dashed #414561; }
/* ==== fin modo oscuro ==== */
</style>

<style>
/* Texto del foro y de las respuestas (editor de solo lectura) */
.rf .foro-detalle { border: 1px solid #e2e8f0; border-radius: 12px; background: #fff; }
.rf .foro-detalle .ql-container, .rf .rf-resp-texto .ql-container { border: 0; font-size: 0.9rem; }
.rf .rf-resp-texto { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .rf .foro-detalle { border: 1px solid #414561; background: #171e49; }
body.theme-dark .rf .rf-resp-texto { background: #1b2252; border: 1px solid #414561; }
/* ==== fin modo oscuro ==== */
</style>
