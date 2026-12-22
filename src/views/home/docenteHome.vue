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
        <a v-for="a in accesos" :key="a.titulo" href="#" class="dh-acceso" :class="'dh-' + a.color" @click.prevent="a.accion()">
          <span class="dh-acceso-icono">
            <feather-icon :icon="a.icono" svgClasses="w-6 h-6" />
          </span>
          <span class="dh-acceso-texto">
            <span class="dh-acceso-titulo">
              {{ a.titulo }}
              <span v-if="a.aviso" class="dh-punto" title="Respuesta nueva"></span>
            </span>
            <span class="dh-acceso-desc">{{ a.texto }}</span>
          </span>
          <feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" class="dh-flecha" />
        </a>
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
          <p v-else-if="!librosVisibles.length" class="dh-vacio">
            Aún no tienes libros en este periodo. Cuando tu institución te los asigne aparecerán aquí.
          </p>
          <ul v-else class="dh-grid-libros">
            <li v-for="l in librosFiltrados.slice(0, 6)" :key="l.idlibro">
              <a href="#" class="dh-libro" :title="l.nombrelibro" @click.prevent="irDesgloseLibro(l)">
                <img class="dh-portada" :src="portada(l)" :alt="l.nombrelibro" loading="lazy" @error="$event.target.style.visibility = 'hidden'">
                <p class="dh-libro-nombre">{{ l.nombrelibro }}</p>
              </a>
            </li>
          </ul>
        </section>

        <!-- Agenda -->
        <section class="dh-prox" aria-labelledby="dh-t-agenda">
          <h2 id="dh-t-agenda" class="dh-titulo">Lo que viene</h2>
          <div class="dh-caja">
            <div v-if="!agendaCargada" class="dh-prox-esqueleto">
              <div v-for="i in 3" :key="i" class="dh-esqueleto dh-esqueleto-fila"></div>
            </div>
            <a v-else-if="!proximos.length" href="#" class="dh-prox-vacio" @click.prevent="irAgenda()">
              No tienes eventos próximos. <span class="dh-enlace">Anotar uno</span>
            </a>
            <ul v-else class="dh-prox-lista">
              <li v-for="e in proximos.slice(0, 3)" :key="e.id">
                <a href="#" class="dh-evento" @click.prevent="irAgenda()">
                  <span class="dh-fecha">
                    <span class="dh-fecha-mes">{{ mesCorto(e.fecha) }}</span>
                    <span class="dh-fecha-dia">{{ e.fecha.getDate() }}</span>
                  </span>
                  <span class="dh-evento-texto">
                    <span class="dh-evento-titulo">{{ e.titulo }}</span>
                    <span class="dh-evento-hora" v-if="e.hora_inicio">
                      <feather-icon icon="ClockIcon" svgClasses="w-3 h-3" /> {{ e.hora_inicio }} – {{ e.hora_fin }}
                    </span>
                  </span>
                </a>
              </li>
            </ul>
          </div>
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
        type:Object,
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
          { titulo: 'Mis libros', texto: 'Abre tus libros, guías y recursos de cada unidad.', icono: 'BookOpenIcon', color: 'azul', accion: this.irLibros },
          { titulo: 'Mis cursos', texto: 'Crea un curso, comparte el código y revisa evaluaciones.', icono: 'UsersIcon', color: 'verde', accion: this.irCurso },
        ]
        if (this.arregloAsignados.length > 0) {
          lista.push({
            titulo: 'Necesidades educativas', icono: 'HeartIcon', color: 'violeta', accion: this.irNecesidades,
            texto: `Tienes ${this.arregloAsignados.length} ${this.arregloAsignados.length === 1 ? 'material asignado' : 'materiales asignados'}.`,
          })
        }
        lista.push(
          {
            titulo: 'Agenda', icono: 'CalendarIcon', color: 'ambar', accion: this.irAgenda,
            texto: !this.agendaCargada ? 'Tus reuniones y recordatorios.' : this.deHoy.length ? `Hoy tienes ${this.deHoy.length} ${this.deHoy.length === 1 ? 'evento' : 'eventos'}.` : 'Nada para hoy. Anota tus reuniones y entregas.',
          },
          {
            titulo: 'Pedir ayuda', icono: 'LifeBuoyIcon', color: 'rosa', accion: this.irAyuda, aviso: this.respuestasNuevas > 0,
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
      //ir a la vista de cursos y evaluaciones
      irCurso(){
        this.$router.push('/cursosevaluaciones')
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
.dh-saludo{
  margin: 0;
  font-size: 1.5rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: #0f172a;
}
.dh-sub{
  margin: 4px 0 0;
  font-size: 0.9rem;
  color: #64748b;
}
.dh-titulo{
  margin: 0 0 12px;
  font-size: 1rem;
  font-weight: 600;
  color: #0f172a;
}

/* Accesos principales */
.dh-accesos{
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 12px;
  margin-top: 20px;
}
.dh-acceso{
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 20px;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
  color: inherit;
  text-decoration: none;
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
}
.dh-acceso:hover{
  transform: translateY(-2px);
  box-shadow: 0 6px 18px rgba(15, 23, 42, 0.1);
}
.dh-acceso-icono{
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 16px;
}
.dh-acceso-texto{
  flex: 1;
  min-width: 0;
}
.dh-acceso-titulo{
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  color: #0f172a;
}
.dh-acceso-desc{
  display: block;
  margin-top: 4px;
  font-size: 0.85rem;
  color: #64748b;
}
.dh-flecha{
  flex-shrink: 0;
  margin-top: 4px;
  color: #cbd5e1;
  transition: transform 0.2s ease;
}
.dh-acceso:hover .dh-flecha{
  transform: translateX(2px);
}
.dh-punto{
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #ef4444;
}
/* Un color por acceso */
.dh-azul .dh-acceso-icono{ background: #f0f9ff; color: #0369a1; }
.dh-azul:hover{ border-color: #7dd3fc; }
.dh-verde .dh-acceso-icono{ background: #ecfdf5; color: #047857; }
.dh-verde:hover{ border-color: #6ee7b7; }
.dh-ambar .dh-acceso-icono{ background: #fffbeb; color: #b45309; }
.dh-ambar:hover{ border-color: #fcd34d; }
.dh-rosa .dh-acceso-icono{ background: #fff1f2; color: #be123c; }
.dh-rosa:hover{ border-color: #fda4af; }
.dh-violeta .dh-acceso-icono{ background: #f5f3ff; color: #6d28d9; }
.dh-violeta:hover{ border-color: #c4b5fd; }

/* Libros + agenda */
.dh-cuerpo{
  display: grid;
  grid-template-columns: 1fr;
  gap: 32px;
  margin-top: 32px;
}
.dh-grid-libros{
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.dh-libro{
  display: block;
  color: inherit;
  text-decoration: none;
}
.dh-portada{
  display: block;
  width: 100%;
  aspect-ratio: 1 / 1;
  object-fit: cover;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  transition: box-shadow 0.2s ease;
}
.dh-libro:hover .dh-portada{
  box-shadow: 0 4px 14px rgba(15, 23, 42, 0.15);
}
.dh-libro-nombre{
  margin: 6px 0 0;
  font-size: 0.75rem;
  font-weight: 500;
  line-height: 1.3;
  color: #334155;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.dh-vacio{
  margin: 0;
  padding: 24px;
  text-align: center;
  font-size: 0.875rem;
  color: #64748b;
  border: 1px dashed #cbd5e1;
  border-radius: 12px;
}

/* Lo que viene */
.dh-caja{
  overflow: hidden;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
}
.dh-prox-esqueleto{ padding: 16px; }
.dh-prox-vacio{
  display: block;
  padding: 24px;
  text-align: center;
  font-size: 0.875rem;
  color: #64748b;
  text-decoration: none;
}
.dh-prox-vacio:hover{ background: #f8fafc; }
.dh-enlace{ font-weight: 500; color: #4f46e5; }
.dh-prox-lista{ margin: 0; padding: 0; list-style: none; }
.dh-prox-lista li + li{ border-top: 1px solid #f1f5f9; }
.dh-evento{
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  color: inherit;
  text-decoration: none;
}
.dh-evento:hover{ background: #f8fafc; }
.dh-fecha{
  flex-shrink: 0;
  width: 44px;
  padding: 4px 0;
  text-align: center;
  line-height: 1.2;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
}
.dh-fecha-mes{
  display: block;
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  color: #4f46e5;
}
.dh-fecha-dia{
  display: block;
  font-size: 1rem;
  font-weight: 600;
  color: #0f172a;
}
.dh-evento-texto{ flex: 1; min-width: 0; }
.dh-evento-titulo{
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.875rem;
  font-weight: 500;
  color: #0f172a;
}
.dh-evento-hora{
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 0.75rem;
  color: #64748b;
}

/* Esqueletos de carga */
.dh-esqueleto{
  background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 37%, #f1f5f9 63%);
  background-size: 400% 100%;
  animation: dh-brillo 1.4s ease infinite;
  border-radius: 8px;
}
.dh-esqueleto-libro{ aspect-ratio: 1 / 1; }
.dh-esqueleto-fila{ height: 40px; margin-bottom: 12px; }
.dh-esqueleto-fila:last-child{ margin-bottom: 0; }
@keyframes dh-brillo{
  0%{ background-position: 100% 50%; }
  100%{ background-position: 0 50%; }
}

/* Calendario completo */
.dh-agenda{ margin-top: 32px; }

@media (min-width: 640px){
  .dh-grid-libros{ grid-template-columns: repeat(4, 1fr); }
}
@media (min-width: 1024px){
  .dh-grid-libros{ grid-template-columns: repeat(6, 1fr); }
}
@media (min-width: 1280px){
  .dh-cuerpo{ grid-template-columns: 2fr 1fr; }
}
@media (min-width: 768px){
  .dh-saludo{ font-size: 1.75rem; }
}
</style>

<!-- Calendario de la agenda (el componente es de otra vista: estilos sin scope, acotados a .dh-agenda) -->
<style>
.dh-agenda #simple-calendar-app > .vx-card{
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
  overflow: hidden;
}
.dh-agenda #simple-calendar-app .theme-default.cv-wrapper{ padding: 20px 24px 24px; }
/* Encabezado: nombre del mes con aire */
.dh-agenda #simple-calendar-app .cv-header-days{
  border: 0;
  border-bottom: 1px solid #e2e8f0;
}
.dh-agenda #simple-calendar-app .cv-header-day{
  padding: 10px 0;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #64748b;
  border-color: #e2e8f0;
}
/* Celdas */
.dh-agenda #simple-calendar-app .cv-weeks{ border: 1px solid #e2e8f0; border-top: 0; border-radius: 0 0 12px 12px; overflow: hidden; }
.dh-agenda #simple-calendar-app .theme-default .cv-weeks .cv-week{ min-height: max(6.5rem, calc(3.2rem + var(--ev-n, 1) * 1.8rem)); }
.dh-agenda #simple-calendar-app .cv-day{ border-color: #eef2f7; transition: background 0.15s ease; cursor: pointer; }
.dh-agenda #simple-calendar-app .cv-day:not(.outsideOfMonth):hover{ background-color: #f8fafc !important; }
.dh-agenda #simple-calendar-app .cv-day.outsideOfMonth{ background-color: #f8fafc; color: #cbd5e1; }
.dh-agenda #simple-calendar-app .cv-day.outsideOfMonth .cv-day-number{ color: #cbd5e1; }
/* Número del día; el de hoy, en un círculo */
.dh-agenda #simple-calendar-app .cv-day .cv-day-number{
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.75rem;
  height: 1.75rem;
  margin: 6px;
  padding: 0 0.3rem;
  font-size: 0.8125rem;
  font-weight: 500;
  color: #475569;
  border-radius: 999px;
}
.dh-agenda #simple-calendar-app .cv-day.today{ background-color: #f0f9ff !important; }
.dh-agenda #simple-calendar-app .cv-day.today .cv-day-number{
  display: inline-flex;
  min-width: 1.75rem;
  min-height: 0;
  height: 1.75rem;
  margin: 6px;
  padding: 0 0.3rem;
  font-weight: 700;
  color: #fff;
  background-color: rgba(var(--vs-primary), 1);
}
/* Eventos: etiquetas redondeadas y sin pegarse a los bordes */
.dh-agenda #simple-calendar-app .theme-default .cv-weeks .cv-week .cv-event{
  height: 1.5rem;
  line-height: 1.5rem;
  margin: 0;
  /* el margen sacaba la etiqueta de la celda y creaba una barra de scroll horizontal: se usa un borde transparente */
  border: 0 solid transparent;
  border-left-width: 4px;
  border-right-width: 4px;
  background-clip: padding-box;
  border-radius: 6px;
  font-size: 0.75rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
/* El fondo de cada prioridad (shorthand con !important) reinicia background-clip: se fuerza para que se vea el espacio entre etiquetas */
.dh-agenda #simple-calendar-app .theme-default .cv-weeks .cv-week .cv-event[class*="event-"]{ background-clip: padding-box !important; }
/* Botones y leyenda */
.dh-agenda #simple-calendar-app .cv-header .vs-button{ border-radius: 8px; }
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
