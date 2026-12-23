<template>
<div class="re">
  <encabezado-curso :titulo="nombreEvaluacion" :subtitulo="subtituloEvaluacion" icono="EditIcon" color="violeta" :regresar-a="regresarA" :con-regresar="!iniciarActivo" />

  <!-- Cargando la evaluación -->
  <vx-card v-if="cargando" class="re-vacio" role="status">
    <span class="re-sk re-sk-linea re-sk-corta"></span>
    <span class="re-sk re-sk-bloque"></span>
  </vx-card>
  <vx-card v-else-if="evaluaciones[0]===undefined" class="re-vacio">
    <vs-avatar square size="48px" color="danger" icon-pack="feather" icon="icon-alert-circle" />
    <h5 class="mt-3">No existe evaluación</h5>
  </vx-card>
  <vx-card v-else-if="sinPreguntas" class="re-vacio" role="alert">
    <vs-avatar square size="48px" color="primary" icon-pack="feather" icon="icon-inbox" />
    <h5 class="mt-3">Esta evaluación todavía no tiene preguntas</h5>
    <p class="re-desc">Avísale a tu docente para que las agregue. Podrás intentarlo de nuevo más tarde.</p>
    <vs-button color="primary" icon-pack="feather" icon="icon-arrow-left" @click="volver()">Volver a evaluaciones</vs-button>
  </vx-card>

  <div v-else>
    <!-- Aviso de la institución -->
    <vs-alert v-if="datosInstitucion.tipo_evaluacion == '1'" color="warning" icon-pack="feather" icon="icon-alert-triangle" class="re-aviso" role="alert">{{ datosInstitucion.mensaje_tipo_evaluacion }}</vs-alert>

    <div class="re-grid">
      <!-------INICIO SECCION RESPONDER---------->
      <div class="re-principal">
        <!-- Evaluación ya completada -->
        <vx-card v-if="volverActivo===true" class="re-centro">
          <vs-avatar square size="48px" color="success" icon-pack="feather" icon="icon-check-circle" />
          <h5 class="mt-3">Esta evaluación ya fue completada</h5>
          <p class="re-desc">Puedes revisar tus resultados en la lista de evaluaciones.</p>
          <vs-button color="primary" icon-pack="feather" icon="icon-arrow-left" @click="volver()">Volver</vs-button>
        </vx-card>

        <!-- Antes de empezar -->
        <vx-card v-if="verificando && volverActivo!==true" class="re-centro" aria-hidden="true">
          <span class="re-sk re-sk-linea re-sk-corta"></span>
          <span class="re-sk re-sk-bloque"></span>
        </vx-card>
        <vx-card v-else-if="verbtniniciar===true" class="re-centro">
          <div v-if="preguntas.items===undefined">
            <vs-avatar square size="48px" color="primary" icon-pack="feather" icon="icon-inbox" />
            <h5 class="mt-3">No existen preguntas para esta evaluación</h5>
          </div>
          <div v-else class="re-inicio">
            <vs-avatar square size="56px" color="primary" icon-pack="feather" icon="icon-play-circle" />
            <h5 class="mt-3">¿Listo para empezar?</h5>
            <ul class="re-datos">
              <li class="re-dato"><span class="re-etiqueta">Preguntas</span><span class="re-valor">{{ totalPreguntas }}</span></li>
              <li class="re-dato"><span class="re-etiqueta">Duración</span><span class="re-valor">{{ evaluaciones[0].duracion }} min</span></li>
              <li class="re-dato"><span class="re-etiqueta">Disponible hasta</span><span class="re-valor">{{ evaluaciones[0].fecha_fin }}</span></li>
            </ul>
            <p v-if="evaluaciones[0].descripcion" class="re-desc">{{ evaluaciones[0].descripcion }}</p>
            <ul class="re-consejos">
              <li><feather-icon icon="ClockIcon" svgClasses="w-4 h-4" /> El tiempo empieza a correr cuando pulses «Iniciar».</li>
              <li><feather-icon icon="WifiIcon" svgClasses="w-4 h-4" /> Comprueba tu conexión y no cierres ni recargues esta página.</li>
              <li><feather-icon icon="CheckSquareIcon" svgClasses="w-4 h-4" /> Puedes moverte entre preguntas y cambiar tus respuestas antes de finalizar.</li>
            </ul>
            <vs-button color="primary" size="large" icon-pack="feather" icon="icon-play" @click="modalConfirm()">Iniciar evaluación</vs-button>
          </div>
        </vx-card>

        <!-- Preguntas (las opciones se muestran al iniciar) -->
        <div v-show="iniciarActivo" id="re-preguntas">
          <div v-for="(item, index) in preguntas.items" :key="index" v-bind:id="'contenPreg'+(index+1)" :style="{ display: currentx === index + 1 ? 'block' : 'none' }" class="re-pregunta">
            <vx-card>
              <div class="re-pregunta-cab">
                <vs-chip color="primary" transparent class="re-chip">Pregunta {{ index+1 }} de {{ totalPreguntas }}</vs-chip>
                <vs-chip v-if="item.puntaje_pregunta" color="dark" transparent class="re-chip">{{ item.puntaje_pregunta }} pts</vs-chip>
              </div>
              <div class="re-enunciado"><span class="pregAbierta" v-html="renderLatex(item.descripcion)"></span></div>

              <img v-if="item.img_pregunta" v-bind:src="$data_url+'archivos/img/img_preguntas/'+item.img_pregunta" class="re-img altura" alt="Imagen de la pregunta">

              <p v-if="item.indicaciones" class="re-indicaciones">{{ item.indicaciones }}</p>

              <div v-bind:id="'contenOpciones'+(index+1)" class="re-opciones">
                <template v-if="iniciarActivo">
                  <!-- respuesta escrita (tipos 2 y 6) -->
                  <vs-textarea v-if="tipoPregunta(item) === 2 || tipoPregunta(item) === 6" v-model="textos[item.id]" rows="5" height="140px" placeholder="Escribe tu respuesta..." class="re-textarea" />
                  <!-- una sola opción (tipos 3 y 5) -->
                  <template v-else-if="tipoPregunta(item) === 3 || tipoPregunta(item) === 5">
                    <div v-for="op in item.opciones" :key="op.id_opcion_pregunta" class="re-op">
                      <vs-radio v-model="seleccion[item.id]" :vs-name="String(item.id)" :vs-value="String(op.id_opcion_pregunta)" color="primary">
                        <span class="re-op-contenido">
                          <span class="re-op-texto" v-html="renderLatex(op.opcion)"></span>
                          <img v-if="tipoPregunta(item) !== 3 && op.img_opcion && op.img_opcion !== 'null'" :src="$data_url+'archivos/img/img_preguntas/'+op.img_opcion" class="re-op-img altura" alt="">
                        </span>
                      </vs-radio>
                    </div>
                  </template>
                  <!-- varias opciones (tipo 1) -->
                  <template v-else-if="tipoPregunta(item) === 1">
                    <div v-for="op in item.opciones" :key="op.id_opcion_pregunta" class="re-op">
                      <vs-checkbox v-model="seleccion[item.id]" :vs-value="String(op.id_opcion_pregunta)" color="primary" icon-pack="feather" icon="icon-check">
                        <span class="re-op-contenido">
                          <span class="re-op-texto" v-html="renderLatex(op.opcion)"></span>
                          <img v-if="op.img_opcion && op.img_opcion !== 'null'" :src="$data_url+'archivos/img/img_preguntas/'+op.img_opcion" class="re-op-img altura" alt="">
                        </span>
                      </vs-checkbox>
                    </div>
                  </template>
                </template>
              </div>
            </vx-card>
          </div>

          <!-- Anterior / siguiente -->
          <div v-if="iniciarActivo===true && totalPreguntas > 0" class="re-pie">
            <vs-button color="primary" type="border" icon-pack="feather" icon="icon-chevron-left" :disabled="currentx <= 1" @click="irA(currentx - 2)">Anterior</vs-button>
            <vs-button v-if="currentx < totalPreguntas" color="primary" icon-pack="feather" icon="icon-chevron-right" icon-after @click="irA(currentx)">Siguiente</vs-button>
            <vs-button v-else color="primary" icon-pack="feather" icon="icon-check" @click="openConfirm">Finalizar evaluación</vs-button>
          </div>
        </div>
      </div>

      <!-- Panel lateral: tiempo, avance y navegación -->
      <aside class="re-lateral">
        <vx-card class="re-panel" :class="{ 're-urgente': urgente }">
          <p class="re-panel-titulo"><feather-icon icon="ClockIcon" svgClasses="w-4 h-4" /> Tiempo</p>
          <div v-if="iniciarActivo===false" class="re-duracion">{{ evaluaciones[0].duracion }} minutos</div>
          <div v-show="iniciarActivo===true" class="reloj re-reloj"></div>
          <p v-if="iniciarActivo===false" class="re-panel-nota">Disponible del {{ evaluaciones[0].fecha_inicio }} al {{ evaluaciones[0].fecha_fin }}</p>

          <template v-if="iniciarActivo===true">
            <p class="re-panel-titulo re-mt"><feather-icon icon="CheckSquareIcon" svgClasses="w-4 h-4" /> Avance</p>
            <vs-progress :percent="porcentaje" color="success" role="progressbar" aria-valuemin="0" :aria-valuemax="totalPreguntas" :aria-valuenow="respondidasIdx.length"></vs-progress>
            <p class="re-panel-nota"><b>{{ respondidasIdx.length }}</b> de {{ totalPreguntas }} respondidas</p>

            <div class="re-nav">
              <vs-button v-for="(item, index) in preguntas.items" :key="index" size="small" class="re-nav-btn" :color="currentx === index+1 ? 'primary' : (respondidasIdx.indexOf(index) > -1 ? 'success' : 'dark')" :type="currentx === index+1 || respondidasIdx.indexOf(index) > -1 ? 'filled' : 'border'" @click="currentx=(index+1); verPreguntaSelec(index)" v-bind:id="'botonRespuesta'+index" :aria-label="'Ir a la pregunta ' + (index+1)" :aria-current="currentx === index+1 ? 'true' : 'false'">{{ index+1 }}</vs-button>
            </div>
            <div class="re-leyenda">
              <vs-chip color="success" transparent>Respondida</vs-chip>
              <vs-chip color="dark" transparent>Pendiente</vs-chip>
            </div>

            <vs-button color="primary" class="re-btn-bloque" icon-pack="feather" icon="icon-check" @click="openConfirm">Finalizar evaluación</vs-button>
            <vs-button color="primary" type="border" class="re-btn-bloque" icon-pack="feather" icon="icon-arrow-left" @click="salir()">Salir</vs-button>
          </template>
        </vx-card>
      </aside>
    </div>
  </div>

  <!--modales (no se cierran con Esc ni haciendo clic fuera: se está por rendir)-->
  <!-- Modal: código de la evaluación -->
  <vs-popup title="Código de la evaluación" :active="popupCodigoEvaluacion" :button-close-hidden="true">
    <div>
      <p class="mb-3">Escribe el código que te dio tu docente para poder empezar.</p>
      <vs-input v-model="codigoEvaluacion" class="re-codigo w-full" maxlength="10" autocomplete="off" placeholder="Código" aria-label="Código de la evaluación" :danger="!!errorCodigo" :danger-text="errorCodigo" @keydown.space.prevent @keydown.enter="validarCodigoUI()" @input="errorCodigo = ''" />
      <div class="re-pie-modal">
        <vs-button color="primary" type="flat" :disabled="validandoCodigo" @click="popupCodigoEvaluacion = false; errorCodigo = ''">Cancelar</vs-button>
        <vs-button color="primary" icon-pack="feather" icon="icon-check" :disabled="validandoCodigo" @click="validarCodigoUI()">{{ validandoCodigo ? 'Validando…' : 'Validar y empezar' }}</vs-button>
      </div>
    </div>
  </vs-popup>

  <!-- Modal: confirmar el envío de la evaluación -->
  <vs-popup title="Enviar evaluación" :active="modalFinalizar && (enviando || !evaluacionFinalizada)" :button-close-hidden="true">
    <div v-if="modalFinalizar">
      <p>Respondiste <b>{{ respondidasIdx.length }}</b> de <b>{{ totalPreguntas }}</b> preguntas.</p>
      <vs-alert v-if="faltanPreguntas > 0" color="warning" icon-pack="feather" icon="icon-alert-triangle" class="my-3">Te {{ faltanPreguntas === 1 ? 'falta' : 'faltan' }} <b>{{ faltanPreguntas }}</b> {{ faltanPreguntas === 1 ? 'pregunta sin responder' : 'preguntas sin responder' }}. Las que dejes vacías quedarán sin puntaje.</vs-alert>
      <p class="mt-3">Una vez enviada, no podrás cambiar tus respuestas.</p>
      <div class="re-pie-modal">
        <vs-button color="primary" type="flat" :disabled="enviando" @click="modalFinalizar = false">Seguir respondiendo</vs-button>
        <vs-button color="primary" icon-pack="feather" icon="icon-send" :disabled="enviando" @click="confirmarFinalizar()">{{ enviando ? 'Enviando…' : 'Enviar evaluación' }}</vs-button>
      </div>
    </div>
  </vs-popup>
