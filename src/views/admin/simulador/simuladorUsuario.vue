<template>
<div class="su">
    <encabezado-curso titulo="Simuladores"
        :subtitulo="esDocente ? 'Practica con simuladores de tu libro y asígnalos a tus cursos.' : 'Practica con los simuladores que tu profesor asignó a tu curso.'"
        icono="MonitorIcon" color="violeta" :regresar-a="esDocente ? '/docente/libro/desgloselibro?tab=recursos' : '/home'">
        <button type="button" class="su-btn su-btn-sec" :disabled="cargando" @click="cargar()"><feather-icon icon="RefreshCwIcon" svgClasses="w-4 h-4" /> Recargar</button>
    </encabezado-curso>

    <div v-if="simuladores.length > 4" class="su-barra">
        <span class="su-total">{{ filtrados.length }} {{ filtrados.length === 1 ? 'simulador' : 'simuladores' }}</span>
        <div class="su-buscar">
            <feather-icon icon="SearchIcon" svgClasses="w-4 h-4" class="su-buscar-icono" />
            <input v-model="busqueda" type="search" class="su-buscar-input" placeholder="Buscar simulador…" aria-label="Buscar simulador">
        </div>
    </div>

    <p v-if="cargando && !simuladores.length" class="su-aviso" role="status">Cargando simuladores…</p>
    <div v-else-if="error" class="su-vacio">
        <span class="su-vacio-icono su-vacio-error"><feather-icon icon="AlertTriangleIcon" svgClasses="w-6 h-6" /></span>
        <p class="su-vacio-titulo">No se pudieron cargar los simuladores</p>
        <button type="button" class="su-btn su-btn-pri" @click="cargar()">Reintentar</button>
    </div>
    <div v-else-if="!simuladores.length" class="su-vacio">
        <span class="su-vacio-icono"><feather-icon icon="MonitorIcon" svgClasses="w-6 h-6" /></span>
        <p class="su-vacio-titulo">{{ esDocente ? 'Este libro todavía no tiene simuladores' : 'Todavía no tienes simuladores' }}</p>
        <p class="su-desc">{{ esDocente ? 'Cuando Prolipa publique simuladores para este libro, los verás aquí.' : 'Cuando tu profesor asigne un simulador a tu curso, aparecerá aquí.' }}</p>
    </div>
    <p v-else-if="!filtrados.length" class="su-aviso">Ningún simulador coincide con «{{ busqueda }}».</p>

    <ul v-else class="su-lista">
        <li v-for="s in visibles" :key="s.simulador_id" class="su-tarjeta">
            <div class="su-cab">
                <span class="su-icono" :class="embebido(s) ? 'su-icono-vio' : 'su-icono-azul'"><feather-icon :icon="embebido(s) ? 'MonitorIcon' : 'ExternalLinkIcon'" svgClasses="w-5 h-5" /></span>
                <span class="su-tipo" :class="embebido(s) ? 'su-tipo-vio' : 'su-tipo-azul'">{{ embebido(s) ? 'Dentro de la plataforma' : 'Enlace externo' }}</span>
            </div>
            <p v-if="esDocente && s.nombreasignatura" class="su-asignatura">{{ s.nombreasignatura }}</p>
            <h3 class="su-nombre">{{ s.nombre }}</h3>
            <p class="su-descripcion">{{ s.descripcion }}</p>
            <div class="su-acciones">
                <button type="button" class="su-btn su-btn-pri su-btn-peq" @click="abrir(s)">
                    <feather-icon :icon="embebido(s) ? 'PlayIcon' : 'ExternalLinkIcon'" svgClasses="w-4 h-4" /> {{ embebido(s) ? 'Abrir' : 'Abrir enlace' }}
                </button>
                <a v-if="tieneTutorial(s)" :href="s.link_tutorial" target="_blank" rel="noopener noreferrer" class="su-btn su-btn-sec su-btn-peq"><feather-icon icon="VideoIcon" svgClasses="w-4 h-4" /> Tutorial</a>
                <span class="su-espacio"></span>
                <button v-if="esDocente" type="button" class="su-btn su-btn-sec su-btn-peq su-tono-ambar" @click="abrirCursos(s)"><feather-icon icon="FolderPlusIcon" svgClasses="w-4 h-4" /> Cursos</button>
            </div>
        </li>
    </ul>

    <div v-if="totalPaginas > 1" class="su-paginas">
        <button type="button" class="su-pag" :disabled="pagina === 1" aria-label="Página anterior" @click="pagina--"><feather-icon icon="ChevronLeftIcon" svgClasses="w-4 h-4" /></button>
        <button v-for="p in totalPaginas" :key="p" type="button" class="su-pag" :class="{ 'su-pag-activa': p === pagina }" @click="pagina = p">{{ p }}</button>
        <button type="button" class="su-pag" :disabled="pagina === totalPaginas" aria-label="Página siguiente" @click="pagina++"><feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" /></button>
    </div>

    <!-- Asignar a cursos (docente) -->
    <div v-if="modalCursos" class="su-modal-fondo" @mousedown.self="cerrarCursos()" @keydown.esc="cerrarCursos()">
        <div class="su-modal" role="dialog" aria-modal="true" aria-labelledby="su-modal-t">
            <div class="su-modal-cab">
                <div class="su-modal-textos">
                    <h2 id="su-modal-t" class="su-modal-titulo">Asignar a cursos</h2>
                    <p class="su-desc">{{ simuladorActual && simuladorActual.nombre }}</p>
                </div>
                <button type="button" class="su-modal-x" aria-label="Cerrar" @click="cerrarCursos()"><feather-icon icon="XIcon" svgClasses="w-5 h-5" /></button>
            </div>
            <div class="su-modal-cuerpo">
                <p v-if="cargandoCursos" class="su-aviso" role="status">Cargando tus cursos…</p>
                <p v-else-if="!cursosDocente.length" class="su-aviso">No tienes cursos activos para este libro.</p>
                <ul v-else class="su-cursos">
                    <li v-for="c in cursosDocente" :key="c.codigo" class="su-curso">
                        <span class="su-curso-icono"><feather-icon icon="FolderIcon" svgClasses="w-5 h-5" /></span>
                        <div class="su-curso-textos">
                            <p class="su-curso-nombre">{{ c.nombre }}</p>
                            <p class="su-curso-codigo">{{ c.codigo }}</p>
                        </div>
                        <span v-if="asignacion(c)" class="su-estado-ok">Asignado</span>
                        <button v-if="asignacion(c)" type="button" class="su-btn su-btn-sec su-btn-peq su-tono-peligro" :disabled="procesando === c.codigo" @click="quitar(c)"><feather-icon icon="XIcon" svgClasses="w-4 h-4" /> Quitar</button>
                        <button v-else type="button" class="su-btn su-btn-pri su-btn-peq" :disabled="procesando === c.codigo" @click="asignar(c)"><feather-icon icon="PlusIcon" svgClasses="w-4 h-4" /> Asignar</button>
                    </li>
                </ul>
            </div>
        </div>
    </div>
