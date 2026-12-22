<template>
    <div id="knowledge-base-category-page">
        <!------modal cargar asignaturas------->
        <vs-popup title="Cargar asignaturas" :active.sync="promptCargarAsig">
            <div class="ev-aviso p-2 mb-2">
                <span>Estimado docente, con la finalidad de agregar en un futuro, más servicios que dispone la
                    editorial, le solicitamos actualizar la asignatura en los cursos creados.</span>
            </div>

            <div class="w-full mt-3 mb-8">
                <br>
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

                <div class="ev-aviso ev-aviso-rojo p-2 mb-2 mt-4" v-if="otraActivo === true" align="justify">
                    <span>
                        Antes de crear otra asignatura, verifique nuevamente en el listado asignaturas que se encuentra
                        en la parte
                        superior.<br>
                        Las asignaturas de naturales, sociales, lengua, matemática, computación y eca que ya pertenecen
                        a prolipa, serán
                        eliminadas por un administrador.
                    </span>
                </div>
                <span v-if="otraActivo === true">Para mayor información escribanos a soporte@prolipa.com.ec</span>

                <div class="vx-row w-full mt-6 mb-8" v-if="otraActivo === true">
                    <div class="vx-col sm:w-2/3 w-full ml-auto">
                        Especifique: <br>
                        <vx-input-group>
                            <vs-input v-model="nombre_otra_asignatura" class="w-full"></vs-input>

                            <template slot="append">
                                <div class="append-text btn-addon">
                                    <vs-button color="dark" @click="crearOtraAsignatura()">Guardar</vs-button>
                                </div>
                            </template>
                        </vx-input-group>
                    </div>
                </div>
            </div>
            <br><br><br><br><br>
            <div class="text-right">Este proceso no le tomará más de 2 minutos</div>
        </vs-popup>
        <!-------fin modal cargar asignaturas---------->
        <div v-if="listStudents == false">
        <encabezado-curso :titulo="libro_selected || 'Cursos'" subtitulo="Entra a un curso para ver sus evaluaciones. Comparte el código con tus estudiantes para que se unan." icono="UsersIcon" color="verde" regresar-a="/cursosevaluaciones">
            <button type="button" class="cu-btn-pri" @click="nuevo_editar()">
                <feather-icon icon="PlusIcon" svgClasses="w-4 h-4" /> Agregar curso
            </button>
        </encabezado-curso>

        <div v-if="cursosCargados && !curso.length" class="cu-vacio">
            <feather-icon icon="UsersIcon" svgClasses="w-8 h-8" class="cu-vacio-icono" />
            <p class="cu-vacio-titulo">Aún no tienes cursos con este libro</p>
            <p class="cu-vacio-detalle">Crea uno y comparte el código con tus estudiantes para que se unan.</p>
        </div>

        <ul v-else class="cu-grid">
            <li v-for="section in curso" :key="section.id" class="cu-tarjeta">
                <div class="cu-tarjeta-cab">
                    <span class="cu-icono"><feather-icon icon="UsersIcon" svgClasses="w-5 h-5" /></span>
                    <div class="cu-tarjeta-texto">
                        <h3 class="cu-nombre">{{ section.nombre }} <span v-if="section.aula" class="cu-paralelo">· {{ section.aula }}</span></h3>
                        <p class="cu-area" :title="section.nombreasignatura">{{ section.nombreasignatura || 'Sin asignatura' }}</p>
                    </div>
                </div>
                <div class="cu-chips">
                    <span v-if="section.periodoescolar" class="cu-chip">{{ section.periodoescolar }}</span>
                    <span class="cu-chip cu-chip-azul">{{ section.estudiantes }} {{ Number(section.estudiantes) === 1 ? 'estudiante' : 'estudiantes' }}</span>
                </div>
                <div class="cu-codigo">
                    <span class="cu-codigo-etiqueta">Código</span>
                    <span class="cu-codigo-valor">{{ section.codigo }}</span>
                    <button type="button" class="cu-copiar" title="Copiar código" aria-label="Copiar código" @click="copiarCodigo(section.codigo)">
                        <feather-icon icon="CopyIcon" svgClasses="w-4 h-4" />
                    </button>
                </div>
                <div class="cu-acciones">
                    <button type="button" class="cu-btn-pri cu-btn-ver" @click="verEvaluaciones(section)">
                        <feather-icon icon="EyeIcon" svgClasses="w-4 h-4" /> Ver curso
                    </button>
                    <button type="button" class="cu-icon-btn" title="Editar curso" aria-label="Editar curso" @click="nuevo_editar(section)">
                        <feather-icon icon="EditIcon" svgClasses="w-4 h-4" />
                    </button>
                    <button type="button" class="cu-icon-btn cu-icon-peligro" title="Eliminar curso" aria-label="Eliminar curso" @click="eliminar(); idcurso = section.idcurso">
                        <feather-icon icon="TrashIcon" svgClasses="w-4 h-4" />
                    </button>
                </div>
            </li>
        </ul>
        </div>
        <vs-card v-else>
            <vs-button color="success" size="small" @click="listStudents = false; getCurso();" type="filled"
                icon="reply">REGRESAR</vs-button>
            <estudianteCursoVue :setCurso="setCurso" :setNombreAsignatura="setNombreAsignatura" :setAula="setAula" />
        </vs-card>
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
                    text: 'Para poder crear una evaluación el curso debe tener una asignatura. Puede cargar la asignatura de este curso dando click en "Editar"',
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
                title: `Eliminar Curso`,
                text: 'Seguro desea eliminar?',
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
.ev-aviso { color: #1666f1; background: #e5f0fc; border-radius: 8px; }
.ev-aviso-rojo { color: #d50430; background: #ffc8d4; }
.cu-cab { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
.cu-desc { flex: 1; min-width: 220px; margin: 0; font-size: 0.875rem; color: #64748b; }
.cu-btn-pri { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 8px 16px; font-size: 0.875rem; font-weight: 500; color: #fff; background: #0284c7; border: 0; border-radius: 10px; cursor: pointer; transition: background 0.15s ease; }
.cu-btn-pri:hover { background: #0369a1; }
.cu-btn-sec { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 8px 12px; font-size: 0.85rem; font-weight: 500; color: #334155; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; cursor: pointer; }
.cu-btn-sec:hover { color: #0369a1; border-color: #7dd3fc; background: #f0f9ff; }
.cu-vacio { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 40px 16px; text-align: center; background: #fff; border: 1px dashed #cbd5e1; border-radius: 12px; }
.cu-vacio-icono { color: #94a3b8; }
.cu-vacio-titulo { margin: 0; font-weight: 600; color: #0f172a; }
.cu-vacio-detalle { margin: 0; font-size: 0.875rem; color: #64748b; }
.cu-grid { display: grid; grid-template-columns: 1fr; gap: 14px; margin: 0; padding: 0; list-style: none; }
.cu-tarjeta { display: flex; flex-direction: column; gap: 12px; padding: 16px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); transition: border-color 0.2s ease, box-shadow 0.2s ease; }
.cu-tarjeta:hover { border-color: #7dd3fc; box-shadow: 0 6px 18px rgba(15, 23, 42, 0.08); }
.cu-tarjeta-cab { display: flex; align-items: center; gap: 12px; }
.cu-icono { flex-shrink: 0; display: grid; place-items: center; width: 42px; height: 42px; color: #047857; background: #ecfdf5; border-radius: 12px; }
.cu-tarjeta-texto { flex: 1; min-width: 0; }
.cu-nombre { margin: 0; font-size: 1rem; font-weight: 600; color: #0f172a; }
.cu-paralelo { font-weight: 500; color: #64748b; }
.cu-area { margin: 2px 0 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.8rem; color: #64748b; }
.cu-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.cu-chip { padding: 2px 10px; font-size: 0.75rem; font-weight: 500; color: #475569; background: #f1f5f9; border-radius: 999px; }
.cu-chip-azul { color: #0369a1; background: #e0f2fe; }
.cu-codigo { display: flex; align-items: center; gap: 8px; padding: 8px 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; }
.cu-codigo-etiqueta { font-size: 0.72rem; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; color: #64748b; }
.cu-codigo-valor { flex: 1; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 0.95rem; font-weight: 600; letter-spacing: 0.04em; color: #0f172a; }
.cu-copiar { display: grid; place-items: center; width: 30px; height: 30px; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; cursor: pointer; }
.cu-copiar:hover { color: #0369a1; border-color: #7dd3fc; }
.cu-acciones { display: flex; align-items: center; gap: 8px; margin-top: auto; padding-top: 4px; }
.cu-btn-ver { flex: 1; }
.cu-icon-btn { display: grid; place-items: center; flex-shrink: 0; width: 36px; height: 36px; color: #475569; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; cursor: pointer; transition: color 0.15s ease, border-color 0.15s ease, background 0.15s ease; }
.cu-icon-btn:hover { color: #0369a1; border-color: #7dd3fc; background: #f0f9ff; }
.cu-icon-peligro:hover { color: #dc2626; border-color: #fecaca; background: #fef2f2; }
@media (min-width: 640px) { .cu-grid { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1280px) { .cu-grid { grid-template-columns: repeat(3, 1fr); } }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .ev-aviso { color: hsl(218,75%,74%); background: hsla(211,79%,60%,.16); }
body.theme-dark .ev-aviso-rojo { color: hsl(347,75%,74%); background: hsla(347,100%,60%,.16); }
body.theme-dark .cu-desc { color: #c2c6dc; }
body.theme-dark .cu-btn-sec { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .cu-btn-sec:hover { color: hsl(201,75%,74%); border-color: hsla(199,70%,60%,.45); background: hsla(204,100%,60%,.16); }
body.theme-dark .cu-vacio { background: #171e49; border: 1px dashed #414561; }
body.theme-dark .cu-vacio-icono { color: #9aa3c7; }
body.theme-dark .cu-vacio-titulo { color: #ebeefd; }
body.theme-dark .cu-vacio-detalle { color: #c2c6dc; }
body.theme-dark .cu-tarjeta { background: #171e49; border: 1px solid #414561; }
body.theme-dark .cu-tarjeta:hover { border-color: hsla(199,70%,60%,.45); }
body.theme-dark .cu-icono { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); }
body.theme-dark .cu-nombre { color: #ebeefd; }
body.theme-dark .cu-paralelo { color: #c2c6dc; }
body.theme-dark .cu-area { color: #c2c6dc; }
body.theme-dark .cu-chip { color: #c2c6dc; background: #222a5c; }
body.theme-dark .cu-chip-azul { color: hsl(201,75%,74%); background: hsla(204,94%,60%,.16); }
body.theme-dark .cu-codigo { background: #1b2252; border: 1px solid #414561; }
body.theme-dark .cu-codigo-etiqueta { color: #c2c6dc; }
body.theme-dark .cu-codigo-valor { color: #ebeefd; }
body.theme-dark .cu-copiar { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .cu-copiar:hover { color: hsl(201,75%,74%); border-color: hsla(199,70%,60%,.45); }
body.theme-dark .cu-icon-btn { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .cu-icon-btn:hover { color: hsl(201,75%,74%); border-color: hsla(199,70%,60%,.45); background: hsla(204,100%,60%,.16); }
body.theme-dark .cu-icon-peligro:hover { color: hsl(0,75%,74%); border-color: hsla(0,70%,60%,.45); background: hsla(0,86%,60%,.16); }
/* ==== fin modo oscuro ==== */
</style>
