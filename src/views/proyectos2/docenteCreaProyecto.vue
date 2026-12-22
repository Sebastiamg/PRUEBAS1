<template>
<div class="vx-col md:w-full w-full mb-base pc" :class="{ 'pc-modal': enModal }">
    <encabezado-curso v-if="!enModal" :titulo="titulo" subtitulo="Completa las secciones del proyecto y guarda los cambios" icono="LayersIcon" color="violeta" regresar-a="/docente/proyectos2" />

    <!-- Pestañas -->
    <div class="pc-tabs" role="tablist">
        <button v-for="t in pestanasEd" :key="t.valor" type="button" role="tab" class="pc-tab" :class="{ 'pc-tab-activa': valor === t.valor }" :aria-selected="String(valor === t.valor)" @click="valor = t.valor">
            <feather-icon :icon="t.icono" svgClasses="w-4 h-4" /> {{ t.nombre }}
        </button>
    </div>

    <!-- DATOS -->
    <div v-if="valor == 0" class="pc-panel fade-in">
        <div class="pc-tarjeta">
            <h2 class="pc-titulo">Datos generales</h2>
            <div class="pc-grid">
                <div class="pc-campo">
                    <label class="pc-label" for="pc-asignatura">Asignatura</label>
                    <input id="pc-asignatura" type="text" class="pc-input pc-input-bloqueado" :value="tmp_asignaturaSelect.label" disabled="disabled">
                </div>
                <div class="pc-campo">
                    <label class="pc-label" for="pc-nombre">Nombre *</label>
                    <input id="pc-nombre" type="text" class="pc-input" :class="{ 'pc-input-error': intento && proyectos.nombre == '' }" v-model="proyectos.nombre" maxlength="100" placeholder="Nombre del proyecto" autocomplete="off">
                    <span v-if="intento && proyectos.nombre == ''" class="pc-error">Ingrese el nombre del proyecto</span>
                </div>
                <div class="pc-campo pc-campo-ancho">
                    <label class="pc-label" for="pc-descripcion">Descripción *</label>
                    <textarea id="pc-descripcion" class="pc-input pc-textarea" :class="{ 'pc-input-error': intento && proyectos.descripcion == '' }" v-model="proyectos.descripcion" rows="3" placeholder="¿De qué trata el proyecto?"></textarea>
                    <span v-if="intento && proyectos.descripcion == ''" class="pc-error">Ingrese la descripción del proyecto</span>
                </div>
            </div>
        </div>

        <div class="pc-tarjeta">
            <h2 class="pc-titulo">Archivo para el ESTUDIANTE</h2>
            <div v-if="proyectos.fileEstudiante.length > 0" class="pc-archivo">
                <span class="pc-archivo-ico"><feather-icon icon="PaperclipIcon" svgClasses="w-4 h-4" /></span>
                <span class="pc-archivo-nom">{{ nombreCorto(proyectos.fileEstudiante[0]) }}</span>
                <button type="button" class="pc-icono-btn" title="Visualizar" aria-label="Visualizar" @click="visualizar(proyectos.fileEstudiante[0])"><feather-icon icon="EyeIcon" svgClasses="w-4 h-4" /></button>
                <button type="button" class="pc-icono-btn" title="Descargar" aria-label="Descargar" @click="descargaArchivo(proyectos.fileEstudiante[0])"><feather-icon icon="DownloadIcon" svgClasses="w-4 h-4" /></button>
                <button type="button" class="pc-btn pc-btn-peligro" title="Reemplazar archivo" @click="openConfirmEliminar(proyectos.fileEstudiante[0],2)"><feather-icon icon="RepeatIcon" svgClasses="w-4 h-4" /> Reemplazar</button>
            </div>
            <div v-if="proyectos.fileEstudiante == '' || proyectos.fileEstudiante == null" class="pc-subida">
                <input v-if="porcentaje == 0" type="file" id="file" ref="file" class="pc-file" v-on:change="handleFileUpload()" />
                <div v-if="porcentaje > 0" class="pc-progreso"><span class="pc-progreso-barra" :style="{ width: porcentaje + '%' }"></span><span class="pc-progreso-txt">{{ porcentaje }}%</span></div>
                <span v-if="msj1 != ''" class="pc-error">{{ msj1 }}</span>
                <span v-if="msj2 != ''" class="pc-error">{{ msj2 }}</span>
                <span class="pc-ayuda">Tamaño máximo: {{ limiteMegas }} mb.</span>
            </div>
        </div>

        <div class="pc-tarjeta">
            <h2 class="pc-titulo">Asignaturas</h2>
            <div class="pc-campo">
                <label class="pc-label">Agregar este proyecto a otra de mis asignaturas</label>
                <v-select class="pc-select" multiple :closeOnSelect="false" v-model="asignaturaSelect" :options="asignaturas" label="label" :reduce="asignaturas => asignaturas" placeholder="Selecciona una o varias asignaturas" />
            </div>
            <div v-if="proyectos.asignaturas.length > 0" class="pc-campo">
                <span class="pc-label">Este proyecto está asignado a</span>
                <ul v-if="proyectos.asignaturas != undefined" class="pc-asignadas">
                    <li v-for="(item, index) in proyectos.asignaturas" :key="index" class="pc-asignada">
                        <span class="pc-asignada-ico"><feather-icon icon="CheckIcon" svgClasses="w-4 h-4" /></span>
                        <span class="pc-asignada-nom">{{ item.nombreasignatura }}</span>
                        <button v-if="item.idasignatura != idasignatura" type="button" class="pc-icono-btn pc-icono-btn-peligro" title="Quitar proyecto de esta asignatura" aria-label="Quitar proyecto de esta asignatura" @click="quitarAignaturaAsignada(item)"><feather-icon icon="Trash2Icon" svgClasses="w-4 h-4" /></button>
                    </li>
                </ul>
            </div>
        </div>
    </div>

    <!-- INTRODUCCIÓN … CONCLUSIONES -->
    <div v-if="seccionEd" :key="'s' + valor" class="pc-panel fade-in">
        <div class="pc-tarjeta">
            <h2 class="pc-titulo">{{ seccionEd.nombre }}</h2>
            <div class="pc-campo">
                <span class="pc-label">Archivo</span>
                <div v-if="proyectos[seccionEd.archivo] != '' && proyectos[seccionEd.archivo] !== null && proyectos[seccionEd.archivo].length > 0" class="pc-archivo">
                    <span class="pc-archivo-ico"><feather-icon icon="PaperclipIcon" svgClasses="w-4 h-4" /></span>
                    <span class="pc-archivo-nom">{{ nombreCorto(proyectos[seccionEd.archivo][0]) }}</span>
                    <button type="button" class="pc-icono-btn" title="Visualizar" aria-label="Visualizar" @click="visualizar(proyectos[seccionEd.archivo][0])"><feather-icon icon="EyeIcon" svgClasses="w-4 h-4" /></button>
                    <button type="button" class="pc-icono-btn" title="Descargar" aria-label="Descargar" @click="descargaArchivo(proyectos[seccionEd.archivo][0])"><feather-icon icon="DownloadIcon" svgClasses="w-4 h-4" /></button>
                    <button type="button" class="pc-btn pc-btn-peligro" title="Reemplazar archivo" @click="openConfirmEliminar(proyectos[seccionEd.archivo][0], seccionEd.tipo)"><feather-icon icon="RepeatIcon" svgClasses="w-4 h-4" /> Reemplazar</button>
                </div>
                <div v-else class="pc-subida">
                    <input v-if="seccionEd.porcentaje == 0" type="file" :id="'file' + seccionEd.suf" :ref="'file' + seccionEd.suf" class="pc-file" v-on:change="subirSeccion(seccionEd)" />
                    <div v-if="seccionEd.porcentaje > 0" class="pc-progreso"><span class="pc-progreso-barra" :style="{ width: seccionEd.porcentaje + '%' }"></span><span class="pc-progreso-txt">{{ seccionEd.porcentaje }}%</span></div>
                    <span v-if="seccionEd.msj1 != ''" class="pc-error">{{ seccionEd.msj1 }}</span>
                    <span v-if="seccionEd.msj2 != ''" class="pc-error">{{ seccionEd.msj2 }}</span>
                    <span class="pc-ayuda">Tamaño máximo: {{ limiteMegas }} mb.</span>
                </div>
            </div>
            <div class="pc-campo">
                <span class="pc-label">Contenido</span>
                <quill-editor class="pc-editor" v-model="proyectos[seccionEd.texto]"></quill-editor>
            </div>
        </div>
    </div>

    <!-- CRÉDITOS -->
    <div v-if="valor == 7" class="pc-panel fade-in">
        <div class="pc-tarjeta">
            <h2 class="pc-titulo">Créditos</h2>
            <quill-editor class="pc-editor" v-model="proyectos.creditos"></quill-editor>
        </div>
    </div>

    <!-- Acciones -->
    <div class="pc-acciones">
        <button type="button" class="pc-btn pc-btn-sec" @click="volver()">Cancelar</button>
        <button type="button" class="pc-btn pc-btn-pri" @click="verificarCampos()"><feather-icon icon="SaveIcon" svgClasses="w-4 h-4" /> {{ !edita ? 'Guardar proyecto' : 'Guardar cambios' }}</button>
    </div>