</div>
</template>

<script>
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'

const quitarTildes = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/**
 * Simuladores del docente (los de su libro, con opción de asignarlos a sus cursos) y del estudiante
 * (los que su profesor asignó a su curso). Mismos endpoints de siempre (SimuladorController).
 */
export default {
    name: 'SimuladorUsuario',
    components: { EncabezadoCurso },
    data() {
        return {
            usuario: {},
            simuladores: [],
            cargando: true,
            error: false,
            busqueda: '',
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
.su { max-width: 1200px; }
.su-desc { margin: 2px 0 0; font-size: 0.875rem; color: #64748b; }
.su-aviso { padding: 24px; text-align: center; font-size: 0.875rem; color: #64748b; }

/* Botones */
.su-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 40px; padding: 0 16px; font-family: inherit; font-size: 0.875rem; font-weight: 500; white-space: nowrap; text-decoration: none; border: 1px solid transparent; border-radius: 10px; cursor: pointer; transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease; }
.su-btn:disabled { opacity: 0.55; cursor: not-allowed; }
.su-btn-peq { height: 34px; padding: 0 12px; font-size: 0.82rem; }
.su-btn-pri { color: #fff; background: #0284c7; }
.su-btn-pri:hover:not(:disabled) { background: #0369a1; }
.su-btn-sec { color: #334155; background: #fff; border-color: #cbd5e1; }
.su-btn-sec:hover:not(:disabled) { color: #0369a1; background: #f0f9ff; border-color: #bae6fd; }
.su-btn.su-tono-ambar { color: #b45309; }
.su-btn.su-tono-ambar:hover:not(:disabled) { background: #fffbeb; border-color: #fde68a; color: #b45309; }
.su-btn.su-tono-peligro { color: #dc2626; }
.su-btn.su-tono-peligro:hover:not(:disabled) { background: #fef2f2; border-color: #fecaca; color: #dc2626; }

/* Barra */
.su-barra { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; margin-bottom: 18px; padding: 12px 14px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.su-total { font-size: 0.85rem; font-weight: 600; color: #475569; }
.su-buscar { position: relative; flex: 1; min-width: 12rem; max-width: 22rem; }
.su-buscar .su-buscar-icono { position: absolute !important; left: 12px; top: 50%; transform: translateY(-50%); display: flex; color: #94a3b8; pointer-events: none; }
.su-buscar-input { width: 100%; height: 40px; padding: 9px 12px 9px 34px; font-family: inherit; font-size: 0.9rem; color: #0f172a; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; outline: none; }
.su-buscar-input:focus { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }

/* Vacío */
.su-vacio { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 36px 16px; text-align: center; background: #fff; border: 1px dashed #cbd5e1; border-radius: 16px; }
.su-vacio-icono { display: grid; place-items: center; width: 48px; height: 48px; color: #7c3aed; background: #f5f3ff; border-radius: 999px; }
.su-vacio-error { color: #dc2626; background: #fef2f2; }
.su-vacio-titulo { margin: 0; font-weight: 600; color: #334155; }

/* Tarjetas */
.su-lista { display: grid; grid-template-columns: repeat(auto-fill, minmax(310px, 1fr)); gap: 14px; margin: 0; padding: 0; list-style: none; }
.su-tarjeta { display: flex; flex-direction: column; padding: 16px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); transition: box-shadow 0.2s ease, border-color 0.2s ease; }
.su-tarjeta:hover { border-color: #bae6fd; box-shadow: 0 6px 18px rgba(15, 23, 42, 0.08); }
.su-cab { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 12px; }
.su-icono { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 12px; }
.su-icono-vio { color: #7c3aed; background: #f5f3ff; }
.su-icono-azul { color: #0284c7; background: #f0f9ff; }
.su-tipo { padding: 3px 10px; font-size: 0.72rem; font-weight: 600; border-radius: 999px; }
.su-tipo-vio { color: #6d28d9; background: #f5f3ff; }
.su-tipo-azul { color: #0369a1; background: #f0f9ff; }
.su-asignatura { margin: 0; font-size: 0.78rem; font-weight: 600; letter-spacing: 0.02em; color: #0369a1; }
.su-nombre { margin: 2px 0 0; font-size: 1.05rem; font-weight: 600; color: #0f172a; }
.su-descripcion { margin: 4px 0 14px; font-size: 0.85rem; line-height: 1.45; color: #64748b; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.su-acciones { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: auto; padding-top: 14px; border-top: 1px solid #f1f5f9; }
.su-espacio { flex: 1; }

/* Paginación */
.su-paginas { display: flex; justify-content: center; gap: 6px; margin-top: 20px; }
.su-pag { display: grid; place-items: center; min-width: 34px; height: 34px; padding: 0 8px; font-family: inherit; font-size: 0.85rem; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 9px; cursor: pointer; }
.su-pag:hover:not(:disabled) { color: #0369a1; border-color: #bae6fd; }
.su-pag:disabled { opacity: 0.45; cursor: not-allowed; }
.su-pag-activa { color: #fff; background: #0284c7; border-color: #0284c7; }
.su-pag-activa:hover:not(:disabled) { color: #fff; }

/* Modal de cursos */
.su-modal-fondo { position: fixed; inset: 0; z-index: 60000; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(15, 23, 42, 0.5); }
.su-modal { display: flex; flex-direction: column; width: 100%; max-width: 560px; max-height: calc(100vh - 48px); background: #fff; border-radius: 16px; box-shadow: 0 20px 50px rgba(15, 23, 42, 0.25); }
.su-modal-cab { display: flex; flex-shrink: 0; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 18px 24px 8px; }
.su-modal-textos { min-width: 0; }
.su-modal-titulo { margin: 0; font-size: 1.15rem; font-weight: 600; color: #0f172a; }
.su-modal-x { display: grid; flex-shrink: 0; place-items: center; width: 32px; height: 32px; color: #64748b; background: none; border: 0; border-radius: 8px; cursor: pointer; }
.su-modal-x:hover { color: #0f172a; background: #f1f5f9; }
.su-modal-cuerpo { padding: 8px 24px 24px; overflow-y: auto; }
.su-cursos { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
.su-curso { display: flex; align-items: center; gap: 12px; padding: 10px 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; }
.su-curso-icono { display: grid; flex-shrink: 0; place-items: center; width: 36px; height: 36px; color: #0284c7; background: #f0f9ff; border-radius: 10px; }
.su-curso-textos { flex: 1; min-width: 0; }
.su-curso-nombre { margin: 0; font-size: 0.9rem; font-weight: 600; color: #0f172a; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.su-curso-codigo { margin: 0; font-size: 0.75rem; color: #64748b; }
.su-estado-ok { padding: 3px 10px; font-size: 0.72rem; font-weight: 600; color: #047857; background: #ecfdf5; border-radius: 999px; }

@media (max-width: 640px) {
    .su-barra { flex-direction: column; align-items: stretch; }
    .su-buscar { max-width: none; }
    .su-modal-cuerpo { padding: 8px 16px 20px; }
    .su-curso { flex-wrap: wrap; }
}

/* ==== modo oscuro ==== */
body.theme-dark .su-desc, body.theme-dark .su-aviso { color: #c2c6dc; }
body.theme-dark .su-btn-sec { color: #ebeefd; background: #171e49; border-color: #414561; }
body.theme-dark .su-btn-sec:hover:not(:disabled) { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); border-color: hsla(201,70%,60%,.45); }
body.theme-dark .su-btn.su-tono-ambar { color: hsl(26,75%,74%); }
body.theme-dark .su-btn.su-tono-ambar:hover:not(:disabled) { background: hsla(48,100%,60%,.16); border-color: hsla(48,70%,60%,.45); color: hsl(26,75%,74%); }
body.theme-dark .su-btn.su-tono-peligro { color: hsl(0,75%,74%); }
body.theme-dark .su-btn.su-tono-peligro:hover:not(:disabled) { background: hsla(0,86%,60%,.16); border-color: hsla(0,70%,60%,.45); color: hsl(0,75%,74%); }
body.theme-dark .su-barra { background: #171e49; border: 1px solid #414561; }
body.theme-dark .su-total { color: #c2c6dc; }
body.theme-dark .su-buscar .su-buscar-icono { color: #9aa3c7; }
body.theme-dark .su-buscar-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .su-vacio { background: #171e49; border: 1px dashed #414561; }
body.theme-dark .su-vacio-icono { color: hsl(262,75%,74%); background: hsla(250,100%,60%,.16); }
body.theme-dark .su-vacio-error { color: hsl(0,75%,74%); background: hsla(0,86%,60%,.16); }
body.theme-dark .su-vacio-titulo { color: #ebeefd; }
body.theme-dark .su-tarjeta { background: #171e49; border: 1px solid #414561; }
body.theme-dark .su-tarjeta:hover { border-color: hsla(201,70%,60%,.45); }
body.theme-dark .su-icono-vio, body.theme-dark .su-tipo-vio { color: hsl(263,75%,74%); background: hsla(250,100%,60%,.16); }
body.theme-dark .su-icono-azul, body.theme-dark .su-tipo-azul { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); }
body.theme-dark .su-asignatura { color: hsl(201,75%,74%); }
body.theme-dark .su-nombre { color: #ebeefd; }
body.theme-dark .su-descripcion { color: #c2c6dc; }
body.theme-dark .su-acciones { border-top: 1px solid #414561; }
body.theme-dark .su-pag { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .su-pag:hover:not(:disabled) { color: hsl(201,75%,74%); border-color: hsla(201,70%,60%,.45); }
body.theme-dark .su-modal { background: #171e49; }
body.theme-dark .su-modal-titulo { color: #ebeefd; }
body.theme-dark .su-modal-x { color: #c2c6dc; }
body.theme-dark .su-modal-x:hover { color: #ebeefd; background: #222a5c; }
body.theme-dark .su-curso { background: #1b2252; border: 1px solid #414561; }
body.theme-dark .su-curso-icono { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); }
body.theme-dark .su-curso-nombre { color: #ebeefd; }
body.theme-dark .su-curso-codigo { color: #c2c6dc; }
body.theme-dark .su-estado-ok { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); }
/* ==== fin modo oscuro ==== */
</style>
