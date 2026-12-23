<!-- =========================================================================================
    File Name: KnowledgeBaseCategory.vue
    Description: Knowledge Base Category Page
    ----------------------------------------------------------------------------------------
    Item Name: Vuexy - Vuejs, HTML & Laravel Admin Dashboard Template
      Author: Pixinvent
    Author URL: http://www.themeforest.net/user/pixinvent
========================================================================================== -->

<template>
<div class="ca">
    <!-- Encabezado: asignatura propia y regreso -->
    <EncabezadoCurso :titulo="nombre_asignatura" :subtitulo="'Asignatura creada por ti · ' + curso.length + (curso.length === 1 ? ' curso' : ' cursos')" icono="FolderIcon" color="verde" regresarA="/docente/libros2?tab=asignaturas" />

    <!-- Pestañas -->
    <vs-tabs v-model="tabIdx" color="primary" class="ca-tabs" alignment="left">
        <vs-tab :label="'Cursos (' + curso.length + ')'" icon-pack="feather" icon="icon-users"></vs-tab>
        <vs-tab label="Recursos adicionales" icon-pack="feather" icon="icon-book"></vs-tab>
    </vs-tabs>

    <!-- Cursos -->
    <section v-show="tab === 'cursos'" class="ca-seccion">
        <div v-if="curso.length" class="ca-barra">
            <vs-button color="primary" icon-pack="feather" icon="icon-plus" @click="nuevoCurso()">Crear curso</vs-button>
        </div>
        <p v-if="cargando" class="ca-desc">Cargando tus cursos…</p>
        <vx-card v-else-if="!curso.length">
            <div class="ca-vacio">
                <feather-icon icon="UsersIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="{ background: 'rgba(var(--vs-primary),.15)' }" />
                <p class="ca-vacio-titulo">Todavía no tienes cursos con esta asignatura</p>
                <p class="ca-desc">Crea un curso para obtener su código, compartirlo con tus estudiantes y crear tareas, foros y evaluaciones.</p>
                <vs-button color="primary" @click="nuevoCurso()">Crear mi primer curso</vs-button>
            </div>
        </vx-card>
        <ul v-else class="ca-cursos">
            <li v-for="section in curso" :key="section.idcurso" class="ca-item">
                <vx-card class="ca-curso">
                    <div class="ca-curso-cab" role="button" tabindex="0" @click="verClase(section)" @keyup.enter.self="verClase(section)">
                        <vs-avatar color="primary" icon-pack="feather" icon="icon-users" size="42px" class="flex-shrink-0" />
                        <div class="ca-curso-texto">
                            <h3 class="ca-curso-nombre">{{ section.nombre }} {{ section.seccion }}</h3>
                            <vs-chip v-if="section.aula" color="primary" transparent class="ca-curso-aula">{{ section.aula }}</vs-chip>
                        </div>
                    </div>
                    <div class="ca-curso-cuerpo">
                        <span class="ca-curso-codigo-etq">Código de la clase</span>
                        <vs-chip class="ca-curso-codigo" color="dark" transparent>{{ section.codigo }}</vs-chip>
                        <vs-button type="flat" color="primary" radius icon-pack="feather" icon="icon-copy" title="Copiar código" aria-label="Copiar código" @click="copiarCodigo(section.codigo)" />
                    </div>
                    <div class="ca-curso-pie">
                        <vs-button class="ca-btn-ver" color="primary" icon-pack="feather" icon="icon-eye" @click="verClase(section)">Ver curso</vs-button>
                        <vs-button type="border" color="primary" icon-pack="feather" icon="icon-edit" title="Editar curso" aria-label="Editar curso" @click="nuevoCurso(section)" />
                        <vs-button type="border" color="danger" icon-pack="feather" icon="icon-trash" title="Eliminar curso" aria-label="Eliminar curso" @click="eliminar(); idcurso = section.idcurso" />
                    </div>
                </vx-card>
            </li>
        </ul>
    </section>

    <section v-show="tab === 'recursos'" class="ca-seccion">
        <p class="ca-desc">Las asignaturas propias no tienen libro ni unidades. Para ellas tienes estas herramientas.</p>
        <ul class="ca-recursos">
            <li>
                <router-link to="/docente/a_vpublicaciones" class="ca-recurso">
                    <vx-card class="ca-recurso-card">
                        <feather-icon icon="FileTextIcon" svgClasses="w-5 h-5" class="ca-recurso-icono p-3 inline-flex rounded-full text-primary" :style="{ background: 'rgba(var(--vs-primary),.15)' }" />
                        <span class="ca-recurso-texto"><span class="ca-recurso-nombre">Artículos pedagógicos</span><span class="ca-recurso-sub">Lecturas para tu práctica docente.</span></span>
                        <feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" />
                    </vx-card>
                </router-link>
            </li>
            <li v-if="grupo_usuario == 6">
                <router-link to="/docente/glosario" class="ca-recurso">
                    <vx-card class="ca-recurso-card">
                        <feather-icon icon="BookIcon" svgClasses="w-5 h-5" class="ca-recurso-icono p-3 inline-flex rounded-full text-primary" :style="{ background: 'rgba(var(--vs-primary),.15)' }" />
                        <span class="ca-recurso-texto"><span class="ca-recurso-nombre">Glosario</span><span class="ca-recurso-sub">Diccionario de términos.</span></span>
                        <feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" />
                    </vx-card>
                </router-link>
            </li>
        </ul>
    </section>

    <!-- Crear / editar curso -->
    <vs-popup class="ca-popup" :title="tituloModalCurso" :active.sync="modalCurso" v-if="modalCurso">
        <NuevoCursoVue :libros="comoLibro" :docente="usuario" :editarCurso="cursoEditar" propia @cursoCreadoOk="cursoGuardado" @cancelar="modalCurso = false" />
    </vs-popup>
