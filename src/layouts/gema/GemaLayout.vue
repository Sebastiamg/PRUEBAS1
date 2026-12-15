<template>
  <div class="gema-root gema-layout" :data-gema-theme="sesion.state.tema">
    <!-- Barra de suplantacion: siempre visible mientras root ve como otro -->
    <div v-if="sesion.state.impersonado" class="gema-imp">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
        <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6z" />
        <circle cx="12" cy="12" r="2.6" />
      </svg>
      <span>
        Viendo el módulo como <strong>{{ nombreUsuario }}</strong>
        <template v-if="sesion.state.actorReal">
          &mdash; sesión real de {{ sesion.state.actorReal.nombre_completo }}
        </template>
      </span>
      <button class="gema-btn is-sm gema-imp-btn" type="button" :disabled="saliendo" @click="salirImpersonacion">
        Volver a mi sesión
      </button>
    </div>

    <div class="gema-shell">
      <!-- =============================== MENU =============================== -->
      <aside class="gema-side" :class="{ 'is-min': menuMinimo }">
        <div class="gema-side-marca">
          <span class="gema-side-marca-logo" aria-hidden="true">G</span>
          <span class="gema-side-sigla">
            <strong>Gestión Estratégica</strong>
            <small>Prolipa</small>
          </span>
          <button
            class="gema-btn is-quiet is-icon gema-side-toggle"
            type="button"
            :title="menuMinimo ? 'Expandir menú' : 'Contraer menú'"
            @click="alternarMenu"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <path :d="menuMinimo ? 'M9 6l6 6-6 6' : 'M15 6l-6 6 6 6'" />
            </svg>
          </button>
        </div>

        <nav class="gema-side-nav">
          <div v-for="grupo in menu" :key="grupo.nombre" class="gema-side-grupo">
            <!-- Los grupos de configuracion vienen plegados: son 8 de las 19
                 opciones y casi no se tocan. Plegarlos deja a la vista solo el
                 trabajo del dia. -->
            <button
              v-if="!menuMinimo && grupo.plegable"
              class="gema-side-grupo-btn"
              type="button"
              @click="alternarGrupo(grupo.nombre)"
            >
              <span class="gema-eyebrow">{{ grupo.nombre }}</span>
              <span class="gema-side-chevron">{{ grupoAbierto(grupo.nombre) ? '−' : '+' }}</span>
            </button>

            <span
              v-else-if="!menuMinimo"
              class="gema-eyebrow gema-side-grupo-tit"
            >{{ grupo.nombre }}</span>

            <template v-if="grupoVisible(grupo)">
              <router-link
                v-for="item in grupo.items"
                :key="item.codigo"
                :to="{ name: item.ruta }"
                class="gema-side-item"
                :class="{ 'router-link-exact-active': esItemActivo(item) }"
                :title="tituloItem(item)"
              >
                <!-- El numero es el mismo del asistente del inicio -->
                <span v-if="item.numero" class="gema-side-num" :class="'es-' + item.estado">
                  {{ item.numero }}
                </span>
                <feather-icon v-else :icon="item.icono" svg-classes="gema-side-icono" />

                <span v-if="!menuMinimo" class="gema-side-texto">{{ item.nombre }}</span>

                <span
                  v-if="!menuMinimo && item.estado === 'pendiente'"
                  class="gema-side-alerta"
                  title="Tiene algo pendiente aquí"
                ></span>
              </router-link>
            </template>
          </div>
        </nav>
      </aside>

      <!-- ============================== CONTENIDO ============================== -->
      <div class="gema-main">
        <header class="gema-top">
          <div class="gema-top-migas">
            <span>Gestión Estratégica</span>
            <template v-if="faseActual">
              <span class="gema-top-miga-sep">›</span>
              <span>{{ faseActual }}</span>
            </template>
          </div>

          <div class="gema-spacer"></div>

          <button
            class="gema-btn is-quiet is-icon"
            type="button"
            :title="sesion.state.tema === 'dark' ? 'Tema claro' : 'Tema oscuro'"
            @click="sesion.alternarTema()"
          >
            <svg v-if="sesion.state.tema === 'dark'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" />
            </svg>
            <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">
              <path d="M20 14.5A8.5 8.5 0 019.5 4a7 7 0 100 14 8.5 8.5 0 0010.5-3.5z" />
            </svg>
          </button>

          <button
            v-if="sesion.esRoot && !sesion.state.impersonado"
            class="gema-btn is-quiet"
            type="button"
            @click="abrirImpersonar"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6z" />
              <circle cx="12" cy="12" r="2.6" />
            </svg>
            Ver como
          </button>

          <div class="gema-top-sep"></div>

          <div class="gema-top-user">
            <span class="gema-top-avatar" aria-hidden="true">{{ iniciales }}</span>
            <div class="gema-top-user-txt">
              <span class="gema-top-user-nombre">{{ nombreUsuario }}</span>
              <span class="gema-top-user-rol">{{ perfilYUnidad }}</span>
            </div>
            <button class="gema-btn is-quiet is-icon" type="button" title="Cerrar sesión" @click="cerrarSesion">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" />
              </svg>
            </button>
          </div>
        </header>

        <main class="gema-body">
          <div class="gema-pagina-cab">
            <h1 class="gema-pagina-titulo">{{ tituloActual }}</h1>
            <p v-if="ayudaActual" class="gema-pagina-ayuda">{{ ayudaActual }}</p>
          </div>

          <router-view />
        </main>
      </div>
    </div>

    <!-- ========================= PANEL: VER COMO ========================= -->
    <gema-panel :abierto="panelImp" titulo="Ver el módulo como otro colaborador" @cerrar="panelImp = false">
      <div class="gema-alert">
        Se abrirá una sesión con la vista y los permisos de esa persona. Todo lo que
        haga queda registrado en auditoría con su nombre y el de usted.
      </div>

      <div class="gema-search">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" />
        </svg>
        <input v-model="busquedaImp" class="gema-input" type="text" placeholder="Nombre o cédula..." @input="buscarImpersonables" />
      </div>

      <div v-if="cargandoImp" class="gema-empty">Buscando...</div>

      <div v-else-if="!impersonables.length" class="gema-empty">
        <div class="gema-empty-title">Sin resultados</div>
        Solo aparecen colaboradores con perfil asignado en Gestión Estratégica.
      </div>

      <ul v-else class="gema-imp-lista">
        <li v-for="u in impersonables" :key="u.idusuario">
          <button class="gema-imp-item" type="button" @click="impersonar(u)">
            <span class="gema-imp-item-nombre">{{ u.nombres }} {{ u.apellidos }}</span>
            <span class="gema-imp-item-meta">
              {{ u.departamento || 'Sin unidad' }} &middot; {{ u.perfil_nombre }}
            </span>
          </button>
        </li>
      </ul>
    </gema-panel>
  </div>
