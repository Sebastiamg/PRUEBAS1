<template>
  <div class="pla plr">
    <div v-if="!datos" class="pla-vacio">Cargando respuestas...</div>

    <template v-else>
      <div class="plr-cabecera">
        <div>
          <h4 class="plr-nombre">{{ intento.apellidos }} {{ intento.nombres }}</h4>
          <p class="pla-gris pla-pequeno">
            {{ intento.institucion }}<template v-if="intento.curso"> · {{ intento.curso }}</template>
            <template v-if="intento.finalizado_at"> · {{ fecha(intento.finalizado_at) }}</template>
            <template v-if="intento.duracion_segundos"> · {{ duracion(intento.duracion_segundos) }}</template>
          </p>
        </div>
        <div v-if="intento.estado === 'finalizado'" class="plr-nota">
          <span class="plr-nota-valor" :class="aprobado ? 'ok' : 'mal'">{{ numero(intento.nota) }}</span>
          <span class="pla-gris">/ {{ Number(datos.prueba.nota_maxima) }}</span>
          <div class="pla-pequeno pla-gris">{{ numero(intento.puntaje) }} de {{ numero(intento.puntaje_maximo) }} puntos · {{ intento.correctas }} correctas</div>
        </div>
      </div>

      <div v-if="intento.estado !== 'finalizado'" class="plr-aviso">
        <i class="feather icon-clock"></i>El estudiante todavía no envía la prueba: se muestran las respuestas guardadas hasta ahora.
      </div>
      <div v-else-if="Number(intento.pendientes_revision)" class="plr-aviso">
        <i class="feather icon-edit-2"></i>Hay {{ intento.pendientes_revision }} {{ Number(intento.pendientes_revision) === 1 ? 'respuesta abierta' : 'respuestas abiertas' }} por calificar.
      </div>

      <div v-for="(p, i) in datos.preguntas" :key="p.id" :ref="'p' + p.id" class="plr-pregunta" :class="'plr-' + estado(p)">
        <div class="plr-pregunta-cab">
          <strong>Pregunta {{ i + 1 }}</strong>
          <span class="pla-badge">{{ nombreTipo(p.tipo) }}</span>
          <span v-if="p.lectura_id && lecturaDe(p.lectura_id)" class="pla-badge pla-badge-azul"><i class="feather icon-book-open mr-1"></i>{{ lecturaDe(p.lectura_id) }}</span>
          <span class="plr-resultado">{{ textoEstado(p) }}</span>
        </div>
        <div v-if="p.texto_apoyo" class="plr-apoyo">{{ p.texto_apoyo }}</div>
        <p class="plr-enunciado">{{ p.enunciado }}</p>
        <img v-if="p.imagen" :src="$data_url + p.imagen" class="plr-imagen" alt="Imagen de la pregunta">

        <!-- Opciones -->
        <ul v-if="['opcion_unica', 'opcion_multiple', 'verdadero_falso'].includes(p.tipo)" class="plr-opciones">
          <li v-for="(o, j) in p.opciones" :key="o.id" :class="{ elegida: eligio(p, o.id), correcta: o.es_correcta }">
            <i class="feather" :class="eligio(p, o.id) ? (o.es_correcta ? 'icon-check-circle' : 'icon-x-circle') : 'icon-circle'"></i>
            <span v-if="p.tipo !== 'verdadero_falso'" class="plr-letra">{{ letras[j] }}.</span>
            <img v-if="o.imagen" :src="$data_url + o.imagen" class="plr-opcion-img" alt="">
            <span>{{ o.texto }}</span>
            <span v-if="o.es_correcta" class="plr-etq-ok">Correcta</span>
            <span v-if="eligio(p, o.id)" class="plr-etq">Marcó</span>
          </li>
        </ul>

        <!-- Respuesta corta -->
        <div v-else-if="p.tipo === 'respuesta_corta'" class="plr-texto">
          <div><span class="pla-gris">Respondió: </span><strong>{{ valor(p) || 'Sin responder' }}</strong></div>
          <div class="pla-pequeno"><span class="pla-gris">Aceptadas:</span> {{ p.opciones.map(o => o.texto).join(' · ') }}</div>
        </div>

        <!-- Abierta -->
        <div v-else-if="p.tipo === 'abierta'" class="plr-texto">
          <div class="plr-abierta">{{ valor(p) || 'Sin responder' }}</div>
          <div v-if="p.respuesta_guia" class="pla-pequeno mt-2"><span class="pla-gris">Respuesta esperada:</span> {{ p.respuesta_guia }}</div>
        </div>

        <!-- Emparejar -->
        <ul v-else-if="p.tipo === 'emparejar'" class="plr-opciones">
          <li v-for="o in p.opciones.filter(x => x.texto)" :key="o.id" :class="{ correcta: parejaBien(p, o), elegida: !parejaBien(p, o) && parejaDe(p, o) }">
            <i class="feather" :class="parejaBien(p, o) ? 'icon-check-circle' : 'icon-x-circle'"></i>
            <span>{{ o.texto }} → <strong>{{ parejaDe(p, o) || 'sin elegir' }}</strong></span>
            <span v-if="!parejaBien(p, o)" class="pla-gris pla-pequeno">(correcta: {{ o.pareja }})</span>
          </li>
        </ul>

        <!-- Ordenar -->
        <div v-else-if="p.tipo === 'ordenar'" class="plr-orden">
          <div>
            <span class="pla-gris pla-pequeno">Su orden</span>
            <ol v-if="Array.isArray(valor(p))">
              <li v-for="(id, k) in valor(p)" :key="id" :class="ordenBien(p, id, k) ? 'ok' : 'mal'">{{ textoOpcion(p, id) }}</li>
            </ol>
            <p v-else class="pla-gris">Sin responder</p>
          </div>
          <div>
            <span class="pla-gris pla-pequeno">Orden correcto</span>
            <ol><li v-for="o in ordenCorrecto(p)" :key="o.id">{{ o.texto }}</li></ol>
          </div>
        </div>

        <div v-if="p.respuesta && p.respuesta.comentario && !editando[p.id]" class="plr-comentario">
          <i class="feather icon-message-square"></i>{{ p.respuesta.comentario }}
        </div>

        <!-- Calificación -->
        <div v-if="intento.estado === 'finalizado' && p.respuesta && p.respuesta.id && p.puntaje > 0" class="plr-calificar">
          <template v-if="editando[p.id] || (p.tipo === 'abierta' && p.respuesta.puntaje === null)">
            <div class="plr-calificar-campos">
              <vs-input v-model="notas[p.id].puntaje" type="number" min="0" :max="p.puntaje" step="0.25" label="Puntaje" class="plr-puntaje" />
              <span class="pla-gris plr-de">de {{ p.puntaje }}</span>
              <vs-input v-model="notas[p.id].comentario" label="Comentario para el registro (opcional)" class="plr-coment" maxlength="500" />
            </div>
            <div class="flex gap-2">
              <vs-button size="small" color="primary" :disabled="guardando === p.id" @click="calificar(p)">{{ guardando === p.id ? 'Guardando...' : 'Guardar calificación' }}</vs-button>
              <vs-button v-if="editando[p.id]" size="small" type="flat" color="dark" @click="$set(editando, p.id, false)">Cancelar</vs-button>
            </div>
          </template>
          <a v-else class="pla-link pla-pequeno" @click="$set(editando, p.id, true)"><i class="feather icon-edit-2 mr-1"></i>Cambiar puntaje</a>
        </div>
      </div>
    </template>
  </div>
