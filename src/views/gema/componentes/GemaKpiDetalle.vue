<template>
  <div class="gema-kd">
    <!-- Rango: dia / semana / mes, con navegacion -->
    <div class="gema-kd-barra">
      <div class="gema-kd-modos" role="tablist">
        <button
          v-for="m in MODOS"
          :key="m.clave"
          type="button"
          role="tab"
          class="gema-btn is-sm"
          :class="{ 'is-primary': modo === m.clave }"
          :aria-selected="modo === m.clave"
          @click="cambiarModo(m.clave)"
        >
          {{ m.texto }}
        </button>
      </div>

      <div class="gema-kd-nav">
        <button class="gema-btn is-sm is-icon" type="button" title="Anterior" @click="mover(-1)">‹</button>
        <span class="gema-kd-rango">{{ textoRango }}</span>
        <button class="gema-btn is-sm is-icon" type="button" title="Siguiente" :disabled="!hayPosterior" @click="mover(1)">›</button>
        <input
          class="gema-input gema-kd-fecha"
          type="date"
          :value="ancla"
          :max="hoy"
          title="Ir a una fecha"
          @change="irA($event.target.value)"
        >
        <button class="gema-btn is-sm is-quiet" type="button" :disabled="ancla === hoy" @click="irA(hoy)">Hoy</button>
      </div>
    </div>

    <div v-if="cargando" class="gema-empty">Cargando...</div>

    <div v-else-if="error" class="gema-empty">
      <div class="gema-empty-title">No se pudo cargar</div>
      {{ error }}
    </div>

    <div v-else-if="!puntos.length" class="gema-empty">
      <div class="gema-empty-title">Sin datos en este rango</div>
      Pruebe con otro dia, semana o mes.
    </div>

    <div v-else class="gema-kd-cuerpo">
      <!-- Resumen del rango -->
      <div class="gema-tiles gema-kd-tiles">
        <div class="gema-tile">
          <div class="gema-tile-label">{{ puntos.length === 1 ? 'Valor' : 'Ultimo valor' }}</div>
          <div class="gema-tile-value is-texto">{{ ultimo ? fmt(ultimo.valor) : '—' }}</div>
          <div v-if="ultimo" class="gema-tile-note">{{ ultimo.etiqueta }}</div>
        </div>
        <div class="gema-tile">
          <div class="gema-tile-label">Meta</div>
          <div class="gema-tile-value is-texto">{{ ultimo && ultimo.meta !== null ? fmt(ultimo.meta) : '—' }}</div>
          <div class="gema-tile-note">{{ textoSentido }}</div>
        </div>
        <div v-if="puntos.length > 1" class="gema-tile">
          <div class="gema-tile-label">Promedio</div>
          <div class="gema-tile-value is-texto">{{ promedio === null ? '—' : fmt(promedio) }}</div>
          <div class="gema-tile-note">de {{ conDato.length }} con dato</div>
        </div>
        <div class="gema-tile" :class="{ 'is-alerta': conDato.length && enMeta < conDato.length }">
          <div class="gema-tile-label">{{ puntos.length === 1 ? 'Estado' : 'En meta' }}</div>
          <div class="gema-tile-value is-texto">
            <template v-if="puntos.length === 1">{{ estadoTexto(ultimo) }}</template>
            <template v-else>{{ enMeta }} de {{ conDato.length }}</template>
          </div>
          <div v-if="puntos.length > 1 && pendientes" class="gema-tile-note">{{ pendientes }} por validar</div>
        </div>
      </div>

      <!-- Un solo periodo: no hay serie que graficar, se muestra el detalle -->
      <div v-if="puntos.length === 1" class="gema-kd-unico">
        <dl class="gema-kd-lista">
          <dt>Periodo</dt>
          <dd>{{ ultimo.etiqueta }} <span class="gema-faint">({{ ultimo.desde }} al {{ ultimo.hasta }})</span></dd>
          <dt>Resultado</dt>
          <dd>
            <span v-if="ultimo.cumple === true" class="gema-chip is-verde">Cumple</span>
            <span v-else-if="ultimo.cumple === false" class="gema-chip is-rojo">No cumple</span>
            <span v-else class="gema-chip is-gris">Sin evaluar</span>
          </dd>
          <dt>Registro</dt>
          <dd>{{ estadoTexto(ultimo) }}</dd>
          <template v-if="ultimo.valor_devuelto !== null && ultimo.valor_devuelto !== undefined">
            <dt>Valor devuelto</dt>
            <dd>{{ fmt(ultimo.valor_devuelto) }} <span class="gema-faint">(se corrige y se vuelve a enviar)</span></dd>
          </template>
        </dl>
        <p v-if="avisoFrecuencia" class="gema-faint gema-kd-aviso">{{ avisoFrecuencia }}</p>
      </div>

      <!-- Varios periodos: grafica grande con su tabla de datos -->
      <gema-barras-meta
        v-else
        :labels="puntos.map((p) => p.etiqueta)"
        :valores="puntos.map((p) => p.valor)"
        :metas="metas"
        :metas2="puntos.map((p) => (p.meta2 === undefined ? null : p.meta2))"
        :operador="operador"
        :cumple="puntos.map((p) => (p.cumple === undefined ? null : p.cumple))"
        :pendientes="puntos.map((p) => p.estado === 'enviado' || p.estado === 'borrador')"
        :formatear="fmt"
        nombre-valor="Real"
        nombre-meta="Meta"
        :altura="340"
        :duracion="650"
        etiquetas="auto"
        :leyenda="true"
        :tabla="true"
        texto-vacio="Sin datos ni meta en este rango."
      />
    </div>
  </div>
