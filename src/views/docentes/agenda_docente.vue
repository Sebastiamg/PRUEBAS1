<template>
  <div id="simple-calendar-app" :style="{ '--ev-n': maxEventosDia }">
    <vx-card :class="{ 'ev-vista-anio': calendarView === 'year' }">
      <calendar-view
        ref="calendar"
        :displayPeriodUom="calendarView === 'year' ? 'month' : calendarView"
        :show-date="showDate"
        :events="simpleCalendarEvents"
        :eventTop="windowWidth <= 400 ? '1.8rem' : '2.6rem'"
        eventBorderHeight="0px"
        eventContentHeight="1.65rem"
        class="theme-default"
        @click-date="openAddNewEvent"
        @click-event="openEditEvent">

        <div slot="header" class="mb-4">

          <div class="vx-row no-gutter">

            <!-- Month Name -->
            <div class="vx-col w-1/3 items-center sm:flex hidden">
              <!-- Add new event button -->
              <vs-button icon-pack="feather" class="mr-2" color="primary" icon="icon-plus" @click="promptAddNewEvent(new Date())">Crear evento</vs-button>
              <vs-button color="primary" type="border" @click="showDate = new Date()">Hoy</vs-button>
            </div>

            <!-- Current Month -->
            <div class="vx-col sm:w-1/3 w-full sm:my-0 my-3 flex sm:justify-end justify-center order-last">
              <div class="flex items-center">
                <vs-button radius color="primary" icon-pack="feather" :icon="$vs.rtl ? 'icon-chevron-right' : 'icon-chevron-left'" title="Anterior" aria-label="Anterior" @click="updateMonth(-1)" />

                <span class="mx-3 text-xl font-medium whitespace-no-wrap">{{ tituloMes }}</span>

                <vs-button radius color="primary" icon-pack="feather" :icon="$vs.rtl ? 'icon-chevron-left' : 'icon-chevron-right'" title="Siguiente" aria-label="Siguiente" @click="updateMonth(1)" />
              </div>
            </div>

            <div class="vx-col sm:w-1/3 w-full flex justify-center">
              <template v-for="(view, index) in calendarViewTypes">
                <vs-button
                  v-if="calendarView === view.val"
                  :key="String(view.val) + 'filled'"
                  type="filled"
                  :class="{'border-l-0': index, 'rounded-r-none': calendarViewTypes.length !== index+1}"
                  @click="calendarView = view.val"
                  >{{ view.label }}</vs-button>
                <vs-button
                  v-else
                  :key="String(view.val) + 'border'"
                  type="line"
                  :class="{'border-l-0': index, 'rounded-r-none': calendarViewTypes.length !== index+1}"
                  @click="calendarView = view.val"
                  >{{ view.label }}</vs-button>
              </template>

            </div>
          </div>

          <div class="vx-row sm:flex hidden mt-4">
            <div class="vx-col w-full flex">
              <!-- Labels -->
              <div class="flex flex-wrap sm:justify-start justify-center">
                <vs-chip v-for="(label, index) in calendarLabels" :key="index" :color="label.color" transparent class="mr-2 mb-2">{{ label.text }}</vs-chip>
              </div>
            </div>
          </div>

          <!-- Vista anual: los 12 meses; los días con eventos van marcados. Un clic abre ese mes -->
          <div v-if="calendarView === 'year'" class="ev-anio">
            <div v-for="m in mesesAnio" :key="m.indice" class="ev-mes">
              <vs-button class="ev-mes-titulo" type="flat" color="primary" @click="irAlMes(m.indice)">{{ m.nombre }}</vs-button>
              <div class="ev-mes-grid">
                <span v-for="(l, i) in letrasDias" :key="'l' + i" class="ev-mes-letra">{{ l }}</span>
                <template v-for="(c, i) in m.celdas">
                  <span v-if="!c" :key="'v' + i"></span>
                  <vs-button v-else :key="'d' + i" class="ev-mes-dia" radius
                    :type="c.hoy ? 'filled' : 'flat'" :color="c.hoy ? 'primary' : (c.color ? c.color : 'dark')"
                    :title="c.titulos" :aria-label="c.titulos ? c.dia + ': ' + c.titulos : String(c.dia)"
                    @click="irAlMes(m.indice)">{{ c.dia }}</vs-button>
                </template>
              </div>
            </div>
          </div>
        </div>
      </calendar-view>
    </vx-card>

    <!-- CREAR / EDITAR EVENTO -->
    <vs-prompt
        class="calendar-event-dialog"
        :title="id != 0 ? 'Editar evento' : 'Nuevo evento'"
        :buttons-hidden="true"
        :active.sync="activePromptAddEvent">

        <div v-if="activePromptAddEvent" class="ev-form">
          <!-- Título -->
          <vs-input class="w-full" label="Título del evento *" v-model="title" placeholder="Ej. Reunión con padres de familia" maxlength="150" autocomplete="off" />

          <!-- Prioridad -->
          <div class="ev-campo">
            <label class="vs-input--label">Prioridad</label>
            <ul class="ev-prioridad" role="radiogroup" aria-label="Prioridad">
              <li v-for="(label, index) in calendarLabels" :key="index">
                <vs-radio v-model="prioridad" :vs-value="label.text" :color="label.color">{{ label.text }}</vs-radio>
              </li>
            </ul>
          </div>

          <!-- Fechas -->
          <div class="ev-fila">
            <div class="ev-campo">
              <label class="vs-input--label">Fecha de inicio *</label>
              <datepicker class="ev-fecha" name="start-date" v-model="startDate" :language="langEs" format="d MMM yyyy" :monday-first="true" @input="formatoFechas()" :disabled="disabledFrom"></datepicker>
            </div>
            <div class="ev-campo">
              <label class="vs-input--label">Fecha de fin *</label>
              <datepicker class="ev-fecha" name="end-date" v-model="endDate" :language="langEs" format="d MMM yyyy" :monday-first="true" :disabledDates="disabledDatesTo" @input="formatoFechas()"></datepicker>
            </div>
          </div>

          <!-- Horas -->
          <div class="ev-fila">
            <div class="ev-campo">
              <label class="vs-input--label">Hora de inicio *</label>
              <flat-pickr class="w-full" :config="configdateTimePicker" v-model="hora_inicio" placeholder="--:--"/>
            </div>
            <div class="ev-campo">
              <label class="vs-input--label">Hora de fin *</label>
              <flat-pickr class="w-full" :config="configdateTimePicker" v-model="hora_fin" placeholder="--:--"/>
            </div>
          </div>

          <!-- Descripción -->
          <vs-textarea class="w-full" label="Descripción *" name="event-url" rows="3" v-model="url" placeholder="¿De qué trata? Lugar, enlace de la reunión, notas…" />

          <!-- Acciones -->
          <div class="ev-acciones">
            <vs-button v-if="id != 0" :type="confirmarEliminar ? 'filled' : 'flat'" color="danger" icon-pack="feather" icon="icon-trash" @click="pedirEliminar">
              {{ confirmarEliminar ? '¿Seguro? Eliminar' : 'Eliminar' }}
            </vs-button>
            <span class="ev-espacio"></span>
            <vs-button color="primary" type="border" @click="activePromptAddEvent = false">Cancelar</vs-button>
            <vs-button color="primary" :disabled="guardando" @click="addEvent">{{ id != 0 ? 'Guardar cambios' : 'Crear evento' }}</vs-button>
          </div>
        </div>

    </vs-prompt>

  </div>
