<template>
  <div>
    <div class="gema-toolbar gema-cc-toolbar">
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

      <select v-model="area" class="gema-select gema-cc-filtro" @change="cargar">
        <option value="">Toda area</option>
        <option v-for="a in opciones.areas" :key="a" :value="a">{{ a }}</option>
      </select>

      <select v-model="orden" class="gema-select gema-cc-filtro">
        <option value="nombre">Por nombre</option>
        <option value="peor">Menor cumplimiento primero</option>
      </select>

      <div class="gema-spacer"></div>

      <select v-model="periodo" class="gema-select gema-cc-periodo">
        <option v-for="m in meses" :key="m.clave" :value="m.clave">{{ m.nombre }}</option>
        <option :value="TODO">Todo el plan (por semana)</option>
      </select>
      <button class="gema-btn is-sm" type="button" :disabled="cargando" @click="cargar">Actualizar</button>
    </div>

    <div v-if="cargando && !datos" class="gema-card gema-empty">Armando las graficas...</div>

    <div v-else-if="!datos || !datos.personas.length" class="gema-card gema-empty">
      <div class="gema-empty-title">Sin colaboradores</div>
      Asigne el equipo de {{ nombreDepartamento }} en el plan de produccion (Equipo por area).
    </div>

    <template v-else>
      <div class="gema-cc-leyenda">
        <span><i class="gema-cc-cuadro is-cumple"></i>Real acumulado que cumple</span>
        <span><i class="gema-cc-cuadro is-bajo"></i>Real acumulado por debajo</span>
        <span><i class="gema-cc-linea"></i>Plan acumulado (baja con las horas de extras)</span>
        <span class="gema-faint">{{ nombrePeriodo }} · al {{ fechaLarga(datos.hoy) }}</span>
      </div>

      <div class="gema-cc-grilla">
        <section v-for="p in personasOrdenadas" :key="p.idusuario" class="gema-card gema-cc-persona">
          <header class="gema-cc-cabeza">
            <div class="gema-cc-quien">
              <span class="gema-cc-nombre">{{ p.nombre }}</span>
              <span class="gema-faint gema-cc-areas">{{ p.areas.join(' · ') || 'sin area' }}</span>
            </div>
            <span class="gema-chip" :class="claseCumplimiento(p.cumplimiento)">{{ p.cumplimiento === null ? 'sin plan' : n(p.cumplimiento) + '%' }}</span>
          </header>

          <div class="gema-cc-cifras">
            <span>Lleva <b class="gema-num">{{ n(p.real_hoy, 0) }}</b> de <b class="gema-num">{{ n(p.plan_hoy, 0) }}</b></span>
            <span v-if="p.horas_extra > 0" class="gema-chip is-ambar" title="Horas registradas en extras (estilo, psicopedagogia, empaquetado...)">{{ n(p.horas_extra) }} h en extras</span>
          </div>

          <gema-barras-meta
            :labels="labels"
            :valores="serie(p).real"
            :metas="serie(p).meta"
            :en-curso="enCurso"
            nombre-valor="Real"
            nombre-meta="Plan"
            :decimales="0"
            :altura="170"
            :tabla="false"
            :leyenda="false"
            :etiquetas="false"
          />

          <div class="gema-cc-pie">
            <button class="gema-btn is-sm is-quiet" type="button" @click="$emit('ver-registro', p.idusuario)">Ver su registro diario →</button>
          </div>
        </section>
      </div>
    </template>
  </div>
</template>

<script>
import api from '@/services/gema/gemaApi'
import GemaBarrasMeta from './GemaBarrasMeta.vue'
import { hoyISO } from '@/services/gema/fechas'
import { TODO, mesesDe, mesInicial, indicesDelPeriodo, diaMes, fechaLarga, numero, claseCumplimiento } from '@/services/gema/periodos'

