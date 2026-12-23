﻿<template>
  <div class="dh">
    <div v-if="menu == 0">
      <vx-card
        title="Evaluación Salle"
        title-color="success"
        class="mb-6"
        v-if="ObjectInstitucion.tipo_institucion == 2 && verEvaluacionSalle">
        <div>
          <listaEvaluacionesVue/>
        </div>
      </vx-card>

      <!-- Saludo -->
      <h1 class="dh-saludo">{{ saludo }}, {{ primerNombre }}</h1>
      <p class="dh-sub">¿Qué quieres hacer hoy?</p>

      <!-- Accesos principales -->
      <nav class="dh-accesos" aria-label="Accesos principales">
        <vx-card v-for="a in accesos" :key="a.titulo" class="dh-tarjeta" role="link" tabindex="0" :aria-label="a.titulo" @click="a.accion()" @keyup.enter.self="a.accion()">
          <div class="dh-fila">
            <vs-avatar :color="a.color" icon-pack="feather" :icon="a.icono" size="large" />
            <div class="dh-texto">
              <span class="dh-acceso-titulo">
                {{ a.titulo }}
                <vs-chip v-if="a.aviso" color="danger">Respuesta nueva</vs-chip>
              </span>
              <span class="dh-acceso-desc">{{ a.texto }}</span>
            </div>
            <feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" class="dh-flecha" />
          </div>
        </vx-card>
      </nav>

      <div class="dh-cuerpo">
        <!-- Libros: un clic para entrar -->
        <section class="dh-libros" aria-labelledby="dh-t-libros">
          <h2 id="dh-t-libros" class="dh-titulo">Continúa con tus libros</h2>
          <div v-if="seriesDisponibles.length > 1" class="dh-series" role="group" aria-label="Filtrar por serie">
            <button type="button" class="dh-serie" :class="{ 'dh-serie-activa': !serie }" @click="serie = null">Todos</button>
            <button v-for="s in seriesDisponibles" :key="s.id" type="button" class="dh-serie dh-serie-cap"
              :class="{ 'dh-serie-activa': serie === s.id }" @click="serie = s.id">{{ s.nombre.toLowerCase() }}</button>
          </div>
          <div v-if="!librosCargados" class="dh-grid-libros">
            <div v-for="i in 6" :key="i" class="dh-esqueleto dh-esqueleto-libro"></div>
          </div>
          <vx-card v-else-if="!librosVisibles.length" class="dh-vacio">
            Aún no tienes libros en este periodo. Cuando tu institución te los asigne aparecerán aquí.
          </vx-card>
          <ul v-else class="dh-grid-libros">
            <li v-for="l in librosFiltrados.slice(0, 6)" :key="l.idlibro">
              <vx-card class="dh-libro" role="link" tabindex="0" :aria-label="l.nombrelibro" @click="irDesgloseLibro(l)" @keyup.enter.self="irDesgloseLibro(l)">
                <div slot="no-body">
                  <div class="dh-portada-caja"><img class="dh-portada" :src="portada(l)" :alt="l.nombrelibro" loading="lazy" @error="$event.target.style.visibility = 'hidden'"></div>
                  <p class="dh-libro-nombre">{{ l.nombrelibro }}</p>
                </div>
              </vx-card>
            </li>
          </ul>
        </section>

        <!-- Agenda -->
        <section class="dh-prox" aria-labelledby="dh-t-agenda">
          <h2 id="dh-t-agenda" class="dh-titulo">Lo que viene</h2>
          <vx-card class="dh-caja">
            <div v-if="!agendaCargada" class="dh-prox-esqueleto">
              <div v-for="i in 3" :key="i" class="dh-esqueleto dh-esqueleto-fila"></div>
            </div>
            <div v-else-if="!proximos.length" class="dh-prox-vacio">
              <span>No tienes eventos próximos.</span>
              <vs-button type="flat" color="primary" @click="irAgenda()">Anotar uno</vs-button>
            </div>
            <ul v-else class="dh-prox-lista">
              <li v-for="e in proximos.slice(0, 3)" :key="e.id" class="dh-evento" role="link" tabindex="0" @click="irAgenda()" @keyup.enter.self="irAgenda()">
                <vs-chip color="primary" transparent class="dh-fecha">{{ mesCorto(e.fecha) }} {{ e.fecha.getDate() }}</vs-chip>
                <div class="dh-evento-texto">
                  <span class="dh-evento-titulo">{{ e.titulo }}</span>
                  <span class="dh-evento-hora" v-if="e.hora_inicio">
                    <feather-icon icon="ClockIcon" svgClasses="w-3 h-3" class="mr-1" /> {{ e.hora_inicio }} – {{ e.hora_fin }}
                  </span>
                </div>
              </li>
            </ul>
          </vx-card>
        </section>
      </div>

      <!-- Calendario completo (crear, editar y ver eventos) -->
      <section ref="agenda" class="dh-agenda" aria-labelledby="dh-t-calendario">
        <h2 id="dh-t-calendario" class="dh-titulo">Mi agenda</h2>
        <Agenda/>
      </section>
    </div>

    <vx-card
      title="Listado de Necesidades Educativas"
      v-else
    >
      <vs-button type="border" color="primary" @click="menu = 0;">← Regresar</vs-button>
      <NeetDocenteVue :arregloAsignados="arregloAsignados" :arregloTemas="arregloTemas"/>
    </vx-card>
  </div>
