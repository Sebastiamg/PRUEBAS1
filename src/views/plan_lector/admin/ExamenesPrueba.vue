<template>
  <div class="pla plex">
    <!-- Contenido en su propio contenedor: vs-popup se muda al body y Vue no inserta nodos nuevos antes de él -->
    <div>
      <div class="pla-cabecera">
        <div class="plex-estados">
          <button v-for="e in estados" :key="e.clave" type="button" class="plex-estado" :class="[{ activo: estado === e.clave }, e.clave]" @click="estado = e.clave">
            {{ e.nombre }}<span class="plex-cuenta">{{ conteo[e.clave] }}</span>
          </button>
        </div>
        <div class="pla-acciones">
          <div class="plex-filtro">
            <v-select v-model="filtro" :options="opcionesFiltro" label="nombre" :reduce="o => o.id" :clearable="false" :searchable="opcionesFiltro.length > 8" />
          </div>
          <vs-button type="border" color="primary" icon-pack="feather" icon="icon-refresh-cw" @click="cargar">Actualizar</vs-button>
        </div>
      </div>

      <div v-if="cargando && !datos" class="pla-vacio">Cargando exámenes...</div>

      <template v-else-if="datos">
        <div v-if="!intentos.length" class="pla-vacio">
          <h4>Aún no hay exámenes</h4>
          <p>Cuando los estudiantes abran el enlace y rindan la prueba, aparecerán aquí.</p>
        </div>

        <template v-else>
          <div v-if="estado === 'por_calificar' && lista.length" class="plex-aviso">
            <i class="feather icon-edit"></i>
            <span>Abra cada examen y ponga el puntaje de las respuestas abiertas. La nota se recalcula sola.</span>
            <vs-button size="small" color="primary" class="ml-auto" @click="revisar(lista[0].id)">Empezar a calificar</vs-button>
          </div>

          <vs-table :data="lista" search max-items="25" pagination :no-data-text="textoVacio">
            <template slot="thead">
              <vs-th sort-key="apellidos">Estudiante</vs-th>
              <vs-th v-if="!filtro" sort-key="institucion">Institución</vs-th>
              <vs-th sort-key="nota">Nota</vs-th>
              <vs-th sort-key="correctas">Correctas</vs-th>
              <vs-th sort-key="orden_fecha">Tiempo y fecha</vs-th>
              <vs-th>Estado</vs-th>
              <vs-th>Acciones</vs-th>
            </template>
            <template slot-scope="{ data }">
              <vs-tr v-for="i in data" :key="i.id" :data="i">
                <vs-td :data="i.apellidos">
                  <div class="plex-estudiante"><a class="pla-link" @click="revisar(i.id)">{{ i.apellidos }} {{ i.nombres }}</a></div>
                </vs-td>
                <vs-td v-if="!filtro" :data="i.institucion">
                  <div class="plex-inst">
                    {{ corto(i.institucion) }}
                    <div v-if="i.curso" class="pla-gris pla-pequeno">{{ i.curso }}</div>
                  </div>
                </vs-td>
                <vs-td :data="i.nota">
                  <span v-if="i.estado === 'finalizado'" class="plex-nota" :class="Number(i.nota) >= notaAprobacion ? 'ok' : 'mal'">{{ numero(i.nota) }}</span>
                  <span v-else class="pla-gris">—</span>
                </vs-td>
                <vs-td :data="i.correctas">{{ i.estado === 'finalizado' ? i.correctas + ' / ' + totalCalificables : '—' }}</vs-td>
                <vs-td :data="i.orden_fecha">
                  <div class="plex-nowrap">{{ i.duracion_segundos ? duracion(i.duracion_segundos) : (i.estado === 'finalizado' ? '—' : 'En curso') }}</div>
                  <div class="pla-gris pla-pequeno plex-nowrap">{{ fecha(i.finalizado_at || i.iniciado_at) }}</div>
                </vs-td>
                <vs-td>
                  <span v-if="i.estado !== 'finalizado'" class="pla-badge pla-badge-azul">Resolviendo</span>
                  <span v-else-if="Number(i.pendientes_revision)" class="pla-badge pla-badge-ambar">Por calificar ({{ i.pendientes_revision }})</span>
                  <span v-else class="pla-badge" :class="Number(i.nota) >= notaAprobacion ? 'pla-badge-verde' : 'pla-badge-rojo'">{{ Number(i.nota) >= notaAprobacion ? 'Aprobado' : 'No aprobado' }}</span>
                </vs-td>
                <vs-td>
                  <div class="plex-acciones">
                    <vs-button v-if="i.estado === 'finalizado' && Number(i.pendientes_revision)" size="small" color="primary" @click="revisar(i.id)">Calificar</vs-button>
                    <vs-button v-else size="small" type="border" color="primary" @click="revisar(i.id)">Ver</vs-button>
                    <menu-acciones-pl :acciones="accionesIntento(i)" @accion="ejecutar($event, i)" />
                  </div>
                </vs-td>
              </vs-tr>
            </template>
          </vs-table>
        </template>
      </template>
    </div>

    <vs-popup class="pla-popup-ancho" :title="tituloRevision" :active.sync="popupRevision">
      <div v-if="popupRevision && revisionId">
        <revision-intento :key="revisionId" :intento-id="revisionId" @cambio="hubieronCambios = true" />
        <div v-if="pendientesOrden.length" class="pla-pie">
          <span class="pla-gris pla-pequeno plex-pie-texto">{{ restantes }}</span>
          <vs-button type="border" color="primary" @click="popupRevision = false">Cerrar</vs-button>
          <vs-button v-if="siguiente" color="primary" icon-pack="feather" icon="icon-arrow-right" icon-after @click="revisar(siguiente.id)">Siguiente por calificar</vs-button>
        </div>
      </div>
    </vs-popup>
  </div>
