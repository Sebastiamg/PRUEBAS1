<template>
    <div id="knowledge-base-category-page">

        <vs-popup title="Seleccione su institución" :active.sync="popupActive">
            <p class="mb-6">Por favor seleccione la institución a la que pertenece antes de continuar.</p>

            Ciudad:
            <v-select class="w-full mb-6" :options="ciudades" v-model="ciudad" @input="verInstCiudad()"
                :dir="$vs.rtl ? 'rtl' : 'ltr'" />

            Institución:
            <v-select class="w-full mb-6" :options="instituciones" v-model="institucion"
                :dir="$vs.rtl ? 'rtl' : 'ltr'" />

            <vs-button class="w-full mt-4 mb-1" @click="asignarInstitucion()" color="success"
                type="filled">Guardar</vs-button>

        </vs-popup>

        <!------modal cargar asignaturas------->
        <vs-popup title="Cargar asignaturas" :active.sync="promptCargarAsig">
            <div class="p-2 mb-2" style="background-color: #E5F0FC; color: #1666F1; border-radius: 5px;">
                <span>Estimado docente, con la finalidad de agregar en un futuro, más servicios que dispone la
                    editorial, le solicitamos actualizar la asignatura en los cursos creados.</span>
            </div>

            <div class="w-full mt-3 mb-8"><br>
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

                <div class="p-2 mb-2 mt-4" v-if="otraActivo === true" align="justify"
                    style="background-color: #FFC8D4; color: #D50430; border-radius: 5px;">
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
        <!-- <div class="vx-col w-full mb-0 text-center"><h2><b>{{nombrelibro}}</b></h2></div> -->
        <!-- <vs-button color="primary" type="border" class="m-1" @click="$router.go(-1)"><b>← Volver</b></vs-button> -->
        <!-- Encabezado: texto y crear curso -->
        <div class="cu-cab">
            <p class="cu-desc">Entra a un curso para ver sus estudiantes y evaluaciones. Comparte el código con tus estudiantes para que se unan.</p>
            <button type="button" class="cu-btn-pri" :disabled="!libros || !libros.length" :title="(!libros || !libros.length) ? 'Espera a que cargue el libro' : ''" @click="datosStorage(libros[0]);nuevo_editar()">
                <feather-icon icon="PlusIcon" svgClasses="w-4 h-4" /> Agregar curso
            </button>
        </div>

        <!-- Sin cursos -->
        <div v-if="cursosCargados && !curso.length" class="cu-vacio">
            <feather-icon icon="UsersIcon" svgClasses="w-8 h-8" class="cu-vacio-icono" />
            <p class="cu-vacio-titulo">Aún no tienes cursos con este libro</p>
            <p class="cu-vacio-detalle">Crea uno y comparte el código con tus estudiantes para que se unan.</p>
        </div>

        <!-- Cursos -->
        <ul v-else class="cu-grid">
            <li v-for="section in curso" :key="section.id" class="cu-tarjeta">
                <div class="cu-tarjeta-cab">
                    <span class="cu-icono"><feather-icon icon="UsersIcon" svgClasses="w-5 h-5" /></span>
                    <div class="cu-tarjeta-texto">
                        <h3 class="cu-nombre">{{ section.nombre }} <span class="cu-paralelo">· {{ section.aula }}</span></h3>
                        <p class="cu-area" :title="section.seccion">{{ section.seccion }}</p>
                    </div>
                </div>

                <div class="cu-codigo">
                    <span class="cu-codigo-etiqueta">Código</span>
                    <span class="cu-codigo-valor">{{ section.codigo }}</span>
                    <button type="button" class="cu-copiar" title="Copiar código" aria-label="Copiar código" @click="copiarCodigo(section.codigo)">
                        <feather-icon icon="CopyIcon" svgClasses="w-4 h-4" />
                    </button>
                </div>
                <p class="cu-fecha">Actualizado {{ fechaCorta(section.updated_at) }}</p>

                <div class="cu-acciones">
                    <!-- perfil del director: solo visualiza el contenido del curso del docente -->
                    <template v-if="grupo_usuario == 10">
                        <button type="button" class="cu-btn-pri cu-btn-ver" @click="verClase(section)">Ver contenido</button>
                    </template>
                    <template v-else>
                        <button type="button" class="cu-btn-pri cu-btn-ver" @click="datosStorage(libros[0]);verClase(section)">
                            <feather-icon icon="EyeIcon" svgClasses="w-4 h-4" /> Ver curso
                        </button>
                        <template v-if="usuario.id_group == 16">
                            <button v-if="cursos.editar == '1'" type="button" class="cu-icon-btn" title="Editar curso" aria-label="Editar curso" @click="datosStorage(libros[0]);editar(section.idcurso)">
                                <feather-icon icon="EditIcon" svgClasses="w-4 h-4" />
                            </button>
                            <button v-if="cursos.eliminar == '1'" type="button" class="cu-icon-btn cu-icon-peligro" title="Eliminar curso" aria-label="Eliminar curso" @click="eliminar(); idcurso = section.idcurso">
                                <feather-icon icon="TrashIcon" svgClasses="w-4 h-4" />
                            </button>
                        </template>
                        <template v-else>
                            <button type="button" class="cu-icon-btn" title="Editar curso" aria-label="Editar curso" @click="datosStorage(libros[0]);nuevo_editar(section)">
                                <feather-icon icon="EditIcon" svgClasses="w-4 h-4" />
                            </button>
                            <button type="button" class="cu-icon-btn cu-icon-peligro" title="Eliminar curso" aria-label="Eliminar curso" @click="datosStorage(libros[0]);eliminar(); idcurso = section.idcurso">
                                <feather-icon icon="TrashIcon" svgClasses="w-4 h-4" />
                            </button>
                        </template>
                    </template>
                </div>
            </li>
        </ul>
        <!-- CREAR NUEVO CURSO -->
        <vs-popup :title="titulo_modal_curso" :active.sync="modalNuevoCurso" v-if="modalNuevoCurso">
            <NuevoCursoVue :libros="libros" :docente="usuario" @cursoCreadoOk="f_cursoCreadoOk" @cancelar="modalNuevoCurso = false" :editarCurso="editarCurso" />
        </vs-popup>

        <!-- EDITAR CURSO (recurso externo, grupo 16) -->
        <vs-popup title="Editar curso" :active.sync="modalEditarExterno">
            <NuevoCursoCompletoVue v-if="modalEditarExterno" :desdeModal="1" :idCursoEditar="idcursoExterno" @changeReturn="cursoExternoGuardado" />
        </vs-popup>

    </div>
