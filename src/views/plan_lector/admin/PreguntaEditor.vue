<template>
  <div class="pla ple">
    <div class="pla-campo">
      <span class="pla-label">Tipo de pregunta</span>
      <div class="ple-tipos">
        <button v-for="t in tipos" :key="t.clave" type="button" class="ple-tipo" :class="{ activo: form.tipo === t.clave }"
                :disabled="bloquearTipo && form.tipo !== t.clave" @click="cambiarTipo(t.clave)">
          <i :class="'feather ' + t.icono"></i>
          <strong>{{ t.nombre }}</strong>
          <small>{{ t.descripcion }}</small>
        </button>
      </div>
      <p v-if="bloquearTipo" class="pla-ayuda">El tipo no se puede cambiar porque la pregunta ya tiene respuestas de estudiantes.</p>
    </div>

    <div class="pla-campo">
      <span class="pla-label">Lectura <span class="pla-gris">· texto que el estudiante lee para responder</span></span>
      <div class="ple-lectura">
        <v-select v-model="form.lectura_id" :options="opcionesLectura" label="titulo" :reduce="l => l.id" :clearable="false"
                  :searchable="opcionesLectura.length > 6" class="ple-lectura-select" />
        <button type="button" class="ple-agregar" @click="$emit('nueva-lectura')"><i class="feather icon-plus"></i>Nueva lectura</button>
      </div>
      <p v-if="lecturaElegida && lecturaElegida.texto" class="ple-lectura-extracto">{{ lecturaElegida.texto.length > 260 ? lecturaElegida.texto.slice(0, 260).trim() + '…' : lecturaElegida.texto }}</p>
      <p v-else-if="lecturaElegida" class="ple-lectura-extracto"><i class="feather icon-image mr-1"></i>Lectura con imagen</p>
    </div>

    <div class="pla-campo">
      <span class="pla-label">Enunciado *</span>
      <vs-textarea v-model="form.enunciado" class="w-full mb-0" height="84px" placeholder="Escriba la pregunta" />
      <campo-imagen v-model="form.imagen" texto="Agregar imagen a la pregunta" class="mt-2" />
    </div>

    <div class="pla-campo">
      <button v-if="!verApoyo" type="button" class="ple-agregar" @click="verApoyo = true">
        <i class="feather icon-plus"></i>Agregar texto de apoyo (frase o fragmento corto solo para esta pregunta)
      </button>
      <template v-else>
        <span class="pla-label">Texto de apoyo <span class="pla-gris">· opcional, el estudiante lo ve sobre la pregunta</span></span>
        <vs-textarea v-model="form.texto_apoyo" class="w-full mb-0" height="100px" placeholder="Pegue aquí el fragmento del libro" />
      </template>
    </div>

    <div class="ple-fila">
      <div class="pla-campo ple-puntaje">
        <span class="pla-label">Puntaje</span>
        <vs-input v-model="form.puntaje" type="number" min="0" max="100" step="0.5" />
      </div>
      <div class="pla-campo ple-destreza">
        <span class="pla-label">Destreza <span class="pla-gris">· opcional, para ver resultados por destreza</span></span>
        <input v-model="form.destreza" class="pla-input-nativo" maxlength="80" list="ple-destrezas" placeholder="Ej.: Literal, Inferencial...">
        <datalist id="ple-destrezas"><option v-for="d in destrezas" :key="d" :value="d" /></datalist>
      </div>
    </div>
    <p class="pla-ayuda ple-ayuda-puntaje">{{ ayudaPuntaje }}</p>

    <!-- Opción única / Selección múltiple -->
    <div v-if="form.tipo === 'opcion_unica' || form.tipo === 'opcion_multiple'" class="ple-bloque">
      <span class="pla-label">Opciones <span class="pla-gris">· marque {{ form.tipo === 'opcion_unica' ? 'la correcta' : 'una o más correctas' }}; cada opción puede llevar imagen</span></span>
      <div v-for="(o, i) in form.opciones" :key="o.clave" class="ple-opcion" :class="{ correcta: o.es_correcta }">
        <button type="button" class="ple-marca" :class="form.tipo === 'opcion_unica' ? 'redonda' : ''"
                :title="o.es_correcta ? 'Correcta' : 'Marcar como correcta'" @click="marcarCorrecta(i)">
          <i class="feather icon-check"></i>
        </button>
        <span class="ple-letra">{{ letras[i] }}.</span>
        <input v-model="o.texto" class="pla-input-nativo" maxlength="1000" :placeholder="o.imagen ? 'Texto (opcional)' : 'Opción ' + letras[i]">
        <campo-imagen v-model="o.imagen" compacto />
        <button type="button" class="pla-icono-boton peligro" title="Quitar" :disabled="form.opciones.length <= 2" @click="quitar(i)">
          <i class="feather icon-x"></i>
        </button>
      </div>
      <button type="button" class="ple-agregar" :disabled="form.opciones.length >= 20" @click="agregar()"><i class="feather icon-plus"></i>Agregar opción</button>
    </div>

    <!-- Verdadero o falso -->
    <div v-else-if="form.tipo === 'verdadero_falso'" class="ple-bloque">
      <span class="pla-label">La afirmación es</span>
      <div class="ple-vf">
        <button v-for="(o, i) in form.opciones" :key="o.clave" type="button" class="ple-vf-opcion" :class="{ activo: o.es_correcta }" @click="marcarCorrecta(i)">
          <i class="feather" :class="o.es_correcta ? 'icon-check-circle' : 'icon-circle'"></i>{{ o.texto }}
        </button>
      </div>
    </div>

    <!-- Respuesta corta -->
    <div v-else-if="form.tipo === 'respuesta_corta'" class="ple-bloque">
      <span class="pla-label">Respuestas aceptadas</span>
      <div v-for="(o, i) in form.opciones" :key="o.clave" class="ple-opcion">
        <i class="feather icon-check ple-ok"></i>
        <input v-model="o.texto" class="pla-input-nativo" maxlength="300" placeholder="Respuesta aceptada">
        <button type="button" class="pla-icono-boton peligro" title="Quitar" :disabled="form.opciones.length <= 1" @click="quitar(i)"><i class="feather icon-x"></i></button>
      </div>
      <button type="button" class="ple-agregar" @click="agregar({ es_correcta: 1 })"><i class="feather icon-plus"></i>Agregar otra forma de escribirla</button>
      <p class="pla-ayuda">No se distinguen mayúsculas, tildes ni signos de puntuación al inicio o al final.</p>
    </div>

    <!-- Abierta -->
    <div v-else-if="form.tipo === 'abierta'" class="ple-bloque">
      <span class="pla-label">Respuesta esperada <span class="pla-gris">· opcional, solo la ve quien califica</span></span>
      <vs-textarea v-model="form.respuesta_guia" class="w-full mb-0" height="80px" placeholder="Ideas que debería mencionar el estudiante" />
      <p class="pla-ayuda">Las respuestas abiertas se califican a mano en la pestaña Resultados.</p>
    </div>

    <!-- Emparejar -->
    <div v-else-if="form.tipo === 'emparejar'" class="ple-bloque">
      <span class="pla-label">Parejas correctas</span>
      <div v-for="(o, i) in parejas" :key="o.clave" class="ple-pareja">
        <input v-model="o.texto" class="pla-input-nativo" maxlength="1000" :placeholder="'Elemento ' + (i + 1)">
        <i class="feather icon-arrow-right ple-flecha"></i>
        <input v-model="o.pareja" class="pla-input-nativo" maxlength="1000" placeholder="Su pareja">
        <button type="button" class="pla-icono-boton peligro" title="Quitar" :disabled="parejas.length <= 2" @click="quitarOpcion(o)"><i class="feather icon-x"></i></button>
      </div>
      <button type="button" class="ple-agregar" @click="agregar({ es_correcta: 1 })"><i class="feather icon-plus"></i>Agregar pareja</button>

      <span class="pla-label mt-4">Respuestas que sobran <span class="pla-gris">· opcional, para que no se resuelva por descarte</span></span>
      <div v-for="o in distractores" :key="o.clave" class="ple-opcion">
        <i class="feather icon-minus ple-gris"></i>
        <input v-model="o.pareja" class="pla-input-nativo" maxlength="1000" placeholder="Respuesta que no corresponde a ningún elemento">
        <button type="button" class="pla-icono-boton peligro" title="Quitar" @click="quitarOpcion(o)"><i class="feather icon-x"></i></button>
      </div>
      <button type="button" class="ple-agregar" @click="agregar({ distractor: true })"><i class="feather icon-plus"></i>Agregar respuesta que sobra</button>
    </div>

    <!-- Ordenar -->
    <div v-else-if="form.tipo === 'ordenar'" class="ple-bloque">
      <span class="pla-label">Elementos en el orden correcto <span class="pla-gris">· al estudiante le salen mezclados</span></span>
      <div v-for="(o, i) in form.opciones" :key="o.clave" class="ple-opcion">
        <span class="ple-posicion">{{ i + 1 }}</span>
        <input v-model="o.texto" class="pla-input-nativo" maxlength="1000" :placeholder="'Elemento ' + (i + 1)">
        <button type="button" class="pla-icono-boton" title="Subir" :disabled="i === 0" @click="mover(i, -1)"><i class="feather icon-chevron-up"></i></button>
        <button type="button" class="pla-icono-boton" title="Bajar" :disabled="i === form.opciones.length - 1" @click="mover(i, 1)"><i class="feather icon-chevron-down"></i></button>
        <button type="button" class="pla-icono-boton peligro" title="Quitar" :disabled="form.opciones.length <= 2" @click="quitar(i)"><i class="feather icon-x"></i></button>
      </div>
      <button type="button" class="ple-agregar" :disabled="form.opciones.length >= 20" @click="agregar({ es_correcta: 1 })"><i class="feather icon-plus"></i>Agregar elemento</button>
    </div>

    <div class="pla-pie">
      <vs-button type="flat" color="dark" @click="$emit('cancelar')">Cancelar</vs-button>
      <vs-button v-if="!pregunta" type="border" color="primary" :disabled="guardando" @click="guardar(true)">Guardar y agregar otra</vs-button>
      <vs-button color="primary" icon-pack="feather" icon="icon-save" :disabled="guardando" @click="guardar(false)">
        {{ guardando ? 'Guardando...' : 'Guardar pregunta' }}
      </vs-button>
    </div>
  </div>
