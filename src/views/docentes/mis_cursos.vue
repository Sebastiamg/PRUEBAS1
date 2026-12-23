<template>
    <div class="mc">
        <encabezado-curso titulo="Mis cursos" subtitulo="Todos los cursos que has creado, de todos tus libros y asignaturas." icono="UsersIcon" color="verde" :conRegresar="false" />

        <!-- Buscador -->
        <div v-if="cursos.length" class="mc-barra">
            <vs-input v-model="texto" class="mc-buscar" icon-pack="feather" icon="icon-search" placeholder="Buscar por curso, paralelo, asignatura o código" />
            <vs-chip class="mc-total">{{ filtrados.length }} de {{ cursos.length }} cursos</vs-chip>
        </div>

        <!-- Cargando -->
        <ul v-if="cargando" class="mc-grid" aria-busy="true">
            <li v-for="n in 6" :key="n"><div class="mc-esqueleto"></div></li>
        </ul>

        <!-- Error -->
        <vx-card v-else-if="error" class="mc-vacio">
            <feather-icon icon="AlertTriangleIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-danger" :style="estiloIcono('danger')" />
            <p class="mc-vacio-titulo">{{ error }}</p>
            <vs-button color="primary" type="border" icon-pack="feather" icon="icon-refresh-cw" @click="cargar()">Reintentar</vs-button>
        </vx-card>

        <!-- Sin periodo -->
        <vx-card v-else-if="!periodo" class="mc-vacio">
            <feather-icon icon="UsersIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="estiloIcono('primary')" />
            <p class="mc-vacio-titulo">No hay un período escolar activo</p>
            <p class="mc-vacio-detalle">Cuando se abra el período podrás ver aquí tus cursos.</p>
        </vx-card>

        <!-- Sin cursos -->
        <vx-card v-else-if="!cursos.length" class="mc-vacio">
            <feather-icon icon="UsersIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="estiloIcono('primary')" />
            <p class="mc-vacio-titulo">Aún no tienes cursos</p>
            <p class="mc-vacio-detalle">Entra a uno de tus libros, abre la pestaña «Cursos» y crea el primero. Después comparte el código con tus estudiantes.</p>
            <vs-button color="primary" icon-pack="feather" icon="icon-book-open" @click="$router.push('/docente/libros2')">Ir a mis libros</vs-button>
        </vx-card>

        <!-- Sin resultados -->
        <vx-card v-else-if="!filtrados.length" class="mc-vacio">
            <feather-icon icon="SearchIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="estiloIcono('primary')" />
            <p class="mc-vacio-titulo">No encontramos cursos con «{{ texto }}»</p>
            <vs-button type="flat" color="primary" @click="texto = ''">Ver todos mis cursos</vs-button>
        </vx-card>

        <!-- Cursos -->
        <ul v-else class="mc-grid">
            <li v-for="c in filtrados" :key="c.idcurso">
                <vx-card class="mc-tarjeta">
                    <div class="mc-tarjeta-cab">
                        <feather-icon icon="UsersIcon" svgClasses="w-5 h-5" class="mc-icono p-3 inline-flex rounded-full text-success" :style="estiloIcono('success')" />
                        <div class="mc-tarjeta-texto">
                            <h3 class="mc-nombre">{{ c.nombre }} <span v-if="c.aula" class="mc-paralelo">· {{ c.aula }}</span></h3>
                            <p class="mc-area" :title="c.seccion">{{ c.seccion }}</p>
                        </div>
                    </div>

                    <vs-chip class="mc-asignatura" color="primary">{{ c.nombreAsignatura }}</vs-chip>

                    <div class="mc-codigo">
                        <vs-chip class="mc-codigo-chip">Código: <b class="ml-1">{{ c.codigo }}</b></vs-chip>
                        <vs-button type="flat" color="primary" radius icon-pack="feather" icon="icon-copy" title="Copiar código" aria-label="Copiar código" @click="copiarCodigo(c.codigo)" />
                    </div>
                    <p v-if="c.updated_at" class="mc-fecha">Actualizado {{ fechaCorta(c.updated_at) }}</p>

                    <div class="mc-acciones">
                        <vs-button class="mc-btn-ver" color="primary" icon-pack="feather" icon="icon-eye" @click="abrirCurso(c)">Ver curso</vs-button>
                    </div>
                </vx-card>
            </li>
        </ul>
        <div class="mc-aire"></div>

        <!-- Recursos del curso -->
        <vs-popup class="mc-popup" title="¿Qué quieres ver?" :active.sync="modal">
            <div v-if="modal && cursoSel">
                <p class="mc-popup-texto">{{ cursoSel.nombre }}<span v-if="cursoSel.aula"> · {{ cursoSel.aula }}</span><span v-if="cursoSel.seccion"> · {{ cursoSel.seccion }}</span></p>
                <div class="mc-accesos">
                    <vx-card v-for="op in opciones" :key="op.clave" class="mc-acceso cursor-pointer" role="button" tabindex="0" :aria-label="op.titulo" @click="abrirOpcion(op)" @keyup.enter="abrirOpcion(op)">
                        <div class="mc-acceso-cuerpo">
                            <feather-icon :icon="op.icono" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full" :class="'text-' + op.color" :style="estiloIcono(op.color)" />
                            <span class="mc-acceso-texto">{{ op.titulo }}</span>
                            <span v-if="cuenta(op) === undefined" class="mc-esqueleto-chip" role="status" aria-label="Cargando cantidad"></span>
                            <vs-chip v-else-if="cuenta(op) !== null" :color="cuenta(op) > 0 ? op.color : ''" :transparent="cuenta(op) > 0">{{ textoCuenta(op) }}</vs-chip>
                        </div>
                    </vx-card>
                </div>
            </div>
        </vs-popup>
    </div>