</template>

<script>
import Vue from 'vue'
import axios from 'axios'
import vSelect from 'vue-select'
Vue.use(axios)
const NuevoCursoVue = () => import("@/views/cursos/nuevoCurso.vue");
const NuevoCursoCompletoVue = () => import("./nuevo.vue");

// Lo último que se cargó de los cursos de cada libro: al volver se muestran al instante y se actualizan por detrás
const cacheCursos = {}

export default {
    props:{
        libros:{
            type: Array,
            required: true
        }
    },
    data() {
        return {
            editarCurso:{},
            cursosCargados: false,
            modalNuevoCurso: false,
            modalEditarExterno: false,
            idcursoExterno: '',
            docente:{},
            popupActive: false,
            instituciones: [],
            ciudades: [],
            ciudad: '',
            institucion: '',
            curso: [],
            usuario: [],
            idcurso: '',
            promptCargarAsig: false,
            cursos_sin_asignatura: [],
            asignaturas: [],
            asignaturaSelected: {},
            currentx: 1,
            otraActivo: false,
            nombre_otra_asignatura: '',
            datoU: '',
            nombrelibro: '',
            idusuario: '',
            grupo_usuario: '',
            //variables de  recursos externos
            institucion: '',
            //====VARIABLES PARA RECURSOS EXTERNOS
            libro: {
                libroweb: '1',
                libro_con_guia: '1',
                guia_didactica: '1',
                unidades: '1',
            },
            cursos: {
                ver: '1',
                agregar: '1',
                editar: '1',
                eliminar: '1',
            },
            cuaderno: {
                guia: '1',
                didactica: '1',
                web: '1',
            },
            planificacion: {
                descargar: '1',
                visualizar: '1',
            },
            //variables para recursos adicionales
            mijuego: {
                agregar: '1',
                editar: '1',
                eliminar: '1',
                ver: '1',
                asignar: '1',
            },
            juegoProlipa: {
                asignar: '1',
                ver: '1',
                previsualizar: '1',
            },
            materialDigital: {
                ver: '1',
                previsualizar: '1',
                asignar: '1',
            },
            materialpdf: {
                subir: '1',
                ver: '1',
                descargar: '1',
                asignar: '1',
            },
            propuesta: {
                ver: '1',
            },
            adaptacion: {
                ver: '1',
            },
            articulo: {
                lengua: '1',
                matematica: '1',
                naturales: '1',
                sociales: '1',
                ensenanza: '1',
            },
            documentom: {
                ver: '1',
            },
            permisosExternos: '',
            //fin de variables para recursos adicionales
            //FIN DE VARIABLES PARA RECURSOS EXTERNOS
            titulo_modal_curso:'',
        }
    },
    created() {
        let me = this;
        this.usuario = JSON.parse(localStorage.getItem('usuario'));
        const cc = cacheCursos[this.claveCache()]
        if (cc) { this.curso = cc; this.cursosCargados = true }
        this.grupo_usuario = this.usuario.id_group;
        this.idusuario = this.usuario.idusuario;
        this.institucion = this.usuario.institucion_idInstitucion;
        if (this.grupo_usuario == 10) { //director
            this.datoU = JSON.parse(localStorage.getItem('datoUser'))
            // console.log(this.datoU)
            this.idusuario = this.datoU.idusuario;
        }
        this.validarAsignaturas()
        this.getAsignaturas()
        this.nombrelibro = localStorage.nombrelibroSelec
    },
    computed: {},
    methods: {
        getAsignaturas() {
            let me = this
            this.$http.get(this.$server_url + 'asignaturasDoc/' + me.idusuario).then(res => {
                me.asignaturas = res.data;
            })
                .catch(function (error) {
                    console.log(error);
                })
        },
        validarAsignaturas() {
            let me = this
            this.$http.get(this.$server_url + 'verif_asignatura_por_curso/' + me.idusuario)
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
        claveCache() {
            return [this.usuario.idusuario, localStorage.idlibro, localStorage.idasignatura, localStorage.periodo_id].join('|')
        },
        getCurso() {
            let me = this;
            // console.log('idasignatura: ' + localStorage.idasignatura)
            if (!me.cursosCargados) me.$vs.loading();
            let formData = new FormData();
            formData.append('id_usuario', me.idusuario);
            formData.append('id_libro', localStorage.idlibro);
            formData.append('periodo_id', localStorage.periodo_id);
            formData.append('id_asignatura', localStorage.idasignatura);
            this.$http.post(this.$server_url + 'curso_libro_docente', formData)
                .then(function (response) {
                    me.curso = response.data;
                    cacheCursos[me.claveCache()] = me.curso;
                    me.cursosCargados = true;
                    me.$vs.loading.close();
                })
                .catch(function (error) {me.cursosCargados = true; me.$vs.loading.close(); })
        },
        // 2026-11-24 17:04:31 → 24 nov 2026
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
        datosStorage(url){
          let me = this
          if (!url) return // el libro todavía está cargando
          localStorage.nombrelibroSelec = url.nombrelibro
          localStorage.carpetaLibroSelec = url.weblibro
        },
        verClase(section) {
            localStorage.nombrelibroSelec = section.nombre + ' ' + section.seccion;
            localStorage.nombre_curso = section.nombre + ' ' + section.seccion;
            localStorage.codigo = section.codigo;
            localStorage.idcurso = section.idcurso;
            if (this.grupo_usuario == 10) {
                // perfil director
                this.$router.push('/director/institucion/docentes/contenidos/libro/curso');
            }
            if (this.grupo_usuario == 16) {
                // perfil recurso externo
                this.$router.push('/colegios/docente/desglose_curso');
            }
            else {
                this.$router.push(`/docente/desglose_curso`);
            }
        },
        verEvaluaciones(section) {
            localStorage.codigo = section.codigo;
            localStorage.idcurso = section.idcurso;
            this.$router.push(`/evaluaciones`);
        },
        nuevo_editar(curso) {
            let me = this;
            localStorage.idcurso = '';
            // console.log(curso)
            me.editarCurso = {};
            me.titulo_modal_curso = "Agregar curso";
            if(curso != null){
                me.titulo_modal_curso = "Editar curso";
                me.editarCurso = curso;
            }
            me.modalNuevoCurso = true;
        },
        editar(idcurso) {
            localStorage.idcurso = idcurso;
            this.idcursoExterno = idcurso;
            this.modalEditarExterno = true;
        },
        // 1 = se guardó (recarga la lista), 0 = canceló
        cursoExternoGuardado(r) {
            this.modalEditarExterno = false;
            if (r == 1) this.getCurso();
        },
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
            formData.append('usuario_idusuario', me.idusuario);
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
        getInstitucion() {
            let me = this;
            this.$http.get(this.$server_url + 'verificarInstitucion/' + me.idusuario)
                .then(function (response) {
                    if (response.data[0].institucion_idInstitucion === null) {
                        me.getCiudad();
                        me.popupActive = true
                    }
                })
                .catch(function (error) {
                    console.log(error);
                })
        },
        getCiudad() {
            let me = this;
            this.$http.get(this.$server_url + 'ciudades')
                .then(function (response) {
                    me.ciudades = response.data;
                })
                .catch(function (error) { })
        },
        verInstCiudad() {
            let me = this;
            this.$http.get(this.$server_url + 'verInstitucionCiudad/' + me.ciudad.id)
                .then(function (response) {
                    me.instituciones = response.data;
                })
                .catch(function (error) { })
        },
        asignarInstitucion() {
            let me = this;

            if (me.institucion === '' || me.institucion === null) {
                me.$vs.notify({
                    text: 'Seleccione una institución antes de guardar',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                });
                return;
            }

            var formData = new FormData();
            formData.append("institucion", me.institucion.id);
            formData.append("usuario", me.idusuario);

            this.$http.post(this.$server_url + 'asignarInstitucion', formData)
                .then(function (response) {
                    me.popupActive = false;
                    me.$vs.notify({
                        text: 'Institución guardada exitosamente',
                        color: 'success',
                        iconPack: 'feather',
                        icon: 'icon-check'
                    });
                })
                .catch(function (error) {
                    console.log(error);
                })
        },
        f_cursoCreadoOk(e){
            console.log(e)
            if(e){
                this.modalNuevoCurso=false;
                this.getCurso();
            }
        }

    },
    components: {
        'v-select': vSelect,
        NuevoCursoVue,
        NuevoCursoCompletoVue,
    },
    mounted() {
        let me = this
        this.getCurso();
        this.linkEvaluacion = localStorage.getItem('evaluacionxLink')
        if (this.linkEvaluacion) {
            this.urlBack = window.location.href
            this.urlV = this.urlBack.split('/')
            this.urlOrigen = this.urlV[0] + '/' + this.urlV[1] + '/' + this.urlV[2]
            this.vectorLink = (this.linkEvaluacion).split('-')
            this.evaluacionUrl()
        }
        this.getInstitucion();
        //PERMISOS EXTERNOS
        if (localStorage.status_permisos == "yes") {
            me.permisosExternos = JSON.parse(localStorage.permisosExternos)
            me.libro = me.permisosExternos.permisos_libros
            me.cursos = me.permisosExternos.permisos_cursos
            me.cuaderno = me.permisosExternos.permisos_cuadernos
            me.planificacion = me.permisosExternos.permisos_planificaciones
            //data de los recursos adicionales
            me.mijuego = me.permisosExternos.zona_diversion_mi_juego
            me.juegoProlipa = me.permisosExternos.zona_diversion_juego_prolipa
            me.materialDigital = me.permisosExternos.material_apoyo_digital
            me.materialpdf = me.permisosExternos.material_apoyo_pdf
            me.propuesta = me.permisosExternos.propuestas_metodologicas
            me.adaptacion = me.permisosExternos.adaptaciones
            me.articulo = me.permisosExternos.articulos
            me.documentom = me.permisosExternos.documentos_ministeriales
        }
        //FIN DE PERMISOS EXTERNOS

    }
}
</script>

<style scoped>
.cu-cab { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
.cu-desc { flex: 1; min-width: 220px; margin: 0; font-size: 0.875rem; color: #64748b; }
.cu-btn-pri { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 8px 16px; font-size: 0.875rem; font-weight: 500; color: #fff; background: #0284c7; border: 0; border-radius: 10px; cursor: pointer; transition: background 0.15s ease; }
.cu-btn-pri:hover:not(:disabled) { background: #0369a1; }
.cu-btn-pri:disabled { opacity: 0.55; cursor: not-allowed; }

.cu-vacio { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 40px 16px; text-align: center; background: #fff; border: 1px dashed #cbd5e1; border-radius: 12px; }
.cu-vacio-icono { color: #94a3b8; }
.cu-vacio-titulo { margin: 0; font-weight: 600; color: #0f172a; }
.cu-vacio-detalle { margin: 0; font-size: 0.875rem; color: #64748b; }

.cu-grid { display: grid; grid-template-columns: 1fr; gap: 14px; margin: 0; padding: 0; list-style: none; }
.cu-tarjeta { display: flex; flex-direction: column; gap: 12px; padding: 16px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); transition: border-color 0.15s ease, box-shadow 0.15s ease; }
.cu-tarjeta:hover { border-color: #7dd3fc; box-shadow: 0 6px 18px rgba(15, 23, 42, 0.08); }
.cu-tarjeta-cab { display: flex; align-items: center; gap: 12px; }
.cu-icono { flex-shrink: 0; display: grid; place-items: center; width: 42px; height: 42px; color: #047857; background: #ecfdf5; border-radius: 12px; }
.cu-tarjeta-texto { flex: 1; min-width: 0; }
.cu-nombre { margin: 0; font-size: 1rem; font-weight: 600; color: #0f172a; }
.cu-paralelo { font-weight: 500; color: #64748b; }
.cu-area { margin: 2px 0 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.8rem; color: #64748b; }
.cu-codigo { display: flex; align-items: center; gap: 8px; padding: 8px 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; }
.cu-codigo-etiqueta { font-size: 0.72rem; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; color: #64748b; }
.cu-codigo-valor { flex: 1; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 0.95rem; font-weight: 600; letter-spacing: 0.04em; color: #0f172a; }
.cu-copiar { display: grid; place-items: center; width: 30px; height: 30px; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; cursor: pointer; }
.cu-copiar:hover { color: #0369a1; border-color: #7dd3fc; }
.cu-fecha { margin: -4px 0 0; font-size: 0.75rem; color: #94a3b8; }
.cu-acciones { display: flex; align-items: center; gap: 8px; margin-top: auto; padding-top: 4px; }
.cu-btn-ver { flex: 1; }
.cu-icon-btn { display: grid; place-items: center; flex-shrink: 0; width: 36px; height: 36px; color: #475569; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; cursor: pointer; transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease; }
.cu-icon-btn:hover { color: #0369a1; border-color: #7dd3fc; background: #f0f9ff; }
.cu-icon-peligro:hover { color: #dc2626; border-color: #fecaca; background: #fef2f2; }

@media (min-width: 640px) { .cu-grid { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1280px) { .cu-grid { grid-template-columns: repeat(3, 1fr); } }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .cu-desc { color: #c2c6dc; }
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
body.theme-dark .cu-codigo { background: #1b2252; border: 1px solid #414561; }
body.theme-dark .cu-codigo-etiqueta { color: #c2c6dc; }
body.theme-dark .cu-codigo-valor { color: #ebeefd; }
body.theme-dark .cu-copiar { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .cu-copiar:hover { color: hsl(201,75%,74%); border-color: hsla(199,70%,60%,.45); }
body.theme-dark .cu-fecha { color: #9aa3c7; }
body.theme-dark .cu-icon-btn { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .cu-icon-btn:hover { color: hsl(201,75%,74%); border-color: hsla(199,70%,60%,.45); background: hsla(204,100%,60%,.16); }
body.theme-dark .cu-icon-peligro:hover { color: hsl(0,75%,74%); border-color: hsla(0,70%,60%,.45); background: hsla(0,86%,60%,.16); }
/* ==== fin modo oscuro ==== */
</style>
