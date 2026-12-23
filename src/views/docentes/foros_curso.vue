<template>
<div class="fc">
    <!-- Confirmación: eliminar foro -->
    <vs-prompt @cancel="activePromptEliminar=false;" @accept="eliminarForo()" title="Confirmar" acceptText="Aceptar" cancelText="Cancelar" @close="activePromptEliminar=false;" :active.sync="activePromptEliminar" color="danger">
        <div class="con-example-prompt">
            ¿Seguro que quieres eliminar este foro?
        </div>
    </vs-prompt>

    <!-- Crear / editar foro -->
    <vs-popup class="fc-popup" :title="agregarActivo ? 'Crear foro' : 'Editar foro'" :active.sync="popupActive">
        <form v-if="popupActive" class="fc-form" novalidate @submit.prevent="intentarGuardar">
            <vs-alert v-if="errorTema" active="true" color="danger" icon-pack="feather" icon="icon-alert-circle">Ingrese el nombre o título del foro.</vs-alert>
            <vs-input v-model="tema" class="w-full" label="Título del foro" placeholder="Nombre o título del foro" autocomplete="off" :danger="errorTema" @input="errorTema = false" />
            <div class="fc-fila2">
                <div>
                    <label class="fc-label">Fecha de inicio</label>
                    <flat-pickr class="w-full" :config="configdateTimePicker" v-model="fecha_inicio" />
                </div>
                <div>
                    <label class="fc-label">Fecha de final</label>
                    <flat-pickr class="w-full" :config="configdateTimePicker" v-model="fecha_final" />
                </div>
            </div>
            <div class="fc-fila2">
                <div class="fc-opcion">
                    <vs-switch :value="esSi(estado)" aria-label="Estado del foro" @input="estado = $event" />
                    <span>Estado: <b>{{ esSi(estado) ? 'Activo' : 'Inactivo' }}</b></span>
                </div>
                <div class="fc-opcion">
                    <vs-switch :value="esSi(ver_comentarios)" aria-label="Todos pueden ver los comentarios" @input="ver_comentarios = $event" />
                    <span>Todos pueden ver los comentarios: <b>{{ esSi(ver_comentarios) ? 'Habilitado' : 'Deshabilitado' }}</b></span>
                </div>
            </div>
            <div>
                <label class="fc-label">Agregue contenido a su foro</label>
                <quill-editor class="fc-editor" v-model="descripcion" :options="{ placeholder: 'Escribe aquí el contenido del foro…' }"></quill-editor>
            </div>
            <div class="fc-acciones-form">
                <vs-button color="primary" type="border" @click="cerrarModal">Cancelar</vs-button>
                <vs-button color="primary" button="submit" icon-pack="feather" icon="icon-check">Guardar</vs-button>
            </div>
        </form>
    </vs-popup>

    <EncabezadoCurso titulo="Foros" :subtitulo="nombre_curso" icono="MessageSquareIcon" color="violeta" regresarA="/docente/desglose_curso">
        <vs-button v-if="grupo_usuario != 10" color="primary" icon-pack="feather" icon="icon-plus" @click="id_foro_selec=''; popupActive=true; agregarActivo=true;">Crear foro</vs-button>
    </EncabezadoCurso>

    <!-- LISTADO FOROS POR CURSO -->
    <vx-card class="fc-panel">
        <div class="fc-barra">
            <h2 class="fc-barra-titulo">Foros <vs-chip color="primary" transparent>{{ foros.length }}</vs-chip></h2>
            <vs-input v-model="busqueda" class="fc-buscar" icon-pack="feather" icon="icon-search" placeholder="Buscar foro…" aria-label="Buscar foro" />
        </div>

        <ul v-if="forosPagina.length" class="fc-lista">
            <li v-for="tr in forosPagina" :key="tr.id_foro">
                <vx-card class="fc-fila">
                    <feather-icon icon="MessageSquareIcon" svgClasses="w-5 h-5" class="fc-fila-icono p-3 inline-flex rounded-full text-primary" :style="{ background: 'rgba(var(--vs-primary),.15)' }" />
                    <div class="fc-fila-texto">
                        <span class="fc-fila-titulo">{{ tr.tema }}</span>
                        <span class="fc-fila-sub">Fecha final: {{ tr.fecha_final | fecha }}</span>
                    </div>
                    <vs-chip v-if="tr.estado==1" color="success" transparent>Publicado</vs-chip>
                    <vs-chip v-else color="danger" transparent>Inactivo</vs-chip>
                    <div class="fc-acciones">
                        <vs-button color="primary" icon-pack="feather" icon="icon-eye" title="Ver foro" @click="irForo(tr.id_foro)">Ver</vs-button>
                        <vs-button color="primary" type="border" icon-pack="feather" icon="icon-edit" title="Editar foro" aria-label="Editar foro" @click="agregarActivo=false; id_foro_selec=tr.id_foro; editarFormulario(tr); popupEditEval=true;" />
                        <vs-button color="danger" type="border" icon-pack="feather" icon="icon-trash" title="Eliminar foro" aria-label="Eliminar foro" @click="openConfirmEliminar(tr);" />
                    </div>
                </vx-card>
            </li>
        </ul>
        <vx-card v-else-if="cargado" class="fc-vacio">{{ busqueda ? 'Ningún foro coincide con la búsqueda.' : 'Aún no hay foros en este curso.' }}</vx-card>

        <vs-pagination v-if="totalPaginas > 1" class="mt-4" :total="totalPaginas" v-model="pagina" />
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
                dateFormat: 'Y-m-d H:i:s'
            },
            foros: [],
            agregarActivo: false,
            activePromptEliminar: false,
            id_foro_selec: '',
            nombre_curso: '',
            tema: '',
            conteo: [],
            ver_comentarios: false, //eldocente puede permitir a los estudiantes, ver las respuestas de sus compañeros
            grupo_usuario: '',
            busqueda: '',
            pagina: 1,
            porPagina: 25,
            errorTema: false,
            cargado: false,
        };
    },
    computed: {
        forosFiltrados() {
            const q = this.busqueda.trim().toLowerCase()
            if (!q) return this.foros
            return this.foros.filter(f => String(f.tema || '').toLowerCase().includes(q))
        },
        totalPaginas() {
            return Math.max(1, Math.ceil(this.forosFiltrados.length / this.porPagina))
        },
        forosPagina() {
            const desde = (this.pagina - 1) * this.porPagina
            return this.forosFiltrados.slice(desde, desde + this.porPagina)
        },
    },
    watch: {
        busqueda() { this.pagina = 1 },
        // al cerrar la ventana (botón, X o tras guardar) se limpia el formulario
        popupActive(v) { if (!v) { this.vaciar(); this.errorTema = false } },
        totalPaginas(n) { if (this.pagina > n) this.pagina = n },
    },
    created() {
        this.usuario = JSON.parse(localStorage.getItem("usuario"))
        this.nombre_curso = localStorage.nombre_curso
    },
    mounted() {
        this.usuario = JSON.parse(localStorage.getItem("usuario"))
        this.grupo_usuario = this.usuario.id_group;
        this.getForos();
        this.vaciar();
    },
    // vs-popup se mueve a <body>: al salir de la pantalla se quita para que no quede abierto sobre la siguiente
    beforeDestroy() {
        const quitar = (v) => v.$children.forEach(c => { if (c.$options.name === 'VsPopup' && c.$el && c.$el.parentNode) c.$el.parentNode.removeChild(c.$el); else quitar(c) })
        quitar(this)
    },
    methods: {
        // 1, '1' o true = activado (el servidor devuelve 1/0)
        esSi(v) {
            return v == true
        },
        intentarGuardar() {
            if (!String(this.tema).trim()) {
                this.errorTema = true
                this.$vs.notify({
                    text: 'Ingrese el nombre o título del foro.',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return
            }
            this.errorTema = false
            this.guardar()
        },
        cerrarModal() {
            this.popupActive = false
        },
        showCurrentRating: function (rating) {
            this.currentRating = (rating === 0) ? this.currentSelectedRating : "Click to select " + rating + " stars"
        },
        setCurrentSelectedRating: function (rating) {
            this.currentSelectedRating = "You have Selected: " + rating + " stars";
        },
        getDate(date) {
            var d = new Date(date);
            var datestring = d.getDate() + "-" + (d.getMonth() + 1) + "-" + d.getFullYear() + " " +
                d.getHours() + ":" + d.getMinutes();
            return datestring;
        },
        getForos() {
            let me = this;
            this.$http.get(this.$server_url + 'foros_curso/'+localStorage.codigo)
                .then(function (response) {
                    me.foros = response.data;
                    me.cargado = true;
                    me.vaciar();
                })
                .catch(function (error) { me.cargado = true; });
        },
        contarRespuestas(item) {
            let me = this;
            axios.get("https://foro.prolipadigital.com.ec/respuestas?idforo=" + id)
                .then(function (response) {
                    me.conteo = response.data;
                    console.log(me.conteo)
                })
                .catch(function (error) {});
        },
        guardar() {
            let me = this;
            if (me.tema == "") {
                me.$vs.notify({
                    text: 'Ingrese el nombre o título del foro.',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return
            }
            let estado = me.estado == true ? 1 : 0
            let ver_comentarios = me.ver_comentarios == true ? 1 : 0
            let formData = new FormData();
            formData.append('id_foro', me.id_foro_selec);
            formData.append('tema', me.tema);
            formData.append('descripcion', me.descripcion);
            formData.append('fecha_inicio', me.fecha_inicio);
            formData.append('fecha_final', me.fecha_final);
            formData.append('codigo_curso', localStorage.codigo);
            formData.append('id_usuario', me.usuario.idusuario);
            formData.append('estado', estado);
            formData.append('ver_comentarios', ver_comentarios);

            this.$http.post(this.$server_url+'foros', formData)
            .then(function (response) {
                me.foro = {};
                me.getForos();
                me.$vs.notify({ text: 'Foro creado correctamente.', color: 'success', iconPack: 'feather', icon: 'icon-check' })
                me.popupActive = false;
            })
            .catch(function (error) {});
        },
        editarFormulario(foro) {
            let me = this;
            if (me.grupo_usuario == 10) {
                me.$vs.notify({
                    text: 'Este contenido pertenece a otro docente',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-check'
                })
                return;
            }
            me.popupActive = true;
            me.foro = foro;
            me.descripcion = foro.descripcion
            me.fecha_inicio = foro.fecha_inicio
            me.fecha_final = foro.fecha_final
            me.estado = foro.estado
            me.tema = foro.tema
            me.ver_comentarios = foro.ver_comentarios
        },

        openConfirmEliminar(item) {
            let me = this;
            if (me.grupo_usuario == 10) {
                me.$vs.notify({
                    text: 'Este contenido pertenece a otro docente',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-check'
                })
                return;
            }
            me.id_foro_selec = item.id_foro
            me.activePromptEliminar = true;
        },
        eliminarForo() {
            let me = this;
            this.$http.get(this.$server_url+'eliminar_foro/'+me.id_foro_selec)
                .then(res => {
                    me.getForos()
                })
                .catch(function (error) {
                    me.$vs.notify({
                        text: 'No se puede eliminar este foro',
                        color: 'danger',
                        iconPack: 'feather',
                        icon: 'icon-check'
                    })
                })
        },
        vaciar() {
            let me = this;
            me.tema = '';
            me.fecha_inicio = '';
            me.fecha_final = '';
            me.estado = true;
            me.ver_comentarios = false;
            me.descripcion = '';
        },
        irForo(id_foro) {
            let me = this
            localStorage.idForo = id_foro
            if (me.grupo_usuario == 10) {
                me.$router.push('/director/institucion/docentes/contenidos/libro/curso/foro/respuestas')
            } else {
                me.$router.push('/docente/respuestas_foro')
            }
        }
    },
};
</script>

<style scoped>
/* Solo acomodo (flex/grid/espaciado); el aspecto lo ponen los componentes Vuexy */
.fc-panel { margin-top: 16px; }
.fc-barra { display: flex; flex-direction: column; gap: 10px; margin-bottom: 14px; }
.fc-barra-titulo { display: flex; align-items: center; gap: 8px; margin: 0; font-size: 1rem; font-weight: 600; }
.fc-buscar { width: 100%; }
.fc-lista { display: flex; flex-direction: column; gap: 10px; margin: 0; padding: 0; list-style: none; }
.fc-fila { margin: 0; }
.fc-fila >>> .vx-card__body { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 12px; padding: 12px 14px; }
.fc-fila-icono { flex-shrink: 0; }
.fc-fila-texto { flex: 1 1 180px; min-width: 0; }
.fc-fila-titulo { display: block; font-size: 0.9rem; font-weight: 500; overflow-wrap: anywhere; }
.fc-fila-sub { display: block; margin-top: 1px; font-size: 0.75rem; opacity: 0.7; }
.fc-acciones { display: flex; flex-shrink: 0; gap: 6px; }
.fc-vacio { text-align: center; font-size: 0.875rem; opacity: 0.8; }

/* Ventana de crear / editar */
.fc-popup >>> .vs-popup { width: 760px; max-width: calc(100vw - 16px); }
.fc-form { display: flex; flex-direction: column; gap: 16px; }
.fc-label { display: block; margin-bottom: 6px; font-size: 0.8rem; font-weight: 600; }
.fc-fila2 { display: grid; grid-template-columns: 1fr; gap: 16px; }
.fc-opcion { display: flex; align-items: center; gap: 12px; font-size: 0.85rem; }
.fc-acciones-form { display: flex; justify-content: flex-end; gap: 8px; }

@media (min-width: 640px) {
    .fc-barra { flex-direction: row; align-items: center; justify-content: space-between; }
    .fc-buscar { width: 280px; }
    .fc-fila2 { grid-template-columns: 1fr 1fr; }
}
</style>

<style>
/* Editor dentro de la ventana de foros (el popup vive en <body>) */
.fc-popup .fc-editor .ql-container { height: 220px; font-size: 0.9rem; }
</style>