</template>

<script>
import EncabezadoCurso from './components/EncabezadoCurso.vue'
import NeetRepository from '@/repositories/NeetRepository'

// Lo último que se cargó de cada docente y período: al volver se muestra al instante y se actualiza por detrás
const cacheMisCursos = {}
// Cuántos recursos tiene cada curso (por idcurso): al volver a abrirlo se ve al instante y se actualiza
const cacheConteos = {}

export default {
    name: 'MisCursos',
    components: { EncabezadoCurso },
    data() {
        return {
            usuario: {},
            cursos: [],
            texto: '',
            cargando: true,
            error: '',
            // ventana con los recursos del curso
            modal: false,
            cursoSel: null,
            conteos: {},
            necesidades: [],
            tieneNecesidad: false,
        }
    },
    computed: {
        opciones() {
            const lista = []
            if (this.tieneNecesidad) lista.push({ clave: 'necesidades', titulo: 'Necesidades educativas', icono: 'HeartIcon', color: 'danger', vista: '/docente/curso/necesidad/educativas', uno: 'documento', varios: 'documentos' })
            lista.push(
                { clave: 'tareas', titulo: 'Tareas', icono: 'ClipboardIcon', color: 'warning', vista: '/docente/curso/virtual/nombre_curso', uno: 'tarea', varios: 'tareas' },
                { clave: 'foros', titulo: 'Foros', icono: 'MessageSquareIcon', color: 'primary', vista: '/docente/foros_curso', uno: 'foro', varios: 'foros' },
                { clave: 'actividades', titulo: 'Actividades', icono: 'PlayCircleIcon', color: 'success', vista: '/docente/actividades_curso', uno: 'actividad', varios: 'actividades' },
                { clave: 'proyectos', titulo: 'Proyectos integradores', icono: 'LayersIcon', color: 'primary', vista: '/docente/proyectos2', uno: 'proyecto', varios: 'proyectos' },
                { clave: 'evaluaciones', titulo: 'Evaluaciones', icono: 'CheckSquareIcon', color: 'danger', vista: '/evaluaciones', uno: 'evaluación', varios: 'evaluaciones' },
            )
            return lista
        },
        periodo() {
            const p = localStorage.periodo_id
            return !!p && p !== 'undefined' && p !== 'null'
        },
        claveCache() {
            return [this.usuario.idusuario, localStorage.periodo_id, localStorage.region].join('|')
        },
        filtrados() {
            const t = this.sinTildes(this.texto)
            if (!t) return this.cursos
            return this.cursos.filter(c => this.sinTildes([c.nombre, c.aula, c.seccion, c.nombreAsignatura, c.codigo].join(' ')).includes(t))
        },
    },
    created() {
        this.usuario = JSON.parse(localStorage.getItem('usuario')) || {}
        this.cargarNecesidades()
        const guardado = cacheMisCursos[this.claveCache]
        if (guardado) {
            this.cursos = guardado
            this.cargando = false
        }
        this.cargar()
    },
    methods: {
        sinTildes(t) {
            return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
        },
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
        async cargar() {
            const me = this
            if (!me.periodo) { me.cargando = false; return }
            const tieneCache = me.cursos.length > 0
            me.cargando = !tieneCache
            me.error = ''
            const idusuario = me.usuario.idusuario
            const region = localStorage.region
            const periodo = localStorage.periodo_id
            const get = (ruta) => me.$http.get(me.$server_url + ruta).then(r => (Array.isArray(r.data) ? r.data : []))
            try {
                // Asignaturas del docente: las de sus libros (Prolipa) y las que creó él mismo
                const series = await get('series_libros_doc/' + idusuario)
                const librosPorSerie = await Promise.all(series.map(s => get('get_libros_serie/' + idusuario + '/' + s.id_serie + '/' + region + '/' + periodo)))
                const propias = await get('asignaturas_crea_docente/' + idusuario)
                const asignaturas = new Map()
                librosPorSerie.flat().forEach(l => {
                    if (l.idasignatura && !asignaturas.has(String(l.idasignatura))) {
                        asignaturas.set(String(l.idasignatura), { idasignatura: l.idasignatura, nombreasignatura: l.nombreasignatura, idlibro: l.idlibro, nombrelibro: l.nombrelibro, tipo: 'prolipa' })
                    }
                })
                propias.forEach(a => {
                    if (a.idasignatura && !asignaturas.has(String(a.idasignatura))) {
                        asignaturas.set(String(a.idasignatura), { idasignatura: a.idasignatura, nombreasignatura: a.nombreasignatura, idlibro: a.idlibro || '', nombrelibro: '', tipo: 'docente' })
                    }
                })
                // Cursos de cada asignatura (el mismo servicio que usa la pestaña «Cursos» de un libro)
                const porAsignatura = await Promise.all([...asignaturas.values()].map(async (a) => {
                    const f = new FormData()
                    f.append('id_usuario', idusuario)
                    f.append('id_libro', a.idlibro || '')
                    f.append('periodo_id', periodo)
                    f.append('id_asignatura', a.idasignatura)
                    const r = await me.$http.post(me.$server_url + 'curso_libro_docente', f)
                    return (Array.isArray(r.data) ? r.data : []).map(c => ({
                        ...c,
                        idasignatura: a.idasignatura,
                        nombreAsignatura: a.nombreasignatura || 'Sin asignatura',
                        idlibro: a.idlibro,
                        nombrelibro: a.nombrelibro,
                        tipo_asignatura: a.tipo,
                    }))
                }))
                const vistos = new Set()
                me.cursos = porAsignatura.flat()
                    .filter(c => (vistos.has(c.idcurso) ? false : vistos.add(c.idcurso)))
                    .sort((a, b) => Number(b.idcurso) - Number(a.idcurso))
                cacheMisCursos[me.claveCache] = me.cursos
            } catch (e) {
                if (!tieneCache) me.error = 'No se pudieron cargar tus cursos. Revisa tu conexión e inténtalo de nuevo.'
            } finally {
                me.cargando = false
            }
        },
        copiarCodigo(codigo) {
            const ok = () => this.$vs.notify({ color: 'success', title: 'Código copiado', text: codigo, time: 2500 })
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(codigo).then(ok).catch(() => {})
            } else {
                const t = document.createElement('textarea')
                t.value = codigo
                document.body.appendChild(t)
                t.select()
                try { document.execCommand('copy'); ok() } catch (e) {}
                document.body.removeChild(t)
            }
        },
        // ---- ventana con los recursos del curso ----
        abrirCurso(c) {
            this.cursoSel = c
            this.conteos = cacheConteos[c.idcurso] || {}
            this.modal = true
            this.cargarConteos(c)
        },
        cargarNecesidades() {
            const me = this
            const u = me.usuario
            const clave = 'curso_tiene_necesidad_' + [u.idusuario, u.institucion_idInstitucion].join('_')
            me.tieneNecesidad = localStorage.getItem(clave) === '1'
            NeetRepository.getNecesidadesEducativasxUsuario(u.idusuario, u.institucion_idInstitucion).then(r => {
                me.necesidades = Array.isArray(r.data) ? r.data : []
                me.tieneNecesidad = me.necesidades.length > 0
                try { localStorage.setItem(clave, me.tieneNecesidad ? '1' : '0') } catch (e) { /* sin espacio */ }
            }).catch(() => {})
        },
        // undefined = cargando · null = no se pudo saber · número = cantidad
        cuenta(op) {
            if (op.clave === 'necesidades') return this.necesidades.length
            const n = this.conteos[op.clave]
            return n === -1 ? null : n
        },
        textoCuenta(op) {
            const n = this.cuenta(op)
            return n === 0 ? 'Sin ' + op.varios : n + ' ' + (n === 1 ? op.uno : op.varios)
        },
        // Pide en paralelo cuántos recursos tiene el curso; lo que falle no muestra número
        cargarConteos(c) {
            const me = this
            const url = me.$server_url
            const lista = r => (Array.isArray(r.data) ? r.data : [])
            const guardar = (clave, n) => {
                if (!cacheConteos[c.idcurso]) cacheConteos[c.idcurso] = {}
                cacheConteos[c.idcurso][clave] = n
                if (me.cursoSel && me.cursoSel.idcurso === c.idcurso) me.$set(me.conteos, clave, n)
            }
            const pedir = (clave, promesa, contar) => promesa.then(r => guardar(clave, contar(r))).catch(() => guardar(clave, -1))
            pedir('tareas', me.$http.get(url + 'getTareasDocentes?idcurso=' + c.idcurso), r => (Array.isArray(r.data && r.data.items) ? r.data.items.length : 0))
            pedir('foros', me.$http.get(url + 'foros_curso/' + c.codigo), r => lista(r).length)
            const f = new FormData()
            f.append('docente', me.usuario.idusuario)
            f.append('codigo', c.codigo)
            pedir('evaluaciones', me.$http.post(url + 'evaluacionesDocente', f), r => lista(r).length)
            pedir('proyectos', me.$http.get(url + 'proyectos?curso=' + c.codigo), r => lista(r).length)
            // actividades: las del libro, sumadas por unidad
            me.$http.get(url + 'unidades_asignatura/' + c.idasignatura)
                .then(r => Promise.all(lista(r).map(u => me.$http.get(url + 'actividades_libros_unidad/' + u.id_unidad_libro).then(a => lista(a).length).catch(() => 0))))
                .then(conteos => guardar('actividades', conteos.reduce((a, b) => a + b, 0)))
                .catch(() => guardar('actividades', -1))
        },
        abrirOpcion(op) {
            const c = this.cursoSel
            this.guardarContexto(c)
            localStorage.nombrelibroSelec = c.nombre + ' ' + c.seccion
            localStorage.nombre_curso = c.nombre + ' ' + c.seccion
            this.modal = false
            this.$router.push(op.vista)
        },
        // Deja guardado el contexto del curso, igual que al entrar desde la pestaña «Cursos» de un libro
        guardarContexto(c) {
            localStorage.datoUser = localStorage.getItem('usuario')
            localStorage.idlibro = c.idlibro || ''
            localStorage.idasignatura = c.idasignatura
            localStorage.nombreasignatura = c.nombreAsignatura
            localStorage.tipo_asignatura = c.tipo_asignatura
            localStorage.codigo = c.codigo
            localStorage.idcurso = c.idcurso
        },
    },
    beforeDestroy() {
        // vs-popup se mueve a <body>: se quita al salir de la pantalla
        this.$children.forEach(c => { if (c.$options.name === 'VsPopup' && c.$el && c.$el.parentNode) c.$el.parentNode.removeChild(c.$el) })
    },
}
</script>

