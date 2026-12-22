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
    <!-- Volver -->
    <button type="button" class="ca-volver" title="Regresar a la pantalla anterior" aria-label="Regresar a la pantalla anterior" @click="volver">
        <feather-icon icon="ArrowLeftIcon" svgClasses="w-5 h-5" /> Regresar
    </button>

    <!-- Encabezado -->
    <header class="ca-cab">
        <span class="ca-cab-icono"><feather-icon icon="FolderIcon" svgClasses="w-7 h-7" /></span>
        <div class="ca-cab-texto">
            <p class="ca-etiqueta">Asignatura creada por ti</p>
            <h1 class="ca-h1">{{ nombre_asignatura }}</h1>
            <p class="ca-resumen">
                <span><feather-icon icon="UsersIcon" svgClasses="w-4 h-4" /> {{ curso.length }} {{ curso.length === 1 ? 'curso' : 'cursos' }}</span>
            </p>
        </div>
    </header>

    <!-- Pestañas -->
    <div class="ca-tabs" role="tablist">
        <button type="button" role="tab" class="ca-tab" :class="{ 'ca-tab-activa': tab === 'cursos' }" :aria-selected="String(tab === 'cursos')" @click="cambiarTab('cursos')">
            <feather-icon icon="UsersIcon" svgClasses="w-4 h-4" /> Cursos <span class="ca-cuenta">{{ curso.length }}</span>
        </button>
        <button type="button" role="tab" class="ca-tab" :class="{ 'ca-tab-activa': tab === 'recursos' }" :aria-selected="String(tab === 'recursos')" @click="cambiarTab('recursos')">
            <feather-icon icon="BookIcon" svgClasses="w-4 h-4" /> Recursos adicionales
        </button>
    </div>

    <!-- Cursos -->
    <section v-show="tab === 'cursos'" class="ca-seccion" role="tabpanel">
        <div v-if="curso.length" class="ca-barra">
            <button type="button" class="ca-boton" @click="nuevoCurso()">
                <feather-icon icon="PlusIcon" svgClasses="w-4 h-4" /> Crear curso
            </button>
        </div>
        <div v-if="cargando" class="ca-aviso">Cargando tus cursos…</div>
        <div v-else-if="!curso.length" class="ca-vacio">
            <span class="ca-vacio-icono"><feather-icon icon="UsersIcon" svgClasses="w-6 h-6" /></span>
            <p class="ca-vacio-titulo">Todavía no tienes cursos con esta asignatura</p>
            <p class="ca-desc">Crea un curso para obtener su código, compartirlo con tus estudiantes y crear tareas, foros y evaluaciones.</p>
            <button type="button" class="ca-boton" @click="nuevoCurso()">Crear mi primer curso</button>
        </div>
        <ul v-else class="ca-cursos">
            <li v-for="section in curso" :key="section.idcurso" class="ca-curso">
                <a href="#" class="ca-curso-cab" @click.prevent="verClase(section)">
                    <span class="ca-curso-nombre">{{ section.nombre }} {{ section.seccion }}</span>
                    <span v-if="section.aula" class="ca-curso-aula">{{ section.aula }}</span>
                </a>
                <div class="ca-curso-cuerpo">
                    <span class="ca-curso-codigo-etq">Código de la clase</span>
                    <span class="ca-curso-codigo">{{ section.codigo }}</span>
                </div>
                <div class="ca-curso-pie">
                    <button type="button" class="ca-accion" @click="verClase(section)"><feather-icon icon="SearchIcon" svgClasses="w-4 h-4" /> Ver</button>
                    <button type="button" class="ca-accion" @click="copiarCodigo(section.codigo)"><feather-icon icon="CopyIcon" svgClasses="w-4 h-4" /> Copiar</button>
                    <button type="button" class="ca-accion" @click="nuevoCurso(section)"><feather-icon icon="EditIcon" svgClasses="w-4 h-4" /> Editar</button>
                    <button type="button" class="ca-accion ca-accion-peligro" title="Eliminar curso" aria-label="Eliminar curso" @click="eliminar(); idcurso = section.idcurso"><feather-icon icon="TrashIcon" svgClasses="w-4 h-4" /></button>
                </div>
            </li>
        </ul>
    </section>

    <section v-show="tab === 'recursos'" class="ca-seccion" role="tabpanel">
        <p class="ca-desc">Las asignaturas propias no tienen libro ni unidades. Para ellas tienes estas herramientas.</p>
        <ul class="ca-recursos">
            <li>
                <router-link to="/docente/a_vpublicaciones" class="ca-recurso">
                    <span class="ca-recurso-icono ca-azul"><feather-icon icon="FileTextIcon" svgClasses="w-5 h-5" /></span>
                    <span class="ca-recurso-texto"><span class="ca-recurso-nombre">Artículos pedagógicos</span><span class="ca-recurso-sub">Lecturas para tu práctica docente.</span></span>
                    <feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" class="ca-flecha" />
                </router-link>
            </li>
            <li v-if="grupo_usuario == 6">
                <router-link to="/docente/glosario" class="ca-recurso">
                    <span class="ca-recurso-icono ca-violeta"><feather-icon icon="BookIcon" svgClasses="w-5 h-5" /></span>
                    <span class="ca-recurso-texto"><span class="ca-recurso-nombre">Glosario</span><span class="ca-recurso-sub">Diccionario de términos.</span></span>
                    <feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" class="ca-flecha" />
                </router-link>
            </li>
        </ul>
    </section>

    <!-- Crear / editar curso -->
    <vs-popup :title="tituloModalCurso" :active.sync="modalCurso" v-if="modalCurso">
        <NuevoCursoVue :libros="comoLibro" :docente="usuario" :editarCurso="cursoEditar" propia @cursoCreadoOk="cursoGuardado" @cancelar="modalCurso = false" />
    </vs-popup>
