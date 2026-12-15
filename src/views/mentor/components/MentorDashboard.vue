<template>
  <div>
    <section class="mnt-panel mnt-noprint">
      <div class="mnt-formgrid">
        <label class="mnt-campo">Institución
          <select v-model="fInst">
            <option value="">Todas las instituciones</option>
            <option v-for="e in datos.expedientes" :key="e.id" :value="e.id">{{ nombreExp(e.id) }}</option>
          </select>
        </label>
        <label class="mnt-campo">Mentor
          <select v-model="fMentor">
            <option value="">Todos los mentores</option>
            <option v-for="m in mentores" :key="m" :value="m">{{ m }}</option>
          </select>
        </label>
        <label class="mnt-campo">Desde<input v-model="fDesde" type="date"></label>
        <label class="mnt-campo">Hasta<input v-model="fHasta" type="date"></label>
      </div>
      <div class="mnt-acciones">
        <button class="mnt-btn secundario" @click="limpiar">Limpiar filtros</button>
        <button class="mnt-btn" @click="imprimir">Imprimir / guardar PDF</button>
      </div>
    </section>

    <div class="mnt-hero">
      <small>MENTORÍA EDUCATIVA</small>
      <h2>Dashboard de gestión institucional</h2>
      <p>{{ fInst ? nombreExp(fInst) : 'Todas las instituciones' }} · {{ fMentor || 'Todos los mentores' }} · {{ fmt(fDesde) }} a {{ fmt(fHasta) }}</p>
    </div>

    <p v-if="!datos.expedientes.length" class="mnt-aviso">
      Para ver resultados, abre un expediente en <b>Instituciones</b> vinculándolo a una institución de Prolipa y registra sus visitas.
    </p>

    <div class="mnt-grid">
      <div v-for="k in kpis" :key="k.titulo" class="mnt-kpi" :class="{ destacado: k.destacado }">
        <small>{{ k.titulo }}</small><strong>{{ k.valor }}</strong><small>{{ k.sub }}</small>
      </div>
    </div>

    <mentor-graficos :visitas="vs" :acuerdos="acuerdos" />

    <section class="mnt-panel">
      <h2>Avance y valor de compra por institución</h2>
      <div class="mnt-tabla">
        <table>
          <thead><tr><th>Institución</th><th>Mentor</th><th>Valor de compra</th><th>Ejecutadas / meta</th><th>Avance</th></tr></thead>
          <tbody>
            <tr v-for="f in avance" :key="f.id">
              <td>{{ f.nombre }}</td>
              <td>{{ f.mentor }}</td>
              <td>{{ dinero(f.valor) }}</td>
              <td>{{ f.hechas }} / {{ f.meta }}</td>
              <td><div class="mnt-barra"><span :style="{ width: Math.min(f.p, 100) + '%' }" /></div>{{ f.p }}%</td>
            </tr>
          </tbody>
        </table>
        <div v-if="!avance.length" class="mnt-vacio">No hay registros todavía.</div>
      </div>
    </section>

    <section class="mnt-panel">
      <h2>Próximas visitas</h2>
      <div class="mnt-tabla">
        <table>
          <thead><tr><th>Fecha</th><th>Institución</th><th>Motivo</th><th>Mentor</th></tr></thead>
          <tbody>
            <tr v-for="v in proximas" :key="v.id"><td>{{ fmt(v.fecha) }}</td><td>{{ nombreExp(v.expediente_id) }}</td><td>{{ v.tipo }}</td><td>{{ v.mentor }}</td></tr>
          </tbody>
        </table>
        <div v-if="!proximas.length" class="mnt-vacio">No hay registros todavía.</div>
      </div>
    </section>

    <section class="mnt-panel">
      <h2>Acuerdos vencidos</h2>
      <div class="mnt-tabla">
        <table>
          <thead><tr><th>Institución</th><th>Compromiso</th><th>Responsable</th><th>Fecha límite</th></tr></thead>
          <tbody>
            <tr v-for="a in vencidos" :key="a.id">
              <td>{{ nombreExp((visita(a.visita_id) || {}).expediente_id) }}</td><td>{{ a.compromiso }}</td><td>{{ a.responsable }}</td><td>{{ fmt(a.fecha_limite) }}</td>
            </tr>
          </tbody>
        </table>
        <div v-if="!vencidos.length" class="mnt-vacio">No hay registros todavía.</div>
      </div>
    </section>
  </div>
