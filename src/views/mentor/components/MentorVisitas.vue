<template>
  <div>
    <div class="mnt-barra-sup">
      <input v-model="buscarTexto" class="mnt-ctl mnt-buscar" placeholder="Buscar por institución, tipo o mentor">
      <select v-model="fEstado" class="mnt-ctl" style="width: 170px">
        <option value="">Todos los estados</option>
        <option v-for="s in estados" :key="s">{{ s }}</option>
      </select>
      <span class="mnt-espacio" />
      <button class="mnt-btn" :disabled="!datos.expedientes.length" @click="nueva">＋ Nueva visita</button>
    </div>
    <p v-if="!datos.expedientes.length" class="mnt-aviso">Primero crea un expediente en <b>Instituciones</b>.</p>

    <section class="mnt-panel">
      <div class="mnt-tabla">
        <table>
          <thead><tr><th>Fecha</th><th>Institución</th><th>Tipo / motivo</th><th>Mentor</th><th>Estado</th><th /></tr></thead>
          <tbody>
            <tr v-for="v in lista" :key="v.id" class="clic" @click="editar(v)">
              <td>{{ fmt(v.fecha) }}<br><small>V-{{ v.numero }}</small></td>
              <td><b>{{ nombreExp(v.expediente_id) }}</b></td>
              <td>{{ v.tipo }}<br><small>{{ v.motivo }}</small></td>
              <td>{{ v.mentor }}</td>
              <td><span class="mnt-pill" :class="claseEstado(v.estado)">{{ v.estado }}</span></td>
              <td><button class="mnt-btn secundario mini" @click.stop="$emit('acta', v.id)">Acta</button></td>
            </tr>
          </tbody>
        </table>
        <div v-if="!lista.length" class="mnt-vacio">
          {{ datos.visitas.length ? 'Ninguna visita coincide con el filtro.' : 'Aún no hay visitas registradas.' }}
        </div>
      </div>
    </section>

    <div>
      <mentor-drawer v-if="form" :titulo="form.id ? 'Editar visita' : 'Nueva visita'" :guardando="guardando" :ancho="680" @cerrar="form = null" @guardar="guardar">
        <div class="mnt-formgrid dos">
          <label class="mnt-campo mnt-ancho">Institución
            <select v-model="form.expediente_id" required>
              <option :value="null" disabled>Seleccione institución</option>
              <option v-for="e in datos.expedientes" :key="e.id" :value="e.id">{{ nombreExp(e.id) }}</option>
            </select>
          </label>

          <div class="mnt-seccion">Cuándo y cómo</div>
          <label class="mnt-campo">Fecha<input v-model="form.fecha" type="date" required></label>
          <label class="mnt-campo">Modalidad
            <select v-model="form.modalidad"><option>Presencial</option><option>Virtual</option><option>Telefónica</option></select>
          </label>
          <label class="mnt-campo">Hora inicial<input v-model="form.hora_inicio" type="time" required></label>
          <label class="mnt-campo">Hora final<input v-model="form.hora_fin" type="time" required></label>
          <label class="mnt-campo">Tipo de acompañamiento
            <select v-model="form.tipo"><option v-for="t in tipos" :key="t">{{ t }}</option></select>
          </label>
          <label class="mnt-campo">Estado
            <select v-model="form.estado"><option v-for="s in estados" :key="s">{{ s }}</option></select>
          </label>
          <label class="mnt-campo">Mentor que atendió<input v-model="form.mentor" placeholder="Vacío: el del expediente"></label>
          <label class="mnt-campo">Contacto / cargo<input v-model="form.contacto"></label>

          <div class="mnt-seccion">Contenido</div>
          <label class="mnt-campo mnt-ancho">Objetivo o motivo<textarea v-model="form.motivo" /></label>
          <label class="mnt-campo mnt-ancho">Actividades realizadas<textarea v-model="form.actividades" /></label>
          <label class="mnt-campo mnt-ancho">Resultados / observaciones<textarea v-model="form.resultados" /></label>
          <label class="mnt-campo mnt-ancho">Evidencia / enlace / anexo<textarea v-model="form.evidencia" /></label>
          <label class="mnt-campo mnt-ancho">Validación institucional
            <select v-model="form.validacion"><option>Pendiente de validación</option><option>Firma / sello obtenido</option><option>No aplica</option></select>
          </label>

          <div class="mnt-seccion">Acuerdos nuevos (opcional)</div>
          <div v-for="(a, i) in form.acuerdos" :key="i" class="mnt-ancho" style="border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px">
            <div class="mnt-formgrid dos">
              <label class="mnt-campo mnt-ancho">Compromiso<textarea v-model="a.compromiso" required /></label>
              <label class="mnt-campo">Responsable<input v-model="a.responsable" required></label>
              <label class="mnt-campo">Fecha límite<input v-model="a.fecha_limite" type="date" required></label>
            </div>
            <button type="button" class="mnt-btn secundario mini" style="margin-top: 10px" @click="form.acuerdos.splice(i, 1)">Quitar acuerdo</button>
          </div>
          <div class="mnt-ancho">
            <button type="button" class="mnt-btn secundario" @click="form.acuerdos.push({ compromiso: '', responsable: '', fecha_limite: '' })">＋ Añadir acuerdo</button>
          </div>
        </div>
      </mentor-drawer>
    </div>
  </div>
