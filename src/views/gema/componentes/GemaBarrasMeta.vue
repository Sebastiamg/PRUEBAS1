<template>
  <div class="gema-bm">
    <div v-if="leyenda || tabla" class="gema-bm-leyenda">
      <template v-if="leyenda">
      <span class="gema-bm-item"><i class="gema-bm-cuadro is-cumple"></i>{{ nombreValor }} cumple</span>
      <span class="gema-bm-item"><i class="gema-bm-cuadro is-bajo"></i>{{ nombreValor }} no cumple</span>
      <span class="gema-bm-item"><i class="gema-bm-linea"></i>{{ nombreMeta }}</span>
      <span v-if="hayPendientes" class="gema-bm-item"><i class="gema-bm-cuadro is-pendiente"></i>Por validar</span>
      </template>
      <div class="gema-spacer"></div>
      <button v-if="tabla && labels.length" class="gema-btn is-sm is-quiet" type="button" @click="verTabla = !verTabla">
        {{ verTabla ? 'Ocultar datos' : 'Ver datos' }}
      </button>
    </div>

    <div v-if="!hayAlgo" class="gema-faint gema-bm-vacio">{{ textoVacio }}</div>
    <div v-else class="gema-bm-lienzo" :style="{ height: altura + 'px' }">
      <lienzo
        :key="version"
        :chart-data="datos"
        :options="opciones"
        :etiquetas="etiquetasActivas"
        :meta-fija="metaFija"
        :marcas="marcas"
        :texto-color="colores.texto"
        :texto-suave="colores.textoSuave"
        :formato="formato"
      />
    </div>

    <div v-if="verTabla && labels.length" class="gema-table-scroll gema-bm-tabla">
      <table class="gema-table">
        <thead>
          <tr>
            <th></th>
            <th v-for="(l, i) in labels" :key="'h' + i" class="is-num">{{ l }}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>{{ nombreValor }}</td>
            <td v-for="(v, i) in valores" :key="'v' + i" class="is-num"><b>{{ v === null || v === undefined ? '—' : formato(v) }}</b></td>
          </tr>
          <tr>
            <td>{{ nombreMeta }}</td>
            <td v-for="(m, i) in metasLista" :key="'m' + i" class="is-num gema-faint">{{ m === null ? '—' : formato(m) }}</td>
          </tr>
          <tr>
            <td>Estado</td>
            <td v-for="(e, i) in estados" :key="'e' + i" class="is-num">
              <span v-if="e === 'cumple'" class="gema-chip is-verde">✓ cumple</span>
              <span v-else-if="e === 'no-cumple'" class="gema-chip is-rojo">✕ no cumple</span>
              <span v-else-if="e === 'en-curso'" class="gema-faint">en curso</span>
              <span v-else class="gema-faint">—</span>
              <div v-if="marcas && marcas[i]" class="gema-faint gema-bm-marca">{{ marcas[i] }}</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script>
import { Bar } from 'vue-chartjs'
import sesion from '@/services/gema/gemaSesion'

const FUENTE = '600 11px Inter, -apple-system, Segoe UI, sans-serif'
const FUENTE_SUAVE = '400 10px Inter, -apple-system, Segoe UI, sans-serif'

