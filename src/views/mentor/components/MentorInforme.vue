<template>
  <div>
    <section class="mnt-panel mnt-noprint">
      <div class="mnt-formgrid">
        <label class="mnt-campo">Institución
          <select v-model="expId">
            <option :value="null">Seleccione institución</option>
            <option v-for="x in datos.expedientes" :key="x.id" :value="x.id">{{ nombreExp(x.id) }}</option>
          </select>
        </label>
        <label class="mnt-campo">Desde<input v-model="desde" type="date"></label>
        <label class="mnt-campo">Hasta<input v-model="hasta" type="date"></label>
      </div>
      <div class="mnt-acciones"><button v-if="e && !rangoMalo" class="mnt-btn" @click="imprimir">Imprimir / guardar PDF</button></div>
    </section>

    <p v-if="rangoMalo" class="mnt-aviso">La fecha inicial no puede ser posterior a la final.</p>
    <p v-else-if="!e" class="mnt-vacio">Selecciona una institución para generar el informe.</p>

    <article v-else class="mnt-papel">
      <img :src="logo" alt="Prolipa" style="height: 46px; margin-bottom: 10px"><br><small>DEPARTAMENTO DE MENTORÍA EDUCATIVA</small>
      <h2>INFORME CONSOLIDADO DE ACOMPAÑAMIENTO</h2>
      <h3>{{ e.institucion }}</h3>
      <p>
        Período: {{ desde ? fmt(desde) : 'Inicio de registros' }} — {{ hasta ? fmt(hasta) : 'Último registro' }}<br>
        Periodo escolar: {{ e.periodo || 'Todos' }} · Mentor: {{ e.mentor }} · Asesor: {{ e.asesor }}
      </p>

      <div class="mnt-hero">
        <small>RESULTADOS DEL ACOMPAÑAMIENTO</small>
        <h2>Dashboard institucional</h2>
        <p>{{ e.institucion }} · {{ desde ? fmt(desde) : 'Inicio' }} a {{ hasta ? fmt(hasta) : 'Último registro' }}</p>
      </div>
      <div class="mnt-grid">
        <div v-for="k in kpis" :key="k.t" class="mnt-kpi"><small>{{ k.t }}</small><strong>{{ k.v }}</strong><small>{{ k.s }}</small></div>
      </div>
      <mentor-graficos :visitas="vs" :acuerdos="acuerdos" />
      <p class="mnt-muted" style="font-size: 12px">
        Los acuerdos corresponden a visitas del período; su estado se consulta al {{ fmt(hoy()) }}. El avance acumulado incluye las visitas ejecutadas
        desde el inicio del expediente hasta la fecha de corte. Estos indicadores reflejan ejecución y seguimiento, no una medición directa del impacto pedagógico.
      </p>

      <h3>Necesidades identificadas</h3>
      <p style="white-space: pre-wrap">{{ e.necesidades || 'Sin registro' }}</p>
      <h3>Objetivos del acompañamiento</h3>
      <p style="white-space: pre-wrap">{{ e.objetivos || 'Sin registro' }}</p>

      <h3>Detalle de intervenciones ejecutadas</h3>
      <div class="mnt-tabla">
        <table>
          <thead><tr><th>Fecha / tipo</th><th>Motivo y actividades</th><th>Resultados / evidencias</th></tr></thead>
          <tbody>
            <tr v-for="v in ejecutadas" :key="v.id">
              <td>{{ fmt(v.fecha) }} · {{ v.tipo }}</td>
              <td>{{ v.motivo }}{{ '\n' }}{{ v.actividades }}</td>
              <td>{{ v.resultados }}{{ '\n' }}{{ v.evidencia }}</td>
            </tr>
          </tbody>
        </table>
        <div v-if="!ejecutadas.length" class="mnt-vacio">No hay registros todavía.</div>
      </div>

      <h3>Matriz de acuerdos y compromisos</h3>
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

      <h3>Conclusiones y recomendaciones técnicas</h3>
      <textarea v-model="conclusiones" class="mnt-ctl mnt-noprint" style="min-height: 110px" />
      <p class="printonly" style="white-space: pre-wrap; display: none">{{ conclusiones }}</p>
      <div class="mnt-acciones mnt-noprint">
        <button class="mnt-btn secundario" :disabled="guardando" @click="guardarConclusiones">Guardar conclusiones</button>
      </div>

      <div class="mnt-firmas"><div>Firma del mentor académico</div><div>Firma / sello de la institución</div></div>
    </article>
  </div>
</template>

<script>
import imgAsset1 from '@/assets/images/capacitaciones/logo prolipa.png'
import api from '@/services/mentor/mentorApi'
import mixin from '../mentorMixin'
import MentorGraficos from './MentorGraficos.vue'

export default {
  name: 'MentorInforme',

  components: { MentorGraficos },

  mixins: [mixin],

  data () {
    return { logo: imgAsset1, expId: null, desde: '', hasta: '', conclusiones: '', guardando: false }
  },

  computed: {
    e () { return this.expId ? this.expediente(this.expId) : null },
    rangoMalo () { return !!(this.desde && this.hasta && this.desde > this.hasta) },

    vs () {
      return this.datos.visitas.filter(v => v.expediente_id === this.expId && (!this.desde || v.fecha >= this.desde) && (!this.hasta || v.fecha <= this.hasta))
    },

    ejecutadas () { return this.vs.filter(v => v.estado === 'Ejecutada') },

    acuerdos () {
      const ids = new Set(this.vs.map(v => v.id))
      return this.datos.acuerdos.filter(a => ids.has(a.visita_id))
    },

    kpis () {
      const validos = this.acuerdos.filter(a => a.estado !== 'Cancelado')
      const cumplidos = validos.filter(a => a.estado === 'Cumplido').length
      const vencidos = validos.filter(a => this.estadoAcuerdo(a) === 'Vencido').length
      const meta = Number(this.e.meta_sesiones || 5)
      const acumuladas = this.datos.visitas.filter(v => v.expediente_id === this.expId && v.estado === 'Ejecutada' && (!this.hasta || v.fecha <= this.hasta)).length
      const p = (n, d) => (d ? this.pct(n, d) + ' %' : '—')
      return [
        { t: 'Valor de compra', v: this.dinero(this.e.valor_compra), s: 'Pedidos activos de la institución' },
        { t: 'Meta de sesiones', v: meta, s: 'Meta total del expediente' },
        { t: 'Visitas ejecutadas', v: this.ejecutadas.length, s: 'En el período' },
        { t: 'Avance acumulado', v: p(acumuladas, meta), s: acumuladas + ' de ' + meta + ' sesiones hasta el corte' },
        { t: 'Acuerdos generados', v: this.acuerdos.length, s: 'En visitas del período' },
        { t: 'Cumplimiento de acuerdos', v: p(cumplidos, validos.length), s: cumplidos + ' de ' + validos.length + ' no cancelados' },
        { t: 'Acuerdos vencidos', v: vencidos, s: 'Estado actual' }
      ]
    }
  },

  watch: {
    e (nuevo) { this.conclusiones = nuevo ? nuevo.conclusiones || '' : '' }
  },

  methods: {
    imprimir () { window.print() },

    async guardarConclusiones () {
      this.guardando = true
      try {
        await api.put(`expedientes/${this.expId}/conclusiones`, { conclusiones: this.conclusiones })
        this.avisar('Conclusiones guardadas en el expediente')
        this.$emit('recargar')
      } catch (err) {
        this.avisar(err.message, 'danger')
      } finally {
        this.guardando = false
      }
    }
  }
}
</script>

<style>
@media print {
  .printonly { display: block !important; }
}
</style>