<style scoped>
/* Solo acomodo (grid/flex/espaciado); el aspecto lo ponen los componentes Vuexy */
.mc-barra { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-bottom: 16px; }
.mc-buscar { flex: 1; min-width: 240px; max-width: 480px; }
.mc-buscar >>> .vs-inputx { width: 100%; }

.mc-vacio { text-align: center; }
.mc-vacio >>> .vx-card__body { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 40px 16px; }
.mc-vacio-titulo { margin: 0; font-weight: 600; }
.mc-vacio-detalle { margin: 0 0 8px; max-width: 460px; font-size: 0.875rem; opacity: 0.75; }

.mc-grid { display: grid; grid-template-columns: 1fr; gap: 20px; margin: 0; padding: 0; list-style: none; }
.mc-grid > li { display: flex; }
.mc-grid > li > * { width: 100%; }
.mc-esqueleto { height: 220px; border-radius: 6px; background: rgba(128, 128, 128, 0.12); animation: mc-pulso 1.2s ease-in-out infinite; }
@keyframes mc-pulso { 50% { opacity: 0.5; } }
.mc-tarjeta { margin: 0; }
.mc-tarjeta >>> .vx-card__body { display: flex; flex-direction: column; gap: 12px; height: 100%; padding: 1.25rem; }
.mc-tarjeta-cab { display: flex; align-items: center; gap: 12px; }
.mc-icono { flex-shrink: 0; }
.mc-tarjeta-texto { flex: 1; min-width: 0; }
.mc-nombre { margin: 0; font-size: 1rem; font-weight: 600; line-height: 1.3; }
.mc-paralelo { font-weight: 500; opacity: 0.7; }
.mc-area { margin: 2px 0 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.8rem; opacity: 0.7; }
.mc-asignatura { align-self: flex-start; max-width: 100%; }
.mc-codigo { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.mc-codigo-chip { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.mc-fecha { margin: -4px 0 0; font-size: 0.75rem; opacity: 0.6; }
.mc-acciones { display: flex; align-items: center; gap: 8px; margin-top: auto; padding-top: 4px; }
.mc-btn-ver { flex: 1; }
.mc-aire { height: 100px; }

/* Ventana de recursos */
.mc-popup >>> .vs-popup { width: 720px; max-width: calc(100vw - 16px); }
.mc-popup-texto { margin: 0 0 16px; font-size: 0.9rem; opacity: 0.75; }
.mc-accesos { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
.mc-acceso { margin: 0; }
.mc-acceso >>> .vx-card__body { padding: 1rem 0.75rem; }
.mc-acceso-cuerpo { display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center; }
.mc-acceso-texto { font-size: 0.9rem; font-weight: 600; }
.mc-acceso:hover { transform: translateY(-2px); }
.mc-esqueleto-chip { display: block; width: 96px; height: 24px; border-radius: 12px; background: rgba(128, 128, 128, 0.18); animation: mc-pulso 1.2s ease-in-out infinite; }
@media (min-width: 640px) { .mc-accesos { grid-template-columns: repeat(3, 1fr); } }

@media (min-width: 640px) { .mc-grid { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1280px) { .mc-grid { grid-template-columns: repeat(3, 1fr); } }
</style>
