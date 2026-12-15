<template>
  <div>
    <!-- Filtros: departamento, area y periodo -->
    <div class="gema-toolbar gema-cf-toolbar">
      <div class="gema-btn-group">
        <button
          v-for="d in opciones.departamentos"
          :key="d.codigo"
          class="gema-btn is-sm"
          :class="{ 'is-active': departamento === d.codigo }"
          type="button"
          @click="elegirDepartamento(d.codigo)"
        >{{ d.nombre }}</button>
      </div>

      <div class="gema-btn-group">
        <button class="gema-btn is-sm" :class="{ 'is-active': !area }" type="button" @click="elegirArea('')">Total</button>
        <button
          v-for="a in opciones.areas"
          :key="a"
          class="gema-btn is-sm"
          :class="{ 'is-active': area === a }"
          type="button"
          @click="elegirArea(a)"
        >{{ a }}</button>
      </div>

      <div class="gema-spacer"></div>

      <select v-model="periodo" class="gema-select gema-cf-periodo">
        <option v-for="m in meses" :key="m.clave" :value="m.clave">{{ m.nombre }}</option>
        <option :value="TODO">Todo el plan (por semana)</option>
      </select>
      <button class="gema-btn is-sm" type="button" :disabled="cargando" @click="cargar">Actualizar</button>
    </div>

    <div v-if="cargando && !datos" class="gema-card gema-empty">Calculando las paginas finalizadas...</div>

    <div v-else-if="!datos || !datos.dias.length" class="gema-card gema-empty">
      <div class="gema-empty-title">Sin plan para mostrar</div>
      No hay tareas de {{ nombreDepartamento }} {{ area ? 'en ' + area : '' }} en los planes activos.
    </div>

    <template v-else>
      <!-- Como estoy hoy -->
      <div class="gema-tiles">
        <div class="gema-tile">
          <div class="gema-tile-label">Deberian estar finalizadas</div>
          <div class="gema-tile-value">{{ n(r.plan_hoy, 0) }}</div>
          <div class="gema-tile-note">paginas al {{ fechaLarga(datos.hoy) }}</div>
        </div>
        <div class="gema-tile">
          <div class="gema-tile-label">Finalizadas</div>
          <div class="gema-tile-value">{{ n(r.real_hoy, 0) }}</div>
          <div class="gema-tile-note">
            <span class="gema-chip" :class="claseCumplimiento(r.cumplimiento)">{{ r.cumplimiento === null ? 'sin plan' : n(r.cumplimiento) + '%' }}</span>
            del plan a hoy
          </div>
        </div>
        <div class="gema-tile" :class="{ 'is-alerta': r.atraso > 0 }">
          <div class="gema-tile-label">Atraso</div>
          <div class="gema-tile-value">{{ n(r.atraso, 0) }}</div>
          <div class="gema-tile-note">{{ r.atraso > 0 ? 'paginas por recuperar' : 'al dia con el plan' }}</div>
        </div>
        <div class="gema-tile">
          <div class="gema-tile-label">Avance del proyecto</div>
          <div class="gema-tile-value">{{ r.avance_total === null ? '—' : n(r.avance_total) + '%' }}</div>
          <div class="gema-tile-note">faltan {{ n(r.faltan, 0) }} de {{ n(r.plan_total, 0) }} · fin {{ fechaLarga(r.fecha_fin) }}</div>
        </div>
        <div v-if="datos.extras.horas > 0" class="gema-tile">
          <div class="gema-tile-label">Horas en extras</div>
          <div class="gema-tile-value">{{ n(datos.extras.horas) }}</div>
          <div class="gema-tile-note" :title="extrasDetalle">≈ {{ n(datos.extras.dias_persona) }} dias-persona sin producir paginas</div>
        </div>
      </div>

      <!-- La grafica: barras = finalizadas acumuladas, linea = plan acumulado -->
      <section class="gema-card gema-cf-bloque">
        <div class="gema-card-head">
          <span class="gema-h2">Paginas finalizadas — {{ nombreDepartamento }} · {{ area || 'Total' }}</span>
          <span class="gema-faint">{{ nombrePeriodo }} · acumulado desde el inicio del plan</span>
        </div>
        <div class="gema-cf-grafica">
          <gema-barras-meta
            :labels="grafica.labels"
            :valores="grafica.real"
            :metas="grafica.plan"
            :en-curso="grafica.enCurso"
            nombre-valor="Finalizadas"
            nombre-meta="Plan"
            :decimales="0"
            :altura="300"
            :tabla="false"
          />
        </div>
      </section>

      <!-- Con todas las areas: cada area de un vistazo (clic = ver esa area) -->
      <section v-if="!area && datos.por_area.length > 1" class="gema-card gema-cf-bloque">
        <div class="gema-card-head"><span class="gema-h2">Por area</span><span class="gema-faint">al {{ fechaLarga(datos.hoy) }} — clic para ver el detalle</span></div>
        <div class="gema-cf-areas">
          <button v-for="a in datos.por_area" :key="a.area" class="gema-cf-area" type="button" @click="elegirArea(a.area)">
            <span class="gema-cf-area-nombre">{{ a.area }}</span>
            <span class="gema-cf-barra"><i :class="claseCumplimiento(a.cumplimiento)" :style="{ width: Math.min(100, a.cumplimiento || 0) + '%' }"></i></span>
            <span class="gema-num gema-cf-area-cifra">{{ n(a.real_hoy, 0) }} / {{ n(a.plan_hoy, 0) }}</span>
            <span class="gema-chip" :class="claseCumplimiento(a.cumplimiento)">{{ a.cumplimiento === null ? '—' : n(a.cumplimiento) + '%' }}</span>
          </button>
        </div>
      </section>

      <!-- Dia a dia: la tabla de la hoja FINALIZADAS -->
      <section class="gema-card gema-cf-bloque">
        <div class="gema-card-head">
          <span class="gema-h2">Dia a dia</span>
          <span class="gema-faint">paginas acumuladas por ciclo</span>
        </div>
        <div class="gema-table-scroll">
          <table class="gema-table gema-cf-tabla">
            <thead>
              <tr>
                <th rowspan="2" style="width: 96px">Fecha</th>
                <th :colspan="datos.ciclos.length + 1" class="is-centro">Plan</th>
                <th :colspan="datos.ciclos.length + 1" class="is-centro gema-cf-sep">Real</th>
                <th rowspan="2" class="is-num gema-cf-sep" style="width: 90px">% cumplido</th>
              </tr>
              <tr>
                <th v-for="c in datos.ciclos" :key="'hp' + c" class="is-num">{{ c }}</th>
                <th class="is-num">Total</th>
                <th v-for="(c, i) in datos.ciclos" :key="'hr' + c" class="is-num" :class="{ 'gema-cf-sep': i === 0 }">{{ c }}</th>
                <th class="is-num">Total</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="d in filasTabla" :key="d.fecha" :class="{ 'is-hoy': d.fecha === datos.hoy }">
                <td class="gema-num">{{ diaConNombre(d.fecha) }}</td>
                <td v-for="c in datos.ciclos" :key="'p' + c" class="is-num gema-faint">{{ n(d.plan[c], 0) }}</td>
                <td class="is-num"><b>{{ n(d.plan.total, 0) }}</b></td>
                <template v-if="d.real">
                  <td v-for="(c, i) in datos.ciclos" :key="'r' + c" class="is-num" :class="{ 'gema-cf-sep': i === 0 }">{{ n(d.real[c], 0) }}</td>
                  <td class="is-num"><b>{{ n(d.real.total, 0) }}</b></td>
                  <td class="is-num gema-cf-sep">
                    <span class="gema-chip" :class="claseCumplimiento(d.cumplimiento)">{{ d.cumplimiento === null ? '—' : n(d.cumplimiento) + '%' }}</span>
                  </td>
                </template>
                <td v-else :colspan="datos.ciclos.length + 2" class="gema-faint gema-cf-sep">todavia no llega</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Por libro, plegado: cuanto lleva cada libro en cada ciclo -->
      <section class="gema-card gema-cf-bloque">
        <div class="gema-card-head">
          <span class="gema-h2">Por libro</span>
          <span class="gema-faint">{{ datos.libros.length }} libro(s)</span>
          <div class="gema-spacer"></div>
          <button class="gema-btn is-sm is-quiet" type="button" @click="verLibros = !verLibros">{{ verLibros ? 'Ocultar' : 'Ver' }}</button>
        </div>
        <div v-if="verLibros" class="gema-table-scroll">
          <table class="gema-table">
            <thead>
              <tr>
                <th class="is-wrap">Libro</th>
                <th v-for="c in datos.ciclos" :key="'lc' + c" class="is-num" style="width: 120px">{{ c }} real / plan</th>
                <th class="is-num" style="width: 90px">% a hoy</th>
                <th style="width: 90px"></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="l in datos.libros" :key="l.libro_id">
                <td class="is-wrap">{{ l.libro }} <span v-if="!area" class="gema-faint">· {{ l.area }}</span></td>
                <td v-for="c in datos.ciclos" :key="'lv' + c" class="is-num gema-faint">
                  <template v-if="l.ciclos[c]">
                    <b :class="l.ciclos[c].real >= l.ciclos[c].plan_total ? 'gema-sem-verde' : ''">{{ n(l.ciclos[c].real, 0) }}</b> / {{ n(l.ciclos[c].plan_total, 0) }}
                  </template>
                  <span v-else>—</span>
                </td>
                <td class="is-num">
                  <span class="gema-chip" :class="claseCumplimiento(l.cumplimiento)">{{ l.cumplimiento === null ? 'no empieza' : n(l.cumplimiento) + '%' }}</span>
                </td>
                <td><span v-if="l.terminado" class="gema-chip is-verde">terminado</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
  </div>
