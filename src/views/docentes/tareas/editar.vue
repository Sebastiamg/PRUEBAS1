<template>
<div class="et">
    <vs-button class="et-volver" type="border" color="primary" icon-pack="feather" icon="icon-arrow-left" @click="regresar">Listado de tareas</vs-button>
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

    <vx-card class="et-tarjeta">
        <h2 class="et-titulo">Editar tarea</h2>

        <div class="et-campo">
            <label class="vs-input--label">Archivo de la tarea</label>
            <ul class="et-opciones" role="radiogroup" aria-label="Origen del archivo">
                <li><vs-radio v-model="opcion" vs-value="0" @input="getArchivos()">Mis Archivos</vs-radio></li>
                <li v-if="tipo_asignatura == 'prolipa' "><vs-radio v-model="opcion" vs-value="1" @input="getteletareas()">Teletareas</vs-radio></li>
            </ul>
            <v-select :options="listaTareas" :reduce="listaTareas => listaTareas.idcontenido" label="nombre" v-model="tarea.idcontenido" placeholder="Selecciona un archivo"></v-select>
        </div>

        <div class="et-grid">
            <div class="et-campo">
                <label class="vs-input--label">Fecha de inicio *</label>
                <flat-pickr class="w-full" :config="configdateTimePicker" v-model="tarea.fecha_inicio" />
            </div>
            <div class="et-campo">
                <label class="vs-input--label">Fecha de entrega *</label>
                <flat-pickr class="w-full" :config="configdateTimePicker" v-model="tarea.fecha_final" />
            </div>
        </div>

        <vs-textarea class="et-campo w-full" label="Descripción *" v-model="tarea.descripcion" rows="6" />

        <div class="et-campo">
            <label class="vs-input--label">Estudiante</label>
            <v-select multiple :closeOnSelect="false" :options="listaEstudiantes" :reduce="listaEstudiantes => listaEstudiantes.idusuario" label="nombre_completo" v-model="estudiantesSelect" placeholder="Todo el curso"></v-select>
            <span class="et-ayuda">Si desea agregar la tarea para <b>todo</b> el curso, deje este campo <b>vacío</b>.</span>
        </div>

        <div class="et-pie">
            <vs-button color="primary" type="border" @click="regresar">Cancelar</vs-button>
            <vs-button color="primary" icon-pack="feather" icon="icon-save" @click="editarTarea()">Guardar</vs-button>
        </div>
    </vx-card>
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
Vue.use(axios)
export default {
    props: {
        tarea: Object
    },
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
            tr: null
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
        console.log(this.tarea);
        this.tr = this.tarea
        this.tipo_asignatura = localStorage.getItem('tipo_asignatura');
        this.id_asignatura = localStorage.getItem('idasignatura');
        this.getArchivos();
        this.getEstudiantes();
    },
    methods: {
        regresar() {
            this.$emit('estado', {
                plista: true,
                pnuevo: false,
                peditar: false,
                pcalificar:false
            });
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
                    //me.$router.push('/docente/curso/virtual');
                    me.$emit('estado', {
                        plista: true,
                        pnuevo: false,
                        peditar: false
                    });
                })
                .catch(function (error) {
                    //alert('error');
                })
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
            console.log(this.tr);
            let me = this
            let formData = new FormData();
            formData.append('finicial', this.tarea.fecha_inicio);
            formData.append('ffinal', this.tarea.fecha_final);
            formData.append('descripcion', this.tarea.descripcion);
            formData.append('idcontenido', this.tarea.idcontenido);
            formData.append('idtarea', this.tarea.idtarea);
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
                        me.$emit('estado', {
                            plista: true,
                            pnuevo: false,
                            peditar: false
                        });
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
.et-volver { margin-bottom: 14px; }
.et-tarjeta { max-width: 860px; }
.et-titulo { margin: 0 0 18px; font-size: 1.1rem; font-weight: 600; }
.et-campo { display: flex; flex-direction: column; gap: 6px; margin-bottom: 18px; min-width: 0; }
.et-ayuda { font-size: 0.78rem; opacity: 0.7; }
.et-grid { display: grid; grid-template-columns: 1fr; gap: 0 16px; }
.et-opciones { display: flex; flex-wrap: wrap; gap: 8px 20px; margin: 0; padding: 0; list-style: none; }
.et-pie { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; padding-top: 16px; }
@media (min-width: 640px) { .et-grid { grid-template-columns: 1fr 1fr; } }
</style>
