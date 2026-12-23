<template>
<div class="ce-foro-pag">
    <encabezado-curso :titulo="contenido.tema || 'Foro'" subtitulo="Lee la consigna y participa con tu respuesta" icono="MessageCircleIcon" color="verde" regresar-a="/estudiante/foro" />

    <!-- Consigna del foro -->
    <vx-card class="ce-consigna">
        <div class="ce-consigna-cuerpo">
            <div class="ce-consigna-cab">
                <h2 class="ce-consigna-titulo"><feather-icon icon="FileTextIcon" svgClasses="w-5 h-5" /> Consigna</h2>
                <vs-chip :color="foroAbierto ? 'success' : null" :transparent="foroAbierto">
                    <feather-icon :icon="foroAbierto ? 'UnlockIcon' : 'LockIcon'" svgClasses="w-4 h-4" class="mr-1" /> {{ foroAbierto ? 'Abierto' : 'Cerrado' }}
                </vs-chip>
            </div>
            <div v-html="contenido.descripcion" class="foro-detalle ce-consigna-texto"></div>
            <p v-if="contenido.fecha_final" class="ce-consigna-fecha"><feather-icon icon="FlagIcon" svgClasses="w-4 h-4" /> Finaliza: <b>{{ fechaLarga(contenido.fecha_final) }}</b></p>
            <vs-button color="primary" icon-pack="feather" icon="icon-edit" @click="verificarFecha(contenido)">Responder foro</vs-button>
        </div>
    </vx-card>

    <!-- Responder -->
    <vs-popup class="ce-popup" title="Responder foro" :active.sync="popupActive">
        <div class="ce-responder">
            <div class="ce-responder-cab">
                <feather-icon icon="MessageCircleIcon" svgClasses="w-5 h-5" class="ce-icono p-3 inline-flex rounded-full text-success" :style="estiloIcono('success')" />
                <div>
                    <p class="ce-responder-et">Estás respondiendo a</p>
                    <p class="ce-responder-tema">{{ contenido.tema || 'Foro' }}</p>
                </div>
            </div>
            <p class="ce-responder-ayuda">Escribe tu respuesta. Puedes dar formato al texto con la barra de herramientas.</p>
            <quill-editor class="w-full h-25" style="height:200px" v-model="descripcion" @input="errorRespuesta = ''"></quill-editor>
            <div v-if="errorRespuesta" role="alert">
                <vs-alert color="danger" icon-pack="feather" icon="icon-alert-triangle" margin="0">{{ errorRespuesta }}</vs-alert>
            </div>
            <div class="ce-botones">
                <vs-button color="primary" type="border" :disabled="guardando" @click="popupActive = false">Cancelar</vs-button>
                <vs-button color="primary" icon-pack="feather" :icon="guardando ? 'icon-loader' : 'icon-send'" :disabled="guardando" @click="guardarRespuesta()">{{ guardando ? 'Publicando…' : 'Publicar respuesta' }}</vs-button>
            </div>
        </div>
    </vs-popup>

    <!-- Conversación -->
    <section class="ce-conversacion" aria-labelledby="ce-conv-t">
        <div class="ce-conv-cab">
            <h2 id="ce-conv-t" class="ce-conv-titulo">Respuestas <vs-chip class="ce-conv-cuenta">{{ respuestas.length }}</vs-chip></h2>
            <vs-chip :color="ver_coments ? 'primary' : 'success'" transparent>
                <feather-icon :icon="ver_coments ? 'UsersIcon' : 'UserIcon'" svgClasses="w-4 h-4" class="mr-1" /> {{ ver_coments ? 'Todas las respuestas' : 'Mis respuestas' }}
            </vs-chip>
        </div>

        <vx-card v-if="!respuestas.length" class="ce-vacio">
            <feather-icon icon="MessageCircleIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="estiloIcono('primary')" />
            <p class="ce-vacio-titulo">{{ ver_coments ? 'Aún nadie ha respondido' : 'Todavía no has respondido' }}</p>
            <p class="ce-vacio-texto">Toca «Responder foro» para dar tu opinión.</p>
        </vx-card>

        <ul v-else class="ce-hilo">
            <li v-for="(item,$indexs) in respuestas" :key="$indexs+'a'" class="ce-resp">
                <vs-avatar class="ce-avatar" :text="iniciales(item)" :color="esMia(item) ? 'success' : 'primary'" aria-hidden="true" />
                <vx-card class="ce-resp-caja">
                    <div class="ce-resp-cab">
                        <span class="ce-resp-autor">{{ item.nombres }} {{ item.apellidos }}</span>
                        <vs-chip v-if="esMia(item)" color="success" transparent>Tú</vs-chip>
                        <span class="ce-resp-fecha">{{ fechaCorta(item.updated_at) }}</span>
                    </div>
                    <div class="ce-resp-texto" v-html="item.respuesta"></div>
                    <div v-if="radios2==1 && item.nota" class="ce-resp-nota">
                        <span class="ce-resp-nota-et">Puntaje</span>
                        <star-rating v-model="item.nota" read-only :active-on-click="false" :star-size="22"></star-rating>
                    </div>
                </vx-card>
            </li>
        </ul>
    </section>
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
import _color from '@/assets/utils/color.js';
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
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
            foroId: '',
            usuario: [],
            contenido: [],
            respuestasTotal: [],
            respuestas: [],
            estudiantes: [],
            foro: {
                descripcion: ""
            },
            configdateTimePicker: {
                enableTime: true,
                dateFormat: 'm-d-Y H:i'
            },
            popupActive: false,
            descripcion: "",
            estado: true,
            e_fecha_inicio: "",
            e_fecha_final: "",
            e_descripcion: "",
            editorOption: {
                theme: "bubble",
            },
            configdateTimePicker: {
                enableTime: true,
                dateFormat: 'm-d-Y H:i'
            },
            _id: '',
            ver_coments: '',
            radios2: 1, //primero ver solo respuestas del estudiante
            id_respuesta_selected: '',
            guardando: false,
            errorRespuesta: '',
        }
    },
    computed: {
        // el foro sigue abierto mientras no pase su fecha final
        foroAbierto() {
            const fin = new Date(String(this.contenido && this.contenido.fecha_final || '').replace(' ', 'T'))
            return isNaN(fin) ? true : new Date() < fin
        },
    },
    // vs-popup se mueve a <body>: al salir de la pantalla se quita para que no quede abierto sobre la siguiente
    beforeDestroy() {
        this.$children.forEach(c => { if (c.$options.name === 'VsPopup' && c.$el && c.$el.parentNode) c.$el.parentNode.removeChild(c.$el) })
    },
    mounted() {
        let me = this;
        me.usuario = JSON.parse(localStorage.getItem('usuario'));
        me.foroId = (localStorage.getItem('idForo'));
        me.getForo();
    },
    methods: {
        getForo() {
            let me = this;
            this.$http.get(this.$server_url+'get_respuestas_foro/' + me.foroId)
                .then(function (response) {
                    me.contenido = response.data[0];
                    me.ver_coments = me.contenido.ver_comentarios
                    console.log("xd",me.ver_coments)
                    me.getRespuestasTotal();
                })
                .catch(function (error) {});
        },
        getRespuestasTotal() {
            let me = this;
            me.$vs.loading()
            this.$http.get(this.$server_url+'get_respuestas_foro/' + me.foroId)
            .then(function (response) {
                me.respuestasTotal = response.data;
                me.$vs.loading.close()
                me.getRespuestas()
            })
            .catch(function (error) {
                // console.log('no se conecto abuscar respuestas del foro ' + error)
                me.$vs.loading.close()
            });
        },
        getRespuestas() {
            let me = this;
            me.respuestas = [];
            //var todas las respuestas
            if(me.ver_coments == 1){
                me.respuestas = me.respuestasTotal
            }else{
                me.respuestas = me.respuestasTotal.filter(p => p.id_usuario == me.usuario.idusuario)
            }
            console.log("res",me.respuestas)
            // if (me.radios2 == 1) {
            //     for (let index = 0; index < me.respuestasTotal.length; index++) {
            //         if (me.respuestasTotal[index].id_usuario == me.usuario.idusuario) {
            //             me.respuestas.push(me.respuestasTotal[index])
            //         }
            //     }
            // } else {
            //     me.respuestas = me.respuestasTotal;
            // }
        },

        // fondo suave del ícono, como las tarjetas de estadísticas de Vuexy
        estiloIcono(color) {
            return { background: 'rgba(var(--vs-' + color + '),.15)' }
        },
        // ¿la respuesta es del estudiante actual?
        esMia(item) {
            return item.id_usuario == this.usuario.idusuario
        },
        iniciales(item) {
            const n = String(item.nombres || '').trim().charAt(0)
            const a = String(item.apellidos || '').trim().charAt(0)
            return (n + a).toUpperCase() || '?'
        },
        guardarRespuesta() {
            let me = this;
            // validación en línea: la respuesta no puede estar vacía
            const textoPlano = String(me.descripcion || '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim()
            const hayImagen = /<img\b/i.test(String(me.descripcion || ''))
            if (!textoPlano && !hayImagen) {
                me.errorRespuesta = 'Escribe tu respuesta antes de publicarla.'
                return
            }
            me.guardando = true

            let formData = new FormData();
            formData.append('id', me.id_respuesta_selected);
            formData.append('id_foro', me.foroId);
            formData.append('respuesta', me.descripcion);
            formData.append('nota', 0);
            formData.append('estado', 1);
            formData.append('id_usuario', me.usuario.idusuario);

            this.$http.post(this.$server_url+'guardar_respuesta_foro', formData)
                .then(function (response) {
                    me.guardando = false
                    me.getRespuestasTotal();
                    me.popupActive = false;
                    me.descripcion = "";
                    me.$vs.notify({ text: 'Respuesta registrada correctamente', color: 'success', iconPack: 'feather', icon: 'icon-check' })
                })
                .catch(function (error) {
                    me.guardando = false
                    me.errorRespuesta = 'No se pudo publicar tu respuesta. Intenta de nuevo.'
                });
        },
        verificarFecha(item) {
            let me = this;
            let hoy = new Date();
            let fin = new Date(item.fecha_final);

            // alert(hoy +' - '+ fin)
            if (hoy<fin) {
                me.popupActive = true;
            } else {
                me.$vs.notify({
                        text: 'Este foro ya ha caducado',
                        color: 'warning',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    })
            }
        },
    }
}
</script>

