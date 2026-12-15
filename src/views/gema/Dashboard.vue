<template>
  <div>
    <!-- El asistente: que le toca hacer ahora y en que orden -->
    <gema-flujo
      :fases="sesion.state.flujo.fases"
      :siguiente="sesion.state.flujo.siguiente"
      :resumen="sesion.state.flujo.resumen"
      :cargando="sesion.state.flujoCargando"
    />

    <!-- Tiles de resumen -->
    <div class="gema-tiles gema-dash-tiles">
      <div
        v-for="tile in datos.tiles"
        :key="tile.clave"
        class="gema-tile"
        :class="{ 'is-alerta': tile.alerta }"
      >
        <div class="gema-tile-label">{{ tile.etiqueta }}</div>
        <div class="gema-tile-value">
          {{ tile.valor === null || tile.valor === undefined ? '—' : tile.valor }}<template v-if="tile.valor !== null && tile.sufijo">{{ tile.sufijo }}</template>
        </div>
        <div v-if="tile.nota" class="gema-tile-note">{{ tile.nota }}</div>
      </div>
    </div>

    <div class="gema-dash" :class="{ 'sin-kpis': !cargando && !datos.mis_kpis.length }">
      <!-- ================== MIS KPIs ================== -->
      <section class="gema-card gema-dash-kpis">
        <div class="gema-card-head">
          <span class="gema-h2">Mis KPIs del periodo</span>
          <!-- Sin KPIs no se ofrece el boton: llevaba a una pantalla vacia. -->
          <router-link
            v-if="sesion.puede('kpi_captura') && datos.mis_kpis.length"
            :to="{ name: 'gema-kpis-captura' }"
            class="gema-btn is-sm"
          >
            Capturar valores
          </router-link>
        </div>

        <div v-if="cargando" class="gema-empty">Cargando...</div>

        <div v-else-if="!datos.mis_kpis.length" class="gema-empty">
          <div class="gema-empty-title">No tiene KPIs asignados</div>
          Aparecen aqui los KPIs de los que usted es responsable o los de su unidad.
        </div>

        <div v-else class="gema-table-scroll gema-dash-kpis-scroll">
          <table class="gema-table">
            <thead>
              <tr>
                <th style="min-width: 170px">KPI</th>
                <th style="width: 54px">Unidad</th>
                <th style="width: 88px">Periodo</th>
                <th class="is-num" style="width: 110px">Indicador</th>
                <th style="width: 150px">Target</th>
                <th style="width: 108px">Estado</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="k in datos.mis_kpis" :key="k.kpi_id">
                <td>
                  <span class="gema-dash-nombre">{{ k.nombre }}</span>
                  <span v-if="k.pilar" class="gema-chip gema-dash-pilar">{{ k.pilar }}</span>
                </td>
                <td class="gema-faint">{{ k.unidad }}</td>
                <td class="gema-faint gema-num">{{ k.periodo ? k.periodo.etiqueta : '—' }}</td>
                <td class="is-num">
                  <gema-indicador
                    :valor="k.valor ? k.valor.valor_indicador : null"
                    :unidad="k.unidad_medida"
                    :semaforo="k.semaforo"
                  />
                </td>
                <td class="gema-faint gema-dash-target">{{ k.target_legible }}</td>
                <td>
                  <span class="gema-chip" :class="claseEstado(k.estado_captura)">
                    {{ etiquetaEstado(k.estado_captura) }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- ================== COLUMNA DERECHA ================== -->
      <div class="gema-dash-lado">
        <!-- Actividades de hoy -->
        <section class="gema-card">
          <div class="gema-card-head">
            <span class="gema-h2">Mis actividades de hoy</span>
            <router-link
              v-if="sesion.puede('actividades_registro')"
              :to="{ name: 'gema-actividades' }"
              class="gema-btn is-sm"
            >
              Registrar
            </router-link>
          </div>

          <div v-if="!datos.actividades_hoy.length" class="gema-empty gema-dash-empty-sm">
            <div class="gema-empty-title">Nada registrado hoy</div>
            <span v-if="datos.actividades_semana">{{ datos.actividades_semana }} esta semana</span>
          </div>

          <ul v-else class="gema-dash-act">
            <li v-for="a in datos.actividades_hoy" :key="a.actividad_id">
              <span class="gema-dot" :class="claseDotActividad(a.estado)"></span>
              <span class="gema-dash-act-tit">{{ a.titulo }}</span>
              <span class="gema-dash-act-meta">
                <template v-if="a.horas">{{ a.horas }} h</template>
                <template v-if="a.categoria"> · {{ a.categoria.nombre }}</template>
              </span>
            </li>
          </ul>

          <div v-if="datos.actividades_hoy.length" class="gema-table-foot">
            <span>{{ horasHoy }} h registradas hoy</span>
            <span>{{ datos.actividades_semana }} actividades esta semana</span>
          </div>
        </section>

        <!-- Resumen por pilar (solo para quien ve el tablero) -->
        <section v-if="datos.resumen_pilares" class="gema-card">
          <div class="gema-card-head">
            <span class="gema-h2">KPIs N3 por pilar</span>
            <router-link :to="{ name: 'gema-tablero-gerencia' }" class="gema-btn is-sm">Ver tablero</router-link>
          </div>

          <ul class="gema-dash-pilares">
            <li v-for="p in datos.resumen_pilares" :key="p.pilar_id">
              <div class="gema-dash-pilar-fila">
                <span class="gema-dash-pilar-nom">{{ p.nombre }}</span>
                <span class="gema-num gema-dash-pilar-val">
                  {{ p.resumen.cumplimiento === null ? 'sin datos' : p.resumen.cumplimiento + '%' }}
                </span>
              </div>
              <div class="gema-bar">
                <span
                  :class="claseBarra(p.resumen.cumplimiento)"
                  :style="{ width: (p.resumen.cumplimiento || 0) + '%' }"
                ></span>
              </div>
              <div class="gema-dash-pilar-detalle">
                <span><span class="gema-dot is-verde"></span> {{ p.resumen.verde }}</span>
                <span><span class="gema-dot is-ambar"></span> {{ p.resumen.ambar }}</span>
                <span><span class="gema-dot is-rojo"></span> {{ p.resumen.rojo }}</span>
                <span><span class="gema-dot is-gris"></span> {{ p.resumen.gris }}</span>
              </div>
            </li>
          </ul>
        </section>
      </div>
    </div>
  </div>
</template>

<script>
import api from '@/services/gema/gemaApi'
import sesion from '@/services/gema/gemaSesion'
import GemaIndicador from './componentes/GemaIndicador.vue'
import GemaFlujo from './componentes/GemaFlujo.vue'

const ESTADOS = {
  sin_capturar: { texto: 'Sin capturar', clase: 'is-gris' },
  automatico: { texto: 'Automático', clase: 'is-gris' },
  borrador: { texto: 'Borrador', clase: '' },
  enviado: { texto: 'En validacion', clase: 'is-accent' },
  validado: { texto: 'Validado', clase: 'is-verde' },
  rechazado: { texto: 'Devuelto', clase: 'is-rojo' }
}

export default {
  name: 'GemaDashboard',

  components: { GemaIndicador, GemaFlujo },

  data () {
    return {
      sesion,
      cargando: true,
      datos: {
        tiles: [],
        mis_kpis: [],
        actividades_hoy: [],
        actividades_semana: 0,
        resumen_pilares: null
      }
    }
  },

  computed: {
    horasHoy () {
      return this.datos.actividades_hoy
        .reduce((total, a) => total + (Number(a.horas) || 0), 0)
        .toLocaleString('es-EC', { maximumFractionDigits: 2 })
    }
  },

  created () {
    // Gerencia abre en el tablero, una sola vez por sesion: asi "Mi resumen" (este
    // inicio) sigue alcanzable desde el menu sin rebotar al tablero.
    const u = sesion.state.usuario
    const esGerencia = !!(u && u.perfil && u.perfil.codigo === 'gerencia')

    if (esGerencia && sesion.puede('tablero_n3')) {
      let visto = false
      try { visto = sessionStorage.getItem('gema_inicio_gerencia') === '1' } catch (e) { visto = true }

      if (!visto) {
        try { sessionStorage.setItem('gema_inicio_gerencia', '1') } catch (e) { /* sin sessionStorage: no se redirige */ }
        this.$router.replace({ name: 'gema-tablero-gerencia' }).catch(() => {})
        return
      }
    }

    this.cargar()
    // El proceso ya lo trae el layout; aqui solo se asegura de tenerlo.
    sesion.cargarFlujo()
  },

  methods: {
    async cargar () {
      this.cargando = true

      try {
        const r = await api.get('dashboard')
        this.datos = r.data
      } catch (e) {
        this.$vs.notify({ title: 'Error', text: e.message, color: 'danger' })
      } finally {
        this.cargando = false
      }
    },

    etiquetaEstado (estado) {
      return (ESTADOS[estado] || {}).texto || estado
    },

    claseEstado (estado) {
      return (ESTADOS[estado] || {}).clase || ''
    },

    claseDotActividad (estado) {
      if (estado === 'validada') return 'is-verde'
      if (estado === 'rechazada') return 'is-rojo'

      return 'is-gris'
    },

    claseBarra (cumplimiento) {
      if (cumplimiento === null) return 'is-gris'
      if (cumplimiento >= 90) return 'is-verde'
      if (cumplimiento >= 60) return 'is-ambar'

      return 'is-rojo'
    }
  }
}
</script>

<style lang="scss" scoped>
// Ritmo vertical unico: todo se separa con --gema-u3 (16px), dentro y entre bloques.
.gema-root .gema-dash-tiles {
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--gema-u3);
}

