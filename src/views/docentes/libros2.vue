<template>
  <div class="ml">
    <!-- Encabezado -->
    <EncabezadoCurso titulo="Mis libros" subtitulo="Elige un libro para ver sus unidades, guías y recursos." icono="BookOpenIcon" color="azul" regresarA="/home" :conRegresar="false" />

    <!-- Pestañas -->
    <vs-tabs v-model="tabIdx" color="primary" class="ml-tabs" alignment="left">
      <vs-tab :label="'Libros' + (libros.length ? ' (' + libros.length + ')' : '')" icon-pack="feather" icon="icon-book-open"></vs-tab>
      <vs-tab :label="'Mis asignaturas' + (asignaturas_docente && asignaturas_docente.length ? ' (' + asignaturas_docente.length + ')' : '')" icon-pack="feather" icon="icon-folder-plus"></vs-tab>
    </vs-tabs>

    <div v-show="tab === 'libros'">
    <!-- Buscador -->
    <div v-if="libros.length > 6" class="ml-barra">
      <vs-input v-model="texto" class="ml-buscar" icon-pack="feather" icon="icon-search" placeholder="Buscar libro…" aria-label="Buscar libro" />
    </div>

    <!-- Sin periodo activo -->
    <vx-card v-if="!periodo">
      <div class="ml-estado">
        <feather-icon icon="BookIcon" svgClasses="w-8 h-8" class="ml-estado-icono" />
        <p class="ml-estado-titulo">Tu institución todavía no tiene un periodo activo</p>
        <p class="ml-estado-detalle">Sin periodo no podemos mostrar tus libros. Pide ayuda y lo revisamos contigo.</p>
        <vs-button size="small" type="flat" color="primary" @click="irAyuda()">Pedir ayuda</vs-button>
      </div>
    </vx-card>

    <template v-else>
      <!-- Filtro por serie -->
      <fila-desplazable v-if="seriesConLibros.length > 1" class="ml-chips" aria-label="Filtrar por serie">
        <vs-button color="primary" :type="!serie ? 'filled' : 'border'" :aria-pressed="String(!serie)" @click="serie = null">Todos</vs-button>
        <vs-button v-for="s in seriesConLibros" :key="s.id_serie" color="primary" class="ml-capital"
          :type="serie === s.id_serie ? 'filled' : 'border'" :aria-pressed="String(serie === s.id_serie)" @click="serie = s.id_serie">{{ nombreSerie(s.nombre_serie) }}</vs-button>
      </fila-desplazable>

      <!-- Cargando -->
      <ul v-if="cargando" class="ml-grid" aria-busy="true" aria-label="Cargando libros">
        <li v-for="i in 10" :key="i" class="ml-esqueleto"></li>
      </ul>
      <!-- Error -->
      <vx-card v-else-if="error">
        <div class="ml-estado">
          <p class="ml-estado-titulo">{{ error }}</p>
          <vs-button size="small" type="flat" color="primary" @click="cargarTodo()">Reintentar</vs-button>
        </div>
      </vx-card>
      <!-- Sin libros -->
      <vx-card v-else-if="!libros.length">
        <div class="ml-estado">
          <feather-icon icon="BookOpenIcon" svgClasses="w-8 h-8" class="ml-estado-icono" />
          <p class="ml-estado-titulo">Aún no tienes libros en este periodo</p>
          <p class="ml-estado-detalle">Cuando tu institución te asigne libros aparecerán aquí. Si crees que es un error, pide ayuda.</p>
          <vs-button size="small" type="flat" color="primary" @click="irAyuda()">Pedir ayuda</vs-button>
        </div>
      </vx-card>
      <!-- Sin resultados -->
      <vx-card v-else-if="!filtrados.length">
        <div class="ml-estado">
          <p class="ml-estado-titulo">No encontramos ese libro</p>
          <p class="ml-estado-detalle">Prueba con otra palabra o mira todos tus libros.</p>
          <vs-button size="small" type="flat" color="primary" @click="limpiar()">Ver todos mis libros</vs-button>
        </div>
      </vx-card>
      <!-- Libros agrupados -->
      <template v-else>
        <section v-for="g in grupos" :key="g.titulo" class="ml-grupo" :aria-label="g.titulo">
          <h2 v-if="grupos.length > 1" class="ml-grupo-titulo ml-capital">{{ nombreSerie(g.titulo) }}</h2>
          <ul class="ml-grid">
            <li v-for="l in g.libros" :key="l.idlibro" class="ml-item">
              <vx-card class="ml-libro" role="button" tabindex="0" :aria-label="'Abrir ' + l.nombrelibro" @click="irDesgloseLibro(l)" @keyup.enter.self="irDesgloseLibro(l)">
                <template slot="no-body">
                  <img class="ml-portada" :src="portada(l)" :alt="l.nombrelibro" loading="lazy" @error="$event.target.style.visibility = 'hidden'">
                  <div class="ml-libro-cuerpo">
                    <p class="ml-libro-nombre">{{ l.nombrelibro }}</p>
                    <!-- Libro Plus: el folleto viene dentro de este libro -->
                    <vs-chip v-if="Number(l.id_folleto) > 0" color="warning" class="ml-plus">
                      <feather-icon icon="FileTextIcon" svgClasses="w-3 h-3" class="mr-1" /> Libro + folleto
                    </vs-chip>
                  </div>
                </template>
              </vx-card>
            </li>
          </ul>
        </section>
      </template>
    </template>

    </div>

    <!-- Las asignaturas propias no dependen del periodo ni de tener libros -->
    <section v-show="tab === 'asignaturas'" class="ml-propias" aria-labelledby="ml-t-propias">
      <div class="ml-propias-cab">
        <div>
          <h2 id="ml-t-propias" class="ml-propias-titulo">Asignaturas que creaste</h2>
          <p class="ml-desc">Materias propias, aparte de los libros de la editorial. Con ellas creas cursos, tareas, foros y evaluaciones.</p>
        </div>
        <vs-button color="primary" icon-pack="feather" icon="icon-plus" @click="abrirModal()">Crear asignatura</vs-button>
      </div>
      <p v-if="asignaturas_docente === null" class="ml-desc">Cargando tus asignaturas…</p>
      <vx-card v-else-if="!asignaturas_docente.length">
        <p class="ml-vacio">Todavía no creaste asignaturas. Pulsa «Crear asignatura» para empezar.</p>
      </vx-card>
      <ul v-else class="ml-propias-lista">
        <li v-for="a in asignaturas_docente" :key="a.idasignatura">
          <vx-card class="ml-propia">
            <feather-icon icon="FolderPlusIcon" svgClasses="w-5 h-5" class="ml-propia-icono p-3 inline-flex rounded-full text-primary" :style="{ background: 'rgba(var(--vs-primary),.15)' }" />
            <div class="ml-propia-texto" role="button" tabindex="0" @click="irCursosAsigDoc(a)" @keyup.enter.self="irCursosAsigDoc(a)">
              <span class="ml-propia-nombre">{{ a.nombreasignatura }}</span>
              <span class="ml-propia-sub">Asignatura creada por ti</span>
            </div>
            <vs-button color="danger" type="border" icon-pack="feather" icon="icon-trash" title="Eliminar asignatura" aria-label="Eliminar asignatura" @click="eliminarAsignatura(a)" />
          </vx-card>
        </li>
      </ul>
    </section>

    <!-- Ventana: crear asignatura -->
    <vs-popup class="ml-popup" title="Crear asignatura" :active.sync="modalAsignatura" :button-close-hidden="guardandoAsignatura">
      <form v-if="modalAsignatura" class="ml-form" novalidate @submit.prevent="crearAsignatura">
        <p class="ml-desc">Para dar una materia que no está en tus libros. Después creas sus cursos y compartes el código con tus estudiantes.</p>
        <vs-alert v-if="errorAsignatura" active="true" color="danger" icon-pack="feather" icon="icon-alert-triangle">{{ errorAsignatura }}</vs-alert>
        <vs-input ref="nombreAsignatura" v-model="nombreAsignatura" class="w-full" label="Nombre de la asignatura" maxlength="150" placeholder="Ej.: Robótica" autocomplete="off" :danger="!!errorAsignatura && !nombreAsignatura.trim()" />
        <vs-alert active="true" color="primary" icon-pack="feather" icon="icon-info">Antes de crearla, revisa tus libros: Naturales, Sociales, Lengua, Matemática, Computación y ECA de Prolipa ya vienen con su libro.</vs-alert>
        <div class="ml-popup-acciones">
          <vs-button color="primary" type="border" :disabled="guardandoAsignatura" @click="cerrarModal">Cancelar</vs-button>
          <vs-button color="primary" button="submit" :disabled="guardandoAsignatura">{{ guardandoAsignatura ? 'Creando…' : 'Crear asignatura' }}</vs-button>
        </div>
      </form>
    </vs-popup>
  </div>
