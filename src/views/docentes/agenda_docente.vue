<template>
  <div id="simple-calendar-app" :style="{ '--ev-n': maxEventosDia }">
    <div class="vx-card" :class="{ 'ev-vista-anio': calendarView === 'year' }">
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
              <vs-button icon-pack="feather" class="mr-2" color="dark" style="padding: 7px 10px 7px 10px; font-size: 14px;" icon="icon-plus" @click="promptAddNewEvent(new Date())">Crear evento</vs-button>
              <vs-button color="dark" type="border" style="padding: 7px 10px 7px 10px; font-size: 14px;" @click="showDate = new Date()">Hoy</vs-button>
            </div>

            <!-- Current Month -->
            <div class="vx-col sm:w-1/3 w-full sm:my-0 my-3 flex sm:justify-end justify-center order-last">
              <div class="flex items-center">
                <feather-icon
                  :icon="$vs.rtl ? 'ChevronRightIcon' : 'ChevronLeftIcon'"
                  @click="updateMonth(-1)"
                  svgClasses="w-5 h-5 m-1"
                  class="cursor-pointer bg-primary text-white rounded-full" />

                <span class="mx-3 text-xl font-medium whitespace-no-wrap">{{ tituloMes }}</span>

                <feather-icon
                  :icon="$vs.rtl ? 'ChevronLeftIcon' : 'ChevronRightIcon'"
                  @click="updateMonth(1)"
                  svgClasses="w-5 h-5 m-1"
                  class="cursor-pointer bg-primary text-white rounded-full" />
              </div>
            </div>

            <div class="vx-col sm:w-1/3 w-full flex justify-center">
              <template v-for="(view, index) in calendarViewTypes">
                <vs-button
                  v-if="calendarView === view.val"
                  :key="String(view.val) + 'filled'"
                  type="filled" style="padding: 7px 10px 7px 10px !important; font-size: 14px;"
                  class="p-3 md:px-8 md:py-3" 
                  :class="{'border-l-0': index, 'rounded-r-none': calendarViewTypes.length !== index+1}"
                  @click="calendarView = view.val"
                  >{{ view.label }}</vs-button>
                <vs-button
                  v-else
                  :key="String(view.val) + 'border'"
                  type="line" style="padding: 7px 10px 7px 10px !important; font-size: 14px;"
                  class="p-3 md:px-8 md:py-3"
                  :class="{'border-l-0': index, 'rounded-r-none': calendarViewTypes.length !== index+1}"
                  @click="calendarView = view.val"
                  >{{ view.label }}</vs-button>
              </template>

            </div>
          </div>
            
          <div class="vx-row sm:flex hidden mt-4">
            <div class="vx-col w-full flex">
              <!-- Labels -->
              <!-- {{calendarLabels}} -->
              <div class="flex flex-wrap sm:justify-start justify-center">
                  <div v-for="(label, index) in calendarLabels" :key="index" class="flex items-center mr-4 mb-2">
                      <div class="h-3 w-3 inline-block rounded-full mr-2" :class="'bg-' + label.color"></div>
                      <span>{{ label.text }}</span>
                  </div>
              </div>
            </div>
          </div>

          <!-- Vista anual: los 12 meses; los días con eventos van marcados. Un clic abre ese mes -->
          <div v-if="calendarView === 'year'" class="ev-anio">
            <div v-for="m in mesesAnio" :key="m.indice" class="ev-mes">
              <button type="button" class="ev-mes-titulo" @click="irAlMes(m.indice)">{{ m.nombre }}</button>
              <div class="ev-mes-grid">
                <span v-for="(l, i) in letrasDias" :key="'l' + i" class="ev-mes-letra">{{ l }}</span>
                <template v-for="(c, i) in m.celdas">
                  <span v-if="!c" :key="'v' + i"></span>
                  <button v-else :key="'d' + i" type="button" class="ev-mes-dia"
                    :class="{ 'ev-mes-hoy': c.hoy, 'ev-mes-evento': c.color }"
                    :title="c.titulos"
                    @click="irAlMes(m.indice)">
                    {{ c.dia }}
                    <span v-if="c.color" class="ev-mes-punto" :class="'bg-' + c.color"></span>
                  </button>
                </template>
              </div>
            </div>
          </div>
        </div>
      </calendar-view>
    </div>

    <!-- CREAR / EDITAR EVENTO -->
    <vs-prompt
        class="calendar-event-dialog"
        :title="id != 0 ? 'Editar evento' : 'Nuevo evento'"
        :buttons-hidden="true"
        :active.sync="activePromptAddEvent">

        <div class="ev-form">
          <!-- Título -->
          <div class="ev-campo">
            <label class="ev-label" for="ev-titulo">Título del evento *</label>
            <input id="ev-titulo" class="ev-input" type="text" v-model="title" placeholder="Ej. Reunión con padres de familia" maxlength="150" autocomplete="off">
          </div>

          <!-- Prioridad -->
          <div class="ev-campo">
            <span class="ev-label">Prioridad</span>
            <div class="ev-prioridad" role="radiogroup" aria-label="Prioridad">
              <button v-for="(label, index) in calendarLabels" :key="index" type="button" role="radio"
                :aria-checked="String(labelLocal.text === label.text)"
                class="ev-pill" :class="{ 'ev-pill-activa': labelLocal.text === label.text, ['ev-pill-' + label.color]: true }"
                @click="labelLocal = label">
                <span class="ev-punto" :class="'bg-' + label.color"></span>{{ label.text }}
              </button>
            </div>
          </div>

          <!-- Fechas -->
          <div class="ev-fila">
            <div class="ev-campo">
              <label class="ev-label">Fecha de inicio *</label>
              <datepicker class="ev-fecha" name="start-date" v-model="startDate" :language="langEs" format="d MMM yyyy" :monday-first="true" @input="formatoFechas()" :disabled="disabledFrom"></datepicker>
            </div>
            <div class="ev-campo">
              <label class="ev-label">Fecha de fin *</label>
              <datepicker class="ev-fecha" name="end-date" v-model="endDate" :language="langEs" format="d MMM yyyy" :monday-first="true" :disabledDates="disabledDatesTo" @input="formatoFechas()"></datepicker>
            </div>
          </div>

          <!-- Horas -->
          <div class="ev-fila">
            <div class="ev-campo">
              <label class="ev-label">Hora de inicio *</label>
              <flat-pickr class="ev-input" :config="configdateTimePicker" v-model="hora_inicio" placeholder="--:--"/>
            </div>
            <div class="ev-campo">
              <label class="ev-label">Hora de fin *</label>
              <flat-pickr class="ev-input" :config="configdateTimePicker" v-model="hora_fin" placeholder="--:--"/>
            </div>
          </div>

          <!-- Descripción -->
          <div class="ev-campo">
            <label class="ev-label" for="ev-descripcion">Descripción *</label>
            <textarea id="ev-descripcion" class="ev-input ev-textarea" name="event-url" rows="3" v-model="url" placeholder="¿De qué trata? Lugar, enlace de la reunión, notas…"></textarea>
          </div>

          <!-- Acciones -->
          <div class="ev-acciones">
            <button v-if="id != 0" type="button" class="ev-btn ev-btn-eliminar" :class="{ 'ev-btn-confirmar': confirmarEliminar }" @click="pedirEliminar">
              <feather-icon icon="TrashIcon" svgClasses="w-4 h-4" />
              {{ confirmarEliminar ? '¿Seguro? Eliminar' : 'Eliminar' }}
            </button>
            <span class="ev-espacio"></span>
            <button type="button" class="ev-btn ev-btn-sec" @click="activePromptAddEvent = false">Cancelar</button>
            <button type="button" class="ev-btn ev-btn-pri" :disabled="guardando" @click="addEvent">{{ id != 0 ? 'Guardar cambios' : 'Crear evento' }}</button>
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

