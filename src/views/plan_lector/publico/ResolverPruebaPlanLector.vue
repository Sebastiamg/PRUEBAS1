<template>
  <div class="pl-pagina">
    <header class="pl-barra">
      <div class="pl-barra-marca">
        <img src="/logo.png" alt="Prolipa" class="pl-logo">
        <div class="pl-barra-titulos">
          <span class="pl-barra-sup">Prolipa · Evaluación</span>
          <span v-if="info && fase !== 'bienvenida'" class="pl-barra-titulo">{{ info.titulo }}</span>
          <span v-else class="pl-barra-titulo">Prolipa</span>
        </div>
      </div>
      <div v-if="fase === 'prueba' || fase === 'resumen'" class="pl-barra-der">
        <span v-if="segundosRestantes !== null" class="pl-reloj" :class="{ alerta: segundosRestantes <= 300 }" title="Tiempo restante">
          <i class="feather icon-clock"></i>{{ reloj(segundosRestantes) }}
        </span>
        <span class="pl-estudiante"><i class="feather icon-user"></i>{{ form.nombres }} {{ form.apellidos }}</span>
      </div>
    </header>

    <div v-if="esVistaPrevia" class="pl-aviso-previa">
      <i class="feather icon-eye"></i> Vista previa: así verá la prueba el estudiante. No se guarda ninguna respuesta.
    </div>

    <!-- Imagen ampliada (lectura, pregunta u opción) -->
    <div v-if="imagenAmpliada" class="pl-visor" @click="imagenAmpliada = null">
      <img :src="imagenAmpliada" alt="Imagen ampliada">
      <button type="button" class="pl-visor-cerrar" aria-label="Cerrar"><i class="feather icon-x"></i></button>
    </div>

    <main class="pl-contenido" :class="{ 'pl-contenido-ancho': fase === 'prueba' && lecturaActual }">
      <!-- Cargando -->
      <div v-if="fase === 'cargando'" class="pl-centro">
        <div class="pl-spinner"></div>
        <p>Cargando la prueba...</p>
      </div>

      <!-- Error -->
      <section v-else-if="fase === 'error'" class="pl-tarjeta pl-mensaje">
        <div class="pl-icono-circulo pl-icono-gris"><i class="feather icon-alert-circle"></i></div>
        <h2>No pudimos abrir la prueba</h2>
        <p>{{ mensajeError }}</p>
      </section>

      <!-- Bienvenida -->
      <section v-else-if="fase === 'bienvenida'" class="pl-tarjeta pl-bienvenida">
        <p class="pl-saludo">¡Hola! Te damos la bienvenida a la prueba</p>
        <h1 class="pl-titulo">{{ info.titulo }}</h1>
        <p v-if="info.libro" class="pl-libro"><i class="feather icon-book-open"></i>{{ info.libro }}</p>

        <div v-if="info.institucion" class="pl-institucion">
          <span class="pl-etiqueta">Institución</span>
          <strong>{{ info.institucion }}</strong>
          <span v-if="info.curso || info.ciudad" class="pl-gris">{{ [info.curso, info.ciudad].filter(Boolean).join(' · ') }}</span>
        </div>

        <ul class="pl-datos">
          <li><strong>{{ info.total_preguntas }}</strong><span>{{ info.total_preguntas === 1 ? 'pregunta' : 'preguntas' }}</span></li>
          <li><strong>{{ info.tiempo_limite ? info.tiempo_limite + ' min' : 'Libre' }}</strong><span>tiempo</span></li>
          <li><strong>{{ notaTexto(info.nota_maxima) }}</strong><span>nota máxima</span></li>
        </ul>

        <div v-if="info.descripcion" class="pl-instrucciones">
          <span class="pl-etiqueta">Instrucciones</span>
          <p>{{ info.descripcion }}</p>
        </div>

        <div v-if="!info.disponible" class="pl-alerta pl-alerta-roja">
          <i class="feather icon-lock"></i>{{ info.mensaje }}
        </div>

        <div v-else class="pl-formulario">
          <p class="pl-indicacion">Escribe tus nombres y apellidos para empezar.</p>
          <div class="pl-campos">
            <label class="pl-campo">
              <span>Nombres</span>
              <input v-model="form.nombres" type="text" maxlength="100" autocomplete="given-name" placeholder="Ej.: María José" @keyup.enter="comenzar">
            </label>
            <label class="pl-campo">
              <span>Apellidos</span>
              <input v-model="form.apellidos" type="text" maxlength="100" autocomplete="family-name" placeholder="Ej.: Andrade López" @keyup.enter="comenzar">
            </label>
          </div>
          <p v-if="errorInicio" class="pl-error"><i class="feather icon-alert-circle"></i>{{ errorInicio }}</p>
          <vs-button class="pl-boton-ancho" color="primary" :disabled="iniciando" @click="comenzar">
            {{ iniciando ? 'Abriendo la prueba...' : 'Comenzar prueba' }}
          </vs-button>
          <p v-if="info.tiempo_limite" class="pl-nota">El tiempo empieza a correr cuando presionas «Comenzar prueba».</p>
          <p v-if="info.fecha_fin" class="pl-nota">Disponible hasta el {{ info.fecha_fin }}.</p>
        </div>
      </section>

      <!-- Resolviendo -->
      <div v-else-if="fase === 'prueba'" class="pl-prueba">
        <div class="pl-principal">
          <div class="pl-progreso">
            <span>Pregunta {{ actual + 1 }} de {{ preguntas.length }}</span>
            <span class="pl-gris">{{ respondidas }} respondidas</span>
            <button type="button" class="pl-ver-preguntas" @click="verNavegacion = !verNavegacion">
              <i class="feather icon-grid"></i>{{ verNavegacion ? 'Ocultar preguntas' : 'Ver preguntas' }}
            </button>
          </div>
          <vs-progress :percent="porcentaje" color="primary" class="pl-barra-avance"></vs-progress>

          <div :class="{ 'pl-con-lectura': lecturaActual }">
            <!-- La lectura no se vuelve a dibujar entre preguntas de la misma lectura: se conserva donde iba leyendo -->
            <section v-if="lecturaActual" :key="'lectura-' + lecturaActual.id" class="pl-lectura" :class="{ plegada: lecturaPlegada }">
              <header class="pl-lectura-cab">
                <div>
                  <span class="pl-etiqueta">Lectura · {{ rangoLectura }}</span>
                  <h3>{{ lecturaActual.titulo }}</h3>
                </div>
                <div class="pl-lectura-botones">
                  <boton-voz v-if="vozActiva" :texto="lecturaActual.titulo + '. ' + (lecturaActual.texto || '')" etiqueta="Escuchar lectura" />
                  <button type="button" class="pl-lectura-plegar" @click="lecturaPlegada = !lecturaPlegada">
                    <i class="feather" :class="lecturaPlegada ? 'icon-chevron-down' : 'icon-chevron-up'"></i>{{ lecturaPlegada ? 'Ver lectura' : 'Ocultar' }}
                  </button>
                </div>
              </header>
              <div v-show="!lecturaPlegada" class="pl-lectura-texto">
                <div v-if="lecturaActual.texto" class="pl-lectura-parrafos">{{ lecturaActual.texto }}</div>
                <button v-if="lecturaActual.imagen" type="button" class="pl-lectura-imagen" title="Ampliar imagen" @click="imagenAmpliada = $data_url + lecturaActual.imagen">
                  <img :src="$data_url + lecturaActual.imagen" :alt="lecturaActual.titulo">
                  <span class="plq-lupa"><i class="feather icon-zoom-in"></i></span>
                </button>
              </div>
            </section>

            <pregunta-plan-lector
              v-if="preguntaActual"
              :key="preguntaActual.id"
              :pregunta="preguntaActual"
              :numero="actual + 1"
              :value="respuestas[preguntaActual.id]"
              :marcada="!!marcadas[preguntaActual.id]"
              :voz="vozActiva"
              @input="responder(preguntaActual.id, $event)"
              @marcar="marcar(preguntaActual.id)"
              @ampliar="imagenAmpliada = $event" />
          </div>

          <div class="pl-acciones">
            <vs-button key="anterior" type="border" color="primary" icon-pack="feather" icon="icon-chevron-left" :disabled="actual === 0" @click="ir(actual - 1)">Anterior</vs-button>
            <vs-button v-if="actual < preguntas.length - 1" key="siguiente" color="primary" icon-pack="feather" icon="icon-chevron-right" icon-after @click="ir(actual + 1)">Siguiente</vs-button>
            <vs-button v-else key="terminar" color="primary" icon-pack="feather" icon="icon-check" @click="verResumen">Terminar prueba</vs-button>
          </div>
        </div>

        <aside class="pl-navegacion" :class="{ abierta: verNavegacion }">
          <div class="pl-nav-titulo">Preguntas</div>
          <div class="pl-nav-grilla">
            <button v-for="(p, i) in preguntas" :key="p.id" type="button" class="pl-nav-item"
                    :class="{ actual: i === actual, respondida: respondida(p), marcada: marcadas[p.id] }"
                    :aria-label="'Ir a la pregunta ' + (i + 1)" @click="ir(i)">
              {{ i + 1 }}
            </button>
          </div>
          <ul class="pl-nav-leyenda">
            <li><span class="pl-muestra respondida"></span>Respondida</li>
            <li><span class="pl-muestra"></span>Sin responder</li>
            <li><span class="pl-muestra marcada"></span>Marcada</li>
          </ul>
          <vs-button class="pl-boton-ancho" type="border" color="primary" @click="verResumen">Terminar prueba</vs-button>
          <p class="pl-guardado">{{ textoGuardado }}</p>
        </aside>
      </div>

      <!-- Resumen antes de enviar -->
      <section v-else-if="fase === 'resumen'" class="pl-tarjeta pl-resumen">
        <h2>Resumen de tus respuestas</h2>
        <p class="pl-gris">Revisa antes de enviar. Toca una pregunta para volver a ella.</p>
        <div class="pl-resumen-grilla">
          <button v-for="(p, i) in preguntas" :key="p.id" type="button" class="pl-resumen-fila" @click="ir(i)">
            <span class="pl-resumen-num">Pregunta {{ i + 1 }}</span>
            <i v-if="marcadas[p.id]" class="feather icon-flag pl-bandera" title="Marcada para revisar"></i>
            <span :class="respondida(p) ? 'pl-ok' : 'pl-pendiente'">{{ respondida(p) ? 'Respondida' : 'Sin responder' }}</span>
          </button>
        </div>
        <div v-if="sinResponder" class="pl-alerta">
          <i class="feather icon-alert-triangle"></i>Tienes {{ sinResponder }} {{ sinResponder === 1 ? 'pregunta' : 'preguntas' }} sin responder.
        </div>
        <div class="pl-acciones">
          <vs-button type="border" color="primary" icon-pack="feather" icon="icon-chevron-left" @click="volverAPrueba">Volver a la prueba</vs-button>
          <vs-button color="primary" icon-pack="feather" icon="icon-send" :disabled="enviando" @click="confirmarEnvio">
            {{ enviando ? 'Enviando...' : 'Enviar y terminar' }}
          </vs-button>
        </div>
      </section>

      <!-- Resultado -->
      <section v-else-if="fase === 'resultado'" class="pl-tarjeta pl-resultado">
        <div class="pl-icono-circulo"><i class="feather icon-check"></i></div>
        <h2>Prueba enviada</h2>
        <p class="pl-gris">Gracias, {{ resultado.nombres }}. Tus respuestas quedaron registradas.</p>

        <template v-if="resultado.mostrar_nota">
          <div class="pl-nota-final">
            <span class="pl-nota-valor" :class="resultado.aprobado ? 'aprobado' : 'reprobado'">{{ numero(resultado.nota) }}</span>
            <span class="pl-nota-max">/ {{ notaTexto(resultado.nota_maxima) }}</span>
          </div>
          <span class="pl-estado-nota" :class="resultado.aprobado ? 'aprobado' : 'reprobado'">
            {{ resultado.aprobado ? 'Aprobado' : 'No alcanzaste la nota mínima (' + notaTexto(resultado.nota_aprobacion) + ')' }}
          </span>
          <dl class="pl-detalle">
            <div><dt>Respuestas correctas</dt><dd>{{ resultado.correctas }} de {{ resultado.total_calificables }}</dd></div>
            <div><dt>Puntaje</dt><dd>{{ numero(resultado.puntaje) }} de {{ numero(resultado.puntaje_maximo) }}</dd></div>
            <div v-if="resultado.duracion_segundos"><dt>Tiempo</dt><dd>{{ duracion(resultado.duracion_segundos) }}</dd></div>
          </dl>
        </template>

        <p v-if="resultado.pendientes" class="pl-alerta">
          <i class="feather icon-info"></i>Tienes {{ resultado.pendientes }} {{ resultado.pendientes === 1 ? 'respuesta abierta' : 'respuestas abiertas' }} que revisará tu docente; tu nota puede subir.
        </p>

        <vs-button type="border" color="primary" icon-pack="feather" icon="icon-user" @click="otroEstudiante">Ingresar otro estudiante</vs-button>
      </section>
    </main>
  </div>