</template>
<script>
import Agenda from '../docentes/agenda_docente.vue'
import VxCard from '../../components/vx-card/VxCard.vue'
import NeetDocenteVue from '@/views/home/neet/NeetDocente'
import NeetRepository from '@/repositories/NeetRepository'
import listaEvaluacionesVue from '../salle/docente/evaluaciones/listaEvaluaciones.vue'

/**
 * Home del docente (mismo diseño que el Inicio del docente en el Aula v3):
 * saludo, accesos grandes (libros, cursos, agenda, ayuda y necesidades educativas si tiene),
 * los libros para entrar con un clic y lo que viene en la agenda. El calendario completo queda debajo.
 */
export default {
    data() {
      return{
        usuario: {},
        libros: [],
        librosCargados: false,
        serie: null,
        series: [],
        agendaCargada: false,
        tickets: [],
        //variables para necesidades educativas
        arregloAsignados:[],
        menu:0,
        arregloTemas:[],
        //fin variables para necesidades educativas
      }
    },
    components:{
      Agenda,
      VxCard,
      NeetDocenteVue,
      listaEvaluacionesVue,
    },
    props:{
      ObjectInstitucion:{
        type:Object,
        default:function(){
          return {}
        }
      },
      verEvaluacionSalle:{
        type:[Boolean, Object],
        default:false
      }
    },
    computed: {
      saludo() {
        const h = new Date().getHours()
        return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'
      },
      primerNombre() {
        const n = String((this.usuario && this.usuario.nombres) || '').trim().split(/\s+/)[0] || ''
        return n.charAt(0).toUpperCase() + n.slice(1).toLowerCase()
      },
      // Misma regla que docentes/libros2.vue: solo libros con libro web
      librosVisibles() {
        return this.libros.filter(l => l.weblibro && String(l.weblibro).length > 3)
      },
      // Series de los libros del docente (filtro pequeño sobre los libros)
      seriesDisponibles() {
        const vistas = {}
        this.series.forEach(s => {
          if (this.librosVisibles.some(l => Number(l.id_serie) === Number(s.id_serie))) vistas[Number(s.id_serie)] = String(s.nombre_serie)
        })
        return Object.keys(vistas).map(id => ({ id: Number(id), nombre: vistas[id] }))
      },
      librosFiltrados() {
        return this.serie ? this.librosVisibles.filter(l => Number(l.id_serie) === this.serie) : this.librosVisibles
      },
      proximos() {
        const hoy = new Date()
        hoy.setHours(0, 0, 0, 0)
        const aFecha = (s) => {
          if (!s) return null
          const [y, m, d] = String(s).split(' ')[0].split('-').map(Number)
          return y ? new Date(y, m - 1, d) : null
        }
        return ((this.$store.state.calendar || {}).events || [])
          .map(e => {
            const fecha = aFecha(e.startDate)
            const fin = aFecha(e.endDate) || fecha
            return {
              id: e.id,
              fecha,
              titulo: String(e.title || '').replace(/\s*\(\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}\)\s*$/, ''),
              hora_inicio: e.hora_inicio,
              hora_fin: e.hora_fin,
              pasado: fecha ? fin < hoy : true,
            }
          })
          .filter(e => e.fecha && !e.pasado)
          .sort((a, b) => a.fecha - b.fecha || String(a.hora_inicio).localeCompare(String(b.hora_inicio)))
      },
      deHoy() {
        return this.proximos.filter(e => e.fecha.toDateString() === new Date().toDateString())
      },
      respuestasNuevas() {
        return this.tickets.filter(t => String(t.estado) === '1' && Number(t.cantidad_tickets_usuario) < Number(t.cantidad)).length
      },
      accesos() {
        const lista = [
          { titulo: 'Mis libros', texto: 'Abre tus libros, guías y recursos de cada unidad.', icono: 'icon-book-open', color: 'primary', accion: this.irLibros },
          { titulo: 'Mis cursos', texto: 'Mira todos tus cursos, comparte el código y entra a cada uno.', icono: 'icon-users', color: 'success', accion: this.irCurso },
        ]
        if (this.arregloAsignados.length > 0) {
          lista.push({
            titulo: 'Necesidades educativas', icono: 'icon-heart', color: 'primary', accion: this.irNecesidades,
            texto: `Tienes ${this.arregloAsignados.length} ${this.arregloAsignados.length === 1 ? 'material asignado' : 'materiales asignados'}.`,
          })
        }
        lista.push(
          {
            titulo: 'Agenda', icono: 'icon-calendar', color: 'warning', accion: this.irAgenda,
            texto: !this.agendaCargada ? 'Tus reuniones y recordatorios.' : this.deHoy.length ? `Hoy tienes ${this.deHoy.length} ${this.deHoy.length === 1 ? 'evento' : 'eventos'}.` : 'Nada para hoy. Anota tus reuniones y entregas.',
          },
          {
            titulo: 'Pedir ayuda', icono: 'icon-life-buoy', color: 'danger', accion: this.irAyuda, aviso: this.respuestasNuevas > 0,
            texto: this.respuestasNuevas ? 'Soporte te respondió. Entra a leer la respuesta.' : '¿Algo no funciona? Escríbele al equipo de soporte.',
          },
        )
        return lista
      },
    },
    methods: {
      portada(l) {
        return l.weblibro != null
          ? this.$data_url + 'archivos/upload/libro/' + l.weblibro + '/' + l.portada
          : this.$data_url + 'tareas/img/' + l.portada
      },
      mesCorto(fecha) {
        return new Intl.DateTimeFormat('es-EC', { month: 'short' }).format(fecha).replace('.', '')
      },
      //libros del docente (mismo servicio que docentes/libros2.vue)
      getLibros() {
        const me = this
        this.$http.get(this.$server_url + 'libros?idusuario=' + me.usuario.idusuario + '&periodo_id=' + localStorage.periodo_id)
          .then(function (response) {
            me.libros = response.data
            me.librosCargados = true
          })
          .catch(function () { me.librosCargados = true })
      },
      // nombres de las series (mismo servicio que docentes/libros2.vue)
      getSeries() {
        const me = this
        this.$http.get(this.$server_url + 'series_libros_doc/' + me.usuario.idusuario)
          .then(function (r) { me.series = Array.isArray(r.data) ? r.data : [] })
          .catch(function () {})
      },
      getAgenda() {
        const me = this
        this.$store.dispatch('calendar/fetchEvents')
          .then(() => { me.agendaCargada = true })
          .catch(() => { me.agendaCargada = true })
      },
      getTickets() {
        const me = this
        this.$http.get(this.$server_url + 'ticket/' + me.usuario.idusuario)
          .then(function (res) { me.tickets = Array.isArray(res.data) ? res.data : [] })
          .catch(function () {})
      },
      getNecesidadesEducativas(){
        let me = this
        const { idusuario,institucion_idInstitucion } = me.usuario
        NeetRepository.getNecesidadesEducativasxUsuario(idusuario,institucion_idInstitucion).then( r => { me.arregloAsignados = r.data })
      },
      //ir a la lista de todos los cursos del docente
      irCurso(){
        this.$router.push('/docente/mis_cursos')
      },
      //ir a la vista de libros
      irLibros(){
        this.$router.push('/docente/libros2')
      },
      //ir a un libro (igual que libros2.vue → irDesgloseLibro)
      irDesgloseLibro(item){
        localStorage.datoUser = localStorage.getItem("usuario")
        localStorage.idlibro = item.idlibro
        localStorage.idasignatura = item.idasignatura
        localStorage.nombreasignatura = item.nombreasignatura
        localStorage.tipo_asignatura = "prolipa"
        this.$router.push('/docente/libro/desgloselibro')
      },
      irAyuda(){
        this.$router.push('/soporte/docente')
      },
      irNecesidades(){
        this.menu = 1
      },
      //baja al calendario completo
      irAgenda(){
        const el = this.$refs.agenda
        if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      },
    },
    created() {
      this.usuario = JSON.parse(localStorage.getItem('usuario')) || {}
    },
    mounted(){
      const me = this
      me.getAgenda()
      me.getTickets()
      me.getNecesidadesEducativas()
      let getPeriodo = localStorage.periodo_id
      if(getPeriodo == undefined || getPeriodo == ""){
        setTimeout(function(){
          me.getLibros(); me.getSeries();
        }, 5000);
      }else{
        me.getLibros(); me.getSeries();
      }
    },
}
</script>