/* Vista anual */
#simple-calendar-app .ev-vista-anio .cv-header-days,
#simple-calendar-app .ev-vista-anio .cv-weeks { display: none; }
.ev-anio { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px 24px; margin-top: 8px; }
.ev-mes { min-width: 0; }
.ev-mes-titulo {
  display: block; margin-bottom: 6px; padding: 0; background: none; border: 0;
  font-size: 0.9rem; font-weight: 600; color: #0f172a; cursor: pointer;
}
.ev-mes-titulo:hover { color: rgba(var(--vs-primary), 1); }
.ev-mes-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; text-align: center; }
.ev-mes-letra { font-size: 0.65rem; font-weight: 600; color: #94a3b8; padding-bottom: 2px; }
.ev-mes-dia {
  position: relative; aspect-ratio: 1 / 1; padding: 0; font-size: 0.72rem; color: #475569;
  background: none; border: 0; border-radius: 50%; cursor: pointer;
}
.ev-mes-dia:hover { background: #f1f5f9; }
.ev-mes-evento { font-weight: 700; color: #0f172a; background: #eff6ff; }
.ev-mes-hoy { color: #fff !important; background: rgba(var(--vs-primary), 1) !important; font-weight: 700; }
.ev-mes-punto { position: absolute; left: 50%; bottom: 1px; width: 4px; height: 4px; margin-left: -2px; border-radius: 50%; }
.ev-mes-hoy .ev-mes-punto { background: #fff !important; }
@media (max-width: 1024px) { .ev-anio { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 640px) { .ev-anio { grid-template-columns: repeat(2, 1fr); gap: 16px; } }

/* Modal de evento */
.calendar-event-dialog {
  .vs-dialog { max-width: 520px; width: 94vw; border-radius: 16px; overflow: visible; }
  .vs-dialog-text { padding: 4px 24px 24px !important; }
  .vs-dialog > header, .vs-dialog header { padding: 18px 24px 8px; background: #fff; border-bottom: 0; }
  .vs-dialog header h3 { margin: 0; padding: 0 !important; font-size: 1.15rem; font-weight: 600; color: #0f172a; text-align: left; }
}
.ev-form { display: flex; flex-direction: column; gap: 16px; text-align: left; }
.ev-campo { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.ev-fila { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.ev-label { font-size: 0.8rem; font-weight: 600; color: #475569; }
.ev-input,
.ev-fecha input {
  width: 100%;
  height: 40px;
  padding: 9px 12px;
  font-family: inherit;
  font-size: 0.9rem;
  color: #0f172a;
  background: #fff;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  outline: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
.ev-input::placeholder { color: #94a3b8; }
.ev-input:focus,
.ev-fecha input:focus { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.ev-input:disabled,
.ev-fecha input:disabled { background: #f1f5f9; color: #64748b; cursor: not-allowed; }
.ev-textarea { resize: vertical; height: auto; min-height: 84px; }
.ev-fecha { width: 100%; }

/* Prioridad */
.ev-prioridad { display: flex; flex-wrap: wrap; gap: 8px; }
.ev-pill {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 5px 12px;
  font-size: 0.82rem; font-weight: 500; color: #475569;
  background: #fff; border: 1px solid #e2e8f0; border-radius: 999px;
  cursor: pointer; transition: all 0.15s ease;
}
.ev-pill:hover { border-color: #cbd5e1; background: #f8fafc; }
.ev-punto { width: 9px; height: 9px; border-radius: 50%; display: inline-block; }
.ev-pill-activa { color: #0f172a; font-weight: 600; box-shadow: 0 0 0 2px #fff, 0 0 0 4px currentColor; }
.ev-pill-activa.ev-pill-danger { border-color: #ef4444; background: #fef2f2; color: #b91c1c; }
.ev-pill-activa.ev-pill-warning { border-color: #f59e0b; background: #fffbeb; color: #b45309; }
.ev-pill-activa.ev-pill-primary { border-color: #3b82f6; background: #eff6ff; color: #1d4ed8; }
.ev-pill-activa.ev-pill-success { border-color: #22c55e; background: #f0fdf4; color: #15803d; }
.ev-pill-activa { box-shadow: none; }

/* Acciones */
.ev-acciones { display: flex; align-items: center; gap: 8px; margin-top: 4px; padding-top: 16px; border-top: 1px solid #eef2f7; }
.ev-espacio { flex: 1; }
.ev-btn {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 9px 16px; font-size: 0.875rem; font-weight: 500;
  border-radius: 10px; border: 1px solid transparent; cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;
}
.ev-btn:disabled { opacity: 0.6; cursor: wait; }
.ev-btn-pri { color: #fff; background: rgba(var(--vs-primary), 1); }
.ev-btn-pri:hover:not(:disabled) { filter: brightness(0.92); }
.ev-btn-sec { color: #475569; background: #fff; border-color: #cbd5e1; }
.ev-btn-sec:hover { background: #f8fafc; }
.ev-btn-eliminar { color: #dc2626; background: transparent; }
.ev-btn-eliminar:hover { background: #fef2f2; }
.ev-btn-confirmar { color: #fff; background: #dc2626; }
.ev-btn-confirmar:hover { background: #b91c1c; }

@media (max-width: 480px) {
  .ev-fila { grid-template-columns: 1fr; }
  .ev-acciones { flex-wrap: wrap; }
}
</style>