<style lang="css">
.foro-detalle {
    border: 1px solid #ccc;
    border-radius: 10px;
}
</style>

<style scoped>
/* Solo acomodo (flex/grid/espaciado); el aspecto lo ponen los componentes Vuexy */
.ce-consigna { margin-bottom: 20px; }
.ce-consigna-cuerpo { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; }
.ce-consigna-cab { display: flex; align-items: center; justify-content: space-between; gap: 10px; width: 100%; }
.ce-consigna-titulo { display: flex; align-items: center; gap: 8px; margin: 0; font-size: 1rem; font-weight: 600; }
.ce-consigna-texto { width: 100%; padding: 14px 16px; line-height: 1.6; border: 1px solid rgba(128, 128, 128, 0.25); border-radius: 8px; overflow-wrap: anywhere; }
.ce-consigna-texto >>> img { max-width: 100%; height: auto; }
.ce-consigna-fecha { display: flex; align-items: center; gap: 6px; margin: 0; font-size: 0.85rem; opacity: 0.8; }

.ce-responder { display: flex; flex-direction: column; gap: 14px; }
.ce-responder-ayuda { margin: 0; font-size: 0.875rem; opacity: 0.75; }
.ce-responder-cab { display: flex; align-items: center; gap: 12px; }
.ce-icono { flex-shrink: 0; }
.ce-responder-et { margin: 0; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.7; }
.ce-responder-tema { margin: 0; font-size: 0.95rem; font-weight: 600; }
.ce-botones { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; margin-top: 50px; padding-top: 14px; border-top: 1px solid rgba(128, 128, 128, 0.2); }
/* ventana: ancho cómodo y casi pantalla completa en móvil */
.ce-popup >>> .vs-popup { width: 760px; max-width: calc(100vw - 16px); }

