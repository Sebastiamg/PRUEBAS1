<template>
  <div class="ml">
    <!-- Encabezado + búsqueda -->
    <div class="ml-encabezado">
      <div class="ml-encabezado-texto">
        <span class="ml-encabezado-icono"><feather-icon icon="BookOpenIcon" svgClasses="w-6 h-6" /></span>
        <div class="ml-encabezado-titulos">
          <h1 class="ml-h1">Mis libros</h1>
          <p class="ml-desc">Elige un libro para ver sus unidades, guías y recursos.</p>
        </div>
      </div>
      <div v-if="libros.length > 6 && tab === 'libros'" class="ml-buscar">
        <feather-icon icon="SearchIcon" svgClasses="w-4 h-4" class="ml-buscar-icono" />
        <input v-model="texto" type="search" class="ml-buscar-input" placeholder="Buscar libro…" aria-label="Buscar libro">
      </div>
    </div>

    <!-- Pestañas -->
    <div class="ml-tabs" role="tablist">
      <button type="button" role="tab" class="ml-tab" :class="{ 'ml-tab-activa': tab === 'libros' }" :aria-selected="String(tab === 'libros')" @click="cambiarTab('libros')">
        <feather-icon icon="BookOpenIcon" svgClasses="w-4 h-4" /> Libros
        <span v-if="libros.length" class="ml-cuenta">{{ libros.length }}</span>
      </button>
      <button type="button" role="tab" class="ml-tab" :class="{ 'ml-tab-activa': tab === 'asignaturas' }" :aria-selected="String(tab === 'asignaturas')" @click="cambiarTab('asignaturas')">
        <feather-icon icon="FolderPlusIcon" svgClasses="w-4 h-4" /> Mis asignaturas
        <span v-if="asignaturas_docente && asignaturas_docente.length" class="ml-cuenta">{{ asignaturas_docente.length }}</span>
      </button>
    </div>

    <div v-show="tab === 'libros'">
    <!-- Sin periodo activo -->
    <div v-if="!periodo" class="ml-estado">
      <feather-icon icon="BookIcon" svgClasses="w-8 h-8" class="ml-estado-icono" />
      <p class="ml-estado-titulo">Tu institución todavía no tiene un periodo activo</p>
      <p class="ml-estado-detalle">Sin periodo no podemos mostrar tus libros. Pide ayuda y lo revisamos contigo.</p>
      <a href="#" class="ml-enlace" @click.prevent="irAyuda()">Pedir ayuda</a>
    </div>

    <template v-else>
      <!-- Filtro por serie -->
      <div v-if="seriesConLibros.length > 1" class="ml-chips" role="group" aria-label="Filtrar por serie">
        <button type="button" class="ml-chip" :class="{ 'ml-chip-activo': !serie }" @click="serie = null">Todos</button>
        <button v-for="s in seriesConLibros" :key="s.id_serie" type="button" class="ml-chip ml-capital"
          :class="{ 'ml-chip-activo': serie === s.id_serie }" @click="serie = s.id_serie">{{ String(s.nombre_serie).toLowerCase() }}</button>
      </div>

      <!-- Cargando -->
      <div v-if="cargando" class="ml-grid">
        <div v-for="i in 10" :key="i" class="ml-esqueleto"></div>
      </div>
      <!-- Error -->
      <div v-else-if="error" class="ml-estado">
        <p class="ml-estado-titulo">{{ error }}</p>
        <a href="#" class="ml-enlace" @click.prevent="cargarTodo()">Reintentar</a>
      </div>
      <!-- Sin libros -->
      <div v-else-if="!libros.length" class="ml-estado">
        <feather-icon icon="BookOpenIcon" svgClasses="w-8 h-8" class="ml-estado-icono" />
        <p class="ml-estado-titulo">Aún no tienes libros en este periodo</p>
        <p class="ml-estado-detalle">Cuando tu institución te asigne libros aparecerán aquí. Si crees que es un error, pide ayuda.</p>
        <a href="#" class="ml-enlace" @click.prevent="irAyuda()">Pedir ayuda</a>
      </div>
      <!-- Sin resultados -->
      <div v-else-if="!filtrados.length" class="ml-estado">
        <p class="ml-estado-titulo">No encontramos ese libro</p>
        <p class="ml-estado-detalle">Prueba con otra palabra o mira todos tus libros.</p>
        <a href="#" class="ml-enlace" @click.prevent="limpiar()">Ver todos mis libros</a>
      </div>
      <!-- Libros agrupados -->
      <template v-else>
        <section v-for="g in grupos" :key="g.titulo" class="ml-grupo" :aria-label="g.titulo">
          <h2 v-if="grupos.length > 1" class="ml-grupo-titulo ml-capital">{{ String(g.titulo).toLowerCase() }}</h2>
          <ul class="ml-grid">
            <li v-for="l in g.libros" :key="l.idlibro">
              <a href="#" class="ml-libro" @click.prevent="irDesgloseLibro(l)">
                <img class="ml-portada" :src="portada(l)" :alt="l.nombrelibro" loading="lazy" @error="$event.target.style.visibility = 'hidden'">
                <div class="ml-libro-cuerpo">
                  <p class="ml-libro-nombre">{{ l.nombrelibro }}</p>
                  <!-- Libro Plus: el folleto viene dentro de este libro -->
                  <span v-if="Number(l.id_folleto) > 0" class="ml-plus">
                    <feather-icon icon="FileTextIcon" svgClasses="w-3 h-3" /> Libro + folleto
                  </span>
                </div>
              </a>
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
        <button type="button" class="ml-boton" @click="abrirModal()">
          <feather-icon icon="PlusIcon" svgClasses="w-4 h-4" /> Crear asignatura
        </button>
      </div>
      <p v-if="asignaturas_docente === null" class="ml-cargando">Cargando tus asignaturas…</p>
      <p v-else-if="!asignaturas_docente.length" class="ml-vacio">
        Todavía no creaste asignaturas. Pulsa «Crear asignatura» para empezar.
      </p>
      <ul v-else class="ml-propias-lista">
        <li v-for="a in asignaturas_docente" :key="a.idasignatura" class="ml-propia">
          <a href="#" class="ml-propia-enlace" @click.prevent="irCursosAsigDoc(a)">
            <span class="ml-propia-icono"><feather-icon icon="FolderPlusIcon" svgClasses="w-5 h-5" /></span>
            <span class="ml-propia-texto">
              <span class="ml-propia-nombre">{{ a.nombreasignatura }}</span>
              <span class="ml-propia-sub">Asignatura creada por ti</span>
            </span>
          </a>
          <button type="button" class="ml-eliminar" title="Eliminar asignatura" aria-label="Eliminar asignatura"
            @click="eliminarAsignatura(a)">
            <feather-icon icon="TrashIcon" svgClasses="w-4 h-4" />
          </button>
        </li>
      </ul>
    </section>

    <!-- Modal: crear asignatura -->
    <div v-if="modalAsignatura" class="ml-modal-fondo" @mousedown.self="cerrarModal" @keydown.esc="cerrarModal">
      <div class="ml-modal" role="dialog" aria-modal="true" aria-labelledby="ml-modal-titulo">
        <div class="ml-modal-cab">
          <h3 id="ml-modal-titulo" class="ml-modal-titulo">Crear asignatura</h3>
          <button type="button" class="ml-modal-x" aria-label="Cerrar" @click="cerrarModal"><feather-icon icon="XIcon" svgClasses="w-5 h-5" /></button>
        </div>
        <form class="ml-modal-cuerpo" novalidate @submit.prevent="crearAsignatura">
          <p class="ml-desc" style="margin:0">Para dar una materia que no está en tus libros. Después creas sus cursos y compartes el código con tus estudiantes.</p>
          <div v-if="errorAsignatura" class="ml-modal-error" role="alert">{{ errorAsignatura }}</div>
          <div class="ml-campo">
            <label class="ml-label" for="ml-nombre-asig">Nombre de la asignatura</label>
            <input id="ml-nombre-asig" ref="nombreAsignatura" v-model="nombreAsignatura" class="ml-input" :class="{ 'ml-input-error': errorAsignatura && !nombreAsignatura.trim() }" type="text" maxlength="150" placeholder="Ej.: Robótica" autocomplete="off">
          </div>
          <p class="ml-modal-aviso">Antes de crearla, revisa tus libros: Naturales, Sociales, Lengua, Matemática, Computación y ECA de Prolipa ya vienen con su libro.</p>
          <div class="ml-modal-acciones">
            <button type="button" class="ml-btn-sec" @click="cerrarModal">Cancelar</button>
            <button type="submit" class="ml-btn-pri" :disabled="guardandoAsignatura">{{ guardandoAsignatura ? 'Creando…' : 'Crear asignatura' }}</button>
          </div>
        </form>
      </div>
    </div>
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
const cacheLibros = {}
const cacheAsignaturas = {}

