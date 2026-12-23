<template>
  <div class="he">
    <!-- Saludo -->
    <h1 class="he-saludo">{{ saludo }}, {{ primerNombre }}</h1>
    <p class="he-sub">{{ subtitulo }}</p>

    <!-- Resumen de lo que hay por hacer -->
    <section class="he-resumen" aria-label="Resumen de tus actividades">
      <vx-card class="he-tarjeta" role="button" tabindex="0" :aria-label="'Tareas pendientes: ' + tareasPendientes + '. Ir a mis cursos'" @click="irACursos" @keyup.enter.self="irACursos">
        <div class="he-fila">
          <vs-avatar color="warning" icon-pack="feather" icon="icon-clipboard" size="large" />
          <div class="he-texto">
            <span v-if="!tareasCargadas" class="he-esqueleto he-esqueleto-num"></span>
            <span v-else class="he-dato-num">{{ tareasPendientes }}</span>
            <span class="he-dato-nombre">{{ tareasPendientes === 1 ? 'Tarea pendiente' : 'Tareas pendientes' }}</span>
          </div>
          <feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" class="he-flecha" />
        </div>
      </vx-card>

      <vx-card class="he-tarjeta" role="button" tabindex="0" :aria-label="'Evaluaciones disponibles: ' + totalEvaluaciones + '. Ver evaluaciones'" @click="irEvaluaciones" @keyup.enter.self="irEvaluaciones">
        <div class="he-fila">
          <vs-avatar color="danger" icon-pack="feather" icon="icon-edit" size="large" />
          <div class="he-texto">
            <span v-if="!materiasCargadas" class="he-esqueleto he-esqueleto-num"></span>
            <span v-else class="he-dato-num">{{ totalEvaluaciones }}</span>
            <span class="he-dato-nombre">{{ totalEvaluaciones === 1 ? 'Evaluación disponible' : 'Evaluaciones disponibles' }}</span>
          </div>
          <feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" class="he-flecha" />
        </div>
      </vx-card>

      <vx-card class="he-tarjeta" role="button" tabindex="0" :aria-label="'Tareas enviadas: ' + tareasRealizadas + '. Ir a mis cursos'" @click="irACursos" @keyup.enter.self="irACursos">
        <div class="he-fila">
          <vs-avatar color="success" icon-pack="feather" icon="icon-check-circle" size="large" />
          <div class="he-texto">
            <span v-if="!tareasCargadas" class="he-esqueleto he-esqueleto-num"></span>
            <span v-else class="he-dato-num">{{ tareasRealizadas }}</span>
            <span class="he-dato-nombre">{{ tareasRealizadas === 1 ? 'Tarea enviada' : 'Tareas enviadas' }}</span>
          </div>
          <feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" class="he-flecha" />
        </div>
      </vx-card>
    </section>

    <!-- Evaluaciones disponibles -->
    <section ref="evaluaciones" class="he-seccion" aria-labelledby="he-t-eval">
      <h2 id="he-t-eval" class="he-titulo">Evaluaciones por responder</h2>
      <vs-alert v-if="errorMaterias" color="warning" icon-pack="feather" icon="icon-alert-circle" class="he-error">
        <div class="he-error-fila">
          <span>No pudimos traer tus evaluaciones. Revisa tu conexión e inténtalo de nuevo.</span>
          <vs-button size="small" color="warning" type="filled" @click="getMaterias">Reintentar</vs-button>
        </div>
      </vs-alert>
      <EstudianteEvaluacionesPendientesVue v-else :arrayMaterias="arrayMaterias" :cargando="!materiasCargadas"/>
    </section>

    <!-- Accesos principales -->
    <section class="he-seccion" aria-labelledby="he-t-accesos">
      <h2 id="he-t-accesos" class="he-titulo">¿A dónde quieres ir?</h2>
      <nav class="he-accesos" aria-label="Accesos principales">
        <vx-card v-for="a in accesos" :key="a.titulo" class="he-tarjeta" role="link" tabindex="0" :aria-label="a.titulo" @click="a.accion()" @keyup.enter.self="a.accion()">
          <div class="he-fila he-fila-arriba">
            <vs-avatar :color="a.color" icon-pack="feather" :icon="a.icono" size="large" />
            <div class="he-texto">
              <span class="he-acceso-titulo">
                {{ a.titulo }}
                <vs-chip v-if="a.aviso" color="danger">Respuesta nueva</vs-chip>
              </span>
              <span class="he-dato-nombre">{{ a.texto }}</span>
            </div>
            <feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" class="he-flecha" />
          </div>
        </vx-card>
      </nav>
    </section>

    <!-- Tickets de ayuda -->
    <section class="he-seccion" aria-labelledby="he-t-tickets">
      <div class="he-titulo-fila">
        <h2 id="he-t-tickets" class="he-titulo">Mis pedidos de ayuda</h2>
        <vs-chip v-if="hayRespuestasNuevas" color="danger">{{ cantidadMensajesNovistos }} sin ver</vs-chip>
      </div>
      <vx-card>
        <div class="he-tickets-body">
          <ticketEstudianteVue />
        </div>
      </vx-card>
    </section>
  </div>