</div>
</template>

<script>
import Vue from 'vue'
import axios from 'axios'
import vSelect from 'vue-select'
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
    computed: {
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
        // Flecha: vuelve a la pantalla en la que estaba
        volver() {
            if (window.history.length > 1) this.$router.back()
            else this.$router.push('/docente/libros2?tab=asignaturas')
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
                title: `Eliminar Curso`,
                text: 'Seguro desea eliminar?',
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
        NuevoCursoVue,
    },
    mounted() {
        this.getCurso();
    }
}
</script>

<style scoped>
.ca{ max-width: 1100px; }
.ca-volver{ display: inline-flex; align-items: center; gap: 6px; margin-bottom: 12px; padding: 7px 14px 7px 10px; font-size: 0.875rem; font-weight: 500; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 999px; cursor: pointer; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06); transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease; }
.ca-volver:hover{ color: #0369a1; background: #f0f9ff; border-color: #bae6fd; }
.ca-desc{ margin: 2px 0 0; font-size: 0.875rem; color: #64748b; }
.ca-aviso{ padding: 24px; text-align: center; font-size: 0.875rem; color: #64748b; }
.ca-cab{ display: flex; align-items: center; flex-wrap: wrap; gap: 16px; margin-bottom: 20px; padding: 16px 20px; background: linear-gradient(135deg, #f0f9ff 0%, #fff 60%); border: 1px solid #e2e8f0; border-radius: 16px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.ca-cab-icono{ flex-shrink: 0; display: grid; place-items: center; width: 56px; height: 56px; border-radius: 14px; background: #0284c7; color: #fff; }
.ca-cab-texto{ flex: 1; min-width: 12rem; }
.ca-etiqueta{ margin: 0; font-size: 0.72rem; font-weight: 600; letter-spacing: 0.05em; text-transform: uppercase; color: #0369a1; }
.ca-h1{ margin: 2px 0 0; font-size: 1.5rem; font-weight: 600; letter-spacing: -0.01em; color: #0f172a; text-transform: capitalize; word-break: break-word; }
.ca-resumen{ margin: 6px 0 0; display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: 0.875rem; color: #64748b; }
.ca-resumen span{ display: inline-flex; align-items: center; gap: 6px; }
.ca-barra{ display: flex; justify-content: flex-end; margin-bottom: 12px; }
.ca-boton{ display: inline-flex; align-items: center; gap: 6px; padding: 9px 16px; font-size: 0.875rem; font-weight: 600; color: #fff !important; background: #0284c7; border: 0; border-radius: 10px; cursor: pointer; text-decoration: none; transition: background 0.15s ease; }
.ca-boton:hover{ background: #0369a1; }
.ca-seccion{ margin-bottom: 32px; }
.ca-h2{ margin: 0 0 12px; display: flex; align-items: center; gap: 8px; font-size: 1.05rem; font-weight: 600; color: #1e293b; }
.ca-seccion .ca-desc{ margin: -6px 0 12px; }
.ca-cuenta{ padding: 0 8px; font-size: 0.75rem; font-weight: 600; line-height: 1.4rem; color: #0369a1; background: #e0f2fe; border-radius: 999px; }

.ca-vacio{ display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 20px 16px; text-align: center; border: 1px dashed #cbd5e1; border-radius: 16px; background: #fff; }
.ca-vacio .ca-desc{ max-width: 26rem; margin-bottom: 8px; }
.ca-vacio-icono{ display: grid; place-items: center; width: 48px; height: 48px; border-radius: 999px; background: #f1f5f9; color: #94a3b8; }
.ca-vacio-titulo{ margin: 0; font-weight: 600; color: #334155; }

.ca-cursos{ list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr; gap: 16px; }
.ca-curso{ display: flex; flex-direction: column; overflow: hidden; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); transition: transform 0.15s ease, box-shadow 0.15s ease; }
.ca-curso:hover{ transform: translateY(-2px); box-shadow: 0 6px 16px rgba(15, 23, 42, 0.1); }
.ca-curso-cab{ display: block; padding: 14px 16px; color: #fff !important; background: linear-gradient(135deg, #0284c7, #0ea5e9); text-decoration: none; }
.ca-curso-nombre{ display: block; font-size: 1.05rem; font-weight: 600; }
.ca-curso-aula{ display: block; margin-top: 2px; font-size: 0.8rem; opacity: 0.9; }
.ca-curso-cuerpo{ flex: 1; padding: 14px 16px; }
.ca-curso-codigo-etq{ display: block; font-size: 0.75rem; color: #64748b; }
.ca-curso-codigo{ display: block; margin-top: 2px; font-family: ui-monospace, Consolas, monospace; font-size: 1.15rem; font-weight: 700; letter-spacing: 0.04em; color: #0f172a; }
.ca-curso-pie{ display: flex; flex-wrap: wrap; gap: 4px; padding: 8px 10px; border-top: 1px solid #f1f5f9; }
.ca-accion{ display: inline-flex; align-items: center; gap: 4px; padding: 6px 10px; font-size: 0.8rem; font-weight: 500; color: #0369a1; background: none; border: 0; border-radius: 8px; cursor: pointer; }
.ca-accion:hover{ background: #f0f9ff; }
.ca-accion-peligro{ margin-left: auto; color: #dc2626; }
.ca-accion-peligro:hover{ background: #fef2f2; }

.ca-tabs{ display: flex; gap: 4px; margin-bottom: 20px; overflow-x: auto; border-bottom: 1px solid #e2e8f0; scrollbar-width: none; }
.ca-tabs::-webkit-scrollbar{ display: none; }
.ca-tab{ display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; margin-bottom: -1px; padding: 10px 16px; font-size: 0.9rem; font-weight: 500; color: #64748b; background: none; border: 0; border-bottom: 2px solid transparent; cursor: pointer; transition: color 0.15s ease, border-color 0.15s ease; }
.ca-tab:hover{ color: #0f172a; }
.ca-tab-activa{ color: #0369a1; border-bottom-color: #0284c7; font-weight: 600; }
.ca-recursos{ list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr; gap: 12px; }
.ca-recurso{ display: flex; align-items: center; gap: 12px; padding: 14px 16px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); text-decoration: none; transition: transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease; }
.ca-recurso:hover{ transform: translateY(-2px); border-color: #7dd3fc; box-shadow: 0 6px 16px rgba(15, 23, 42, 0.08); }
.ca-flecha{ flex-shrink: 0; color: #cbd5e1; }
.ca-recurso-icono{ flex-shrink: 0; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 10px; }
.ca-azul{ background: #f0f9ff; color: #0284c7; }
.ca-violeta{ background: #f5f3ff; color: #7c3aed; }
.ca-recurso-texto{ min-width: 0; }
.ca-recurso-nombre{ display: block; font-size: 0.95rem; font-weight: 600; color: #0f172a; line-height: 1.2; }
.ca-recurso-sub{ display: block; font-size: 0.8rem; color: #64748b; }

@media (min-width: 640px){
  .ca-cursos{ grid-template-columns: repeat(2, 1fr); }
  .ca-recursos{ grid-template-columns: repeat(2, 1fr); }
}
@media (min-width: 1100px){
  .ca-cursos{ grid-template-columns: repeat(3, 1fr); }
}
/* ==== modo oscuro (generado) ==== */
body.theme-dark .ca-volver { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .ca-volver:hover { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); border-color: hsla(201,70%,60%,.45); }
body.theme-dark .ca-desc { color: #c2c6dc; }
body.theme-dark .ca-aviso { color: #c2c6dc; }
body.theme-dark .ca-cab { border: 1px solid #414561; }
body.theme-dark .ca-etiqueta { color: hsl(201,75%,74%); }
body.theme-dark .ca-h1 { color: #ebeefd; }
body.theme-dark .ca-resumen { color: #c2c6dc; }
body.theme-dark .ca-h2 { color: #ebeefd; }
body.theme-dark .ca-cuenta { color: hsl(201,75%,74%); background: hsla(204,94%,60%,.16); }
body.theme-dark .ca-vacio { border: 1px dashed #414561; background: #171e49; }
body.theme-dark .ca-vacio-icono { background: #222a5c; color: #9aa3c7; }
body.theme-dark .ca-vacio-titulo { color: #ebeefd; }
body.theme-dark .ca-curso { background: #171e49; border: 1px solid #414561; }
body.theme-dark .ca-curso-codigo-etq { color: #c2c6dc; }
body.theme-dark .ca-curso-codigo { color: #ebeefd; }
body.theme-dark .ca-curso-pie { border-top: 1px solid #414561; }
body.theme-dark .ca-accion { color: hsl(201,75%,74%); }
body.theme-dark .ca-accion:hover { background: hsla(204,100%,60%,.16); }
body.theme-dark .ca-accion-peligro { color: hsl(0,75%,74%); }
body.theme-dark .ca-accion-peligro:hover { background: hsla(0,86%,60%,.16); }
body.theme-dark .ca-tabs { border-bottom: 1px solid #414561; }
body.theme-dark .ca-tab { color: #c2c6dc; }
body.theme-dark .ca-tab:hover { color: #ebeefd; }
body.theme-dark .ca-tab-activa { color: hsl(201,75%,74%); }
body.theme-dark .ca-recurso { background: #171e49; border: 1px solid #414561; }
body.theme-dark .ca-recurso:hover { border-color: hsla(199,70%,60%,.45); }
body.theme-dark .ca-flecha { color: #9aa3c7; }
body.theme-dark .ca-azul { background: hsla(204,100%,60%,.16); color: hsl(200,75%,74%); }
body.theme-dark .ca-violeta { background: hsla(250,100%,60%,.16); color: hsl(262,75%,74%); }
body.theme-dark .ca-recurso-nombre { color: #ebeefd; }
body.theme-dark .ca-recurso-sub { color: #c2c6dc; }
/* ==== fin modo oscuro ==== */
</style>