</template>

<script>
import PreguntaPlanLector from './PreguntaPlanLector.vue'
import BotonVoz from './BotonVoz.vue'
import { numero, reloj, duracion, estaRespondida, detenerVoz } from '../planLector'

export default {
  name: 'ResolverPruebaPlanLector',
  components: { PreguntaPlanLector, BotonVoz },
  data () {
    return {
      fase: 'cargando',
      info: null,
      mensajeError: '',
      form: { nombres: '', apellidos: '' },
      errorInicio: '',
      iniciando: false,
      token: null,
      preguntas: [],
      preguntasPrevia: [],
      respuestas: {},
      marcadas: {},
      actual: 0,
      segundosRestantes: null,
      finEstimado: null,
      intervaloReloj: null,
      intervaloGuardado: null,
      sucio: false,
      guardandoServidor: false,
      ultimoGuardado: null,
      sinConexion: false,
      enviando: false,
      resultado: null,
      verNavegacion: false,
      lecturaPlegada: false,
      imagenAmpliada: null
    }
  },
  computed: {
    esVistaPrevia () { return this.$route.name === 'plan-lector-vista-previa' },
    codigo () { return String(this.$route.params.codigo || '').trim().toUpperCase() },
    claveLocal () { return 'plan_lector_' + (this.esVistaPrevia ? 'vp_' + this.$route.params.id : this.codigo) },
    preguntaActual () { return this.preguntas[this.actual] || null },
    lecturaActual () { return (this.preguntaActual && this.preguntaActual.lectura) || null },
    vozActiva () { return !!(this.info && this.info.leer_en_voz_alta) },
    rangoLectura () {
      if (!this.lecturaActual) return ''
      const nums = []
      this.preguntas.forEach((p, i) => { if (p.lectura && p.lectura.id === this.lecturaActual.id) nums.push(i + 1) })
      if (nums.length === 1) return 'pregunta ' + nums[0]
      const seguidas = nums[nums.length - 1] - nums[0] === nums.length - 1
      return 'preguntas ' + (seguidas ? nums[0] + ' a ' + nums[nums.length - 1] : nums.join(', '))
    },
    respondidas () { return this.preguntas.filter(p => this.respondida(p)).length },
    sinResponder () { return this.preguntas.length - this.respondidas },
    porcentaje () { return this.preguntas.length ? Math.round(this.respondidas / this.preguntas.length * 100) : 0 },
    textoGuardado () {
      if (this.esVistaPrevia) return 'Vista previa: no se guarda nada.'
      if (this.sinConexion) return 'Sin conexión: tus respuestas se guardan en este equipo.'
      if (this.guardandoServidor) return 'Guardando...'
      if (this.ultimoGuardado) {
        const d = this.ultimoGuardado
        return 'Guardado a las ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')
      }
      return 'Tus respuestas se guardan solas.'
    }
  },
  watch: {
    respuestas: {
      deep: true,
      handler () {
        if (this.fase !== 'prueba') return
        this.sucio = true
        this.guardarLocal()
      }
    },
    marcadas: { deep: true, handler () { this.guardarLocal() } },
    actual () {
      detenerVoz()
      this.guardarLocal()
    }
  },
  mounted () {
    document.title = 'Prueba · Prolipa'
    window.addEventListener('beforeunload', this.antesDeSalir)
    document.addEventListener('visibilitychange', this.alOcultar)
    document.addEventListener('keydown', this.teclaVisor)
    this.cargar()
  },
  beforeDestroy () {
    this.detenerTemporizadores()
    window.removeEventListener('beforeunload', this.antesDeSalir)
    document.removeEventListener('visibilitychange', this.alOcultar)
    document.removeEventListener('keydown', this.teclaVisor)
    detenerVoz()
  },
  methods: {
    teclaVisor (e) {
      if (e.key === 'Escape' && this.imagenAmpliada) this.imagenAmpliada = null
    },
    numero,
    reloj,
    duracion,
    notaTexto (valor) {
      const n = Number(valor) || 0
      return Number.isInteger(n) ? String(n) : n.toFixed(2)
    },
    respondida (p) { return estaRespondida(p, this.respuestas[p.id]) },

    // ---------- almacenamiento local (por si se cae el internet o se recarga la página)
    leerLocal () {
      try { return JSON.parse(localStorage.getItem(this.claveLocal) || 'null') } catch (e) { return null }
    },
    guardarLocal (datos) {
      if (this.esVistaPrevia) return
      try {
        const valor = datos || {
          token: this.token,
          respuestas: this.respuestas,
          marcadas: this.marcadas,
          actual: this.actual
        }
        localStorage.setItem(this.claveLocal, JSON.stringify(valor))
      } catch (e) { /* almacenamiento lleno o bloqueado: se sigue con el servidor */ }
    },
    borrarLocal () {
      try { localStorage.removeItem(this.claveLocal) } catch (e) { /* nada */ }
    },

    // ---------- carga inicial
    async cargar () {
      try {
        if (this.esVistaPrevia) {
          const { data } = await this.$http.get(this.$server_url + 'plan-lector/pruebas/' + this.$route.params.id + '/vista-previa')
          if (data.status !== 1) {
            this.mensajeError = data.message || 'La prueba no existe.'
            this.fase = 'error'
            return
          }
          this.info = data.info
          this.preguntasPrevia = data.preguntas
          this.fase = 'bienvenida'
          return
        }

        const { data } = await this.$http.get(this.$server_url + 'plan-lector/publico/' + this.codigo)
        if (data.status !== 1) {
          this.mensajeError = data.message || 'El enlace no es válido.'
          this.fase = 'error'
          return
        }
        this.info = data.info

        const local = this.leerLocal()
        if (local && local.token) {
          const r = await this.$http.get(this.$server_url + 'plan-lector/publico/intento/' + local.token)
          if (r.data.status === 1) {
            this.aplicarEstado(r.data, local)
            return
          }
          this.borrarLocal()
        }
        this.fase = 'bienvenida'
      } catch (e) {
        const status = e && e.response && e.response.status
        this.mensajeError = this.esVistaPrevia && status === 401
          ? 'Inicia sesión en la plataforma para ver la vista previa.'
          : 'Revisa tu conexión a internet y vuelve a abrir el enlace.'
        this.fase = 'error'
      }
    },

    aplicarEstado (data, local) {
      this.token = data.token
      if (data.estado === 'finalizado') {
        this.detenerTemporizadores()
        this.resultado = data.resultado
        this.fase = 'resultado'
        this.guardarLocal({ token: data.token, finalizado: true })
        return
      }
      this.form.nombres = data.nombres
      this.form.apellidos = data.apellidos
      this.preguntas = data.preguntas || []
      let respuestas = data.respuestas && typeof data.respuestas === 'object' ? { ...data.respuestas } : {}
      if (local && local.token === data.token && local.respuestas) {
        respuestas = { ...respuestas, ...local.respuestas }
      }
      this.respuestas = respuestas
      this.marcadas = (local && local.token === data.token && local.marcadas) || {}
      this.actual = Math.max(0, Math.min((local && local.token === data.token && local.actual) || 0, this.preguntas.length - 1))
      this.segundosRestantes = data.segundos_restantes === null || data.segundos_restantes === undefined ? null : Number(data.segundos_restantes)
      this.fase = 'prueba'
      this.sucio = false
      this.iniciarTemporizadores()
      this.guardarLocal()
    },

    async comenzar () {
      if (this.iniciando) return
      this.errorInicio = ''
      const nombres = this.form.nombres.trim()
      const apellidos = this.form.apellidos.trim()

      if (this.esVistaPrevia) {
        this.form.nombres = nombres || 'Vista'
        this.form.apellidos = apellidos || 'previa'
        this.preguntas = this.preguntasPrevia
        this.respuestas = {}
        this.marcadas = {}
        this.actual = 0
        this.segundosRestantes = this.info.tiempo_limite ? this.info.tiempo_limite * 60 : null
        this.fase = 'prueba'
        this.iniciarTemporizadores()
        return
      }

      if (nombres.length < 2 || apellidos.length < 2) {
        this.errorInicio = 'Escribe tus nombres y apellidos completos.'
        return
      }
      this.iniciando = true
      try {
        const { data } = await this.$http.post(this.$server_url + 'plan-lector/publico/' + this.codigo + '/iniciar', { nombres, apellidos })
        if (data.status !== 1) {
          this.errorInicio = data.message
          return
        }
        this.aplicarEstado(data)
        if (data.reanudado && data.estado === 'en_curso') {
          this.$vs.notify({ color: 'primary', title: 'Continuamos', text: 'Retomaste la prueba donde la dejaste.', time: 4000 })
        }
      } catch (e) {
        this.errorInicio = 'No hay conexión con el servidor. Inténtalo de nuevo.'
      } finally {
        this.iniciando = false
      }
    },

    // ---------- tiempo y autoguardado
    iniciarTemporizadores () {
      this.detenerTemporizadores()
      if (this.segundosRestantes !== null) {
        this.finEstimado = Date.now() + this.segundosRestantes * 1000
        this.intervaloReloj = setInterval(this.tic, 1000)
      }
      if (!this.esVistaPrevia) {
        this.intervaloGuardado = setInterval(() => {
          if (this.sucio) this.guardarServidor()
        }, 15000)
      }
    },
    tic () {
      this.segundosRestantes = Math.max(0, Math.round((this.finEstimado - Date.now()) / 1000))
      if (this.segundosRestantes <= 0) {
        this.detenerTemporizadores()
        this.enviar(true)
      }
    },
    detenerTemporizadores () {
      if (this.intervaloReloj) clearInterval(this.intervaloReloj)
      if (this.intervaloGuardado) clearInterval(this.intervaloGuardado)
      this.intervaloReloj = null
      this.intervaloGuardado = null
    },
    async guardarServidor () {
      if (this.esVistaPrevia || !this.token || this.guardandoServidor) return
      this.guardandoServidor = true
      this.sucio = false
      try {
        const { data } = await this.$http.post(this.$server_url + 'plan-lector/publico/intento/' + this.token + '/guardar', { respuestas: this.respuestas })
        if (data.status !== 1) {
          this.sucio = true
          return
        }
        this.sinConexion = false
        this.ultimoGuardado = new Date()
        if (data.estado === 'finalizado') {
          this.recargarIntento()
          return
        }
        if (data.segundos_restantes !== null && data.segundos_restantes !== undefined && this.intervaloReloj) {
          this.finEstimado = Date.now() + Number(data.segundos_restantes) * 1000
        }
      } catch (e) {
        this.sucio = true
        this.sinConexion = true
      } finally {
        this.guardandoServidor = false
      }
    },
    async recargarIntento () {
      try {
        const { data } = await this.$http.get(this.$server_url + 'plan-lector/publico/intento/' + this.token)
        if (data.status === 1) this.aplicarEstado(data, this.leerLocal())
      } catch (e) { /* se reintenta en el próximo guardado */ }
    },
    alOcultar () {
      if (document.visibilityState !== 'hidden' || this.fase !== 'prueba' || !this.sucio || this.esVistaPrevia || !this.token) return
      try {
        const url = this.$server_url + 'plan-lector/publico/intento/' + this.token + '/guardar'
        const cuerpo = new Blob([JSON.stringify({ respuestas: this.respuestas })], { type: 'text/plain' })
        if (navigator.sendBeacon && navigator.sendBeacon(url, cuerpo)) this.sucio = false
      } catch (e) { /* queda en el equipo y se guarda al volver */ }
    },
    antesDeSalir (e) {
      if (this.fase !== 'prueba' && this.fase !== 'resumen') return
      if (this.esVistaPrevia) return
      e.preventDefault()
      e.returnValue = ''
    },

    // ---------- navegación
    responder (id, valor) {
      this.$set(this.respuestas, id, valor)
    },
    marcar (id) {
      if (this.marcadas[id]) this.$delete(this.marcadas, id)
      else this.$set(this.marcadas, id, true)
    },
    ir (indice) {
      if (indice < 0 || indice >= this.preguntas.length) return
      this.actual = indice
      this.fase = 'prueba'
      this.verNavegacion = false
      if (this.sucio && (!this.ultimoGuardado || Date.now() - this.ultimoGuardado.getTime() > 8000)) this.guardarServidor()
      this.$nextTick(() => window.scrollTo({ top: 0, behavior: 'smooth' }))
    },
    verResumen () {
      this.fase = 'resumen'
      this.verNavegacion = false
      if (this.sucio) this.guardarServidor()
      this.$nextTick(() => window.scrollTo({ top: 0 }))
    },
    volverAPrueba () {
      this.fase = 'prueba'
    },
    confirmarEnvio () {
      const faltan = this.sinResponder
      this.$vs.dialog({
        type: 'confirm',
        color: 'primary',
        title: '¿Enviar la prueba?',
        text: (faltan ? `Tienes ${faltan} ${faltan === 1 ? 'pregunta' : 'preguntas'} sin responder. ` : '') +
          'Después de enviarla ya no podrás cambiar tus respuestas.',
        acceptText: 'Sí, enviar',
        cancelText: 'Revisar',
        accept: () => this.enviar(false)
      })
    },
    async enviar (porTiempo) {
      if (this.enviando) return
      this.enviando = true
      this.$vs.loading()
      try {
        const url = this.esVistaPrevia
          ? this.$server_url + 'plan-lector/pruebas/' + this.$route.params.id + '/vista-previa/calificar'
          : this.$server_url + 'plan-lector/publico/intento/' + this.token + '/finalizar'
        const { data } = await this.$http.post(url, { respuestas: this.respuestas })
        if (data.status !== 1) throw new Error(data.message)
        this.detenerTemporizadores()
        this.resultado = Object.assign({ nombres: this.form.nombres }, data.resultado)
        this.fase = 'resultado'
        this.guardarLocal({ token: this.token, finalizado: true })
        window.scrollTo({ top: 0 })
        if (porTiempo) {
          this.$vs.notify({ color: 'warning', title: 'Se terminó el tiempo', text: 'Tu prueba se envió con lo que habías respondido.', time: 6000 })
        }
      } catch (e) {
        this.$vs.notify({
          color: 'danger',
          title: 'No se pudo enviar',
          text: 'Revisa tu conexión e inténtalo otra vez. Tus respuestas siguen guardadas en este equipo.',
          time: 6000
        })
        if (porTiempo) setTimeout(() => this.enviar(true), 5000)
      } finally {
        this.enviando = false
        this.$vs.loading.close()
      }
    },
    otroEstudiante () {
      this.borrarLocal()
      this.detenerTemporizadores()
      this.token = null
      this.form = { nombres: '', apellidos: '' }
      this.preguntas = []
      this.respuestas = {}
      this.marcadas = {}
      this.actual = 0
      this.resultado = null
      this.errorInicio = ''
      this.segundosRestantes = null
      this.ultimoGuardado = null
      this.fase = 'bienvenida'
      window.scrollTo({ top: 0 })
    }
  }
}
</script>