</template>

<script>
import mixin from '../mentorMixin'
import MentorGraficos from './MentorGraficos.vue'

export default {
  name: 'MentorDashboard',

  components: { MentorGraficos },

  mixins: [mixin],

  data () {
    return { fInst: '', fMentor: '', fDesde: '', fHasta: '' }
  },

  computed: {
    mentores () { return [...new Set(this.datos.expedientes.map(e => e.mentor).filter(Boolean))] },

    exps () {
      return this.datos.expedientes.filter(e => (!this.fInst || e.id === this.fInst) && (!this.fMentor || e.mentor === this.fMentor))
    },

    todas () {
      const ids = new Set(this.exps.map(e => e.id))
      return this.datos.visitas.filter(v => ids.has(v.expediente_id))
    },

    vs () {
      return this.todas.filter(v => (!this.fDesde || v.fecha >= this.fDesde) && (!this.fHasta || v.fecha <= this.fHasta))
    },

    hechas () { return this.vs.filter(v => v.estado === 'Ejecutada') },

    acuerdos () {
      const ids = new Set(this.vs.map(v => v.id))
      return this.datos.acuerdos.filter(a => ids.has(a.visita_id))
    },

    validos () { return this.acuerdos.filter(a => a.estado !== 'Cancelado') },

    vencidos () { return this.validos.filter(a => this.estadoAcuerdo(a) === 'Vencido') },

    proximas () {
      return this.vs.filter(v => v.estado === 'Planificada' && v.fecha >= this.hoy()).sort((a, b) => a.fecha.localeCompare(b.fecha))
    },

    meta () { return this.exps.reduce((n, e) => n + Number(e.meta_sesiones || 5), 0) },

    valorCompra () { return this.exps.reduce((n, e) => n + Number(e.valor_compra || 0), 0) },

    kpis () {
      const cumplidos = this.validos.filter(a => a.estado === 'Cumplido').length
      const acumuladas = this.todas.filter(v => v.estado === 'Ejecutada').length
      return [
        { titulo: 'Instituciones', valor: this.exps.length, sub: 'Expedientes seleccionados' },
        { titulo: 'Valor de compra', valor: this.dinero(this.valorCompra), sub: 'Pedidos activos de las instituciones', destacado: true },
        { titulo: 'Meta de sesiones', valor: this.meta, sub: 'Meta total de expedientes' },
        { titulo: 'Visitas ejecutadas', valor: this.hechas.length, sub: 'En el período seleccionado' },
        { titulo: 'Avance acumulado', valor: this.pct(acumuladas, this.meta) + ' %', sub: 'Ejecutadas / meta total' },
        { titulo: 'Acuerdos cumplidos', valor: this.pct(cumplidos, this.validos.length) + ' %', sub: cumplidos + ' de ' + this.validos.length + ' acuerdos vigentes' },
        { titulo: 'Acuerdos vencidos', valor: this.vencidos.length, sub: 'Al día de hoy' }
      ]
    },

    avance () {
      return this.exps.map(e => {
        const meta = Number(e.meta_sesiones || 5)
        const hechas = this.datos.visitas.filter(v => v.expediente_id === e.id && v.estado === 'Ejecutada').length
        return { id: e.id, nombre: this.nombreExp(e.id), mentor: e.mentor, valor: e.valor_compra, hechas, meta, p: this.pct(hechas, meta) }
      })
    }
  },

  methods: {
    limpiar () { this.fInst = ''; this.fMentor = ''; this.fDesde = ''; this.fHasta = '' },
    imprimir () { window.print() }
  }
}
</script>