<style scoped>
/* Solo acomodo: tarjetas, avatares, chips y botones son componentes de Vuexy */
.dh-saludo{ margin: 0; font-size: 1.5rem; font-weight: 600; }
.dh-sub{ margin: 4px 0 0; font-size: 0.9rem; opacity: 0.7; }
.dh-titulo{ margin: 0 0 12px; font-size: 1rem; font-weight: 600; }

/* Accesos principales (tarjetas clicables) */
.dh-accesos{ display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 12px; margin-top: 20px; }
.dh-tarjeta, .dh-libro{ margin-bottom: 0; cursor: pointer; transition: transform 0.2s ease, box-shadow 0.2s ease; }
.dh-tarjeta:hover, .dh-libro:hover{ transform: translateY(-2px); box-shadow: 0 6px 18px rgba(15, 23, 42, 0.12); }
.dh-tarjeta:focus-visible, .dh-libro:focus-visible, .dh-evento:focus-visible{ outline: 2px solid rgba(var(--vs-primary), 1); outline-offset: 2px; }
.dh-fila{ display: flex; align-items: flex-start; gap: 16px; }
.dh-texto{ flex: 1; min-width: 0; }
.dh-acceso-titulo{ display: flex; align-items: center; flex-wrap: wrap; gap: 8px; font-weight: 600; }
.dh-acceso-desc{ display: block; margin-top: 4px; font-size: 0.85rem; opacity: 0.7; }
.dh-flecha{ flex-shrink: 0; margin-top: 4px; opacity: 0.4; transition: transform 0.2s ease; }
.dh-tarjeta:hover .dh-flecha{ transform: translateX(2px); }

