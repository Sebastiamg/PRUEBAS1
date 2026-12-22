<template>
<div :class="['nt', { 'nt-modal': enModal }]">
    <button v-if="!enModal" type="button" class="nt-volver" @click="regresar">
        <feather-icon icon="ArrowLeftIcon" svgClasses="w-4 h-4" /> Listado de tareas
    </button>
    <vs-popup title="Confirmar" :active.sync="popupActiveConfirm">
        <div align="center">
            <div v-if="estudiantesSelect===null || estudiantesSelect==='' || estudiantesSelect.length == 0">
                La tarea será agregada para todo el curso.<br>
            </div>
            <div v-else>
                La Tarea será agregada únicamente para los estudiantes seleccionados.<br>
            </div>
            <vs-button class="mt-5" color="warning" @click="popupActiveConfirm=false; enviar()" type="filled">Aceptar</vs-button>
        </div>
    </vs-popup>

    <div class="nt-tarjeta">
        <h2 v-if="!enModal" class="nt-titulo">Nueva tarea</h2>

        <div class="nt-campo">
            <span class="nt-etiqueta">Archivo de la tarea</span>
            <div class="nt-segmento" role="group" aria-label="Origen del archivo">
                <button type="button" class="nt-seg" :class="{ 'nt-seg-activo': opcion == '0' }" @click="opcion = '0'; getArchivos()">Mis Archivos</button>
                <button v-if="tipo_asignatura == 'prolipa' " type="button" class="nt-seg" :class="{ 'nt-seg-activo': opcion == '1' }" @click="opcion = '1'; getteletareas()">Teletareas</button>
            </div>
            <v-select :options="listaTareas" :reduce="listaTareas => listaTareas.idcontenido" label="nombre" v-model="idcontenido" placeholder="Selecciona un archivo"></v-select>
        </div>

        <div class="nt-grid">
            <div class="nt-campo">
                <span class="nt-etiqueta">Fecha de inicio *</span>
                <flat-pickr class="nt-input" :config="configdateTimePicker" v-model="fecha_inicio" />
            </div>
            <div class="nt-campo">
                <span class="nt-etiqueta">Fecha de entrega *</span>
                <flat-pickr class="nt-input" :config="configdateTimePicker" v-model="fecha_final" />
            </div>
        </div>

        <div class="nt-campo">
            <span class="nt-etiqueta">Descripción *</span>
            <textarea class="nt-input" v-model="descripcion" rows="6"></textarea>
        </div>

        <div class="nt-campo">
            <span class="nt-etiqueta">Estudiante</span>
            <v-select multiple :closeOnSelect="false" :options="listaEstudiantes" :reduce="listaEstudiantes => listaEstudiantes.idusuario" label="nombre_completo" v-model="estudiantesSelect" placeholder="Todo el curso"></v-select>
            <span class="nt-ayuda">Si desea agregar la tarea para <b>todo</b> el curso, deje este campo <b>vacío</b>.</span>
        </div>

        <div class="nt-pie">
            <button type="button" class="nt-btn nt-btn-sec" @click="regresar">Cancelar</button>
            <button type="button" class="nt-btn nt-btn-pri" @click="enviar()">
                <feather-icon icon="SaveIcon" svgClasses="w-4 h-4" /> Guardar
            </button>
        </div>
    </div>
</div>
</template>