/**
 * Hoja "GRAF" del Excel: una grafica por colaborador — barras = lo que lleva
 * acumulado, linea = lo que deberia llevar. Cada registro que hace la persona
 * (o que el lider le devuelve) mueve su barra. La meta ya viene ajustada por
 * sus horas de extras: un dia de estilo o psicopedagogia no le cuenta en contra.
 */
export default {
  name: 'GemaControlColaboradores',

  components: { GemaBarrasMeta },

  props: {
    opciones: { type: Object, required: true }
  },

  data () {
    return {
      TODO,
      departamento: null,
      area: '',
      orden: 'nombre',
      periodo: null,
      datos: null,
      cargando: false
    }
  },

  computed: {
    nombreDepartamento () {
      const d = this.opciones.departamentos.find((x) => x.codigo === this.departamento)

      return d ? d.nombre : ''
    },

    fechas () {
      return this.datos ? this.datos.fechas : []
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

    labels () {
      return this.indices.map((i) => diaMes(this.fechas[i]))
    },

    enCurso () {
      return this.indices.findIndex((i) => this.fechas[i] === this.datos.hoy)
    },

    /** Acumulados de cada persona desde el inicio del plan (no desde el periodo). */
    acumulados () {
      const out = {}

      this.datos.personas.forEach((p) => {
        let meta = 0
        let real = 0
        const m = []
        const r = []

        p.meta.forEach((v, i) => {
          meta += v
          m.push(Math.round(meta * 100) / 100)
          if (p.real[i] === null) {
            r.push(null)
          } else {
            real += p.real[i]
            r.push(Math.round(real * 100) / 100)
          }
        })

        out[p.idusuario] = { meta: m, real: r }
      })

      return out
    },

    personasOrdenadas () {
      const lista = this.datos.personas.slice()

      if (this.orden === 'peor') {
        lista.sort((a, b) => (a.cumplimiento === null ? 999 : a.cumplimiento) - (b.cumplimiento === null ? 999 : b.cumplimiento))
      }

      return lista
    }
  },

  watch: {
    opciones: {
      immediate: true,
      handler () {
        if (!this.departamento && this.opciones.departamentos.length) {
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
    claseCumplimiento,

    serie (p) {
      const a = this.acumulados[p.idusuario]

      return {
        meta: this.indices.map((i) => a.meta[i]),
        real: this.indices.map((i) => a.real[i])
      }
    },

    elegirDepartamento (codigo) {
      this.departamento = codigo
      this.cargar()
    },

    async cargar () {
      if (!this.departamento) return

      this.cargando = true

      try {
        const r = await api.get('planes/control/colaboradores', {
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
.gema-cc-toolbar { flex-wrap: wrap; gap: var(--gema-u2); }
.gema-cc-filtro { width: 190px; }
.gema-cc-periodo { width: 200px; }

.gema-cc-leyenda {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--gema-u3);
  margin-bottom: var(--gema-u2);
  font-size: var(--gema-fs-xs);
  color: var(--gema-text-2);

  span { display: inline-flex; align-items: center; gap: 6px; }
}

.gema-cc-cuadro {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 2px;
  &.is-cumple { background: var(--gema-chart-cumple); }
  &.is-bajo { background: var(--gema-chart-bajo); }
}

.gema-cc-linea { display: inline-block; width: 16px; height: 2px; background: var(--gema-chart-meta); }

.gema-cc-grilla {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
  gap: var(--gema-u3);
}

.gema-cc-persona { padding: var(--gema-u3); display: flex; flex-direction: column; gap: var(--gema-u2); }
.gema-cc-cabeza { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--gema-u2); }
.gema-cc-quien { display: flex; flex-direction: column; min-width: 0; }
.gema-cc-nombre { font-weight: 600; }
.gema-cc-areas { font-size: var(--gema-fs-xs); }
.gema-cc-cifras { display: flex; align-items: center; justify-content: space-between; gap: var(--gema-u2); font-size: var(--gema-fs-sm); color: var(--gema-text-2); }
.gema-cc-pie { display: flex; justify-content: flex-end; }
</style>
