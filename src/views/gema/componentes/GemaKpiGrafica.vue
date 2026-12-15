<template>
  <div class="gema-kg">
    <div v-if="cargando" class="gema-faint gema-kg-estado">Cargando gráfica...</div>

    <gema-kpi-cuadricula
      v-else-if="serie"
      :series="[serie]"
      :agrupar="false"
      :altura="altura"
    />

    <div v-else class="gema-faint gema-kg-estado">Este indicador todavía no tiene historial para graficar.</div>
  </div>
</template>

<script>
/**
 * La gráfica de UN KPI (barras = real, línea = meta) para mostrarla dentro de un
 * panel. Usa la misma cuadrícula del tablero, con una sola tarjeta.
 */
import { serieDeKpi } from '@/services/gema/seriesKpi'
import GemaKpiCuadricula from './GemaKpiCuadricula.vue'

export default {
  name: 'GemaKpiGrafica',

  components: { GemaKpiCuadricula },

  props: {
    kpiId: { type: [Number, String], default: null },
    altura: { type: Number, default: 170 }
  },

  data () {
    return { serie: null, cargando: false }
  },

  watch: {
    kpiId: { immediate: true, handler: 'cargar' }
  },

  methods: {
    async cargar () {
      this.serie = null
      if (!this.kpiId) return

      const id = this.kpiId
      this.cargando = true

      try {
        const serie = await serieDeKpi(id)
        // Si mientras tanto se abrio otro KPI, esta respuesta ya no sirve.
        if (id === this.kpiId) this.serie = serie
      } finally {
        if (id === this.kpiId) this.cargando = false
      }
    }
  }
}
</script>

<style lang="scss" scoped>
// El cuerpo del panel es una columna flex: sin esto la grafica se aplasta y los
// ejes se salen de su tarjeta.
.gema-kg { flex: none; }

// Una sola tarjeta: ocupa todo el ancho en vez de una rejilla de 300px.
.gema-kg ::v-deep .gema-kc-rejilla { grid-template-columns: minmax(0, 1fr); }

.gema-kg-estado {
  padding: var(--gema-u3);
  font-size: var(--gema-fs-sm);
  text-align: center;
  background: var(--gema-surface-2);
  border: 1px dashed var(--gema-border);
  border-radius: var(--gema-radius);
}
</style>