</template>

<script>
import api from '@/services/gema/gemaApi'
import sesion from '@/services/gema/gemaSesion'
import GemaPanel from '@/views/gema/componentes/GemaPanel.vue'

export default {
  name: 'GemaLayout',

  components: { GemaPanel },

  data () {
    return {
      sesion,
      menuMinimo: localStorage.getItem('gema_menu_min') === '1',
      // Lo que no es parte del proceso se guarda plegado al final del menu.
      GRUPO_EXTRA: 'Más opciones',
      GRUPO_CONFIG: 'Configuración',
      // Nombres del menu con tilde (el back los manda sin ella).
      NOMBRES: {
        tablero_n3: 'Tablero de gerencia',
        actividades_validacion: 'Validar actividades',
        plan_seguimiento: 'Seguimiento del equipo',
        kpi_captura: 'Capturar indicadores',
        kpi_validacion: 'Validar indicadores',
        plan_produccion: 'Plan de producción',
        param_libros: 'Libros y unidades',
        param_procesos: 'Etapas del proceso',
        param_categorias: 'Categorías de trabajo',
        param_catalogos: 'Frecuencias y medidas',
        auditoria: 'Auditoría'
      },
      AYUDAS: {
        'gema-dashboard': 'Lo que tiene pendiente hoy y cómo va su área.',
        'gema-tablero-gerencia': 'Cómo van los indicadores de la empresa, agrupados por pilar.',
        'gema-plan-produccion': 'Arme el calendario de producción de los libros y asigne las etapas a su equipo.',
        'gema-plan-avance': 'Registre lo que hizo hoy y vea cuánto debía avanzar según el plan.',
        'gema-plan-seguimiento': 'Vea si el equipo va al día con las páginas que debía terminar.',
        'gema-mis-kpis': 'Una gráfica por indicador a su cargo: lo real frente a la meta.',
        'gema-kpis-captura': 'Escriba el resultado de cada indicador del periodo y envíelo a validar.',
        'gema-kpis-validacion': 'Revise los resultados que envió su equipo: apruébelos o devuélvalos con un comentario.',
        'gema-actividades': 'Registre lo que hizo hoy: qué actividad, cuánto produjo y cuántas horas.',
        'gema-actividades-validacion': 'Apruebe o devuelva las actividades que registró su equipo.',
        'gema-param-pilares': 'Los grandes ejes de la estrategia y sus objetivos.',
        'gema-param-metas': 'Las metas que miden cada pilar.',
        'gema-param-catalogos': 'Listas de apoyo de los indicadores: frecuencias, unidades de medida y operadores.',
        'gema-param-kpis': 'Los indicadores que se miden, con su meta, frecuencia y responsable.',
        'gema-param-categorias': 'Los tipos de actividad que su equipo puede registrar cada día.',
        'gema-param-libros': 'Los libros que se producen y sus unidades.',
        'gema-param-procesos': 'Las etapas que sigue cada libro hasta terminarse.',
        'gema-param-feriados': 'Los días en que no se trabaja: el plan los salta al calcular las fechas.',
        'gema-admin-perfiles': 'Qué puede ver y hacer cada tipo de usuario.',
        'gema-admin-usuarios': 'Quién tiene acceso al módulo y con qué perfil.',
        'gema-admin-auditoria': 'Historial de quién hizo qué y cuándo.'
      },
      gruposAbiertos: JSON.parse(localStorage.getItem('gema_grupos_abiertos') || '[]'),
      panelImp: false,
      busquedaImp: '',
      impersonables: [],
      cargandoImp: false,
      saliendo: false,
      temporizadorBusqueda: null
    }
  },

  computed: {
    /**
     * Menu simple: pocas entradas, agrupadas por lo que la persona HACE.
     *
     * Se arma desde `secciones` (los permisos del perfil; siempre llegan), asi que
     * cada rol ve solo lo suyo: el colaborador queda con Inicio y Mi dia; el jefe suma
     * lo de su equipo y sus indicadores; la configuracion va plegada al final.
     * El proceso guiado (flujo) solo decora: punto de pendiente y descripcion.
     * Ya no hay numeros de paso en el menu (siguen en el asistente del Inicio).
     */
    menu () {
      const porCodigo = {}
      sesion.state.secciones.forEach((s) => { porCodigo[s.codigo] = s })

      const pasos = sesion.pasos()
      const pasoDe = (codigo) => pasos.find((p) => p.seccion === codigo || (p.secciones || []).includes(codigo)) || null

      const crear = (codigo, extra = {}) => {
        const seccion = porCodigo[codigo]
        if (!seccion) return null

        const paso = pasoDe(codigo)

        return {
          ...seccion,
          nombre: this.NOMBRES[codigo] || seccion.nombre,
          estado: paso ? paso.estado : undefined,
          detalle: paso ? paso.detalle : undefined,
          descripcion: paso ? paso.descripcion : undefined,
          ...extra
        }
      }

      const esGerencia = !!(sesion.state.usuario && sesion.state.usuario.perfil && sesion.state.usuario.perfil.codigo === 'gerencia')
      const grupos = []
      const lleno = (nombre, items, plegable = false) => {
        const lista = items.filter(Boolean)
        if (lista.length) grupos.push({ nombre, plegable, items: lista })
      }

      // Inicio. Gerencia abre en el tablero; su resumen personal sigue a un clic.
      if (esGerencia && porCodigo.tablero_n3) {
        lleno('Inicio', [
          crear('tablero_n3', { nombre: 'Inicio' }),
          crear('dashboard', { nombre: 'Mi resumen' })
        ])
      } else {
        lleno('Inicio', [crear('dashboard')])
      }

      // Mi dia: produccion y otras actividades son una sola pantalla.
      let miDia = null
      if (porCodigo.actividades_registro || porCodigo.plan_avance) {
        const paso = pasoDe('actividades_registro') || pasoDe('plan_avance')
        miDia = crear(porCodigo.actividades_registro ? 'actividades_registro' : 'plan_avance', {
          codigo: 'mi_trabajo',
          nombre: porCodigo.actividades_registro ? 'Mi día' : 'Mi avance',
          ruta: porCodigo.plan_avance ? 'gema-plan-avance' : 'gema-actividades',
          estado: paso ? paso.estado : undefined,
          detalle: paso ? paso.detalle : undefined,
          descripcion: paso ? paso.descripcion : undefined
        })
      }
      lleno('Mi trabajo', [miDia])

      // Lo que no es de su unidad (el paso viene como "informativo") pasa a Configuracion.
      const aplica = (it) => it && it.estado !== 'informativo'
      const suyos = (codigos) => codigos.map((c) => crear(c)).filter(aplica)

      lleno('Mi equipo', suyos(['actividades_validacion', 'plan_seguimiento']))
      // Las graficas de mis KPIs viven en su propia pantalla (mismo permiso que el Inicio).
      const misKpis = porCodigo.dashboard
        ? crear('dashboard', {
          codigo: 'mis_kpis',
          nombre: 'Cómo van mis KPIs',
          ruta: 'gema-mis-kpis',
          icono: 'BarChart2Icon',
          estado: undefined,
          detalle: undefined,
          descripcion: undefined
        })
        : null

      lleno('Indicadores', [
        misKpis,
        ...suyos(['kpi_captura', 'kpi_validacion']),
        ...(esGerencia ? [] : [crear('tablero_n3')])
      ])

      const usados = {}
      grupos.forEach((g) => g.items.forEach((i) => { usados[i.codigo] = true }))
      if (miDia) { usados.actividades_registro = true; usados.plan_avance = true }

      const resto = (codigos) => codigos.map((c) => crear(c)).filter((it) => it && !usados[it.codigo])

      lleno(this.GRUPO_CONFIG, resto([
        'actividades_validacion', 'plan_seguimiento', 'kpi_captura', 'kpi_validacion',
        'plan_produccion', 'param_libros', 'param_procesos', 'param_feriados',
        'param_categorias', 'param_kpis', 'param_pilares', 'param_metas', 'param_catalogos'
      ]), true)
      lleno('Administración', resto(['admin_usuarios', 'admin_perfiles', 'auditoria']), true)

      // Cualquier seccion nueva del back que no este arriba no se pierde.
      grupos.forEach((g) => g.items.forEach((i) => { usados[i.codigo] = true }))
      const sueltas = sesion.state.secciones.filter((s) => !usados[s.codigo]).map((s) => crear(s.codigo))
      lleno(this.GRUPO_EXTRA, sueltas, true)

      return grupos
    },

    nombreUsuario () {
      return sesion.state.usuario ? sesion.state.usuario.nombre_completo : ''
    },

    iniciales () {
      const n = (this.nombreUsuario || '').trim().split(/\s+/).filter(Boolean)
      if (!n.length) return '·'

      return ((n[0][0] || '') + (n.length > 1 ? n[1][0] : '')).toUpperCase()
    },

    perfilYUnidad () {
      const u = sesion.state.usuario
      if (!u) return ''

      const partes = []
      if (u.perfil) partes.push(u.perfil.nombre)
      if (u.departamento) partes.push(u.departamento)

      return partes.join(' · ')
    },

    /** El paso del proceso (o seccion) que corresponde a la pantalla abierta. */
    itemActual () {
      for (const grupo of this.menu) {
        const item = grupo.items.find((i) => this.esItemActivo(i))
        if (item) return { item, grupo }
      }

      return null
    },

    faseActual () {
      const g = this.itemActual && this.itemActual.grupo

      return g && g.nombre !== 'Inicio' ? g.nombre : ''
    },

    // El titulo es el mismo nombre que se ve en el menu, para no perderse.
    tituloActual () {
      if (this.itemActual) return this.itemActual.item.nombre

      const seccion = sesion.state.secciones.find((s) => s.ruta === this.$route.name)

      return seccion ? seccion.nombre : (this.$route.meta && this.$route.meta.titulo) || 'Gestión Estratégica'
    },

    // Una frase que explica para que sirve la pantalla: la del paso si el proceso
    // la trae, si no una propia de esta lista.
    ayudaActual () {
      const paso = this.itemActual && this.itemActual.item.descripcion

      return paso || this.AYUDAS[this.$route.name] || ''
    }
  },

  created () {
    sesion.cargarFlujo()
  },

  watch: {
    // Al cambiar de pantalla se refresca el proceso: la accion que acaba de hacer
    // (validar, capturar, registrar) probablemente cambio el estado de algun paso.
    '$route.name' () {
      sesion.cargarFlujo(true)
    }
  },

  methods: {
    /**
     * "Mi avance" y "Mis actividades" son la misma pantalla (MiTrabajo) y el
     * proceso las junta en un solo paso: el item queda activo en cualquiera de las dos.
     */
    esItemActivo (item) {
      const aqui = this.$route.name
      if (item.ruta === aqui) return true

      // El alias solo vale si el menu NO trae un item propio para esta ruta
      // (si trae los dos por separado, cada uno se ilumina solo con la suya).
      const juntas = ['gema-plan-avance', 'gema-actividades']
      const hayExacto = this.menu.some((g) => g.items.some((i) => i.ruta === aqui))

      return !hayExacto && juntas.includes(aqui) && juntas.includes(item.ruta)
    },

    alternarMenu () {
      this.menuMinimo = !this.menuMinimo
      localStorage.setItem('gema_menu_min', this.menuMinimo ? '1' : '0')
    },

    grupoAbierto (nombre) {
      return this.gruposAbiertos.includes(nombre)
    },

    /** Un grupo plegado igual se abre si trae la pantalla en la que estoy. */
    grupoVisible (grupo) {
      if (!grupo.plegable || this.menuMinimo) return true
      if (this.grupoAbierto(grupo.nombre)) return true

      return grupo.items.some((i) => this.esItemActivo(i))
    },

    alternarGrupo (nombre) {
      const i = this.gruposAbiertos.indexOf(nombre)

      if (i === -1) {
        this.gruposAbiertos.push(nombre)
      } else {
        this.gruposAbiertos.splice(i, 1)
      }

      localStorage.setItem('gema_grupos_abiertos', JSON.stringify(this.gruposAbiertos))
    },

    tituloItem (item) {
      return item.nombre + (item.detalle ? ` — ${item.detalle}` : '')
    },

    async cerrarSesion () {
      try {
        await api.post('auth/logout')
      } catch (e) {
        // Da igual si el token ya no era valido: igual se limpia local.
      }

      sesion.limpiar()

      // Sin esta marca, el login volveria a entrar solo por SSO con la sesion de
      // la Plataforma (que sigue viva) y el cierre parecería no hacer nada.
      try {
        sessionStorage.setItem('gema_sin_sso', '1')
      } catch (e) {
        // Sin sessionStorage: se cae al comportamiento anterior.
      }

      this.$router.replace({ name: 'gema-login' }).catch(() => {})
    },

    // ---------------------------------------------------------------------
    // Suplantacion
    // ---------------------------------------------------------------------

    abrirImpersonar () {
      this.panelImp = true
      this.busquedaImp = ''
      this.buscarImpersonables()
    },

    buscarImpersonables () {
      clearTimeout(this.temporizadorBusqueda)

      this.temporizadorBusqueda = setTimeout(async () => {
        this.cargandoImp = true

        try {
          const r = await api.get('auth/impersonables', { q: this.busquedaImp })
          this.impersonables = r.data
        } catch (e) {
          this.$vs.notify({ title: 'Error', text: e.message, color: 'danger' })
        } finally {
          this.cargandoImp = false
        }
      }, 250)
    },

    async impersonar (usuario) {
      try {
        const r = await api.post('auth/impersonar', { idusuario: usuario.idusuario })
        sesion.aplicar(r.data)
        this.panelImp = false

        // La vista actual puede haber quedado sin permiso: se vuelve al inicio.
        this.$router.replace({ name: 'gema-dashboard' }).catch(() => {})
        this.$vs.notify({ title: 'Vista cambiada', text: r.message, color: 'primary' })
      } catch (e) {
        this.$vs.notify({ title: 'No se pudo cambiar', text: e.message, color: 'danger' })
      }
    },

    async salirImpersonacion () {
      this.saliendo = true

      try {
        const r = await api.post('auth/impersonar/salir')
        sesion.aplicar(r.data)
        this.$router.replace({ name: 'gema-dashboard' }).catch(() => {})
        this.$vs.notify({ title: 'De vuelta', text: r.message, color: 'primary' })
      } catch (e) {
        sesion.limpiar()
        this.$router.replace({ name: 'gema-login' }).catch(() => {})
      } finally {
        this.saliendo = false
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.gema-layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--gema-canvas);
}

// --- Aviso de suplantacion ------------------------------------------------
.gema-imp {
  display: flex;
  align-items: center;
  gap: var(--gema-u2);
  height: 30px;
  padding: 0 var(--gema-u3);
  font-size: var(--gema-fs-sm);
  color: var(--gema-ambar);
  background: var(--gema-ambar-soft);
  border-bottom: 1px solid var(--gema-border);
  flex: none;

  svg { width: 14px; height: 14px; flex: none; }
  strong { font-weight: 600; }
}

.gema-imp-btn {
  margin-left: auto;
  height: 22px;
  background: transparent;
  border-color: currentColor;
  color: inherit;
}

.gema-shell {
  flex: 1 1 auto;
  display: flex;
  min-height: 0;
}

// --- Menu lateral ----------------------------------------------------------
.gema-side {
  width: var(--gema-sidebar-w);
  flex: none;
  display: flex;
  flex-direction: column;
  background: var(--gema-surface);
  border-right: 1px solid var(--gema-border);
  transition: width 0.14s ease;
  // Fijo a la altura de la ventana: al hacer scroll en la pagina el menu se queda
  // a la vista (antes subia con el contenido y la barra quedaba en blanco).
  position: sticky;
  top: 0;
  align-self: flex-start;
  height: 100vh;

  &.is-min { width: var(--gema-sidebar-w-min); }
}

.gema-side-marca {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: var(--gema-header-h);
  padding: 0 var(--gema-u2) 0 var(--gema-u3);
  border-bottom: 1px solid var(--gema-border);
  flex: none;
  overflow: hidden;
}

.gema-side-marca { gap: var(--gema-u2); }

.gema-side-marca-logo {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  flex: none;
  font-size: var(--gema-fs-md);
  font-weight: 700;
  color: #fff;
  background: var(--gema-accent);
  border-radius: var(--gema-radius);
}

.gema-side-sigla {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-width: 0;
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;

  strong { font-size: var(--gema-fs); font-weight: 600; color: var(--gema-text); overflow: hidden; text-overflow: ellipsis; }
  small { font-size: var(--gema-fs-xs); color: var(--gema-text-3); }
}

.gema-side.is-min .gema-side-sigla { display: none; }
.gema-side.is-min .gema-side-marca { flex-direction: column; justify-content: center; gap: 2px; padding: 0; }
.gema-side.is-min .gema-side-marca-logo { width: 22px; height: 22px; font-size: var(--gema-fs-sm); }
.gema-side.is-min .gema-side-toggle { margin: 0 auto; height: 18px; }

.gema-side-nav {
  flex: 1 1 auto;
  overflow-y: auto;
  padding: var(--gema-u3) 0;
}

.gema-side-grupo { margin-bottom: var(--gema-u3); }

.gema-side-grupo-tit {
  display: block;
  padding: var(--gema-u) var(--gema-u4) var(--gema-u);
}

// Cabecera de un grupo plegable
.gema-side-grupo-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: var(--gema-u) var(--gema-u4) var(--gema-u);
  background: none;
  border: none;
  cursor: pointer;
  font-family: inherit;
  text-align: left;

  &:hover .gema-eyebrow { color: var(--gema-text-2); }
  &:focus-visible { outline: 2px solid var(--gema-accent); outline-offset: -2px; }
}

.gema-side-chevron {
  font-size: var(--gema-fs-md);
  line-height: 1;
  color: var(--gema-text-3);
}

// El numero de paso: el mismo que muestra el asistente del inicio
.gema-side-num {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  flex: none;
  font-size: 10px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--gema-text-2);
  background: var(--gema-surface-3);
  border-radius: 50%;

  &.es-listo { background: var(--gema-verde-soft); color: var(--gema-verde); }
  &.es-pendiente { background: var(--gema-ambar-soft); color: var(--gema-ambar); }
  &.es-bloqueado { background: var(--gema-rojo-soft); color: var(--gema-rojo); }
}