</template>

<script>
import { CalendarView, CalendarViewHeader } from 'vue-simple-calendar'
import moduleCalendar from '@/store/calendar/moduleCalendar.js'

import moment from 'moment'
import Datepicker from 'vuejs-datepicker'
import flatPickr from 'vue-flatpickr-component';
import 'flatpickr/dist/flatpickr.css';
import { en, he, es } from 'vuejs-datepicker/src/locale'

import 'vue-simple-calendar/static/css/default.css' // ultimo import: con require se cargaba despues de los demas
export default {
  components: {
    CalendarView,
    CalendarViewHeader,
    Datepicker,
    flatPickr
  },
  data () {
    return {
      usuario: [],
      showDate: new Date(),
      disabledFrom: false,
      titulo: '',
      id: 0,
      title: '',
      startDate: '',
      endDate: '',
      labelLocal: {text: 'Baja', color: 'success'},
      startDate_send: '',
      endDate_sed: '',
      langHe: he,
      langEn: en,
      langEs: es,
      confirmarEliminar: false,
      guardando: false,

      url: '',
      calendarView: 'month',

      activePromptAddEvent: false,
      label_cancel: 'Cancelar',
      calendarViewTypes: [
        {
          label: 'Mes',
          val: 'month'
        },
        {
          label: 'Semana',
          val: 'week'
        },
        {
          label: 'Año',
          val: 'year'
        }
      ],
      time: null,
      configdateTimePicker: {
        enableTime: true,
        enableSeconds: false,
        noCalendar: true
      },
      hora_inicio: '',
      hora_fin: '',
    }
  },
  computed: {
    tituloMes () {
      if (this.calendarView === 'year') return String(this.showDate.getFullYear())
      const t = new Intl.DateTimeFormat('es-EC', { month: 'long', year: 'numeric' }).format(this.showDate)
      return t.charAt(0).toUpperCase() + t.slice(1)
    },
    // Mayor cantidad de eventos en un mismo día del mes visible: da el alto de las filas para que no se corten
    maxEventosDia () {
      const base = new Date(this.showDate.getFullYear(), this.showDate.getMonth(), 1)
      const desde = new Date(base.getFullYear(), base.getMonth(), -6)
      const hasta = new Date(base.getFullYear(), base.getMonth() + 1, 7)
      let max = 1
      Object.keys(this.eventosPorDia).forEach(k => {
        const [y, m, d] = k.split('-').map(Number)
        const f = new Date(y, m - 1, d)
        if (f >= desde && f <= hasta) max = Math.max(max, this.eventosPorDia[k].titulos.length)
      })
      return max
    },
    letrasDias () {
      return ['D', 'L', 'M', 'M', 'J', 'V', 'S']
    },
    // Día (AAAA-MM-DD) → color y títulos de sus eventos
    eventosPorDia () {
      const p = (n) => String(n).padStart(2, '0')
      const aFecha = (t) => {
        if (!t) return null
        const [y, m, d] = String(t).split(' ')[0].split('-').map(Number)
        return y ? new Date(y, m - 1, d) : null
      }
      const mapa = {}
      ;(this.simpleCalendarEvents || []).forEach(e => {
        const ini = aFecha(e.startDate)
        if (!ini) return
        const fin = aFecha(e.endDate) || ini
        const color = String(e.classes || 'event-primary').replace('event-', '')
        for (let d = new Date(ini); d <= fin && d - ini < 366 * 86400000; d.setDate(d.getDate() + 1)) {
          const k = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate())
          if (!mapa[k]) mapa[k] = { color, titulos: [] }
          mapa[k].titulos.push(String(e.title || '').replace(/\s*\(\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}\)\s*$/, ''))
        }
      })
      return mapa
    },
    mesesAnio () {
      const anio = this.showDate.getFullYear()
      const p = (n) => String(n).padStart(2, '0')
      const hoy = new Date()
      return Array.from({ length: 12 }, (_, m) => {
        const nombre = new Intl.DateTimeFormat('es-EC', { month: 'long' }).format(new Date(anio, m, 1))
        const vacias = new Date(anio, m, 1).getDay() // domingo primero, como el calendario mensual
        const dias = new Date(anio, m + 1, 0).getDate()
        const celdas = Array(vacias).fill(null)
        for (let d = 1; d <= dias; d++) {
          const ev = this.eventosPorDia[anio + '-' + p(m + 1) + '-' + p(d)]
          celdas.push({
            dia: d,
            hoy: hoy.getFullYear() === anio && hoy.getMonth() === m && hoy.getDate() === d,
            color: ev ? ev.color : '',
            titulos: ev ? ev.titulos.join(' · ') : '',
          })
        }
        return { indice: m, nombre: nombre.charAt(0).toUpperCase() + nombre.slice(1), celdas }
      })
    },
    // Prioridad elegida (por texto) para el grupo de vs-radio; labelLocal conserva texto y color
    prioridad: {
      get () { return this.labelLocal.text },
      set (t) {
        const l = (this.calendarLabels || []).find(x => x.text === t)
        if (l) this.labelLocal = l
      }
    },
    simpleCalendarEvents () {
      return this.$store.state.calendar.events
    },
    disabledDatesTo () {
      return { to: new Date(this.startDate) }
    },
    disabledDatesFrom () {
      return { from: new Date(this.endDate) }
    },
    calendarLabels () {
      return this.$store.state.calendar.eventLabels
    },
    labelColor () {
      return (label) => {
        if      (label === 'business') return 'success'
        else if (label === 'work')     return 'warning'
        else if (label === 'personal') return 'danger'
        else if (label === 'baja')     return 'primary'
      }
    },
    windowWidth () {
      return this.$store.state.windowWidth
    }
  },
  methods: {
    addEvent () {
      // alert(this.title +'_'+ this.startDate_send +'_'+ this.endDate_send +'_'+ this.url +'_'+ this.hora_inicio +'_'+ this.hora_fin)
      if( this.title == '' || this.startDate_send == '' || this.endDate_send == '' || this.url == '' || this.hora_inicio == '' || this.hora_fin == '' ){
        this.$vs.notify({
        text:'Complete todos los campos antes de guardar.',
        color:'warning',
        iconPack: 'feather',
        icon:'icon-alert-triangle'})
        return
      }
      if (this.startDate_send === this.endDate_send && String(this.hora_fin).substring(0,5) <= String(this.hora_inicio).substring(0,5)) {
        this.$vs.notify({
        text:'La hora de fin debe ser posterior a la hora de inicio.',
        color:'warning',
        iconPack: 'feather',
        icon:'icon-alert-triangle'})
        return
      }
      const obj = { idusuario: this.usuario.idusuario, id: this.id, title: this.title, startDate: this.startDate_send, endDate: this.endDate_send, classes: 'event-'+this.labelLocal.color, label: this.labelLocal.text, url: this.url, hora_inicio: this.hora_inicio.substring(0,5), hora_fin: this.hora_fin.substring(0,5) }

      this.guardando = true
      const accion = this.id != 0 ? 'calendar/editEvent' : 'calendar/addEvent'
      Promise.resolve(this.$store.dispatch(accion, obj))
        .then(() => { this.activePromptAddEvent = false })
        .catch(() => {
          this.$vs.notify({ text: 'No se pudo guardar el evento. Intenta de nuevo.', color: 'danger', iconPack: 'feather', icon: 'icon-alert-triangle' })
        })
        .then(() => { this.guardando = false })
    },
    updateMonth (val) {
      if (this.calendarView === 'year') {
        this.showDate = new Date(this.showDate.getFullYear() + val, this.showDate.getMonth(), 1)
        return
      }
      this.showDate = this.$refs.calendar.getIncrementedPeriod(val)
    },
    // Desde la vista anual: abre ese mes en la vista mensual
    irAlMes (mes) {
      this.showDate = new Date(this.showDate.getFullYear(), mes, 1)
      this.calendarView = 'month'
    },
    clearFields () {
      this.title = this.endDate = this.url = ''
      this.id = 0
      this.labelLocal = {text: 'Baja', color: 'success'}
      this.label_cancel = 'Cancelar'
      this.confirmarEliminar = false
      this.guardando = false
    },
    promptAddNewEvent (date) {
      this.disabledFrom = false
      this.addNewEventDialog(date)
    },
    addNewEventDialog (date) {
      this.clearFields()
      this.startDate = date
      this.endDate = date
      this.formatoFechas()
      this.activePromptAddEvent = true
    },
    openAddNewEvent (date) {
      this.disabledFrom = true
      this.addNewEventDialog(date)
    },
    openEditEvent (event) {
      const e = this.$store.getters['calendar/getEvent'](event.id)
      this.id = e.id
      this.title = e.title.split('(')[0]
      this.startDate = e.startDate
      this.endDate = e.endDate
      this.url = e.url
      this.labelLocal = {text: e.label, color: e.classes.split('-')[1]}
      this.startDate_send = this.startDate
      this.endDate_send = this.endDate
      this.hora_inicio = e.hora_inicio
      this.hora_fin = e.hora_fin
      this.label_cancel = 'Remover'
      this.confirmarEliminar = false
      this.activePromptAddEvent = true
    },
    removeEvent () {
      if( this.id == 0 ){return}
      this.$store.dispatch('calendar/removeEvent', this.id)
    },
    // Primer clic pide confirmar; el segundo elimina el evento
    pedirEliminar () {
      if (!this.confirmarEliminar) {
        this.confirmarEliminar = true
        setTimeout(() => { this.confirmarEliminar = false }, 4000)
        return
      }
      this.removeEvent()
      this.activePromptAddEvent = false
      this.confirmarEliminar = false
    },
    eventDragged (event, date) {
      const e = this.$store.getters['calendar/getEvent'](event.id)
      this.$store.dispatch('calendar/eventDragged', {event, date})
    },
    formatoFechas(){
      this.startDate_send =  moment(this.startDate, 'DD/MM/YYYY HH:mm:ss').format('YYYY-MM-DD HH:mm:ss');
      this.endDate_send =  moment(this.endDate, 'DD/MM/YYYY HH:mm:ss').format('YYYY-MM-DD HH:mm:ss');
      // alert(' frmat:  '+this.endDate_send)
    }
  },
  created () {
    this.usuario = JSON.parse(localStorage.getItem('usuario'));

    this.$store.registerModule('calendar', moduleCalendar)
    this.$store.dispatch('calendar/fetchEvents')
    this.$store.dispatch('calendar/fetchEventLabels')
  },
  beforeDestroy () {
    // vs-prompt se mueve a <body>: al salir se quita para que no quede abierto
    this.$children.forEach(c => { if (['VsPrompt', 'VsPopup'].indexOf(c.$options.name) > -1 && c.$el && c.$el.parentNode) c.$el.parentNode.removeChild(c.$el) })
    this.$store.unregisterModule('calendar')
  }
}
</script>

