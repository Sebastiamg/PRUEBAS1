<template>
  <div>
    <section class="mnt-panel">
      <div class="mnt-acciones mnt-noprint">
        <button class="mnt-btn secundario" @click="mover(-1)">‹ Anterior</button>
        <input v-model="mes" class="mnt-ctl" style="width: 180px" type="month">
        <button class="mnt-btn secundario" @click="mover(1)">Siguiente ›</button>
        <button class="mnt-btn secundario" @click="imprimir">Imprimir calendario</button>
      </div>
      <h2 style="text-transform: capitalize">{{ titulo }}</h2>
      <div class="mnt-cal">
        <strong v-for="d in ['Lun','Mar','Mié','Jue','Vie','Sáb','Dom']" :key="d">{{ d }}</strong>
        <div v-for="n in desfase" :key="'v' + n" />
        <div v-for="d in dias" :key="d.fecha" class="mnt-dia" :class="{ finde: d.finde }">
          <strong>{{ d.n }}</strong>
          <div v-for="h in d.feriados" :key="'h' + h.id" class="mnt-evento vence">No laborable: {{ h.nombre }}</div>
          <div v-for="v in d.visitas" :key="'v' + v.id" class="mnt-evento">{{ v.hora_inicio }} · {{ nombreExp(v.expediente_id) }}<br>{{ v.tipo }} · {{ v.estado }}</div>
          <div v-for="a in d.acuerdos" :key="'a' + a.id" class="mnt-evento vence">Acuerdo: {{ a.compromiso }} · {{ estadoAcuerdo(a) }}</div>
        </div>
      </div>
    </section>

    <section class="mnt-panel mnt-noprint">
      <h2>Días no laborables</h2>
      <form class="mnt-formgrid" @submit.prevent="agregar">
        <label class="mnt-campo">Fecha<input v-model="nuevo.fecha" type="date" required></label>
        <label class="mnt-campo">Feriado / suspensión<input v-model="nuevo.nombre" required></label>
        <div style="align-self: end"><button class="mnt-btn">Agregar</button></div>
      </form>
      <div class="mnt-tabla">
        <table>
          <thead><tr><th>Fecha</th><th>Motivo</th><th /></tr></thead>
          <tbody>
            <tr v-for="h in datos.feriados" :key="h.id">
              <td>{{ fmt(h.fecha) }}</td><td>{{ h.nombre }}</td>
              <td><button class="mnt-btn secundario" @click="quitar(h.id)">Quitar</button></td>
            </tr>
          </tbody>
        </table>
        <div v-if="!datos.feriados.length" class="mnt-vacio">No hay registros todavía.</div>
      </div>
    </section>
  </div>
</template>

<script>
import api from '@/services/mentor/mentorApi'
import mixin from '../mentorMixin'

export default {
  name: 'MentorCalendario',

  mixins: [mixin],

  data () {
    return { mes: this.hoy().slice(0, 7), nuevo: { fecha: '', nombre: '' } }
  },

  computed: {
    anioMes () { return this.mes ? this.mes.split('-').map(Number) : [new Date().getFullYear(), new Date().getMonth() + 1] },

    titulo () {
      const [y, m] = this.anioMes
      return new Date(y, m - 1, 1).toLocaleDateString('es-EC', { month: 'long', year: 'numeric' })
    },

    desfase () {
      const [y, m] = this.anioMes
      return (new Date(y, m - 1, 1).getDay() + 6) % 7
    },

    dias () {
      const [y, m] = this.anioMes
      const total = new Date(y, m, 0).getDate()
      const prefijo = `${y}-${String(m).padStart(2, '0')}-`
      return Array.from({ length: total }, (_, k) => {
        const fecha = prefijo + String(k + 1).padStart(2, '0')
        return {
          n: k + 1,
          fecha,
          finde: (this.desfase + k) % 7 >= 5,
          feriados: this.datos.feriados.filter(h => String(h.fecha).slice(0, 10) === fecha),
          visitas: this.datos.visitas.filter(v => v.fecha === fecha && v.estado !== 'Cancelada' && v.estado !== 'Reprogramada'),
          acuerdos: this.datos.acuerdos.filter(a => String(a.fecha_limite).slice(0, 10) === fecha && a.estado !== 'Cancelado')
        }
      })
    }
  },

  methods: {
    mover (n) {
      const [y, m] = this.anioMes
      const d = new Date(y, m - 1 + n, 1)
      this.mes = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')
    },

    imprimir () { window.print() },

    async agregar () {
      try {
        await api.post('feriados', this.nuevo)
        this.nuevo = { fecha: '', nombre: '' }
        this.$emit('recargar')
      } catch (e) {
        this.avisar(e.message, 'danger')
      }
    },

    async quitar (id) {
      try {
        await api.delete('feriados/' + id)
        this.$emit('recargar')
      } catch (e) {
        this.avisar(e.message, 'danger')
      }
    }
  }
}
</script>