// Punto de aviso a la derecha: aqui hay algo que hacer
.gema-side-alerta {
  width: 6px;
  height: 6px;
  margin-left: auto;
  flex: none;
  border-radius: 50%;
  background: var(--gema-ambar);
}

.gema-side-item {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 36px;
  margin: 1px var(--gema-u2);
  padding: 6px var(--gema-u2);
  font-size: var(--gema-fs);
  line-height: 1.3;
  color: var(--gema-text-2);
  text-decoration: none;
  border-radius: var(--gema-radius);

  &:hover { background: var(--gema-surface-3); color: var(--gema-text); }

  // El activo se marca con fondo suave del acento, sin sombras ni degradados.
  &.router-link-exact-active {
    color: var(--gema-accent-text);
    background: var(--gema-accent-soft);
    font-weight: 600;
  }

  // Los iconos de feather-icon llegan a 24px; en un menu de 13px se ven enormes.
  // Van dentro de un componente hijo, por eso se llega con ::v-deep.
  ::v-deep .feather-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 18px;
    flex: none;
  }

  ::v-deep .gema-side-icono {
    width: 16px;
    height: 16px;
    stroke-width: 1.8;
  }
}

.gema-side.is-min .gema-side-item { justify-content: center; padding: 0; margin: 1px var(--gema-u2); }

