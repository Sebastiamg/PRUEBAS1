<template>
  <div class="gema-kc">
    <div class="gema-kc-cabecera">
      <div class="gema-kc-leyenda">
        <span class="gema-kc-item"><i class="gema-kc-cuadro is-cumple"></i>Real cumple</span>
        <span class="gema-kc-item"><i class="gema-kc-cuadro is-bajo"></i>Real no cumple</span>
        <span class="gema-kc-item"><i class="gema-kc-linea"></i>Meta</span>
        <span v-if="hayPendientes" class="gema-kc-item"><i class="gema-kc-cuadro is-pendiente"></i>Por validar</span>
      </div>
      <span v-if="series.length" class="gema-faint gema-kc-resumen">
        <b>{{ enMeta }}</b> de {{ conDato }} en meta (ultimo periodo con dato)
      </span>
    </div>

    <div v-if="!series.length" class="gema-card gema-empty">
      <div class="gema-empty-title">Sin indicadores</div>
      {{ textoVacio }}
    </div>

    <template v-for="grupo in grupos">
      <div v-if="agrupar && grupo.nombre" :key="'g-' + grupo.clave" class="gema-kc-grupo">
        <i class="gema-kc-marca" :style="grupo.color ? { background: grupo.color } : null"></i>
        {{ grupo.nombre }}
        <span class="gema-faint">· {{ grupo.series.length }} indicador{{ grupo.series.length === 1 ? '' : 'es' }}</span>
      </div>
      <div :key="'r-' + grupo.clave" class="gema-kc-rejilla">
        <section
          v-for="s in grupo.series"
          :key="s.kpi_id"
          class="gema-card gema-kc-tarjeta"
          :class="{ 'is-clicable': clicable }"
          @click="clicable && $emit('seleccionar', s)"
        >
          <header class="gema-kc-titulo" :title="s.nombre">{{ s.nombre }}</header>
          <div class="gema-faint gema-kc-sub">
            {{ textoSentido(s) }}<template v-if="s.frecuencia"> · {{ String(s.frecuencia).toLowerCase() }}</template>
          </div>
          <gema-barras-meta
            :labels="s.puntos.map((p) => etiquetaCorta(p.etiqueta))"
            :valores="s.puntos.map((p) => p.valor)"
            :metas="metasDe(s)"
            :metas2="s.puntos.map((p) => (p.meta2 === undefined ? null : p.meta2))"
            :operador="operadorDe(s)"
            :cumple="s.puntos.map((p) => (p.cumple === undefined ? null : p.cumple))"
            :pendientes="s.puntos.map((p) => p.estado === 'enviado' || p.estado === 'borrador')"
            :formatear="(v) => formatearValor(v, s.unidad_medida)"
            nombre-valor="Real"
            nombre-meta="Meta"
            :altura="altura"
            :etiquetas="false"
            :leyenda="false"
            :tabla="false"
            texto-vacio="Sin datos ni meta en este rango."
          />
        </section>
      </div>
    </template>
  </div>
</template>

<script>
import GemaBarrasMeta from './GemaBarrasMeta.vue'
import GemaIndicador from './GemaIndicador.vue'

// Cuadricula "una grafica por KPI" (como la referencia de Sebastian): cada KPI
// en SU unidad, con SU meta; no se mezclan unidades en un mismo eje.
const MENOR_ES_MEJOR = ['lte', 'lt']