// El lienzo (chart.js 2 via vue-chartjs 3). Un solo eje: barras y meta estan en
// la MISMA unidad, asi la altura de la barra contra la linea se puede comparar
// de verdad (dos ejes inventan una relacion que no existe).
const Lienzo = {
  extends: Bar,
  props: {
    chartData: { type: Object, required: true },
    options: { type: Object, required: true },
    etiquetas: { type: Boolean, default: false },
    metaFija: { type: Object, default: null },
    marcas: { type: Array, default: null },
    textoColor: { type: String, default: '#565f6d' },
    textoSuave: { type: String, default: '#838c99' },
    formato: { type: Function, required: true }
  },
  mounted () {
    const yo = this
    this.addPlugin({
      id: 'gemaBarrasMeta',
      afterDatasetsDraw (chart) {
        const ctx = chart.ctx
        const area = chart.chartArea
        const escala = chart.scales['y-axis-0']

        // Meta fija: una linea de lado a lado, como la del grafico de
        // referencia, con su rotulo al final.
        if (yo.metaFija && escala) {
          const y = escala.getPixelForValue(yo.metaFija.valor)
          ctx.save()
          ctx.strokeStyle = yo.metaFija.color
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(area.left, y)
          ctx.lineTo(area.right, y)
          ctx.stroke()
          ctx.fillStyle = yo.textoColor
          ctx.font = FUENTE
          ctx.textAlign = 'right'
          ctx.textBaseline = 'bottom'
          // Sobre la linea y por encima de los numeros de las barras que la tocan.
          ctx.fillText(yo.metaFija.rotulo, area.right, y - 16)
          ctx.restore()
        }

        const meta = chart.getDatasetMeta(0)
        const valores = chart.data.datasets[0].data

        ctx.save()
        ctx.textAlign = 'center'
        ctx.textBaseline = 'bottom'
        meta.data.forEach((barra, i) => {
          const v = valores[i]
          let y = barra._model.y - 3

          // Valor encima de la barra solo cuando son pocas (si no, satura;
          // el tooltip y "Ver datos" llevan el resto).
          if (yo.etiquetas && v !== null && v !== undefined) {
            ctx.fillStyle = yo.textoColor
            ctx.font = FUENTE
            ctx.fillText(yo.formato(v), barra._model.x, y)
            y -= 13
          }

          // Marca opcional (ej. "justificado") para que el estado no dependa
          // solo del color.
          if (yo.marcas && yo.marcas[i]) {
            ctx.fillStyle = yo.textoSuave
            ctx.font = FUENTE_SUAVE
            ctx.fillText(yo.marcas[i], barra._model.x, Math.max(area.top + 10, y))
          }
        })
        ctx.restore()
      }
    })
    this.renderChart(this.chartData, this.options)
  }
}

const NUM = (v) => Number(v)

