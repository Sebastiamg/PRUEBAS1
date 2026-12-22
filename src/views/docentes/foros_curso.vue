<template>
<div class="fc">
    <!-- Confirmación: eliminar foro -->
    <vs-prompt @cancel="activePromptEliminar=false;" @accept="eliminarForo()" title="Confirmar" acceptText="Aceptar" cancelText="Cancelar" @close="activePromptEliminar=false;" :active.sync="activePromptEliminar" color="danger">
        <div class="con-example-prompt">
            ¿Está seguro de eliminar este foro?
        </div>
    </vs-prompt>

    <!-- Crear / editar foro -->
    <div v-if="popupActive" class="fc-modal-fondo" @mousedown.self="cerrarModal">
        <div class="fc-modal" role="dialog" aria-modal="true" aria-labelledby="fc-modal-titulo">
            <div class="fc-modal-cab">
                <h3 id="fc-modal-titulo" class="fc-modal-titulo">{{ agregarActivo ? 'Crear foro' : 'Editar foro' }}</h3>
                <button type="button" class="fc-modal-x" aria-label="Cerrar" @click="cerrarModal"><feather-icon icon="XIcon" svgClasses="w-5 h-5" /></button>
            </div>
            <form class="fc-modal-cuerpo" novalidate @submit.prevent="intentarGuardar">
                <div v-if="errorTema" class="fc-modal-error" role="alert">Ingrese el nombre o titulo del foro.</div>
                <div class="fc-campo">
                    <label class="fc-label" for="fc-tema">Titulo del foro</label>
                    <input id="fc-tema" v-model="tema" class="fc-input" :class="{ 'fc-input-error': errorTema }" type="text" placeholder="Nombre o titulo del foro" autocomplete="off" @input="errorTema = false">
                </div>
                <div class="fc-fila2">
                    <div class="fc-campo">
                        <label class="fc-label">Fecha de inicio</label>
                        <flat-pickr class="fc-input" :config="configdateTimePicker" v-model="fecha_inicio" />
                    </div>
                    <div class="fc-campo">
                        <label class="fc-label">Fecha de final</label>
                        <flat-pickr class="fc-input" :config="configdateTimePicker" v-model="fecha_final" />
                    </div>
                </div>
                <div class="fc-fila2">
                    <div class="fc-opcion">
                        <div class="fc-opcion-texto">
                            <span class="fc-opcion-titulo">Estado</span>
                            <span class="fc-opcion-sub">{{ esSi(estado) ? 'Activo' : 'Inactivo' }}</span>
                        </div>
                        <button type="button" class="fc-switch" :class="{ 'fc-switch-on': esSi(estado) }" role="switch" :aria-checked="esSi(estado) ? 'true' : 'false'" aria-label="Estado del foro" @click="estado = !esSi(estado)"><span class="fc-switch-bola"></span></button>
                    </div>
                    <div class="fc-opcion">
                        <div class="fc-opcion-texto">
                            <span class="fc-opcion-titulo">Todos pueden ver los comentarios</span>
                            <span class="fc-opcion-sub">{{ esSi(ver_comentarios) ? 'Habilitado' : 'Deshabilitado' }}</span>
                        </div>
                        <button type="button" class="fc-switch" :class="{ 'fc-switch-on': esSi(ver_comentarios) }" role="switch" :aria-checked="esSi(ver_comentarios) ? 'true' : 'false'" aria-label="Todos pueden ver los comentarios" @click="ver_comentarios = !esSi(ver_comentarios)"><span class="fc-switch-bola"></span></button>
                    </div>
                </div>
                <div class="fc-campo">
                    <label class="fc-label">Agregue contenido a su foro</label>
                    <quill-editor class="fc-editor" v-model="descripcion"></quill-editor>
                </div>
                <div class="fc-modal-acciones">
                    <button type="button" class="fc-btn-sec" @click="cerrarModal">Cancelar</button>
                    <button type="submit" class="fc-btn-pri">Guardar</button>
                </div>
            </form>
        </div>
    </div>

    <EncabezadoCurso titulo="Foros" :subtitulo="nombre_curso" icono="MessageSquareIcon" color="violeta" regresarA="/docente/desglose_curso">
        <button v-if="grupo_usuario != 10" type="button" class="fc-btn-pri fc-btn-crear" @click="id_foro_selec=''; popupActive=true; agregarActivo=true;">
            <feather-icon icon="PlusIcon" svgClasses="w-4 h-4" /> Crear foro
        </button>
    </EncabezadoCurso>

    <!-- LISTADO FOROS POR CURSO -->
    <section class="fc-panel">
        <div class="fc-barra">
            <h2 class="fc-barra-titulo">Foros <span class="fc-cuenta">{{ foros.length }}</span></h2>
            <div class="fc-buscar">
                <feather-icon icon="SearchIcon" svgClasses="w-4 h-4" class="fc-buscar-icono" />
                <input v-model="busqueda" type="search" class="fc-buscar-input" placeholder="Buscar foro…" aria-label="Buscar foro">
            </div>
        </div>

        <ul v-if="forosPagina.length" class="fc-lista">
            <li v-for="tr in forosPagina" :key="tr.id_foro" class="fc-fila">
                <span class="fc-fila-icono"><feather-icon icon="MessageSquareIcon" svgClasses="w-5 h-5" /></span>
                <span class="fc-fila-texto">
                    <span class="fc-fila-titulo">{{ tr.tema }}</span>
                    <span class="fc-fila-sub">Fecha final: {{ tr.fecha_final | fecha }}</span>
                </span>
                <span v-if="tr.estado==1" class="fc-estado fc-estado-ok">Publicado</span>
                <span v-else class="fc-estado fc-estado-no">Inactivo</span>
                <span class="fc-acciones">
                    <button type="button" class="fc-btn fc-btn-pri" title="Ver foro" @click="irForo(tr.id_foro)">
                        <feather-icon icon="EyeIcon" svgClasses="w-4 h-4" /> Ver
                    </button>
                    <button type="button" class="fc-btn fc-btn-icono" title="Editar foro" aria-label="Editar foro" @click="agregarActivo=false; id_foro_selec=tr.id_foro; editarFormulario(tr); popupEditEval=true;">
                        <feather-icon icon="EditIcon" svgClasses="w-4 h-4" />
                    </button>
                    <button type="button" class="fc-btn fc-btn-icono fc-btn-peligro" title="Eliminar foro" aria-label="Eliminar foro" @click="openConfirmEliminar(tr);">
                        <feather-icon icon="TrashIcon" svgClasses="w-4 h-4" />
                    </button>
                </span>
            </li>
        </ul>
        <div v-else-if="cargado" class="fc-vacio">{{ busqueda ? 'Ningún foro coincide con la búsqueda.' : 'Aún no hay foros en este curso.' }}</div>

        <div v-if="totalPaginas > 1" class="fc-paginas">
            <button type="button" class="fc-btn" :disabled="pagina <= 1" @click="pagina--">Anterior</button>
            <span class="fc-paginas-txt">Página {{ pagina }} de {{ totalPaginas }}</span>
            <button type="button" class="fc-btn" :disabled="pagina >= totalPaginas" @click="pagina++">Siguiente</button>
        </div>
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
    methods: {
        // 1, '1' o true = activado (el servidor devuelve 1/0)
        esSi(v) {
            return v == true
        },
        intentarGuardar() {
            if (!String(this.tema).trim()) {
                this.errorTema = true
                this.$vs.notify({
                    text: 'Ingrese el nombre o titulo del foro.',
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
            this.vaciar()
            this.errorTema = false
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
                    text: 'Ingrese el nombre o titulo del foro.',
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
/* Botones */
.fc-btn { display: inline-flex; flex-shrink: 0; align-items: center; justify-content: center; gap: 6px; padding: 6px 12px; font-family: inherit; font-size: 0.8rem; font-weight: 500; color: #334155; background: #fff; border: 1px solid #cbd5e1; border-radius: 8px; cursor: pointer; transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease; }
.fc-btn:hover:not(:disabled) { background: #f8fafc; }
.fc-btn:disabled { opacity: 0.5; cursor: default; }
.fc-btn-icono { width: 32px; padding: 6px 0; color: #64748b; }
.fc-btn-icono:hover:not(:disabled) { color: #0369a1; border-color: #7dd3fc; background: #f0f9ff; }
.fc-btn-peligro:hover:not(:disabled) { color: #dc2626; border-color: #fca5a5; background: #fef2f2; }
.fc-btn-pri, .fc-btn.fc-btn-pri { color: #fff; background: #0284c7; border-color: #0284c7; }
.fc-btn-pri:hover:not(:disabled), .fc-btn.fc-btn-pri:hover:not(:disabled) { color: #fff; background: #0369a1; border-color: #0369a1; }
.fc-btn-crear { display: inline-flex; align-items: center; gap: 6px; padding: 9px 16px; font-family: inherit; font-size: 0.875rem; font-weight: 500; border: 1px solid #0284c7; border-radius: 10px; cursor: pointer; }

/* Panel de la lista */
.fc-panel { padding: 16px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.fc-barra { display: flex; flex-direction: column; gap: 10px; margin-bottom: 14px; }
.fc-barra-titulo { display: flex; align-items: center; gap: 8px; margin: 0; font-size: 1rem; font-weight: 600; color: #0f172a; }
.fc-cuenta { padding: 1px 8px; font-size: 0.72rem; font-weight: 600; color: #64748b; background: #f1f5f9; border-radius: 999px; }
.fc-buscar { position: relative; }
.fc-buscar-icono { position: absolute !important; top: 50%; left: 12px; color: #94a3b8; transform: translateY(-50%); pointer-events: none; }
.fc-buscar-input { width: 100%; height: 40px; padding: 0 12px 0 36px; font-family: inherit; font-size: 0.875rem; color: #0f172a; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; outline: none; transition: border-color 0.15s ease, box-shadow 0.15s ease; }
.fc-buscar-input:focus { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }

/* Filas */
.fc-lista { margin: 0; padding: 0; list-style: none; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; }
.fc-fila { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 12px; padding: 12px 14px; }
.fc-fila + .fc-fila { border-top: 1px solid #f1f5f9; }
.fc-fila:hover { background: #f8fafc; }
.fc-fila-icono { flex-shrink: 0; display: grid; place-items: center; width: 36px; height: 36px; color: #6d28d9; background: #f5f3ff; border-radius: 10px; }
.fc-fila-texto { flex: 1 1 180px; min-width: 0; }
.fc-fila-titulo { display: block; font-size: 0.875rem; font-weight: 500; color: #0f172a; overflow-wrap: anywhere; }
.fc-fila-sub { display: block; margin-top: 1px; font-size: 0.75rem; color: #64748b; }
.fc-estado { flex-shrink: 0; padding: 2px 10px; font-size: 0.72rem; font-weight: 600; border-radius: 999px; }
.fc-estado-ok { color: #047857; background: #ecfdf5; }
.fc-estado-no { color: #dc2626; background: #fef2f2; }
.fc-acciones { display: flex; flex-shrink: 0; gap: 6px; }
.fc-vacio { padding: 28px 16px; font-size: 0.875rem; color: #64748b; text-align: center; border: 1px dashed #cbd5e1; border-radius: 12px; }
.fc-paginas { display: flex; align-items: center; justify-content: center; gap: 12px; margin-top: 14px; }
.fc-paginas-txt { font-size: 0.8rem; color: #64748b; }

/* Modal */
.fc-modal-fondo { position: fixed; inset: 0; z-index: 60000; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(15, 23, 42, 0.5); }
.fc-modal { display: flex; flex-direction: column; width: 100%; max-width: 760px; max-height: calc(100vh - 32px); background: #fff; border-radius: 16px; box-shadow: 0 20px 50px rgba(15, 23, 42, 0.25); }
.fc-modal-cab { display: flex; flex-shrink: 0; align-items: center; justify-content: space-between; padding: 18px 24px 4px; }
.fc-modal-titulo { margin: 0; font-size: 1.15rem; font-weight: 600; color: #0f172a; }
.fc-modal-x { display: grid; place-items: center; width: 32px; height: 32px; color: #64748b; background: none; border: 0; border-radius: 8px; cursor: pointer; }
.fc-modal-x:hover { color: #0f172a; background: #f1f5f9; }
.fc-modal-cuerpo { display: flex; flex-direction: column; gap: 16px; padding: 12px 24px 24px; overflow-y: auto; }
.fc-modal-error { padding: 10px 12px; font-size: 0.85rem; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 10px; }
.fc-campo { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.fc-label { margin: 0; font-size: 0.8rem; font-weight: 600; color: #475569; }
.fc-input { width: 100%; height: 40px; padding: 9px 12px; font-family: inherit; font-size: 0.9rem; color: #0f172a; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; outline: none; transition: border-color 0.15s ease, box-shadow 0.15s ease; }
.fc-input::placeholder { color: #94a3b8; }
.fc-input:focus { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.fc-input-error { border-color: #ef4444; }
.fc-fila2 { display: grid; grid-template-columns: 1fr; gap: 16px; }
.fc-opcion { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; }
.fc-opcion-texto { min-width: 0; }
.fc-opcion-titulo { display: block; font-size: 0.8rem; font-weight: 600; color: #334155; }
.fc-opcion-sub { display: block; font-size: 0.75rem; color: #64748b; }
.fc-switch { position: relative; flex-shrink: 0; width: 42px; height: 24px; padding: 0; background: #cbd5e1; border: 0; border-radius: 999px; cursor: pointer; transition: background 0.15s ease; }
.fc-switch-on { background: #059669; }
.fc-switch-bola { position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; background: #fff; border-radius: 50%; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.3); transition: transform 0.15s ease; }
.fc-switch-on .fc-switch-bola { transform: translateX(18px); }
.fc-switch:focus-visible { outline: none; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.35); }
.fc-modal-acciones { display: flex; justify-content: flex-end; gap: 8px; padding-top: 4px; }
.fc-btn-sec, .fc-modal-acciones .fc-btn-pri { padding: 9px 16px; font-family: inherit; font-size: 0.875rem; font-weight: 500; border-radius: 10px; cursor: pointer; border: 1px solid transparent; }
.fc-btn-sec { color: #475569; background: #fff; border-color: #cbd5e1; }
.fc-btn-sec:hover { background: #f8fafc; }
.fc-modal-acciones .fc-btn-pri { color: #fff; background: #0284c7; }
.fc-modal-acciones .fc-btn-pri:hover { background: #0369a1; }

@media (min-width: 640px) {
    .fc-barra { flex-direction: row; align-items: center; justify-content: space-between; }
    .fc-buscar { width: 280px; }
    .fc-fila2 { grid-template-columns: 1fr 1fr; }
}
/* ==== modo oscuro (generado) ==== */
body.theme-dark .fc-btn { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .fc-btn:hover:not(:disabled) { background: #1b2252; }
body.theme-dark .fc-btn-icono { color: #c2c6dc; }
body.theme-dark .fc-btn-icono:hover:not(:disabled) { color: hsl(201,75%,74%); border-color: hsla(199,70%,60%,.45); background: hsla(204,100%,60%,.16); }
body.theme-dark .fc-btn-peligro:hover:not(:disabled) { color: hsl(0,75%,74%); border-color: hsla(0,70%,60%,.45); background: hsla(0,86%,60%,.16); }
body.theme-dark .fc-panel { background: #171e49; border: 1px solid #414561; }
body.theme-dark .fc-barra-titulo { color: #ebeefd; }
body.theme-dark .fc-cuenta { color: #c2c6dc; background: #222a5c; }
body.theme-dark .fc-buscar-icono { color: #9aa3c7; }
body.theme-dark .fc-buscar-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .fc-lista { border: 1px solid #414561; }
body.theme-dark .fc-fila + .fc-fila { border-top: 1px solid #414561; }
body.theme-dark .fc-fila:hover { background: #1b2252; }
body.theme-dark .fc-fila-icono { color: hsl(263,75%,74%); background: hsla(250,100%,60%,.16); }
body.theme-dark .fc-fila-titulo { color: #ebeefd; }
body.theme-dark .fc-fila-sub { color: #c2c6dc; }
body.theme-dark .fc-estado-ok { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); }
body.theme-dark .fc-estado-no { color: hsl(0,75%,74%); background: hsla(0,86%,60%,.16); }
body.theme-dark .fc-vacio { color: #c2c6dc; border: 1px dashed #414561; }
body.theme-dark .fc-paginas-txt { color: #c2c6dc; }
body.theme-dark .fc-modal { background: #171e49; }
body.theme-dark .fc-modal-titulo { color: #ebeefd; }
body.theme-dark .fc-modal-x { color: #c2c6dc; }
body.theme-dark .fc-modal-x:hover { color: #ebeefd; background: #222a5c; }
body.theme-dark .fc-modal-error { color: hsl(0,75%,74%); background: hsla(0,86%,60%,.16); border: 1px solid hsla(0,70%,60%,.45); }
body.theme-dark .fc-label { color: #c2c6dc; }
body.theme-dark .fc-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .fc-input::placeholder { color: #9aa3c7; }
body.theme-dark .fc-opcion { background: #1b2252; border: 1px solid #414561; }
body.theme-dark .fc-opcion-titulo { color: #ebeefd; }
body.theme-dark .fc-opcion-sub { color: #c2c6dc; }
body.theme-dark .fc-switch-bola { background: #171e49; }
body.theme-dark .fc-btn-sec { color: #c2c6dc; background: #171e49; border-color: #414561; }
body.theme-dark .fc-btn-sec:hover { background: #1b2252; }
/* ==== fin modo oscuro ==== */
</style>

<style>
/* Editor y calendario dentro del modal de foros */
.fc .fc-editor .ql-container { height: 220px; border-bottom-left-radius: 10px; border-bottom-right-radius: 10px; font-size: 0.9rem; }
.fc .fc-editor .ql-toolbar { border-top-left-radius: 10px; border-top-right-radius: 10px; }
.fc .fc-editor .ql-toolbar.ql-snow, .fc .fc-editor .ql-container.ql-snow { border-color: #cbd5e1; }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .fc .fc-editor .ql-toolbar.ql-snow,
body.theme-dark .fc .fc-editor .ql-container.ql-snow { border-color: #414561; }
/* ==== fin modo oscuro ==== */
</style>