.gema-side-texto { min-width: 0; overflow-wrap: anywhere; }

// --- Cabecera --------------------------------------------------------------
.gema-main {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.gema-top {
  display: flex;
  align-items: center;
  gap: var(--gema-u2);
  height: var(--gema-header-h);
  padding: 0 var(--gema-u6);
  background: var(--gema-surface);
  border-bottom: 1px solid var(--gema-border);
  flex: none;
}

.gema-top-migas {
  display: flex;
  align-items: center;
  gap: var(--gema-u2);
  font-size: var(--gema-fs-sm);
  color: var(--gema-text-3);
}

.gema-top-miga-sep { color: var(--gema-border-strong); }

.gema-pagina-cab { margin-bottom: var(--gema-u4); }

.gema-pagina-titulo {
  margin: 0;
  font-size: var(--gema-fs-xl);
  font-weight: 600;
  letter-spacing: -0.01em;
  line-height: 1.25;
}

.gema-pagina-ayuda {
  margin: 4px 0 0;
  font-size: var(--gema-fs);
  color: var(--gema-text-2);
  max-width: 72ch;
}

.gema-top-sep {
  width: 1px;
  height: 22px;
  background: var(--gema-border);
  margin: 0 var(--gema-u);
}

.gema-top-user { display: flex; align-items: center; gap: var(--gema-u2); }

.gema-top-avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  flex: none;
  font-size: var(--gema-fs-xs);
  font-weight: 600;
  color: var(--gema-accent-text);
  background: var(--gema-accent-soft);
  border-radius: 50%;
}