<script>
import Vue from 'vue'
import axios from 'axios'
import vSelect from 'vue-select'
import 'vue-select/dist/vue-select.css';
import Datepicker from 'vuejs-datepicker';
import flatPickr from 'vue-flatpickr-component';
import 'flatpickr/dist/flatpickr.css';
import historicomix from '../../../mixins/historicomix';
Vue.use(axios)
// En ventana avisa si se guardó (true/false); en pantalla completa mantiene el aviso de siempre
function enModalOr(vm, guardado) {
    return vm.enModal ? guardado : { plista: true, pnuevo: false, peditar: false }
}
export default {
    mixins: [historicomix],
    props: { enModal: { type: Boolean, default: false } },
    components: {
        'v-select': vSelect,
        flatPickr
    },
    data() {
        return {
            datei: null,
            datef: null,
            activePrompt: false,
            activePrompt2: false,
            tmpListaTareas: [],
            listaTareas: [],
            usuario: [],
            datetime: null,
            configdateTimePicker: {
                enableTime: true,
                dateFormat: 'Y-m-d H:i:ss'
            },
            idcontenido: '',
            fecha_inicio: '',
            fecha_final: '',
            descripcion: '',
            opcion: 0,
            idTareaEditar: '',
            editarActivo: 0,
            listaEstudiantes: [],
            estudiantesSelect: [],
            popupActiveConfirm: false,
            tipo_asignatura: '',
            id_asignatura: 0,
        }
    },
    created() {
        this.usuario = JSON.parse(localStorage.getItem('usuario'));

        if (localStorage.idtarea != '' || localStorage.idtarea != null) {
            this.cargarFormulario();
        } else {
            this.editarActivo = 0;
            this.fecha_inicio = '';
            this.fecha_final = '';
            this.descripcion = '';
            this.idTareaEditar = '';
            localStorage.idtarea = '';
        }
        //console.log('localStorage.idcurso: ' + localStorage.idcurso);
    },
    computed: {

    },
    mounted() {
        this.tipo_asignatura = localStorage.getItem('tipo_asignatura');
        this.id_asignatura = localStorage.getItem('idasignatura');
        this.getArchivos();
        this.getEstudiantes();
    },
    methods: {
        regresar() {
            this.$emit('estado', enModalOr(this, false));
        },
        async getteletareas() {
            let me = this;
            me.$vs.loading()
            me.listaTareas = []
            me.idcontenido = ''
            // var url = this.$server_url+"getContenidoTodo?idusuario=" + me.usuario.idusuario;
            var url = this.$server_url+"teletarea_asignatura/" + me.id_asignatura;
            this.$http.get(url).then(function (response) {
                    // console.log(response.data);
                    me.listaTareas = response.data;
                    // for (let index = 0; index < me.tmpListaTareas.length; index++) {
                    //     if (me.tmpListaTareas[index].idasignatura === parseInt(me.id_asignatura)) {
                    //         me.listaTareas.push(me.tmpListaTareas[index])
                    //     }
                    // }
                    console.log(me.listaTareas)
                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    console.log(error);
                    me.$vs.loading.close()
                });
        },
        async getArchivos() {
            let me = this;
            me.$vs.loading()
            me.listaTareas = []
            me.idcontenido = ''
            var url = this.$server_url+"getContenido?idcurso=" + localStorage.idcurso + "&idasignatura=";
            this.$http.get(url).then(function (response) {
                    var respuesta = response.data;
                    me.listaTareas = response.data;
                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    me.$vs.loading.close()
                });
        },
        enviar() {
            let idestudiantes = [];
            for (var i = 0; i < this.estudiantesSelect.length; i++) {
                idestudiantes.push(this.estudiantesSelect[i]);
            }

            let me = this
            let formData = new FormData();
            formData.append('idestudiantes', idestudiantes);
            formData.append('finicial', me.fecha_inicio);
            formData.append('ffinal', me.fecha_final);
            formData.append('descripcion', me.descripcion);
            formData.append('idcontenido', me.idcontenido);
            formData.append('idcurso', localStorage.idcurso);
            this.$http.post(this.$server_url+"guardarTarea", formData)
                .then(function (response) {
                    me.f_saveHistorico('Crear Tarea')
                    me.$emit('estado', enModalOr(me, true));
                })
                .catch(function (error) {
                    //alert('error');
                })
        },
        f_saveHistorico(accion){
          let me = this;
          // save historico
          let h_idinstitucion     = me.usuario.institucion_idInstitucion;
          let h_idusuario         = me.usuario.idusuario;
          let h_idgrupo           = me.usuario.id_group;
          let h_idasignatura      = localStorage.idasignatura
          let h_nombreasignatura  = localStorage.nombreasignatura
          let h_recursotipo       = 11; //11 = tarea
          let h_id_curso          = localStorage.idcurso
          let datoHistorico = {
            recurso_accion:accion,
            recurso_detalle: me.descripcion,
            referencia_id: 0,
            tabla_referencia: "tarea",
            curso:localStorage.codigo
          }
          me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico,h_id_curso)
        },
        cargarFormulario() {
            if (localStorage.idtarea != '') {
                this.editarActivo = 1;
                this.fecha_inicio = localStorage.fecha_inicio;
                this.fecha_final = localStorage.fecha_final;
                this.descripcion = localStorage.descripcion;
                this.idTareaEditar = localStorage.idtarea;
            }
        },
        editarTarea() {
            let me = this
            let formData = new FormData();
            formData.append('finicial', me.fecha_inicio);
            formData.append('ffinal', me.fecha_final);
            formData.append('descripcion', me.descripcion);
            formData.append('idcontenido', me.idcontenido);
            formData.append('idtarea', localStorage.idtarea);
            formData.append('idcurso', localStorage.idcurso);
            this.$http.post(this.$server_url+"guardarTarea", formData)
                .then(function (response) {
                    if (response.data === 1) {
                        //alert(response.data);
                        me.fecha_inicio = '';
                        me.fecha_final = '';
                        me.descripcion = '';
                        me.idTareaEditar = '';
                        localStorage.idtarea = '';
                        me.editarActivo = 0;
                        me.idTareaEditar = '';
                        me.$vs.notify({
                            // title: 'Éxito',
                            text: 'Tarea modificada exitosamente',
                            color: 'success'
                        })
                        me.$router.go(-1);
                    } else {
                        //alert('error if: '+response.data);
                    }
                })
                .catch(function (error) {
                    //alert('error catch: ' + error);
                })
        },
        getEstudiantes() {
            //console.log(localStorage.codigo);
            let me = this;
            var url = this.$server_url+"getEstudiantes?codigo=" + localStorage.codigo;
            this.$http.get(url).then(function (response) {
                    me.listaEstudiantes = response.data;
                })
                .catch(function (error) {
                    console.log(error);
                });
        },

    },
}
</script>

