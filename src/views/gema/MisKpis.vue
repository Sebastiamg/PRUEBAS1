<template>
  <div>
    <!-- Solo quien valida: decide que graficas de KPI ve el colaborador de la unidad -->
    <section v-if="config" class="gema-card gema-miskpis-config">
      <label class="gema-row gema-miskpis-config-fila">
        <input
          type="checkbox"
          :checked="config.colaborador_ve_todas_graficas"
          :disabled="guardandoConfig"
          @change="guardarConfig($event.target)"
        />
        <span>
          <strong>Mostrar todas las gráficas al colaborador</strong>
          <span class="gema-faint gema-miskpis-nota gema-miskpis-config-ayuda">
            {{ config.colaborador_ve_todas_graficas
              ? 'Cada colaborador de ' + (config.unidad || 'la unidad') + ' ve las gráficas de todos los KPI de la unidad.'
              : 'Apagado: cada colaborador de ' + (config.unidad || 'la unidad') + ' solo ve la gráfica de sus actividades.' }}
          </span>
        </span>
      </label>
    </section>

    <div v-if="cargando" class="gema-card">
      <div class="gema-empty">Cargando...</div>
    </div>

    <div v-else-if="!series.length && !equipo.length" class="gema-card">
      <div class="gema-empty">
        <div class="gema-empty-title">No tiene KPIs asignados</div>
        Aparecen aqui las graficas de sus actividades y de los KPIs de los que usted es responsable.
      </div>
    </div>

    <template v-else>
      <section v-if="series.length" class="gema-card">
        <div class="gema-card-head">
          <span class="gema-h2">Cómo van mis KPIs</span>
          <span class="gema-faint gema-miskpis-nota">Toque un KPI para verlo en grande</span>
        </div>
        <div class="gema-miskpis-cuerpo">
          <gema-kpi-cuadricula
            :series="series"
            :agrupar="false"
            :altura="150"
            clicable
            @seleccionar="seleccionar($event, 'mios')"
          />
        </div>
      </section>

      <!-- Solo quien valida: el valor de todo el equipo en los KPIs de captura individual -->
      <section v-if="equipo.length" class="gema-card">
        <div class="gema-card-head">
          <span class="gema-h2">Cómo va mi equipo</span>
          <span class="gema-faint gema-miskpis-nota">Suma de lo que registra cada colaborador</span>
        </div>
        <div class="gema-miskpis-cuerpo">
          <gema-kpi-cuadricula
            :series="equipo"
            :agrupar="false"
            :altura="150"
            clicable
            @seleccionar="seleccionar($event, 'equipo')"
          />
        </div>
      </section>
    </template>

    <!-- Vista grande de un KPI: dia, semana o mes -->
    <gema-panel
      :abierto="!!seleccionada"
      :titulo="seleccionada ? seleccionada.nombre : ''"
      :subtitulo="subtitulo"
      modo="modal"
      tamano="xl"
      @cerrar="seleccionada = null"
    >
      <gema-kpi-detalle v-if="seleccionada" :key="ambitoSel + seleccionada.kpi_id" :serie="seleccionada" :ambito="ambitoSel" />
    </gema-panel>
  </div>
</template>

<script>
import api from '@/services/gema/gemaApi'
import sesion from '@/services/gema/gemaSesion'
import GemaKpiCuadricula from './componentes/GemaKpiCuadricula.vue'
import GemaPanel from './componentes/GemaPanel.vue'
import GemaKpiDetalle from './componentes/GemaKpiDetalle.vue'

export default {
  name: 'GemaMisKpis',

  components: { GemaKpiCuadricula, GemaKpiDetalle, GemaPanel },

  computed: {
    subtitulo () {
      const s = this.seleccionada
      if (!s) return ''

      return [s.target_legible, s.frecuencia_nombre ? 'se mide ' + String(s.frecuencia_nombre).toLowerCase() : ''].filter(Boolean).join(' · ')
    }
  },

  data () {
    return { cargando: true, series: [], equipo: [], seleccionada: null, ambitoSel: 'mios', config: null, guardandoConfig: false }
  },

  created () {
    this.cargar()
  },

  methods: {
    /** Abre la vista grande; el detalle debe pedir la serie del mismo ambito (mios/equipo). */
    seleccionar (serie, ambito) {
      this.ambitoSel = ambito
      this.seleccionada = serie
    },

    /** Config de graficas para el colaborador (solo la ve quien valida; al resto el back responde 403). */
    async cargarConfig () {
      this.config = null

      if (!(sesion.puede('kpi_validacion') || sesion.esRoot)) return

      try {
        const r = await api.get('dashboard/config-graficas')
        this.config = r.data
      } catch (e) {
        this.config = null
      }
    },

    async guardarConfig (casilla) {
      this.guardandoConfig = true

      try {
        const r = await api.put('dashboard/config-graficas', {
          tdp_id: this.config.tdp_id,
          colaborador_ve_todas_graficas: casilla.checked
        })
        this.config = r.data
      } catch (e) {
        this.$vs.notify({ title: 'Error', text: e.message, color: 'danger' })
        // Vue no repinta si el dato no cambio: se devuelve la casilla a lo guardado a mano.
        casilla.checked = this.config.colaborador_ve_todas_graficas
      } finally {
        this.guardandoConfig = false
      }
    },

    /** Series de los KPI a mi cargo. Si falla, se muestra el estado vacio. */
    async cargar () {
      this.cargando = true
      this.cargarConfig()

      try {
        const r = await api.get('dashboard/series-kpi', { ambito: 'mios' })
        this.series = r.data.series || []
      } catch (e) {
        this.series = []
      }

      // El equipo solo lo pide quien valida (el back responde 403 al resto).
      this.equipo = []

      if (sesion.puede('kpi_validacion') || sesion.esRoot) {
        try {
          const r = await api.get('dashboard/series-kpi', { ambito: 'equipo' })
          this.equipo = r.data.series || []
        } catch (e) {
          this.equipo = []
        }
      }

      this.cargando = false
    }
  }
}
</script>

<style lang="scss" scoped>
.gema-miskpis-nota { font-size: var(--gema-fs-xs); }
.gema-miskpis-cuerpo { padding: var(--gema-u3); }
.gema-miskpis-config { padding: var(--gema-u3); margin-bottom: var(--gema-u3); }
.gema-miskpis-config-fila { align-items: flex-start; cursor: pointer; }
.gema-miskpis-config-fila input { margin-top: 3px; }
.gema-miskpis-config-ayuda { display: block; margin-top: 2px; }
</style>
