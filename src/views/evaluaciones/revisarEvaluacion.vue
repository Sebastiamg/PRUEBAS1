<template>
    <div class="rv">
        <encabezado-curso :titulo="tituloPantalla" :subtitulo="subtituloPantalla" icono="ClipboardIcon" color="violeta" :regresar-a="rutaVolver" />

        <!-- Esqueleto de carga -->
        <div v-if="!cargado" class="rv-grid" aria-hidden="true">
            <div class="rv-lateral">
                <vx-card><span class="rv-sk rv-sk-linea rv-sk-corta"></span><span class="rv-sk rv-sk-nota"></span><span class="rv-sk rv-sk-linea"></span></vx-card>
            </div>
            <div class="rv-principal">
                <vx-card><span class="rv-sk rv-sk-linea"></span><span class="rv-sk rv-sk-linea rv-sk-corta"></span></vx-card>
                <vx-card><span class="rv-sk rv-sk-linea"></span><span class="rv-sk rv-sk-bloque"></span></vx-card>
            </div>
        </div>

        <!-- No existe -->
        <vx-card v-else-if="evaluaciones[0] === undefined" class="rv-vacio">
            <vs-avatar square size="48px" color="danger" icon-pack="feather" icon="icon-clipboard" />
            <h5 class="mt-3">No existe la evaluación</h5>
            <p class="rv-suave">No pudimos encontrar esta evaluación. Vuelve a la lista e inténtalo de nuevo.</p>
            <vs-button color="primary" type="border" icon-pack="feather" icon="icon-arrow-left" @click="volver">Volver a evaluaciones</vs-button>
        </vx-card>

        <div v-else class="rv-grid">
            <!-- ====== Panel lateral ====== -->
            <aside class="rv-lateral">
                <!-- Nota -->
                <vx-card v-if="!esPrevia && !sinPreguntas" class="rv-nota-card" aria-label="Calificación">
                    <p class="rv-etiqueta">{{ esEstudiante ? 'Tu nota' : 'Calificación' }}</p>
                    <template v-if="volverActivo === true">
                        <p class="rv-nota"><span class="rv-nota-num rv-nota-cero">0</span><span class="rv-nota-total"> / {{ evaluaciones[0].puntos }}</span></p>
                        <p class="rv-nota-aviso">{{ esEstudiante ? 'Todavía no has rendido esta evaluación.' : 'El estudiante seleccionado aún no ha realizado la evaluación.' }}</p>
                    </template>
                    <template v-else>
                        <p class="rv-nota" :aria-label="calificacionObtenida + ' de ' + evaluaciones[0].puntos">
                            <span class="rv-nota-num">{{ calificacionObtenida === '' ? '…' : calificacionObtenida }}</span><span class="rv-nota-total"> / {{ evaluaciones[0].puntos }}</span>
                        </p>
                        <vs-progress :percent="porcentaje" color="primary" class="rv-barra" role="progressbar" :aria-valuenow="porcentaje" aria-valuemin="0" aria-valuemax="100" aria-label="Porcentaje de la nota"></vs-progress>
                        <p class="rv-nota-pct">{{ porcentaje }}% del puntaje total</p>
                        <div v-if="chipsResumen.length" class="rv-chips" aria-label="Resultado por pregunta">
                            <vs-chip v-for="c in chipsResumen" :key="c.clave" transparent :color="colorEstado(c.clave)" class="rv-chip">{{ c.n }} · {{ c.texto }}</vs-chip>
                        </div>
                    </template>
                </vx-card>

                <!-- Estudiante (docente) -->
                <vx-card v-if="!esPrevia && !esEstudiante && !sinPreguntas" aria-label="Estudiante">
                    <p class="rv-etiqueta">Estudiante</p>
                    <v-select class="rv-select" @input="verEvalEstudiante()" v-model="estudianteSelected" :options="estudiantes" :value="estudianteSelected" :clearable="false" :dir="$vs.rtl ? 'rtl' : 'ltr'" />
                    <dl v-if="estudianteSelected" class="rv-datos">
                        <template v-if="estudianteSelected.fecha_inicio_evaluacion">
                            <div><dt>Cédula</dt><dd>{{ estudianteSelected.cedula }}</dd></div>
                            <div><dt>Inicio</dt><dd>{{ estudianteSelected.fecha_inicio_evaluacion }}</dd></div>
                            <div><dt>Finalización</dt><dd>{{ estudianteSelected.fecha_finalizar }}</dd></div>
                            <div><dt>Dirección IP</dt><dd>{{ estudianteSelected.ip }}</dd></div>
                        </template>
                        <div v-else><dt>Cédula</dt><dd>{{ estudianteSelected.cedula }}</dd></div>
                    </dl>
                    <vs-button v-if="estudianteSelected && preguntas.items && usuario.id_group == 6" color="danger" type="border" class="rv-btn-bloque rv-btn-reset" icon-pack="feather" icon="icon-rotate-ccw" @click="confirmResetearEvaluacion()">Resetear evaluación</vs-button>
                </vx-card>

                <!-- Mis datos (estudiante) -->
                <vx-card v-if="esEstudiante && miResultado && !esPrevia" aria-label="Mis datos">
                    <p class="rv-etiqueta">Tu intento</p>
                    <dl class="rv-datos">
                        <div v-if="miResultado.fecha_inicio_evaluacion"><dt>Inicio</dt><dd>{{ miResultado.fecha_inicio_evaluacion }}</dd></div>
                        <div v-if="miResultado.updated_at"><dt>Finalización</dt><dd>{{ miResultado.updated_at }}</dd></div>
                    </dl>
                </vx-card>

                <!-- Pendientes de revisión -->
                <vx-card v-if="!esPrevia && preguntasPendientesRevision.length > 0" aria-label="Preguntas pendientes de revisión">
                    <vs-alert color="primary" icon-pack="feather" icon="icon-clock" class="rv-aviso-t">{{ esEstudiante ? 'Existen preguntas pendientes de revisión por el docente.' : 'Preguntas escritas por calificar' }}</vs-alert>
                    <div class="rv-nav">
                        <vs-button v-for="(idxp, indexrev) in preguntasPendientesRevision" :key="indexrev" size="small" color="primary" class="rv-nav-btn" :aria-label="'Ir a la pregunta ' + (idxp + 1)" @click="irA(idxp)">{{ idxp + 1 }}</vs-button>
                    </div>
                </vx-card>

                <!-- Preguntas -->
                <vx-card v-if="volverActivo === false && preguntas.items && preguntas.items.length" aria-label="Preguntas">
                    <p class="rv-etiqueta">Preguntas</p>
                    <div class="rv-nav">
                        <vs-button v-for="(item, index) in preguntas.items" :key="index" size="small" class="rv-nav-btn" :class="{ 'rv-nav-actual': !vertodo && currentx === index + 1 }" :color="esPrevia ? 'primary' : colorEstado(estadoDe(item))" :type="!vertodo && currentx === index + 1 ? 'filled' : 'border'" :aria-label="'Pregunta ' + (index + 1) + (esPrevia ? '' : ': ' + textoEstado(item))" @click="irA(index)">{{ index + 1 }}</vs-button>
                    </div>
                    <div v-if="!esPrevia" class="rv-leyenda">
                        <vs-chip transparent color="success">Correcta</vs-chip>
                        <vs-chip transparent color="danger">Incorrecta</vs-chip>
                        <vs-chip v-if="resumen.parcial" transparent color="warning">Parcial</vs-chip>
                        <vs-chip v-if="resumen.sin_responder" transparent color="dark">Sin responder</vs-chip>
                        <vs-chip v-if="resumen.revision" transparent color="primary">Por revisar</vs-chip>
                    </div>
                </vx-card>

                <!-- Acciones -->
                <vx-card class="rv-acciones" aria-label="Acciones">
                    <vs-button v-if="volverActivo === false" color="primary" type="border" class="rv-btn-bloque" icon-pack="feather" :icon="vertodo ? 'icon-square' : 'icon-list'" @click="alternarVista()">{{ vertodo ? 'Ver una por una' : 'Ver todas' }}</vs-button>
                    <vs-button v-if="volverActivo === false" color="primary" type="border" class="rv-btn-bloque" icon-pack="feather" icon="icon-printer" @click="f_imprimirEvaluacion(0)">PDF</vs-button>
                    <vs-button v-if="volverActivo === false && usuario.id_group != 4" color="primary" type="border" class="rv-btn-bloque" icon-pack="feather" icon="icon-file-text" @click="f_imprimirEvaluacion(1)">PDF con respuestas</vs-button>
                    <vs-button color="primary" class="rv-btn-bloque" icon-pack="feather" icon="icon-arrow-left" @click="volver">Volver</vs-button>
                </vx-card>
            </aside>

            <!-- ====== Contenido principal ====== -->
            <div class="rv-principal">
                <!-- Datos de la evaluación -->
                <vx-card class="rv-info">
                    <div class="rv-info-cab">
                        <vs-avatar square size="42px" color="primary" icon-pack="feather" icon="icon-book-open" class="flex-shrink-0" />
                        <div class="rv-info-tit">
                            <h4 class="rv-info-nombre">{{ evaluaciones[0].nombre_evaluacion || evaluaciones[0].nombreasignatura }}</h4>
                            <p class="rv-info-asig rv-suave">{{ evaluaciones[0].nombreasignatura }}</p>
                        </div>
                    </div>
                    <ul class="rv-meta">
                        <li><feather-icon icon="CalendarIcon" svgClasses="w-4 h-4" /><span><b>Inicia:</b> {{ evaluaciones[0].fecha_inicio }}</span></li>
                        <li><feather-icon icon="CalendarIcon" svgClasses="w-4 h-4" /><span><b>Finaliza:</b> {{ evaluaciones[0].fecha_fin }}</span></li>
                        <li><feather-icon icon="ClockIcon" svgClasses="w-4 h-4" /><span><b>Duración:</b> {{ evaluaciones[0].duracion }} minutos</span></li>
                        <li v-if="usuario.id_group === 6 && !esPrevia && estudianteSelected"><feather-icon icon="UsersIcon" svgClasses="w-4 h-4" /><span><b>Grupo:</b> {{ estudianteSelected.grupo }}</span></li>
                    </ul>
                    <p v-if="evaluaciones[0].descripcion" class="rv-desc"><b>Descripción:</b> {{ evaluaciones[0].descripcion }}</p>

                    <template v-if="esPrevia && usuario.id_group === 6">
                        <vs-alert color="primary" icon-pack="feather" icon="icon-info" class="rv-aviso">Vista previa: las respuestas no se muestran en el perfil del estudiante.</vs-alert>
                        <div v-if="gruposLista.length > 1" class="rv-grupos" aria-label="Grupo de preguntas">
                            <vs-button v-for="grupos_g in gruposLista" :key="grupos_g" size="small" color="primary" :type="radios1 === grupos_g ? 'filled' : 'border'" @click="radios1 = grupos_g; verPreguntasEvaluacionGrupos()">Grupo {{ grupos_g }}</vs-button>
                        </div>
                    </template>
                </vx-card>

                <!-- Sin preguntas -->
                <vx-card v-if="sinPreguntas" class="rv-vacio">
                    <vs-avatar square size="48px" color="primary" icon-pack="feather" icon="icon-help-circle" />
                    <h5 class="mt-3">Esta evaluación aún no tiene preguntas asignadas</h5>
                    <p class="rv-suave">{{ esEstudiante ? 'Cuando tu docente agregue preguntas, podrás verlas aquí.' : 'Agrega preguntas a la evaluación para poder revisarla.' }}</p>
                </vx-card>

                <!-- Sin resolver -->
                <vx-card v-else-if="volverActivo === true && !esPrevia" class="rv-vacio">
                    <vs-avatar square size="48px" color="primary" icon-pack="feather" icon="icon-clipboard" />
                    <h5 class="mt-3">Esta evaluación aún no ha sido resuelta</h5>
                    <p class="rv-suave">{{ esEstudiante ? 'Cuando la rindas, aquí verás tu nota y qué preguntas acertaste.' : 'Cuando el estudiante la rinda, verás aquí sus respuestas.' }}</p>
                </vx-card>

                <!-- Preguntas -->
                <div v-else id="seccionImprimir">
                    <article v-for="n in indicesVisibles" :key="n" :id="'rv-p' + (n + 1)" class="rv-preg" :class="esPrevia ? '' : 'rv-borde-' + estadoDe(preguntas.items[n])">
                      <vx-card>
                        <header class="rv-preg-cab">
                            <vs-chip v-if="!esPrevia" transparent :color="colorEstado(estadoDe(preguntas.items[n]))" class="rv-estado">
                                <feather-icon :icon="iconoEstado(preguntas.items[n])" svgClasses="w-4 h-4" class="mr-1" /> {{ textoEstado(preguntas.items[n]) }}
                            </vs-chip>
                            <vs-chip v-else transparent color="primary" class="rv-estado">Pregunta {{ n + 1 }}</vs-chip>
                            <span class="rv-pts">
                                <template v-if="!esPrevia"><b>{{ preguntas.items[n].puntaje }}</b> / </template>{{ preguntas.items[n].puntaje_pregunta }} pts
                            </span>
                        </header>

                        <p class="rv-tipo">{{ preguntas.items[n].nombre_tipo }}</p>
                        <div class="rv-enunciado">
                            <vs-avatar size="28px" color="primary" :text="String(n + 1)" class="flex-shrink-0" />
                            <div class="rv-html" v-html="renderLatex(preguntas.items[n].descripcion)"></div>
                        </div>
                        <img v-if="preguntas.items[n].img_pregunta" :src="$data_url + 'archivos/img/img_preguntas/' + preguntas.items[n].img_pregunta" class="rv-img" alt="Imagen de la pregunta" loading="lazy">

                        <!-- Selección (opción múltiple, verdadero/falso, selección simple): solo lectura -->
                        <ul v-if="esSeleccion(preguntas.items[n])" class="rv-ops">
                            <li v-for="(itemop, io) in preguntas.items[n].opciones" :key="io" class="rv-op" :class="claseOpcion(preguntas.items[n], itemop)">
                                <vs-checkbox v-if="Number(preguntas.items[n].id_tipo_pregunta) === 1" :value="marcadaOpcion(preguntas.items[n], itemop)" :color="colorOpcion(preguntas.items[n], itemop)" icon-pack="feather" icon="icon-check" tabindex="-1">
                                    <div class="rv-op-cuerpo">
                                        <div class="rv-html" v-html="renderLatex(itemop.opcion)"></div>
                                        <img v-if="itemop.img_opcion" :src="$data_url + 'archivos/img/img_preguntas/' + itemop.img_opcion" class="rv-img rv-img-op" alt="Imagen de la opción" loading="lazy">
                                        <vs-chip v-if="leyendaOpcion(preguntas.items[n], itemop)" transparent :color="colorOpcion(preguntas.items[n], itemop)" class="rv-op-ley"><feather-icon :icon="itemop.tipo === 1 ? 'CheckIcon' : 'XIcon'" svgClasses="w-3 h-3" class="mr-1" /> {{ leyendaOpcion(preguntas.items[n], itemop) }}</vs-chip>
                                    </div>
                                </vs-checkbox>
                                <vs-radio v-else :value="marcadaOpcion(preguntas.items[n], itemop) ? 'x' : ''" vs-value="x" :vs-name="'rv-' + n + '-' + io" :color="colorOpcion(preguntas.items[n], itemop)" tabindex="-1">
                                    <div class="rv-op-cuerpo">
                                        <div class="rv-html" v-html="renderLatex(itemop.opcion)"></div>
                                        <img v-if="itemop.img_opcion" :src="$data_url + 'archivos/img/img_preguntas/' + itemop.img_opcion" class="rv-img rv-img-op" alt="Imagen de la opción" loading="lazy">
                                        <vs-chip v-if="leyendaOpcion(preguntas.items[n], itemop)" transparent :color="colorOpcion(preguntas.items[n], itemop)" class="rv-op-ley"><feather-icon :icon="itemop.tipo === 1 ? 'CheckIcon' : 'XIcon'" svgClasses="w-3 h-3" class="mr-1" /> {{ leyendaOpcion(preguntas.items[n], itemop) }}</vs-chip>
                                    </div>
                                </vs-radio>
                            </li>
                            <li v-if="!preguntas.items[n].opciones.length" class="rv-nada">Esta pregunta no tiene opciones.</li>
                        </ul>

                        <!-- Escritas (respuesta cerrada y abierta) -->
                        <div v-else class="rv-escrita">
                            <div v-if="!esPrevia">
                                <p class="rv-sub">{{ esEstudiante ? 'Tu respuesta' : 'Respuesta del estudiante' }}</p>
                                <p v-if="String(preguntas.items[n].respuesta || '').trim()" class="rv-resp-caja">{{ preguntas.items[n].respuesta }}</p>
                                <p v-else class="rv-nada">{{ esEstudiante ? 'No escribiste nada.' : 'No escribió nada.' }}</p>
                            </div>
                            <div v-if="preguntas.items[n].opciones.length">
                                <p class="rv-sub rv-sub-ok">Respuesta correcta</p>
                                <vs-alert v-for="(itemop, index1) in preguntas.items[n].opciones" :key="index1" color="success" icon-pack="feather" icon="icon-check" class="rv-correcta"><div class="rv-html" v-html="renderLatex(itemop.opcion)"></div></vs-alert>
                            </div>
                            <p v-if="!esPrevia && esEstudiante" class="rv-nota-pie"><feather-icon icon="ClockIcon" svgClasses="w-3 h-3" /> Tu profe puede revisar esta respuesta y cambiar su puntaje.</p>

                            <!-- Calificación manual (docente) -->
                            <div v-if="!esPrevia && usuario.id_group != 4" class="rv-manual">
                                <label class="rv-sub" :for="'rv-man-' + n">Puntaje para esta respuesta (0 a {{ preguntas.items[n].puntaje_pregunta }})</label>
                                <div class="rv-manual-fila">
                                    <vs-input :id="'rv-man-' + n" v-model="notasManuales[preguntas.items[n].id_respuesta_pregunta]" type="number" min="0" :max="preguntas.items[n].puntaje_pregunta" step="any" placeholder="0" class="rv-input" />
                                    <vs-button color="primary" icon-pack="feather" icon="icon-save" :disabled="!manualValida(preguntas.items[n]) || guardando" @click="calificarManual(preguntas.items[n])">Calificar</vs-button>
                                </div>
                            </div>
                        </div>
                      </vx-card>
                    </article>

                    <!-- Anterior / siguiente cuando se ve una sola -->
                    <div v-if="!vertodo && preguntas.items && preguntas.items.length > 1" class="rv-paso">
                        <vs-button color="primary" type="border" icon-pack="feather" icon="icon-chevron-left" :disabled="currentx <= 1" @click="irA(currentx - 2)">Anterior</vs-button>
                        <span class="rv-paso-n">{{ currentx }} de {{ preguntas.items.length }}</span>
                        <vs-button color="primary" type="border" icon-pack="feather" icon="icon-chevron-right" icon-after :disabled="currentx >= preguntas.items.length" @click="irA(currentx)">Siguiente</vs-button>
                    </div>
                </div>
            </div>
        </div>

        <!-- Modal: resetear evaluación (no se cierra mientras se resetea) -->
        <vs-popup title="Resetear evaluación" :active="modalReset" @update:active="cancelarReset">
            <div v-if="modalReset">
                <p>¿Seguro que quieres resetear la evaluación de <b>{{ estudianteSelected && estudianteSelected.label }}</b>?</p>
                <vs-alert color="warning" icon-pack="feather" icon="icon-alert-triangle" class="my-3">Se borrarán sus respuestas y su nota, y podrá rendirla de nuevo. Esta acción no se puede deshacer.</vs-alert>
                <div class="rv-pie-modal">
                    <vs-button color="primary" type="flat" :disabled="reseteando" @click="cancelarReset">Cancelar</vs-button>
                    <vs-button color="danger" icon-pack="feather" icon="icon-rotate-ccw" :disabled="reseteando" @click="resetearEvaluacion">{{ reseteando ? 'Reseteando…' : 'Sí, resetear' }}</vs-button>
                </div>
            </div>
        </vs-popup>
    </div>