</div>
</template>

<script>
import flatPickr from 'vue-flatpickr-component';
import 'flatpickr/dist/flatpickr.css';
import Vue from 'vue'
import axios from 'axios'
import vSelect from 'vue-select'
import moment from 'moment'
import $ from 'jquery'
import VueRouter from 'vue-router'
import { renderLatex } from '@/utils/renderLatex'
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
import 'mathlive/mathlive-static.css'
import 'mathlive/mathlive-fonts.css'
import 'katex/dist/katex.min.css'
    var respondidas = [];
    var x = null;
    export default {
        data(){
            return {
              preguntas: [],
              pregunta: {descripcion: '', id_tema: '', respuesta: '', opcion1: '', opcion2: '', opcion3: '', img_pregunta: '', img_respuesta: '', img_opcion1: '', img_opcion2: '', img_opcion3: ''},
              evaluaciones: [],
              evaluacion: {nombre: '', asignatura: '', descripcion: '', fecha_inicio: '', fecha_fin: '', estado: '', duracion: '', nombre_evaluacion: ''},
              usuario: [],
              estudiante: null,
              nombre_estudiante: null,
              apellido_estudiante: null,
              opcionesSelec: [],
              urlOrigen: '',
              iniciarActivo: false,
              currentx: 1,
              volverActivo: false,
              verbtniniciar: true,
              calificacion: 0,
              id_evalRevisar: '',
              grupo_estudiante: '',
              preguntas_escritas: [],
              tipo_preguntas_escritas: [],
              respuestasAcum: [],
              contadorIntentosgrupo: 0,
              vectorLink: [],
              popupInformacion: false,
              datosInstitucion:'',
              popupCodigoEvaluacion:false,
              codigoEvaluacion:'',
              ipDireccion:'',
              intervalId: null,  // Guarda el ID del setInterval

              //tiempo evaluacion
              tiempoRestante: 0, // Tiempo restante de la evaluación
              tiempoTranscurrido: 0, // Tiempo transcurrido desde la última vez
              intervaloTiempo: null,  // Guarda el ID del setInterval

              evaluacionFinalizada: false,

              // solo visuales: carga, verificación de si ya la resolvió y preguntas respondidas
              cargando: true,
              sinPreguntas: false,
              verificando: true,
              // respuestas elegidas: id de opción (tipos 3 y 5), arreglo de ids (tipo 1) y texto (tipos 2 y 6)
              seleccion: {},
              textos: {},
              // modales: confirmar envío y código de la evaluación
              modalFinalizar: false,
              enviando: false,
              validandoCodigo: false,
              errorCodigo: '',
            }
        },
        components: {
            'v-select': vSelect,
            flatPickr,
            EncabezadoCurso
        },
        computed: {
            totalPreguntas(){
                return this.preguntas && this.preguntas.items ? this.preguntas.items.length : 0
            },
            // preguntas con alguna opción elegida o texto escrito (solo para el avance)
            respondidasIdx(){
                const items = (this.preguntas && this.preguntas.items) || []
                const resp = []
                items.forEach((p, i) => {
                    const tipo = parseInt(p.id_tipo_pregunta)
                    if (tipo === 2 || tipo === 6) {
                        const t = this.textos[p.id]
                        if (t && String(t).trim() !== '') resp.push(i)
                    } else {
                        const v = this.seleccion[p.id]
                        if (Array.isArray(v) ? v.length > 0 : (v !== null && v !== undefined && v !== '')) resp.push(i)
                    }
                })
                return resp
            },
            porcentaje(){
                return this.totalPreguntas ? Math.round(this.respondidasIdx.length * 100 / this.totalPreguntas) : 0
            },
            nombreEvaluacion(){
                const e = this.evaluaciones[0]
                return e ? (e.nombre_evaluacion || e.nombreasignatura || 'Evaluación') : 'Evaluación'
            },
            subtituloEvaluacion(){
                const e = this.evaluaciones[0]
                if (!e || !this.usuario) return ''
                const partes = []
                if (e.nombre_evaluacion && e.nombreasignatura) partes.push(e.nombreasignatura)
                const nombre = ((this.usuario.nombres || '') + ' ' + (this.usuario.apellidos || '')).trim()
                if (nombre) partes.push(nombre)
                if (this.usuario.cedula) partes.push(this.usuario.cedula)
                return partes.join(' · ')
            },
            // último minuto: el panel del tiempo se pone en rojo
            faltanPreguntas(){
                return Math.max(this.totalPreguntas - this.respondidasIdx.length, 0)
            },
            urgente(){
                return this.iniciarActivo && this.tiempoRestante > 0 && this.tiempoRestante <= 60000
            },
            regresarA(){
                return this.usuario && this.usuario.id_group === 4 ? '/estudiante/evaluaciones' : '/evaluaciones'
            },
        },
        created(){
            this.$vs.loading()
            localStorage.removeItem('estado');
            this.vectorLink = (this.$route.params.id).split('-')
            this.id_evalRevisar = this.vectorLink[0]//localStorage.getItem("id_evalRevisar");
            this.grupo_estudiante = localStorage.getItem("grupo_estudiante");
            var url = location.pathname.split('/');
            var urlBack = window.location.href
            var urlV = urlBack.split('/')
            this.urlOrigen = urlV[0]+'/'+urlV[1]+'/'+urlV[2]+'/estudiante/evaluaciones'
            this.usuario = JSON.parse(localStorage.getItem('usuario'));

            if( this.usuario ){
                this.verificarCurso()
                this.estudiante = this.usuario.idusuario
                this.nombre_estudiante = this.usuario.nombres
                this.apellido_estudiante = this.usuario.apellidos
                localStorage.evaluacionxLink = ''
            }else{
                localStorage.evaluacionxLink = this.$route.params.id
                //alert('Antes de rendir esta evaluación debes iniciar sesion. Si aún no te has registrado puedes hacerlo en este momento.')
                window.location.href = urlV[0]+'/'+urlV[1]+'/'+urlV[2];
            }

            this.$http.get(this.$server_url+'evaluacionEstudiante/'+this.id_evalRevisar).then(res => {
                this.cargando = false
                if(res.data.length > 0){
                    this.evaluaciones = res.data
                    this.validarTiempo()
                    this.preguntasEvaluacionGrupo()
                }else{
                    this.sinPreguntas = true
                }
            }).catch(() => { this.cargando = false })
        },
        mounted(){
          let me = this
          me.getIp()
          me.getDatosInstitucion()// Obtener el tiempo transcurrido cuando el componente se monta

          // Agregar el listener para el cambio de visibilidad de la página
          document.addEventListener("visibilitychange", this.handleVisibilityChange);

          window.addEventListener('beforeunload', this.handleBeforeUnload);

        },
        beforeDestroy() {
            // Limpia el intervalo antes de destruir el componente o cambiar de ruta
            if (this.intervalId) {
            clearInterval(this.intervalId);
            }

            if (this.iniciarActivo ) {
                this.guardarTiempoTranscurrido(); // Guardar el tiempo antes de destruir el componente (cuando se navega a otra página)

                // Limpieza
                // window.removeEventListener('beforeunload', this.handleBeforeUnload);

                // Eliminar el listener para el cambio de visibilidad
                document.removeEventListener("visibilitychange", this.handleVisibilityChange);
                window.removeEventListener('beforeunload', this.handleBeforeUnload);
            }
        },
        destroyed() {
            localStorage.setItem('antes de destruir', 'si se pudo guardar el tiempo');

            if (this.iniciarActivo && !this.evaluacionFinalizada) {
                this.guardarTiempoTranscurrido(); // Guardar el tiempo antes de destruir el componente (cuando se navega a otra página)


                // Limpiamos el evento cuando el componente se destruye
                window.removeEventListener('beforeunload', this.handleVisibilityChange);
                window.removeEventListener('beforeunload', this.handleBeforeUnload);
            }

        },
        beforeRouteLeave(to, from, next) {
            if (this.iniciarActivo && !this.evaluacionFinalizada) {
                const answer = window.confirm('¿Estás seguro de salir de la evaluación?');
            if (answer) {
                next(); // permitir navegación
            } else {
                next(false); // cancelar navegación
            }
            } else {
            next(); // continuar si no hay sesión activa
            }
        },
        methods: {
            renderLatex,
            tipoPregunta(item){
                return parseInt(item.id_tipo_pregunta)
            },
            // Ir a una pregunta (anterior / siguiente)
            irA(index){
                if (index < 0 || index >= this.totalPreguntas) return
                this.currentx = index + 1
                this.verPreguntaSelec(index)
                const el = document.getElementById('re-preguntas')
                if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
            },
            salir(){
                this.$router.push(this.regresarA)
            },
            handleBeforeUnload(event) {
                if (this.iniciarActivo && !this.evaluacionFinalizada) {
                    console.log("💾 Guardando tiempo antes de salir...");

                    // Intenta guardar el tiempo (¡tené en cuenta que async no siempre se respeta aquí!)
                    this.guardarTiempoTranscurrido();

                    // Mostrar alerta para evitar que el usuario cierre la pestaña
                    event.preventDefault();       // Necesario para algunos navegadores
                    event.returnValue = '¿Estás seguro de salir?';       // Esto dispara el mensaje de confirmación del navegador
                    return '';                    // Por compatibilidad
                }
            },
            handleVisibilityChange() {
                let me = this;

                // Solo guarda si 'iniciarActivo' es verdadero
                if (this.iniciarActivo && !this.evaluacionFinalizada) {



                    // Si la página está oculta
                    if (document.visibilityState === "hidden") {
                        console.log("🔒 Guardando el tiempo transcurrido antes de cerrar o cambiar de pestaña...");

                        // Llamamos a tu método para guardar el tiempo
                        this.guardarTiempoTranscurrido()
                            .then(() => {
                            console.log("✅ Tiempo guardado antes de que la página se oculte");
                            })
                            .catch((error) => {
                            console.error("❌ Error al guardar el tiempo:", error);
                            });
                    } else {
                        // Si la página vuelve a ser visible
                        console.log("📈 Página visible nuevamente");

                        // Llamamos a tu método para guardar el tiempo también si es necesario
                        this.guardarTiempoTranscurrido()
                            .then(() => {
                            console.log("✅ Tiempo guardado al volver a la página");
                            })
                            .catch((error) => {
                            console.error("❌ Error al guardar el tiempo al regresar", error);
                            });
                    }
                }
            },
            obtenerTiempoTranscurrido() {
                this.$http.get(this.$server_url + 'obtenerTiempoTranscurrido', {
                params: {
                    id_estudiante: this.usuario.idusuario,
                    id_evaluacion: this.id_evalRevisar
                }
                }).then(response => {
                if (response.data.status === 1) {
                    // ✅ Asegúrate de convertir el valor en número
                    this.tiempoTranscurrido = parseInt(response.data.tiempo_transcurrido || 0);

                    this.f_tiempo(this.evaluaciones[0].duracion);

                    this.calcularTiempoRestante();

                    // ✅ Aquí inicia el contador real
                    this.intervaloTiempo = setInterval(() => {
                        this.tiempoTranscurrido += 1000; // Aumenta 1 segundo (en milisegundos)
                        this.calcularTiempoRestante();
                    }, 1000);
                }
                }).catch(error => {
                console.error('Error al obtener el tiempo:', error);
                });
            },

            calcularTiempoRestante() {
                const totalMs = this.evaluaciones[0].duracion * 60 * 1000;
                this.tiempoRestante = Math.max(totalMs - this.tiempoTranscurrido, 0);
            },
            guardarTiempoTranscurrido() {
                return new Promise((resolve, reject) => {
                    // Verifica que los datos sean correctos antes de proceder
                    if (!this.usuario || !this.id_evalRevisar || !this.tiempoTranscurrido) {
                    reject("Faltan datos necesarios para guardar el tiempo.");
                    return;
                    }

                    console.log("🔄 Guardando tiempo transcurrido...");

                    // Usar axios para enviar la solicitud POST
                    axios.post(this.$server_url +"guardarTiempoTranscurrido", {
                    id_estudiante: this.usuario.idusuario,
                    id_evaluacion: this.id_evalRevisar,
                    tiempoTranscurrido: this.tiempoTranscurrido,
                    })
                    .then((response) => {
                        if (response.data.status === 1) {
                            // Guardar el estado en localStorage
                            const estado = { mensaje: 'Estado guardado' };
                            localStorage.setItem('estado', JSON.stringify(estado));
                            resolve();  // Si la solicitud es exitosa

                        } else {
                            // Guardar el estado en localStorage
                            const estado = { mensaje: 'Estado no guardado' };
                            localStorage.setItem('estado', JSON.stringify(estado));
                            reject("Error al guardar el tiempo: " + response.data.message);
                        }
                    })
                    .catch((error) => {
                        reject("❌ Error al realizar la solicitud: " + error);
                    });
                });
            },
          async getIp() {
            try {
              const response = await axios.get('https://api.ipify.org?format=json');
              this.ipDireccion = response.data.ip;
              console.log("i", this.ipDireccion);
            } catch (error) {
              console.error('Error al obtener la IP:', error);
            }
          },
          getDatosInstitucion(){
            let me = this
            //datos institucion
            this.$http.get(this.$server_url+'institucion/'+me.usuario.institucion_idInstitucion)
            .then(res=>{
                me.datosInstitucion = res.data
            })
            .catch(function (error){
                console.log(error)
            })
          },
            getEvaluacion(item){
                let formData = new FormData();
                    formData.append('estudiante', this.estudiante);
                    formData.append('evaluacion',  item);

                this.$http.post(this.$server_url+`verifRespEvaluacion`, formData).then(res => {
                    this.$vs.loading.close()
                    this.verificando = false
                    if( res.data.length > 0 ){
                        this.volverActivo = true;
                        this.verbtniniciar = false;
                    }else{
                        this.verbtniniciar = true;
                    }
                }).catch(() => { this.verificando = false; this.$vs.loading.close() })
            },
            validarTiempo(){
                if( this.evaluaciones[0].fecha_actual < this.evaluaciones[0].fecha_inicio ){
                    this.volver()
                }
                if( this.evaluaciones[0].fecha_actual > this.evaluaciones[0].fecha_fin ){
                    this.volver()
                }

                let dia_actual = (this.evaluaciones[0].fecha_actual).split('-')
                let dia_actual1 = dia_actual[2].split(' ')
                let dia_actual_1 = dia_actual1[0]

                let dia_fin = (this.evaluaciones[0].fecha_fin).split('-')
                let dia_fin1 = dia_fin[2].split(' ')
                let dia_fin_1 = dia_fin1[0]

                if( dia_actual_1 === dia_fin_1 ){
                    let tiempo_fin1 = this.evaluaciones[0].fecha_fin.split(' ');
                    let tiempo_fin2 = (tiempo_fin1[1]).split(':');

                    let tiempo_actual1 = this.evaluaciones[0].fecha_actual.split(' ');
                    let tiempo_actual2 = (tiempo_actual1[1]).split(':');

                    let tiempo = ((parseInt(tiempo_fin2[0]+''+tiempo_fin2[1]+''+tiempo_fin2[2]) - parseInt(tiempo_actual2[0]+''+tiempo_actual2[1]+''+tiempo_actual2[2]))*600)-10000;//600 compensar tiempo

                    if( tiempo < 0 ){
                        alert('Esta evaluación ha finalizado.');
                        this.volver()
                    }else{
                        setInterval(() => {
                            console.log("hola mundo 2")
                            alert('Esta evaluación ha finalizado.');
                            this.calificarValidado()
                        }, tiempo)
                    }
                }

            },
            modalConfirm(){
              let me = this
              if(me.datosInstitucion.ifcodigoEvaluacion == 0){
                me.empezarEvaluacion()
              }else{
                me.popupCodigoEvaluacion = true
                me.errorCodigo = ''
                me.$nextTick(() => { const i = document.querySelector('.re-codigo input'); if (i) i.focus() })
              }
            },
            // Validación en línea antes de llamar a validateCodigo
            validarCodigoUI(){
                const c = (this.codigoEvaluacion || '').trim()
                if (!c) { this.errorCodigo = 'Escribe el código que te dio tu docente.'; return }
                if (c.length > 10) { this.errorCodigo = 'El código no puede tener más de 10 caracteres.'; return }
                this.errorCodigo = ''
                this.validateCodigo()
            },
            validateCodigo(){
              let me = this
              //no puede quedar vacio
              if(!me.codigoEvaluacion){
                me.$vs.notify({
                  text: 'Ingrese el código de la evaluación',
                  color: 'danger',
                  iconPack: 'feather'
                })
                return
              }
              //no puede ser mayor a 10 digitos
              if(me.codigoEvaluacion.length > 10){
                me.$vs.notify({
                  text: 'El código no puede ser mayor a 10 dígitos',
                  color: 'danger',
                  iconPack: 'feather'
                })
                return
              }
              //api post validateCodigo
              let formData = new FormData();
              formData.append('codigo',        me.codigoEvaluacion)
              formData.append('id_evaluacion', me.id_evalRevisar)
              me.$vs.loading()
              me.validandoCodigo = true
              me.$http.post(me.$server_url+'validateCodigo', formData)
              .then(function (res) {
                me.$vs.loading.close()
                me.validandoCodigo = false
                if(res.data.status == 0){
                  me.errorCodigo = res.data.message || 'Código incorrecto.'
                  me.$vs.notify({
                    text: res.data.message,
                    color: 'danger',
                    iconPack: 'feather'
                  })
                  return
                }
                if(res.data == 1){
                  me.$vs.notify({
                    text: 'Código validado correctamente',
                    color: 'success',
                    iconPack: 'feather'
                  })
                  me.popupCodigoEvaluacion = false
                  me.empezarEvaluacion()
                }else{
                  me.errorCodigo = 'Código incorrecto. Revísalo e inténtalo de nuevo.'
                  me.$vs.notify({
                    text: 'Código incorrecto',
                    color: 'danger',
                    iconPack: 'feather'
                  })
                }
              })
              .catch(e =>{
                me.$vs.loading.close()
                me.validandoCodigo = false
                me.errorCodigo = 'No pudimos validar el código. Inténtalo de nuevo.'
                me.$vs.notify({
                  text: 'Error al validar el código',
                  color: 'danger',
                  iconPack: 'feather'
                })
              })
            },
             //function para guardar la fecha que inicio la evaluacion
             empezarEvaluacion(){
              let me = this
              let formData = new FormData();
              formData.append('id_estudiante',  me.usuario.idusuario);
              formData.append('id_evaluacion',  me.id_evalRevisar)
              formData.append('grupo',          me.grupo_estudiante);
              formData.append('codigoUnico',    localStorage.codigoUnico)
              formData.append('ifcodigoEvaluacion', me.datosInstitucion.ifcodigoEvaluacion)
              //ipDireccion
              formData.append('ipDireccion', me.ipDireccion)
              me.$http.post(me.$server_url+'empezarEvaluacion',formData)
              .then(function (res) {
                if(res.data.status == 0){
                  me.$vs.notify({
                      text: res.data.message,
                      color: 'danger',
                      iconPack: 'feather'
                  })
                  //recargar la pagina
                  window.location.href = me.urlOrigen;
                  return
                }
                if(res.data.status == 3){
                  me.$vs.notify({
                    text: res.data.message,
                    color: 'danger',
                    iconPack: 'feather',
                    time:8000
                  })
                  return
                }
                if(res.data.status == 2){
                  if(res.data.codigoUnico){
                    localStorage.codigoUnico = res.data.codigoUnico
                  }
                }
                //Iniciar la evaluación
                me.iniciar()
              })
              .catch(function (error) {
                  me.$vs.notify({
                      text: 'Error al iniciar la evaluación',
                      color: 'danger',
                      iconPack: 'feather'
                  })
              })
            },
            iniciar(){
              let me = this
                //Obtener el tiempo transcurrido
                this.obtenerTiempoTranscurrido();
                // Copia local de los datos — NO uses this dentro del event
                const idEstudiante = this.usuario.idusuario;
                const idEvaluacion = this.id_evalRevisar;
                const serverUrl = this.$server_url;

                window.addEventListener('beforeunload', function (event) {
                    const tiempo = window.__TIEMPO_TRANSCURRIDO || 0;

                    if (!tiempo || isNaN(tiempo)) return;

                    const data = {
                    id_estudiante: idEstudiante,
                    id_evaluacion: idEvaluacion,
                    tiempoTranscurrido: tiempo
                    };

                    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });

                    navigator.sendBeacon(serverUrl + 'guardarTiempoTranscurrido', blob);
                });
              me.iniciarActivo=true;
              me.verbtniniciar=false;
            //   this.f_tiempo(this.evaluaciones[0].duracion);
              for( var j=1; j<=this.preguntas.items.length; j++ ){
                  document.getElementById("contenPreg"+j).style.display = "none";
              }
              this.verbtniniciar = false;
              ///muestra la primera pregunta
              document.getElementById("contenPreg1").style.display = "block";

            //   function marcarBoton(index){
            //       $('#botonRespuesta'+index).addClass('marcarBotonResp');
            //   }

                // estado inicial de las respuestas; las opciones las dibuja el template (vs-radio / vs-checkbox / vs-textarea)
                const sel = {}
                const txt = {}
                for( var i=0; i<this.preguntas.items.length; i++ ){
                    const preg = this.preguntas.items[i]
                    const tipo = parseInt(preg.id_tipo_pregunta)
                    if( tipo === 2 || tipo === 6 ){ txt[preg.id] = ''; continue }
                    if( tipo === 1 ) sel[preg.id] = []
                    else if( tipo === 3 || tipo === 5 ) sel[preg.id] = null
                }
                this.seleccion = sel
                this.textos = txt
            },
            verPreguntaSelec(index){
                for( var j=1; j<=this.preguntas.items.length; j++ ){
                    document.getElementById("contenPreg"+j).style.display = "none";
                }
                document.getElementById("contenPreg"+(index+1)).style.display = "block";
            },
            openConfirm() {
                this.modalFinalizar = true
            },
            confirmarFinalizar() {
                if (this.enviando) return
                this.enviando = true
                this.calificarValidado()
            },
            calificarValidado(){
              let me = this
              this.evaluacionFinalizada = true;
                var pregsRecorrer = this.preguntas.items
                var opcionesSeleccionadas = []
                var opcionesSeleccionadasV = []
                var califPregFinal = 0;
                me.$vs.loading()
                for( var j=0; j<pregsRecorrer.length; j++ ){
                    var index = this.respuestasAcum.map(function(e) { return e.id_pregunta; }).indexOf(pregsRecorrer[j].id);

                    if( pregsRecorrer[j].id_tipo_pregunta === 1 || pregsRecorrer[j].id_tipo_pregunta === 3 || pregsRecorrer[j].id_tipo_pregunta === 5  ){

                        if( pregsRecorrer[j].id_tipo_pregunta === 3 || pregsRecorrer[j].id_tipo_pregunta === 5 ){
                            // opción elegida (undefined si no eligió ninguna, igual que antes)
                            const elegida = this.seleccion[pregsRecorrer[j].id]
                            opcionesSeleccionadas = (elegida === null || elegida === undefined || elegida === '') ? undefined : String(elegida)
                        }else{
                            // casillas marcadas, en el orden en que se muestran las opciones: "id1,id2,"
                            const marcadas = this.seleccion[pregsRecorrer[j].id] || []
                            const lista = (pregsRecorrer[j].opciones || []).filter(op => marcadas.indexOf(String(op.id_opcion_pregunta)) > -1).map(op => op.id_opcion_pregunta + ',').join('')
                            opcionesSeleccionadas = lista === '' ? [] : lista
                        }

                        try {
                            var tamselecV = 0;
                            opcionesSeleccionadasV = opcionesSeleccionadas.split(',')
                            if(opcionesSeleccionadasV===undefined){
                                opcionesSeleccionadasV=''
                                tamselecV = 1
                            }else{
                                tamselecV = opcionesSeleccionadasV.length-1
                                if(opcionesSeleccionadasV.length-1<=0){
                                    tamselecV = 1
                                }
                            }

                            var opcionRespuesta = (this.respuestasAcum[index].id_opcion_pregunta).split(',')
                            var califPreg = 0;
                            for( var i=0; i<tamselecV; i++ ){
                                for( var k=0; k<opcionRespuesta.length; k++ ){

                                    if( opcionesSeleccionadasV[i] === opcionRespuesta[k] ){
                                        //alert(opcionesSeleccionadasV[i] +'==='+ opcionRespuesta[k]);
                                        califPreg++
                                    }
                                }
                            }

                            if( tamselecV > opcionRespuesta.length ){
                                califPreg = califPreg - (tamselecV - opcionRespuesta.length)
                            }
                            califPregFinal = ((califPreg * this.respuestasAcum[index].puntaje_pregunta)/opcionRespuesta.length).toFixed(2);

                            //alert(califPregFinal+'----califPreg: ' + califPreg+'----puntaje_pregunta: '+this.respuestasAcum[index].puntaje_pregunta+'----opcionRespuesta.length: '+opcionRespuesta.length);
                        } catch (error) {

                        }

                    }else{//calificar preguntas tipo 2 o 6
                        try {
                            opcionesSeleccionadasV = ((this.textos[pregsRecorrer[j].id]).toLowerCase().replace(/,|\.|\(|\)|!|\?|¿|\$|/g, '')).split(' ')

                            var opcionRespuesta = (this.respuestasAcum[index].opcion).split(',')
                            var califPreg = 0;
                            for( var i=0; i<opcionesSeleccionadasV.length; i++ ){
                                for( var k=0; k<opcionRespuesta.length; k++ ){
                                    if( opcionesSeleccionadasV[i] === (opcionRespuesta[k].toLowerCase()).replace(/ /gi, '') ){
                                        //alert('**BIEN: '+( opcionesSeleccionadasV[i] +'==='+ (opcionRespuesta[k].toLowerCase()).replace(/ /g, '') ));
                                        califPreg++
                                        break
                                    }
                                }
                            }

                            let cant_coincidencias = parseInt(this.respuestasAcum[index].cant_coincidencias)
                            if( cant_coincidencias <= 0 ){
                                cant_coincidencias = 1
                            }
                            let califPregEscr = ((califPreg * this.respuestasAcum[index].puntaje_pregunta)/parseInt(cant_coincidencias)).toFixed(2);

                            if( califPregEscr > this.respuestasAcum[index].puntaje_pregunta ){
                                califPregEscr = this.respuestasAcum[index].puntaje_pregunta
                            }

                            califPregFinal = califPregEscr;

                            //alert(califPregFinal+'----califPreg ab: ' + califPregEscr+'----puntaje_pregunta: '+this.respuestasAcum[index].puntaje_pregunta);

                        }catch (error){
                        }
                    }
                    this.guardarRespuesta(this.id_evalRevisar, pregsRecorrer[j].id, this.usuario.idusuario, opcionesSeleccionadasV, califPregFinal)

                    this.calificacion += parseFloat(califPregFinal);

                    califPreg = 0
                    califPregFinal = 0
                    opcionesSeleccionadas = []
                    opcionesSeleccionadasV= []
                }
                setTimeout(() => {
                    this.enviarEvaluacion();
                },1500)
            },
            guardarRespuesta(evaluacion, pregunta, estudiante, respuestas, puntaje){
              let me = this
              console.log("entroooo")
              // me.$vs.loading()
                let formData = new FormData();
                formData.append('evaluacion', evaluacion);
                formData.append('pregunta',  pregunta);
                formData.append('estudiante', estudiante);
                formData.append('respuesta', respuestas);
                formData.append('puntaje', puntaje);
                formData.append('grupo', me.grupo_estudiante);
                formData.append('codigoUnico',    localStorage.codigoUnico)
                //ipDireccions
                formData.append('ipDireccion', me.ipDireccion)
                this.$http.post(this.$server_url+'guardarRespuesta', formData)
                .then(res => {
                  if(res.data.status == 0){
                    me.$vs.loading.close()
                    me.$vs.notify({
                      text: res.data.message,
                      color: 'danger',
                      iconPack: 'feather',
                      time:8000
                    })
                    //ir estudiante/evaluaciones
                    window.location.href = me.urlOrigen;
                    return
                  }
                  // me.$vs.loading.close()
                })
                .catch(function (error) {
                  me.$vs.loading.close()
                  me.$vs.notify({
                      text: 'Error al guardar la respuesta',
                      color: 'danger',
                      iconPack: 'feather'
                  })
                })
            },
            enviarEvaluacion(){
                let me = this
                var urlBack = window.location.href
                var urlV = urlBack.split('/')
                me.$vs.loading()
                let formData = new FormData();
                formData.append('estudiante', me.estudiante);
                formData.append('evaluacion',  me.id_evalRevisar);
                // formData.append('calificacion', me.calificacion.toFixed(2));
                // formData.append('grupo', me.grupo_estudiante);
                this.$http.post(this.$server_url+'respEvaluacion', formData)
                .then(res => {
                    //obtengo el campo ver_calificaciones  0=>no ver calificaciones  1=>ver calificaciones
                    let ver_calificaciones = res.data.ver_calificaciones
                    //si no puede ver calificaciones el estudiante se redirecciona a la pagina de evaluaciones
                    if( ver_calificaciones === 0 ){
                        window.location.href = me.urlOrigen;

                    }else{
                      // me.$vs.loading.close()
                      localStorage.setItem('previsualizar_eval', 0);
                      window.location.href = urlV[0]+'/'+urlV[1]+'/'+urlV[2]+'/revisarevaluacion';
                      // me.$vs.loading.close()
                    }

                })
                .catch(function (error) {
                  me.$vs.loading.close()
                  me.enviando = false
                  me.modalFinalizar = false
                  me.$vs.notify({
                      text: 'Error al enviar la evaluación',
                      color: 'danger',
                      iconPack: 'feather'
                  })
                    //window.location.href = me.urlOrigen;
                })
            },
            volver(){
                window.location.href = this.urlOrigen;
            },
            f_tiempo(duracionMinutos) {
                let me = this;

                // Total en segundos
                let totalSegundos = duracionMinutos * 60;

                // Convertir tiempoTranscurrido (milisegundos) a segundos
                let tiempoConsumido = Math.floor(this.tiempoTranscurrido / 1000);

                // Tiempo restante en segundos
                let n = totalSegundos - tiempoConsumido;

                // Seguridad: que no empiece en negativo
                if (n <= 0) {
                    $(".reloj").html("Fin del tiempo");
                    me.calificarValidado();
                    return;
                }

                this.intervalId = setInterval(function() {
                    n--;

                    let hours = Math.floor(n / 3600);
                    let minutes = Math.floor((n % 3600) / 60);
                    let seconds = Math.floor(n % 60);

                    // Mostrar con ceros adelante si quieres
                    let hStr = hours < 10 ? '0' + hours : hours;
                    let mStr = minutes < 10 ? '0' + minutes : minutes;
                    let sStr = seconds < 10 ? '0' + seconds : seconds;

                    $(".reloj").html(`${hStr} : ${mStr} : ${sStr}`);

                    if (n <= 60) {
                        $(".reloj").css('color', '#FB2452');
                    }

                    if (n <= 0) {
                        clearInterval(me.intervalId);
                        $(".reloj").html("Fin del tiempo");
                        me.calificarValidado();
                    }
                }, 1000);

                ///muestra la primera pregunta
                document.getElementById("contenPreg1").style.display = "block";

            },
            preguntasEvaluacionGrupo(){
                var grupoRand = Math.floor(Math.random() * ( (parseInt(this.evaluaciones[0].grupos_evaluacion)+1) - 1)) + 1;
                localStorage.setItem('grupo_estudiante', grupoRand);
                this.grupo_estudiante = grupoRand;
                this.verRespuestasGrupo();
                let formData = new FormData();
                formData.append('grupo', this.grupo_estudiante);
                formData.append('evaluacion',  this.id_evalRevisar);
                this.$http.post(this.$server_url+`pregEvaluacionGrupo`, formData).then(res => {
                    if(res.data.length===0){
                        this.contadorIntentosgrupo++
                        if( this.contadorIntentosgrupo < 2 ){
                            grupoRand = Math.floor(Math.random() * ( (parseInt(this.evaluaciones[0].grupos_evaluacion)+1) - 1)) + 1;
                            localStorage.setItem('grupo_estudiante', grupoRand);
                            this.grupo_estudiante = grupoRand;
                            this.preguntasEvaluacionGrupo()
                            this.verRespuestasGrupo();
                        }else{
                            this.sinPreguntas = true
                        }
                    }else{
                        this.preguntas = res.data;
                        for( var i=0; i<this.preguntas.items.length; i++ ){
                            if( this.preguntas.items[i].id_tipo_pregunta===2 || this.preguntas.items[i].id_tipo_pregunta===6 ){
                                this.preguntas_escritas.push(this.preguntas.items[i].descripcion)
                                this.tipo_preguntas_escritas.push(this.preguntas.items[i].id_tipo_pregunta)
                            }
                        }

                        this.getEvaluacion(this.id_evalRevisar);
                    }
                })
            },
            verRespuestasGrupo(){
                let formData = new FormData();
                formData.append('grupo', this.grupo_estudiante);
                formData.append('evaluacion',  this.id_evalRevisar);

                this.$http.post(this.$server_url+'getRespuestasAcum', formData).then(res => {
                    this.respuestasAcum = res.data
                })
            },
            verificarCurso(){
                let me = this
                let formData = new FormData();
                    formData.append("codigo", me.vectorLink[1]);
                    formData.append("idusuario", me.usuario.idusuario);
                this.$http.post(this.$server_url+'verificarCursoEstudiante', formData)
                .then(function (res) {
                    if( res.data != '' ){
                    }else{
                        me.addClase()
                    }
                })
                .catch(function (error) {
                    console.log(error);
                })

            },
            addClase(){
                let me = this
                let formData = new FormData();
                    formData.append("codigo", me.vectorLink[1]);
                    formData.append("idusuario", me.usuario.idusuario);

                this.$http.post(this.$server_url+'addClase', formData)
                .then(function (res) {
                })
                .catch(function (error) {
                    console.log(error);
                })
            }

        }
    }
