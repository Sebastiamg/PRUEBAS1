<template>
  <gema-panel
    :abierto="!!actividad"
    :titulo="actividad ? actividad.titulo : ''"
    :subtitulo="subtitulo"
    modo="modal"
    tamano="lg"
    @cerrar="$emit('cerrar')"
  >
    <div v-if="cargando" class="gema-faint">Cargando...</div>

    <template v-else-if="filas.length">
      <p class="gema-det-resumen">
        <b>{{ filas.length }}</b> {{ filas.length === 1 ? 'actividad' : 'actividades' }} en esta pagina
        <span v-for="(n, tipo) in porTipo" :key="tipo" class="gema-chip gema-det-tipo">{{ tipo }} · {{ n }}</span>
      </p>

      <div class="gema-table-wrap">
        <table class="gema-table">
          <thead>
            <tr>
              <th style="width: 40px" class="is-num">#</th>
              <th style="width: 120px">Tipo</th>
              <th style="width: 170px">Unidad / tema</th>
              <th>Actividad</th>
              <th>Descripcion</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(f, i) in filas" :key="f.detalle_id">
              <td class="is-num gema-faint">{{ i + 1 }}</td>
              <td>{{ f.tipo || '—' }}</td>
              <td class="is-wrap">
                <span v-if="f.unidad">U{{ f.unidad }}</span>
                <span v-if="f.unidad && f.tema"> · </span>
                <span>{{ f.tema }}</span>
                <span v-if="!f.unidad && !f.tema" class="gema-faint">—</span>
              </td>
              <td class="is-wrap">
                {{ f.actividad || '—' }}
                <span
                  v-if="esRango(f)"
                  class="gema-chip is-sm gema-det-rango"
                  title="Esta fila de la hoja cubria varias paginas y se cuenta en cada una"
                >hoja: pag. {{ f.pagina_origen }}</span>
              </td>
              <td class="is-wrap gema-faint">{{ f.descripcion || '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <p v-else class="gema-faint">
      Esta pagina no tiene detalle guardado (se registro antes de que existiera, o a mano).
      Si vuelve a pegar su hoja en «Importar de la hoja», se completa sin duplicar la pagina.
    </p>

    <template #pie>
      <button class="gema-btn" type="button" @click="$emit('cerrar')">Cerrar</button>
    </template>
  </gema-panel>
</template>

<script>
import api from '@/services/gema/gemaApi'
import GemaPanel from './GemaPanel.vue'

/**
 * Detalle de una pagina importada de la hoja de registro: cuantas actividades
 * tuvo y cuales. La pagina sigue siendo UN registro (cantidad 1); esto es lo que
 * abre el jefe (o su dueno) para ver lo que hay dentro.
 */
export default {
  name: 'GemaDetallePagina',

  components: { GemaPanel },

  props: {
    /** Actividad (registro de la pagina) a mostrar; null = cerrado. */
    actividad: { type: Object, default: null }
  },

  data () {
    return { cargando: false, filas: [], porTipo: {} }
  },

  computed: {
    subtitulo () {
      const a = this.actividad

      if (!a) return ''

      const fecha = String(a.fecha || '').slice(0, 10).split('-').reverse().join('/')

      return [fecha, a.usuario ? `${a.usuario.nombres} ${a.usuario.apellidos}` : ''].filter(Boolean).join(' · ')
    }
  },

  watch: {
    actividad: {
      immediate: true,
      handler (a) {
        if (a) this.cargar(a.actividad_id)
      }
    }
  },

  methods: {
    async cargar (id) {
      this.cargando = true
      this.filas = []
      this.porTipo = {}

      try {
        const r = await api.get(`actividades/${id}/detalle`)

        // Si cerraron o abrieron otra mientras cargaba, no se pisa.
        if (!this.actividad || this.actividad.actividad_id !== id) return

        this.filas = r.data || []
        this.porTipo = r.por_tipo || {}
      } catch (e) {
        this.$vs.notify({ title: 'Error', text: e.message, color: 'danger' })
      } finally {
        this.cargando = false
      }
    },

    /** La celda de la hoja decia un rango («204-205»): la fila cuenta en cada pagina que cubre. */
    esRango (f) {
      return /\d\s*([-–—,;/&]|\sy\s)\s*\d/i.test(String(f.pagina_origen || ''))
    }
  }
}
</script>

<style lang="scss" scoped>
.gema-det-resumen { margin: 0 0 var(--gema-u3); font-size: var(--gema-fs-sm); }
.gema-det-tipo { margin-left: var(--gema-u2); }
.gema-det-rango { margin-left: var(--gema-u2); }
</style>