</div>
</template>


<script>
import Vue from 'vue'
import axios from 'axios'
import vSelect from 'vue-select'
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
const NuevoCursoVue = () => import('@/views/cursos/nuevoCurso.vue')
Vue.use(axios)

export default {
    data() {
        return {
            popupActive: false,
            instituciones: [],
            ciudades: [],
            ciudad: '',
            institucion: '',
            curso: [],
            usuario: [],
            idcurso: '',
            promptCargarAsig: false,
            currentx: 1,
            otraActivo: false,
            nombre_otra_asignatura: '',
            nombre_asignatura: '',
            type: 'margin',
            grupo_usuario: '',
            cargando: true,
            modalCurso: false,
            cursoEditar: {},
            tituloModalCurso: '',
            tab: this.$route.query.tab === 'recursos' ? 'recursos' : 'cursos',
        }
    },
    created() {
        this.usuario = JSON.parse(localStorage.getItem('usuario'));
        this.nombre_asignatura = localStorage.nombreasignatura
        this.id_asignatura = localStorage.idasignatura
        this.grupo_usuario = this.usuario.id_group;
    },
    // vs-popup se mueve a <body>: al salir de la pantalla se quita para que no quede abierto sobre la siguiente
    beforeDestroy() {
        this.$children.forEach(c => { if (c.$options.name === 'VsPopup' && c.$el && c.$el.parentNode) c.$el.parentNode.removeChild(c.$el) })
    },
    computed: {
        // pestaña activa (0 cursos, 1 recursos) para vs-tabs
        tabIdx: {
            get() { return this.tab === 'recursos' ? 1 : 0 },
            set(i) { this.cambiarTab(i === 1 ? 'recursos' : 'cursos') },
        },
        // El formulario de curso trabaja con un libro: aquí la asignatura hace de libro
        comoLibro() {
            return [{ nombrelibro: this.nombre_asignatura, asignatura_idasignatura: this.id_asignatura }]
        },
    },
    methods: {
        getCurso() {
            let me = this;
            this.$http.get(this.$server_url+'curso_asig_docente/' + me.id_asignatura)
                .then(function (response) {
                    me.curso = response.data;
                    me.cargando = false;
                })
                .catch(function (error) { me.cargando = false; })
        },
        verClase(section) {
            localStorage.nombrelibroSelec = section.nombre + ' ' + section.seccion;
            localStorage.nombre_curso = section.nombre + ' ' + section.seccion;
            localStorage.codigo = section.codigo;
            localStorage.idcurso = section.idcurso;

            this.$router.push(`/docente/libro/desglose_asig_docente`);
        },
        // La pestaña queda en la URL: al volver desde un recurso se regresa a la misma pestaña
        cambiarTab(id) {
            this.tab = id
            const query = Object.assign({}, this.$route.query)
            if (id === 'cursos') delete query.tab
            else query.tab = id
            this.$router.replace({ query }).catch(() => {})
        },
        copiarCodigo(codigo) {
            const ok = () => this.$vs.notify({ color: 'success', title: 'Código copiado', text: codigo });
            if (navigator.clipboard) navigator.clipboard.writeText(codigo).then(ok).catch(() => {});
        },
        nuevoCurso(curso) {
            localStorage.idcurso = '';
            this.cursoEditar = curso || {};
            this.tituloModalCurso = curso ? 'Editar curso' : 'Agregar curso';
            this.modalCurso = true;
        },
        cursoGuardado(ok) {
            if (!ok) return;
            this.modalCurso = false;
            this.getCurso();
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
            this.$http.get(this.$server_url+"eliminarCurso?idcurso=" + me.idcurso)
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

    },
    components: {
        'v-select': vSelect,
        EncabezadoCurso,
        NuevoCursoVue,
    },
    mounted() {
        this.getCurso();
    }
}
</script>

<style scoped>
/* Solo acomodo (flex/grid/espaciado); el aspecto lo ponen los componentes Vuexy */
.ca-desc { margin: 2px 0 0; font-size: 0.875rem; opacity: 0.7; }
.ca-tabs { margin-bottom: 16px; }
.ca-barra { display: flex; justify-content: flex-end; margin-bottom: 14px; }
.ca-vacio { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 16px; text-align: center; }
.ca-vacio-titulo { margin: 0; font-weight: 600; }
.ca-cursos, .ca-recursos { display: grid; grid-template-columns: 1fr; gap: 14px; margin: 0; padding: 0; list-style: none; }
.ca-recursos { margin-top: 14px; }
.ca-item { display: flex; }
.ca-curso { width: 100%; margin-bottom: 0; }
.ca-curso >>> .vx-card__body { display: flex; flex-direction: column; gap: 14px; height: 100%; padding: 1.25rem; }
.ca-curso-cab { display: flex; align-items: center; gap: 12px; cursor: pointer; }
.ca-curso-texto { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 2px; }
.ca-curso-aula { margin: 0; }
.ca-curso-nombre { margin: 0; font-size: 1rem; font-weight: 600; line-height: 1.3; overflow-wrap: anywhere; }
.ca-curso-cuerpo { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.ca-curso-cuerpo .vs-button:last-child { margin-left: auto; }
.ca-curso-codigo-etq { font-size: 0.72rem; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.7; }
.ca-curso-codigo { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-weight: 600; letter-spacing: 0.04em; }
.ca-curso-codigo >>> .vs-chip--text { font-family: inherit; font-weight: inherit; letter-spacing: inherit; }
.ca-curso-pie { display: flex; align-items: center; gap: 8px; margin-top: auto; }
.ca-btn-ver { flex: 1; }
.ca-recurso { display: block; color: inherit; text-decoration: none; }
.ca-recurso-card { margin-bottom: 0; transition: box-shadow 0.2s ease; }
.ca-recurso-card:hover { box-shadow: 0 8px 22px rgba(15, 23, 42, 0.14); }
.ca-recurso-card >>> .vx-card__body { display: flex; align-items: center; gap: 12px; padding: 14px; }
.ca-recurso-icono { flex-shrink: 0; }
.ca-recurso-texto { display: flex; flex: 1; flex-direction: column; min-width: 0; }
.ca-recurso-nombre { font-size: 0.95rem; font-weight: 600; }
.ca-recurso-sub { font-size: 0.8rem; opacity: 0.7; }
.ca-popup >>> .vs-popup { width: 640px; max-width: calc(100vw - 16px); }
@media (min-width: 640px) { .ca-cursos, .ca-recursos { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (min-width: 1280px) { .ca-cursos { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
</style>