/* Libros + agenda */
.dh-cuerpo{ display: grid; grid-template-columns: 1fr; gap: 32px; margin-top: 32px; }
.dh-grid-libros{ display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 12px; margin: 0; padding: 0; list-style: none; }
/* Caja de proporción fija: evita que el texto alternativo de la imagen (al cargar) agrande o desalinee las tarjetas */
.dh-portada-caja{ position: relative; width: 100%; padding-top: 100%; overflow: hidden; background: rgba(var(--vs-primary), 0.08); }
.dh-portada{ position: absolute; top: 0; left: 0; width: 100%; height: 100%; object-fit: contain; font-size: 0; color: transparent; }
.dh-libro-nombre{ min-height: 2.6em; box-sizing: content-box;
  margin: 0 0 8px; padding: 8px 10px 0; font-size: 0.75rem; font-weight: 500; line-height: 1.3;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.dh-vacio{ text-align: center; font-size: 0.875rem; }

/* Lo que viene */
.dh-prox-esqueleto{ padding: 4px 0; }
.dh-prox-vacio{ display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 8px; font-size: 0.875rem; }
.dh-prox-lista{ margin: 0; padding: 0; list-style: none; }
.dh-evento{ display: flex; align-items: center; gap: 12px; padding: 10px 0; cursor: pointer; }
.dh-evento + .dh-evento{ border-top: 1px solid rgba(var(--vs-dark), 0.1); }
.dh-fecha{ flex-shrink: 0; margin: 0; text-transform: uppercase; }
.dh-evento-texto{ flex: 1; min-width: 0; }
.dh-evento-titulo{ display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.875rem; font-weight: 500; }
.dh-evento-hora{ display: flex; align-items: center; font-size: 0.75rem; opacity: 0.7; }

/* Esqueletos de carga (Vuexy no trae) */
.dh-esqueleto{ background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 37%, #f1f5f9 63%); background-size: 400% 100%; animation: dh-brillo 1.4s ease infinite; border-radius: 8px; }
.dh-esqueleto-libro{ aspect-ratio: 3 / 5; }
.dh-esqueleto-fila{ height: 40px; margin-bottom: 12px; }
.dh-esqueleto-fila:last-child{ margin-bottom: 0; }
@keyframes dh-brillo{ 0%{ background-position: 100% 50%; } 100%{ background-position: 0 50%; } }
@media (prefers-reduced-motion: reduce){ .dh-esqueleto{ animation: none; } }
body.theme-dark .dh-esqueleto{ background: linear-gradient(90deg, #171e49 25%, #232a5c 37%, #171e49 63%); background-size: 400% 100%; }

/* Calendario completo */
.dh-agenda{ margin-top: 32px; }

@media (min-width: 1280px){ .dh-cuerpo{ grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); } }
@media (min-width: 768px){ .dh-saludo{ font-size: 1.75rem; } }
</style>

<!-- Calendario de la agenda (el componente es de otra vista: estilos sin scope, acotados a .dh-agenda). Solo medidas; los colores los pone el tema de Vuexy -->
<style>
.dh-agenda #simple-calendar-app .theme-default.cv-wrapper{ padding: 20px 24px 24px; }
.dh-agenda #simple-calendar-app .theme-default .cv-weeks .cv-week{ min-height: max(6.5rem, calc(3.2rem + var(--ev-n, 1) * 1.8rem)); }
.dh-agenda #simple-calendar-app .cv-day{ cursor: pointer; }
/* Número del día; el de hoy, en un círculo */
.dh-agenda #simple-calendar-app .cv-day .cv-day-number{
  display: inline-flex; align-items: center; justify-content: center;
  min-width: 1.75rem; height: 1.75rem; margin: 6px; padding: 0 0.3rem;
  font-size: 0.8125rem; font-weight: 500; border-radius: 999px;
}
.dh-agenda #simple-calendar-app .cv-day.today .cv-day-number{ font-weight: 700; color: #fff; background-color: rgba(var(--vs-primary), 1); }
/* Eventos: etiquetas redondeadas y sin pegarse a los bordes */
.dh-agenda #simple-calendar-app .theme-default .cv-weeks .cv-week .cv-event{
  height: 1.5rem; line-height: 1.5rem; margin: 0;
  /* el margen sacaba la etiqueta de la celda y creaba una barra de scroll horizontal: se usa un borde transparente */
  border: 0 solid transparent; border-left-width: 4px; border-right-width: 4px;
  background-clip: padding-box; border-radius: 6px;
  font-size: 0.75rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
/* El fondo de cada prioridad (shorthand con !important) reinicia background-clip: se fuerza para que se vea el espacio entre etiquetas */
.dh-agenda #simple-calendar-app .theme-default .cv-weeks .cv-week .cv-event[class*="event-"]{ background-clip: padding-box !important; }
@media (max-width: 640px){
  .dh-agenda #simple-calendar-app .theme-default.cv-wrapper{ padding: 12px; }
  .dh-agenda #simple-calendar-app .theme-default .cv-weeks .cv-week{ min-height: 4.5rem; }
}

/* Filtro de series: píldoras pequeñas y discretas */
.dh-series { display: flex; flex-wrap: wrap; gap: 6px; margin: -2px 0 10px; }
.dh-serie {
  border: 1px solid #e5e9f0; background: #fff; color: #94a3b8;
  font-size: 11px; line-height: 1; padding: 5px 10px; border-radius: 999px;
  cursor: pointer; transition: color .15s, border-color .15s, background .15s;
}
.dh-serie-cap { text-transform: capitalize; }
.dh-serie:hover { color: #475569; border-color: #cbd5e1; }
.dh-serie-activa { background: #eef3fb; border-color: #c7d6ee; color: #1f4e9e; }
</style>
