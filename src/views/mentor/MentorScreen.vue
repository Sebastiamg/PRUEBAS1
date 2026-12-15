<template>
  <div class="mnt-root">
    <aside class="mnt-lado">
      <img class="mnt-logo" :src="logo" alt="Prolipa">
      <p class="mnt-lado-sub">Mentoría educativa</p>
      <nav>
        <button v-for="p in paginas" :key="p" :class="{ activo: p === pagina }" @click="ir(p)">{{ p }}</button>
      </nav>
      <div class="mnt-usuario">
        <span>{{ sesion.usuario ? sesion.usuario.nombre : '' }}</span>
        <button class="mnt-salir" @click="salir">Cerrar sesión</button>
      </div>
    </aside>

    <main class="mnt-main">
      <header class="mnt-cab">
        <small>Departamento de Mentoría</small>
        <h1>{{ pagina }}</h1>
      </header>

      <p v-if="error" class="mnt-aviso mnt-rojo">
        {{ error }} <button class="mnt-btn secundario" @click="cargar">Reintentar</button>
      </p>
      <p v-else-if="cargando && !listo" class="mnt-vacio">Cargando...</p>

      <component
        :is="componente"
        v-if="listo"
        :datos="datos"
        :acta-id="actaId"
        :usuario="sesion.usuario"
        @recargar="cargar"
        @acta="verActa"
      />
    </main>
  </div>
</template>

<script>
import imgAsset1 from '@/assets/images/capacitaciones/logo prolipa B.png'
import api, { sesion, cerrarSesion } from '@/services/mentor/mentorApi'
import MentorDashboard from './components/MentorDashboard.vue'
import MentorInstituciones from './components/MentorInstituciones.vue'
import MentorVisitas from './components/MentorVisitas.vue'
import MentorAcuerdos from './components/MentorAcuerdos.vue'
import MentorCalendario from './components/MentorCalendario.vue'
import MentorActa from './components/MentorActa.vue'
import MentorInforme from './components/MentorInforme.vue'

const MAPA = {
  'Dashboard': 'MentorDashboard',
  'Instituciones': 'MentorInstituciones',
  'Visitas': 'MentorVisitas',
  'Acuerdos': 'MentorAcuerdos',
  'Calendario': 'MentorCalendario',
  'Acta de visita': 'MentorActa',
  'Informe institucional': 'MentorInforme'
}

export default {
  name: 'MentorScreen',

  components: { MentorDashboard, MentorInstituciones, MentorVisitas, MentorAcuerdos, MentorCalendario, MentorActa, MentorInforme },

  data () {
    return {
      sesion,
      logo: imgAsset1,
      pagina: 'Dashboard',
      paginas: Object.keys(MAPA),
      actaId: null,
      datos: { expedientes: [], visitas: [], acuerdos: [], feriados: [], periodos: [] },
      cargando: false,
      listo: false,
      error: null
    }
  },

  computed: {
    componente () { return MAPA[this.pagina] }
  },

  async created () {
    if (!sesion.token) return this.$router.replace({ name: 'mentor-login' }).catch(() => {})
    // Al recargar la página queda el token pero no el usuario.
    if (!sesion.usuario) {
      try {
        sesion.usuario = (await api.get('auth/me')).usuario
      } catch (e) {
        return this.$router.replace({ name: 'mentor-login' }).catch(() => {})
      }
    }
    this.cargar()
  },

  methods: {
    ir (p) { this.pagina = p },

    verActa (id) {
      this.actaId = id
      this.pagina = 'Acta de visita'
    },

    async cargar () {
      this.cargando = true
      this.error = null
      try {
        const r = await api.get('datos')
        this.datos = {
          expedientes: r.expedientes,
          visitas: r.visitas,
          acuerdos: r.acuerdos,
          feriados: r.feriados,
          periodos: r.periodos
        }
        this.listo = true
      } catch (e) {
        if (!sesion.token) return this.$router.replace({ name: 'mentor-login' }).catch(() => {})
        this.error = e.message
      } finally {
        this.cargando = false
      }
    },

    salir () {
      cerrarSesion()
      this.$router.replace({ name: 'mentor-login' }).catch(() => {})
    }
  }
}
</script>