<style>
/* Elementos internos de vue-select y flatpickr dentro del formulario */
.nt .vs__dropdown-toggle { min-height: 40px; padding: 0 4px 2px; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; }
.nt .vs--open .vs__dropdown-toggle { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.nt .vs__selected { margin-top: 5px; color: #0f172a; font-size: 0.875rem; }
.nt .vs__search, .nt .vs__search:focus { margin-top: 4px; font-size: 0.875rem; }
.nt .vs__dropdown-menu { border-radius: 10px; border-color: #e2e8f0; box-shadow: 0 10px 30px rgba(15, 23, 42, 0.12); }
.nt .vs__dropdown-option--highlight { background: #0284c7; }
.nt .vs--multiple .vs__selected { padding: 1px 8px; background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 999px; color: #0369a1; }
.nt .vs--multiple .vs__deselect { fill: #0369a1; }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .nt .vs__dropdown-toggle { background: #171e49; border: 1px solid #414561; }
body.theme-dark .nt .vs__selected { color: #ebeefd; }
body.theme-dark .nt .vs__dropdown-menu { border-color: #414561; }
body.theme-dark .nt .vs--multiple .vs__selected { background: hsla(204,100%,60%,.16); border: 1px solid hsla(201,70%,60%,.45); color: hsl(201,75%,74%); }
/* ==== fin modo oscuro ==== */
</style>

<style scoped>
button, select, input, textarea { font-family: inherit; }
.nt-volver { display: inline-flex; align-items: center; gap: 6px; margin-bottom: 14px; padding: 7px 14px 7px 10px; font-size: 0.875rem; font-weight: 500; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 999px; cursor: pointer; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06); transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease; }
.nt-volver:hover { color: #0369a1; background: #f0f9ff; border-color: #bae6fd; }
.nt-modal textarea.nt-input { min-height: 96px; }
.nt-modal .nt-pie { position: sticky; bottom: 0; z-index: 3; margin-top: 4px; padding: 14px 0 16px; background: #fff; }
.nt-modal .nt-tarjeta { max-width: none; padding: 0; background: transparent; border: 0; box-shadow: none; }
.nt-tarjeta { max-width: 860px; padding: 20px; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.nt-titulo { margin: 0 0 18px; font-size: 1.1rem; font-weight: 600; color: #0f172a; }
.nt-campo { display: flex; flex-direction: column; gap: 6px; margin-bottom: 18px; min-width: 0; }
.nt-etiqueta { font-size: 0.8rem; font-weight: 600; color: #334155; }
.nt-ayuda { font-size: 0.78rem; color: #64748b; }
.nt-grid { display: grid; grid-template-columns: 1fr; gap: 0 16px; }
.nt-segmento { display: inline-flex; align-self: flex-start; padding: 4px; background: #f1f5f9; border-radius: 12px; }
.nt-seg { padding: 7px 16px; font-size: 0.875rem; font-weight: 500; color: #475569; background: none; border: 0; border-radius: 8px; cursor: pointer; }
.nt-seg-activo { color: #0f172a; background: #fff; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.12); }
.nt-input { width: 100%; height: 40px; padding: 0 12px; font-family: inherit; font-size: 0.875rem; color: #0f172a; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; outline: none; transition: border-color 0.15s ease, box-shadow 0.15s ease; }
textarea.nt-input { height: auto; min-height: 150px; padding: 10px 12px; line-height: 1.45; resize: vertical; }
.nt-input:focus { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.nt-pie { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; padding-top: 16px; border-top: 1px solid #f1f5f9; }
.nt-btn { display: inline-flex; align-items: center; gap: 8px; height: 40px; padding: 0 18px; font-size: 0.875rem; font-weight: 600; border: 1px solid transparent; border-radius: 10px; cursor: pointer; transition: background 0.15s ease; }
.nt-btn-sec { color: #334155; background: #fff; border-color: #cbd5e1; }
.nt-btn-sec:hover { background: #f8fafc; }
.nt-btn-pri { color: #fff; background: #0284c7; }
.nt-btn-pri:hover { background: #0369a1; }
@media (min-width: 640px) { .nt-grid { grid-template-columns: 1fr 1fr; } }
@media (max-width: 640px) { .nt-btn { flex: 1; justify-content: center; } }
body.theme-dark .nt-modal .nt-tarjeta { background: transparent; border: 0; }
body.theme-dark .nt-modal .nt-pie { background: #171e49; }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .nt-volver { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .nt-volver:hover { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); border-color: hsla(201,70%,60%,.45); }
body.theme-dark .nt-modal .nt-pie { background: #171e49; }
body.theme-dark .nt-tarjeta { background: #171e49; border: 1px solid #414561; }
body.theme-dark .nt-titulo { color: #ebeefd; }
body.theme-dark .nt-etiqueta { color: #ebeefd; }
body.theme-dark .nt-ayuda { color: #c2c6dc; }
body.theme-dark .nt-segmento { background: #222a5c; }
body.theme-dark .nt-seg { color: #c2c6dc; }
body.theme-dark .nt-seg-activo { color: #ebeefd; background: #171e49; }
body.theme-dark .nt-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .nt-pie { border-top: 1px solid #414561; }
body.theme-dark .nt-btn-sec { color: #ebeefd; background: #171e49; border-color: #414561; }
body.theme-dark .nt-btn-sec:hover { background: #1b2252; }
/* ==== fin modo oscuro ==== */
</style>
