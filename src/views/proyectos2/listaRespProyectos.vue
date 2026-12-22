<template>
<div class="vx-col md:w-full w-full mb-base pl">
    <encabezado-curso titulo="Respuestas del proyecto" :subtitulo="proyectoNombre" icono="LayersIcon" color="violeta" regresar-a="/docente/proyectos2" />

    <!-- Buscador -->
    <div class="pl-barra">
        <span class="pl-cantidad">{{ filtradas.length }} {{ filtradas.length === 1 ? 'respuesta' : 'respuestas' }}</span>
        <div class="pl-buscar">
            <feather-icon icon="SearchIcon" svgClasses="w-4 h-4" class="pl-buscar-icono" />
            <input v-model="busqueda" type="search" class="pl-buscar-input" placeholder="Buscar estudiante…" aria-label="Buscar estudiante">
        </div>
    </div>

    <p v-if="!estudiantesProyectosRespuestas.length" class="pl-vacio">Todavía no hay estudiantes que hayan enviado este proyecto.</p>
    <p v-else-if="!filtradas.length" class="pl-vacio">No hay estudiantes que coincidan con la búsqueda.</p>
    <ul v-else class="pl-lista">
        <li v-for="item in visibles" :key="item.id" class="pl-tarjeta">
            <div class="pl-cab">
                <span class="pl-avatar">{{ inicial(item.estudiante) }}</span>
                <div class="pl-texto">
                    <h3 class="pl-nombre">{{ item.estudiante }}</h3>
                    <p class="pl-fecha">Última actualización: {{ fechaLarga(item.updated_at) }}</p>
                </div>
            </div>
            <div class="pl-nota-fila">
                <span class="pl-etiqueta">Calificación</span>
                <span v-if="item.calificacion !== null && item.calificacion !== '' && item.calificacion !== undefined" class="pl-nota">{{ item.calificacion }}</span>
                <span v-else class="pl-nota pl-nota-sin">Sin calificar</span>
            </div>
            <div class="pl-acciones">
                <button type="button" class="pl-btn pl-btn-sec" title="Ver proyecto enviado" @click="respuesta(item)"><feather-icon icon="EyeIcon" svgClasses="w-4 h-4" /> Ver proyecto</button>
                <button type="button" class="pl-btn pl-btn-pri" title="Calificar proyecto" @click="abrirModalcalificar(item)"><feather-icon icon="EditIcon" svgClasses="w-4 h-4" /> Calificar</button>
            </div>
        </li>
    </ul>

    <!-- Paginación -->
    <div v-if="totalPaginas > 1" class="pl-paginas">
        <button type="button" class="pl-pag" :disabled="pagina === 1" aria-label="Página anterior" @click="pagina--"><feather-icon icon="ChevronLeftIcon" svgClasses="w-4 h-4" /></button>
        <button v-for="p in totalPaginas" :key="p" type="button" class="pl-pag" :class="{ 'pl-pag-activa': p === pagina }" @click="pagina = p">{{ p }}</button>
        <button type="button" class="pl-pag" :disabled="pagina === totalPaginas" aria-label="Página siguiente" @click="pagina++"><feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" /></button>
    </div>

    <!-- Modal: proyecto resuelto -->
    <div v-if="modalRespuesta" class="pl-modal-fondo" @mousedown.self="modalRespuesta = false">
        <div class="pl-modal pl-modal-grande" role="dialog" aria-modal="true" aria-labelledby="pl-resp-titulo">
            <div class="pl-modal-cab">
                <div class="pl-modal-cab-texto">
                    <h3 id="pl-resp-titulo" class="pl-modal-titulo">Proyecto resuelto de {{ est_nombre }} {{ est_apellido }}</h3>
                    <p class="pl-modal-sub">{{ est_email }}</p>
                </div>
                <button type="button" class="pl-modal-x" aria-label="Cerrar" @click="modalRespuesta = false"><feather-icon icon="XIcon" svgClasses="w-5 h-5" /></button>
            </div>
            <div class="pl-tabs" role="tablist">
                <button v-for="t in pestanasResp" :key="t.valor" type="button" role="tab" class="pl-tab" :class="{ 'pl-tab-activa': valor === t.valor }" :aria-selected="String(valor === t.valor)" @click="valor = t.valor">{{ t.nombre }}</button>
            </div>
            <div class="pl-modal-cuerpo">
                <div v-if="archivoResp" class="pl-archivo">
                    <span class="pl-archivo-ico"><feather-icon icon="PaperclipIcon" svgClasses="w-4 h-4" /></span>
                    <span class="pl-archivo-nom">{{ nombreCorto(archivoResp) }}</span>
                    <button type="button" class="pl-icono-btn" title="Visualizar" aria-label="Visualizar" @click="visualizar(archivoResp)"><feather-icon icon="EyeIcon" svgClasses="w-4 h-4" /></button>
                    <button type="button" class="pl-icono-btn" title="Descargar" aria-label="Descargar" @click="descargaArchivo(archivoResp)"><feather-icon icon="DownloadIcon" svgClasses="w-4 h-4" /></button>
                </div>
                <div class="pl-contenido" v-html="contenidoResp"></div>
                <p v-if="!contenidoResp && !archivoResp" class="pl-vacio">El estudiante no escribió nada en esta sección.</p>
            </div>
            <div class="pl-modal-acciones">
                <button type="button" class="pl-btn pl-btn-sec" @click="modalRespuesta = false">Cerrar</button>
            </div>
        </div>
    </div>

    <!-- Modal: calificar -->
    <div v-if="modalCalificacion" class="pl-modal-fondo" @mousedown.self="modalCalificacion = false">
        <div class="pl-modal" role="dialog" aria-modal="true" aria-labelledby="pl-cal-titulo">
            <div class="pl-modal-cab">
                <div class="pl-modal-cab-texto">
                    <h3 id="pl-cal-titulo" class="pl-modal-titulo">Calificar a {{ est_nombre }} {{ est_apellido }}</h3>
                    <p class="pl-modal-sub">{{ est_email }}</p>
                </div>
                <button type="button" class="pl-modal-x" aria-label="Cerrar" @click="modalCalificacion = false"><feather-icon icon="XIcon" svgClasses="w-5 h-5" /></button>
            </div>
            <form class="pl-form" novalidate @submit.prevent="guardarCalificacion()">
                <div v-if="msj != ''" class="pl-form-error" role="alert">{{ msj }}</div>
                <div class="pl-campo">
                    <label class="pl-label" for="pl-nota">Puntaje del proyecto (0 a 100)</label>
                    <input id="pl-nota" class="pl-input" :class="{ 'pl-input-error': msj != '' }" type="number" min="0" max="100" v-model="calificacion" placeholder="Calificación">
                </div>
                <div class="pl-campo">
                    <label class="pl-label" for="pl-comentario">Comentario o sugerencia</label>
                    <textarea id="pl-comentario" class="pl-input pl-textarea" rows="4" v-model="comentario_profesor" placeholder="¿Desea agregar un comentario?"></textarea>
                </div>
                <div class="pl-modal-acciones">
                    <button type="button" class="pl-btn pl-btn-sec" @click="modalCalificacion = false">Cancelar</button>
                    <button type="submit" class="pl-btn pl-btn-pri">Guardar calificación</button>
                </div>
            </form>
        </div>
    </div>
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
    beforeDestroy() {
        document.removeEventListener('keydown', this.teclaEsc)
    },
    computed: {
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
        inicial(nombre) {
            return String(nombre || '?').trim().charAt(0).toUpperCase() || '?'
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

<style lang="css">
.caja-texto {
    border: 1px solid #ccc;
    padding: 8px;
    border-radius: 5px;
}

.vs-popup--close {
    display: block;
}

.borde-unidad {
    border: 1px dashed #ccc;
    /* display: inline-block; */
    padding: 6px;
    cursor: pointer;
}
/* ==== modo oscuro (generado) ==== */
body.theme-dark .caja-texto { border: 1px solid #414561; }
body.theme-dark .borde-unidad { border: 1px dashed #414561; }
/* ==== fin modo oscuro ==== */
</style>

<style scoped>
.pl { color: #0f172a; }
.pl-barra { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.pl-cantidad { font-size: 0.85rem; font-weight: 600; color: #64748b; }
.pl-buscar { position: relative; }
.pl-buscar .pl-buscar-icono { position: absolute !important; left: 12px; top: 50%; display: flex; color: #94a3b8; pointer-events: none; transform: translateY(-50%); }
.pl-buscar-input { width: 280px; max-width: 100%; height: 36px; padding: 6px 12px 6px 34px; font-family: inherit; font-size: 0.875rem; color: #0f172a; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; outline: none; }
.pl-buscar-input:focus { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.pl-vacio { margin: 0; padding: 28px 16px; text-align: center; font-size: 0.875rem; color: #64748b; border: 1px dashed #cbd5e1; border-radius: 12px; }
.pl-lista { display: grid; grid-template-columns: 1fr; gap: 14px; margin: 0; padding: 0; list-style: none; }
.pl-tarjeta { display: flex; flex-direction: column; gap: 12px; padding: 16px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.pl-cab { display: flex; align-items: center; gap: 12px; }
.pl-avatar { flex-shrink: 0; display: grid; place-items: center; width: 40px; height: 40px; font-size: 1rem; font-weight: 700; color: #0369a1; background: #f0f9ff; border-radius: 999px; }
.pl-texto { flex: 1; min-width: 0; }
.pl-nombre { margin: 0; font-size: 1rem; font-weight: 600; color: #0f172a; word-break: break-word; }
.pl-fecha { margin: 2px 0 0; font-size: 0.75rem; color: #94a3b8; }
.pl-nota-fila { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 12px; background: #f8fafc; border-radius: 10px; }
.pl-etiqueta { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #94a3b8; }
.pl-nota { padding: 2px 12px; font-size: 0.9rem; font-weight: 700; color: #047857; background: #ecfdf5; border-radius: 999px; }
.pl-nota-sin { font-size: 0.75rem; font-weight: 600; color: #64748b; background: #f1f5f9; }
.pl-acciones { display: flex; flex-wrap: wrap; gap: 8px; margin-top: auto; padding-top: 12px; border-top: 1px solid #f1f5f9; }
.pl-btn { display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px; font-family: inherit; font-size: 0.82rem; font-weight: 500; border: 1px solid transparent; border-radius: 10px; cursor: pointer; transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease; }
.pl-btn-pri { color: #fff; background: #0284c7; }
.pl-btn-pri:hover { background: #0369a1; }
.pl-btn-sec { color: #334155; background: #fff; border-color: #cbd5e1; }
.pl-btn-sec:hover { color: #0369a1; border-color: #7dd3fc; background: #f0f9ff; }
.pl-paginas { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-top: 18px; }
.pl-pag { display: grid; place-items: center; min-width: 34px; height: 34px; padding: 0 8px; font-size: 0.85rem; font-weight: 500; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; cursor: pointer; }
.pl-pag:hover:not(:disabled) { border-color: #7dd3fc; color: #0369a1; }
.pl-pag:disabled { opacity: 0.4; cursor: not-allowed; }
.pl-pag-activa, .pl-pag-activa:hover { color: #fff !important; background: #0284c7; border-color: #0284c7 !important; }
/* Modales */
.pl-modal-fondo { position: fixed; inset: 0; z-index: 100000; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(15, 23, 42, 0.5); }
.pl-modal { display: flex; flex-direction: column; width: 100%; max-width: 480px; max-height: calc(100vh - 32px); background: #fff; border-radius: 16px; box-shadow: 0 20px 50px rgba(15, 23, 42, 0.25); }
.pl-modal-grande { max-width: 860px; }
.pl-modal-cab { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 18px 24px 8px; }
.pl-modal-cab-texto { min-width: 0; }
.pl-modal-titulo { margin: 0; font-size: 1.1rem; font-weight: 600; color: #0f172a; }
.pl-modal-sub { margin: 2px 0 0; font-size: 0.8rem; color: #64748b; }
.pl-modal-x { display: grid; place-items: center; flex-shrink: 0; width: 32px; height: 32px; color: #64748b; background: none; border: 0; border-radius: 8px; cursor: pointer; }
.pl-modal-x:hover { background: #f1f5f9; color: #0f172a; }
.pl-modal-cuerpo { display: flex; flex-direction: column; gap: 12px; padding: 4px 24px 8px; overflow-y: auto; }
.pl-modal-acciones { display: flex; justify-content: flex-end; gap: 8px; padding: 12px 24px 20px; }
.pl-tabs { display: flex; gap: 4px; margin: 0 24px 12px; overflow-x: auto; overflow-y: hidden; border-bottom: 1px solid #e2e8f0; }
/* sin barra de desplazamiento visible (se sigue pudiendo deslizar) */
.pl-tabs { scrollbar-width: none; -ms-overflow-style: none; }
.pl-tabs::-webkit-scrollbar { display: none; }
.pl-tab { flex-shrink: 0; margin-bottom: -1px; padding: 8px 14px; font-size: 0.85rem; font-weight: 500; color: #64748b; background: none; border: 0; border-bottom: 2px solid transparent; cursor: pointer; }
.pl-tab:hover { color: #0f172a; }
.pl-tab-activa { color: #0369a1; border-bottom-color: #0284c7; font-weight: 600; }
.pl-archivo { display: flex; align-items: center; gap: 8px; padding: 8px 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; }
.pl-archivo-ico { display: grid; place-items: center; flex-shrink: 0; width: 30px; height: 30px; color: #0369a1; background: #f0f9ff; border-radius: 8px; }
.pl-archivo-nom { flex: 1; min-width: 0; font-size: 0.85rem; font-weight: 500; color: #334155; word-break: break-all; }
.pl-icono-btn { display: grid; place-items: center; flex-shrink: 0; width: 32px; height: 32px; color: #475569; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; cursor: pointer; }
.pl-icono-btn:hover { color: #0369a1; border-color: #7dd3fc; background: #f0f9ff; }
.pl-contenido { padding: 14px 16px; overflow-wrap: anywhere; font-size: 0.95rem; line-height: 1.6; color: #1e293b; border: 1px solid #e2e8f0; border-radius: 12px; }
.pl-contenido:empty { display: none; }
.pl-contenido img { max-width: 100%; height: auto; }
.pl-form { display: flex; flex-direction: column; gap: 14px; padding: 8px 24px 0; }
.pl-form-error { padding: 10px 12px; font-size: 0.85rem; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 10px; }
.pl-campo { display: flex; flex-direction: column; gap: 6px; }
.pl-label { font-size: 0.8rem; font-weight: 600; color: #475569; }
.pl-input { width: 100%; height: 40px; padding: 9px 12px; font-family: inherit; font-size: 0.9rem; color: #0f172a; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; outline: none; transition: border-color 0.15s ease, box-shadow 0.15s ease; }
.pl-input::placeholder { color: #94a3b8; }
.pl-input:focus { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.pl-input-error { border-color: #ef4444; }
.pl-textarea { height: auto; min-height: 90px; resize: vertical; line-height: 1.45; }
.pl-form .pl-modal-acciones { padding: 4px 0 20px; }
@media (min-width: 768px) { .pl-lista { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1536px) { .pl-lista { grid-template-columns: repeat(3, 1fr); } }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .pl { color: #ebeefd; }
body.theme-dark .pl-cantidad { color: #c2c6dc; }
body.theme-dark .pl-buscar .pl-buscar-icono { color: #9aa3c7; }
body.theme-dark .pl-buscar-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .pl-vacio { color: #c2c6dc; border: 1px dashed #414561; }
body.theme-dark .pl-tarjeta { background: #171e49; border: 1px solid #414561; }
body.theme-dark .pl-avatar { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); }
body.theme-dark .pl-nombre { color: #ebeefd; }
body.theme-dark .pl-fecha { color: #9aa3c7; }
body.theme-dark .pl-nota-fila { background: #1b2252; }
body.theme-dark .pl-etiqueta { color: #9aa3c7; }
body.theme-dark .pl-nota { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); }
body.theme-dark .pl-nota-sin { color: #c2c6dc; background: #222a5c; }
body.theme-dark .pl-acciones { border-top: 1px solid #414561; }
body.theme-dark .pl-btn-sec { color: #ebeefd; background: #171e49; border-color: #414561; }
body.theme-dark .pl-btn-sec:hover { color: hsl(201,75%,74%); border-color: hsla(199,70%,60%,.45); background: hsla(204,100%,60%,.16); }
body.theme-dark .pl-pag { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .pl-pag:hover:not(:disabled) { border-color: hsla(199,70%,60%,.45); color: hsl(201,75%,74%); }
body.theme-dark .pl-modal { background: #171e49; }
body.theme-dark .pl-modal-titulo { color: #ebeefd; }
body.theme-dark .pl-modal-sub { color: #c2c6dc; }
body.theme-dark .pl-modal-x { color: #c2c6dc; }
body.theme-dark .pl-modal-x:hover { background: #222a5c; color: #ebeefd; }
body.theme-dark .pl-tabs { border-bottom: 1px solid #414561; }
body.theme-dark .pl-tab { color: #c2c6dc; }
body.theme-dark .pl-tab:hover { color: #ebeefd; }
body.theme-dark .pl-tab-activa { color: hsl(201,75%,74%); }
body.theme-dark .pl-archivo { background: #1b2252; border: 1px solid #414561; }
body.theme-dark .pl-archivo-ico { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); }
body.theme-dark .pl-archivo-nom { color: #ebeefd; }
body.theme-dark .pl-icono-btn { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .pl-icono-btn:hover { color: hsl(201,75%,74%); border-color: hsla(199,70%,60%,.45); background: hsla(204,100%,60%,.16); }
body.theme-dark .pl-contenido { color: #ebeefd; border: 1px solid #414561; }
body.theme-dark .pl-form-error { color: hsl(0,75%,74%); background: hsla(0,86%,60%,.16); border: 1px solid hsla(0,70%,60%,.45); }
body.theme-dark .pl-label { color: #c2c6dc; }
body.theme-dark .pl-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .pl-input::placeholder { color: #9aa3c7; }
/* ==== fin modo oscuro ==== */
</style>

<style>
/* Contenido HTML del editor (viñetas, títulos, enlaces) */
.pl .pl-contenido ul { margin: 0.5em 0; padding-left: 1.5em; list-style: disc; }
.pl .pl-contenido ol { margin: 0.5em 0; padding-left: 1.5em; list-style: decimal; }
.pl .pl-contenido h1, .pl .pl-contenido h2, .pl .pl-contenido h3 { margin: 0.6em 0 0.3em; font-weight: 600; line-height: 1.25; }
.pl .pl-contenido h1 { font-size: 1.5rem; }
.pl .pl-contenido h2 { font-size: 1.25rem; }
.pl .pl-contenido h3 { font-size: 1.1rem; }
.pl .pl-contenido p { margin: 0.4em 0; }
.pl .pl-contenido a { color: #0284c7; text-decoration: underline; }
.pl .pl-contenido blockquote { margin: 0.6em 0; padding-left: 12px; color: #475569; border-left: 3px solid #cbd5e1; }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .pl .pl-contenido a { color: hsl(200,75%,74%); }
body.theme-dark .pl .pl-contenido blockquote { color: #c2c6dc; border-left: 3px solid #414561; }
/* ==== fin modo oscuro ==== */
</style>