<style>
/*
  Mentoría: prefijo mnt-. Paleta Prolipa: azul #046AE7 (primario de la plataforma),
  marino #0B2A5B (del logo), grises neutros. Los controles se estilan por clase
  (.mnt-campo > input, .mnt-ctl) para no afectar al buscador de vue-select.
*/
.mnt-root, .mnt-drawer {
  --az: #046AE7; --az-osc: #0356bd; --az-suave: #e8f0fd; --marino: #0b2a5b;
  --txt: #1e293b; --txt2: #64748b; --linea: #e2e8f0; --fondo: #f1f5f9;
  font-family: 'Montserrat', system-ui, -apple-system, 'Segoe UI', sans-serif;
  font-size: 14px; color: var(--txt);
}
.mnt-root { background: var(--fondo); min-height: 100vh; }
.mnt-root *, .mnt-drawer * { box-sizing: border-box; }
.mnt-root h1, .mnt-root h2, .mnt-root h3, .mnt-drawer h2, .mnt-drawer h3 { font-family: inherit; font-weight: 700; color: var(--txt); margin: 0; letter-spacing: 0; }
.mnt-root small, .mnt-muted { color: var(--txt2); }

/* Menú lateral */
.mnt-lado { position: fixed; width: 240px; inset: 0 auto 0 0; background: var(--marino); color: #fff; padding: 24px 16px; overflow-y: auto; display: flex; flex-direction: column; }
.mnt-logo { width: 150px; max-width: 100%; }
.mnt-lado-sub { color: #9db8e6; font-size: 12px; margin: 4px 0 24px; }
.mnt-lado nav button { display: block; width: 100%; text-align: left; background: transparent; color: #d6e3fb; margin: 3px 0; border: 0; padding: 10px 14px; border-radius: 8px; cursor: pointer; font: inherit; font-weight: 600; }
.mnt-lado nav button:hover { background: rgba(255, 255, 255, .08); color: #fff; }
.mnt-lado nav button.activo { background: var(--az); color: #fff; }
.mnt-usuario { margin-top: auto; padding-top: 24px; font-size: 12px; color: #9db8e6; }
.mnt-salir { display: block; margin-top: 8px; background: transparent; border: 1px solid #3d5c92; color: #d6e3fb; padding: 7px 12px; border-radius: 8px; cursor: pointer; font: inherit; }
.mnt-salir:hover { background: rgba(255, 255, 255, .08); }

/* Contenido */
.mnt-main { margin-left: 240px; padding: 28px 32px; max-width: 1500px; }
.mnt-cab { margin-bottom: 18px; }
.mnt-cab h1 { font-size: 26px; }
.mnt-barra-sup { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 14px; }
.mnt-barra-sup .mnt-buscar { flex: 1; min-width: 200px; max-width: 380px; }
.mnt-barra-sup .mnt-espacio { flex: 1; }

.mnt-panel { background: #fff; border: 1px solid var(--linea); border-radius: 12px; padding: 20px; margin: 16px 0; }
.mnt-panel > h2 { font-size: 17px; margin-bottom: 12px; }
.mnt-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; }
.mnt-kpi { background: #fff; border: 1px solid var(--linea); border-radius: 12px; padding: 16px 18px; border-top: 3px solid var(--az); }
.mnt-kpi strong { display: block; font-size: 26px; margin: 6px 0 2px; color: var(--marino); }
.mnt-kpi.destacado { background: var(--az); border-color: var(--az); }
.mnt-kpi.destacado small, .mnt-kpi.destacado strong { color: #fff; }

/* Formularios: todos los controles miden igual */
.mnt-formgrid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px; }
.mnt-formgrid.dos { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.mnt-ancho { grid-column: 1 / -1; }
.mnt-campo { display: flex; flex-direction: column; gap: 6px; font-size: 12px; font-weight: 600; color: var(--txt2); }
.mnt-campo > input, .mnt-campo > select, .mnt-ctl {
  font: inherit; font-size: 14px; font-weight: 500; color: var(--txt); height: 40px; width: 100%;
  border: 1px solid #cbd5e1; padding: 0 12px; border-radius: 8px; background: #fff;
}
.mnt-campo > textarea, textarea.mnt-ctl { font: inherit; font-size: 14px; font-weight: 500; color: var(--txt); width: 100%; min-height: 80px; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 8px; background: #fff; resize: vertical; }
.mnt-campo > input:focus, .mnt-campo > select:focus, .mnt-campo > textarea:focus, .mnt-ctl:focus { outline: 0; border-color: var(--az); box-shadow: 0 0 0 3px var(--az-suave); }
.mnt-seccion { grid-column: 1 / -1; font-size: 12px; font-weight: 700; color: var(--az); text-transform: uppercase; letter-spacing: .04em; border-bottom: 1px solid var(--linea); padding-bottom: 6px; margin-top: 6px; }
.mnt-drawer .v-select .vs__dropdown-toggle, .mnt-root .v-select .vs__dropdown-toggle { height: 40px; border: 1px solid #cbd5e1; border-radius: 8px; background: #fff; padding: 0 4px; }
.mnt-drawer .v-select .vs__search, .mnt-root .v-select .vs__search { border: 0; height: auto; padding: 0 6px; box-shadow: none; background: transparent; margin: 0; }
.mnt-drawer .v-select .vs__selected, .mnt-root .v-select .vs__selected { margin: 0 6px; }

/* Botones */
.mnt-btn { background: var(--az); color: #fff; border: 0; height: 40px; padding: 0 16px; border-radius: 8px; cursor: pointer; font: inherit; font-weight: 600; white-space: nowrap; }
.mnt-btn:hover:not(:disabled) { background: var(--az-osc); }
.mnt-btn.secundario { background: var(--az-suave); color: var(--marino); }
.mnt-btn.secundario:hover:not(:disabled) { background: #d4e4fc; }
.mnt-btn.mini { height: 32px; padding: 0 12px; font-size: 13px; }
.mnt-btn:disabled { opacity: .55; cursor: default; }
.mnt-acciones { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }

/* Tablas */
.mnt-tabla { overflow: auto; }
.mnt-tabla table { border-collapse: collapse; width: 100%; font-size: 13px; }
.mnt-tabla th { text-align: left; background: #f8fafc; color: var(--txt2); font-weight: 700; font-size: 12px; text-transform: uppercase; letter-spacing: .03em; }
.mnt-tabla td, .mnt-tabla th { padding: 12px; border-bottom: 1px solid var(--linea); vertical-align: top; white-space: pre-wrap; overflow-wrap: anywhere; }
.mnt-tabla tbody tr.clic { cursor: pointer; }
.mnt-tabla tbody tr.clic:hover { background: #f8fafc; }
.mnt-pill { display: inline-block; padding: 3px 10px; border-radius: 10px; background: #e2e8f0; font-size: 12px; font-weight: 600; }
.mnt-pill.is-red, .mnt-rojo { background: #fde8e8; color: #b42318; }
.mnt-pill.is-green { background: #dcf5e7; color: #17653f; }
.mnt-pill.is-amber { background: #fff1d6; color: #8a5a0b; }
.mnt-pill.is-blue { background: var(--az-suave); color: var(--az-osc); }
.mnt-aviso { background: var(--az-suave); padding: 12px 14px; border-left: 4px solid var(--az); border-radius: 6px; margin: 14px 0; }
.mnt-aviso.mnt-rojo { border-left-color: #b42318; }
.mnt-vacio { padding: 28px 20px; color: var(--txt2); text-align: center; }
.mnt-barra { height: 8px; background: #e2e8f0; border-radius: 6px; overflow: hidden; margin-bottom: 4px; }
.mnt-barra span { display: block; background: var(--az); height: 100%; }

/* Dashboard */
.mnt-hero { background: var(--marino); color: #fff; border-radius: 12px; padding: 20px 22px; margin: 0 0 14px; }
.mnt-hero small { color: #9db8e6; }
.mnt-hero h2 { font-size: 22px; margin: 6px 0 4px; color: #fff; }
.mnt-hero p { margin: 0; color: #d6e3fb; }
.mnt-charts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin-top: 14px; }
.mnt-charts .mnt-panel { margin: 0; }
.mnt-fila { margin: 14px 0; }
.mnt-fila-et { display: flex; justify-content: space-between; gap: 10px; margin-bottom: 5px; font-size: 13px; }
.mnt-pista { background: #e2e8f0; height: 12px; border-radius: 6px; overflow: hidden; }
.mnt-pista div { height: 100%; border-radius: 6px; }
.mnt-dona-wrap { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 18px; }
.mnt-dona { position: relative; width: 150px; height: 150px; }
.mnt-dona svg { width: 100%; height: 100%; transform: rotate(-90deg); }
.mnt-dona > div { position: absolute; inset: 0; display: grid; align-content: center; text-align: center; }
.mnt-dona strong { font-size: 26px; color: var(--marino); }
.mnt-leyenda { flex: 1; min-width: 130px; }
.mnt-leyenda div { display: flex; align-items: center; gap: 8px; margin: 8px 0; font-size: 13px; }
.mnt-leyenda i { width: 10px; height: 10px; border-radius: 3px; display: inline-block; }
.mnt-leyenda b { margin-left: auto; }

/* Calendario */
.mnt-cal { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 5px; }
.mnt-dia { min-height: 105px; border: 1px solid var(--linea); border-radius: 8px; padding: 6px; overflow-wrap: anywhere; background: #fff; }
.mnt-dia.finde { background: #f8fafc; }
.mnt-evento { font-size: 11px; background: var(--az-suave); border-left: 3px solid var(--az); padding: 4px; margin-top: 4px; border-radius: 3px; }
.mnt-evento.vence { background: #fff1d6; border-color: #d48a1a; }

/* Acta / informe */
.mnt-papel { max-width: 1000px; margin: 14px auto; background: #fff; padding: 32px; border: 1px solid var(--linea); border-radius: 12px; }
.mnt-papel h2 { border-bottom: 2px solid var(--az); padding-bottom: 10px; margin-bottom: 12px; }
.mnt-papel h3 { margin: 18px 0 6px; }
.mnt-firmas { display: flex; gap: 50px; margin-top: 70px; }
.mnt-firmas div { flex: 1; border-top: 1px solid; padding-top: 8px; text-align: center; }

/* Panel lateral de formularios */
.mnt-fondo { position: fixed; inset: 0; background: rgba(15, 23, 42, .45); z-index: 100000; }
.mnt-drawer { position: fixed; top: 0; right: 0; bottom: 0; width: min(620px, 100%); background: #fff; z-index: 100001; display: flex; flex-direction: column; box-shadow: -8px 0 30px rgba(15, 23, 42, .18); }
.mnt-drawer-cab { display: flex; align-items: center; justify-content: space-between; padding: 18px 22px; border-bottom: 1px solid var(--linea); }
.mnt-drawer-cab h2 { font-size: 18px; }
.mnt-drawer-x { background: transparent; border: 0; font-size: 26px; line-height: 1; cursor: pointer; color: var(--txt2); }
.mnt-drawer-cuerpo { flex: 1; overflow-y: auto; padding: 20px 22px; }
.mnt-drawer-pie { display: flex; gap: 8px; justify-content: flex-end; padding: 14px 22px; border-top: 1px solid var(--linea); background: #fff; }

@media (max-width: 850px) {
  .mnt-charts { grid-template-columns: 1fr; }
}
@media (max-width: 800px) {
  .mnt-lado { position: static; width: auto; padding: 14px; }
  .mnt-lado nav { display: flex; overflow: auto; }
  .mnt-lado nav button { white-space: nowrap; }
  .mnt-usuario { display: none; }
  .mnt-main { margin: 0; padding: 16px; }
  .mnt-dia { min-height: 70px; font-size: 12px; }
  .mnt-formgrid.dos { grid-template-columns: 1fr; }
}
@media print {
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .mnt-lado, .mnt-cab, .mnt-noprint, .mnt-acciones, .mnt-btn, .mnt-barra-sup { display: none !important; }
  .mnt-main { margin: 0; padding: 0; max-width: none; }
  .mnt-root { background: #fff; }
  .mnt-panel, .mnt-papel { border: 0; margin: 0; padding: 8px; max-width: none; }
  .mnt-tabla table { font-size: 10pt; }
  .mnt-tabla tr, .mnt-kpi, .mnt-charts .mnt-panel { break-inside: avoid; }
  @page { size: A4; margin: 15mm; }
}
</style>
