<template>
    <div id="knowledge-base-category-page">
        <!------modal cargar asignaturas------->
        <vs-popup class="cu-popup" title="Cargar asignaturas" :active.sync="promptCargarAsig">
          <div v-if="promptCargarAsig">
            <vs-alert active="true" color="primary" icon-pack="feather" icon="icon-info">
                Estimado docente, con la finalidad de agregar en un futuro, más servicios que dispone la
                editorial, le solicitamos actualizar la asignatura en los cursos creados.
            </vs-alert>

            <div class="w-full mt-3 mb-4">
                <div class="vx-row w-full mt-6" v-if="cursos_sin_asignatura[currentx - 1]">
                    <div class="vx-col sm:w-1/3 w-full mb-2">
                        <b>Curso: </b>
                    </div>
                    <div class="vx-col sm:w-2/3 w-full mb-2">
                        {{ cursos_sin_asignatura[currentx - 1].nombre }}
                    </div>
                </div>

                <div class="vx-row w-full mt-6" v-if="cursos_sin_asignatura[currentx - 1]">
                    <div class="vx-col sm:w-1/3 w-full">
                        <b>Asignatura: </b>
                    </div>
                    <div class="vx-col sm:w-2/3 w-full">
                        <vx-input-group>
                            <v-select class="w-full" v-model="asignaturaSelected" :options="asignaturas"
                                :value="cursos_sin_asignatura[currentx - 1].id_asignatura" @input="guardarAsignatura()"
                                :dir="$vs.rtl ? 'rtl' : 'ltr'" />

                            <template slot="append">
                                <div class="append-text btn-addon">
                                    <vs-button color="primary" @click="otraActivo = true">Otra</vs-button>
                                </div>
                            </template>
                        </vx-input-group>
                    </div>
                </div>

                <vs-alert v-if="otraActivo === true" class="mt-4 mb-2" active="true" color="danger" icon-pack="feather" icon="icon-alert-triangle">
                    Antes de crear otra asignatura, verifique nuevamente en el listado de asignaturas que se encuentra
                    en la parte superior.<br>
                    Las asignaturas de Naturales, Sociales, Lengua, Matemática, Computación y ECA que ya pertenecen
                    a Prolipa serán eliminadas por un administrador.
                </vs-alert>
                <span v-if="otraActivo === true">Para mayor información, escríbanos a soporte@prolipa.com.ec</span>

                <div class="vx-row w-full mt-6 mb-8" v-if="otraActivo === true">
                    <div class="vx-col sm:w-2/3 w-full ml-auto">
                        Especifique: <br>
                        <vx-input-group>
                            <vs-input v-model="nombre_otra_asignatura" class="w-full"></vs-input>

                            <template slot="append">
                                <div class="append-text btn-addon">
                                    <vs-button color="primary" @click="crearOtraAsignatura()">Guardar</vs-button>
                                </div>
                            </template>
                        </vx-input-group>
                    </div>
                </div>
            </div>
            <div class="text-right mt-6">Este proceso no le tomará más de 2 minutos.</div>
          </div>
        </vs-popup>
        <!-------fin modal cargar asignaturas---------->
        <div v-if="listStudents == false">
        <encabezado-curso :titulo="libro_selected || 'Cursos'" subtitulo="Entra a un curso para ver sus evaluaciones. Comparte el código con tus estudiantes para que se unan." icono="UsersIcon" color="verde" regresar-a="/cursosevaluaciones">
            <vs-button color="primary" icon-pack="feather" icon="icon-plus" @click="nuevo_editar()">Agregar curso</vs-button>
        </encabezado-curso>

        <vx-card v-if="cursosCargados && !curso.length">
            <div class="cu-vacio">
                <feather-icon icon="UsersIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="{ background: 'rgba(var(--vs-primary),.15)' }" />
                <p class="cu-vacio-titulo">Aún no tienes cursos con este libro</p>
                <p class="cu-vacio-detalle">Crea uno y comparte el código con tus estudiantes para que se unan.</p>
            </div>
        </vx-card>

        <ul v-else class="cu-grid">
            <li v-for="section in curso" :key="section.id" class="cu-item">
                <vx-card class="cu-tarjeta">
                    <div class="cu-tarjeta-cab">
                        <feather-icon icon="UsersIcon" svgClasses="w-5 h-5" class="cu-icono p-3 inline-flex rounded-full text-success" :style="{ background: 'rgba(var(--vs-success),.15)' }" />
                        <div class="cu-tarjeta-texto">
                            <h3 class="cu-nombre">{{ section.nombre }} <span v-if="section.aula" class="cu-paralelo">· {{ section.aula }}</span></h3>
                            <p class="cu-area" :title="section.nombreasignatura">{{ section.nombreasignatura || 'Sin asignatura' }}</p>
                        </div>
                    </div>
                    <div class="cu-chips">
                        <vs-chip v-if="section.periodoescolar">{{ section.periodoescolar }}</vs-chip>
                        <vs-chip color="primary" transparent>{{ section.estudiantes }} {{ Number(section.estudiantes) === 1 ? 'estudiante' : 'estudiantes' }}</vs-chip>
                    </div>
                    <div class="cu-codigo">
                        <span class="cu-codigo-etiqueta">Código</span>
                        <vs-chip class="cu-codigo-valor" color="dark" transparent>{{ section.codigo }}</vs-chip>
                        <vs-button color="primary" type="border" icon-pack="feather" icon="icon-copy" title="Copiar código" aria-label="Copiar código" @click="copiarCodigo(section.codigo)" />
                    </div>
                    <div class="cu-acciones">
                        <vs-button class="cu-btn-ver" color="primary" icon-pack="feather" icon="icon-eye" @click="verEvaluaciones(section)">Ver curso</vs-button>
                        <vs-button color="primary" type="border" icon-pack="feather" icon="icon-edit" title="Editar curso" aria-label="Editar curso" @click="nuevo_editar(section)" />
                        <vs-button color="danger" type="border" icon-pack="feather" icon="icon-trash" title="Eliminar curso" aria-label="Eliminar curso" @click="eliminar(); idcurso = section.idcurso" />
                    </div>
                </vx-card>
            </li>
        </ul>
        </div>
        <vx-card v-else>
            <vs-button color="primary" class="mb-4" @click="listStudents = false; getCurso();" type="border" icon-pack="feather" icon="icon-arrow-left">Regresar</vs-button>
            <estudianteCursoVue :setCurso="setCurso" :setNombreAsignatura="setNombreAsignatura" :setAula="setAula" />
        </vx-card>
        <!-- CREAR NUEVO CURSO -->
        <vs-popup :title="titulo_modal_curso" :active.sync="modalNuevoCurso" v-if="modalNuevoCurso">
            <NuevoCursoVue :libros="libros" :docente="usuario" @cursoCreadoOk="f_cursoCreadoOk"
                :editarCurso="editarCurso" />
        </vs-popup>
    </div>
