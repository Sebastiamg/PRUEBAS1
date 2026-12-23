<template>
<div class="su">
    <encabezado-curso titulo="Simuladores"
        :subtitulo="esDocente ? 'Practica con simuladores de tu libro y asígnalos a tus cursos.' : 'Practica con los simuladores que tu profesor asignó a tu curso.'"
        icono="MonitorIcon" color="violeta" :regresar-a="esDocente ? '/docente/libro/desgloselibro?tab=recursos' : '/home'">
        <vs-button type="border" color="primary" icon-pack="feather" icon="icon-refresh-cw" :disabled="cargando" @click="cargar()">Recargar</vs-button>
    </encabezado-curso>

    <vx-card v-if="simuladores.length" class="su-barra">
        <div class="su-barra-int">
            <span class="su-total">{{ filtrados.length }} {{ filtrados.length === 1 ? 'simulador' : 'simuladores' }}</span>
            <div class="su-herramientas">
                <vs-input v-if="simuladores.length > 4" v-model="busqueda" class="su-buscar" icon-pack="feather" icon="icon-search" placeholder="Buscar simulador…" aria-label="Buscar simulador" />
                <ToggleVista v-model="vista" clave="simuladores" />
            </div>
        </div>
    </vx-card>

    <p v-if="cargando && !simuladores.length" class="su-aviso" role="status">Cargando simuladores…</p>
    <vx-card v-else-if="error">
        <div class="su-vacio">
            <feather-icon icon="AlertTriangleIcon" svgClasses="w-8 h-8 text-danger" />
            <p class="su-vacio-titulo">No se pudieron cargar los simuladores</p>
            <vs-button color="primary" type="filled" @click="cargar()">Reintentar</vs-button>
        </div>
    </vx-card>
    <vx-card v-else-if="!simuladores.length">
        <div class="su-vacio">
            <feather-icon icon="MonitorIcon" svgClasses="w-8 h-8" class="su-vacio-icono" />
            <p class="su-vacio-titulo">{{ esDocente ? 'Este libro todavía no tiene simuladores' : 'Todavía no tienes simuladores' }}</p>
            <p class="su-desc">{{ esDocente ? 'Cuando Prolipa publique simuladores para este libro, los verás aquí.' : 'Cuando tu profesor asigne un simulador a tu curso, aparecerá aquí.' }}</p>
        </div>
    </vx-card>
    <p v-else-if="!filtrados.length" class="su-aviso">Ningún simulador coincide con «{{ busqueda }}».</p>

    <ul v-else :class="vista === 'lista' ? 'su-filas' : 'su-lista'">
        <li v-for="s in visibles" :key="s.simulador_id" class="su-li">
            <vx-card class="su-tarjeta" :class="{ 'su-fila': vista === 'lista' }">
                <div class="su-int">
                    <div class="su-cab">
                        <vs-avatar class="su-icono" :color="embebido(s) ? 'primary' : 'dark'" icon-pack="feather" :icon="embebido(s) ? 'icon-monitor' : 'icon-external-link'" />
                        <vs-chip class="su-tipo" :color="embebido(s) ? 'primary' : 'dark'">{{ embebido(s) ? 'Dentro de la plataforma' : 'Enlace externo' }}</vs-chip>
                    </div>
                    <div class="su-textos">
                        <p v-if="esDocente && s.nombreasignatura" class="su-asignatura">{{ s.nombreasignatura }}</p>
                        <h3 class="su-nombre">{{ s.nombre }}</h3>
                        <p class="su-descripcion">{{ s.descripcion }}</p>
                    </div>
                    <div class="su-acciones">
                        <vs-button size="small" color="primary" type="filled" icon-pack="feather" :icon="embebido(s) ? 'icon-play' : 'icon-external-link'" @click="abrir(s)">{{ embebido(s) ? 'Abrir' : 'Abrir enlace' }}</vs-button>
                        <vs-button v-if="tieneTutorial(s)" size="small" type="border" color="primary" icon-pack="feather" icon="icon-video" :href="s.link_tutorial" :target="true">Tutorial</vs-button>
                        <span class="su-espacio"></span>
                        <vs-button v-if="esDocente" size="small" type="border" color="warning" icon-pack="feather" icon="icon-folder-plus" @click="abrirCursos(s)">Cursos</vs-button>
                    </div>
                </div>
            </vx-card>
        </li>
    </ul>

    <vs-pagination v-if="totalPaginas > 1" class="su-paginas" :total="totalPaginas" v-model="pagina" />

    <!-- Asignar a cursos (docente) -->
    <vs-popup :title="'Asignar a cursos' + (simuladorActual ? ' · ' + simuladorActual.nombre : '')" :active.sync="popupCursos">
        <p v-if="cargandoCursos" class="su-aviso" role="status">Cargando tus cursos…</p>
        <p v-else-if="!cursosDocente.length" class="su-aviso">No tienes cursos activos para este libro.</p>
        <ul v-else class="su-cursos">
            <li v-for="c in cursosDocente" :key="c.codigo">
                <vx-card class="su-curso" card-border no-shadow>
                    <div class="su-curso-int">
                        <vs-avatar color="primary" icon-pack="feather" icon="icon-folder" />
                        <div class="su-curso-textos">
                            <p class="su-curso-nombre">{{ c.nombre }}</p>
                            <p class="su-curso-codigo">{{ c.codigo }}</p>
                        </div>
                        <vs-chip v-if="asignacion(c)" color="success">Asignado</vs-chip>
                        <vs-button v-if="asignacion(c)" size="small" type="border" color="danger" icon-pack="feather" icon="icon-x" :disabled="procesando === c.codigo" @click="quitar(c)">Quitar</vs-button>
                        <vs-button v-else size="small" type="filled" color="primary" icon-pack="feather" icon="icon-plus" :disabled="procesando === c.codigo" @click="asignar(c)">Asignar</vs-button>
                    </div>
                </vx-card>
            </li>
        </ul>
    </vs-popup>
