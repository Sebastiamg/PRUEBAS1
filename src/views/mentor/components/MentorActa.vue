<template>
  <div>
    <section class="mnt-panel mnt-noprint">
      <label class="mnt-campo">Seleccionar visita
        <select v-model="id">
          <option :value="null">Seleccione visita</option>
          <option v-for="v in datos.visitas" :key="v.id" :value="v.id">V-{{ v.numero }} · {{ nombreExp(v.expediente_id) }} · {{ fmt(v.fecha) }}</option>
        </select>
      </label>
      <div v-if="v" class="mnt-acciones"><button class="mnt-btn" @click="imprimir">Imprimir / guardar PDF</button></div>
    </section>

    <article v-if="v" class="mnt-papel">
      <img :src="logo" alt="Prolipa" style="height: 46px; margin-bottom: 10px"><br><small>DEPARTAMENTO DE MENTORÍA EDUCATIVA</small>
      <h2>ACTA DE ACOMPAÑAMIENTO · V-{{ v.numero }}</h2>

      <div class="mnt-tabla">
        <table>
          <thead><tr><th>Datos institucionales</th><th>Información</th></tr></thead>
          <tbody>
            <tr v-for="f in filas" :key="f[0]"><td>{{ f[0] }}</td><td>{{ f[1] }}</td></tr>
          </tbody>
        </table>
      </div>

      <template v-for="s in secciones">
        <h3 :key="'t' + s[0]">{{ s[0] }}</h3>
        <p :key="'p' + s[0]" style="white-space: pre-wrap; overflow-wrap: anywhere">{{ s[1] || 'Sin registro' }}</p>
      </template>

      <h3>Acuerdos y compromisos</h3>
      <div class="mnt-tabla">
        <table>
          <thead><tr><th>Compromiso</th><th>Responsable</th><th>Fecha límite</th><th>Estado</th><th>Evidencia / resultado</th></tr></thead>
          <tbody>
            <tr v-for="a in acuerdos" :key="a.id">
              <td>{{ a.compromiso }}</td><td>{{ a.responsable }}</td><td>{{ fmt(a.fecha_limite) }}</td>
              <td><span class="mnt-pill" :class="claseEstado(estadoAcuerdo(a))">{{ estadoAcuerdo(a) }}</span></td><td>{{ a.evidencia }}</td>
            </tr>
          </tbody>
        </table>
        <div v-if="!acuerdos.length" class="mnt-vacio">No hay registros todavía.</div>
      </div>

      <h3>Evidencia / anexo</h3>
      <p style="white-space: pre-wrap; overflow-wrap: anywhere">{{ v.evidencia || 'Sin registro' }}</p>
      <h3>Validación institucional</h3>
      <p>{{ v.validacion || 'Sin registro' }}</p>

      <div class="mnt-firmas"><div>Firma del mentor académico</div><div>Firma / sello de la institución</div></div>
    </article>
    <p v-else class="mnt-vacio">Selecciona una visita para generar el acta.</p>
  </div>
</template>

<script>
import imgAsset1 from '@/assets/images/capacitaciones/logo prolipa.png'
import mixin from '../mentorMixin'

export default {
  name: 'MentorActa',

  mixins: [mixin],

  props: {
    actaId: { type: Number, default: null }
  },

  data () {
    return { id: this.actaId, logo: imgAsset1 }
  },

  computed: {
    v () { return this.id ? this.visita(this.id) : null },
    e () { return this.v ? this.expediente(this.v.expediente_id) || {} : {} },
    acuerdos () { return this.datos.acuerdos.filter(a => a.visita_id === this.id) },

    filas () {
      const v = this.v
      const e = this.e
      return [
        ['Institución', e.institucion],
        ['Periodo / sede', (e.periodo || 'Todos') + ' / ' + (e.sede || '—')],
        ['Fecha / horario', this.fmt(v.fecha) + ' · ' + v.hora_inicio + '–' + v.hora_fin],
        ['Modalidad / estado', v.modalidad + ' / ' + v.estado],
        ['Mentor responsable', v.mentor],
        ['Asesor comercial', e.asesor],
        ['Contacto / cargo', v.contacto],
        ['Tipo de acompañamiento', v.tipo]
      ]
    },

    secciones () {
      return [['Motivo de la visita', this.v.motivo], ['Actividades realizadas', this.v.actividades], ['Resultados y observaciones', this.v.resultados]]
    }
  },

  methods: {
    imprimir () { window.print() }
  }
}
</script>
