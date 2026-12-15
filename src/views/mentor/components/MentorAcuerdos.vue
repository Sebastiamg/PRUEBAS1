<template>
  <div>
    <div class="mnt-barra-sup">
      <input v-model="buscarTexto" class="mnt-ctl mnt-buscar" placeholder="Buscar compromiso, responsable o institución">
      <select v-model="fEstado" class="mnt-ctl" style="width: 170px">
        <option value="">Todos los estados</option>
        <option v-for="s in estadosFiltro" :key="s">{{ s }}</option>
      </select>
      <span class="mnt-espacio" />
      <button class="mnt-btn" :disabled="!datos.visitas.length" @click="nuevo">＋ Nuevo acuerdo</button>
    </div>
    <p class="mnt-aviso">Los acuerdos que registras dentro de una visita aparecen aquí. Toca uno para actualizar su estado.</p>

    <section class="mnt-panel">
      <div class="mnt-tabla">
        <table>
          <thead><tr><th>Institución / visita</th><th>Compromiso</th><th>Responsable</th><th>Fecha límite</th><th>Estado</th><th>Atraso</th></tr></thead>
          <tbody>
            <tr v-for="a in lista" :key="a.id" class="clic" @click="editar(a)">
              <td><b>{{ nombreExp((visita(a.visita_id) || {}).expediente_id) }}</b><br><small>V-{{ (visita(a.visita_id) || {}).numero || '?' }}</small></td>
              <td>{{ a.compromiso }}</td>
              <td>{{ a.responsable }}</td>
              <td>{{ fmt(a.fecha_limite) }}</td>
              <td><span class="mnt-pill" :class="claseEstado(estadoAcuerdo(a))">{{ estadoAcuerdo(a) }}</span></td>
              <td>{{ atraso(a) }}</td>
            </tr>
          </tbody>
        </table>
        <div v-if="!lista.length" class="mnt-vacio">
          {{ datos.acuerdos.length ? 'Ningún acuerdo coincide con el filtro.' : 'Aún no hay acuerdos registrados.' }}
        </div>
      </div>
    </section>

    <div>
      <mentor-drawer v-if="form" :titulo="form.id ? 'Seguimiento del acuerdo' : 'Nuevo acuerdo'" :guardando="guardando" @cerrar="form = null" @guardar="guardar">
        <div class="mnt-formgrid dos">
          <label class="mnt-campo mnt-ancho">Visita de origen
            <select v-model="form.visita_id" required>
              <option :value="null" disabled>Seleccione visita</option>
              <option v-for="v in datos.visitas" :key="v.id" :value="v.id">V-{{ v.numero }} · {{ nombreExp(v.expediente_id) }} · {{ fmt(v.fecha) }}</option>
            </select>
          </label>
          <label class="mnt-campo mnt-ancho">Compromiso / acción acordada<textarea v-model="form.compromiso" required /></label>
          <label class="mnt-campo">Responsable<input v-model="form.responsable" required></label>
          <label class="mnt-campo">Fecha límite<input v-model="form.fecha_limite" type="date" required></label>
          <label class="mnt-campo">Estado
            <select v-model="form.estado"><option>Pendiente</option><option>En curso</option><option>Cumplido</option><option>Cancelado</option></select>
          </label>
          <label class="mnt-campo">Fecha de cumplimiento<input v-model="form.fecha_cumplimiento" type="date"></label>
          <label class="mnt-campo mnt-ancho">Resultado / evidencia<textarea v-model="form.evidencia" /></label>
          <label class="mnt-campo mnt-ancho">Observaciones<textarea v-model="form.observaciones" /></label>
        </div>
      </mentor-drawer>
    </div>
  </div>
</template>

<script>
import api from '@/services/mentor/mentorApi'
import mixin from '../mentorMixin'
import MentorDrawer from './MentorDrawer.vue'

export default {
  name: 'MentorAcuerdos',

  components: { MentorDrawer },

  mixins: [mixin],

  data () {
    return {
      form: null, guardando: false, buscarTexto: '', fEstado: '',
      estadosFiltro: ['Pendiente', 'En curso', 'Vencido', 'Cumplido', 'Cancelado']
    }
  },

  computed: {
    lista () {
      const q = this.buscarTexto.trim().toLowerCase()
      return this.datos.acuerdos.filter(a =>
        (!this.fEstado || this.estadoAcuerdo(a) === this.fEstado) &&
        (!q || (a.compromiso + ' ' + a.responsable + ' ' + this.nombreExp((this.visita(a.visita_id) || {}).expediente_id)).toLowerCase().includes(q)))
    }
  },

  methods: {
    nuevo () {
      this.form = { id: null, visita_id: null, compromiso: '', responsable: '', fecha_limite: '', estado: 'Pendiente', fecha_cumplimiento: '', evidencia: '', observaciones: '' }
    },

    editar (a) {
      this.form = { ...a, fecha_limite: String(a.fecha_limite).slice(0, 10), fecha_cumplimiento: a.fecha_cumplimiento ? String(a.fecha_cumplimiento).slice(0, 10) : '' }
    },

    atraso (a) {
      if (this.estadoAcuerdo(a) !== 'Vencido') return '—'
      return Math.round((new Date(this.hoy()) - new Date(String(a.fecha_limite).slice(0, 10))) / 86400000) + ' días'
    },

    async guardar () {
      this.guardando = true
      try {
        await api.post('acuerdos', { ...this.form, fecha_cumplimiento: this.form.fecha_cumplimiento || null })
        this.form = null
        this.avisar('Acuerdo guardado')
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