export default {
  name: 'GemaBarrasMeta',

  components: { Lienzo },

  props: {
    labels: { type: Array, required: true },
    // Lo registrado / el valor medido: una barra por categoria (null = sin dato).
    valores: { type: Array, required: true },
    // Lo establecido: un numero (meta fija para todas) o una lista (meta por
    // categoria, ej. el plan de cada dia). null en una posicion = sin meta.
    metas: { type: [Array, Number], default: null },
    // Limite superior cuando el operador es "rango".
    metas2: { type: [Array, Number], default: null },
    // '>=' (mas es mejor), '<=' (menos es mejor), 'rango' (dentro es mejor),
    // o una lista con uno por categoria.
    operador: { type: [String, Array], default: '>=' },
    // Si se pasa, decide el estado de cada barra en vez de comparar aqui
    // (ej. el `cumple` que ya calculo el backend): true / false / null.
    cumple: { type: Array, default: null },
    // Barras con valor aun no validado: se dibujan mas tenues.
    pendientes: { type: Array, default: null },
    // Texto chico encima de una barra (ej. 'justificado'); null = nada.
    marcas: { type: Array, default: null },
    // Posicion de una barra que todavia esta en curso (ej. hoy): color neutro.
    enCurso: { type: Number, default: -1 },
    nombreValor: { type: String, default: 'Real' },
    nombreMeta: { type: String, default: 'Meta' },
    unidad: { type: String, default: '' },
    decimales: { type: Number, default: 1 },
    // Formateador propio (ej. GemaIndicador.formatear con la unidad del KPI).
    formatear: { type: Function, default: null },
    altura: { type: Number, default: 260 },
    // 'auto' = rotula el valor sobre cada barra solo si son 12 o menos.
    etiquetas: { type: [Boolean, String], default: 'auto' },
    tabla: { type: Boolean, default: true },
    // false cuando varias graficas comparten una sola leyenda (cuadricula de KPIs).
    leyenda: { type: Boolean, default: true },
    // true = clic en una barra emite 'seleccionar' con su posicion.
    clicable: { type: Boolean, default: false },
    textoVacio: { type: String, default: 'Todavia no hay datos en este rango.' },
    // Duracion (ms) de la animacion de las barras; 0 = sin animacion.
    duracion: { type: Number, default: 350 }
  },

  data () {
    return { verTabla: false, version: 0 }
  },

  computed: {
    metaEsFija () {
      return typeof this.metas === 'number'
    },

    metasLista () {
      return this.labels.map((_, i) => this.valorEn(this.metas, i))
    },

    estados () {
      return this.labels.map((_, i) => {
        const v = this.valores[i]
        if (i === this.enCurso) return 'en-curso'
        if (v === null || v === undefined) return 'sin-dato'
        if (this.cumple) {
          const c = this.cumple[i]
          return c === true ? 'cumple' : c === false ? 'no-cumple' : 'sin-meta'
        }
        const m = this.valorEn(this.metas, i)
        if (m === null) return 'sin-meta'
        const op = Array.isArray(this.operador) ? this.operador[i] : this.operador
        if (op === '<=') return NUM(v) <= NUM(m) ? 'cumple' : 'no-cumple'
        if (op === 'rango') {
          const m2 = this.valorEn(this.metas2, i)
          return NUM(v) >= NUM(m) && (m2 === null || NUM(v) <= NUM(m2)) ? 'cumple' : 'no-cumple'
        }
        return NUM(v) >= NUM(m) ? 'cumple' : 'no-cumple'
      })
    },

    hayPendientes () {
      return !!(this.pendientes && this.pendientes.some(Boolean))
    },

    hayAlgo () {
      const algunValor = this.valores.some((v) => v !== null && v !== undefined && NUM(v) !== 0)
      const algunaMeta = this.metasLista.some((m) => m !== null && NUM(m) !== 0)
      return this.labels.length > 0 && (algunValor || algunaMeta)
    },

    etiquetasActivas () {
      if (this.etiquetas === 'auto') return this.labels.length <= 12
      return !!this.etiquetas
    },

    colores () {
      // `tema` se lee solo para que este computed se recalcule al cambiar
      // claro/oscuro; los tokens viven en .gema-root (ver _tokens.scss).
      void sesion.state.tema
      const el = this.$el && this.$el.nodeType === 1 ? this.$el : document.querySelector('.gema-root')
      const leer = (n, r) => (el ? getComputedStyle(el).getPropertyValue(n).trim() : '') || r
      return {
        cumple: leer('--gema-chart-cumple', '#23a566'),
        bajo: leer('--gema-chart-bajo', '#b3271e'),
        meta: leer('--gema-chart-meta', '#1f5fd0'),
        neutro: leer('--gema-chart-neutro', '#9aa3b1'),
        texto: leer('--gema-text-2', '#565f6d'),
        textoSuave: leer('--gema-text-3', '#838c99'),
        borde: leer('--gema-border', '#dfe2e7'),
        superficie: leer('--gema-surface', '#ffffff')
      }
    },

    metaFija () {
      if (!this.metaEsFija) return null
      return {
        valor: this.metas,
        color: this.colores.meta,
        rotulo: `${this.nombreMeta} ${this.formato(this.metas)}`
      }
    },

    datos () {
      const c = this.colores
      const fondo = this.estados.map((e, i) => {
        const base = e === 'cumple' ? c.cumple : e === 'no-cumple' ? c.bajo : c.neutro
        // Pendiente de validar: el mismo color, a media opacidad (hex + alfa).
        return this.pendientes && this.pendientes[i] && /^#[0-9a-f]{6}$/i.test(base) ? base + '73' : base
      })
      const datasets = [{
        type: 'bar',
        label: this.nombreValor,
        data: this.valores.map((v) => (v === null || v === undefined ? null : NUM(v))),
        backgroundColor: fondo,
        hoverBackgroundColor: fondo,
        borderWidth: 0,
        maxBarThickness: 24,
        barPercentage: 0.9,
        categoryPercentage: 0.8,
        // Un dia/periodo con 0 registrado se ve como un trazo rojo, no como nada.
        minBarLength: 2,
        order: 1
      }]

      // Meta por categoria (ej. el plan de cada dia): la "linea del flujo".
      if (!this.metaEsFija && this.metas !== null) {
        datasets.push({
          type: 'line',
          label: this.nombreMeta,
          data: this.metasLista,
          borderColor: c.meta,
          backgroundColor: 'transparent',
          borderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBackgroundColor: c.meta,
          pointBorderColor: c.superficie,
          pointBorderWidth: 2,
          fill: false,
          lineTension: 0,
          spanGaps: true,
          order: 0
        })
      }

      return { labels: this.labels.map((l) => this.partirEtiqueta(l)), datasets }
    },

    opciones () {
      const c = this.colores
      const yo = this
      const todos = [
        ...this.valores.filter((v) => v !== null && v !== undefined).map(NUM),
        ...this.metasLista.filter((m) => m !== null).map(NUM),
        ...this.labels.map((_, i) => this.valorEn(this.metas2, i)).filter((m) => m !== null).map(NUM)
      ]
      const tope = todos.length ? Math.max(...todos) : 0
      const sinMovimiento = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches

      return {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: sinMovimiento ? 0 : this.duracion },
        legend: { display: false },
        layout: { padding: { top: (this.etiquetasActivas || this.metaEsFija ? 18 : 6) + (this.marcas ? 12 : 0) } },
        onClick (evt, elementos) {
          if (!yo.clicable || !elementos || !elementos.length) return
          yo.$emit('seleccionar', elementos[0]._index)
        },
        hover: {
          onHover (evt, elementos) {
            if (!yo.clicable || !evt || !evt.target) return
            evt.target.style.cursor = elementos && elementos.length ? 'pointer' : 'default'
          }
        },
        scales: {
          xAxes: [{
            gridLines: { display: false, drawBorder: true, color: c.borde },
            // En las graficas chicas (una por KPI) las etiquetas se pisaban: se salta una
            // parte y se deja aire entre las que quedan.
            ticks: { fontColor: c.texto, fontSize: 10, autoSkip: true, autoSkipPadding: 24, maxTicksLimit: (yo.etiquetas === false || yo.labels.length > 12) ? 6 : 12, maxRotation: 0 }
          }],
          yAxes: [{
            id: 'y-axis-0',
            gridLines: { color: c.borde, zeroLineColor: c.borde, drawBorder: false, lineWidth: 1 },
            ticks: {
              fontColor: c.texto,
              fontSize: 11,
              beginAtZero: true,
              suggestedMax: tope > 0 ? tope * 1.12 : 1,
              maxTicksLimit: 6,
              callback: (v) => yo.formato(v)
            }
          }]
        },
        tooltips: {
          mode: 'index',
          intersect: false,
          backgroundColor: 'rgba(17, 20, 24, 0.92)',
          titleFontSize: 12,
          bodyFontSize: 12,
          footerFontStyle: '600',
          xPadding: 10,
          yPadding: 8,
          callbacks: {
            label (item, d) {
              const ds = d.datasets[item.datasetIndex]
              const v = ds.data[item.index]
              return ` ${ds.label}: ${v === null || v === undefined ? '—' : yo.formato(v)}`
            },
            afterBody (items) {
              if (!yo.metaEsFija || !items.length) return []
              return [` ${yo.nombreMeta}: ${yo.formato(yo.metas)}`]
            },
            footer (items) {
              if (!items.length) return ''
              const i = items[0].index
              const lineas = []
              const e = yo.estados[i]
              if (e === 'cumple') lineas.push(`✓ ${yo.nombreValor} cumple`)
              if (e === 'no-cumple') {
                const m = yo.metasLista[i]
                const v = yo.valores[i]
                const op = Array.isArray(yo.operador) ? yo.operador[i] : yo.operador
                if (m !== null && op === '>=' && NUM(m) > NUM(v)) lineas.push(`✕ ${yo.nombreValor} no cumple — faltan ${yo.formato(NUM(m) - NUM(v))}`)
                else if (m !== null && op === '<=' && NUM(v) > NUM(m)) lineas.push(`✕ ${yo.nombreValor} no cumple — se pasa por ${yo.formato(NUM(v) - NUM(m))}`)
                else lineas.push(`✕ ${yo.nombreValor} no cumple`)
              }
              if (e === 'en-curso') lineas.push('En curso')
              if (e === 'sin-meta') lineas.push('Sin meta definida')
              if (yo.pendientes && yo.pendientes[i]) lineas.push('Por validar')
              if (yo.marcas && yo.marcas[i]) lineas.push(yo.marcas[i])
              return lineas
            }
          }
        }
      }
    }
  },

  watch: {
    // chart.js no reacciona solo a cambios de datos/colores: se re-monta el
    // lienzo con una llave nueva (es barato a este tamaño de serie).
    datos () { this.version++ },
    opciones () { this.version++ }
  },

  mounted () {
    // Los colores se leen del DOM: el primer calculo pudo correr antes de que
    // $el existiera, asi que se vuelve a dibujar una vez montado.
    this.version++
  },

  methods: {
    /**
     * Las etiquetas largas (ej. «Mantenimiento Plataforma») se pisaban con la
     * vecina: se parten en lineas de unos 12 caracteres (chart.js acepta arreglos).
     */
    partirEtiqueta (texto) {
      const t = String(texto)
      if (t.length <= 12 || t.indexOf(' ') === -1) return t

      const lineas = []
      let actual = ''

      t.split(' ').forEach((palabra) => {
        if (actual && (actual + ' ' + palabra).length > 12) {
          lineas.push(actual)
          actual = palabra
        } else {
          actual = actual ? actual + ' ' + palabra : palabra
        }
      })

      if (actual) lineas.push(actual)

      return lineas
    },
    valorEn (fuente, i) {
      if (fuente === null || fuente === undefined) return null
      if (typeof fuente === 'number') return fuente
      const v = fuente[i]
      return v === null || v === undefined ? null : NUM(v)
    },

    formato (v) {
      if (this.formatear) return this.formatear(Number(v) || 0)
      const n = Number(v) || 0
      return n.toLocaleString('es-EC', { maximumFractionDigits: this.decimales }) + this.unidad
    }
  }
}
</script>

<style lang="scss" scoped>
.gema-bm-leyenda {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--gema-u3);
  margin-bottom: var(--gema-u2);
  font-size: var(--gema-fs-xs);
  color: var(--gema-text-2);
}
.gema-bm-item { display: inline-flex; align-items: center; gap: 6px; }
.gema-bm-cuadro {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 2px;
  &.is-cumple { background: var(--gema-chart-cumple); }
  &.is-bajo { background: var(--gema-chart-bajo); }
  &.is-pendiente { background: var(--gema-chart-neutro); opacity: 0.45; }
}
.gema-bm-linea {
  display: inline-block;
  width: 16px;
  height: 2px;
  background: var(--gema-chart-meta);
}
.gema-bm-lienzo { position: relative; }
// vue-chartjs envuelve el canvas en un div sin alto: chart.js lo estiraba a 400px y
// la grafica se salia (o quedaba cortada) del contenedor de `altura` px.
.gema-bm-lienzo > div { position: relative; height: 100%; }
.gema-bm-vacio { padding: var(--gema-u4) 0; }
.gema-bm-tabla { margin-top: var(--gema-u2); }
.gema-bm-marca { font-size: 10px; }
</style>