</script>

<style>
/* Contenido insertado con v-html (LaTeX) dentro de los componentes Vuexy: por eso no es scoped */
.re .pregAbierta p { margin: 0 0 0.5em; }
.re .re-op-texto p { margin: 0; }
.altura { max-height: 350px; }
</style>

<style scoped>
/* Solo acomodo: la apariencia viene de Vuexy (vx-card, vs-button, vs-popup, vs-radio, vs-checkbox, vs-textarea, vs-chip, vs-progress) */
.re-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; align-items: start; }
.re-lateral { order: -1; }
.re-principal { min-width: 0; }
.re-centro { text-align: center; margin-bottom: 14px; }
.re-centro >>> .vx-card__body { padding: 28px 18px; }
.re-pregunta { margin-bottom: 14px; text-align: left; }
.re-pregunta-cab { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 12px; }
.re-chip { margin: 0; }
.re-enunciado { margin-bottom: 14px; font-size: 1.1rem; font-weight: 600; line-height: 1.5; }
.re-img { display: block; max-width: 100%; margin: 0 0 14px; border-radius: 10px; }
.re-indicaciones { margin: 0 0 14px; font-size: 0.9rem; opacity: 0.7; }
.re-opciones { margin-top: 4px; }
.re-op { margin-bottom: 12px; }
.re-op-contenido { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.re-op-img { max-width: 100%; border-radius: 8px; }
.re-textarea { width: 100%; }
.re-pie { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; margin-bottom: 6px; }
/* Panel lateral */
.re-panel { text-align: center; }
.re-panel-titulo { display: flex; align-items: center; justify-content: center; gap: 6px; margin: 0 0 6px; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.65; }
.re-mt { margin-top: 18px; }
.re-reloj { min-height: 2.6rem; font-size: 2rem; font-weight: 700; font-variant-numeric: tabular-nums; letter-spacing: 0.02em; color: rgb(var(--vs-primary)); }
.re-duracion { font-size: 1.6rem; font-weight: 700; color: rgb(var(--vs-primary)); }
.re-urgente { box-shadow: 0 0 0 2px rgba(var(--vs-danger), 0.7); }
.re-panel-nota { margin: 6px 0 0; font-size: 0.8rem; opacity: 0.8; }
.re-nav { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-top: 14px; }
.re-nav-btn { width: 42px; padding-left: 0; padding-right: 0; }
.re-leyenda { display: flex; justify-content: center; flex-wrap: wrap; margin: 8px 0 12px; }
.re-btn-bloque { display: flex; align-items: center; justify-content: center; width: 100%; margin-top: 8px; }
.re-pie-modal { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; margin-top: 18px; }
/* Antes de empezar / vacíos */
.re-inicio { max-width: 520px; margin: 0 auto; }
.re-datos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 16px 0; padding: 12px; list-style: none; background: rgba(120, 130, 160, 0.1); border-radius: 8px; text-align: left; }
.re-dato { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.re-etiqueta { font-size: 0.68rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.6; }
.re-valor { font-size: 0.85rem; font-weight: 600; }
.re-desc { margin: 0 0 12px; font-size: 0.875rem; line-height: 1.45; white-space: pre-line; opacity: 0.8; }
.re-consejos { display: flex; flex-direction: column; gap: 6px; margin: 0 0 20px; padding: 0; list-style: none; text-align: left; font-size: 0.82rem; }
.re-consejos li { display: flex; align-items: flex-start; gap: 8px; }
.re-consejos li > :first-child { flex-shrink: 0; margin-top: 2px; color: rgb(var(--vs-primary)); }
.re-aviso { margin-bottom: 14px; }
.re-vacio { text-align: center; }
.re-vacio >>> .vx-card__body { display: flex; flex-direction: column; align-items: center; padding: 28px 16px; }
/* esqueletos */
.re-sk { display: block; width: 100%; margin: 0 auto 10px; background: linear-gradient(90deg, rgba(120, 130, 160, 0.12) 25%, rgba(120, 130, 160, 0.24) 50%, rgba(120, 130, 160, 0.12) 75%); background-size: 200% 100%; border-radius: 8px; animation: re-brillo 1.3s ease-in-out infinite; }
.re-sk-linea { height: 14px; }
.re-sk-corta { width: 40%; }
.re-sk-bloque { height: 70px; }
@keyframes re-brillo { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
@media (prefers-reduced-motion: reduce) { .re-sk { animation: none; } }
@media (min-width: 1024px) {
    .re-grid { grid-template-columns: minmax(0, 1fr) 300px; }
    .re-lateral { order: 0; position: sticky; top: 90px; }
}
@media (max-width: 520px) { .re-datos { grid-template-columns: 1fr; } }
</style>