.gema-dash {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  gap: var(--gema-u3);
  align-items: start;
  margin-bottom: var(--gema-u3);

  // Sin KPIs la tarjeta principal sobra: actividades y pilares se reparten el ancho.
  &.sin-kpis {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    .gema-dash-kpis { grid-column: 1 / -1; order: 3; }
  }
}

.gema-dash-lado { display: flex; flex-direction: column; gap: var(--gema-u3); min-width: 0; }

// La tarjeta tiene alto fijo (unos 5 KPIs): el resto se ve haciendo scroll, con el encabezado fijo.
.gema-dash-kpis-scroll { max-height: 340px; overflow-y: auto; }

.gema-dash-kpis .gema-empty { padding: var(--gema-u6) var(--gema-u3); }

.gema-dash-nombre { display: block; margin: var(--gema-u) 0; line-height: 1.35; }
.gema-dash-pilar { font-weight: 500; margin-bottom: var(--gema-u); }
.gema-dash-target { font-size: var(--gema-fs-sm); }
.gema-dash-empty-sm { padding: var(--gema-u4) var(--gema-u3); }

// --- Actividades de hoy ---------------------------------------------------
.gema-dash-act {
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    display: flex;
    align-items: baseline;
    gap: var(--gema-u2);
    padding: var(--gema-u2) var(--gema-u3);
    border-bottom: 1px solid var(--gema-border);
    font-size: var(--gema-fs);

    &:last-child { border-bottom: none; }
  }
}

.gema-dash-act-tit {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.gema-dash-act-meta {
  flex: none;
  font-size: var(--gema-fs-xs);
  color: var(--gema-text-3);
}

// --- Resumen por pilar ----------------------------------------------------
.gema-dash-pilares {
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    padding: var(--gema-u2) var(--gema-u3);
    border-bottom: 1px solid var(--gema-border);

    &:last-child { border-bottom: none; }
  }
}

.gema-dash-pilar-fila {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 5px;
}

.gema-dash-pilar-nom { font-size: var(--gema-fs-sm); font-weight: 600; }
.gema-dash-pilar-val { font-size: var(--gema-fs-sm); color: var(--gema-text-2); }

.gema-dash-pilar-detalle {
  display: flex;
  gap: var(--gema-u3);
  margin-top: 5px;
  font-size: var(--gema-fs-xs);
  color: var(--gema-text-3);

  span { display: inline-flex; align-items: center; gap: 4px; }
}

@media (max-width: 1080px) {
  .gema-dash,
  .gema-dash.sin-kpis { grid-template-columns: minmax(0, 1fr); }
  .gema-root .gema-dash-tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 480px) {
  .gema-root .gema-dash-tiles { grid-template-columns: minmax(0, 1fr); }
}
</style>