</template>
<script>
import {
  mapState
} from 'vuex'
const ticketEstudianteVue                 = () => import('@/views/estudiantes/ticketEstudiante.vue')
const EstudianteEvaluacionesPendientesVue = () => import('./estudiante/Evaluaciones/EstudianteEvaluacionesPendientes.vue')

/**
 * Home del estudiante (mismo espíritu que el Inicio del estudiante en el Aula v3):
 * saludo, resumen de lo que hay por hacer, evaluaciones por responder y accesos grandes.
 */
export default {
  components: {
    ticketEstudianteVue,
    EstudianteEvaluacionesPendientesVue,
  },
  computed: {
    ...mapState(['cursos']),
    saludo() {
      const h = new Date().getHours()
      return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'
    },
    primerNombre() {
      const n = String((this.usuario && this.usuario.nombres) || '').trim().split(/\s+/)[0] || ''
      return n.charAt(0).toUpperCase() + n.slice(1).toLowerCase()
    },
    totalEvaluaciones() {
      return this.arrayMaterias.reduce((s, m) => s + ((m.evaluaciones && m.evaluaciones.length) || 0), 0)
    },
    hayRespuestasNuevas() {
      return this.cantidadMensajesVistos < this.cantidadMensajesNovistos
    },
    subtitulo() {
      if (!this.tareasCargadas || !this.materiasCargadas) return 'Revisando lo que tienes por hacer…'
      const total = Number(this.tareasPendientes) + this.totalEvaluaciones
      if (!total) return '¡Estás al día! No tienes nada pendiente.'
      return `Tienes ${total} ${total === 1 ? 'cosa' : 'cosas'} por hacer.`
    },
    accesos() {
      return [
        { titulo: 'Mis libros', texto: 'Lee tus libros digitales y abre sus recursos.', icono: 'icon-book-open', color: 'primary', accion: this.irLibros },
        {
          titulo: 'Mis cursos', icono: 'icon-users', color: 'success', accion: this.irACursos,
          texto: Number(this.tareasPendientes) > 0
            ? `Tienes ${this.tareasPendientes} ${Number(this.tareasPendientes) === 1 ? 'tarea pendiente' : 'tareas pendientes'}.`
            : 'Tareas, foros, material y evaluaciones de tus clases.',
        },
        { titulo: 'Otras plataformas', texto: 'Accesos a otros recursos digitales.', icono: 'icon-grid', color: '#7367f0', accion: this.irPlataformas },
        {
          titulo: 'Pedir ayuda', icono: 'icon-life-buoy', color: 'danger', accion: this.irAyuda, aviso: this.hayRespuestasNuevas,
          texto: this.hayRespuestasNuevas ? 'Soporte te respondió. Revisa tus pedidos de ayuda.' : '¿Algo no funciona? Escríbele al equipo de soporte.',
        },
      ]
    },
  },
  data() {
    return {
      cantidadMensajesNovistos: 0,
      cantidadMensajesVistos: 0,
      usuario:[],
      arrayMaterias:[],
      tareasPendientes: 0,
      tareasRealizadas: 0,
      materiasCargadas: false,
      errorMaterias: false,
      tareasCargadas: false,
    }
  },
  created(){
    this.usuario = JSON.parse(localStorage.getItem('usuario')) || {}
  },
  mounted(){
    this.getMaterias()
    this.getTicketsAbiertos()
    this.getCantidadTareas()
  },
  methods:{
    getMaterias(){
      let me = this
      me.errorMaterias    = false
      me.materiasCargadas = false
      this.$http.get(this.$server_url + `estudianteMetodosGet?getMateriasAsignadas=1&idusuario=${me.usuario.idusuario}`)
      .then(function (res) {
        var datos = []
        datos     = res.data
        if(datos.length == 0){
          me.arrayMaterias = datos
        }else{
          //en la propiedad accion que tiene 0 cambiar por false
          datos.forEach(element => {
            element.accion = false
          });
          me.arrayMaterias = datos
        }
        me.materiasCargadas = true
      })
      .catch(function (err) {
        me.materiasCargadas = true
        me.errorMaterias = true
        me.$vs.notify({
          title: 'No pudimos traer tus evaluaciones',
          text: 'Revisa tu conexión e inténtalo de nuevo con el botón «Reintentar».',
          color: 'danger',
          iconPack: 'feather',
          icon: 'icon-alert-circle',
          time: 6000
        })
        console.log(err)
      })
    },
    getCantidadTareas(){
      //api:get
      let me = this;
      this.$http.get(this.$server_url + `estudianteMetodosGet?getTareasEstudiante=1&idusuario=${me.usuario.idusuario}`)
        .then(function (res) {
          me.tareasPendientes         = res.data.pendientes
          me.tareasRealizadas         = res.data.realizadas
          me.tareasCargadas           = true
        })
        .catch(function (error) {
          me.tareasCargadas = true
          console.log(error + ' error');
        })
    },
    getTicketsAbiertos() {
      let me = this;
      this.$http.get(this.$server_url + 'ticket?cantidadTicketNotificacion=yes&id=' + me.usuario.idusuario)
        .then(function (res) {
          if (res.data.length > 0) {
            me.cantidadMensajesNovistos = res.data[0].cantidad
            me.cantidadMensajesVistos   = res.data[0].cantidad_tickets_usuario
          }
        })
        .catch(function (error) {
          console.log(error + ' error');
        })
    },
    irACursos() {
      this.$router.push('/estudiante/cursos')
    },
    irLibros() {
      this.$router.push('/estudiante/libros')
    },
    irPlataformas() {
      this.$router.push('/otras/plataformas')
    },
    irAyuda() {
      this.$router.push('/soporte/estudiante')
    },
    // Va a las evaluaciones del curso si solo hay un curso con evaluaciones; con varios, baja a la lista para elegir
    irEvaluaciones() {
      const conEval = this.arrayMaterias.filter(m => m.evaluaciones && m.evaluaciones.length > 0)
      if (conEval.length === 1) {
        // los datos del curso vienen en cada evaluación, no en la materia
        const section = conEval[0].evaluaciones[0]
        localStorage.setItem('idasignatura', section.id_asignatura)
        localStorage.setItem('codigo_curso', section.codigo_curso)
        localStorage.setItem('nombreasignatura', section.nombreasignatura)
        localStorage.codigo = section.codigo_curso
        localStorage.idcurso = section.idcurso
        this.$router.push('/estudiante/evaluaciones')
        return
      }
      const el = this.$refs.evaluaciones
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    },
  }
}
</script>
<style scoped>
/* Solo acomodo: tarjetas, botones, chips y avisos son componentes de Vuexy */
.he-saludo{ margin: 0; font-size: 1.5rem; font-weight: 600; }
.he-sub{ margin: 4px 0 0; font-size: 0.9rem; opacity: 0.7; }
.he-seccion{ margin-top: 32px; }
.he-titulo{ margin: 0 0 12px; font-size: 1rem; font-weight: 600; }
.he-titulo-fila{ display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
.he-titulo-fila .he-titulo{ margin: 0; }

/* Tarjetas clicables (resumen y accesos) */
.he-resumen{ display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 12px; margin-top: 20px; }
.he-accesos{ display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 12px; }
.he-resumen .he-tarjeta,
.he-accesos .he-tarjeta{ margin-bottom: 0; cursor: pointer; transition: transform 0.2s ease, box-shadow 0.2s ease; }
.he-tarjeta:hover{ transform: translateY(-2px); box-shadow: 0 6px 18px rgba(15, 23, 42, 0.12); }
.he-tarjeta:focus-visible{ outline: 2px solid rgba(var(--vs-primary), 1); outline-offset: 2px; }
.he-fila{ display: flex; align-items: center; gap: 16px; }
.he-fila-arriba{ align-items: flex-start; }
.he-texto{ flex: 1; min-width: 0; }
.he-dato-num{ display: block; font-size: 1.75rem; font-weight: 700; line-height: 1.1; }
.he-dato-nombre{ display: block; margin-top: 2px; font-size: 0.85rem; opacity: 0.7; }
.he-acceso-titulo{ display: flex; align-items: center; flex-wrap: wrap; gap: 8px; font-weight: 600; }
.he-flecha{ flex-shrink: 0; opacity: 0.4; transition: transform 0.2s ease; }
.he-tarjeta:hover .he-flecha{ transform: translateX(2px); }

/* Tickets */
.he-tickets-body{ height: 440px; overflow-y: auto; }

/* Aviso de error */
.he-error-fila{ display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; }

/* Esqueleto de carga (Vuexy no trae) */
.he-esqueleto{ background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 37%, #f1f5f9 63%); background-size: 400% 100%; animation: he-brillo 1.4s ease infinite; border-radius: 8px; }
.he-esqueleto-num{ display: block; width: 44px; height: 28px; }
@keyframes he-brillo{ 0%{ background-position: 100% 50%; } 100%{ background-position: 0 50%; } }

@media (min-width: 768px){ .he-saludo{ font-size: 1.75rem; } }
@media (max-width: 640px){ .he-tickets-body{ height: 360px; } }

/* ==== modo oscuro (solo el esqueleto, lo demás lo cubre Vuexy) ==== */
body.theme-dark .he-esqueleto{ background: linear-gradient(90deg, #171e49 25%, #232a5c 37%, #171e49 63%); background-size: 400% 100%; }
/* ==== fin modo oscuro ==== */
</style>