</template>

<script>
import api from '@/services/gema/gemaApi'
import GemaBarrasMeta from './GemaBarrasMeta.vue'
import GemaIndicador from './GemaIndicador.vue'

const MODOS = [
  { clave: 'dia', texto: 'Día' },
  { clave: 'semana', texto: 'Semana' },
  { clave: 'mes', texto: 'Mes' }
]

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

// Fechas como texto «AAAA-MM-DD» y siempre en hora local: new Date('2026-11-11')
// se interpreta en UTC y en Ecuador (UTC-5) caeria en el dia anterior.
const dos = (n) => String(n).padStart(2, '0')
const aTexto = (d) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`
const aFecha = (t) => { const [y, m, d] = t.split('-').map(Number); return new Date(y, m - 1, d) }
const sumarDias = (t, n) => { const d = aFecha(t); d.setDate(d.getDate() + n); return aTexto(d) }
const corta = (t) => { const d = aFecha(t); return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}` }

export default {
  name: 'GemaKpiDetalle',

  components: { GemaBarrasMeta },

  props: {
    // Serie del KPI tal como la devuelve dashboard/series-kpi.
    serie: { type: Object, required: true },
    ambito: { type: String, default: 'mios' }
  },

  data () {
    return {
      MODOS,
      hoy: aTexto(new Date()),
      modo: 'mes',
      ancla: aTexto(new Date()),
      cargando: true,
      error: '',
      // Serie del KPI con ventana de hasta 60 periodos que termina en la fecha de referencia.
      datos: null,
      pedido: 0
    }
  },

  computed: {
    /** Primer y ultimo dia del rango elegido. */
    rango () {
      const d = aFecha(this.ancla)

      if (this.modo === 'dia') return { desde: this.ancla, hasta: this.ancla }

      if (this.modo === 'semana') {
        // Semana de lunes a domingo.
        const atras = (d.getDay() + 6) % 7
        const lunes = sumarDias(this.ancla, -atras)
        return { desde: lunes, hasta: sumarDias(lunes, 6) }
      }

      const ini = new Date(d.getFullYear(), d.getMonth(), 1)
      const fin = new Date(d.getFullYear(), d.getMonth() + 1, 0)
      return { desde: aTexto(ini), hasta: aTexto(fin) }
    },

    textoRango () {
      const { desde, hasta } = this.rango
      if (this.modo === 'dia') {
        const d = aFecha(desde)
        return `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`
      }
      if (this.modo === 'semana') return `${corta(desde)} – ${corta(hasta)} ${aFecha(hasta).getFullYear()}`
      const d = aFecha(desde)
      return `${MESES[d.getMonth()]} de ${d.getFullYear()}`
    },

    hayPosterior () {
      return this.rango.hasta < this.hoy
    },

    /** Puntos de la serie que tocan el rango (un periodo puede abarcar varios dias). */
    puntos () {
      if (!this.datos) return []
      const { desde, hasta } = this.rango

      return this.datos.puntos.filter((p) => p.desde <= hasta && p.hasta >= desde && p.desde <= this.hoy)
    },

    conDato () {
      return this.puntos.filter((p) => p.valor !== null && p.valor !== undefined)
    },

    // El ultimo punto con dato; si ninguno tiene, el ultimo del rango.
    ultimo () {
      return this.conDato.length ? this.conDato[this.conDato.length - 1] : (this.puntos[this.puntos.length - 1] || null)
    },

    enMeta () {
      return this.conDato.filter((p) => p.cumple === true).length
    },

    pendientes () {
      return this.puntos.filter((p) => p.estado === 'enviado' || p.estado === 'borrador').length
    },

    // Promedio simple de los valores del rango (no recalcula la formula del KPI).
    promedio () {
      if (!this.conDato.length) return null
      return this.conDato.reduce((s, p) => s + Number(p.valor), 0) / this.conDato.length
    },

    operador () {
      const s = this.serie
      if (s.sentido === 'menor_es_mejor' || ['lte', 'lt'].indexOf(s.operador) !== -1) return '<='
      if (s.sentido === 'rango' || s.operador === 'rango') return 'rango'
      return '>='
    },

    textoSentido () {
      if (this.operador === '<=') return 'Menos es mejor'
      if (this.operador === 'rango') return 'Dentro del rango es mejor'
      return 'Más es mejor'
    },

    // Meta fija si es la misma en todos los periodos; si cambia, una por punto.
    metas () {
      const metas = this.puntos.map((p) => (p.meta === undefined ? null : p.meta))
      const conValor = metas.filter((m) => m !== null)
      if (!conValor.length) return null
      const igual = conValor.length === metas.length && conValor.every((m) => Number(m) === Number(conValor[0]))
      return igual ? Number(conValor[0]) : metas
    },

    // Si el KPI se mide en periodos mayores al rango, se explica por que sale un solo dato.
    avisoFrecuencia () {
      const p = this.ultimo
      if (!p || (p.desde === this.rango.desde && p.hasta === this.rango.hasta)) return ''
      if (p.desde === p.hasta) return ''
      return `Este KPI se mide por periodo (${p.desde} al ${p.hasta}): el dato mostrado es el del periodo que incluye este rango.`
    }
  },

  watch: {
    // Cambiar de KPI desde afuera reinicia la vista.
    'serie.kpi_id' () {
      this.ancla = this.hoy
      this.cargar()
    }
  },

  created () {
    this.cargar()
  },

  methods: {
    fmt (v) {
      const n = Number(v) || 0
      const u = this.serie.unidad_medida

      // Metas muy chicas (ej. 0,1 %): con 1 decimal el eje repetia «0,1 % 0,1 %».
      if (u && u.tipo === 'porcentaje' && n !== 0 && Math.abs(n) < 0.01) {
        return (n * 100).toLocaleString('es-EC', { maximumFractionDigits: 2 }) + '%'
      }

      return GemaIndicador.formatear(n, u)
    },

    estadoTexto (p) {
      if (!p || !p.estado) return 'Sin registrar'
      const t = { borrador: 'Borrador', enviado: 'En validación', validado: 'Validado', rechazado: 'Devuelto' }

      return t[p.estado] || p.estado
    },

    cambiarModo (m) {
      if (this.modo === m) return
      this.modo = m
      this.cargar()
    },

    mover (paso) {
      if (this.modo === 'dia') this.ancla = sumarDias(this.ancla, paso)
      else if (this.modo === 'semana') this.ancla = sumarDias(this.ancla, 7 * paso)
      else {
        const d = aFecha(this.ancla)
        // Dia 1 del mes de destino: evita saltar de 31/03 a «31/02».
        this.ancla = aTexto(new Date(d.getFullYear(), d.getMonth() + paso, 1))
      }

      if (this.ancla > this.hoy) this.ancla = this.hoy
      this.cargar()
    },

    irA (texto) {
      if (!texto) return
      this.ancla = texto > this.hoy ? this.hoy : texto
      this.cargar()
    },

    /**
     * Pide la serie del KPI con la ventana que termina al final del rango (sin pasar
     * de hoy). Los periodos los arma el back segun la frecuencia propia del KPI.
     */
    async cargar () {
      const yo = ++this.pedido
      this.cargando = true
      this.error = ''

      const referencia = this.rango.hasta < this.hoy ? this.rango.hasta : this.hoy

      try {
        const r = await api.get('dashboard/series-kpi', { ambito: this.ambito, fecha: referencia, n: 60 })
        if (yo !== this.pedido) return

        const s = ((r.data && r.data.series) || []).find((x) => Number(x.kpi_id) === Number(this.serie.kpi_id))
        this.datos = s || null
      } catch (e) {
        if (yo !== this.pedido) return
        this.datos = null
        this.error = e.message || 'Error de conexión.'
      } finally {
        if (yo === this.pedido) this.cargando = false
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.gema-kd-barra {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--gema-u3);
  margin-bottom: var(--gema-u3);
}

.gema-kd-modos { display: inline-flex; gap: var(--gema-u); }

.gema-kd-nav {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--gema-u2);
}

.gema-kd-rango {
  min-width: 190px;
  text-align: center;
  font-weight: 600;
  text-transform: capitalize;
}

.gema-kd-fecha { width: 150px; }

.gema-kd-cuerpo { min-width: 0; }

.gema-root .gema-kd-tiles {
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: var(--gema-u3);
}

.gema-kd-lista {
  display: grid;
  grid-template-columns: 140px minmax(0, 1fr);
  gap: var(--gema-u2) var(--gema-u3);
  margin: 0;

  dt { color: var(--gema-text-3); font-size: var(--gema-fs-sm); }
  dd { margin: 0; }
}

.gema-kd-aviso { margin: var(--gema-u3) 0 0; font-size: var(--gema-fs-sm); }
</style>