</template>

<script>
import vSelect from 'vue-select'
import 'vue-select/dist/vue-select.css'
import MenuAccionesPl from './MenuAccionesPl.vue'
import RevisionIntento from './RevisionIntento.vue'
import { numero, fecha, duracion } from '../planLector'
import './planLectorAdmin.css'

const vSelectPl = { extends: vSelect, props: { appendToBody: { type: Boolean, default: true } } }

export default {
  name: 'ExamenesPrueba',
  components: { 'v-select': vSelectPl, MenuAccionesPl, RevisionIntento },
  props: {
    pruebaId: { type: [Number, String], required: true },
    version: { type: Number, default: 0 },
    estadoInicial: { type: String, default: 'todos' }
  },
  data () {
    return {
      datos: null,
      cargando: false,
      filtro: null,
      estado: this.estadoInicial,
      popupRevision: false,
      revisionId: null,
      hubieronCambios: false
    }
  },
  computed: {
    opcionesFiltro () {
      const aps = (this.datos && this.datos.aplicaciones) || []
      return [{ id: null, nombre: 'Todas las instituciones' }].concat(aps.map(a => ({
        id: Number(a.id),
        nombre: (a.institucion || 'Institución #' + a.institucion_id) + (a.curso ? ' · ' + a.curso : '')
      })))
    },
    intentos () {
      return ((this.datos && this.datos.intentos) || []).map(i => Object.assign({}, i, {
        orden_fecha: i.finalizado_at || i.iniciado_at || ''
      }))
    },
    grupos () {
      const g = { todos: [], por_calificar: [], calificados: [], en_curso: [] }
      this.intentos.forEach(i => {
        g.todos.push(i)
        if (i.estado !== 'finalizado') g.en_curso.push(i)
        else if (Number(i.pendientes_revision) > 0) g.por_calificar.push(i)
        else g.calificados.push(i)
      })
      // Primero lo que falta calificar, luego lo más reciente
      const peso = i => (i.estado !== 'finalizado' ? 1 : Number(i.pendientes_revision) > 0 ? 0 : 2)
      Object.keys(g).forEach(k => g[k].sort((a, b) => peso(a) - peso(b) || String(b.orden_fecha).localeCompare(String(a.orden_fecha))))
      g.por_calificar.sort((a, b) => String(a.orden_fecha).localeCompare(String(b.orden_fecha)))
      return g
    },
    conteo () {
      const c = {}
      Object.keys(this.grupos).forEach(k => { c[k] = this.grupos[k].length })
      return c
    },
    estados () {
      return [
        { clave: 'todos', nombre: 'Todos' },
        { clave: 'por_calificar', nombre: 'Por calificar' },
        { clave: 'calificados', nombre: 'Calificados' },
        { clave: 'en_curso', nombre: 'Resolviendo' }
      ]
    },
    lista () { return this.grupos[this.estado] || [] },
    textoVacio () {
      return {
        todos: 'Sin exámenes',
        por_calificar: 'No hay exámenes por calificar',
        calificados: 'Todavía no hay exámenes calificados',
        en_curso: 'Nadie está resolviendo la prueba ahora'
      }[this.estado]
    },
    notaAprobacion () { return this.datos ? Number(this.datos.prueba.nota_aprobacion) : 7 },
    totalCalificables () { return ((this.datos && this.datos.preguntas) || []).filter(p => p.puntaje > 0).length },
    pendientesOrden () { return this.grupos.por_calificar },
    siguiente () {
      const lista = this.pendientesOrden
      const k = lista.findIndex(i => i.id === this.revisionId)
      const otros = lista.filter((_, j) => j !== k)
      return otros[k < 0 ? 0 : k] || otros[0] || null
    },
    restantes () {
      const n = this.pendientesOrden.filter(i => i.id !== this.revisionId).length
      return n ? 'Quedan ' + n + (n === 1 ? ' examen' : ' exámenes') + ' por calificar' : 'Este es el último por calificar'
    },
    tituloRevision () {
      const i = this.intentos.find(x => x.id === this.revisionId)
      return i ? 'Examen de ' + i.apellidos + ' ' + i.nombres : 'Examen'
    }
  },
  watch: {
    filtro () { this.cargar() },
    version () { this.cargar() },
    estadoInicial (v) { if (v) this.estado = v },
    popupRevision (abierto) {
      if (!abierto && this.hubieronCambios) {
        this.hubieronCambios = false
        this.cargar()
        this.$emit('cambio')
      }
    }
  },
  mounted () {
    this.cargar()
  },
  methods: {
    numero,
    fecha,
    duracion,
    corto (t) { return String(t || 'Institución').replace(/^unidad educativa\s+/i, 'U. E. ') },
    async cargar () {
      this.cargando = true
      try {
        const { data } = await this.$http.get(this.$server_url + 'plan-lector/pruebas/' + this.pruebaId + '/resultados', {
          params: { aplicacion_id: this.filtro || undefined }
        })
        if (data.status !== 1) throw new Error(data.message)
        this.datos = data
        this.$emit('conteo', (data.intentos || []).filter(i => i.estado === 'finalizado' && Number(i.pendientes_revision) > 0).length)
      } catch (e) {
        this.$vs.notify({ color: 'danger', title: 'Error', text: 'No se pudieron cargar los exámenes' })
      } finally {
        this.cargando = false
      }
    },
    revisar (id) {
      this.revisionId = id
      this.popupRevision = true
    },
    accionesIntento (i) {
      return [
        { clave: 'ver', texto: 'Ver respuestas', icono: 'icon-eye' },
        { clave: 'cerrar', texto: 'Cerrar y calificar', icono: 'icon-check-square', deshabilitada: i.estado === 'finalizado' },
        { clave: 'eliminar', texto: 'Eliminar intento', icono: 'icon-trash-2', peligro: true }
      ]
    },
    ejecutar (accion, i) {
      if (accion === 'ver') this.revisar(i.id)
      if (accion === 'cerrar') this.cerrarIntento(i)
      if (accion === 'eliminar') this.eliminarIntento(i)
    },
    cerrarIntento (i) {
      this.$vs.dialog({
        type: 'confirm',
        color: 'primary',
        title: 'Cerrar intento',
        text: `${i.apellidos} ${i.nombres} no ha enviado la prueba. ¿Cerrarla y calificar con lo que alcanzó a guardar?`,
        acceptText: 'Cerrar y calificar',
        cancelText: 'Cancelar',
        accept: async () => {
          try {
            const { data } = await this.$http.post(this.$server_url + 'plan-lector/intentos/' + i.id + '/finalizar')
            this.$vs.notify({ color: data.status === 1 ? 'success' : 'warning', title: data.status === 1 ? 'Listo' : 'Atención', text: data.message })
            if (data.status === 1) { this.cargar(); this.$emit('cambio') }
          } catch (e) {
            this.$vs.notify({ color: 'danger', title: 'Error', text: 'No hay conexión con el servidor' })
          }
        }
      })
    },
    eliminarIntento (i) {
      this.$vs.dialog({
        type: 'confirm',
        color: 'danger',
        title: 'Eliminar intento',
        text: `¿Eliminar el intento de ${i.apellidos} ${i.nombres}? Se borran sus respuestas y podrá rendir la prueba de nuevo con el mismo nombre.`,
        acceptText: 'Eliminar',
        cancelText: 'Cancelar',
        accept: async () => {
          try {
            const { data } = await this.$http.delete(this.$server_url + 'plan-lector/intentos/' + i.id)
            this.$vs.notify({ color: data.status === 1 ? 'success' : 'danger', title: data.status === 1 ? 'Eliminado' : 'Error', text: data.message })
            if (data.status === 1) { this.cargar(); this.$emit('cambio') }
          } catch (e) {
            this.$vs.notify({ color: 'danger', title: 'Error', text: 'No hay conexión con el servidor' })
          }
        }
      })
    }
  }
}
</script>

