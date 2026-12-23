<template>
<div :class="['nt', { 'nt-modal': enModal }]">
    <vs-button v-if="!enModal" class="nt-volver" type="border" color="primary" icon-pack="feather" icon="icon-arrow-left" @click="regresar">Listado de tareas</vs-button>
    <vs-popup title="Confirmar" :active.sync="popupActiveConfirm">
        <div v-if="popupActiveConfirm" align="center">
            <div v-if="estudiantesSelect===null || estudiantesSelect==='' || estudiantesSelect.length == 0">
                La tarea será agregada para todo el curso.<br>
            </div>
            <div v-else>
                La Tarea será agregada únicamente para los estudiantes seleccionados.<br>
            </div>
            <vs-button class="mt-5" color="primary" @click="popupActiveConfirm=false; enviar()" type="filled">Aceptar</vs-button>
        </div>
    </vs-popup>

    <component :is="enModal ? 'div' : 'vx-card'" class="nt-tarjeta">
        <h2 v-if="!enModal" class="nt-titulo">Nueva tarea</h2>

        <div class="nt-campo">
            <label class="vs-input--label">Archivo de la tarea</label>
            <ul class="nt-opciones" role="radiogroup" aria-label="Origen del archivo">
                <li><vs-radio v-model="opcion" vs-value="0" @input="getArchivos()">Mis Archivos</vs-radio></li>
                <li v-if="tipo_asignatura == 'prolipa' "><vs-radio v-model="opcion" vs-value="1" @input="getteletareas()">Teletareas</vs-radio></li>
            </ul>
            <v-select :options="listaTareas" :reduce="listaTareas => listaTareas.idcontenido" label="nombre" v-model="idcontenido" placeholder="Selecciona un archivo"></v-select>
        </div>

        <div class="nt-grid">
            <div class="nt-campo">
                <label class="vs-input--label">Fecha de inicio *</label>
                <flat-pickr class="w-full" :config="configdateTimePicker" v-model="fecha_inicio" />
            </div>
            <div class="nt-campo">
                <label class="vs-input--label">Fecha de entrega *</label>
                <flat-pickr class="w-full" :config="configdateTimePicker" v-model="fecha_final" />
            </div>
        </div>

        <vs-textarea class="nt-campo w-full" label="Descripción *" v-model="descripcion" rows="6" />

        <div class="nt-campo">
            <label class="vs-input--label">Estudiante</label>
            <v-select multiple :closeOnSelect="false" :options="listaEstudiantes" :reduce="listaEstudiantes => listaEstudiantes.idusuario" label="nombre_completo" v-model="estudiantesSelect" placeholder="Todo el curso"></v-select>
            <span class="nt-ayuda">Si desea agregar la tarea para <b>todo</b> el curso, deje este campo <b>vacío</b>.</span>
        </div>

        <div class="nt-pie">
            <vs-button color="primary" type="border" @click="regresar">Cancelar</vs-button>
            <vs-button color="primary" icon-pack="feather" icon="icon-save" @click="enviar()">Guardar</vs-button>
        </div>
    </component>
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
    // vs-popup se mueve a <body>: al salir de la pantalla se quita para que no quede abierto
    beforeDestroy() {
        this.$children.forEach(c => { if (c.$options.name === 'VsPopup' && c.$el && c.$el.parentNode) c.$el.parentNode.removeChild(c.$el) })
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

<style scoped>
/* Solo acomodo: tarjeta, botones, campos y opciones son de Vuexy */
.nt-volver { margin-bottom: 14px; }
.nt-tarjeta { max-width: 860px; }
.nt-modal .nt-tarjeta { max-width: none; }
.nt-titulo { margin: 0 0 18px; font-size: 1.1rem; font-weight: 600; }
.nt-campo { display: flex; flex-direction: column; gap: 6px; margin-bottom: 18px; min-width: 0; }
.nt-ayuda { font-size: 0.78rem; opacity: 0.7; }
.nt-grid { display: grid; grid-template-columns: 1fr; gap: 0 16px; }
.nt-opciones { display: flex; flex-wrap: wrap; gap: 8px 20px; margin: 0; padding: 0; list-style: none; }
.nt-pie { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; padding-top: 16px; }
@media (min-width: 640px) { .nt-grid { grid-template-columns: 1fr 1fr; } }
</style>