</template>



<script>
import Vue from 'vue'
import axios from 'axios'
import vSelect from 'vue-select'
Vue.use(axios)
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
import estudianteCursoVue from '@/views/docentes/components/estudianteCurso.vue'
const NuevoCursoVue = () => import("@/views/cursos/nuevoCurso.vue");

export default {
    data() {
        return {
            curso: [],
            cursosCargados: false,
            usuario: [],
            idcurso: '',
            promptCargarAsig: false,
            cursos_sin_asignatura: [],
            asignaturas: [],
            asignaturaSelected: {},
            currentx: 1,
            otraActivo: false,
            nombre_otra_asignatura: '',
            listStudents: false,
            setCurso: '',
            setNombreAsignatura: '',
            setAula: '',
            libro_selected: '',
            modalNuevoCurso: false,
            editarCurso: {},
            docente: {},
            libros: [],
            titulo_modal_curso:'',
        }
    },
    created() {
        this.usuario = JSON.parse(localStorage.getItem('usuario'));
        this.libro_selected = localStorage.getItem('nombrelibro')
        this.validarAsignaturas()
        this.getAsignaturas()
    },
    mounted() {

        console.log(this.libros);
    },
    computed: {},
    // vs-popup se mueve a <body>: al salir de la pantalla se quita para que no quede abierto sobre la siguiente
    beforeDestroy() {
        this.$children.forEach(c => { if (c.$options.name === 'VsPopup' && c.$el && c.$el.parentNode) c.$el.parentNode.removeChild(c.$el) })
    },
    methods: {
        getAsignaturas() {
            let me = this
            me.$vs.loading()
            this.$http.get(this.$server_url + 'asignaturasDoc/' + me.usuario.idusuario).then(res => {

                me.asignaturas = res.data;
            })
                .catch(function (error) {
                    console.log(error);
                })
        },
        validarAsignaturas() {
            let me = this
            this.$http.get(this.$server_url + 'verif_asignatura_por_curso/' + me.usuario.idusuario)
                .then(function (res) {
                    me.cursos_sin_asignatura = res.data;
                    if (me.cursos_sin_asignatura[me.currentx - 1]) {
                        me.promptCargarAsig = true
                    } else {
                        me.promptCargarAsig = false
                    }
                })
                .catch(function (error) { })
        },
        getCurso() {
            let me = this;
            let id_libro = localStorage.idlibro
            me.$vs.loading()
            this.$http.get(this.$server_url + 'cursos_evaluaciones_libro/' + me.usuario.idusuario + '/' + id_libro)
                // this.$http.get(this.$server_url+'cursos_evaluaciones/' + me.usuario.idusuario)
                .then(function (response) {
                    me.curso = response.data;
                    me.cursosCargados = true
                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    me.cursosCargados = true
                    me.$vs.loading.close()
                })
        },
        fechaCorta(t) {
            if (!t) return ''
            const [y, m, d] = String(t).split(' ')[0].split('-').map(Number)
            if (!y) return String(t)
            return new Intl.DateTimeFormat('es-EC', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(y, m - 1, d)).replace('.', '')
        },
        copiarCodigo(codigo) {
            const ok = () => this.$vs.notify({ color: 'success', title: 'Código copiado', text: codigo, time: 2500 })
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(codigo).then(ok).catch(() => {})
            else {
                const t = document.createElement('textarea'); t.value = codigo; document.body.appendChild(t); t.select()
                try { document.execCommand('copy'); ok() } catch (e) {}
                document.body.removeChild(t)
            }
        },
        verEvaluaciones(section) {
            if (section.nombreasignatura) {
                localStorage.codigo = section.codigo;
                localStorage.idcurso = section.idcurso;
                localStorage.idasignatura = section.idasignatura;
                localStorage.nombreasignatura = section.nombreasignatura;
                this.$router.push(`/evaluaciones`);
            } else {
                this.$vs.notify({
                    text: 'Para poder crear una evaluación el curso debe tener una asignatura. Puede cargar la asignatura de este curso haciendo clic en «Editar»',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                this.editar(section.idcurso)
            }
        },
        nuevo_editar(curso) {
            let me = this;
            // console.log('nuevo_editar cursos_libro_evaluacion', curso)
            me.titulo_modal_curso = "Agregar curso";
            localStorage.idcurso = '';
            me.editarCurso = {};
            me.libros = [
                {
                    asignatura_idasignatura: localStorage.idasignatura,
                    nombrelibro: localStorage.nombreasignatura,

                }
            ]
            if (curso != null) {
                me.titulo_modal_curso = "Editar curso";
                me.editarCurso = curso;
            }
            me.modalNuevoCurso = true;
        },
        // editar(idcurso) {
        //     localStorage.idcurso = idcurso;
        //     this.$router.push(`/docente/curso/editar`);
        // },
        eliminar() {
            this.$vs.dialog({
                color: 'danger',
                title: `Eliminar curso`,
                acceptText: 'Eliminar',
                cancelText: 'Cancelar',
                text: '¿Seguro que quieres eliminar este curso? Esta acción no se puede deshacer.',
                accept: this.acceptAlert,
            })
        },
        acceptAlert() {
            let me = this;
            this.$http.get(this.$server_url + "eliminarCurso?idcurso=" + me.idcurso)
                .then(function (response) {
                    me.$vs.notify({
                        color: 'success',
                        title: 'Aceptado',
                        text: 'Curso eliminado'
                    })
                    me.getCurso();
                })
                .catch(function (error) {
                    me.$vs.notify({
                        color: 'danger',
                        title: 'Error',
                        text: error
                    })
                })
        },
        guardarAsignatura() {
            let me = this
            let formData = new FormData();
            formData.append('id_asignatura', me.asignaturaSelected.id);
            formData.append('id_curso', me.cursos_sin_asignatura[me.currentx - 1].idcurso);

            me.$vs.loading()
            this.$http.post(this.$server_url + 'cargar_asignatura_curso', formData)
                .then(function (res) {
                    me.validarAsignaturas()
                    me.getCurso()
                    me.asignaturaSelected = {}
                    me.$vs.loading.close()
                    me.$vs.notify({
                        text: 'Asignatura guardada correctamente.',
                        color: 'success',
                        iconPack: 'feather',
                        icon: 'icon-check'
                    })
                })
                .catch(function (error) {
                    console.log(error)
                })
        },
        crearOtraAsignatura() {
            let me = this
            let formData = new FormData();
            formData.append('nombre', me.nombre_otra_asignatura);
            formData.append('area', 83);
            formData.append('nivel', 30);
            formData.append('tipo_asignatura', 0);

            me.$vs.loading()
            this.$http.post(this.$server_url + 'asignatura', formData)
                .then(function (res) {
                    me.asignaturaSelected.id = res.data.idasignatura
                    me.guardarAsignatura()
                    me.asignaturaDocente(res.data.idasignatura)
                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    console.log(error)
                })
        },
        asignaturaDocente(id_asignatura) {
            let me = this
            let formData = new FormData();
            formData.append('usuario_idusuario', me.usuario.idusuario);
            formData.append('asignatura_idasignatura', id_asignatura);

            me.$vs.loading()
            this.$http.post(this.$server_url + 'guardar_asignatura_usuario', formData)
                .then(function (res) {
                    me.nombre_otra_asignatura = ''
                    me.otraActivo = false
                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    console.log(error)
                })
        },
        f_cursoCreadoOk(e) {
            if (e) {
                this.modalNuevoCurso = false;
                this.getCurso();
            }
        }
    },
    components: {
        'v-select': vSelect,
        estudianteCursoVue,
        NuevoCursoVue,
        EncabezadoCurso,
    },

    mounted() {
        this.getCurso();
    }
}
</script>

<style scoped>
/* Solo acomodo (flex/grid/espaciado); el aspecto lo ponen los componentes Vuexy */
.cu-vacio { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 24px 16px; text-align: center; }
.cu-vacio-titulo { margin: 0; font-weight: 600; }
.cu-vacio-detalle { margin: 0; font-size: 0.875rem; opacity: 0.7; }
.cu-grid { display: grid; grid-template-columns: 1fr; gap: 14px; margin: 0; padding: 0; list-style: none; }
.cu-item { display: flex; }
.cu-tarjeta { width: 100%; margin-bottom: 0; }
.cu-tarjeta >>> .vx-card__body { display: flex; flex-direction: column; gap: 12px; height: 100%; }
.cu-tarjeta-cab { display: flex; align-items: center; gap: 12px; }
.cu-icono { flex-shrink: 0; }
.cu-tarjeta-texto { flex: 1; min-width: 0; }
.cu-nombre { margin: 0; font-size: 1rem; font-weight: 600; }
.cu-paralelo { font-weight: 500; opacity: 0.7; }
.cu-area { margin: 2px 0 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.8rem; opacity: 0.7; }
.cu-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.cu-codigo { display: flex; align-items: center; gap: 8px; }
.cu-codigo-etiqueta { font-size: 0.72rem; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.7; }
.cu-codigo-valor { flex: 1; justify-content: flex-start; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-weight: 600; letter-spacing: 0.04em; }
.cu-codigo-valor >>> .vs-chip--text { font-family: inherit; font-weight: inherit; letter-spacing: inherit; }
.cu-acciones { display: flex; align-items: center; gap: 8px; margin-top: auto; padding-top: 4px; }
.cu-btn-ver { flex: 1; }
.cu-popup >>> .vs-popup { width: 640px; max-width: calc(100vw - 16px); }
@media (min-width: 640px) { .cu-grid { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1280px) { .cu-grid { grid-template-columns: repeat(3, 1fr); } }
</style>