</template>

<script>
import vSelect from 'vue-select'
import 'vue-select/dist/vue-select.css'
import { LISTA_TIPOS, LETRAS, DESTREZAS } from '../planLector'
import CampoImagen from './CampoImagen.vue'
import './planLectorAdmin.css'

const vSelectPl = { extends: vSelect, props: { appendToBody: { type: Boolean, default: true } } }

let consecutivo = 0
const clave = () => 'o' + (++consecutivo)

export default {
  name: 'PreguntaEditor',
  components: { 'v-select': vSelectPl, CampoImagen },
  props: {
    pruebaId: { type: [Number, String], required: true },
    pregunta: { type: Object, default: null },
    tipoInicial: { type: String, default: 'opcion_unica' },
    lecturas: { type: Array, default: () => [] },
    lecturaInicial: { type: [Number, String], default: null }
  },
  data () {
    return {
      tipos: LISTA_TIPOS,
      destrezas: DESTREZAS,
      letras: LETRAS.map(l => l.toUpperCase()),
      form: this.formularioInicial(),
      verApoyo: !!(this.pregunta && this.pregunta.texto_apoyo),
      guardando: false
    }
  },
  computed: {
    opcionesLectura () {
      return [{ id: null, titulo: 'Sin lectura' }].concat(this.lecturas.map(l => ({ id: Number(l.id), titulo: l.titulo })))
    },
    lecturaElegida () {
      return this.form.lectura_id ? this.lecturas.find(l => Number(l.id) === Number(this.form.lectura_id)) || null : null
    },
    bloquearTipo () { return !!(this.pregunta && Number(this.pregunta.respuestas) > 0) },
    parejas () { return this.form.opciones.filter(o => !o.distractor) },
    distractores () { return this.form.opciones.filter(o => o.distractor) },
    ayudaPuntaje () {
      switch (this.form.tipo) {
        case 'abierta': return 'Con puntaje 0 es una pregunta de opinión: se responde pero no se califica.'
        case 'opcion_multiple': return 'Puntaje parcial: suma por cada opción correcta marcada y resta por cada incorrecta.'
        case 'emparejar': return 'Puntaje proporcional a las parejas acertadas.'
        case 'ordenar': return 'Puntaje proporcional a los elementos que quedan en su lugar.'
        default: return 'Puntos que gana el estudiante si responde bien.'
      }
    }
  },
  methods: {
    opcion (datos) {
      return Object.assign({ clave: clave(), id: null, texto: '', pareja: '', imagen: null, es_correcta: 0, distractor: false }, datos || {})
    },
    opcionesIniciales (tipo) {
      switch (tipo) {
        case 'opcion_unica':
        case 'opcion_multiple':
          return [1, 2, 3, 4].map(() => this.opcion())
        case 'verdadero_falso':
          return [this.opcion({ texto: 'Verdadero', es_correcta: 1 }), this.opcion({ texto: 'Falso' })]
        case 'respuesta_corta':
          return [this.opcion({ es_correcta: 1 })]
        case 'emparejar':
          return [1, 2, 3].map(() => this.opcion({ es_correcta: 1 }))
        case 'ordenar':
          return [1, 2, 3].map(() => this.opcion({ es_correcta: 1 }))
        default:
          return []
      }
    },
    formularioInicial () {
      const p = this.pregunta
      if (!p) {
        return {
          tipo: this.tipoInicial,
          lectura_id: this.lecturaInicial ? Number(this.lecturaInicial) : null,
          destreza: '',
          enunciado: '',
          imagen: null,
          texto_apoyo: '',
          puntaje: 1,
          respuesta_guia: '',
          opciones: this.opcionesIniciales(this.tipoInicial)
        }
      }
      return {
        tipo: p.tipo,
        lectura_id: p.lectura_id ? Number(p.lectura_id) : null,
        destreza: p.destreza || '',
        enunciado: p.enunciado,
        imagen: p.imagen || null,
        texto_apoyo: p.texto_apoyo || '',
        puntaje: Number(p.puntaje),
        respuesta_guia: p.respuesta_guia || '',
        opciones: (p.opciones || []).map(o => this.opcion({
          id: o.id,
          texto: o.texto || '',
          pareja: o.pareja || '',
          imagen: o.imagen || null,
          es_correcta: Number(o.es_correcta) === 1 ? 1 : 0,
          distractor: p.tipo === 'emparejar' && !o.texto
        }))
      }
    },
    cambiarTipo (tipo) {
      if (tipo === this.form.tipo) return
      const anterior = this.form.tipo
      this.form.tipo = tipo
      const conOpciones = ['opcion_unica', 'opcion_multiple']
      if (conOpciones.includes(anterior) && conOpciones.includes(tipo)) {
        if (tipo === 'opcion_unica') {
          let vista = false
          this.form.opciones.forEach(o => {
            if (o.es_correcta && !vista) vista = true
            else o.es_correcta = 0
          })
        }
        return
      }
      this.form.opciones = this.opcionesIniciales(tipo)
      if (tipo === 'abierta' && Number(this.form.puntaje) <= 0) this.form.puntaje = 1
    },
    marcarCorrecta (i) {
      if (this.form.tipo === 'opcion_multiple') {
        this.form.opciones[i].es_correcta = this.form.opciones[i].es_correcta ? 0 : 1
        return
      }
      this.form.opciones.forEach((o, j) => { o.es_correcta = j === i ? 1 : 0 })
    },
    agregar (datos) {
      this.form.opciones.push(this.opcion(datos))
    },
    quitar (i) {
      this.form.opciones.splice(i, 1)
    },
    quitarOpcion (o) {
      const i = this.form.opciones.indexOf(o)
      if (i !== -1) this.form.opciones.splice(i, 1)
    },
    mover (i, paso) {
      const j = i + paso
      const lista = this.form.opciones
      if (j < 0 || j >= lista.length) return
      const tmp = lista[i]
      this.$set(lista, i, lista[j])
      this.$set(lista, j, tmp)
    },
    validar () {
      const f = this.form
      if (!String(f.enunciado || '').trim()) return 'Escriba el enunciado de la pregunta'
      const puntaje = Number(String(f.puntaje).replace(',', '.'))
      if (isNaN(puntaje) || puntaje < 0 || puntaje > 100) return 'El puntaje debe estar entre 0 y 100'
      if (puntaje === 0 && f.tipo !== 'abierta') return 'El puntaje debe ser mayor a 0'
      const llenas = f.opciones.filter(o => String(o.texto || '').trim())
      const conContenido = f.opciones.filter(o => String(o.texto || '').trim() || o.imagen)
      switch (f.tipo) {
        case 'opcion_unica':
          if (conContenido.length < 2) return 'Escriba al menos 2 opciones (texto o imagen)'
          if (conContenido.filter(o => o.es_correcta).length !== 1) return 'Marque la opción correcta (una sola)'
          break
        case 'opcion_multiple':
          if (conContenido.length < 2) return 'Escriba al menos 2 opciones (texto o imagen)'
          if (!conContenido.some(o => o.es_correcta)) return 'Marque al menos una opción correcta'
          break
        case 'respuesta_corta':
          if (!llenas.length) return 'Escriba al menos una respuesta aceptada'
          break
        case 'emparejar': {
          const completas = this.parejas.filter(o => String(o.texto).trim() && String(o.pareja).trim())
          if (this.parejas.some(o => String(o.texto).trim() && !String(o.pareja).trim())) return 'Cada elemento necesita su pareja'
          if (completas.length < 2) return 'Escriba al menos 2 parejas completas'
          break
        }
        case 'ordenar':
          if (llenas.length < 2) return 'Escriba al menos 2 elementos'
          break
      }
      return null
    },
    datos () {
      const f = this.form
      return {
        tipo: f.tipo,
        lectura_id: f.lectura_id || null,
        destreza: f.destreza || '',
        enunciado: f.enunciado,
        imagen: f.imagen || null,
        texto_apoyo: this.verApoyo ? f.texto_apoyo : '',
        puntaje: String(f.puntaje).replace(',', '.'),
        respuesta_guia: f.tipo === 'abierta' ? f.respuesta_guia : '',
        opciones: f.opciones
          .filter(o => f.tipo !== 'emparejar' || String(o.pareja || '').trim())
          .map(o => ({
            id: o.id,
            texto: f.tipo === 'emparejar' && o.distractor ? '' : o.texto,
            pareja: f.tipo === 'emparejar' ? o.pareja : '',
            imagen: ['opcion_unica', 'opcion_multiple'].includes(f.tipo) ? (o.imagen || null) : null,
            es_correcta: o.es_correcta ? 1 : 0
          }))
      }
    },
    async guardar (otra) {
      const error = this.validar()
      if (error) return this.$vs.notify({ color: 'warning', title: 'Revise la pregunta', text: error, time: 4000 })
      this.guardando = true
      try {
        const url = this.pregunta
          ? this.$server_url + 'plan-lector/preguntas/' + this.pregunta.id
          : this.$server_url + 'plan-lector/pruebas/' + this.pruebaId + '/preguntas'
        const { data } = await this.$http.post(url, this.datos())
        if (data.status !== 1) {
          return this.$vs.notify({ color: 'danger', title: 'No se guardó', text: data.message, time: 5000 })
        }
        this.$vs.notify({ color: 'success', title: 'Listo', text: data.message })
        this.$emit('guardada', { otra, tipo: this.form.tipo, lecturaId: this.form.lectura_id })
      } catch (e) {
        this.$vs.notify({ color: 'danger', title: 'Error', text: 'No hay conexión con el servidor' })
      } finally {
        this.guardando = false
      }
    }
  }
}
</script>

