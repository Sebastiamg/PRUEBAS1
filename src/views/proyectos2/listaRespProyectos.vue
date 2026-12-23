<template>
<div class="vx-col md:w-full w-full mb-base pl">
    <encabezado-curso titulo="Respuestas del proyecto" :subtitulo="proyectoNombre" icono="LayersIcon" color="violeta" regresar-a="/docente/proyectos2" />

    <!-- Buscador -->
    <div class="pl-barra">
        <span class="pl-cantidad">{{ filtradas.length }} {{ filtradas.length === 1 ? 'respuesta' : 'respuestas' }}</span>
        <vs-input v-model="busqueda" class="pl-buscar" icon-pack="feather" icon="icon-search" placeholder="Buscar estudiante…" />
    </div>

    <vx-card v-if="!estudiantesProyectosRespuestas.length">
        <p class="pl-vacio">Todavía no hay estudiantes que hayan enviado este proyecto.</p>
    </vx-card>
    <vx-card v-else-if="!filtradas.length">
        <p class="pl-vacio">No hay estudiantes que coincidan con la búsqueda.</p>
    </vx-card>
    <div v-else class="pl-lista">
        <vx-card v-for="item in visibles" :key="item.id" class="pl-tarjeta">
            <div class="pl-tarjeta-in">
                <div class="pl-cab">
                    <vs-avatar color="primary" :text="item.estudiante" size="44px" class="flex-shrink-0" />
                    <div class="pl-texto">
                        <h5 class="pl-nombre">{{ item.estudiante }}</h5>
                        <p class="pl-fecha">Última actualización: {{ fechaLarga(item.updated_at) }}</p>
                    </div>
                </div>
                <div class="pl-nota-fila">
                    <span class="pl-etiqueta">Calificación</span>
                    <vs-chip v-if="item.calificacion !== null && item.calificacion !== '' && item.calificacion !== undefined" color="success">{{ item.calificacion }}</vs-chip>
                    <vs-chip v-else>Sin calificar</vs-chip>
                </div>
                <div class="pl-acciones">
                    <vs-button color="primary" type="border" icon-pack="feather" icon="icon-eye" title="Ver proyecto enviado" @click="respuesta(item)">Ver proyecto</vs-button>
                    <vs-button color="primary" type="filled" icon-pack="feather" icon="icon-edit" title="Calificar proyecto" @click="abrirModalcalificar(item)">Calificar</vs-button>
                </div>
            </div>
        </vx-card>
    </div>

    <!-- Paginación -->
    <vs-pagination v-if="totalPaginas > 1" class="pl-paginas" :total="totalPaginas" v-model="pagina" />

    <!-- Modal: proyecto resuelto -->
    <vs-popup class="pl-popup pl-popup-grande" :title="'Proyecto resuelto de ' + est_nombre + ' ' + est_apellido" :active.sync="modalRespuesta">
        <div v-if="modalRespuesta">
            <p class="pl-modal-sub">{{ est_email }}</p>
            <vs-tabs v-model="tabResp" color="primary" class="pl-tabs" alignment="left">
                <vs-tab v-for="t in pestanasResp" :key="t.valor" :label="t.nombre"></vs-tab>
            </vs-tabs>
            <div class="pl-modal-cuerpo">
                <div v-if="archivoResp" class="pl-archivo">
                    <feather-icon icon="PaperclipIcon" svgClasses="w-4 h-4" class="flex-shrink-0" />
                    <span class="pl-archivo-nom">{{ nombreCorto(archivoResp) }}</span>
                    <vs-button color="primary" type="border" icon-pack="feather" icon="icon-eye" title="Visualizar" aria-label="Visualizar" @click="visualizar(archivoResp)" />
                    <vs-button color="primary" type="border" icon-pack="feather" icon="icon-download" title="Descargar" aria-label="Descargar" @click="descargaArchivo(archivoResp)" />
                </div>
                <div class="pl-contenido" v-html="contenidoResp"></div>
                <p v-if="!contenidoResp && !archivoResp" class="pl-vacio">El estudiante no escribió nada en esta sección.</p>
            </div>
        </div>
        <div class="pl-modal-acciones">
            <vs-button color="primary" type="border" @click="modalRespuesta = false">Cerrar</vs-button>
        </div>
    </vs-popup>

    <!-- Modal: calificar -->
    <vs-popup class="pl-popup" :title="'Calificar a ' + est_nombre + ' ' + est_apellido" :active.sync="modalCalificacion">
        <div v-if="modalCalificacion" class="pl-form">
            <p class="pl-modal-sub">{{ est_email }}</p>
            <vs-alert v-if="msj != ''" :active="true" color="danger" icon-pack="feather" icon="icon-alert-triangle">{{ msj }}</vs-alert>
            <vs-input v-model="calificacion" class="w-full" type="number" min="0" max="100" label="Puntaje del proyecto (0 a 100)" placeholder="Calificación" :danger="msj != ''" @keyup.enter="guardarCalificacion()" />
            <vs-textarea v-model="comentario_profesor" class="w-full pl-textarea" rows="4" label="Comentario o sugerencia" placeholder="¿Desea agregar un comentario?" />
        </div>
        <div class="pl-modal-acciones">
            <vs-button color="primary" type="border" @click="modalCalificacion = false">Cancelar</vs-button>
            <vs-button color="primary" type="filled" @click="guardarCalificacion()">Guardar calificación</vs-button>
        </div>
    </vs-popup>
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
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
import {
    getIdFromUrl
} from "vue-youtube";
import VueYoutube from "vue-youtube";
Vue.use(VueYoutube);
Vue.use(axios);
export default {
    components: {
        EncabezadoCurso,
        quillEditor,
        flatPickr,
        'v-select': vSelect,
    },
    data() {
        return {
            long_name_file: 30, //cantidad maxima de caracteres a mostrar en el nombre del archivo
            busqueda: '',
            pagina: 1,
            porPagina: 12,
            modalCalificacion: false,
            calificacion: '',
            comentario_profesor: '',
            estudiantesProyectosRespuestas: [],
            modalRespuesta: false,
            itemProyecto: '',
            tmpProyecto: '',
            valor: 1,
            introduccion: '',
            tareas: '',
            proceso: '',
            recursos: '',
            evaluacion: '',
            conclusiones: '',
            est_nombre: '',
            est_apellido: '',
            est_email: '',
            msj: '',
            id_calificar: '',
            proyectoNombre: '',
            respueta_pry: {
                'introduccion': '',
                'tareas': '',
                'proceso': '',
                'recursos': '',
                'evaluacion': '',
                'conclusiones': '',
                'fileIntroduccion': '',
                'fileTarea': '',
                'fileProceso': '',
                'fileRecurso': '',
                'fileEvaluacion': '',
                'fileConclusion': '',
            },
        }
    },
    mounted() {
        let me = this;
        me.itemProyecto = JSON.parse(localStorage.getItem('proyecto_curso'))
        me.respueta_pry = JSON.parse(localStorage.getItem('proyecto_curso'))
        // console.log(me.respueta_pry)
        me.proyectoNombre = me.itemProyecto.nombre
        me.verRespuestas();
        document.addEventListener('keydown', me.teclaEsc)
    },
    // vs-popup se mueve a <body>: al salir de la pantalla se quita para que no quede abierto sobre la siguiente
    beforeDestroy() {
        document.removeEventListener('keydown', this.teclaEsc)
        this.$children.forEach(c => { if (c.$options.name === 'VsPopup' && c.$el && c.$el.parentNode) c.$el.parentNode.removeChild(c.$el) })
    },
    computed: {
        // sección abierta en el modal como número para vs-tabs (valor 1..6)
        tabResp: {
            get() { return this.valor - 1 },
            set(i) { this.valor = i + 1 },
        },
        filtradas() {
            const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
            const q = norm(this.busqueda).trim()
            return this.estudiantesProyectosRespuestas.filter(e => !q || norm(e.estudiante).indexOf(q) >= 0)
        },
        totalPaginas() {
            return Math.max(1, Math.ceil(this.filtradas.length / this.porPagina))
        },
        visibles() {
            return this.filtradas.slice((this.pagina - 1) * this.porPagina, this.pagina * this.porPagina)
        },
        pestanasResp() {
            return [
                { valor: 1, nombre: 'Introducción' },
                { valor: 2, nombre: 'Tareas' },
                { valor: 3, nombre: 'Proceso' },
                { valor: 4, nombre: 'Recursos' },
                { valor: 5, nombre: 'Evaluación' },
                { valor: 6, nombre: 'Conclusiones' },
            ]
        },
        // Archivo adjunto de la sección que se está viendo
        archivoResp() {
            const k = { 1: 'fileIntroduccion', 2: 'fileTarea', 3: 'fileProceso', 4: 'fileRecurso', 5: 'fileEvaluacion', 6: 'fileConclusion' }[this.valor]
            const a = k ? this.respueta_pry[k] : null
            return (a && a.length > 0) ? a[0] : null
        },
        // Texto de la sección que se está viendo
        contenidoResp() {
            const k = { 1: 'introduccion', 2: 'tareas', 3: 'proceso', 4: 'recursos', 5: 'evaluacion', 6: 'conclusiones' }[this.valor]
            return k ? this[k] : ''
        },
    },
    watch: {
        busqueda() { this.pagina = 1 },
        estudiantesProyectosRespuestas() { this.pagina = 1 },
    },
    methods: {
        teclaEsc(e) {
            if (e.key === 'Escape') { this.modalRespuesta = false; this.modalCalificacion = false }
        },
        // Nombre del archivo recortado si es muy largo
        nombreCorto(f) {
            if (f.archivo.length < this.long_name_file) return f.archivo
            if (f.archivo.length > (this.long_name_file + 4)) return f.archivo.substr(0, this.long_name_file) + ' .... ' + f.ext
            return f.archivo
        },
        verRespuestas() {
            let me = this;
            this.$http.get(this.$server_url+'proyectos?respuestas=yes&proyecto_id=' + me.itemProyecto.proyecto_id+'&curso_id='+ me.itemProyecto.curso)
            // axios.get('https://foro.prolipadigital.com.ec/respuestas-proyectos?idproyecto=' + me.itemProyecto.idproyecto + '&curso=' + me.itemProyecto.curso)
                .then(function (response) {
                    me.estudiantesProyectosRespuestas = response.data
                    // console.log(me.estudiantesProyectosRespuestas);
                    // me.modalEstudiantes = true;
                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    console.log(error + ' no se enlazo a la base a buscar proyectos asignados')
                    me.$vs.loading.close()
                })
        },
        
        respuesta(item) {
            let me = this;
            console.log(item)
            let getDatos = item
            let datos = item.files
            //files
            let fIntroduccion = []
            let fTarea        = []
            let fProceso      = []
            let fRecurso      = []
            let fEvaluacion   = []
            let fConclusion   = []
            fIntroduccion  =  datos.filter(p => p.tipo == 3)
            console.log('ff',fIntroduccion)
           
            fTarea         =  datos.filter(p => p.tipo == 4)
            fProceso       =  datos.filter(p => p.tipo == 5)
            fRecurso       =  datos.filter(p => p.tipo == 6)
            fEvaluacion    =  datos.filter(p => p.tipo == 7)
            fConclusion    =  datos.filter(p => p.tipo == 8)
            //descripcion
            me.respueta_pry.introduccion  = getDatos.introduccion
            me.respueta_pry.tareas = getDatos.tarea 
            me.respueta_pry.proceso = getDatos.proceso 
            me.respueta_pry.recursos = getDatos.recurso
            me.respueta_pry.evaluacion = getDatos.evaluacion
            me.respueta_pry.conclusiones = getDatos.conclusion 
            //FILES
            me.respueta_pry.fileIntroduccion  = fIntroduccion
            me.respueta_pry.fileTarea         = fTarea
            me.respueta_pry.fileProceso       = fProceso
            me.respueta_pry.fileRecurso       = fRecurso
            me.respueta_pry.fileEvaluacion    = fEvaluacion
            me.respueta_pry.fileConclusion    = fConclusion

            me.tmpProyecto = item;
            me.est_nombre = item.nombres
            me.est_apellido = item.apellidos
            me.est_email = item.email
            me.introduccion = item.introduccion;
            me.tareas = item.tarea;
            me.proceso = item.proceso;
            me.recursos = item.recurso;
            me.evaluacion = item.evaluacion;
            me.conclusiones = item.conclusion;
            me.modalRespuesta = true;
        },
        abrirModalcalificar(item) {
            let me = this;
            me.msj = '';
            // console.log(item)
            me.id_calificar = item.id;
            me.calificacion = item.calificacion;
            me.comentario_profesor = item.comentario_docente;
            me.est_nombre = item.nombres
            me.est_apellido = item.apellidos
            me.est_email = item.email
            me.modalCalificacion = true;
        },
        guardarCalificacion() {
            let me = this;
            me.msj = '';
            if (me.calificacion < 0) {
                me.msj = "Su puntaje no puede ser negativo, verifique por favor."
                // me.modalCalificacion = true;
                return
            }
            if (me.calificacion > 100) {
                me.msj = "Su puntaje esta es mayor a 100, verifique por favor."
                // me.modalCalificacion = true;
                return
            }
            me.$vs.loading()
            let formData = new FormData();
            formData.append('comentario_profesor', me.comentario_profesor)
            formData.append('calificacion',        me.calificacion)
            formData.append('guardarCalificacion', "yes")
            formData.append('id',                  me.id_calificar)
            this.$http.post(this.$server_url+'proyectos',formData)
            // axios.put('https://foro.prolipadigital.com.ec/respuestas-proyectos/' + me.id_calificar, {
            //         calificacion: me.calificacion,
            //         comentario_profesor: me.comentario_profesor
            //     })
                .then(function (response) {
                    me.modalCalificacion = false;
                    me.$vs.notify({
                        text: 'Calificación guardada correctamente',
                        color: 'success',
                        iconPack: 'feather',
                        icon: 'icon-check'
                    })
                    me.verRespuestas();
                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    console.log(error + ' no se enlazo a la base a buscar proyectos asignados')
                    me.$vs.loading.close()
                })
        },
        vaciar() {
            let me = this;
            me.nota = '';
            me.comentario = '';
        },
        notaValida() {
            return (this.nota.length > 0 && this.comentario.length >= 0)
        },
        visualizar(item) {
            // console.log(item)
            if (item.url.substr(-3) == "pdf" || item.url.substr(-3) == "png" || item.url.substr(-3) == "jpg" || item.url.substr(-3) == "PNG") {
                window.open(this.$data_url+'archivos/proyectos/' + item.url, '_blank');
            } else if ( item.url.substr(-3) == "doc" || item.url.substr(-3) == "ocx" || item.url.substr(-3) == "xls" || item.url.substr(-3) == "lsx" ) {
                window.open('https://view.officeapps.live.com/op/embed.aspx?src='+this.$data_url+'archivos/proyectos/' + item.url, '_blank');
            }
            // if (item.mime == "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
            //     window.open('https://view.officeapps.live.com/op/embed.aspx?src='+this.$data_url + item.url)
            // } else if (item.mime = "application/pdf") {
            //     if (item.height != null && item.width != null) {
            //         //si tiene alto y ancho, es una imagen
            //         window.open(+this.$data_url + item.url);
            //     } else {
            //         window.open('https://docs.google.com/viewer?url='+this.$data_url + item.url);
            //     }
            // } else {
            //     this.$vs.notify({
            //         text: 'El archivo no puede ser visualizado, por favor proceda con la descarga',
            //         color: 'warning',
            //         iconPack: 'feather',
            //         icon: 'icon-alert-triangle'
            //     })
            // }
        },
        descargaArchivo(item) {
            // console.log(item)
            if (this.grupo_usuario == 9) {
                this.$vs.notify({
                    text: 'El archivo no esta disponible en la version DEMO',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return
            }

            this.$vs.loading();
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
    }
}
</script>

<style>
/* la X de las ventanas siempre visible (otras pantallas antiguas la ocultan globalmente) */
.vs-popup--close {
    display: block;
}
</style>

<style scoped>
/* Solo acomodo; los controles son Vuexy */
.pl-barra { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.pl-cantidad { font-size: 0.85rem; font-weight: 600; opacity: 0.7; }
.pl-buscar { width: 280px; max-width: 100%; }
.pl-vacio { margin: 0; padding: 20px 8px; text-align: center; font-size: 0.875rem; opacity: 0.7; }
.pl-lista { display: grid; grid-template-columns: 1fr; gap: 14px; }
.pl-tarjeta { margin-bottom: 0; }
.pl-tarjeta-in { display: flex; flex-direction: column; gap: 12px; height: 100%; padding: 4px; }
.pl-cab { display: flex; align-items: center; gap: 12px; }
.pl-texto { flex: 1; min-width: 0; }
.pl-nombre { margin: 0; line-height: 1.3; word-break: break-word; }
.pl-fecha { margin: 2px 0 0; font-size: 0.75rem; opacity: 0.7; }
.pl-nota-fila { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.pl-etiqueta { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.6; }
.pl-acciones { display: flex; flex-wrap: wrap; gap: 8px; margin-top: auto; padding-top: 6px; }
.pl-acciones .vs-button { white-space: nowrap; }
.pl-paginas { margin-top: 18px; }
.pl { padding-bottom: 72px; }
/* Modales */
.pl-popup >>> .vs-popup { width: 480px; max-width: calc(100vw - 16px); }
.pl-popup-grande >>> .vs-popup { width: 860px; }
.pl-modal-sub { margin: 0 0 8px; font-size: 0.8rem; opacity: 0.7; }
.pl-tabs { margin-bottom: 12px; }
.pl-modal-cuerpo { display: flex; flex-direction: column; gap: 12px; }
.pl-modal-acciones { display: flex; justify-content: flex-end; gap: 8px; padding-top: 16px; }
.pl-archivo { display: flex; align-items: center; gap: 8px; padding: 8px 10px; border: 1px solid rgba(128, 128, 128, 0.25); border-radius: 6px; }
.pl-archivo-nom { flex: 1; min-width: 0; font-size: 0.85rem; font-weight: 500; word-break: break-all; }
.pl-contenido { padding: 14px 16px; overflow-wrap: anywhere; font-size: 0.95rem; line-height: 1.6; border: 1px solid rgba(128, 128, 128, 0.25); border-radius: 6px; }
.pl-contenido:empty { display: none; }
.pl-contenido img { max-width: 100%; height: auto; }
.pl-form { display: flex; flex-direction: column; gap: 14px; }
@media (min-width: 768px) { .pl-lista { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1536px) { .pl-lista { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 640px) { .pl-buscar { width: 100%; } }
</style>

<style>
/* Contenido HTML del editor (viñetas, títulos, enlaces) */
.pl-contenido ul { margin: 0.5em 0; padding-left: 1.5em; list-style: disc; }
.pl-contenido ol { margin: 0.5em 0; padding-left: 1.5em; list-style: decimal; }
.pl-contenido h1, .pl .pl-contenido h2, .pl .pl-contenido h3 { margin: 0.6em 0 0.3em; font-weight: 600; line-height: 1.25; }
.pl-contenido h1 { font-size: 1.5rem; }
.pl-contenido h2 { font-size: 1.25rem; }
.pl-contenido h3 { font-size: 1.1rem; }
.pl-contenido p { margin: 0.4em 0; }
.pl-contenido a { color: rgb(var(--vs-primary)); text-decoration: underline; }
.pl-contenido blockquote { margin: 0.6em 0; padding-left: 12px; opacity: 0.85; border-left: 3px solid rgba(128, 128, 128, 0.4); }
</style>