.ce-conv-cab { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 14px; }
.ce-conv-titulo { display: flex; align-items: center; gap: 8px; margin: 0; font-size: 1.1rem; font-weight: 600; }
.ce-hilo { display: flex; flex-direction: column; gap: 14px; margin: 0; padding: 0; list-style: none; }
.ce-resp { display: flex; align-items: flex-start; gap: 12px; }
.ce-avatar { flex-shrink: 0; }
.ce-resp-caja { flex: 1; min-width: 0; margin: 0; }
.ce-resp-cab { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; margin-bottom: 6px; }
.ce-resp-autor { font-size: 0.9rem; font-weight: 600; }
.ce-resp-fecha { margin-left: auto; font-size: 0.75rem; opacity: 0.6; }
.ce-resp-texto { font-size: 0.9rem; line-height: 1.6; overflow-wrap: anywhere; }
.ce-resp-texto >>> p { margin: 0 0 6px; }
.ce-resp-texto >>> img { max-width: 100%; height: auto; border-radius: 8px; }
.ce-resp-nota { display: flex; align-items: center; gap: 8px; margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(128, 128, 128, 0.2); }
.ce-resp-nota-et { font-size: 0.75rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.7; }

.ce-vacio { text-align: center; }
.ce-vacio >>> .vx-card__body { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 40px 16px; }
.ce-vacio-titulo { margin: 0; font-size: 1rem; font-weight: 600; }
.ce-vacio-texto { margin: 0; max-width: 420px; font-size: 0.875rem; opacity: 0.75; }
@media (max-width: 520px) { .ce-resp-fecha { margin-left: 0; width: 100%; } }
</style>