</template>


<script>
/**
 * Mis libros (mismo diseño que «Mis libros» del docente en el Aula v3).
 * Todos los libros salen de una vez, agrupados por serie (o por área al elegir una serie),
 * con búsqueda y filtro de serie. Debajo, las asignaturas que creó el docente.
 * Usa los mismos servicios de siempre: series_libros_doc, ver_areas_serie y get_libros_serie.
 */
// Lo último que se cargó (por usuario y periodo): al volver a esta pantalla se muestra al instante y se actualiza por detrás
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
const cacheLibros = {}
const cacheAsignaturas = {}

export default {
    components: { EncabezadoCurso },
    data() {
        return {
            usuario: {},
            series: [],
            libros: [],
            cargando: true,
            error: '',
            texto: '',
            serie: null,
            asignaturas_docente: null,
            tab: 'libros',
            modalAsignatura: false,
            nombreAsignatura: '',
            errorAsignatura: '',
            guardandoAsignatura: false,
        }
    },
    computed: {
        // pestaña activa (0 = libros, 1 = asignaturas) para vs-tabs
        tabIdx: {
            get() { return this.tab === 'asignaturas' ? 1 : 0 },
            set(i) { this.cambiarTab(i === 1 ? 'asignaturas' : 'libros') },
        },
        periodo() {
            const p = localStorage.periodo_id
            return p && p !== 'undefined' && p !== 'null'
        },
        seriesConLibros() {
            return this.series.filter(s => this.libros.some(l => l.id_serie === s.id_serie))
        },
        filtrados() {
            const t = this.sinTildes(this.texto)
            return this.libros.filter(l =>
                (!this.serie || l.id_serie === this.serie) &&
                (!t || this.sinTildes(`${l.nombrelibro} ${l.area} ${l.nombre_serie}`).includes(t))
            )
        },
        // Por serie; con una serie elegida, por área
        grupos() {
            const clave = this.serie ? 'area' : 'nombre_serie'
            const mapa = new Map()
            for (const l of this.filtrados) {
                const k = l[clave] || 'Otros'
                if (!mapa.has(k)) mapa.set(k, [])
                mapa.get(k).push(l)
            }
            return [...mapa.entries()].map(([titulo, libros]) => ({ titulo, libros }))
        },
    },
    created() {
        this.usuario = JSON.parse(localStorage.getItem('usuario')) || {}
        if (this.$route.query.tab === 'asignaturas') this.tab = 'asignaturas'
        const c = cacheLibros[this.claveCache()]
        if (c) { this.series = c.series; this.libros = c.libros; this.cargando = false }
        if (cacheAsignaturas[this.usuario.idusuario]) this.asignaturas_docente = cacheAsignaturas[this.usuario.idusuario]
    },
    mounted() {
        localStorage.removeItem("tipo_asignatura")
        document.addEventListener('keydown', this.alEscape)
        this.cargarTodo()
        this.getAsignaturasDocente()
    },
    beforeDestroy() {
        document.removeEventListener('keydown', this.alEscape)
        // vs-popup se mueve a <body>: se quita al salir de la pantalla
        this.$children.forEach(c => { if (c.$options.name === 'VsPopup' && c.$el && c.$el.parentNode) c.$el.parentNode.removeChild(c.$el) })
    },
    methods: {
        claveCache() {
            return [this.usuario.idusuario, localStorage.periodo_id, localStorage.region].join('|')
        },
        alEscape(e) {
            if (e.key === 'Escape' && this.modalAsignatura) this.cerrarModal()
        },
        sinTildes(t) {
            return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
        },
        // La pestaña queda en la URL (?tab=) para que "atrás" vuelva a la misma
        cambiarTab(id) {
            this.tab = id
            const query = Object.assign({}, this.$route.query)
            if (id === 'libros') delete query.tab
            else query.tab = id
            this.$router.replace({ query }).catch(() => {})
        },
        limpiar() {
            this.texto = ''
            this.serie = null
        },
        portada(l) {
            return l.weblibro != null
                ? this.$data_url + 'archivos/upload/libro/' + l.weblibro + '/' + l.portada
                : this.$data_url + 'tareas/img/' + l.portada
        },
        // series → (libros y áreas de cada serie, en paralelo)
        async cargarTodo() {
            const me = this
            if (!me.periodo) { me.cargando = false; return }
            const tieneCache = me.libros.length > 0
            me.cargando = !tieneCache
            me.error = ''
            const idusuario = me.usuario.idusuario
            const region = localStorage.region
            const periodo = localStorage.periodo_id
            const get = (ruta) => me.$http.get(me.$server_url + ruta).then(r => Array.isArray(r.data) ? r.data : [])
            try {
                const series = await get('series_libros_doc/' + idusuario)
                const porSerie = await Promise.all(series.map(async (s) => {
                    const [libros, areas] = await Promise.all([
                        get('get_libros_serie/' + idusuario + '/' + s.id_serie + '/' + region + '/' + periodo),
                        Number(s.id_serie) === 6 ? [] : get('ver_areas_serie/' + s.id_serie + '/' + idusuario), // el plan lector no usa áreas
                    ])
                    const nombreArea = {}
                    areas.forEach(a => { nombreArea[String(a.iniciales)] = String(a.nombre).replace(/[0-9]/g, '').trim() })
                    return libros
                        .filter(l => l.weblibro && String(l.weblibro).length > 3) // misma regla de siempre
                        .map(l => ({
                            ...l,
                            id_serie: s.id_serie,
                            nombre_serie: s.nombre_serie,
                            area: Number(s.id_serie) === 6 ? 'Plan lector' : nombreArea[String(l.area_idarea)] || 'Otras áreas',
                        }))
                }))
                const vistos = new Set()
                me.series = series
                me.libros = porSerie.flat().filter(l => (vistos.has(l.idlibro) ? false : vistos.add(l.idlibro)))
                cacheLibros[me.claveCache()] = { series: me.series, libros: me.libros }
            } catch (e) {
                if (!tieneCache) me.error = 'No se pudieron cargar tus libros.'
            } finally {
                me.cargando = false
            }
        },
        getAsignaturasDocente() {
            const me = this
            this.$http.get(this.$server_url + 'asignaturas_crea_docente/' + me.usuario.idusuario)
                .then(function (response) {
                    me.asignaturas_docente = Array.isArray(response.data) ? response.data : []
                    cacheAsignaturas[me.usuario.idusuario] = me.asignaturas_docente
                })
                .catch(function () {
                    me.asignaturas_docente = []
                })
        },
        irAyuda() {
            this.$router.push('/soporte/docente')
        },
        abrirModal() {
            this.nombreAsignatura = ''
            this.errorAsignatura = ''
            this.modalAsignatura = true
            setTimeout(() => { const c = this.$refs.nombreAsignatura; if (c && c.$refs.vsinput) c.$refs.vsinput.focus() }, 200)
        },
        // Los nombres de serie vienen de la base en minúsculas y sin tildes
        nombreSerie(n) {
            return String(n || '').toLowerCase().replace(/\bedicion\b/g, 'edición').replace(/\bplanlector\b/g, 'plan lector')
        },
        cerrarModal() {
            if (this.guardandoAsignatura) return
            this.modalAsignatura = false
        },
        // Mismo proceso de siempre (cursos.vue / nuevo.vue): crear la asignatura sin libro y asignarla al docente
        async crearAsignatura() {
            const me = this
            const nombre = me.nombreAsignatura.trim()
            me.errorAsignatura = ''
            if (!nombre) { me.errorAsignatura = 'Escribe el nombre de la asignatura.'; return }
            me.guardandoAsignatura = true
            try {
                const f1 = new FormData()
                f1.append('otraAsignatura', 'yes')
                f1.append('nombreasignatura', nombre)
                f1.append('area_idarea', 83)
                f1.append('nivel_idnivel', 30)
                f1.append('tipo_asignatura', 0)
                const r = await me.$http.post(me.$server_url + 'asignatura', f1)
                const f2 = new FormData()
                f2.append('usuario_idusuario', me.usuario.idusuario)
                f2.append('asignatura_idasignatura', r.data.idasignatura)
                await me.$http.post(me.$server_url + 'guardar_asignatura_usuario', f2)
                me.modalAsignatura = false
                me.getAsignaturasDocente()
                me.$vs.notify({ color: 'success', title: 'Asignatura creada', text: 'Ahora crea su primer curso.' })
            } catch (e) {
                me.errorAsignatura = (e && e.response && e.response.data && e.response.data.message) || 'No se pudo crear la asignatura. Revisa tu conexión e intenta de nuevo.'
            } finally {
                me.guardandoAsignatura = false
            }
        },
        irDesgloseLibro(item) {
            localStorage.datoUser = localStorage.getItem("usuario")
            localStorage.idlibro = item.idlibro
            localStorage.idasignatura = item.idasignatura
            localStorage.nombreasignatura = item.nombreasignatura
            localStorage.tipo_asignatura = "prolipa" //asignaturas de prolipa
            this.$router.push('/docente/libro/desgloselibro')
        },
        irCursosAsigDoc(item) {
            localStorage.idlibro = item.idlibro
            localStorage.idasignatura = item.idasignatura
            localStorage.nombreasignatura = item.nombreasignatura
            localStorage.tipo_asignatura = "docente" //asignaturas creadas por el docente
            this.$router.push('/docente/cursos_asig_docente')
        },
        eliminarAsignatura(item) {
            this.$vs.dialog({
                color: 'danger',
                title: `Eliminar asignatura`,
                acceptText: 'Eliminar',
                cancelText: 'Cancelar',
                text: `¿Seguro que quieres eliminar «${item.nombreasignatura}»?`,
                accept: () => this.acceptAlert(item.idasignatura),
            })
        },
        acceptAlert(idasignatura) {
            const me = this
            this.$http.get(this.$server_url + "deshabilitarasignatura/" + idasignatura)
                .then(function () {
                    me.getAsignaturasDocente()
                    me.$vs.notify({
                        color: 'success',
                        title: 'Aceptado',
                        text: 'Asignatura eliminada'
                    })
                })
                .catch(function () {
                    me.$vs.notify({
                        color: 'danger',
                        title: 'Error',
                        text: 'No se pudo eliminar la asignatura. Intenta de nuevo.'
                    })
                })
        },
    },
}
</script>