.gema-top-user-txt {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  line-height: 1.25;
}

.gema-top-user-nombre { font-size: var(--gema-fs-sm); font-weight: 600; }
.gema-top-user-rol { font-size: var(--gema-fs-xs); color: var(--gema-text-3); }

.gema-body {
  flex: 1 1 auto;
  overflow-y: auto;
  padding: var(--gema-u4) var(--gema-u6);
}

// --- Lista de suplantables --------------------------------------------------
.gema-imp-lista {
  list-style: none;
  margin: 0;
  padding: 0;
  border: 1px solid var(--gema-border);
  border-radius: var(--gema-radius);
  overflow: hidden;
}

.gema-imp-item {
  display: flex;
  flex-direction: column;
  gap: 1px;
  width: 100%;
  padding: 6px var(--gema-u3);
  text-align: left;
  background: var(--gema-surface);
  border: none;
  border-bottom: 1px solid var(--gema-border);
  cursor: pointer;
  font-family: inherit;

  &:hover { background: var(--gema-surface-3); }
}

.gema-imp-lista li:last-child .gema-imp-item { border-bottom: none; }

.gema-imp-item-nombre { font-size: var(--gema-fs); color: var(--gema-text); }
.gema-imp-item-meta { font-size: var(--gema-fs-xs); color: var(--gema-text-3); }

@media (max-width: 720px) {
  .gema-side { width: var(--gema-sidebar-w-min); }
  .gema-side-sigla, .gema-side-texto, .gema-side-grupo-tit, .gema-side-alerta { display: none; }
  // En 52px el logo y el boton de contraer no caben en fila (el boton quedaba
  // recortado) y contraer no hace nada aqui: se deja solo el logo.
  .gema-side-marca { justify-content: center; padding: 0; }
  .gema-side-toggle { display: none; }
  // El encabezado plegable queda solo con el + / − (el nombre no cabe en 52px).
  .gema-side-grupo-btn { justify-content: center; padding: var(--gema-u) 0; }
  .gema-side-grupo-btn .gema-eyebrow { display: none; }
  .gema-side-item { justify-content: center; padding: 0; }
  .gema-top-user-txt { display: none; }
  .gema-body { padding: var(--gema-u3); }
  .gema-top { padding: 0 var(--gema-u3); }
}
</style>