</template>

<script>
import api from '@/services/mentor/mentorApi'
import mixin from '../mentorMixin'
import MentorDrawer from './MentorDrawer.vue'
import { TIPOS, hoy } from '../mentorUtil'

export default {
  name: 'MentorVisitas',

  components: { MentorDrawer },

  mixins: [mixin],

  data () {
    return {
      form: null, guardando: false, tipos: TIPOS, buscarTexto: '', fEstado: '',
      estados: ['Planificada', 'Ejecutada', 'Cancelada', 'Reprogramada']
    }
  },

  computed: {
    lista () {
      const q = this.buscarTexto.trim().toLowerCase()
      return this.datos.visitas.filter(v =>
        (!this.fEstado || v.estado === this.fEstado) &&
        (!q || (this.nombreExp(v.expediente_id) + ' ' + v.tipo + ' ' + v.mentor).toLowerCase().includes(q)))
    }
  },

  methods: {
    nueva () {
      this.form = {
        id: null, expediente_id: null, fecha: hoy(), hora_inicio: '13:00', hora_fin: '15:00', modalidad: 'Presencial', mentor: '',
        contacto: '', tipo: TIPOS[0], estado: 'Planificada', motivo: '', actividades: '', resultados: '', evidencia: '',
        validacion: 'Pendiente de validación', acuerdos: []
      }
    },

    editar (v) {
      this.form = { ...v, fecha: String(v.fecha).slice(0, 10), acuerdos: [] }
    },

    // Horario ocupado del mismo mentor, fin de semana o día no laborable.
    avisoAgenda () {
      const f = this.form
      const exp = this.expediente(f.expediente_id)
      const mentor = f.mentor || (exp ? exp.mentor : '')
      const choque = this.datos.visitas.some(v => v.id !== f.id && v.fecha === f.fecha && v.mentor === mentor &&
        v.estado !== 'Cancelada' && v.estado !== 'Reprogramada' && v.hora_inicio < f.hora_fin && v.hora_fin > f.hora_inicio)
      const dia = new Date(f.fecha + 'T12:00:00').getDay()
      const feriado = this.datos.feriados.some(h => String(h.fecha).slice(0, 10) === f.fecha)
      return choque || dia === 0 || dia === 6 || feriado
    },

    async guardar () {
      const f = this.form
      if (!f.expediente_id) return this.avisar('Seleccione la institución.', 'warning')
      if (f.hora_fin <= f.hora_inicio) return this.avisar('La hora final debe ser posterior a la inicial.', 'warning')
      if (f.acuerdos.some(a => a.fecha_limite < f.fecha)) return this.avisar('La fecha límite no puede ser anterior a la visita.', 'warning')

      if (f.estado === 'Planificada' && this.avisoAgenda() &&
        !(await this.confirmar('La fecha coincide con un horario ocupado o día no laborable. ¿Guardar de todos modos?'))) return

      this.guardando = true
      try {
        await api.post('visitas', f)
        this.form = null
        this.avisar('Visita guardada')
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