</div>
</template>

<script>
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
import ToggleVista from '@/views/estudiantes/componentes/ToggleVista.vue'

const quitarTildes = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/**
 * Simuladores del docente (los de su libro, con opción de asignarlos a sus cursos) y del estudiante
 * (los que su profesor asignó a su curso). Mismos endpoints de siempre (SimuladorController).
 */
export default {
    name: 'SimuladorUsuario',
    components: { EncabezadoCurso, ToggleVista },
    data() {
        return {
            usuario: {},
            simuladores: [],
            cargando: true,
            error: false,
            busqueda: '',
            vista: 'cuadricula',
            pagina: 1,
            porPagina: 9,
            // Asignación a cursos (docente)
            modalCursos: false,
            simuladorActual: null,
            cursosDocente: [],
            cursoSimuladores: [],
            cargandoCursos: false,
            procesando: '',
        }
    },
    computed: {
        esDocente() { return this.usuario.id_group == '6' },
        filtrados() {
            const q = quitarTildes(this.busqueda.trim())
            return q ? this.simuladores.filter((s) => quitarTildes(s.nombreasignatura + ' ' + s.nombre + ' ' + s.descripcion).includes(q)) : this.simuladores
        },
        // el diálogo de cursos (vs-popup) se sincroniza con modalCursos
        popupCursos: {
            get() { return this.modalCursos },
            set(v) { this.modalCursos = v },
        },
        totalPaginas() { return Math.max(1, Math.ceil(this.filtrados.length / this.porPagina)) },
        visibles() { return this.filtrados.slice((this.pagina - 1) * this.porPagina, this.pagina * this.porPagina) },
    },
    watch: {
        busqueda() { this.pagina = 1 },
        totalPaginas(n) { if (this.pagina > n) this.pagina = n },
    },
    created() {
        this.usuario = JSON.parse(localStorage.getItem('usuario')) || {}
        this.cargar()
    },
    methods: {
        notificar(text, color = 'primary') {
            this.$vs.notify({ text, color, time: 4000, iconPack: 'feather', icon: color === 'success' ? 'icon-check' : 'icon-alert-triangle' })
        },

        // ---------- Lista ----------
        cargar() {
            let url = null
            if (this.usuario.id_group == '6') url = 'simulador?asignatura=yes&idasignatura=' + localStorage.getItem('idasignatura')
            else if (this.usuario.id_group == '4') url = 'simulador?estudiante=yes&codigo_curso=' + localStorage.getItem('codigo_curso')
            if (!url) { this.cargando = false; return Promise.resolve() }
            this.cargando = true
            this.error = false
            return this.$http.get(this.$server_url + url)
                .then((res) => { this.simuladores = Array.isArray(res.data) ? res.data : [] })
                .catch(() => { this.error = true })
                .finally(() => { this.cargando = false })
        },
        embebido(s) { return s.tipo_ruta == 2 },
        tieneTutorial(s) { return s.link_tutorial && s.link_tutorial !== 'null' && s.link_tutorial !== '' },
        abrir(s) {
            if (this.embebido(s)) {
                // Ruta Prolipa / HTML propio: se abre en la página embebida, como siempre
                localStorage.setItem('simulador_url', s.link)
                localStorage.setItem('simulador_nombre', s.nombre || '')
                localStorage.setItem('simulador_asignatura', s.nombreasignatura || '')
                localStorage.setItem('simulador_tutorial', this.tieneTutorial(s) ? s.link_tutorial : '')
                window.open('/admin/simulador/ruta', '_blank')
            } else {
                window.open(s.link, '_blank', 'noopener')
            }
        },

        // ---------- Cursos (docente) ----------
        abrirCursos(s) {
            this.simuladorActual = s
            this.cursosDocente = []
            this.cursoSimuladores = []
            this.modalCursos = true
            this.cargandoCursos = true
            this.getCursos().finally(() => { this.cargandoCursos = false })
        },
        cerrarCursos() { this.modalCursos = false },
        getCursos() {
            const fd = new FormData()
            fd.append('simulador_id', this.simuladorActual.simulador_id)
            fd.append('id_usuario', this.usuario.idusuario)
            fd.append('id_asignatura', localStorage.idasignatura)
            return this.$http.post(this.$server_url + 'cursosLibrosSimulador', fd)
                .then((res) => { this.cursosDocente = res.data.cursos || []; this.cursoSimuladores = res.data.simuladores || [] })
                .catch(() => this.notificar('No se pudieron cargar tus cursos.', 'danger'))
        },
        // La asignación de este simulador en ese curso, si existe
        asignacion(c) { return this.cursoSimuladores.find((x) => x.codigo_curso == c.codigo) || null },
        asignar(c) {
            const fd = new FormData()
            fd.append('codigo_curso', c.codigo)
            fd.append('simulador_id', this.simuladorActual.simulador_id)
            this.procesando = c.codigo
            return this.$http.post(this.$server_url + 'asignarSimulador', fd)
                .then((res) => { this.notificar(typeof res.data === 'string' ? res.data : 'Simulador asignado', 'success'); return this.getCursos() })
                .catch(() => this.notificar('No se pudo asignar el simulador.', 'danger'))
                .finally(() => { this.procesando = '' })
        },
        quitar(c) {
            const a = this.asignacion(c)
            if (!a) return
            const fd = new FormData()
            fd.append('codigo_curso', a.codigo_curso)
            fd.append('simulador_curso_id', a.simulador_curso_id)
            this.procesando = c.codigo
            return this.$http.post(this.$server_url + 'quitarSimulador', fd)
                .then((res) => { this.notificar(typeof res.data === 'string' ? res.data : 'Simulador quitado del curso', 'success'); return this.getCursos() })
                .catch(() => this.notificar('No se pudo quitar el simulador.', 'danger'))
                .finally(() => { this.procesando = '' })
        },
    },
}
</script>

