<template>
  <div>
    <div class="gema-toolbar">
      <input v-model="desde" class="gema-input gema-res-fecha" type="date" @change="cargar" />
      <span class="gema-faint">a</span>
      <input v-model="hasta" class="gema-input gema-res-fecha" type="date" @change="cargar" />
      <div class="gema-spacer"></div>
      <span class="gema-faint gema-res-nota">
        Actividad = fila de la hoja (una fila con rango cuenta una vez) o registro suelto. Las devueltas no suman.
      </span>
    </div>

    <div class="gema-tiles">
      <div class="gema-tile"><div class="gema-tile-label">Colaboradores</div><div class="gema-tile-value">{{ colaboradores.length }}</div></div>
      <div class="gema-tile"><div class="gema-tile-label">Actividades</div><div class="gema-tile-value">{{ totales.actividades || 0 }}</div></div>
      <div class="gema-tile"><div class="gema-tile-label">Paginas</div><div class="gema-tile-value">{{ totales.paginas || 0 }}</div></div>
      <div class="gema-tile"><div class="gema-tile-label">Horas</div><div class="gema-tile-value">{{ num(totales.horas) }}</div></div>
      <div class="gema-tile" :class="{ 'is-alerta': totales.devueltas > 0 }">
        <div class="gema-tile-label">Devueltas</div>
        <div class="gema-tile-value">{{ totales.devueltas || 0 }}</div>
        <div class="gema-tile-note">{{ totales.actividades_devueltas || 0 }} actividades</div>
      </div>
    </div>

    <div class="gema-compacta">
      <gema-tabla
        :columnas="columnas"
        :filas="colaboradores"
        :cargando="cargando"
        texto-vacio="Nadie registro actividades en ese rango"
      >
        <template #default="{ filas }">
          <tr v-for="c in filas" :key="c.idusuario">
            <td>{{ c.nombre }}</td>
            <td class="gema-faint">{{ c.unidad }}</td>
            <td class="is-num">{{ c.paginas }}</td>
            <td class="is-num"><b>{{ c.actividades }}</b></td>
            <td class="is-num">{{ num(c.horas) }}</td>
            <td class="is-num">{{ c.pendientes }}</td>
            <td class="is-num">{{ c.validadas }}</td>
            <td class="is-num">
              <span v-if="c.devueltas" class="gema-chip is-rojo">{{ c.devueltas }}</span>
              <span v-else class="gema-faint">0</span>
            </td>
            <td class="is-actions">
              <button class="gema-btn is-sm" type="button" @click="abrir(c)">Ver</button>
            </td>
          </tr>
        </template>
      </gema-tabla>
    </div>

    <!-- ===================== DETALLE DE UNA PERSONA ===================== -->
    <gema-panel
      :abierto="!!persona"
      :titulo="persona ? persona.nombre : ''"
      :subtitulo="persona ? (fmt(desde) + ' a ' + fmt(hasta)) : ''"
      modo="modal"
      tamano="xl"
      @cerrar="persona = null"
    >
      <template v-if="persona">
        <p class="gema-res-resumen">
          <b>{{ persona.actividades }}</b> actividades en <b>{{ persona.paginas }}</b> paginas ·
          {{ num(persona.horas) }} h · {{ persona.pendientes }} pendientes · {{ persona.validadas }} validadas ·
          {{ persona.devueltas }} devueltas
        </p>

        <h3 class="gema-h2 gema-res-sub">Por dia</h3>
        <div class="gema-table-wrap gema-res-tabla gema-res-dias">
          <table class="gema-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th class="is-num">Paginas</th>
                <th class="is-num">Actividades</th>
                <th class="is-num">Horas</th>
                <th class="is-num">Pend.</th>
                <th class="is-num">Valid.</th>
                <th class="is-num">Devueltas</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="d in persona.dias" :key="d.fecha">
                <td class="gema-num">{{ fmt(d.fecha) }}</td>
                <td class="is-num">{{ d.paginas }}</td>
                <td class="is-num"><b>{{ d.actividades }}</b></td>
                <td class="is-num">{{ num(d.horas) }}</td>
                <td class="is-num">{{ d.pendientes }}</td>
                <td class="is-num">{{ d.validadas }}</td>
                <td class="is-num">{{ d.devueltas }}<span v-if="d.actividades_devueltas" class="gema-faint"> ({{ d.actividades_devueltas }} act.)</span></td>
              </tr>
            </tbody>
          </table>
        </div>

        <h3 class="gema-h2 gema-res-sub">Registros</h3>
        <div v-if="cargandoRegistros" class="gema-faint">Cargando...</div>
        <div v-else-if="registros.length" class="gema-table-wrap gema-res-tabla">
          <table class="gema-table">
            <thead>
              <tr>
                <th style="width: 96px">Fecha</th>
                <th style="width: 170px">Categoria</th>
                <th>Actividad</th>
                <th class="is-num" style="width: 70px">Horas</th>
                <th style="width: 96px">Estado</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="a in registros" :key="a.actividad_id">
                <td class="gema-num">{{ fmt(a.fecha) }}</td>
                <td>
                  <span class="gema-chip" :style="a.categoria ? { color: a.categoria.color } : null">{{ a.categoria ? a.categoria.nombre : '—' }}</span>
                </td>
                <td class="is-wrap">
                  {{ a.titulo }}
                  <button v-if="a.detalles_count" class="gema-btn is-sm is-quiet" type="button" @click="detalleDe = a">
                    {{ a.detalles_count }} {{ a.detalles_count === 1 ? 'actividad' : 'actividades' }} · ver
                  </button>
                </td>
                <td class="is-num">{{ a.horas === null ? '—' : num(a.horas) }}</td>
                <td><span class="gema-chip" :class="claseEstado(a.estado)">{{ textoEstado(a.estado) }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else class="gema-faint">Sin registros en ese rango.</p>
      </template>

      <template #pie>
        <button class="gema-btn" type="button" @click="persona = null">Cerrar</button>
      </template>
    </gema-panel>

    <gema-detalle-pagina :actividad="detalleDe" @cerrar="detalleDe = null" />
  </div>
</template>

<script>
import api from '@/services/gema/gemaApi'
import GemaTabla from './GemaTabla.vue'
import GemaPanel from './GemaPanel.vue'
import GemaDetallePagina from './GemaDetallePagina.vue'
import { hoyISO, primerDiaMes } from '@/services/gema/fechas'

/**
 * Cuantas actividades entrego cada colaborador (vista del jefe): total por persona en un
 * rango y, al abrir una, el desglose por dia y por registro con el detalle de cada pagina.
 */
export default {
  name: 'GemaResumenColaboradores',

  components: { GemaTabla, GemaPanel, GemaDetallePagina },

  data () {
    const hoy = hoyISO()

    return {
      desde: primerDiaMes(hoy),
      hasta: hoy,
      cargando: true,
      colaboradores: [],
      totales: {},
      persona: null,
      registros: [],
      cargandoRegistros: false,
      detalleDe: null,
      columnas: [
        { clave: 'nombre', titulo: 'Colaborador' },
        { clave: 'unidad', titulo: 'Und.', ancho: '64px' },
        { clave: 'paginas', titulo: 'Paginas', numerica: true, ancho: '84px' },
        { clave: 'actividades', titulo: 'Actividades', numerica: true, ancho: '104px' },
        { clave: 'horas', titulo: 'Horas', numerica: true, ancho: '80px' },
        { clave: 'pendientes', titulo: 'Pend.', numerica: true, ancho: '74px' },
        { clave: 'validadas', titulo: 'Valid.', numerica: true, ancho: '74px' },
        { clave: 'devueltas', titulo: 'Devueltas', numerica: true, ancho: '96px' },
        { clave: 'acciones', titulo: '', acciones: true, ordenable: false }
      ]
    }
  },

  created () {
    this.cargar()
  },

  methods: {
    async cargar () {
      this.cargando = true

      try {
        const r = await api.get('actividades/resumen-equipo', { desde: this.desde, hasta: this.hasta })
        this.colaboradores = r.data.colaboradores || []
        this.totales = r.data.totales || {}
      } catch (e) {
        this.$vs.notify({ title: 'Error', text: e.message, color: 'danger' })
      } finally {
        this.cargando = false
      }
    },

    async abrir (c) {
      this.persona = c
      this.registros = []
      this.cargandoRegistros = true

      try {
        const r = await api.get('actividades/equipo', { idusuario: c.idusuario, desde: this.desde, hasta: this.hasta })
        this.registros = r.data
      } catch (e) {
        this.$vs.notify({ title: 'Error', text: e.message, color: 'danger' })
      } finally {
        this.cargandoRegistros = false
      }
    },

    num (v) {
      return (Number(v) || 0).toLocaleString('es-EC', { maximumFractionDigits: 2 })
    },

    fmt (fecha) {
      return String(fecha || '').slice(0, 10).split('-').reverse().join('/')
    },

    textoEstado (estado) {
      return { pendiente: 'Pendiente', en_revision: 'En revision', validada: 'Validada', rechazada: 'Devuelta' }[estado] || estado
    },

    claseEstado (estado) {
      return { en_revision: 'is-accent', validada: 'is-verde', rechazada: 'is-rojo' }[estado] || ''
    }
  }
}
</script>

<style lang="scss" scoped>
.gema-res-fecha { width: 132px; }
.gema-res-nota { font-size: var(--gema-fs-xs); max-width: 520px; }
.gema-res-resumen { margin: 0 0 var(--gema-u3); font-size: var(--gema-fs-sm); }
.gema-res-sub { margin: var(--gema-u3) 0 var(--gema-u2); }
.gema-res-tabla { flex: none; overflow: auto; max-height: 340px; }
.gema-res-dias { max-height: 230px; }
</style>