</template>

<script>
import { TIPOS, LETRAS, numero, fecha, duracion } from '../planLector'
import './planLectorAdmin.css'

function normalizar (t) {
  return String(t === null || t === undefined ? '' : t).toLowerCase()
    .replace(/[áàäâ]/g, 'a').replace(/[éèëê]/g, 'e').replace(/[íìïî]/g, 'i')
    .replace(/[óòöô]/g, 'o').replace(/[úùüû]/g, 'u').replace(/ñ/g, 'n')
    .replace(/\s+/g, ' ').replace(/^[\s.,;:¡!¿?"'«»“”‘’()-]+|[\s.,;:¡!¿?"'«»“”‘’()-]+$/g, '').trim()
}

export default {
  name: 'RevisionIntento',
  props: {
    intentoId: { type: [Number, String], required: true },
    preguntaFoco: { type: [Number, String], default: null }
  },
  data () {
    return { datos: null, notas: {}, editando: {}, guardando: null, letras: LETRAS.map(l => l.toUpperCase()) }
  },
  computed: {
    intento () { return this.datos ? this.datos.intento : {} },
    aprobado () { return this.datos && Number(this.intento.nota) >= Number(this.datos.prueba.nota_aprobacion) }
  },
  mounted () {
    this.cargar()
  },
  methods: {
    lecturaDe (id) {
      const l = ((this.datos && this.datos.lecturas) || []).find(x => Number(x.id) === Number(id))
      return l ? l.titulo : ''
    },
    numero,
    fecha,
    duracion,
    nombreTipo (t) { return (TIPOS[t] || {}).nombre || t },
    async cargar () {
      try {
        const { data } = await this.$http.get(this.$server_url + 'plan-lector/intentos/' + this.intentoId)
        if (data.status !== 1) throw new Error(data.message)
        const notas = {}
        data.preguntas.forEach(p => {
          notas[p.id] = {
            puntaje: p.respuesta && p.respuesta.puntaje !== null ? p.respuesta.puntaje : '',
            comentario: (p.respuesta && p.respuesta.comentario) || ''
          }
        })
        this.notas = notas
        this.datos = data
        if (this.preguntaFoco) {
          this.$nextTick(() => {
            const el = this.$refs['p' + this.preguntaFoco]
            if (el && el[0]) el[0].scrollIntoView({ behavior: 'smooth', block: 'center' })
          })
        }
      } catch (e) {
        this.$vs.notify({ color: 'danger', title: 'Error', text: 'No se pudieron cargar las respuestas' })
      }
    },
    valor (p) { return p.respuesta ? p.respuesta.valor : null },
    eligio (p, id) {
      const v = this.valor(p)
      return Array.isArray(v) ? v.map(Number).includes(id) : Number(v) === id
    },
    parejaDe (p, o) {
      const v = this.valor(p)
      return v && typeof v === 'object' && !Array.isArray(v) ? (v[o.id] || '') : ''
    },
    parejaBien (p, o) {
      const elegida = this.parejaDe(p, o)
      return elegida !== '' && normalizar(elegida) === normalizar(o.pareja)
    },
    ordenCorrecto (p) {
      return p.opciones.slice().sort((a, b) => (a.orden - b.orden) || (a.id - b.id))
    },
    ordenBien (p, id, k) {
      const correcto = this.ordenCorrecto(p)
      return correcto[k] && correcto[k].id === Number(id)
    },
    textoOpcion (p, id) {
      const o = p.opciones.find(x => x.id === Number(id))
      return o ? o.texto : '—'
    },
    estado (p) {
      const r = p.respuesta
      if (!r || r.valor === null || r.valor === undefined) return 'blanco'
      if (p.puntaje <= 0) return 'opinion'
      if (r.puntaje === null) return 'pendiente'
      if (r.es_correcta === 1) return 'bien'
      return Number(r.puntaje) > 0 ? 'parcial' : 'mal'
    },
    textoEstado (p) {
      const r = p.respuesta
      const valor = Number(p.puntaje)
      switch (this.estado(p)) {
        case 'blanco': return this.intento.estado === 'finalizado' ? 'Sin responder · 0 de ' + valor : 'Sin responder'
        case 'opinion': return 'Opinión · no se califica'
        case 'pendiente': return this.intento.estado === 'finalizado' ? 'Por calificar · vale ' + valor : 'Respondida'
        default: return numero(r.puntaje) + ' de ' + valor + (r.calificado_at ? ' · calificada a mano' : '')
      }
    },
    async calificar (p) {
      const nota = this.notas[p.id]
      const puntaje = Number(String(nota.puntaje).replace(',', '.'))
      if (String(nota.puntaje).trim() === '' || isNaN(puntaje) || puntaje < 0 || puntaje > p.puntaje) {
        return this.$vs.notify({ color: 'warning', title: 'Puntaje', text: 'Escriba un puntaje entre 0 y ' + p.puntaje })
      }
      this.guardando = p.id
      try {
        const { data } = await this.$http.post(this.$server_url + 'plan-lector/respuestas/' + p.respuesta.id + '/calificar', {
          puntaje: puntaje,
          comentario: nota.comentario
        })
        if (data.status !== 1) {
          return this.$vs.notify({ color: 'danger', title: 'No se guardó', text: data.message })
        }
        this.$vs.notify({ color: 'success', title: 'Calificación guardada', text: 'Nueva nota: ' + numero(data.intento.nota) })
        this.$set(this.editando, p.id, false)
        await this.cargar()
        this.$emit('cambio')
      } catch (e) {
        this.$vs.notify({ color: 'danger', title: 'Error', text: 'No hay conexión con el servidor' })
      } finally {
        this.guardando = null
      }
    }
  }
}
</script>

<style>
.plr-cabecera { display: flex; justify-content: space-between; gap: 16px; align-items: flex-start; padding-bottom: 14px; margin-bottom: 14px; border-bottom: 1px solid #edf1f5; flex-wrap: wrap; }
.plr-nombre { font-size: 18px; font-weight: 700; color: #0f172a; margin: 0 0 2px; }
.plr-nota { text-align: right; }
.plr-nota-valor { font-size: 30px; font-weight: 700; font-variant-numeric: tabular-nums; }
.plr-nota-valor.ok { color: #1f9254; }
.plr-nota-valor.mal { color: #c62828; }
.plr-aviso { display: flex; align-items: center; gap: 8px; background: #fff8e6; border: 1px solid #f7dfa4; color: #8a5a00; border-radius: 6px; padding: 8px 12px; margin-bottom: 12px; font-size: 13px; }
.plr-pregunta { border: 1px solid #e2e8f0; border-left-width: 4px; border-radius: 8px; padding: 12px 14px; margin-bottom: 10px; background: #fff; }
.plr-bien { border-left-color: #28c76f; }
.plr-parcial { border-left-color: #ff9f43; }
.plr-mal { border-left-color: #ea5455; }
.plr-pendiente { border-left-color: #046ae7; background: #fafcff; }
.plr-blanco { border-left-color: #cbd5e1; }
.plr-opinion { border-left-color: #94a3b8; }
.plr-pregunta-cab { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; flex-wrap: wrap; }
.plr-resultado { margin-left: auto; font-size: 12px; font-weight: 600; color: #475569; }
.plr-apoyo { font-size: 12px; color: #475569; background: #f8fafc; border-left: 3px solid #b6c7dc; padding: 6px 10px; margin-bottom: 8px; white-space: pre-line; }
.plr-enunciado { font-weight: 600; color: #0f172a; margin: 0 0 8px; white-space: pre-line; }
.plr-imagen { display: block; max-width: 100%; max-height: 220px; object-fit: contain; border: 1px solid #e2e8f0; border-radius: 6px; margin: 0 0 10px; }
.plr-opcion-img { max-width: 110px; max-height: 64px; object-fit: contain; border: 1px solid #e2e8f0; border-radius: 4px; background: #fff; }
.plr-opciones { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 4px; font-size: 13px; }
.plr-opciones li { display: flex; align-items: center; gap: 6px; color: #475569; flex-wrap: wrap; }
.plr-opciones li.correcta { color: #1f7a4a; }
.plr-opciones li.elegida:not(.correcta) { color: #b42318; }
.plr-letra { font-weight: 600; }
.plr-etq, .plr-etq-ok { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; padding: 1px 6px; border-radius: 3px; }
.plr-etq { background: #e8f1fd; color: #0b4fa8; }
.plr-etq-ok { background: #e7f6ee; color: #1f7a4a; }
.plr-texto { font-size: 13px; color: #334155; }
.plr-abierta { white-space: pre-line; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px 12px; line-height: 1.5; }
.plr-orden { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; font-size: 13px; }
.plr-orden ol { margin: 4px 0 0; padding-left: 20px; }
.plr-orden li.ok { color: #1f7a4a; }
.plr-orden li.mal { color: #b42318; }
.plr-comentario { display: flex; gap: 6px; align-items: flex-start; font-size: 12px; color: #475569; margin-top: 8px; }
.plr-calificar { border-top: 1px dashed #e2e8f0; margin-top: 10px; padding-top: 10px; }
.plr-calificar-campos { display: flex; align-items: flex-end; gap: 10px; flex-wrap: wrap; margin-bottom: 8px; }
.plr-puntaje { width: 110px; }
.plr-de { padding-bottom: 8px; }
.plr-coment { flex: 1; min-width: 220px; }
</style>
