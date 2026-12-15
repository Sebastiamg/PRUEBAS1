<template>
  <div class="mnt-charts">
    <section class="mnt-panel">
      <h3>Estado de visitas</h3>
      <div v-for="f in barrasVisitas" :key="f.nombre" class="mnt-fila">
        <div class="mnt-fila-et"><span>{{ f.nombre }}</span><b>{{ f.n }}</b></div>
        <div class="mnt-pista"><div :style="{ width: f.ancho + '%', background: f.color }" /></div>
      </div>
    </section>

    <section class="mnt-panel">
      <h3>Estado de acuerdos</h3>
      <div class="mnt-dona-wrap">
        <div class="mnt-dona">
          <svg viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="40" fill="none" stroke="#e4ebef" stroke-width="16" />
            <circle
              v-for="s in segmentos" :key="s.nombre"
              cx="50" cy="50" r="40" fill="none" stroke-width="16" pathLength="100"
              :stroke="s.color" :stroke-dasharray="s.largo + ' ' + (100 - s.largo)" :stroke-dashoffset="-s.inicio"
            />
          </svg>
          <div><strong>{{ acuerdos.length }}</strong><small>Acuerdos</small></div>
        </div>
        <div class="mnt-leyenda">
          <div v-for="s in segmentos" :key="s.nombre"><i :style="{ background: s.color }" />{{ s.nombre }}<b>{{ s.n }}</b></div>
        </div>
      </div>
    </section>

    <section class="mnt-panel">
      <h3>Intervenciones ejecutadas por tipo</h3>
      <p v-if="!barrasTipos.length" class="mnt-vacio">Sin registros en el período.</p>
      <div v-for="f in barrasTipos" :key="f.nombre" class="mnt-fila">
        <div class="mnt-fila-et"><span>{{ f.nombre }}</span><b>{{ f.n }}</b></div>
        <div class="mnt-pista"><div :style="{ width: f.ancho + '%', background: '#046AE7' }" /></div>
      </div>
    </section>

    <section class="mnt-panel">
      <h3>Ejecución mensual</h3>
      <p v-if="!barrasMeses.length" class="mnt-vacio">Sin registros en el período.</p>
      <div v-for="f in barrasMeses" :key="f.nombre" class="mnt-fila">
        <div class="mnt-fila-et"><span>{{ f.nombre }}</span><b>{{ f.n }}</b></div>
        <div class="mnt-pista"><div :style="{ width: f.ancho + '%', background: '#0b2a5b' }" /></div>
      </div>
    </section>
  </div>
</template>

<script>
import { estadoAcuerdo, ESTADOS_ACUERDO, COLORES_ACUERDO, ESTADOS_VISITA, COLORES_VISITA } from '../mentorUtil'

// Gráficos compartidos por el dashboard y el informe institucional.
export default {
  name: 'MentorGraficos',

  props: {
    visitas: { type: Array, required: true },
    acuerdos: { type: Array, required: true }
  },

  computed: {
    ejecutadas () { return this.visitas.filter(v => v.estado === 'Ejecutada') },

    barrasVisitas () {
      return this.escalar(ESTADOS_VISITA.map((t, i) => ({ nombre: t, n: this.visitas.filter(v => v.estado === t).length, color: COLORES_VISITA[i] })))
    },

    barrasTipos () {
      const tipos = [...new Set(this.ejecutadas.map(v => v.tipo))]
      return this.escalar(tipos.map(t => ({ nombre: t || 'Sin tipo', n: this.ejecutadas.filter(v => v.tipo === t).length })))
    },

    barrasMeses () {
      const meses = [...new Set(this.visitas.map(v => String(v.fecha).slice(0, 7)))].sort()
      return this.escalar(meses.map(m => ({ nombre: m, n: this.ejecutadas.filter(v => String(v.fecha).startsWith(m)).length })))
    },

    segmentos () {
      let inicio = 0
      return ESTADOS_ACUERDO.map((nombre, i) => {
        const n = this.acuerdos.filter(a => estadoAcuerdo(a) === nombre).length
        const largo = this.acuerdos.length ? (n / this.acuerdos.length) * 100 : 0
        const s = { nombre, n, largo, inicio, color: COLORES_ACUERDO[i] }
        inicio += largo
        return s
      })
    }
  },

  methods: {
    escalar (filas) {
      const max = Math.max(1, ...filas.map(f => f.n))
      return filas.map(f => ({ ...f, ancho: (f.n / max) * 100 }))
    }
  }
}
</script>