</div>
</template>

<script>
import historicoMixin from "@/mixins/historicomix";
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
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
import {
    getIdFromUrl
} from "vue-youtube";
import VueYoutube from "vue-youtube";
Vue.use(VueYoutube);
Vue.use(axios);
export default {
    // En ventana: no muestra el encabezado y, al guardar o cancelar, avisa a la pantalla que la abrió
    props: { enModal: { type: Boolean, default: false } },
    components: {
        EncabezadoCurso,
        StarRating,
        quillEditor,
        flatPickr,
        'v-select': vSelect,
    },
    mixins: [historicoMixin],
    data() {
        return {
            intento: false, // para marcar los campos obligatorios vacíos
            archivo: '',
            archivodocente: '',
            idusuario: '',
            asignatura: {},
            nombre: '',
            descripcion: '',
            introduccion: '',
            tareas: '',
            proceso: '',
            recursos: '',
            evaluacion: '',
            conclusiones: '',
            creditos: '',
            estado: '',
            idWQ: '',
            valor: 0,
            asignaturaDocente: '',
            idasignatura: '',
            asignaturas: [],
            asignaturaSelect: [],
            // asignaturaSelect: {
            //     'idasignatura': '',
            //     'nombreasignatura': '',
            //     'grupoUsuario': ''
            // },
            file: '',
            file1: '',
            usuario: '',
            edita_local_WQ: '',
            edita: '',
            porcentaje: 0,
            porcentaje1: 0,
            long_name_file: 30, //cantidad maxima de caracteres a mostrar en el nombre del archivo
            limiteMegas: 10, //permitir maximo de megas
            bytes: 1048576, //para calculo de megas
            pesoArchivo: 0,
            pesoArchivo1: 0,
            muyPesado: false,
            muyPesado1: false,
            camposVacios: '',
            tipoBoton: 'border',
            deshabilitar: false,
            titulo: '',
            grupo_usuario: '',
            no_permitido: false,
            no_permitidoD: false,
            msj1: '',
            msj2: '',
            msjD1: '',
            msjD2: '',

            msj1I: '',
            msj2I: '',
            porcentajeI: 0,
            muyPesadoI: false,
            pesoArchivoI: 0,
            no_permitidoI: false,
            fileI: '',

            msj1T: '',
            msj2T: '',
            porcentajeT: 0,
            muyPesadoT: false,
            pesoArchivoT: 0,
            no_permitidoT: false,
            fileT: '',

            msj1P: '',
            msj2P: '',
            porcentajeP: 0,
            muyPesadoP: false,
            pesoArchivoP: 0,
            no_permitidoP: false,
            fileP: '',

            msj1R: '',
            msj2R: '',
            porcentajeR: 0,
            muyPesadoR: false,
            pesoArchivoR: 0,
            no_permitidoR: false,
            fileR: '',

            msj1E: '',
            msj2E: '',
            porcentajeE: 0,
            muyPesadoE: false,
            pesoArchivoE: 0,
            no_permitidoE: false,
            fileE: '',

            msj1C: '',
            msj2C: '',
            porcentajeC: 0,
            muyPesadoC: false,
            pesoArchivoC: 0,
            no_permitidoC: false,
            fileC: '',

            file_eliminar: '',
            tipo_eliminar: '',
            asignat_eliminar: '',
            tmp_asignaturaSelect: '',
            id_asignats: [],
            proyectos_asignaturas: [],
            proyectos: {
                'nombre': '',
                'descripcion': '',
                'archivo': '',
                'archivodocente': '',
                'idusuario': '',
                'asignatura': {},
                'proyectos_asignaturas': [],
                'introduccion': '',
                'tareas': '',
                'proceso': '',
                'recursos': '',
                'evaluacion': '',
                'conclusiones': '',
                'creditos': '',
                'estado': '',
                'grupo_usuario': '',
                'fileIntroduccion': '',
                'fileTarea': '',
                'fileProceso': '',
                'fileRecurso': '',
                'fileEvaluacion': '',
                'fileConclusion': '',
                'asignaturas':'',
                'fileDocentes':'',
                'fileEstudiante':'',
            },
            asignaturas_asignadas: [],
            masDatos: {},
            miusuario: '',
            mensajePeso: 'El archivo que intenta cargar excede el peso permitido, favor verifique para continuar.',
            mensajeArchivo: 'El tipo de archivo que intenta enviar, no esta permitido, favor verifique',
        }
    },
    computed: {
        pestanasEd() {
            return [
                { valor: 0, nombre: 'Datos', icono: 'InfoIcon' },
                { valor: 1, nombre: 'Introducción', icono: 'BookOpenIcon' },
                { valor: 2, nombre: 'Tareas', icono: 'CheckSquareIcon' },
                { valor: 3, nombre: 'Proceso', icono: 'GitBranchIcon' },
                { valor: 4, nombre: 'Recursos', icono: 'FolderIcon' },
                { valor: 5, nombre: 'Evaluación', icono: 'AwardIcon' },
                { valor: 6, nombre: 'Conclusiones', icono: 'FlagIcon' },
                { valor: 7, nombre: 'Créditos', icono: 'UsersIcon' },
            ]
        },
        // Sección (1 a 6) que se está editando, con el estado de su archivo
        seccionEd() {
            const s = {
                1: { nombre: 'Introducción', texto: 'introduccion', archivo: 'fileIntroduccion', suf: 'I', tipo: 3, subir: 'introduccionUpload' },
                2: { nombre: 'Tareas', texto: 'tareas', archivo: 'fileTarea', suf: 'T', tipo: 4, subir: 'tareaUpload' },
                3: { nombre: 'Proceso', texto: 'proceso', archivo: 'fileProceso', suf: 'P', tipo: 5, subir: 'procesoUpload' },
                4: { nombre: 'Recursos', texto: 'recursos', archivo: 'fileRecurso', suf: 'R', tipo: 6, subir: 'recursoUpload' },
                5: { nombre: 'Evaluación', texto: 'evaluacion', archivo: 'fileEvaluacion', suf: 'E', tipo: 7, subir: 'evaluacionUpload' },
                6: { nombre: 'Conclusiones', texto: 'conclusiones', archivo: 'fileConclusion', suf: 'C', tipo: 8, subir: 'conclusionUpload' },
            }[this.valor]
            if (!s) return null
            return Object.assign({}, s, { porcentaje: this['porcentaje' + s.suf], msj1: this['msj1' + s.suf], msj2: this['msj2' + s.suf] })
        },
    },
    mounted() {
        this.usuario = JSON.parse(localStorage.getItem('usuario'))
        this.miusuario = this.usuario
        this.grupo_usuario = this.miusuario.id_group
        this.idasignatura = localStorage.getItem('idasignatura')

        this.idusuario = this.miusuario.idusuario
        this.getAsignaturas(); //si es redactor de Prolipa, puede elegir las asignaturas
        this.edita = localStorage.getItem('edita'); //edicion del webquest
        if (this.edita) {
            // this.edita_local_WQ = JSON.parse(localStorage.getItem('webq'));
            this.webQ = JSON.parse(localStorage.getItem('webq'));
            // this.idWQ = this.edita_local_WQ.id;
            // this.getProyectosAsignaturas();
            this.getProyecto();
            this.titulo = 'Editar proyecto'
        } else {
            this.titulo = 'Agregar nuevo proyecto'
        }
    },
    methods: {
        subirSeccion(sec) {
            this[sec.subir]()
        },
        // Nombre del archivo recortado si es muy largo
        nombreCorto(f) {
            if (f.archivo.length < this.long_name_file) return f.archivo
            if (f.archivo.length > (this.long_name_file + 4)) return f.archivo.substr(0, this.long_name_file) + ' .... ' + f.ext
            return f.archivo
        },
        getAsignaturas() {
            let me = this;
            this.$http.get(this.$server_url+'asignaturasDoc/' + me.idusuario)
                .then(res => {
                    me.asignaturas = res.data
                    // console.log(me.asignaturas)
                    for (let index = 0; index < me.asignaturas.length; index++) {
                        if (me.asignaturas[index].id == me.idasignatura) {
                            me.tmp_asignaturaSelect = me.asignaturas[index]
                            me.asignaturas.splice(index, 1)
                        }
                    }
                    console.log('oo',me.tmp_asignaturaSelect)
                })
                .catch(error => {
                    console.log('no hay asignaturas del docente ' + error)
                })
        },
        getProyecto() {
            let me = this;
            me.$vs.loading()
             this.$http.get(this.$server_url+'proyectos/' + me.webQ.id)
                .then(res => {
                    me.$vs.loading.close()
                    console.log('rr',res.data)
                    let datos = res.data.files
                    //files
                    let fDocente      = []
                    let fEstudiante   = []
                    let fIntroduccion = []
                    let fTarea        = []
                    let fProceso      = []
                    let fRecurso      = []
                    let fEvaluacion   = []
                    let fConclusion   = []
                    fDocente       =  datos.filter(p => p.tipo == 1)
                    fEstudiante    =  datos.filter(p => p.tipo == 2)
                    fIntroduccion  =  datos.filter(p => p.tipo == 3)
                    fTarea         =  datos.filter(p => p.tipo == 4)
                    fProceso       =  datos.filter(p => p.tipo == 5)
                    fRecurso       =  datos.filter(p => p.tipo == 6)
                    fEvaluacion    =  datos.filter(p => p.tipo == 7)
                    fConclusion    =  datos.filter(p => p.tipo == 8)
                    me.proyectos.descripcion = res.data.descripcion
                    me.proyectos.nombre = res.data.nombre
                    me.proyectos.asignaturas = res.data.asignaturas
                    //descripcion
                    me.proyectos.introduccion  = res.data.introduccion
                    me.proyectos.tareas = res.data.tarea 
                    me.proyectos.proceso = res.data.proceso 
                    me.proyectos.recursos = res.data.recurso
                    me.proyectos.evaluacion = res.data.evaluacion
                    me.proyectos.conclusiones = res.data.conclusion 
                    me.proyectos.creditos = res.data.creditos 
                    //FILES
                    me.proyectos.fileDocentes      = fDocente
                    me.proyectos.fileEstudiante    = fEstudiante
                    me.proyectos.fileIntroduccion  = fIntroduccion
                    me.proyectos.fileTarea         = fTarea
                    me.proyectos.fileProceso       = fProceso
                    me.proyectos.fileRecurso       = fRecurso
                    me.proyectos.fileEvaluacion    = fEvaluacion
                    me.proyectos.fileConclusion    = fConclusion
                })
                .catch(e => {
                    console.log('no se conecto a los proyectos ' + e)
                    me.$vs.loading.close()
                })
        },
        handleFileUpload() {
            this.no_permitido = false;
            this.msj1 = '';
            this.msj2 = '';
            this.porcentaje = 0;
            this.pesoArchivo = 0;
            this.muyPesado = false;
            this.file = this.$refs.file.files[0];
            // verificar tamaño de archivo
            this.pesoArchivo = (this.file.size / this.bytes).toFixed(2);
            if (this.pesoArchivo > this.limiteMegas) {
                this.muyPesado = true;
                this.msj1 = 'El archivo que intenta cargar excede el peso permitido, favor verifique para continuar.';
            }
            if (this.file.type == 'application/x-msdownload') {
                this.no_permitido = true;
                this.msj2 = 'El tipo de archivo que intenta enviar, no esta permitido, favor verifique';
            }
        },
        docenteFileUpload() {
            this.no_permitidoD = false;
            this.msjD1 = '';
            this.msjD2 = '';
            this.porcentaje1 = 0;
            this.pesoArchivo1 = 0;
            this.muyPesado1 = false;
            this.file1 = this.$refs.file1.files[0];
            // verificar tamaño de archivo
            this.pesoArchivo1 = (this.file1.size / this.bytes).toFixed(2);
            if (this.pesoArchivo1 > this.limiteMegas) {
                this.muyPesado1 = true;
                this.msjD1 = 'El archivo que intenta cargar excede el peso permitido, favor verifique para continuar.';
            }
            if (this.file1.type == 'application/x-msdownload') {
                this.no_permitidoD = true;
                this.msjD2 = 'El tipo de archivo que intenta enviar, no esta permitido, favor verifique';
            }
        },
        introduccionUpload() {
            this.no_permitidoI = false;
            this.msj1I = '';
            this.msj2I = '';
            this.porcentajeI = 0;
            this.pesoArchivoI = 0;
            this.muyPesadoI = false;
            this.fileI = this.$refs.fileI.files[0];
            // verificar tamaño de archivo
            this.pesoArchivoI = (this.fileI.size / this.bytes).toFixed(2);
            if (this.pesoArchivoI > this.limiteMegas) {
                this.muyPesadoI = true;
                this.msj1I = this.mensajePeso;
            }
            if (this.fileI.type == 'application/x-msdownload') {
                this.no_permitidoI = true;
                this.msj2I = this.mensajeArchivo;
            }
        },
        tareaUpload() {
            this.no_permitidoT = false;
            this.msj1T = '';
            this.msj2T = '';
            this.porcentajeT = 0;
            this.pesoArchivoT = 0;
            this.muyPesadoT = false;
            this.fileT = this.$refs.fileT.files[0];
            // verificar tamaño de archivo
            this.pesoArchivoT = (this.fileT.size / this.bytes).toFixed(2);
            if (this.pesoArchivoT > this.limiteMegas) {
                this.muyPesadoT = true;
                this.msj1T = this.mensajePeso;
            }
            if (this.fileT.type == 'application/x-msdownload') {
                this.no_permitidoT = true;
                this.msj2T = this.mensajeArchivo;
            }
        },
        procesoUpload() {
            this.no_permitidoP = false;
            this.msj1P = '';
            this.msj2P = '';
            this.porcentajeP = 0;
            this.pesoArchivoP = 0;
            this.muyPesadoP = false;
            this.fileP = this.$refs.fileP.files[0];
            // verificar tamaño de archivo
            this.pesoArchivoP = (this.fileP.size / this.bytes).toFixed(2);
            if (this.pesoArchivoP > this.limiteMegas) {
                this.muyPesadoP = true;
                this.msj1P = this.mensajePeso;
            }
            if (this.fileP.type == 'application/x-msdownload') {
                this.no_permitidoP = true;
                this.msj2P = this.mensajeArchivo;
            }
        },
        recursoUpload() {
            this.no_permitidoR = false;
            this.msj1R = '';
            this.msj2R = '';
            this.porcentajeR = 0;
            this.pesoArchivoR = 0;
            this.muyPesadoR = false;
            this.fileR = this.$refs.fileR.files[0];
            // verificar tamaño de archivo
            this.pesoArchivoR = (this.fileR.size / this.bytes).toFixed(2);
            if (this.pesoArchivoR > this.limiteMegas) {
                this.muyPesadoR = true;
                this.msj1R = this.mensajePeso;
            }
            if (this.fileR.type == 'application/x-msdownload') {
                this.no_permitidoR = true;
                this.msj2R = this.mensajeArchivo;
            }
        },
        evaluacionUpload() {
            this.no_permitidoE = false;
            this.msj1E = '';
            this.msj2E = '';
            this.porcentajeE = 0;
            this.pesoArchivoE = 0;
            this.muyPesadoE = false;
            this.fileE = this.$refs.fileE.files[0];
            // verificar tamaño de archivo
            this.pesoArchivoE = (this.fileE.size / this.bytes).toFixed(2);
            if (this.pesoArchivoE > this.limiteMegas) {
                this.muyPesadoE = true;
                this.msj1E = this.mensajePeso;
            }
            if (this.fileE.type == 'application/x-msdownload') {
                this.no_permitidoE = true;
                this.msj2E = this.mensajeArchivo;
            }
        },
        conclusionUpload() {
            this.no_permitidoC = false;
            this.msj1C = '';
            this.msj2C = '';
            this.porcentajeC = 0;
            this.pesoArchivoC = 0;
            this.muyPesadoC = false;
            this.fileC = this.$refs.fileC.files[0];
            // verificar tamaño de archivo
            this.pesoArchivoC = (this.fileC.size / this.bytes).toFixed(2);
            if (this.pesoArchivoC > this.limiteMegas) {
                this.muyPesadoC = true;
                this.msj1C = this.mensajePeso;
            }
            if (this.fileC.type == 'application/x-msdownload') {
                this.no_permitidoC = true;
                this.msj2C = this.mensajeArchivo;
            }
        },
        verificarCampos() {
            let me = this;
            let repetida = false;
            let repe_asign = '';
            me.intento = true;

            if (me.muyPesado || me.muyPesado1 || me.muyPesadoI || me.muyPesadoT || me.muyPesadoP || me.muyPesadoR || me.muyPesadoE || me.muyPesadoC) {
                me.$vs.notify({
                    text: 'El archivo que intenta cargar excede el peso permitido, favor verifique para continuar.',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return
            }
            if (me.no_permitido || me.no_permitidoD || me.no_permitidoI || me.no_permitidoT || me.no_permitidoP || me.no_permitidoR || me.no_permitidoE || me.no_permitidoC) {
                me.$vs.notify({
                    text: 'El tipo de archivo que intenta enviar, no esta permitido, favor verifique',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return
            }
            if (me.proyectos.nombre == "") {
                me.valor = 0;
                me.$vs.notify({
                    text: 'Ingrese el nombre del proyecto',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                me.$vs.loading.close()
                return
            }
            if (me.proyectos.descripcion == "") {
                me.valor = 0;
                me.$vs.notify({
                    text: 'Ingrese la descripción del proyecto',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                me.$vs.loading.close()
                return
            }
            //agregar la asignatura del docente seleccionada, si ya esta agregada, no duplicar
            // if (!me.asignaturaSelect.includes(me.tmp_asignaturaSelect)) {
            //     me.asignaturaSelect.push(me.tmp_asignaturaSelect)
            // }
            // console.log(me.asignaturaSelect, me.asignaturaSelect.includes(me.tmp_asignaturaSelect))

            if (me.asignaturaSelect != '') { //asignaturas ya asignadas
                for (let index = 0; index < me.asignaturaSelect.length; index++) {
                    for (let j = 0; j < me.proyectos.proyectos_asignaturas.length; j++) {
                        if (me.asignaturaSelect[index].id == me.proyectos.proyectos_asignaturas[j].idasignatura) {
                            console.log(index, me.asignaturaSelect[index].id, j, me.proyectos.proyectos_asignaturas[j].idasignatura)
                            repetida = true;
                            repe_asign += me.asignaturaSelect[index].label + ' ';
                        }
                    }
                }
            }
            if (repetida) {
                me.$vs.notify({
                    time: 5000,
                    text: 'Las asignaturas ' + repe_asign + ', ya se encuentran asignadas, verifique antes de continuar',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return
            }

            if (me.proyectos.introduccion == "" || me.proyectos.tareas == "" || me.proyectos.proceso == "" || me.proyectos.recursos == "" || me.proyectos.evaluacion == "" || me.proyectos.conclusiones == "" || me.proyectos.creditos == "") {
                me.camposVacios = '';
                me.proyectos.introduccion == "" ? me.camposVacios += ' introducción,' : me.camposVacios += '';
                me.proyectos.tareas == "" ? me.camposVacios += '  tareas,' : me.camposVacios += '';
                me.proyectos.proceso == "" ? me.camposVacios += ' proceso,' : me.camposVacios += '';
                me.proyectos.recursos == "" ? me.camposVacios += ' recursos,' : me.camposVacios += '';
                me.proyectos.evaluacion == "" ? me.camposVacios += ' evaluación,' : me.camposVacios += '';
                me.proyectos.conclusiones == "" ? me.camposVacios += ' conclusiones,' : me.camposVacios += '';
                me.proyectos.creditos == "" ? me.camposVacios += ' créditos,' : me.camposVacios += '';
                me.$vs.loading.close()
                me.$vs.dialog({
                    type: 'confirm',
                    color: 'primary',
                    title: 'Confirmar',
                    text: 'Los campos: ' + me.camposVacios + ' se encuentran vacíos, ¿Desea continuar?',
                    acceptText: 'Aceptar',
                    cancelText: 'Cancelar',
                    accept: me.subirArchivo
                })
            } else
                me.subirArchivo();

        },
        subirArchivo() {
            let me = this;
            me.$vs.loading()
            let formData = new FormData();
            formData.append('files', me.file);
            this.$http.post(this.$server_url+'upload/file', formData,{
                    onUploadProgress: uploadEvent => {
                        if (me.pesoArchivo > 0) {
                            me.porcentaje = Math.round(uploadEvent.loaded / uploadEvent.total * 100);
                        }
                    }
                })
                .then(function (response) {
                    me.proyectos.archivo = response.data[0].id
                    me.$vs.notify({
                        text: 'Archivo para el ESTUDIANTE cargado correctamente',
                        color: 'success',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    })
                    me.subirArchivoDocente();
                    me.$vs.loading.close()
                })
                .catch(error => {
                    // console.log(' no hay archivo para el estudiante')
                    me.subirArchivoDocente();
                    me.$vs.loading.close()
                })
        },
        subirArchivoDocente() {
            let me = this;
            let formData = new FormData();
            formData.append('files', me.file1);
            if (me.file1 != '') {
                me.$vs.loading()
                this.$http.post(this.$server_url+'upload/file', formData,{
                        onUploadProgress: uploadEvent => {
                            if (me.pesoArchivo1 > 0) {
                                me.porcentaje1 = Math.round(uploadEvent.loaded / uploadEvent.total * 100);
                            }
                        }
                    })
                    .then(function (response) {
                        me.proyectos.archivodocente = response.data[0].id
                        me.$vs.notify({
                            text: 'Archivo para el DOCENTE, cargado correctamente',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        })
                        me.subirArchivoIntroduccion();
                        me.$vs.loading.close()
                    })
                    .catch(error => {
                        // console.log(' no hay archivo para el docente')
                        me.subirArchivoIntroduccion();
                        me.$vs.loading.close()
                    })
            } else {
                me.subirArchivoIntroduccion();
            }
        },
        subirArchivoIntroduccion() {
            let me = this;
            let formData = new FormData();
            formData.append('files', me.fileI);
            if (me.fileI != '') {
                me.$vs.loading()
                this.$http.post(this.$server_url+'upload/file', formData,{
                        onUploadProgress: uploadEvent => {
                            if (me.pesoArchivoI > 0) {
                                me.porcentajeI = Math.round(uploadEvent.loaded / uploadEvent.total * 100);
                            }
                        }
                    })
                    .then(function (response) {
                        me.proyectos.fileIntroduccion = response.data[0].id
                        me.$vs.notify({
                            text: 'Archivo para la INTRODUCCIÓN, cargado correctamente',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        })
                        me.subirArchivoTarea();
                        me.$vs.loading.close()
                    })
                    .catch(error => {
                        // console.log(' no hay archivo para la introduccion')
                        me.subirArchivoTarea();
                        me.$vs.loading.close()
                    })
            } else {
                me.subirArchivoTarea();
            }
        },
        subirArchivoTarea() {
            let me = this;
            let formData = new FormData();
            formData.append('files', me.fileT);
            if (me.fileT != '') {
                me.$vs.loading()
                this.$http.post(this.$server_url+'upload/file', formData,{
                        onUploadProgress: uploadEvent => {
                            if (me.pesoArchivoT > 0) {
                                me.porcentajeT = Math.round(uploadEvent.loaded / uploadEvent.total * 100);
                            }
                        }
                    })
                    .then(function (response) {
                        me.proyectos.fileTarea = response.data[0].id
                        me.$vs.notify({
                            text: 'Archivo para la TAREA, cargado correctamente',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        })
                        me.subirArchivoProceso();
                        me.$vs.loading.close()
                    })
                    .catch(error => {
                        // console.log(' no hay archivo para la tarea')
                        me.subirArchivoProceso();
                        me.$vs.loading.close()
                    })
            } else {
                me.subirArchivoProceso();
            }
        },
        subirArchivoProceso() {
            let me = this;
            let formData = new FormData();
            formData.append('files', me.fileP);
            if (me.fileP != '') {
                me.$vs.loading()
                this.$http.post(this.$server_url+'upload/file', formData,{
                        onUploadProgress: uploadEvent => {
                            if (me.pesoArchivoP > 0) {
                                me.porcentajeP = Math.round(uploadEvent.loaded / uploadEvent.total * 100);
                            }
                        }
                    })
                    .then(function (response) {
                        me.proyectos.fileProceso = response.data[0].id
                        me.$vs.notify({
                            text: 'Archivo para el PROCESO, cargado correctamente',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        })
                        me.subirArchivoRecurso();
                        me.$vs.loading.close()
                    })
                    .catch(error => {
                        // console.log(' no hay archivo para el proceso')
                        me.subirArchivoRecurso();
                        me.$vs.loading.close()
                    })
            } else {
                me.subirArchivoRecurso();
            }
        },
        subirArchivoRecurso() {
            let me = this;
            let formData = new FormData();
            formData.append('files', me.fileR);
            if (me.fileR != '') {
                me.$vs.loading()
                this.$http.post(this.$server_url+'upload/file', formData,{
                        onUploadProgress: uploadEvent => {
                            if (me.pesoArchivoR > 0) {
                                me.porcentajeR = Math.round(uploadEvent.loaded / uploadEvent.total * 100);
                            }
                        }
                    })
                    .then(function (response) {
                        me.proyectos.fileRecurso = response.data[0].id
                        me.$vs.notify({
                            text: 'Archivo para el RECURSO, cargado correctamente',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        })
                        me.subirArchivoEvaluacion();
                        me.$vs.loading.close()
                    })
                    .catch(error => {
                        // console.log(' no hay archivo para el recurso')
                        me.subirArchivoEvaluacion();
                        me.$vs.loading.close()
                    })
            } else {
                me.subirArchivoEvaluacion();
            }
        },
        subirArchivoEvaluacion() {
            let me = this;
            let formData = new FormData();
            formData.append('files', me.fileE);
            if (me.fileE != '') {
                me.$vs.loading()
                this.$http.post(this.$server_url+'upload/file', formData,{
                        onUploadProgress: uploadEvent => {
                            if (me.pesoArchivoE > 0) {
                                me.porcentajeE = Math.round(uploadEvent.loaded / uploadEvent.total * 100);
                            }
                        }
                    })
                    .then(function (response) {
                        me.proyectos.fileEvaluacion = response.data[0].id
                        me.$vs.notify({
                            text: 'Archivo para la EVALUACION, cargado correctamente',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        })
                        me.subirArchivoConclusion();
                        me.$vs.loading.close()
                    })
                    .catch(error => {
                        // console.log(' no hay archivo para la evaluacion')
                        me.subirArchivoConclusion();
                        me.$vs.loading.close()
                    })
            } else {
                me.subirArchivoConclusion();
            }
        },
        subirArchivoConclusion() {
            let me = this;
            let formData = new FormData();
            formData.append('files', me.fileC);
            if (me.fileC != '') {
                me.$vs.loading()
                this.$http.post(this.$server_url+'upload/file', formData,{
                        onUploadProgress: uploadEvent => {
                            if (me.pesoArchivoC > 0) {
                                me.porcentajeC = Math.round(uploadEvent.loaded / uploadEvent.total * 100);
                            }
                        }
                    })
                    .then(function (response) {
                        me.proyectos.fileConclusion = response.data[0].id
                        me.$vs.notify({
                            text: 'Archivo para la CONCLUSION, cargado correctamente',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        })
                        me.guardaEdita();
                        me.$vs.loading.close()
                    })
                    .catch(error => {
                        // console.log(' no hay archivo para la conclusion')
                        me.guardaEdita();
                        me.$vs.loading.close()
                    })
            } else {
                me.guardaEdita();
            }
        },
          guardaEdita() {
            let me = this;
            if (me.edita) {
                // me.editaWQ();
                me.registrarProyecto();
                me.$vs.loading.close()
            }
            if (!me.edita) {
                me.registrarProyecto();
                me.$vs.loading.close()
            }
        },
         registrarProyecto(){
            let me = this;   
            let formData = new FormData();
          
            //DESCRIPCION
            formData.append('introduccion', me.proyectos.introduccion)
            formData.append('tarea',        me.proyectos.tareas)
            formData.append('proceso',      me.proyectos.proceso)
            formData.append('recurso',      me.proyectos.recursos)
            formData.append('evaluacion',   me.proyectos.evaluacion)
            formData.append('conclusion',   me.proyectos.conclusiones)
            formData.append('creditos',     me.proyectos.creditos)
            //FILES
            formData.append('fileDocente',     me.file1);
            formData.append('fileEstudiante',  me.file);
            formData.append('fileIntroduccion',me.fileI);
            formData.append('fileTarea',       me.fileT);
            formData.append('fileProceso',     me.fileP);
            formData.append('fileRecurso',     me.fileR);
            formData.append('fileEvaluacion',  me.fileE);
            formData.append('fileConclusion',  me.fileC);
            if(me.edita){
                formData.append('id',me.webQ.id)
            }else{
                me.asignaturaSelect.push(me.tmp_asignaturaSelect)
            }
            formData.append('idusuario', me.usuario.idusuario);
            formData.append('grupo_usuario',me.usuario.id_group)
            formData.append('nombre', me.proyectos.nombre);
            formData.append('descripcion', me.proyectos.descripcion);
            formData.append('asignaturas', JSON.stringify(me.asignaturaSelect));
            formData.append('respuesta',"0")
            axios.post(this.$data_url+'api/proyectos',formData)
            //this.$http.post(this.$server_url+'proyectos', formData)
                .then(function (res) {
                    me.$vs.notify({
                        text: res.data.message,
                        color: 'primary',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    })
                    me.volver(true)
                })
                .catch(function (error) {
                    me.$vs.notify({
                        text: 'Error al guardar el proyecto ',
                        color: 'danger',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    })
                })
        },
        // registrarProyecto() {
        //     let me = this;
        //     me.$vs.loading();

        //     let h_idinstitucion = me.miusuario.institucion_idInstitucion;
        //     let h_idusuario = me.miusuario.idusuario;
        //     let h_idgrupo = me.miusuario.id_group;
        //     let h_idasignatura = me.tmp_asignaturaSelect.id;
        //     let h_nombreasignatura = me.tmp_asignaturaSelect.label;
        //     let h_recursotipo = 5; //5 = proyecto
        //     let datoHistorico = {
        //         'user_nombre': me.miusuario.nombres,
        //         'user_apellido': me.miusuario.apellidos,
        //         'user_email': me.miusuario.email,
        //         'user_cedula': me.miusuario.cedula,
        //         'recurso_accion': 'crear',
        //         'recurso_tipo':'proyecto',
        //         'recurso_nombre': me.proyectos.nombre,
        //         'recurso_detalle': '',
        //     }
        //     // console.log(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo,datoHistorico)
        //     me.historicoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico);

        //     me.asignaturaSelect.push(me.tmp_asignaturaSelect) //agregar la asignatura del docente, del libro seleccionado, para el registro de este proyecto
        //     axios.post('https://foro.prolipadigital.com.ec/proyectos', {
        //             'nombre': me.proyectos.nombre,
        //             'descripcion': me.proyectos.descripcion,
        //             'archivo': me.proyectos.archivo,
        //             'archivodocente': me.proyectos.archivodocente,
        //             'fileIntroduccion': me.proyectos.fileIntroduccion,
        //             'fileTarea': me.proyectos.fileTarea,
        //             'fileProceso': me.proyectos.fileProceso,
        //             'fileRecurso': me.proyectos.fileRecurso,
        //             'fileEvaluacion': me.proyectos.fileEvaluacion,
        //             'fileConclusion': me.proyectos.fileConclusion,
        //             'idusuario': me.miusuario.idusuario,
        //             'asignatura': {
        //                 'user_nombre': me.miusuario.nombres,
        //                 'user_apellido': me.miusuario.apellidos,
        //                 'user_email': me.miusuario.email,
        //                 'user_institucion': me.miusuario.institucion_idInstitucion,
        //                 'name_usuario': me.miusuario.name_usuario,
        //                 'cedula': me.miusuario.cedula,
        //                 'idusuario': me.miusuario.idusuario,
        //                 'grupo_usuario': me.miusuario.id_group,
        //                 'nombreasignatura': me.asignaturaSelect[0].label,
        //                 'idasignatura': me.asignaturaSelect[0].id,
        //                 'tipoasignatura': me.asignaturaSelect[0].tipo_asignatura,
        //             },
        //             'introduccion': me.proyectos.introduccion,
        //             'tareas': me.proyectos.tareas,
        //             'proceso': me.proyectos.proceso,
        //             'recursos': me.proyectos.recursos,
        //             'evaluacion': me.proyectos.evaluacion,
        //             'conclusiones': me.proyectos.conclusiones,
        //             'creditos': me.proyectos.creditos,
        //             'estado': true,
        //             'grupo_usuario': String(me.grupo_usuario),
        //         })
        //         .then(res => {
        //             me.idWQ = res.data.id
        //             // console.log(me.asignaturaSelect)
        //             for (let index = 0; index < me.asignaturaSelect.length; index++) {
        //                 axios.post('https://foro.prolipadigital.com.ec/proyectos-asignaturas', {
        //                         'idproyecto': me.idWQ,
        //                         'idasignatura': me.asignaturaSelect[index].id,
        //                         'estado': true,
        //                         'datos': {
        //                             'user_nombre': me.miusuario.nombres,
        //                             'user_apellido': me.miusuario.apellidos,
        //                             'user_email': me.miusuario.email,
        //                             'user_institucion': me.miusuario.institucion_idInstitucion,
        //                             'name_usuario': me.miusuario.name_usuario,
        //                             'cedula': me.miusuario.cedula,
        //                             'idusuario': me.miusuario.idusuario,
        //                             'grupo_usuario': me.miusuario.id_group,
        //                             'nombreasignatura': me.asignaturaSelect[index].label,
        //                             'idasignatura': me.asignaturaSelect[index].id,
        //                             'tipoasignatura': me.asignaturaSelect[index].tipo_asignatura,
        //                         },
        //                     })
        //                     .then(response => {
        //                         me.proyectos.proyectos_asignaturas.push(response.data.id);
        //                         // console.log(me.id_asignats)
        //                         // me.editaProyectosAsignaturas();
        //                         axios.put('https://foro.prolipadigital.com.ec/proyectos/' + me.idWQ, {
        //                                 'proyectos_asignaturas': me.proyectos.proyectos_asignaturas
        //                             })
        //                             .then(respp => {
        //                                 console.log('editando proyecto, con proyectos asignaturas')
        //                                 // console.log(respp)
        //                                 me.$vs.loading.close()
        //                             })
        //                             .catch(error => {
        //                                 console.log(' no se edito el proyecto con las asignaturas ')
        //                                 me.$vs.loading.close()
        //                             })

        //                     })
        //                     .catch(error => {
        //                         console.log('no se registro las asignaturas ' + error)
        //                     })
        //             }
        //             me.$vs.notify({
        //                 text: 'Proyecto guardado correctamente ',
        //                 color: 'success',
        //                 iconPack: 'feather',
        //                 icon: 'icon-alert-triangle'
        //             })
        //             me.$vs.loading.close()
        //             me.volver()
        //         })
        //         .catch(error => {
        //             console.log(error)
        //             me.$vs.notify({
        //                 text: 'Error al guardar el proyecto ',
        //                 color: 'danger',
        //                 iconPack: 'feather',
        //                 icon: 'icon-alert-triangle'
        //             })
        //             me.$vs.loading.close()
        //         })
        // },
        // editaWQ() {
        //     let me = this;
        //     axios.put('https://foro.prolipadigital.com.ec/proyectos/' + me.webQ.id, {
        //             'nombre': me.proyectos.nombre,
        //             'descripcion': me.proyectos.descripcion,
        //             'archivo': me.proyectos.archivo,
        //             'archivodocente': me.proyectos.archivodocente,
        //             'fileIntroduccion': me.proyectos.fileIntroduccion,
        //             'fileTarea': me.proyectos.fileTarea,
        //             'fileProceso': me.proyectos.fileProceso,
        //             'fileRecurso': me.proyectos.fileRecurso,
        //             'fileEvaluacion': me.proyectos.fileEvaluacion,
        //             'fileConclusion': me.proyectos.fileConclusion,
        //             'idusuario': me.proyectos.idusuario,
        //             'asignatura': {
        //                 'user_nombre': me.miusuario.nombres,
        //                 'user_apellido': me.miusuario.apellidos,
        //                 'user_email': me.miusuario.email,
        //                 'user_institucion': me.miusuario.institucion_idInstitucion,
        //                 'name_usuario': me.miusuario.name_usuario,
        //                 'cedula': me.miusuario.cedula,
        //                 'idusuario': me.miusuario.idusuario,
        //                 'grupo_usuario': me.miusuario.id_group,
        //                 'nombreasignatura': me.proyectos.proyectos_asignaturas[0].label,
        //                 'idasignatura': me.proyectos.proyectos_asignaturas[0].id,
        //                 'tipoasignatura': me.proyectos.proyectos_asignaturas[0].tipo_asignatura,
        //             },
        //             'introduccion': me.proyectos.introduccion,
        //             'tareas': me.proyectos.tareas,
        //             'proceso': me.proyectos.proceso,
        //             'recursos': me.proyectos.recursos,
        //             'evaluacion': me.proyectos.evaluacion,
        //             'conclusiones': me.proyectos.conclusiones,
        //             'creditos': me.proyectos.creditos,
        //             'estado': true,
        //             'grupo_usuario': String(me.grupo_usuario),
        //         })
        //         .then(res => {
        //             if (me.asignaturaSelect != '') {
        //                 for (let index = 0; index < me.asignaturaSelect.length; index++) {
        //                     axios.post('https://foro.prolipadigital.com.ec/proyectos-asignaturas', {
        //                             'idproyecto': me.webQ.id,
        //                             'idasignatura': me.asignaturaSelect[index].id,
        //                             'estado': true,
        //                             'datos': {
        //                                 'user_nombre': me.miusuario.nombres,
        //                                 'user_apellido': me.miusuario.apellidos,
        //                                 'user_email': me.miusuario.email,
        //                                 'user_institucion': me.miusuario.institucion_idInstitucion,
        //                                 'name_usuario': me.miusuario.name_usuario,
        //                                 'cedula': me.miusuario.cedula,
        //                                 'idusuario': me.miusuario.idusuario,
        //                                 'grupo_usuario': me.miusuario.id_group,
        //                                 'nombreasignatura': me.asignaturaSelect[index].label,
        //                                 'idasignatura': me.asignaturaSelect[index].id,
        //                                 'tipoasignatura': me.asignaturaSelect[index].tipo_asignatura,
        //                             },
        //                         })
        //                         .then(response => {
        //                             // me.id_asignats.push(response.data.id);
        //                             me.proyectos.proyectos_asignaturas.push(response.data.id);
        //                             // console.log(me.proyectos.proyectos_asignaturas)
        //                             // me.editaProyectosAsignaturas();
        //                             axios.put('https://foro.prolipadigital.com.ec/proyectos/' + me.webQ.id, {
        //                                     'proyectos_asignaturas': me.proyectos.proyectos_asignaturas
        //                                 })
        //                                 .then(respp => {
        //                                     console.log('editando proyecto, con proyectos asignaturas')
        //                                     // console.log(respp)
        //                                     me.$vs.loading.close()
        //                                 })
        //                                 .catch(error => {
        //                                     console.log(' no se edito el proyecto con las asignaturas ')
        //                                     me.$vs.loading.close()
        //                                 })

        //                         })
        //                         .catch(error => {
        //                             console.log('no se registro la asignaturas ' + error)
        //                         })
        //                 }
        //             }
        //             me.$vs.notify({
        //                 text: 'Proyecto editado correctamente ',
        //                 color: 'success',
        //                 iconPack: 'feather',
        //                 icon: 'icon-check'
        //             })
        //             me.$vs.loading.close()
        //             me.volver();
        //         })
        //         .catch(error => {
        //             console.log(error)
        //             me.$vs.notify({
        //                 text: 'Error al guardar el proyecto ',
        //                 color: 'danger',
        //                 iconPack: 'feather',
        //                 icon: 'icon-alert-triangle'
        //             })
        //             me.$vs.loading.close()
        //         })
        // },
        volver(guardado) {
            let me = this;
            if (me.edita) {
                localStorage.removeItem('webq')
                localStorage.removeItem('edita')
            }
            if (me.enModal) {
                me.$emit('cerrar', guardado === true)
                return
            }
            me.$router.go(-1);
        },
       descargaArchivo(item) {
            // console.log(item)
            let me = this;
            let h_idinstitucion = me.miusuario.institucion_idInstitucion;
            let h_idusuario = me.miusuario.idusuario;
            let h_idgrupo = me.miusuario.id_group;
            let h_idasignatura = me.proyectos.asignaturas[0].asignatura_id;
            let h_nombreasignatura = me.proyectos.asignaturas[0].nombreasignatura;
            let h_recursotipo = 5; //5 = proyecto
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'descargar',
                'recurso_tipo': 'proyecto',
                'recurso_nombre': me.proyectos.nombre,
                'recurso_detalle': item.archivo,
            }
            // console.log(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico)
            me.historicoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico);
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
            if (this.grupo_usuario == 9) {
                this.$vs.notify({
                    text: 'El archivo no esta disponible en la version DEMO',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return
            }
            let url2 = this.$data_url+'archivos/proyectos/'+item.url
            window.open(url2) 
            // this.$vs.loading();
            // axios({
            //         url: this.$server_url+'proyectoImagen/' + item.url,
            //         method: 'GET',
            //         responseType: 'blob',
            //     })
            //     .then((response) => {
            //         var fileURL = window.URL.createObjectURL(new Blob([response.data]));
            //         var fileLink = document.createElement('a');

            //         fileLink.href = fileURL;
            //         fileLink.setAttribute('download', item.archivo);
            //         // fileLink.setAttribute('download', item.archivo + item.ext);
            //         document.body.appendChild(fileLink);

            //         fileLink.click();
            //         this.$vs.notify({
            //             time: 6000,
            //             text: 'El archivo se esta descargando',
            //             color: 'success',
            //             iconPack: 'feather',
            //             icon: 'icon-check'
            //         })
            //         this.$vs.loading.close();
            //     })
            //     .catch(error => {
            //         this.$vs.notify({
            //             text: 'Error en la descarga del archivo',
            //             color: 'warning',
            //             iconPack: 'feather',
            //             icon: 'icon-alert-triangle'
            //         })
            //         this.$vs.loading.close();
            //     })
        },
         openConfirmEliminar(item, tipo_elim) {
            let me = this;
            me.file_eliminar = item
            me.tipo_eliminar = tipo_elim; //1-> archivo docente. 2-> archivo estudiante
            // console.log(me.file_eliminar)
            // return
            me.$vs.dialog({
                type: 'confirm',
                color: 'danger',
                title: 'Confirmar',
                text: 'Este archivo será eliminado, para cargar el nuevo archivo.',
                acceptText: 'Aceptar',
                cancelText: 'Cancelar',
                accept: me.eliminarArchivo
            })
        },
        eliminarArchivo() {
            let me = this;
            // console.log(me.archivo)
            me.$vs.loading()
            let h_idinstitucion = me.miusuario.institucion_idInstitucion;
            let h_idusuario = me.miusuario.idusuario;
            let h_idgrupo = me.miusuario.id_group;
            let h_idasignatura = me.proyectos.asignaturas[0].asignatura_id;
            let h_nombreasignatura = me.proyectos.asignaturas[0].nombreasignatura;
            let h_recursotipo = 5; //5 = proyecto
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'eliminar',
                'recurso_tipo': 'proyecto',
                'recurso_nombre': me.proyectos.nombre,
                'recurso_detalle': me.file_eliminar.archivo,
            }
            // console.log(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico)
            me.historicoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico);
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
            // axios.delete("https://foro.prolipadigital.com.ec/upload/files/" + me.file_eliminar.id)
            axios.get(this.$data_url+'api/proyectos/file/eliminar?id='+me.file_eliminar.id)
                .then(function (res) {
                    if (me.tipo_eliminar == 2) { //elimina archivo del estudiante
                        me.porcentaje = 0;
                        me.pesoArchivo = 0;
                        me.proyectos.fileEstudiante = '';
                        me.file = '';
                        window.$("#file").val('');
                    }
                    if (me.tipo_eliminar == 1) { //elimina archivo del docente
                        me.porcentaje1 = 0;
                        me.pesoArchivo1 = 0;
                        me.proyectos.fileDocentes ='' 
                        me.file1 = '';
                        window.$("#file1").val('');
                    }
                    if (me.tipo_eliminar == 3) { //elimina archivo INTRODUCCION
                        me.porcentajeI = 0;
                        me.pesoArchivoI = 0;
                        me.proyectos.fileIntroduccion = '';
                        me.fileI = '';
                        window.$("#fileI").val('');
                    }
                    if (me.tipo_eliminar == 4) { //elimina archivo TAREA
                        me.porcentajeT = 0;
                        me.pesoArchivoT = 0;
                        me.proyectos.fileTarea = '';
                        me.fileT = '';
                        window.$("#fileT").val('');
                    }
                    if (me.tipo_eliminar == 5) { //elimina archivo PROCESO
                        me.porcentajeP = 0;
                        me.pesoArchivoP = 0;
                        me.proyectos.fileProceso = '';
                        me.fileP = '';
                        window.$("#fileP").val('');
                    }
                    if (me.tipo_eliminar == 6) { //elimina archivo RECURSO
                        me.porcentajeR = 0;
                        me.pesoArchivoR = 0;
                        me.proyectos.fileRecurso = '';
                        me.fileR = '';
                        window.$("#fileR").val('');
                    }
                    if (me.tipo_eliminar == 7) { //elimina archivo EVALUACION
                        me.porcentajeE = 0;
                        me.pesoArchivoE = 0;
                        me.proyectos.fileEvaluacion = '';
                        me.fileE = '';
                        window.$("#fileE").val('');
                    }
                    if (me.tipo_eliminar == 8) { //elimina archivo CONCLUSION
                        me.porcentajeC = 0;
                        me.pesoArchivoC = 0;
                        me.proyectos.fileConclusion = '';
                        me.fileC = '';
                        window.$("#fileC").val('');
                    }
                    me.$vs.notify({
                        text: 'Archivo eliminado correctamente.',
                        color: 'success',
                        iconPack: 'feather',
                        icon: 'icon-check'
                    })
                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    me.$vs.notify({
                        text: 'No se eliminó el archivo',
                        color: 'warning',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    })
                    me.$vs.loading.close()
                })
        },
        quitarAignaturaAsignada(item) {
            let me = this;
            // console.log(item)
            me.asignat_eliminar = item
            // me.getProyectosAsignaturas();
            if (me.proyectos.asignaturas.length == 1) {
                me.$vs.notify({
                    text: 'Este proyecto debe pertenecer a almenos una asignatura',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return
            }
            me.$vs.dialog({
                type: 'confirm',
                color: 'danger',
                title: 'Confirmar',
                text: 'Este proyecto no se mostrará en ' + item.nombreasignatura,
                acceptText: 'Aceptar',
                cancelText: 'Cancelar',
                accept: me.quitarAsignacion
            })
        },
        quitarAsignacion() {
            let me = this;
            me.$vs.loading()
            this.$http.delete(this.$server_url+'proyectos/'+ me.asignat_eliminar.pasignatura_id)
            // axios.delete('https://foro.prolipadigital.com.ec/proyectos-asignaturas/' + me.asignat_eliminar.id)
                .then(res => {
                    me.$vs.loading.close()
                    // me.getProyectosAsignaturas();
                    me.$vs.notify({
                        text: 'El proyecto no se mostrará en la asignatura seleccionada',
                        color: 'success',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    })
                    me.getProyecto()
                })
                .catch(error => {
                    me.$vs.loading.close()
                    console.log(error)
                })
        },
        // getProyectosAsignaturas() {
        //     let me = this;
        //     axios.get('https://foro.prolipadigital.com.ec/proyectos-asignaturas?idproyecto=' + me.webQ.id)
        //         .then(res => {
        //             me.proyectos.proyectos_asignaturas = res.data
        //             // console.log(me.proyectos.proyectos_asignaturas)
        //         })
        //         .catch(error => {
        //             console.log(error)
        //         })
        // },
        visualizar(item) { 
            let me = this;
            let h_idinstitucion = me.miusuario.institucion_idInstitucion;
            let h_idusuario = me.miusuario.idusuario;
            let h_idgrupo = me.miusuario.id_group;
            let h_idasignatura = me.proyectos.asignaturas[0].asignatura_id;
            let h_nombreasignatura = me.proyectos.asignaturas[0].nombreasignatura;
            let h_recursotipo = 5; //5 = proyecto
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'ver',
                'recurso_tipo': 'proyecto',
                'recurso_nombre': me.proyectos.nombre,
                'recurso_detalle': item.archivo,
            }
            // console.log(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico)
            me.historicoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico);
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
            if (item.url.substr(-3) == "pdf" || item.url.substr(-3) == "png" || item.url.substr(-3) == "jpg" || item.url.substr(-3) == "PNG") {
                window.open(this.$data_url+'archivos/proyectos/' + item.url, '_blank');
            } else if ( item.url.substr(-3) == "doc" || item.url.substr(-3) == "ocx" || item.url.substr(-3) == "xls" || item.url.substr(-3) == "lsx" ) {
                window.open('https://view.officeapps.live.com/op/embed.aspx?src='+this.$data_url+'archivos/proyectos/' + item.url, '_blank');
            }
            // if (archivo == "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
            //     window.open('https://view.officeapps.live.com/op/embed.aspx?src=https://foro.prolipadigital.com.ec' + item.url)
            // }
            // if (archivo= "application/pdf") {
            //     if (item.height != null && item.width != null) {
            //         //si tiene alto y ancho, es una imagen
            //         window.open('https://foro.prolipadigital.com.ec' + item.url);
            //     } else {
            //         window.open('https://docs.google.com/viewer?url=https://foro.prolipadigital.com.ec' + item.url);
            //     }
            // }
        },
    }
}
</script>

<style>
.alto {
    height: 360px;
    display: inline-block;
}

.fade-in {
    opacity: 1;
    animation-name: fadeInOpacity;
    animation-iteration-count: 1;
    animation-timing-function: ease-in;
    animation-duration: 0.5s;
}

@keyframes fadeInOpacity {
    0% {
        opacity: 0;
    }

    100% {
        opacity: 1;
    }
}

.text-danger {
    font-size: 11px;
}

.borde-unidad {
    border: 1px dashed #ccc;
    /* display: inline-block; */
    padding: 6px;
    cursor: pointer;
}
/* ==== modo oscuro (generado) ==== */
body.theme-dark .borde-unidad { border: 1px dashed #414561; }
/* ==== fin modo oscuro ==== */
</style>

<style scoped>
.pc { color: #0f172a; }
.pc-tabs { display: flex; gap: 4px; margin-bottom: 18px; overflow-x: auto; overflow-y: hidden; border-bottom: 1px solid #e2e8f0; }
/* sin barra de desplazamiento visible (se sigue pudiendo deslizar) */
.pc-tabs { scrollbar-width: none; -ms-overflow-style: none; }
.pc-tabs::-webkit-scrollbar { display: none; }
.pc-tab { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; margin-bottom: -1px; padding: 10px 16px; font-size: 0.9rem; font-weight: 500; color: #64748b; background: none; border: 0; border-bottom: 2px solid transparent; cursor: pointer; transition: color 0.15s ease, border-color 0.15s ease; }
.pc-tab:hover { color: #0f172a; }
.pc-tab-activa { color: #0369a1; border-bottom-color: #0284c7; font-weight: 600; }
.pc-panel { display: flex; flex-direction: column; gap: 14px; }
.pc-tarjeta { display: flex; flex-direction: column; gap: 14px; min-width: 0; padding: 18px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.pc-titulo { margin: 0; font-size: 1.05rem; font-weight: 600; color: #0f172a; }
.pc-grid { display: grid; grid-template-columns: 1fr; gap: 14px; }
.pc-campo { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.pc-label { font-size: 0.8rem; font-weight: 600; color: #475569; }
.pc-input { width: 100%; height: 40px; padding: 9px 12px; font-family: inherit; font-size: 0.9rem; color: #0f172a; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; outline: none; transition: border-color 0.15s ease, box-shadow 0.15s ease; }
.pc-input::placeholder { color: #94a3b8; }
.pc-input:focus { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.pc-input-bloqueado { color: #64748b; background: #f1f5f9; cursor: not-allowed; }
.pc-input-error { border-color: #ef4444; }
.pc-textarea { height: auto; min-height: 84px; resize: vertical; line-height: 1.45; }
.pc-error { font-size: 0.78rem; color: #dc2626; }
.pc-ayuda { font-size: 0.75rem; color: #94a3b8; }
.pc-archivo { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 8px 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; }
.pc-archivo-ico { display: grid; place-items: center; flex-shrink: 0; width: 30px; height: 30px; color: #0369a1; background: #f0f9ff; border-radius: 8px; }
.pc-archivo-nom { flex: 1; min-width: 120px; font-size: 0.85rem; font-weight: 500; color: #334155; word-break: break-all; }
.pc-subida { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; padding: 14px; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 12px; }
.pc-file { max-width: 100%; font-family: inherit; font-size: 0.85rem; color: #475569; }
.pc-progreso { position: relative; width: 100%; height: 22px; overflow: hidden; background: #e2e8f0; border-radius: 999px; }
.pc-progreso-barra { position: absolute; inset: 0 auto 0 0; background: #10b981; transition: width 0.2s ease; }
.pc-progreso-txt { position: relative; display: block; text-align: center; font-size: 0.75rem; font-weight: 600; line-height: 22px; color: #fff; }
.pc-asignadas { display: flex; flex-direction: column; gap: 6px; margin: 0; padding: 0; list-style: none; }
.pc-asignada { display: flex; align-items: center; gap: 10px; padding: 8px 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; }
.pc-asignada-ico { display: grid; place-items: center; flex-shrink: 0; width: 26px; height: 26px; color: #047857; background: #ecfdf5; border-radius: 999px; }
.pc-asignada-nom { flex: 1; min-width: 0; font-size: 0.875rem; color: #1e293b; }
.pc-icono-btn { display: grid; place-items: center; flex-shrink: 0; width: 32px; height: 32px; color: #475569; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; cursor: pointer; }
.pc-icono-btn:hover { color: #0369a1; border-color: #7dd3fc; background: #f0f9ff; }
.pc-icono-btn-peligro:hover { color: #dc2626; border-color: #fecaca; background: #fef2f2; }
.pc-btn { display: inline-flex; align-items: center; gap: 6px; padding: 9px 16px; font-family: inherit; font-size: 0.875rem; font-weight: 500; border: 1px solid transparent; border-radius: 10px; cursor: pointer; transition: background 0.15s ease, border-color 0.15s ease; }
.pc-btn-pri { color: #fff; background: #0284c7; }
.pc-btn-pri:hover { background: #0369a1; }
.pc-btn-sec { color: #475569; background: #fff; border-color: #cbd5e1; }
.pc-btn-sec:hover { background: #f8fafc; }
.pc-btn-peligro { padding: 6px 12px; font-size: 0.8rem; color: #dc2626; background: #fff; border-color: #fecaca; }
.pc-btn-peligro:hover { background: #fef2f2; }
.pc.pc-modal { margin-bottom: 0; }
.pc-modal .pc-acciones { position: sticky; bottom: 0; z-index: 3; margin: 12px 0 0; padding: 12px 0 14px; background: #fff; }
.pc-acciones { display: flex; justify-content: flex-end; gap: 8px; margin: 18px 0 72px; padding-top: 16px; border-top: 1px solid #e2e8f0; }
@media (min-width: 768px) { .pc-grid { grid-template-columns: repeat(2, 1fr); } .pc-campo-ancho { grid-column: 1 / -1; } }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .pc { color: #ebeefd; }
body.theme-dark .pc-tabs { border-bottom: 1px solid #414561; }
body.theme-dark .pc-tab { color: #c2c6dc; }
body.theme-dark .pc-tab:hover { color: #ebeefd; }
body.theme-dark .pc-tab-activa { color: hsl(201,75%,74%); }
body.theme-dark .pc-tarjeta { background: #171e49; border: 1px solid #414561; }
body.theme-dark .pc-titulo { color: #ebeefd; }
body.theme-dark .pc-label { color: #c2c6dc; }
body.theme-dark .pc-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .pc-input::placeholder { color: #9aa3c7; }
body.theme-dark .pc-input-bloqueado { color: #c2c6dc; background: #222a5c; }
body.theme-dark .pc-error { color: hsl(0,75%,74%); }
body.theme-dark .pc-ayuda { color: #9aa3c7; }
body.theme-dark .pc-archivo { background: #1b2252; border: 1px solid #414561; }
body.theme-dark .pc-archivo-ico { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); }
body.theme-dark .pc-archivo-nom { color: #ebeefd; }
body.theme-dark .pc-subida { background: #1b2252; border: 1px dashed #414561; }
body.theme-dark .pc-file { color: #c2c6dc; }
body.theme-dark .pc-progreso { background: #222a5c; }
body.theme-dark .pc-asignada { background: #1b2252; border: 1px solid #414561; }
body.theme-dark .pc-asignada-ico { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); }
body.theme-dark .pc-asignada-nom { color: #ebeefd; }
body.theme-dark .pc-icono-btn { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .pc-icono-btn:hover { color: hsl(201,75%,74%); border-color: hsla(199,70%,60%,.45); background: hsla(204,100%,60%,.16); }
body.theme-dark .pc-icono-btn-peligro:hover { color: hsl(0,75%,74%); border-color: hsla(0,70%,60%,.45); background: hsla(0,86%,60%,.16); }
body.theme-dark .pc-btn-sec { color: #c2c6dc; background: #171e49; border-color: #414561; }
body.theme-dark .pc-btn-sec:hover { background: #1b2252; }
body.theme-dark .pc-btn-peligro { color: hsl(0,75%,74%); background: #171e49; border-color: hsla(0,70%,60%,.45); }
body.theme-dark .pc-btn-peligro:hover { background: hsla(0,86%,60%,.16); }
body.theme-dark .pc-modal .pc-acciones { background: #171e49; }
body.theme-dark .pc-acciones { border-top: 1px solid #414561; }
/* ==== fin modo oscuro ==== */
</style>

<style>
/* Editor de texto y selector de asignaturas (internos de librerías) */
.pc .pc-editor { display: block; width: 100%; }
.pc .pc-editor .ql-toolbar.ql-snow { border-color: #cbd5e1; border-radius: 10px 10px 0 0; background: #f8fafc; }
.pc .pc-editor .ql-container.ql-snow { height: 320px; border-color: #cbd5e1; border-radius: 0 0 10px 10px; font-family: inherit; font-size: 0.95rem; }
.pc .pc-select .vs__dropdown-toggle { min-height: 40px; border: 1px solid #cbd5e1; border-radius: 10px; }
.pc .pc-select .vs__selected { margin: 3px 4px; color: #0369a1; background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 999px; }
.pc .pc-select .vs--open .vs__dropdown-toggle { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
body.theme-dark .pc-modal .pc-acciones { background: #171e49; }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .pc .pc-editor .ql-toolbar.ql-snow { border-color: #414561; background: #1b2252; }
body.theme-dark .pc .pc-editor .ql-container.ql-snow { border-color: #414561; }
body.theme-dark .pc .pc-select .vs__dropdown-toggle { border: 1px solid #414561; }
body.theme-dark .pc .pc-select .vs__selected { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); border: 1px solid hsla(201,70%,60%,.45); }
/* ==== fin modo oscuro ==== */
</style>