</template>

<script>
import vSelect from 'vue-select'
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
import { renderLatex } from '@/utils/renderLatex'
import 'mathlive/mathlive-static.css'
import 'mathlive/mathlive-fonts.css'
import 'katex/dist/katex.min.css'

// Tipos de pregunta: 1 opción múltiple, 3 verdadero/falso, 5 selección simple (se eligen opciones);
// 2 respuesta cerrada y 6 respuesta abierta (se escriben, las puede calificar el docente).
const TIPOS_SELECCION = [1, 3, 5]
const redondear = n => Math.round(Number(n) * 100) / 100

export default {
    components: { 'v-select': vSelect, EncabezadoCurso },
    data() {
        return {
            preguntas: [],
            evaluaciones: [],
            usuario: [],
            iniciarActivo: true,
            currentx: 1,
            volverActivo: false,
            calificacionObtenida: '',
            id_evalRevisar: '',
            estudianteSelected: '',
            estudiantes: [],
            previsualizar_eval: 1,
            radios1: 1,
            grupo: '',
            vertodo: true,
            notasManuales: {},
            guardando: false,
            grupoSelectedVal: 1,
            preguntasPendientesRevision: [],
            miResultado: null,
            cargado: false,
            modalReset: false,
            sinPreguntas: false,
            reseteando: false,
        }
    },
    computed: {
        esEstudiante() { return this.usuario && this.usuario.id_group === 4 },
        esPrevia() { return this.previsualizar_eval == 1 },
        rutaVolver() { return this.esEstudiante ? '/estudiante/evaluaciones' : '/evaluaciones' },
        tituloPantalla() {
            if (this.esPrevia) return 'Vista previa de la evaluación'
            return this.esEstudiante ? 'Revisar mi evaluación' : 'Revisión de la evaluación'
        },
        subtituloPantalla() {
            const e = this.evaluaciones[0]
            if (!e) return ''
            return e.nombre_evaluacion ? e.nombre_evaluacion + ' · ' + e.nombreasignatura : e.nombreasignatura
        },
        // el back manda el número de grupos (o la lista): se ofrece 1..n
        gruposLista() {
            const g = this.evaluaciones[0] && this.evaluaciones[0].grupos_evaluacion
            if (Array.isArray(g)) return g
            const n = parseInt(g, 10)
            return n > 0 ? Array.from({ length: n }, (_, i) => i + 1) : []
        },
        items() { return (this.preguntas && this.preguntas.items) || [] },
        // índices de las preguntas que se muestran: todas, o solo la actual
        indicesVisibles() {
            const n = this.items.length
            if (!n) return []
            if (this.vertodo) return this.items.map((_, i) => i)
            const i = Math.min(Math.max(this.currentx, 1), n) - 1
            return [i]
        },
        resumen() {
            const r = { acierto: 0, parcial: 0, error: 0, sin_responder: 0, revision: 0 }
            if (this.esPrevia) return r
            this.items.forEach(p => { r[this.estadoDe(p)]++ })
            return r
        },
        chipsResumen() {
            const r = this.resumen
            const est = this.esEstudiante
            return [
                { clave: 'acierto', texto: est ? 'Acertaste' : 'Correctas', n: r.acierto },
                { clave: 'parcial', texto: 'En parte', n: r.parcial },
                { clave: 'error', texto: est ? 'No acertaste' : 'Incorrectas', n: r.error },
                { clave: 'sin_responder', texto: 'Sin responder', n: r.sin_responder },
                { clave: 'revision', texto: est ? 'Las revisa tu profe' : 'Por calificar', n: r.revision },
            ].filter(c => c.n > 0)
        },
        porcentaje() {
            const total = parseFloat(this.evaluaciones[0] && this.evaluaciones[0].puntos)
            const nota = parseFloat(this.calificacionObtenida)
            if (!(total > 0) || isNaN(nota)) return 0
            return Math.max(0, Math.min(100, Math.round((nota / total) * 100)))
        },
    },
    created() {
        this.id_evalRevisar = localStorage.getItem("id_evalRevisar");
        this.previsualizar_eval = localStorage.getItem("previsualizar_eval");
        this.usuario = JSON.parse(localStorage.getItem('usuario'));
        var urlV = window.location.href.split('/')
        this.urlOrigen = urlV[0] + '/' + urlV[1] + '/' + urlV[2] + '/estudiante/evaluaciones'
    },
    mounted() {
        this.datosInicio(this.id_evalRevisar, this.previsualizar_eval)
    },
    methods: {
        renderLatex,
        // ---- presentación ----
        esSeleccion(p) { return TIPOS_SELECCION.includes(Number(p.id_tipo_pregunta)) },
        // color Vuexy de cada estado
        colorEstado(clave) {
            return { acierto: 'success', parcial: 'warning', error: 'danger', sin_responder: 'dark', revision: 'primary' }[clave] || 'primary'
        },
        // ids de las opciones que marcó el estudiante ("12,15")
        elegidasDe(p) {
            if (!this.esSeleccion(p)) return []
            return String(p.respuesta == null ? '' : p.respuesta).split(',').map(x => parseInt(x, 10)).filter(n => Number.isFinite(n))
        },
        // acierto · parcial · error · sin_responder · revision (abierta sin puntaje: la revisa el docente)
        estadoDe(p) {
            if (!p) return 'sin_responder'
            const dio = String(p.respuesta == null ? '' : p.respuesta).trim() !== ''
            if (!dio) return 'sin_responder'
            const obtenido = redondear(p.puntaje)
            const total = redondear(p.puntaje_pregunta)
            if (total > 0 && obtenido >= total) return 'acierto'
            if (obtenido > 0) return 'parcial'
            return Number(p.id_tipo_pregunta) === 6 ? 'revision' : 'error'
        },
        textoEstado(p) {
            const est = this.esEstudiante
            return {
                acierto: est ? 'Acertaste' : 'Correcta',
                parcial: est ? 'Acertaste en parte' : 'Parcialmente correcta',
                error: est ? 'No acertaste' : 'Incorrecta',
                sin_responder: est ? 'No respondiste' : 'Sin responder',
                revision: est ? 'La revisa tu profe' : 'Por calificar',
            }[this.estadoDe(p)]
        },
        iconoEstado(p) {
            return { acierto: 'CheckCircleIcon', parcial: 'MinusCircleIcon', error: 'XCircleIcon', sin_responder: 'MinusCircleIcon', revision: 'ClockIcon' }[this.estadoDe(p)]
        },
        // ¿se muestra marcada? (vista previa: las correctas; revisión: las que eligió el estudiante)
        marcadaOpcion(p, op) {
            if (this.esPrevia) return Number(op.tipo) === 1
            return this.elegidasDe(p).includes(Number(op.id_opcion_pregunta))
        },
        colorOpcion(p, op) {
            const correcta = Number(op.tipo) === 1
            if (!this.esPrevia && this.elegidasDe(p).includes(Number(op.id_opcion_pregunta)) && !correcta) return 'danger'
            return correcta ? 'success' : 'dark'
        },
        claseOpcion(p, op) {
            const correcta = Number(op.tipo) === 1
            if (this.esPrevia) return correcta ? 'rv-op-ok-suave' : ''
            const elegida = this.elegidasDe(p).includes(Number(op.id_opcion_pregunta))
            if (elegida && correcta) return 'rv-op-ok'
            if (elegida) return 'rv-op-mal'
            if (correcta) return 'rv-op-era'
            return ''
        },
        leyendaOpcion(p, op) {
            const correcta = Number(op.tipo) === 1
            if (this.esPrevia) return correcta ? 'Respuesta correcta' : ''
            const elegida = this.elegidasDe(p).includes(Number(op.id_opcion_pregunta))
            const mia = this.esEstudiante ? 'Tu respuesta' : 'Su respuesta'
            if (elegida && correcta) return mia + ' · correcta'
            if (elegida) return mia + ' · incorrecta'
            if (correcta) return 'Era la correcta'
            return ''
        },
        // ---- navegación ----
        volver() { this.$router.push(this.rutaVolver) },
        alternarVista() {
            this.vertodo = !this.vertodo
        },
        irA(index) {
            const n = this.items.length
            if (index < 0 || index >= n) return
            if (this.vertodo) {
                this.currentx = index + 1
                this.$nextTick(() => {
                    const el = document.getElementById('rv-p' + (index + 1))
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
                })
            } else {
                this.currentx = index + 1
                this.$nextTick(() => {
                    const el = document.getElementById('rv-p' + (index + 1))
                    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' })
                })
            }
        },
        f_imprimirEvaluacion(TipoImpresion) {
            localStorage.setItem('TipoImpresion', TipoImpresion)
            this.$router.push('/evaluacion_imprimir')
        },
        fin() {
            this.cargado = true
            this.$vs.loading.close()
        },
        // ---- resetear (docente) ----
        confirmResetearEvaluacion() {
            this.modalReset = true
        },
        cancelarReset() {
            if (this.reseteando) return
            this.modalReset = false
        },
        resetearEvaluacion() {
            let me = this
            let formData = new FormData();
            formData.append('id_estudiante', me.estudianteSelected.id);
            formData.append('id_evaluacion', me.id_evalRevisar)
            me.reseteando = true
            me.$http.post(me.$server_url + 'resetearEvaluacion', formData)
                .then(function (res) {
                    me.reseteando = false
                    me.modalReset = false
                    if (res.data.status == 0) {
                        me.$vs.notify({ text: 'Ocurrio algun error', color: 'danger', iconPack: 'feather' })
                        return
                    }
                    me.verEvalEstudiante()
                    me.datosInicio(me.id_evalRevisar, me.previsualizar_eval)
                    me.calificacionObtenida = ''
                    me.$vs.notify({ text: 'Evaluación reseteada correctamente', color: 'success', iconPack: 'feather' })
                })
                .catch(function (error) {
                    console.log(error)
                    me.reseteando = false
                    me.$vs.notify({ text: 'Error al resetear la evaluación', color: 'danger', iconPack: 'feather' })
                })
        },
        // ---- carga ----
        datosInicio(id_evalRevisar, previsualizar_eval) {
            let me = this;
            let formData = new FormData();
            formData.append('codigo', localStorage.codigo);
            formData.append('evaluacion', id_evalRevisar);

            me.$http.post(this.$server_url + 'estudiantesEvalCurso', formData)
                .then(function (response) {
                    if (response.data[0] === undefined) {
                        if (me.previsualizar_eval != 1 && me.usuario.id_group !== 4) {
                            me.$vs.notify({ text: 'Ningun estudiante ha realizado esta evaluación.', color: 'warning', iconPack: 'feather' })
                        }
                    } else {
                        me.estudiantes = response.data;
                        me.estudianteSelected = {
                            id: response.data[0].id,
                            label: response.data[0].label,
                            grupo: response.data[0].grupo,
                            cedula: response.data[0].cedula,
                            fecha_inicio_evaluacion: response.data[0].fecha_inicio_evaluacion,
                            fecha_finalizar: response.data[0].fecha_finalizar,
                            ip: response.data[0].ip
                        }
                        me.grupoSelectedVal = response.data[0].grupo
                    }

                    me.$http.get(me.$server_url + 'evaluacionEstudiante/' + id_evalRevisar)
                        .then(function (response) {
                            if (response.data.length > 0) {
                                me.evaluaciones = response.data
                                if (me.gruposLista.length) me.radios1 = me.gruposLista[0]

                                me.$http.get(me.$server_url + 'getRespuestas/' + id_evalRevisar)
                                    .then(function (response) {
                                        if (response.data.items === undefined) {
                                            me.sinPreguntas = true
                                            me.fin()
                                            return
                                        }
                                        if (previsualizar_eval == 1) {
                                            me.verPreguntasEvaluacionGrupos();
                                        } else {
                                            me.verEvalEstudiante();
                                        }
                                        me.iniciar();
                                    })
                                    .catch(function (error) { console.log(error); me.fin() })
                            } else {
                                me.$vs.notify({ text: 'No existen preguntas para esta evaluación', color: 'warning', iconPack: 'feather' })
                                me.fin()
                            }
                        })
                        .catch(function (error) { console.log(error); me.fin() })
                })
                .catch(function (error) { console.log(error); me.fin() })
        },
        getEvaluacion() {
            let me = this
            var formData = new FormData();
            if (me.usuario.id_group === 4) {
                formData.append('estudiante', me.usuario.idusuario);
            } else {
                formData.append('estudiante', me.estudianteSelected.id);
            }
            formData.append('evaluacion', me.id_evalRevisar);
            me.$http.post(this.$server_url + `verifRespEvaluacion`, formData).then(res => {
                if (res.data === 0) {
                    me.volverActivo = true
                    me.miResultado = null
                } else {
                    me.volverActivo = false
                    me.miResultado = res.data[0]
                    me.calificacionObtenida = (res.data[0].calificacion).toFixed(2)
                    localStorage.calificacionImprimir = me.calificacionObtenida + '/' + me.evaluaciones[0].puntos
                }
                me.fin()
            }).catch(function (error) { console.log(error); me.fin() })
        },
        iniciar() {
            this.iniciarActivo = true
            this.fin()
        },
        verEvalEstudiante() {
            let me = this;
            // el estudiante revisa lo suyo: no depende de la lista de compañeros
            if (me.usuario.id_group !== 4 && me.estudianteSelected.grupo === undefined) {
                me.$vs.notify({ text: 'Ningún estudiante ha respondido esta evaluación todavía.', color: 'warning', iconPack: 'feather', icon: 'icon-alert-triangle' })
                me.fin()
                return;
            }
            var estudiante;
            if (me.usuario.id_group === 4) {
                me.grupo = localStorage.getItem("grupo_estudiante")
                estudiante = me.usuario.idusuario
                localStorage.nombresImprimir = me.usuario.nombres + ' ' + me.usuario.apellidos
            } else {
                me.grupo = me.estudianteSelected.grupo;
                estudiante = me.estudianteSelected.id
                localStorage.nombresImprimir = me.estudianteSelected.label
            }

            if (estudiante === undefined) {
                console.log('no existen estudiantes');
                me.fin()
            } else {
                let formData = new FormData();
                localStorage.grupoevalImprimir = me.grupo
                localStorage.estudianteEvalImprimir = estudiante
                formData.append('grupo', me.grupo);
                formData.append('evaluacion', me.id_evalRevisar);
                formData.append('estudiante', estudiante);
                me.$vs.loading()
                me.$http.post(this.$server_url + 'pregEvaluacionEstudiante', formData)
                    .then(function (response) {
                        me.preguntasPendientesRevision = [];
                        me.notasManuales = {}
                        if (response.data.length === 0) {
                            me.preguntas = [];
                            me.calificacionObtenida = 0;
                            me.volverActivo = true
                            me.miResultado = null
                            me.fin()
                            if (me.usuario.id_group !== 4) {
                                me.$vs.notify({ text: 'El estudiante seleccionado no ha resuelto la evaluación', color: 'warning', iconPack: 'feather', icon: 'icon-alert-triangle' })
                            }
                        } else {
                            me.calificacionObtenida = '';
                            me.preguntas = response.data;
                            me.getEvaluacion();
                            me.currentx = 1;
                            for (var i = 0; i < response.data.items.length; i++) {
                                const it = response.data.items[i]
                                // solo las escritas que sí respondió (al estudiante, solo las que aún espera que revise el docente)
                                if ((it.id_tipo_pregunta === 6 || it.id_tipo_pregunta === 2) && String(it.respuesta == null ? '' : it.respuesta).trim() !== '' && (me.usuario.id_group !== 4 || me.estadoDe(it) === 'revision')) {
                                    me.preguntasPendientesRevision.push(i)
                                }
                            }
                        }
                    })
                    .catch(function (error) { console.log(error); me.fin() })
            }
        },
        verPreguntasEvaluacionGrupos() {
            let me = this
            let formData = new FormData();
            formData.append('grupo', me.radios1);
            formData.append('evaluacion', me.id_evalRevisar);
            me.$http.post(this.$server_url + `pregEvaluacionGrupo`, formData).then(res => {
                if (res.data.length === 0) {
                    me.fin()
                } else {
                    me.preguntas = res.data;
                    me.currentx = 1;
                }
            }).catch(function (error) { console.log(error); me.fin() })
        },
        // ---- calificación manual (docente) ----
        manualValida(item) {
            const v = this.notasManuales[item.id_respuesta_pregunta]
            if (v === undefined || v === null || v === '') return false
            const n = parseFloat(v)
            return !isNaN(n) && n >= 0 && n <= parseFloat(item.puntaje_pregunta)
        },
        calificarManual(item) {
            let me = this
            if (!me.manualValida(item) || me.guardando) return
            const manual = parseFloat(me.notasManuales[item.id_respuesta_pregunta])
            const nuevaNota = (manual + (parseFloat(me.calificacionObtenida) - parseFloat(item.puntaje))).toFixed(2);
            let formData = new FormData();
            formData.append('estudiante', me.estudianteSelected.id);
            formData.append('calificacion', nuevaNota);
            formData.append('evaluacion', me.id_evalRevisar);
            formData.append('puntaje', manual);
            formData.append('id_respuesta', item.id_respuesta_pregunta);
            me.guardando = true
            me.$http.post(this.$server_url + `modificarEvaluacion`, formData).then(() => {
                me.guardando = false
                me.calificacionObtenida = nuevaNota
                me.verEvalEstudiante()
                me.$vs.notify({ text: 'Calificación guardada correctamente', color: 'success', iconPack: 'feather', icon: 'icon-check' })
            }).catch(function (error) {
                console.log(error)
                me.guardando = false
                me.$vs.notify({ text: 'No se pudo guardar la calificación. Inténtalo de nuevo.', color: 'danger', iconPack: 'feather', icon: 'icon-alert-circle' })
            })
        },
    }
}
</script>