<style>
.pl-pagina { min-height: 100vh; background: #f1f4f8; color: #1e293b; font-size: 14px; }
.pl-barra { position: sticky; top: 0; z-index: 30; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 24px; background: #fff; border-bottom: 1px solid #e2e8f0; }
.pl-barra-marca { display: flex; align-items: center; gap: 12px; min-width: 0; }
.pl-logo { width: 38px; height: 38px; border-radius: 6px; flex-shrink: 0; }
.pl-barra-titulos { display: flex; flex-direction: column; min-width: 0; }
.pl-barra-sup { font-size: 11px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: #046ae7; }
.pl-barra-titulo { font-size: 14px; font-weight: 600; color: #1e293b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 52vw; }
.pl-barra-der { display: flex; align-items: center; gap: 14px; flex-shrink: 0; }
.pl-reloj { display: inline-flex; align-items: center; gap: 6px; font-variant-numeric: tabular-nums; font-weight: 700; font-size: 15px; color: #1e293b; padding: 5px 10px; border: 1px solid #e2e8f0; border-radius: 6px; }
.pl-reloj.alerta { color: #c62828; border-color: #f5c2c2; background: #fff5f5; }
.pl-estudiante { display: inline-flex; align-items: center; gap: 6px; color: #475569; font-size: 13px; }
.pl-aviso-previa { background: #fff8e6; border-bottom: 1px solid #f7dfa4; color: #8a5a00; padding: 8px 24px; font-size: 13px; }

.pl-contenido { max-width: 1120px; margin: 0 auto; padding: 28px 20px 48px; }
.pl-contenido-ancho { max-width: 1400px; }
.pl-con-lectura { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px; align-items: start; }
.pl-lectura { position: sticky; top: 76px; background: #fff; border: 1px solid #e2e8f0; border-top: 3px solid #046ae7; border-radius: 8px; display: flex; flex-direction: column; max-height: calc(100vh - 96px); }
.pl-lectura-cab { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; padding: 14px 18px 10px; border-bottom: 1px solid #edf1f5; }
.pl-lectura-cab h3 { margin: 0; font-size: 16px; font-weight: 700; color: #0f172a; line-height: 1.3; }
.pl-lectura-plegar { display: none; align-items: center; gap: 4px; background: none; border: 1px solid #dbe2ea; border-radius: 6px; padding: 4px 8px; font-size: 12px; color: #475569; cursor: pointer; font-family: inherit; flex-shrink: 0; }
.pl-lectura-texto { padding: 14px 18px 18px; overflow: auto; font-size: 15px; line-height: 1.75; color: #1e293b; }
.pl-lectura-parrafos { white-space: pre-line; }
.pl-lectura-botones { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }
.pl-lectura-imagen { position: relative; display: block; width: 100%; padding: 0; margin-top: 12px; border: 1px solid #e2e8f0; border-radius: 6px; background: #fff; cursor: zoom-in; }
.pl-lectura-imagen img { display: block; width: 100%; height: auto; border-radius: 6px; }
.pl-visor { position: fixed; inset: 0; z-index: 200000; background: rgba(15, 23, 42, .86); display: flex; align-items: center; justify-content: center; padding: 24px; cursor: zoom-out; }
.pl-visor img { max-width: 96vw; max-height: 90vh; object-fit: contain; background: #fff; border-radius: 6px; }
.pl-visor-cerrar { position: absolute; top: 14px; right: 14px; width: 40px; height: 40px; border-radius: 50%; border: none; background: #fff; color: #0f172a; font-size: 20px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
.pl-centro { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 80px 0; color: #64748b; }
.pl-spinner { width: 34px; height: 34px; border: 3px solid #dbe5f3; border-top-color: #046ae7; border-radius: 50%; animation: pl-giro .8s linear infinite; }
@keyframes pl-giro { to { transform: rotate(360deg); } }

.pl-tarjeta { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 32px; max-width: 640px; margin: 0 auto; }
.pl-mensaje { text-align: center; }
.pl-mensaje h2, .pl-resultado h2, .pl-resumen h2 { font-size: 20px; font-weight: 700; color: #0f172a; margin: 12px 0 6px; }
.pl-gris { color: #64748b; }
.pl-etiqueta { display: block; font-size: 11px; font-weight: 600; letter-spacing: .05em; text-transform: uppercase; color: #64748b; margin-bottom: 4px; }

.pl-saludo { color: #046ae7; font-weight: 600; font-size: 14px; margin: 0 0 8px; }
.pl-titulo { font-size: 26px; line-height: 1.25; font-weight: 700; color: #0f172a; margin: 0 0 8px; }
.pl-libro { display: flex; align-items: center; gap: 8px; color: #475569; margin: 0 0 18px; }
.pl-institucion { border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 16px; margin-bottom: 18px; background: #fafbfd; }
.pl-institucion strong { display: block; font-size: 16px; color: #0f172a; }
.pl-institucion .pl-gris { font-size: 13px; }
.pl-datos { display: grid; grid-template-columns: repeat(3, 1fr); border: 1px solid #e2e8f0; border-radius: 8px; margin: 0 0 18px; padding: 0; list-style: none; }
.pl-datos li { padding: 12px 10px; text-align: center; border-left: 1px solid #e2e8f0; }
.pl-datos li:first-child { border-left: none; }
.pl-datos strong { display: block; font-size: 18px; color: #0f172a; }
.pl-datos span { font-size: 12px; color: #64748b; }
.pl-instrucciones { margin-bottom: 20px; }
.pl-instrucciones p { margin: 0; white-space: pre-line; line-height: 1.55; color: #334155; }
.pl-formulario { border-top: 1px solid #edf1f5; padding-top: 18px; }
.pl-indicacion { font-weight: 600; color: #1e293b; margin: 0 0 12px; }
.pl-campos { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px; }
.pl-campo span { display: block; font-size: 13px; font-weight: 600; color: #334155; margin-bottom: 5px; }
.pl-campo input { width: 100%; border: 1px solid #cbd5e1; border-radius: 6px; padding: 11px 12px; font-size: 15px; font-family: inherit; color: #0f172a; background: #fff; }
.pl-campo input:focus { outline: none; border-color: #046ae7; box-shadow: 0 0 0 3px rgba(4, 106, 231, .12); }
.pl-boton-ancho { width: 100%; margin-top: 4px; }
.pl-nota { font-size: 12px; color: #64748b; margin: 10px 0 0; text-align: center; }
.pl-error { display: flex; align-items: flex-start; gap: 6px; color: #b42318; background: #fef3f2; border: 1px solid #fecdca; border-radius: 6px; padding: 8px 10px; font-size: 13px; margin: 0 0 12px; }
.pl-alerta { display: flex; align-items: flex-start; gap: 8px; background: #fff8e6; border: 1px solid #f7dfa4; color: #8a5a00; border-radius: 6px; padding: 10px 12px; margin: 14px 0; font-size: 13px; text-align: left; }
.pl-alerta-roja { background: #fef3f2; border-color: #fecdca; color: #b42318; }
.pl-alerta i, .pl-error i { margin-top: 2px; }

.pl-prueba { display: grid; grid-template-columns: minmax(0, 1fr) 260px; gap: 20px; align-items: start; }
.pl-progreso { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; font-size: 13px; font-weight: 600; color: #334155; }
.pl-progreso > span { white-space: nowrap; }
.pl-ver-preguntas { display: none; margin-left: auto; align-items: center; gap: 6px; background: #fff; border: 1px solid #dbe2ea; border-radius: 6px; padding: 5px 10px; font-size: 12px; color: #334155; cursor: pointer; font-family: inherit; white-space: nowrap; }
.pl-barra-avance { margin: 0 0 14px !important; }
.pl-acciones { display: flex; justify-content: space-between; gap: 12px; margin-top: 16px; flex-wrap: wrap; }

.pl-navegacion { position: sticky; top: 76px; background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; }
.pl-nav-titulo { font-weight: 700; color: #0f172a; margin-bottom: 12px; }
.pl-nav-grilla { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; margin-bottom: 12px; }
.pl-nav-item { position: relative; height: 36px; border: 1px solid #cbd5e1; border-radius: 6px; background: #fff; color: #334155; font-weight: 600; font-size: 13px; cursor: pointer; font-family: inherit; }
.pl-nav-item:hover { border-color: #046ae7; }
.pl-nav-item.respondida { background: #dceafd; border-color: #a9c9f5; color: #0b4fa8; }
.pl-nav-item.actual { box-shadow: 0 0 0 2px #046ae7; border-color: #046ae7; }
.pl-nav-item.marcada::after { content: ''; position: absolute; top: 0; right: 0; border-style: solid; border-width: 0 10px 10px 0; border-color: transparent #ea5455 transparent transparent; border-top-right-radius: 5px; }
.pl-nav-leyenda { list-style: none; padding: 0; margin: 0 0 14px; display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: #64748b; }
.pl-nav-leyenda li { display: flex; align-items: center; gap: 8px; }
.pl-muestra { position: relative; width: 14px; height: 14px; border: 1px solid #cbd5e1; border-radius: 3px; background: #fff; }
.pl-muestra.respondida { background: #dceafd; border-color: #a9c9f5; }
.pl-muestra.marcada::after { content: ''; position: absolute; top: -1px; right: -1px; border-style: solid; border-width: 0 7px 7px 0; border-color: transparent #ea5455 transparent transparent; }
.pl-guardado { font-size: 11px; color: #94a3b8; margin: 10px 0 0; text-align: center; }

.pl-resumen { max-width: 720px; }
.pl-resumen-grilla { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 8px; margin: 16px 0; }
.pl-resumen-fila { display: flex; align-items: center; gap: 8px; justify-content: space-between; padding: 10px 12px; border: 1px solid #e2e8f0; border-radius: 6px; background: #fff; cursor: pointer; font-family: inherit; font-size: 13px; text-align: left; }
.pl-resumen-fila:hover { border-color: #046ae7; }
.pl-resumen-num { font-weight: 600; color: #1e293b; }
.pl-bandera { color: #ea5455; }
.pl-ok { color: #1f7a4a; font-weight: 600; }
.pl-pendiente { color: #b45309; font-weight: 600; }

.pl-resultado { text-align: center; }
.pl-icono-circulo { width: 56px; height: 56px; border-radius: 50%; background: #e7f6ee; color: #1f9254; display: inline-flex; align-items: center; justify-content: center; font-size: 26px; }
.pl-icono-gris { background: #f1f5f9; color: #64748b; }
.pl-nota-final { margin: 18px 0 6px; }
.pl-nota-valor { font-size: 52px; font-weight: 700; line-height: 1; font-variant-numeric: tabular-nums; }
.pl-nota-valor.aprobado { color: #1f9254; }
.pl-nota-valor.reprobado { color: #c62828; }
.pl-nota-max { font-size: 20px; color: #64748b; margin-left: 4px; }
.pl-estado-nota { display: inline-block; font-size: 13px; font-weight: 600; padding: 4px 10px; border-radius: 4px; }
.pl-estado-nota.aprobado { background: #e7f6ee; color: #1f7a4a; }
.pl-estado-nota.reprobado { background: #fdecec; color: #b42318; }
.pl-detalle { display: grid; grid-template-columns: repeat(3, 1fr); border: 1px solid #e2e8f0; border-radius: 8px; margin: 20px 0; text-align: center; }
.pl-detalle div { padding: 12px 8px; border-left: 1px solid #e2e8f0; }
.pl-detalle div:first-child { border-left: none; }
.pl-detalle dt { font-size: 12px; color: #64748b; font-weight: 500; }
.pl-detalle dd { margin: 4px 0 0; font-weight: 700; color: #0f172a; }
.pl-resultado .pl-alerta { justify-content: center; }

@media (max-width: 1180px) {
  .pl-con-lectura { grid-template-columns: 1fr; }
  .pl-lectura { position: static; max-height: none; }
  .pl-lectura-texto { max-height: 45vh; }
  .pl-lectura-plegar { display: inline-flex; }
}
@media (max-width: 960px) {
  .pl-prueba { grid-template-columns: 1fr; }
  .pl-ver-preguntas { display: inline-flex; }
  .pl-navegacion { display: none; position: static; order: -1; }
  .pl-navegacion.abierta { display: block; }
  .pl-nav-grilla { grid-template-columns: repeat(auto-fill, minmax(40px, 1fr)); }
}
@media (max-width: 640px) {
  .pl-barra { padding: 8px 14px; }
  .pl-estudiante { display: none; }
  .pl-barra-titulo { max-width: 44vw; }
  .pl-contenido { padding: 16px 12px 40px; }
  .pl-tarjeta { padding: 22px 18px; }
  .pl-titulo { font-size: 22px; }
  .pl-campos { grid-template-columns: 1fr; }
  .pl-progreso .pl-gris { display: none; }
  .pl-detalle { grid-template-columns: 1fr; }
  .pl-detalle div { border-left: none; border-top: 1px solid #e2e8f0; }
  .pl-detalle div:first-child { border-top: none; }
  .pl-acciones .con-vs-button, .pl-acciones .vs-button { flex: 1; }
}
</style>