<style scoped>
/* Solo acomodo (flex/grid/espaciado), esqueletos y portadas; el aspecto lo ponen los componentes Vuexy */
.ml-capital { text-transform: capitalize; }
.ml-desc { margin: 2px 0 0; font-size: 0.875rem; opacity: 0.7; }
.ml-tabs { margin-bottom: 16px; }
.ml-barra { margin-bottom: 16px; }
.ml-buscar { width: 100%; max-width: 360px; }

/* Filtro por serie */
.ml-chips { margin-bottom: 20px; }
.ml-chips >>> .vs-button-text { text-transform: capitalize; }

/* Libros */
.ml-grupo { margin-bottom: 32px; }
.ml-grupo-titulo { margin: 0 0 12px; font-size: 0.875rem; font-weight: 600; opacity: 0.7; }
.ml-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; margin: 0; padding: 0; list-style: none; }
.ml-item { display: flex; }
.ml-libro { width: 100%; margin-bottom: 0; cursor: pointer; transition: box-shadow 0.2s ease, transform 0.2s ease; }
.ml-libro:hover { transform: translateY(-2px); box-shadow: 0 8px 22px rgba(15, 23, 42, 0.14); }
.ml-libro:focus-visible { outline: 2px solid rgba(var(--vs-primary), 1); outline-offset: 2px; }
.ml-libro >>> .vx-card__body { display: flex; flex-direction: column; height: 100%; padding: 0; border-radius: inherit; overflow: hidden; }
.ml-portada { display: block; width: 100%; aspect-ratio: 1 / 1; object-fit: cover; background: #f1f5f9; }
.ml-libro-cuerpo { display: flex; flex: 1; flex-direction: column; gap: 8px; padding: 12px; }
.ml-libro-nombre { display: -webkit-box; margin: 0; overflow: hidden; font-size: 0.875rem; font-weight: 600; line-height: 1.35; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.ml-plus { width: fit-content; margin: auto 0 0; }

/* Estados */
.ml-estado { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 24px 0; text-align: center; }
.ml-estado-icono { opacity: 0.5; }
.ml-estado-titulo { margin: 0; font-weight: 600; }
.ml-estado-detalle { margin: 0; max-width: 420px; font-size: 0.875rem; opacity: 0.7; }
.ml-vacio { margin: 0; font-size: 0.875rem; text-align: center; opacity: 0.8; }
.ml-esqueleto { aspect-ratio: 3 / 4; background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 37%, #f1f5f9 63%); background-size: 400% 100%; border-radius: 6px; animation: ml-brillo 1.4s ease infinite; }
@keyframes ml-brillo { 0% { background-position: 100% 50%; } 100% { background-position: 0 50%; } }

/* Asignaturas propias */
.ml-propias-cab { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
.ml-propias-titulo { margin: 0; font-size: 1.05rem; font-weight: 600; }
.ml-propias-lista { display: grid; grid-template-columns: 1fr; gap: 12px; margin: 0; padding: 0; list-style: none; }
.ml-propia { margin: 0; }
.ml-propia >>> .vx-card__body { display: flex; align-items: center; gap: 12px; padding: 12px 14px; }
.ml-propia-icono { flex-shrink: 0; }
.ml-propia-texto { display: flex; flex: 1; flex-direction: column; min-width: 0; cursor: pointer; }
.ml-propia-nombre { font-size: 0.9rem; font-weight: 600; overflow-wrap: anywhere; }
.ml-propia-sub { font-size: 0.75rem; opacity: 0.7; }

/* Ventana de crear asignatura */
.ml-popup >>> .vs-popup { width: 480px; max-width: calc(100vw - 16px); }
.ml-form { display: flex; flex-direction: column; gap: 14px; }
.ml-popup-acciones { display: flex; justify-content: flex-end; gap: 8px; }

@media (min-width: 640px) { .ml-grid { grid-template-columns: repeat(3, 1fr); } .ml-propias-lista { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1024px) { .ml-grid { grid-template-columns: repeat(4, 1fr); } }
@media (min-width: 1280px) { .ml-grid { grid-template-columns: repeat(5, 1fr); } .ml-propias-lista { grid-template-columns: repeat(3, 1fr); } }
@media (prefers-reduced-motion: reduce) { .ml-libro, .ml-esqueleto { transition: none; animation: none; } .ml-libro:hover { transform: none; } }

/* ==== modo oscuro (solo lo propio: portada y esqueleto) ==== */
body.theme-dark .ml-portada { background: #222a5c; }
body.theme-dark .ml-esqueleto { background: linear-gradient(90deg, #171e49 25%, #222a5c 37%, #171e49 63%); background-size: 400% 100%; }
/* ==== fin modo oscuro ==== */
</style>