<style scoped>
/* Solo acomodo: tarjetas, botones, chips, avatares, campo, paginación y diálogo son componentes de Vuexy */
.su { max-width: 1200px; }
.su-desc { margin: 2px 0 0; font-size: 0.875rem; opacity: 0.7; }
.su-aviso { padding: 24px; text-align: center; font-size: 0.875rem; opacity: 0.7; }

/* Barra */
.su-barra-int { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; }
.su-total { font-size: 0.85rem; font-weight: 600; }
.su-herramientas { display: flex; flex: 1; align-items: center; justify-content: flex-end; gap: 10px; }
.su-buscar { flex: 1; min-width: 12rem; max-width: 22rem; }

/* Vacío */
.su-vacio { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 16px 0; text-align: center; }
.su-vacio-icono { opacity: 0.5; }
.su-vacio-titulo { margin: 0; font-weight: 600; }

/* Tarjetas */
.su-lista { display: grid; grid-template-columns: repeat(auto-fill, minmax(310px, 1fr)); gap: 14px; margin: 0; padding: 0; list-style: none; }
.su-li { display: flex; }
.su-tarjeta { width: 100%; margin-bottom: 0; }
.su-int { display: flex; flex-direction: column; height: 100%; }
.su-cab { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 12px; }
.su-asignatura { margin: 0; font-size: 0.78rem; font-weight: 600; letter-spacing: 0.02em; color: rgba(var(--vs-primary), 1); }
.su-nombre { margin: 2px 0 0; font-size: 1.05rem; font-weight: 600; }
.su-descripcion { margin: 4px 0 14px; font-size: 0.85rem; line-height: 1.45; opacity: 0.7; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.su-acciones { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: auto; padding-top: 14px; border-top: 1px solid rgba(0, 0, 0, 0.08); }
.su-espacio { flex: 1; }

/* Vista en lista: una tarjeta por fila */
.su-filas { display: flex; flex-direction: column; gap: 10px; margin: 0; padding: 0; list-style: none; }
.su-fila .su-int { flex-direction: row; align-items: center; gap: 14px; }
.su-fila .su-cab { display: contents; }
.su-fila .su-icono { order: 0; }
.su-fila .su-textos { order: 1; flex: 1; min-width: 0; }
.su-fila .su-tipo { order: 2; white-space: nowrap; }
.su-fila .su-acciones { order: 3; margin: 0; padding: 0; border-top: 0; flex-wrap: nowrap; }
.su-fila .su-nombre { margin: 0; font-size: 0.95rem; }
.su-fila .su-descripcion { margin: 2px 0 0; -webkit-line-clamp: 1; }
.su-fila .su-espacio { display: none; }
/* Paginación */
.su-paginas { margin-top: 20px; }

/* Diálogo de cursos */
.su-cursos { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
.su-curso { margin-bottom: 0; }
.su-curso-int { display: flex; align-items: center; gap: 12px; }
.su-curso-textos { flex: 1; min-width: 0; }
.su-curso-nombre { margin: 0; font-size: 0.9rem; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.su-curso-codigo { margin: 0; font-size: 0.75rem; opacity: 0.7; }

@media (max-width: 760px) {
    .su-fila .su-int { flex-wrap: wrap; }
    .su-fila .su-acciones { order: 4; flex-basis: 100%; padding-top: 10px; border-top: 1px solid rgba(0, 0, 0, 0.08); flex-wrap: wrap; }
}
@media (max-width: 640px) {
    .su-barra-int { flex-direction: column; align-items: stretch; }
    .su-herramientas { justify-content: space-between; }
    .su-buscar { max-width: none; }
    .su-fila .su-tipo { display: none; }
    .su-curso-int { flex-wrap: wrap; }
}

/* ==== modo oscuro (solo los separadores propios) ==== */
body.theme-dark .su-acciones { border-top-color: #414561; }
/* ==== fin modo oscuro ==== */
</style>