<style>
.ple-tipos { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
.ple-tipo { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; padding: 10px 12px; border: 1px solid #dde3ea; border-radius: 8px; background: #fff; cursor: pointer; text-align: left; font-family: inherit; color: #1e293b; }
.ple-tipo i { font-size: 16px; color: #64748b; margin-bottom: 4px; }
.ple-tipo strong { font-size: 13px; }
.ple-tipo small { font-size: 11px; color: #64748b; line-height: 1.3; }
.ple-tipo:hover:not(:disabled) { border-color: #9cc3f5; }
.ple-tipo.activo { border-color: #046ae7; background: #f2f7fe; box-shadow: inset 0 0 0 1px #046ae7; }
.ple-tipo.activo i { color: #046ae7; }
.ple-tipo:disabled { opacity: .4; cursor: default; }
.ple-puntaje .vs-input { width: 140px; }
.ple-fila { display: flex; gap: 16px; flex-wrap: wrap; align-items: flex-start; }
.ple-fila .pla-campo { margin-bottom: 0; }
.ple-destreza { flex: 1; min-width: 220px; }
.ple-destreza .pla-input-nativo { width: 100%; }
.ple-ayuda-puntaje { margin: 6px 0 14px; }
.ple-bloque { border-top: 1px solid #edf1f5; padding-top: 14px; margin-bottom: 8px; display: flex; flex-direction: column; }
.ple-opcion, .ple-pareja { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.ple-opcion .pla-input-nativo, .ple-pareja .pla-input-nativo { flex: 1; }
.ple-opcion.correcta .pla-input-nativo { border-color: #8fd1ad; background: #f4fbf7; }
.ple-marca { width: 26px; height: 26px; flex-shrink: 0; border: 2px solid #cbd5e1; border-radius: 6px; background: #fff; color: transparent; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; font-size: 13px; }
.ple-marca.redonda { border-radius: 50%; }
.ple-marca:hover { border-color: #28c76f; }
.ple-opcion.correcta .ple-marca { border-color: #28c76f; background: #28c76f; color: #fff; }
.ple-letra { width: 18px; font-weight: 600; color: #475569; }
.ple-posicion { width: 26px; height: 26px; flex-shrink: 0; border-radius: 50%; background: #046ae7; color: #fff; font-size: 12px; font-weight: 600; display: inline-flex; align-items: center; justify-content: center; }
.ple-flecha { color: #94a3b8; }
.ple-ok { color: #28c76f; width: 26px; text-align: center; }
.ple-gris { color: #94a3b8; width: 26px; text-align: center; }
.ple-lectura { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.ple-lectura-select { flex: 1; min-width: 240px; }
.ple-lectura-extracto { margin: 8px 0 0; font-size: 12.5px; color: #475569; background: #f8fafc; border-left: 3px solid #046ae7; padding: 8px 12px; white-space: pre-line; line-height: 1.5; }
.ple-agregar { align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; background: none; border: 1px dashed #b6c7dc; border-radius: 6px; padding: 7px 12px; color: #046ae7; font-size: 13px; cursor: pointer; font-family: inherit; }
.ple-agregar:hover:not(:disabled) { background: #f2f7fe; border-color: #046ae7; }
.ple-agregar:disabled { opacity: .4; cursor: default; }
.ple-vf { display: flex; gap: 10px; }
.ple-vf-opcion { flex: 1; max-width: 220px; display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 12px; border: 1px solid #dde3ea; border-radius: 8px; background: #fff; cursor: pointer; font-weight: 600; font-family: inherit; color: #334155; }
.ple-vf-opcion.activo { border-color: #28c76f; background: #f4fbf7; color: #1f7a4a; box-shadow: inset 0 0 0 1px #28c76f; }
</style>
