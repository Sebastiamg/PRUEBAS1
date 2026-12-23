<template>
    <div id="knowledge-base-category-page">

        <vs-popup class="cu-popup" title="Seleccione su institución" :active.sync="popupActive">
            <div v-if="popupActive">
                <p class="mb-6">Por favor seleccione la institución a la que pertenece antes de continuar.</p>

                Ciudad:
                <v-select class="w-full mb-6" :options="ciudades" v-model="ciudad" @input="verInstCiudad()"
                    :dir="$vs.rtl ? 'rtl' : 'ltr'" />

                Institución:
                <v-select class="w-full mb-6" :options="instituciones" v-model="institucion"
                    :dir="$vs.rtl ? 'rtl' : 'ltr'" />

                <vs-button class="w-full mt-4 mb-1" @click="asignarInstitucion()" color="primary"
                    type="filled">Guardar</vs-button>
            </div>
        </vs-popup>

        <!------modal cargar asignaturas------->
        <vs-popup class="cu-popup" title="Cargar asignaturas" :active.sync="promptCargarAsig">
            <div v-if="promptCargarAsig">
                <vs-alert active="true" color="primary" icon-pack="feather" icon="icon-info" class="mb-2">
                    Estimado docente, con la finalidad de agregar en un futuro, más servicios que dispone la
                    editorial, le solicitamos actualizar la asignatura en los cursos creados.
                </vs-alert>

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

                    <vs-alert v-if="otraActivo === true" active="true" color="danger" icon-pack="feather" icon="icon-alert-triangle" class="mt-4 mb-2">
                        Antes de crear otra asignatura, verifique nuevamente en el listado asignaturas que se encuentra
                        en la parte superior.<br>
                        Las asignaturas de naturales, sociales, lengua, matemática, computación y eca que ya pertenecen
                        a prolipa, serán eliminadas por un administrador.
                    </vs-alert>
                    <span v-if="otraActivo === true">Para mayor información escribanos a soporte@prolipa.com.ec</span>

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
                <div class="cu-aire"></div>
                <div class="text-right">Este proceso no le tomará más de 2 minutos</div>
            </div>
        </vs-popup>
        <!-------fin modal cargar asignaturas---------->

        <!-- Encabezado: texto y crear curso -->
        <div class="cu-cab">
            <p class="cu-desc">Entra a un curso para ver sus estudiantes y evaluaciones. Comparte el código con tus estudiantes para que se unan.</p>
            <vs-button color="primary" icon-pack="feather" icon="icon-plus" :disabled="!libros || !libros.length" :title="(!libros || !libros.length) ? 'Espera a que cargue el libro' : ''" @click="datosStorage(libros[0]);nuevo_editar()">
                Agregar curso
            </vs-button>
        </div>

        <!-- Sin cursos -->
        <vx-card v-if="cursosCargados && !curso.length" class="cu-vacio">
            <feather-icon icon="UsersIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="estiloIcono('primary')" />
            <p class="cu-vacio-titulo">Aún no tienes cursos con este libro</p>
            <p class="cu-vacio-detalle">Crea uno y comparte el código con tus estudiantes para que se unan.</p>
        </vx-card>

        <!-- Cursos -->
        <ul v-else class="cu-grid">
            <li v-for="section in curso" :key="section.id">
                <vx-card class="cu-tarjeta">
                    <div class="cu-tarjeta-cab">
                        <feather-icon icon="UsersIcon" svgClasses="w-5 h-5" class="cu-icono p-3 inline-flex rounded-full text-success" :style="estiloIcono('success')" />
                        <div class="cu-tarjeta-texto">
                            <h3 class="cu-nombre">{{ section.nombre }} <span class="cu-paralelo">· {{ section.aula }}</span></h3>
                            <p class="cu-area" :title="section.seccion">{{ section.seccion }}</p>
                        </div>
                    </div>

                    <div class="cu-codigo">
                        <vs-chip class="cu-codigo-chip">Código: <b class="ml-1">{{ section.codigo }}</b></vs-chip>
                        <vs-button type="flat" color="primary" radius icon-pack="feather" icon="icon-copy" title="Copiar código" aria-label="Copiar código" @click="copiarCodigo(section.codigo)" />
                    </div>
                    <p class="cu-fecha">Actualizado {{ fechaCorta(section.updated_at) }}</p>

                    <div class="cu-acciones">
                        <!-- perfil del director: solo visualiza el contenido del curso del docente -->
                        <template v-if="grupo_usuario == 10">
                            <vs-button class="cu-btn-ver" color="primary" @click="verClase(section)">Ver contenido</vs-button>
                        </template>
                        <template v-else>
                            <vs-button class="cu-btn-ver" color="primary" icon-pack="feather" icon="icon-eye" @click="datosStorage(libros[0]);verClase(section)">
                                Ver curso
                            </vs-button>
                            <template v-if="usuario.id_group == 16">
                                <vs-button v-if="cursos.editar == '1'" type="border" color="primary" icon-pack="feather" icon="icon-edit" title="Editar curso" aria-label="Editar curso" @click="datosStorage(libros[0]);editar(section.idcurso)" />
                                <vs-button v-if="cursos.eliminar == '1'" type="border" color="danger" icon-pack="feather" icon="icon-trash" title="Eliminar curso" aria-label="Eliminar curso" @click="eliminar(); idcurso = section.idcurso" />
                            </template>
                            <template v-else>
                                <vs-button type="border" color="primary" icon-pack="feather" icon="icon-edit" title="Editar curso" aria-label="Editar curso" @click="datosStorage(libros[0]);nuevo_editar(section)" />
                                <vs-button type="border" color="danger" icon-pack="feather" icon="icon-trash" title="Eliminar curso" aria-label="Eliminar curso" @click="datosStorage(libros[0]);eliminar(); idcurso = section.idcurso" />
                            </template>
                        </template>
                    </div>
                </vx-card>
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
        // fondo suave del ícono, como las tarjetas de estadísticas de Vuexy
        estiloIcono(color) {
            return { background: 'rgba(var(--vs-' + color + '),.15)' }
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
    // vs-popup se mueve a <body>: al salir de la pantalla se quita para que no quede abierto
    beforeDestroy() {
        this.$children.forEach(c => { if (c.$options.name === 'VsPopup' && c.$el && c.$el.parentNode) c.$el.parentNode.removeChild(c.$el) })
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
/* Solo acomodo (grid/flex/espaciado); el aspecto lo ponen los componentes Vuexy */
.cu-cab { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
.cu-desc { flex: 1; min-width: 220px; margin: 0; font-size: 0.875rem; opacity: 0.75; }

.cu-vacio { text-align: center; }
.cu-vacio >>> .vx-card__body { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 40px 16px; }
.cu-vacio-titulo { margin: 0; font-weight: 600; }
.cu-vacio-detalle { margin: 0; font-size: 0.875rem; opacity: 0.75; }

.cu-grid { display: grid; grid-template-columns: 1fr; gap: 20px; margin: 0; padding: 0; list-style: none; }
.cu-grid > li { display: flex; }
.cu-tarjeta { margin: 0; }
.cu-tarjeta >>> .vx-card__body { display: flex; flex-direction: column; gap: 12px; height: 100%; padding: 1.25rem; }
.cu-tarjeta-cab { display: flex; align-items: center; gap: 12px; }
.cu-icono { flex-shrink: 0; }
.cu-tarjeta-texto { flex: 1; min-width: 0; }
.cu-nombre { margin: 0; font-size: 1rem; font-weight: 600; line-height: 1.3; }
.cu-paralelo { font-weight: 500; opacity: 0.7; }
.cu-area { margin: 2px 0 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.8rem; opacity: 0.7; }
.cu-codigo { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.cu-codigo-chip { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.cu-fecha { margin: -4px 0 0; font-size: 0.75rem; opacity: 0.6; }
.cu-acciones { display: flex; align-items: center; gap: 8px; margin-top: auto; padding-top: 4px; }
.cu-btn-ver { flex: 1; }
.cu-aire { height: 120px; }

/* Ventanas (vs-popup) */
.cu-popup >>> .vs-popup { width: 560px; max-width: calc(100vw - 16px); }

@media (min-width: 640px) { .cu-grid { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1280px) { .cu-grid { grid-template-columns: repeat(3, 1fr); } }
</style>