</template>

<script>
import api from '@/services/gema/gemaApi'
import GemaBarrasMeta from './GemaBarrasMeta.vue'
import { hoyISO } from '@/services/gema/fechas'
import {
  TODO, mesesDe, mesInicial, indicesDelPeriodo, diaMes, fechaLarga, diaConNombre, numero, claseCumplimiento
} from '@/services/gema/periodos'

/**
 * Hoja "FINALIZADAS" del Excel: por fecha, cuantas paginas deberian estar
 * terminadas (plan acumulado) y cuantas lo estan (real acumulado), por
 * ciclo y en total, de un departamento — todas las areas o una. Arriba lo
 * que importa hoy; la grafica del mes; la tabla dia a dia; y por libro,
 * plegado.
 */
export default {
  name: 'GemaControlFinalizadas',

  components: { GemaBarrasMeta },

  props: {
    opciones: { type: Object, required: true }
  },

  data () {
    return {
      TODO,
      departamento: null,
      area: '',
      periodo: null,
      datos: null,
      cargando: false,
      verLibros: false
    }
  },

  computed: {
    r () {
      return this.datos ? this.datos.resumen : {}
    },

    nombreDepartamento () {
      const d = this.opciones.departamentos.find((x) => x.codigo === this.departamento)

      return d ? d.nombre : ''
    },

    fechas () {
      return this.datos ? this.datos.dias.map((d) => d.fecha) : []
    },

    meses () {
      return mesesDe(this.fechas)
    },

    nombrePeriodo () {
      if (this.periodo === TODO) return 'Todo el plan, por semana'
      const m = this.meses.find((x) => x.clave === this.periodo)

      return m ? m.nombre : ''
    },

    indices () {
      return indicesDelPeriodo(this.fechas, this.periodo)
    },

    grafica () {
      const dias = this.indices.map((i) => this.datos.dias[i])

      return {
        labels: dias.map((d) => diaMes(d.fecha)),
        real: dias.map((d) => (d.real ? d.real.total : null)),
        plan: dias.map((d) => d.plan.total),
        enCurso: dias.findIndex((d) => d.fecha === this.datos.hoy)
      }
    },

    filasTabla () {
      // En "todo el plan" la tabla tambien va por semana; dentro de un mes, dia por dia.
      return this.indices.map((i) => this.datos.dias[i])
    },

    extrasDetalle () {
      return this.datos.extras.por_categoria.map((c) => `${c.categoria}: ${numero(c.horas)} h`).join(' · ')
    }
  },

  watch: {
    opciones: {
      immediate: true,
      handler () {
        if (!this.departamento && this.opciones.departamentos.length) {
          // Como la hoja FINALIZADAS DIS: lo que de verdad termina una pagina es diseno.
          const diseno = this.opciones.departamentos.find((d) => d.codigo === 'diseno')
          this.departamento = (diseno || this.opciones.departamentos[0]).codigo
          this.cargar()
        }
      }
    }
  },

  methods: {
    n: numero,
    fechaLarga,
    diaConNombre,
    claseCumplimiento,

    elegirDepartamento (codigo) {
      this.departamento = codigo
      this.cargar()
    },

    elegirArea (a) {
      this.area = a
      this.cargar()
    },

    async cargar () {
      if (!this.departamento) return

      this.cargando = true

      try {
        const r = await api.get('planes/control/finalizadas', {
          departamento: this.departamento,
          area: this.area || undefined
        })
        this.datos = r.data

        const claves = mesesDe(this.fechas).map((m) => m.clave)
        if (!this.periodo || (this.periodo !== TODO && !claves.includes(this.periodo))) {
          this.periodo = mesInicial(this.fechas, this.datos.hoy || hoyISO())
        }
      } catch (e) {
        this.$vs.notify({ title: 'Error', text: e.message, color: 'danger' })
      } finally {
        this.cargando = false
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.gema-cf-toolbar { flex-wrap: wrap; gap: var(--gema-u2); }
.gema-cf-periodo { width: 200px; }
.gema-cf-bloque { margin-bottom: var(--gema-u3); }
.gema-cf-grafica { padding: var(--gema-u3); }

.gema-cf-tabla {
  th.is-centro { text-align: center; }
  .gema-cf-sep { border-left: 1px solid var(--gema-border); }
  tr.is-hoy td { background: var(--gema-surface-2); font-weight: 600; }
}

.gema-cf-areas {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: var(--gema-u2);
  padding: var(--gema-u3);
}

.gema-cf-area {
  display: grid;
  grid-template-columns: 1fr 90px auto auto;
  align-items: center;
  gap: var(--gema-u2);
  padding: var(--gema-u2) var(--gema-u3);
  border: 1px solid var(--gema-border);
  border-radius: var(--gema-radius);
  background: var(--gema-surface);
  color: var(--gema-text);
  font: inherit;
  text-align: left;
  cursor: pointer;

  &:hover { border-color: var(--gema-accent); }
}

.gema-cf-area-nombre { font-weight: 600; }
.gema-cf-area-cifra { font-size: var(--gema-fs-sm); color: var(--gema-text-2); }

.gema-cf-barra {
  display: block;
  height: 8px;
  border-radius: 4px;
  background: var(--gema-surface-2);
  overflow: hidden;

  i { display: block; height: 100%; }
  i.is-verde { background: var(--gema-chart-cumple); }
  i.is-rojo { background: var(--gema-chart-bajo); }
  i.is-gris { background: var(--gema-chart-neutro); }
}
</style>