<style scoped>
/* Solo acomodo: la apariencia viene de Vuexy (vx-card, vs-chip, vs-button, vs-radio, vs-checkbox, vs-alert, vs-progress, vs-popup) */
.rv-suave { opacity: 0.65; }
/* distribución */
.rv-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; align-items: start; }
.rv-lateral { order: -1; display: flex; flex-direction: column; gap: 12px; }
.rv-lateral > .vx-card { margin-bottom: 0; }
.rv-principal { min-width: 0; display: flex; flex-direction: column; gap: 14px; }
.rv-principal > .vx-card { margin-bottom: 0; }
@media (min-width: 1024px) {
    .rv-grid { grid-template-columns: minmax(0, 1fr) 300px; }
    .rv-lateral { order: 2; position: sticky; top: 92px; max-height: calc(100vh - 104px); overflow-y: auto; padding: 2px; scrollbar-width: thin; }
}
.rv-etiqueta { margin: 0 0 8px; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.6; }
/* nota */
.rv-nota-card { text-align: center; }
.rv-nota { margin: 0; line-height: 1; }
.rv-nota-num { font-size: 3rem; font-weight: 700; letter-spacing: -0.02em; color: rgb(var(--vs-primary)); }
.rv-nota-cero { opacity: 0.5; color: inherit; }
.rv-nota-total { font-size: 1.3rem; font-weight: 500; opacity: 0.6; }
.rv-nota-aviso { margin: 10px 0 0; font-size: 0.85rem; opacity: 0.7; }
.rv-barra { margin: 14px 0 6px; }
.rv-nota-pct { margin: 0; font-size: 0.78rem; opacity: 0.7; }
.rv-chips { display: flex; flex-wrap: wrap; justify-content: center; margin: 12px 0 0; }
/* datos */
.rv-datos { display: grid; gap: 8px; margin: 12px 0 0; }
.rv-datos div { display: flex; justify-content: space-between; gap: 10px; font-size: 0.82rem; }
.rv-datos dt { opacity: 0.65; }
.rv-datos dd { margin: 0; font-weight: 600; text-align: right; word-break: break-word; }
.rv-select { width: 100%; }
.rv-btn-bloque { display: flex; align-items: center; justify-content: center; width: 100%; }
.rv-btn-reset { margin-top: 12px; }
.rv-aviso-t { margin: 0 0 10px; }
/* navegación por preguntas */
.rv-nav { display: flex; flex-wrap: wrap; gap: 6px; }
.rv-nav-btn { width: 42px; padding-left: 0; padding-right: 0; }
.rv-nav-actual { box-shadow: 0 0 0 3px rgba(var(--vs-primary), 0.35); }
.rv-leyenda { display: flex; flex-wrap: wrap; margin-top: 10px; }
.rv-acciones .vs-button { margin-bottom: 8px; }
.rv-acciones .vs-button:last-child { margin-bottom: 0; }
/* datos de la evaluación */
.rv-info-cab { display: flex; align-items: center; gap: 12px; }
.rv-info-tit { min-width: 0; }
.rv-info-nombre { margin: 0; }
.rv-info-asig { margin: 2px 0 0; font-size: 0.85rem; }
.rv-meta { display: flex; flex-wrap: wrap; gap: 6px 20px; margin: 14px 0 0; padding: 0; list-style: none; font-size: 0.85rem; }
.rv-meta li { display: inline-flex; align-items: center; gap: 6px; }
.rv-meta li > :first-child { flex-shrink: 0; opacity: 0.6; }
.rv-desc { margin: 12px 0 0; padding: 10px 12px; font-size: 0.875rem; line-height: 1.5; background: rgba(120, 130, 160, 0.1); border-radius: 8px; }
.rv-aviso { margin: 12px 0 0; }
.rv-grupos { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
/* pregunta */
.rv-preg { margin-bottom: 14px; scroll-margin-top: 100px; }
.rv-preg > .vx-card { margin-bottom: 0; border-left: 4px solid rgba(120, 130, 160, 0.3); }
.rv-borde-acierto > .vx-card { border-left-color: rgb(var(--vs-success)); }
.rv-borde-parcial > .vx-card { border-left-color: rgb(var(--vs-warning)); }
.rv-borde-error > .vx-card { border-left-color: rgb(var(--vs-danger)); }
.rv-borde-revision > .vx-card { border-left-color: rgb(var(--vs-primary)); }
.rv-preg-cab { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
.rv-estado { margin: 0; }
.rv-pts { font-size: 0.85rem; opacity: 0.8; }
.rv-pts b { font-size: 1.05rem; }
.rv-tipo { margin: 12px 0 0; font-size: 0.75rem; opacity: 0.6; }
.rv-enunciado { display: flex; align-items: flex-start; gap: 10px; margin-top: 4px; }
.rv-html { min-width: 0; flex: 1; font-size: 1rem; line-height: 1.55; font-weight: 500; word-break: break-word; }
.rv-html >>> p { margin: 0 0 0.4em; }
.rv-html >>> img { max-width: 100%; }
.rv-img { display: block; max-width: 100%; max-height: 320px; margin-top: 12px; border-radius: 10px; }
.rv-img-op { max-height: 200px; margin-top: 8px; }
/* opciones: solo lectura (el estado lo marca el color del control y la leyenda) */
.rv-ops { display: flex; flex-direction: column; gap: 8px; margin: 14px 0 0; padding: 0; list-style: none; }
.rv-op { padding: 11px 14px; border: 1.5px solid rgba(120, 130, 160, 0.3); border-radius: 10px; pointer-events: none; }
.rv-op-cuerpo { min-width: 0; }
.rv-op-cuerpo .rv-html { font-size: 0.92rem; font-weight: 400; }
.rv-op-ley { margin: 4px 0 0; }
.rv-op-ok { background: rgba(var(--vs-success), 0.1); border-color: rgba(var(--vs-success), 0.6); }
.rv-op-mal { background: rgba(var(--vs-danger), 0.1); border-color: rgba(var(--vs-danger), 0.6); }
.rv-op-era { border-color: rgba(var(--vs-success), 0.6); border-style: dashed; }
.rv-op-ok-suave { background: rgba(var(--vs-success), 0.1); border-color: rgba(var(--vs-success), 0.4); }
/* escritas */
.rv-escrita { display: flex; flex-direction: column; gap: 14px; margin-top: 14px; }
.rv-sub { display: block; margin: 0 0 6px; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.7; }
.rv-sub-ok { color: rgb(var(--vs-success)); opacity: 1; }
.rv-resp-caja { margin: 0; padding: 12px 14px; font-size: 0.92rem; line-height: 1.5; white-space: pre-wrap; word-break: break-word; background: rgba(120, 130, 160, 0.1); border: 1px solid rgba(120, 130, 160, 0.3); border-radius: 8px; }
.rv-nada { margin: 0; font-size: 0.85rem; font-style: italic; opacity: 0.6; }
.rv-correcta { margin: 0 0 6px; }
.rv-correcta .rv-html { font-size: 0.92rem; font-weight: 400; }
.rv-nota-pie { display: flex; align-items: center; gap: 6px; margin: 0; font-size: 0.78rem; opacity: 0.7; }
.rv-manual { padding: 14px; background: rgba(var(--vs-primary), 0.08); border: 1px solid rgba(var(--vs-primary), 0.3); border-radius: 8px; }
.rv-manual-fila { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.rv-input { width: 120px; }
.rv-paso { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.rv-paso-n { font-size: 0.85rem; font-weight: 600; opacity: 0.7; }
.rv-pie-modal { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; margin-top: 18px; }
/* vacío */
.rv-vacio { text-align: center; }
.rv-vacio >>> .vx-card__body { display: flex; flex-direction: column; align-items: center; padding: 32px 16px; }
/* esqueletos */
.rv-sk { display: block; margin-bottom: 10px; background: linear-gradient(90deg, rgba(120, 130, 160, 0.12) 25%, rgba(120, 130, 160, 0.24) 50%, rgba(120, 130, 160, 0.12) 75%); background-size: 200% 100%; border-radius: 8px; animation: rv-brillo 1.3s ease-in-out infinite; }
.rv-sk-linea { height: 14px; }
.rv-sk-corta { width: 50%; }
.rv-sk-nota { width: 60%; height: 44px; margin: 14px auto; }
.rv-sk-bloque { height: 90px; }
@keyframes rv-brillo { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
@media (prefers-reduced-motion: reduce) { .rv-sk { animation: none; } }
</style>