export default {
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
            this.$nextTick(() => { if (this.$refs.nombreAsignatura) this.$refs.nombreAsignatura.focus() })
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
                text: `¿Está seguro de eliminar «${item.nombreasignatura}»?`,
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
.ml-capital{ text-transform: capitalize; }
.ml-h1{ margin: 0; font-size: 1.5rem; font-weight: 600; letter-spacing: -0.01em; color: #0f172a; }
.ml-desc{ margin: 2px 0 0; font-size: 0.875rem; color: #64748b; }

/* Encabezado */
.ml-encabezado{
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 24px;
}
.ml-encabezado-texto{ display: flex; align-items: center; gap: 12px; min-width: 0; }
.ml-encabezado-icono{
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: #f0f9ff;
  color: #0369a1;
}
.ml-encabezado-titulos{ min-width: 0; }
.ml-buscar{ position: relative; flex-shrink: 0; }
/* feather-icon trae la clase relative de Tailwind: hay que forzar absolute */
.ml-buscar .ml-buscar-icono{ position: absolute !important; left: 12px; top: 50%; transform: translateY(-50%); display: flex; color: #94a3b8; pointer-events: none; }
.ml-buscar-input{
  width: 100%;
  padding: 8px 12px 8px 34px;
  font-size: 0.875rem;
  color: #0f172a;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  outline: none;
}
.ml-buscar-input:focus{ border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }

/* Pestañas */
.ml-tabs{ display: flex; gap: 4px; margin-bottom: 20px; overflow-x: auto; overflow-y: hidden; border-bottom: 1px solid #e2e8f0; }
/* sin barra de desplazamiento visible (se sigue pudiendo deslizar) */
.ml-tabs { scrollbar-width: none; -ms-overflow-style: none; }
.ml-tabs::-webkit-scrollbar { display: none; }
.ml-tab{ display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; margin-bottom: -1px; padding: 10px 16px; font-size: 0.9rem; font-weight: 500; color: #64748b; background: none; border: 0; border-bottom: 2px solid transparent; cursor: pointer; transition: color 0.15s ease, border-color 0.15s ease; }
.ml-tab:hover{ color: #0f172a; }
.ml-tab-activa{ color: #0369a1; border-bottom-color: #0284c7; font-weight: 600; }
.ml-cuenta{ padding: 0 7px; font-size: 0.72rem; font-weight: 600; line-height: 1.4rem; color: #475569; background: #f1f5f9; border-radius: 999px; }
.ml-tab-activa .ml-cuenta{ color: #0369a1; background: #e0f2fe; }

/* Chips de serie */
.ml-chips{
  display: flex;
  gap: 8px;
  margin-bottom: 20px;
  padding-bottom: 4px;
  overflow-x: auto;
}
/* sin barra de desplazamiento visible (se sigue pudiendo deslizar) */
.ml-chips { scrollbar-width: none; -ms-overflow-style: none; }
.ml-chips::-webkit-scrollbar { display: none; }
.ml-chip{
  flex-shrink: 0;
  padding: 6px 12px;
  font-size: 0.875rem;
  font-weight: 500;
  color: #475569;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 999px;
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease;
}
.ml-chip:hover{ border-color: #cbd5e1; }
.ml-chip-activo,
.ml-chip-activo:hover{ color: #fff; background: #0284c7; border-color: #0284c7; }

/* Libros */
.ml-grupo{ margin-bottom: 32px; }
.ml-grupo-titulo{ margin: 0 0 12px; font-size: 0.875rem; font-weight: 600; color: #64748b; }
.ml-grid{
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.ml-libro{
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  color: inherit;
  text-decoration: none;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
  transition: box-shadow 0.2s ease, transform 0.2s ease;
}
.ml-libro:hover{ box-shadow: 0 6px 18px rgba(15, 23, 42, 0.12); transform: translateY(-2px); }
.ml-portada{
  display: block;
  width: 100%;
  aspect-ratio: 1 / 1;
  object-fit: cover;
  background: #f1f5f9;
}
.ml-libro-cuerpo{ display: flex; flex: 1; flex-direction: column; gap: 8px; padding: 12px; }
.ml-libro-nombre{
  margin: 0;
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.35;
  color: #1e293b;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.ml-libro:hover .ml-libro-nombre{ color: #0369a1; }
.ml-plus{
  display: inline-flex;
  align-items: center;
  gap: 4px;
  width: fit-content;
  margin-top: auto;
  padding: 2px 8px;
  font-size: 0.75rem;
  font-weight: 600;
  color: #92400e;
  background: #fffbeb;
  border-radius: 999px;
}

/* Estados */
.ml-estado{
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 40px 16px;
  text-align: center;
  background: #fff;
  border: 1px dashed #cbd5e1;
  border-radius: 12px;
}
.ml-estado-icono{ color: #94a3b8; }
.ml-estado-titulo{ margin: 0; font-weight: 600; color: #0f172a; }
.ml-estado-detalle{ margin: 0; max-width: 420px; font-size: 0.875rem; color: #64748b; }
.ml-enlace{ margin-top: 6px; font-size: 0.875rem; font-weight: 500; color: #0284c7; text-decoration: none; }
.ml-enlace:hover{ text-decoration: underline; }
.ml-esqueleto{
  aspect-ratio: 3 / 4;
  background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 37%, #f1f5f9 63%);
  background-size: 400% 100%;
  animation: ml-brillo 1.4s ease infinite;
  border-radius: 12px;
}
@keyframes ml-brillo{
  0%{ background-position: 100% 50%; }
  100%{ background-position: 0 50%; }
}

/* Asignaturas propias */
.ml-propias{ margin-top: 4px; }
.ml-propias-cab{
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}
.ml-propias-titulo{ margin: 0; font-size: 1rem; font-weight: 600; color: #1e293b; }
.ml-boton{
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  font-size: 0.875rem;
  font-weight: 500;
  color: #334155;
  background: #fff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.15s ease;
}
.ml-boton:hover{ background: #f8fafc; }
.ml-cargando{ margin: 0; font-size: 0.875rem; color: #94a3b8; }
.ml-vacio{
  margin: 0;
  padding: 24px 16px;
  text-align: center;
  font-size: 0.875rem;
  color: #64748b;
  border: 1px dashed #cbd5e1;
  border-radius: 12px;
}
.ml-propias-lista{
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.ml-propia{
  display: flex;
  align-items: center;
  gap: 8px;
  padding-right: 12px;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
  transition: border-color 0.15s ease;
}
.ml-propia:hover{ border-color: #7dd3fc; }
.ml-propia-enlace{
  display: flex;
  flex: 1;
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding: 16px 0 16px 16px;
  color: inherit;
  text-decoration: none;
}
.ml-propia-icono{
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  color: #0369a1;
  background: #f0f9ff;
  border-radius: 8px;
}
.ml-propia-texto{ min-width: 0; }
.ml-propia-nombre{
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 500;
  color: #1e293b;
}
.ml-propia-sub{ display: block; font-size: 0.75rem; color: #64748b; }
.ml-eliminar{
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  color: #94a3b8;
  background: transparent;
  border: 0;
  border-radius: 8px;
  cursor: pointer;
}
.ml-eliminar:hover{ color: #dc2626; background: #fef2f2; }

/* Modal */
.ml-modal-fondo{ position: fixed; inset: 0; z-index: 100000; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(15, 23, 42, 0.5); }
.ml-modal{ width: 100%; max-width: 448px; background: #fff; border-radius: 16px; box-shadow: 0 20px 50px rgba(15, 23, 42, 0.25); }
.ml-modal-cab{ display: flex; align-items: center; justify-content: space-between; padding: 18px 24px 4px; }
.ml-modal-titulo{ margin: 0; font-size: 1.15rem; font-weight: 600; color: #0f172a; }
.ml-modal-x{ display: grid; place-items: center; width: 32px; height: 32px; color: #64748b; background: none; border: 0; border-radius: 8px; cursor: pointer; }
.ml-modal-x:hover{ background: #f1f5f9; color: #0f172a; }
.ml-modal-cuerpo{ display: flex; flex-direction: column; gap: 16px; padding: 12px 24px 24px; }
.ml-modal-error{ padding: 10px 12px; font-size: 0.85rem; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 10px; }
.ml-campo{ display: flex; flex-direction: column; gap: 6px; }
.ml-label{ font-size: 0.8rem; font-weight: 600; color: #475569; }
.ml-input{ width: 100%; height: 40px; padding: 9px 12px; font-family: inherit; font-size: 0.9rem; color: #0f172a; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; outline: none; transition: border-color 0.15s ease, box-shadow 0.15s ease; }
.ml-input::placeholder{ color: #94a3b8; }
.ml-input:focus{ border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.ml-input-error{ border-color: #ef4444; }
.ml-modal-aviso{ margin: 0; padding: 10px 12px; font-size: 0.78rem; color: #92400e; background: #fffbeb; border-radius: 10px; }
.ml-modal-acciones{ display: flex; justify-content: flex-end; gap: 8px; padding-top: 4px; }
.ml-btn-sec,
.ml-btn-pri{ padding: 9px 16px; font-size: 0.875rem; font-weight: 500; border-radius: 10px; cursor: pointer; border: 1px solid transparent; }
.ml-btn-sec{ color: #475569; background: #fff; border-color: #cbd5e1; }
.ml-btn-sec:hover{ background: #f8fafc; }
.ml-btn-pri{ color: #fff; background: #0284c7; }
.ml-btn-pri:hover:not(:disabled){ background: #0369a1; }
.ml-btn-pri:disabled{ opacity: 0.6; cursor: wait; }

@media (min-width: 640px){
  .ml-encabezado{ flex-direction: row; align-items: center; justify-content: space-between; }
  .ml-buscar-input{ width: 260px; }
  .ml-grid{ grid-template-columns: repeat(3, 1fr); }
  .ml-propias-lista{ grid-template-columns: repeat(2, 1fr); }
}
@media (min-width: 768px){
  .ml-h1{ font-size: 1.75rem; }
}
@media (min-width: 1024px){
  .ml-grid{ grid-template-columns: repeat(4, 1fr); }
}
@media (min-width: 1280px){
  .ml-grid{ grid-template-columns: repeat(5, 1fr); }
  .ml-propias-lista{ grid-template-columns: repeat(3, 1fr); }
}
/* ==== modo oscuro (generado) ==== */
body.theme-dark .ml-h1 { color: #ebeefd; }
body.theme-dark .ml-desc { color: #c2c6dc; }
body.theme-dark .ml-encabezado-icono { background: hsla(204,100%,60%,.16); color: hsl(201,75%,74%); }
body.theme-dark .ml-buscar .ml-buscar-icono { color: #9aa3c7; }
body.theme-dark .ml-buscar-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .ml-tabs { border-bottom: 1px solid #414561; }
body.theme-dark .ml-tab { color: #c2c6dc; }
body.theme-dark .ml-tab:hover { color: #ebeefd; }
body.theme-dark .ml-tab-activa { color: hsl(201,75%,74%); }
body.theme-dark .ml-cuenta { color: #c2c6dc; background: #222a5c; }
body.theme-dark .ml-tab-activa .ml-cuenta { color: hsl(201,75%,74%); background: hsla(204,94%,60%,.16); }
body.theme-dark .ml-chip { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .ml-chip:hover { border-color: #414561; }
body.theme-dark .ml-grupo-titulo { color: #c2c6dc; }
body.theme-dark .ml-libro { background: #171e49; border: 1px solid #414561; }
body.theme-dark .ml-portada { background: #222a5c; }
body.theme-dark .ml-libro-nombre { color: #ebeefd; }
body.theme-dark .ml-libro:hover .ml-libro-nombre { color: hsl(201,75%,74%); }
body.theme-dark .ml-plus { color: hsl(23,75%,74%); background: hsla(48,100%,60%,.16); }
body.theme-dark .ml-estado { background: #171e49; border: 1px dashed #414561; }
body.theme-dark .ml-estado-icono { color: #9aa3c7; }
body.theme-dark .ml-estado-titulo { color: #ebeefd; }
body.theme-dark .ml-estado-detalle { color: #c2c6dc; }
body.theme-dark .ml-enlace { color: hsl(200,75%,74%); }
body.theme-dark .ml-propias-titulo { color: #ebeefd; }
body.theme-dark .ml-boton { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .ml-boton:hover { background: #1b2252; }
body.theme-dark .ml-cargando { color: #9aa3c7; }
body.theme-dark .ml-vacio { color: #c2c6dc; border: 1px dashed #414561; }
body.theme-dark .ml-propia { background: #171e49; border: 1px solid #414561; }
body.theme-dark .ml-propia:hover { border-color: hsla(199,70%,60%,.45); }
body.theme-dark .ml-propia-icono { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); }
body.theme-dark .ml-propia-nombre { color: #ebeefd; }
body.theme-dark .ml-propia-sub { color: #c2c6dc; }
body.theme-dark .ml-eliminar { color: #9aa3c7; }
body.theme-dark .ml-eliminar:hover { color: hsl(0,75%,74%); background: hsla(0,86%,60%,.16); }
body.theme-dark .ml-modal { background: #171e49; }
body.theme-dark .ml-modal-titulo { color: #ebeefd; }
body.theme-dark .ml-modal-x { color: #c2c6dc; }
body.theme-dark .ml-modal-x:hover { background: #222a5c; color: #ebeefd; }
body.theme-dark .ml-modal-error { color: hsl(0,75%,74%); background: hsla(0,86%,60%,.16); border: 1px solid hsla(0,70%,60%,.45); }
body.theme-dark .ml-label { color: #c2c6dc; }
body.theme-dark .ml-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .ml-input::placeholder { color: #9aa3c7; }
body.theme-dark .ml-modal-aviso { color: hsl(23,75%,74%); background: hsla(48,100%,60%,.16); }
body.theme-dark .ml-btn-sec { color: #c2c6dc; background: #171e49; border-color: #414561; }
body.theme-dark .ml-btn-sec:hover { background: #1b2252; }
/* ==== fin modo oscuro ==== */
</style>
