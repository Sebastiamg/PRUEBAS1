<template>
  <div>
    <div class="mnt-barra-sup">
      <input v-model="buscarTexto" class="mnt-ctl mnt-buscar" placeholder="Buscar institución o mentor">
      <span class="mnt-espacio" />
      <button class="mnt-btn" @click="nuevo">＋ Nuevo expediente</button>
    </div>

    <section class="mnt-panel">
      <div class="mnt-tabla">
        <table>
          <thead><tr><th>Institución</th><th>Periodo</th><th>Mentor</th><th>Asesor comercial</th><th>Valor de compra</th><th>Visitas</th><th>Estado</th></tr></thead>
          <tbody>
            <tr v-for="e in lista" :key="e.id" class="clic" @click="editar(e)">
              <td><b>{{ e.institucion }}</b></td>
              <td>{{ e.periodo || 'Todos' }}</td>
              <td>{{ e.mentor }}</td>
              <td>{{ e.asesor || '—' }}</td>
              <td>{{ dinero(e.valor_compra) }}</td>
              <td>{{ hechas(e.id) }} / {{ e.meta_sesiones }}</td>
              <td><span class="mnt-pill is-blue">{{ e.estado }}</span></td>
            </tr>
          </tbody>
        </table>
        <div v-if="!lista.length" class="mnt-vacio">
          {{ datos.expedientes.length ? 'Ningún expediente coincide con la búsqueda.' : 'Aún no hay expedientes. Crea el primero con “Nuevo expediente”.' }}
        </div>
      </div>
    </section>

    <div>
      <mentor-drawer v-if="form" :titulo="form.id ? 'Editar expediente' : 'Nuevo expediente'" :guardando="guardando" @cerrar="form = null" @guardar="guardar">
        <div class="mnt-formgrid dos">
          <div class="mnt-campo mnt-ancho">
            Institución de Prolipa
            <p v-if="form.id" style="margin: 0; font-size: 15px; color: #1e293b"><b>{{ form.institucion }}</b></p>
            <template v-else>
              <v-select
                v-model="elegida" placeholder="Escribe el nombre de la institución"
                :options="opciones" label="nombre" :filterable="false" @search="buscar"
              >
                <template #no-options>Escribe al menos 2 letras para buscar</template>
              </v-select>
              <small v-if="elegida">Asesor comercial: {{ elegida.asesor || 'Sin asesor' }}</small>
            </template>
          </div>

          <label class="mnt-campo mnt-ancho">Periodo (define el valor de compra)
            <select v-model="form.periodo_id">
              <option :value="null">Todos los periodos</option>
              <option v-for="p in datos.periodos" :key="p.id" :value="p.id">{{ p.nombre }}</option>
            </select>
          </label>

          <div class="mnt-seccion">Acompañamiento</div>
          <label class="mnt-campo">Mentor académico<input v-model="form.mentor" required></label>
          <label class="mnt-campo">Meta de sesiones<input v-model.number="form.meta_sesiones" type="number" min="1" required></label>
          <label class="mnt-campo">Fecha de apertura<input v-model="form.apertura" type="date"></label>
          <label class="mnt-campo">Estado
            <select v-model="form.estado"><option>Activo</option><option>En cierre</option><option>Cerrado</option></select>
          </label>

          <div class="mnt-seccion">Contacto en la institución</div>
          <label class="mnt-campo">Contraparte<input v-model="form.contacto"></label>
          <label class="mnt-campo">Correo / teléfono<input v-model="form.telefono"></label>
          <label class="mnt-campo mnt-ancho">Sede / campus<input v-model="form.sede"></label>

          <div class="mnt-seccion">Diagnóstico</div>
          <label class="mnt-campo mnt-ancho">Necesidades identificadas<textarea v-model="form.necesidades" /></label>
          <label class="mnt-campo mnt-ancho">Objetivos del acompañamiento<textarea v-model="form.objetivos" /></label>
        </div>
      </mentor-drawer>
    </div>
  </div>
</template>

<script>
import vSelect from 'vue-select'
import api from '@/services/mentor/mentorApi'
import mixin from '../mentorMixin'
import MentorDrawer from './MentorDrawer.vue'
import { hoy } from '../mentorUtil'

export default {
  name: 'MentorInstituciones',

  components: { vSelect, MentorDrawer },

  mixins: [mixin],

  props: {
    usuario: { type: Object, default: null }
  },

  data () {
    return { form: null, elegida: null, opciones: [], guardando: false, temporizador: null, buscarTexto: '' }
  },

  computed: {
    lista () {
      const q = this.buscarTexto.trim().toLowerCase()
      return this.datos.expedientes.filter(e => !q || (e.institucion + ' ' + e.mentor).toLowerCase().includes(q))
    }
  },

  methods: {
    hechas (id) {
      return this.datos.visitas.filter(v => v.expediente_id === id && v.estado === 'Ejecutada').length
    },

    nuevo () {
      this.elegida = null
      this.opciones = []
      this.form = {
        id: null, institucion_id: null, institucion: '', periodo_id: null, sede: '', mentor: this.usuario ? this.usuario.nombre : '',
        contacto: '', telefono: '', apertura: hoy(), estado: 'Activo', meta_sesiones: 5, necesidades: '', objetivos: ''
      }
    },

    editar (e) {
      this.form = { ...e, apertura: e.apertura ? String(e.apertura).slice(0, 10) : '' }
    },

    // Búsqueda remota con pausa para no consultar en cada tecla.
    buscar (texto, cargando) {
      clearTimeout(this.temporizador)
      if (!texto || texto.length < 2) return
      this.temporizador = setTimeout(async () => {
        cargando(true)
        try {
          this.opciones = (await api.get('instituciones', { q: texto })).data
        } catch (e) {
          this.avisar(e.message, 'danger')
        } finally {
          cargando(false)
        }
      }, 300)
    },

    async guardar () {
      if (!this.form.id) {
        if (!this.elegida) return this.avisar('Selecciona la institución de Prolipa.', 'warning')
        this.form.institucion_id = this.elegida.id
        if (!this.form.telefono && this.elegida.telefono) this.form.telefono = this.elegida.telefono
      }
      this.guardando = true
      try {
        await api.post('expedientes', this.form)
        this.form = null
        this.avisar('Expediente guardado')
        this.$emit('recargar')
      } catch (e) {
        this.avisar(e.message, 'danger')
      } finally {
        this.guardando = false
      }
    }
  }
}
</script>