<style>
.plex-estados { display: flex; flex-wrap: wrap; gap: 6px; }
.plex-estado { display: inline-flex; align-items: center; gap: 8px; border: 1px solid #dde3ea; background: #fff; color: #334155; border-radius: 6px; padding: 7px 12px; font-size: 13px; font-weight: 600; font-family: inherit; cursor: pointer; }
.plex-estado:hover { border-color: #046ae7; color: #046ae7; }
.plex-estado.activo { border-color: #046ae7; background: #046ae7; color: #fff; }
.plex-cuenta { min-width: 20px; padding: 1px 6px; border-radius: 10px; background: #f1f5f9; color: #475569; font-size: 11px; text-align: center; }
.plex-estado.activo .plex-cuenta { background: rgba(255, 255, 255, .22); color: #fff; }
.plex-estado.por_calificar:not(.activo) .plex-cuenta { background: #fff4e5; color: #9a5b00; }
.plex-filtro { min-width: 280px; }
.plex-aviso { display: flex; align-items: center; gap: 10px; border: 1px solid #f7dfa4; background: #fffbf0; color: #7a4a00; border-radius: 8px; padding: 10px 14px; margin-bottom: 12px; font-size: 13px; flex-wrap: wrap; }
.plex-estudiante { min-width: 170px; }
.plex-inst { min-width: 170px; max-width: 260px; }
.plex-nowrap { white-space: nowrap; }
.plex-nota { font-weight: 700; font-variant-numeric: tabular-nums; }
.plex-nota.ok { color: #1f7a4a; }
.plex-nota.mal { color: #c62828; }
.plex-acciones { display: flex; align-items: center; gap: 6px; }
.plex-pie-texto { margin-right: auto; align-self: center; }
@media (max-width: 700px) {
  .plex-filtro { min-width: 0; width: 100%; }
}
</style>