<style lang="scss">
@import "@/assets/scss/vuexy/apps/simple-calendar.scss";

/* Sin alto fijo: el calendario crece con sus semanas (antes se cortaba según el alto de la ventana) */
#simple-calendar-app .vx-card { height: auto; }
#simple-calendar-app .theme-default.cv-wrapper { height: auto; overflow: visible; }
/* Las celdas llenan toda la fila aunque esta crezca por tener varios eventos */
#simple-calendar-app .theme-default .cv-weeks .cv-week .cv-day { height: auto; align-self: stretch; }

/* Vista anual (solo acomodo: los botones son vs-button) */
#simple-calendar-app .ev-vista-anio .cv-header-days,
#simple-calendar-app .ev-vista-anio .cv-weeks { display: none; }
.ev-anio { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px 24px; margin-top: 8px; }
.ev-mes { min-width: 0; }
.ev-mes-titulo { margin-bottom: 6px; }
.ev-mes-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; text-align: center; }
.ev-mes-letra { font-size: 0.65rem; font-weight: 600; opacity: 0.6; padding-bottom: 2px; }
.ev-mes-grid .ev-mes-dia.vs-button { width: 100%; aspect-ratio: 1 / 1; padding: 0; font-size: 0.72rem; }
.ev-mes-grid .ev-mes-dia .vs-button-text { padding: 0; }
@media (max-width: 1024px) { .ev-anio { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 640px) { .ev-anio { grid-template-columns: repeat(2, 1fr); gap: 16px; } }

/* Modal de evento (solo acomodo) */
.calendar-event-dialog .vs-dialog { max-width: 520px; width: 94vw; overflow: visible; }
.ev-form { display: flex; flex-direction: column; gap: 16px; text-align: left; }
.ev-campo { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.ev-fila { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.ev-fecha { width: 100%; }
.ev-fecha input { width: 100%; }
.ev-prioridad { display: flex; flex-wrap: wrap; gap: 8px 16px; margin: 0; padding: 0; list-style: none; }
.ev-acciones { display: flex; align-items: center; gap: 8px; margin-top: 4px; }
.ev-espacio { flex: 1; }

@media (max-width: 480px) {
  .ev-fila { grid-template-columns: 1fr; }
  .ev-acciones { flex-wrap: wrap; }
}
</style>