export default {
  name: 'GemaKpiCuadricula',

  components: { GemaBarrasMeta },

  props: {
    // Series del backend (dashboard/series-kpi): [{ kpi_id, nombre, pilar, unidad_medida,
    // operador, sentido, frecuencia, puntos: [{ etiqueta, valor, meta, meta2, cumple, estado }] }]
    series: { type: Array, required: true },
    agrupar: { type: Boolean, default: true },
    altura: { type: Number, default: 170 },
    clicable: { type: Boolean, default: false },
    textoVacio: { type: String, default: 'No hay indicadores para mostrar.' }
  },

  computed: {
    grupos () {
      if (!this.agrupar) return [{ clave: 'todos', nombre: null, color: null, series: this.series }]

      const mapa = new Map()
      this.series.forEach((s) => {
        const p = s.pilar || {}
        const clave = p.id || p.pilar_id || p.nombre || 'sin-pilar'
        if (!mapa.has(clave)) mapa.set(clave, { clave, nombre: p.nombre || 'Sin pilar', color: p.color || null, series: [] })
        mapa.get(clave).series.push(s)
      })
      return Array.from(mapa.values())
    },

    hayPendientes () {
      return this.series.some((s) => s.puntos.some((p) => p.estado === 'enviado' || p.estado === 'borrador'))
    },

    // Ultimo punto con valor de cada KPI: cuantos estan en meta hoy.
    ultimos () {
      return this.series
        .map((s) => [...s.puntos].reverse().find((p) => p.valor !== null && p.valor !== undefined))
        .filter(Boolean)
    },

    conDato () {
      return this.ultimos.length
    },

    enMeta () {
      return this.ultimos.filter((p) => p.cumple === true).length
    }
  },

  methods: {
    /** «13/10/2026» -> «13/10»: en una grafica chica el anio no cabe y estorba. */
    etiquetaCorta (e) {
      return /^\d{2}\/\d{2}\/\d{4}$/.test(String(e)) ? String(e).slice(0, 5) : e
    },

    operadorDe (s) {
      if (s.sentido === 'menor_es_mejor' || MENOR_ES_MEJOR.indexOf(s.operador) !== -1) return '<='
      if (s.sentido === 'rango' || s.operador === 'rango') return 'rango'
      return '>='
    },

    // Meta fija si es la misma en todos los periodos (linea de lado a lado);
    // si cambia por periodo (ej. presupuesto), una linea punto a punto.
    metasDe (s) {
      const metas = s.puntos.map((p) => (p.meta === undefined ? null : p.meta))
      const conValor = metas.filter((m) => m !== null)
      if (!conValor.length) return null
      const igual = conValor.every((m) => Number(m) === Number(conValor[0])) && conValor.length === metas.length
      return igual ? Number(conValor[0]) : metas
    },

    textoSentido (s) {
      const op = this.operadorDe(s)
      if (op === '<=') return 'Menos es mejor'
      if (op === 'rango') return 'Dentro del rango es mejor'
      return 'Mas es mejor'
    },

    formatearValor (v, unidad) {
      const n = Number(v) || 0

      // Metas muy chicas (ej. 0,1 %): con 1 decimal el eje repetia «0,1 % 0,1 %».
      if (unidad && unidad.tipo === 'porcentaje' && n !== 0 && Math.abs(n) < 0.01) {
        return (n * 100).toLocaleString('es-EC', { maximumFractionDigits: 2 }) + '%'
      }

      return GemaIndicador.formatear(n, unidad)
    }
  }
}
</script>

<style lang="scss" scoped>
.gema-kc-cabecera {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--gema-u3);
  margin-bottom: var(--gema-u3);
}
.gema-kc-leyenda {
  display: flex;
  flex-wrap: wrap;
  gap: var(--gema-u3);
  font-size: var(--gema-fs-xs);
  color: var(--gema-text-2);
}
.gema-kc-resumen { margin-left: auto; font-size: var(--gema-fs-sm); }
.gema-kc-item { display: inline-flex; align-items: center; gap: 6px; }
.gema-kc-cuadro {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 2px;
  &.is-cumple { background: var(--gema-chart-cumple); }
  &.is-bajo { background: var(--gema-chart-bajo); }
  &.is-pendiente { background: var(--gema-chart-neutro); opacity: 0.45; }
}
.gema-kc-linea { display: inline-block; width: 16px; height: 2px; background: var(--gema-chart-meta); }
.gema-kc-grupo {
  display: flex;
  align-items: center;
  gap: var(--gema-u2);
  margin: var(--gema-u4) 0 var(--gema-u2);
  font-size: var(--gema-fs-sm);
  font-weight: 600;
  color: var(--gema-text);
}
.gema-kc-marca { width: 10px; height: 10px; border-radius: 2px; background: var(--gema-chart-neutro); }
.gema-kc-rejilla {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
  gap: var(--gema-u3);
}
.gema-kc-tarjeta {
  padding: var(--gema-u3);
  min-width: 0;
  &.is-clicable { cursor: pointer; }
  &.is-clicable:hover { border-color: var(--gema-border-strong); }
}
.gema-kc-titulo {
  font-size: var(--gema-fs-sm);
  font-weight: 600;
  color: var(--gema-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;}
.gema-kc-sub { font-size: var(--gema-fs-xs); margin-bottom: var(--gema-u2); }
</style>
