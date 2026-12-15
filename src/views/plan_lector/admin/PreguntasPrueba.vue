<template>
  <div class="pla plpr">
    <!-- Contenido aparte de los vs-popup (se mudan al body) para que Vue inserte bien lo nuevo -->
    <div>
    <div class="pla-cabecera">
      <div>
        <h4 class="pla-seccion">{{ preguntas.length }} {{ preguntas.length === 1 ? 'pregunta' : 'preguntas' }} · {{ puntos(totalPuntos) }}</h4>
        <p class="pla-gris pla-pequeno">
          {{ preguntas.length > 1 ? 'Arrastre desde el ícono de la izquierda para cambiar el orden.' : 'Agregue preguntas una por una o cárguelas desde Excel.' }}
          <template v-if="totalIntentos"> · Ya hay {{ totalIntentos }} {{ totalIntentos === 1 ? 'intento' : 'intentos' }}: si cambia una respuesta correcta, las notas se recalculan.</template>
        </p>
      </div>
      <div class="pla-acciones">
        <vs-button type="flat" color="primary" icon-pack="feather" icon="icon-download" @click="descargarFormato">Formato Excel</vs-button>
        <vs-button type="border" color="primary" icon-pack="feather" icon="icon-upload" @click="popupImportar = true">Importar Excel</vs-button>
        <vs-button type="border" color="primary" icon-pack="feather" icon="icon-book-open" @click="nuevaLectura">Agregar lectura</vs-button>
        <vs-button color="primary" icon-pack="feather" icon="icon-plus" @click="nueva()">Agregar pregunta</vs-button>
      </div>
    </div>

    <!-- Lecturas: textos que el estudiante lee y que varias preguntas comparten -->
    <div v-if="lecturas.length" class="plpr-lecturas">
      <div class="plpr-lecturas-cab">
        <h4 class="pla-seccion">Lecturas ({{ lecturas.length }})</h4>
        <span class="pla-gris pla-pequeno">El estudiante ve la lectura al lado de cada pregunta que la usa.</span>
      </div>
      <div class="plpr-lecturas-grilla">
        <div v-for="l in lecturas" :key="l.id" class="plpr-lectura">
          <div class="plpr-lectura-cab">
            <i class="feather icon-book-open"></i>
            <strong>{{ l.titulo }}</strong>
            <span class="plpr-lectura-acciones">
              <vx-tooltip text="Editar lectura"><button type="button" class="pla-icono-boton" @click="editarLectura(l)"><i class="feather icon-edit-2"></i></button></vx-tooltip>
              <vx-tooltip text="Eliminar lectura"><button type="button" class="pla-icono-boton peligro" @click="eliminarLectura(l)"><i class="feather icon-trash-2"></i></button></vx-tooltip>
            </span>
          </div>
          <img v-if="l.imagen" :src="$data_url + l.imagen" class="plpr-lectura-img" alt="Imagen de la lectura">
          <p v-if="l.texto" class="plpr-lectura-texto">{{ recortar(l.texto, l.imagen ? 140 : 230) }}</p>
          <div class="plpr-lectura-pie">
            <span class="pla-badge" :class="l.total_preguntas ? 'pla-badge-azul' : 'pla-badge-ambar'">
              {{ l.total_preguntas ? l.total_preguntas + (l.total_preguntas === 1 ? ' pregunta' : ' preguntas') : 'Sin preguntas todavía' }}
            </span>
            <a class="pla-link pla-pequeno" @click="nueva(null, l.id)">+ Pregunta sobre esta lectura</a>
          </div>
        </div>
      </div>
    </div>

    <div v-if="!preguntas.length" class="pla-vacio">
      <h4>Esta prueba aún no tiene preguntas</h4>
      <p>Puede agregarlas una por una o cargarlas todas juntas con el formato de Excel.</p>
      <div class="plpr-vacio-tipos">
        <button v-for="t in tipos" :key="t.clave" type="button" class="plpr-vacio-tipo" @click="nueva(t.clave)">
          <i :class="'feather ' + t.icono"></i>{{ t.nombre }}
        </button>
      </div>
    </div>

    <draggable v-else v-model="lista" handle=".plpr-asa" :animation="150" @end="guardarOrden">
      <div v-for="(p, i) in lista" :key="p.id" class="plpr-pregunta">
        <div class="plpr-izq">
          <span class="plpr-asa" title="Arrastrar para ordenar"><i class="feather icon-menu"></i></span>
          <span class="plpr-num">{{ i + 1 }}</span>
        </div>

        <div class="plpr-cuerpo">
          <div class="plpr-meta">
            <span class="pla-badge pla-badge-azul"><i :class="'feather ' + tipo(p).icono + ' mr-1'"></i>{{ tipo(p).nombre }}</span>
            <span class="pla-badge">{{ p.puntaje > 0 ? puntos(p.puntaje) : 'Opinión · no se califica' }}</span>
            <span v-if="p.respuestas" class="pla-badge pla-badge-ambar">{{ p.respuestas }} {{ p.respuestas === 1 ? 'respuesta' : 'respuestas' }}</span>
            <span v-if="p.lectura_id && nombreLectura(p.lectura_id)" class="pla-badge plpr-badge-lectura"><i class="feather icon-book-open mr-1"></i>{{ nombreLectura(p.lectura_id) }}</span>
            <span v-if="p.destreza" class="pla-badge"><i class="feather icon-target mr-1"></i>{{ p.destreza }}</span>
            <span v-if="p.imagen || (p.opciones || []).some(o => o.imagen)" class="pla-badge"><i class="feather icon-image mr-1"></i>Con imagen</span>
          </div>
          <div v-if="p.texto_apoyo" class="plpr-apoyo">{{ recortar(p.texto_apoyo, 220) }}</div>
          <p class="plpr-enunciado">{{ p.enunciado }}</p>

          <ul v-if="['opcion_unica', 'opcion_multiple', 'verdadero_falso'].includes(p.tipo)" class="plpr-opciones">
            <li v-for="(o, j) in p.opciones" :key="o.id" :class="{ correcta: o.es_correcta }">
              <i class="feather" :class="o.es_correcta ? 'icon-check-circle' : 'icon-circle'"></i>
              <span v-if="p.tipo !== 'verdadero_falso'" class="plpr-letra">{{ letras[j] }}.</span>{{ o.texto }}
            </li>
          </ul>
          <p v-else-if="p.tipo === 'respuesta_corta'" class="plpr-detalle">
            <span class="pla-gris">Respuestas aceptadas:</span> {{ p.opciones.map(o => o.texto).join(' · ') }}
          </p>
          <p v-else-if="p.tipo === 'abierta'" class="plpr-detalle">
            <span class="pla-gris">{{ p.respuesta_guia ? 'Respuesta esperada:' : 'Se califica a mano en Resultados.' }}</span> {{ p.respuesta_guia }}
          </p>
          <ul v-else-if="p.tipo === 'emparejar'" class="plpr-opciones">
            <li v-for="o in p.opciones" :key="o.id" :class="{ correcta: o.texto }">
              <template v-if="o.texto"><i class="feather icon-check-circle"></i>{{ o.texto }} <i class="feather icon-arrow-right plpr-flecha"></i> {{ o.pareja }}</template>
              <template v-else><i class="feather icon-minus"></i><span class="pla-gris">Sobra:</span>&nbsp;{{ o.pareja }}</template>
            </li>
          </ul>
          <ol v-else-if="p.tipo === 'ordenar'" class="plpr-orden">
            <li v-for="o in p.opciones" :key="o.id">{{ o.texto }}</li>
          </ol>
        </div>

        <div class="plpr-acciones">
          <vx-tooltip text="Editar"><button type="button" class="pla-icono-boton" @click="editar(p)"><i class="feather icon-edit-2"></i></button></vx-tooltip>
          <vx-tooltip text="Eliminar"><button type="button" class="pla-icono-boton peligro" @click="eliminar(p)"><i class="feather icon-trash-2"></i></button></vx-tooltip>
        </div>
      </div>
    </draggable>
    </div>

    <vs-popup class="pla-popup-ancho" :title="editando ? 'Editar pregunta' : 'Nueva pregunta'" :active.sync="popupEditor">
      <pregunta-editor v-if="popupEditor" :key="claveEditor" :prueba-id="prueba.id" :pregunta="editando" :tipo-inicial="tipoNuevo"
                       :lecturas="lecturas" :lectura-inicial="lecturaNueva"
                       @cancelar="popupEditor = false" @guardada="guardada" @nueva-lectura="nuevaLectura" />
    </vs-popup>

    <vs-popup class="pla-popup-medio plpr-popup-lectura" :title="lecturaForm.id ? 'Editar lectura' : 'Nueva lectura'" :active.sync="popupLectura">
      <div v-if="popupLectura">
        <div class="pla-campo">
          <span class="pla-label">Título *</span>
          <vs-input v-model="lecturaForm.titulo" class="w-full" maxlength="200" placeholder="Ej.: El huerto de la escuela" />
        </div>
        <div class="pla-campo">
          <span class="pla-label">Texto que lee el estudiante <span class="pla-gris">· puede quedar vacío si la lectura es solo una imagen</span></span>
          <textarea v-model="lecturaForm.texto" class="pla-input-nativo plpr-lectura-area" placeholder="Pegue aquí el texto completo. Puede tener varios párrafos."></textarea>
          <p class="pla-ayuda">{{ contarPalabras(lecturaForm.texto) }} palabras. Después elija esta lectura en cada pregunta que la use.</p>
        </div>
        <div class="pla-campo">
          <span class="pla-label">Imagen <span class="pla-gris">· opcional: lámina, cartel, tabla o gráfico; se ve debajo del texto</span></span>
          <campo-imagen v-model="lecturaForm.imagen" texto="Agregar imagen a la lectura" />
        </div>
        <div class="pla-pie">
          <vs-button type="flat" color="dark" @click="popupLectura = false">Cancelar</vs-button>
          <vs-button color="primary" icon-pack="feather" icon="icon-save" :disabled="guardandoLectura" @click="guardarLectura">
            {{ guardandoLectura ? 'Guardando...' : (lecturaForm.id ? 'Guardar cambios' : 'Agregar lectura') }}
          </vs-button>
        </div>
      </div>
    </vs-popup>

    <vs-popup class="pla-popup-ancho" title="Importar preguntas desde Excel" :active.sync="popupImportar">
      <importar-preguntas v-if="popupImportar" :prueba-id="prueba.id" :total-preguntas="preguntas.length" :total-intentos="totalIntentos" :lecturas-existentes="lecturas"
                          @cancelar="popupImportar = false" @importadas="importadas" />
    </vs-popup>
  </div>
</template>

<script>
import XLSX from 'xlsx'
import draggable from 'vuedraggable'
import PreguntaEditor from './PreguntaEditor.vue'
import ImportarPreguntas from './ImportarPreguntas.vue'
import CampoImagen from './CampoImagen.vue'
import { TIPOS, LISTA_TIPOS, LETRAS, puntos, construirFormato } from '../planLector'
import './planLectorAdmin.css'

export default {
  name: 'PreguntasPrueba',
  components: { draggable, PreguntaEditor, ImportarPreguntas, CampoImagen },
  props: {
    prueba: { type: Object, required: true },
    preguntas: { type: Array, default: () => [] },
    lecturas: { type: Array, default: () => [] },
    totalIntentos: { type: Number, default: 0 }
  },
  data () {
    return {
      lista: this.preguntas.slice(),
      tipos: LISTA_TIPOS,
      letras: LETRAS.map(l => l.toUpperCase()),
      popupEditor: false,
      popupImportar: false,
      editando: null,
      tipoNuevo: 'opcion_unica',
      lecturaNueva: null,
      claveEditor: 0,
      popupLectura: false,
      lecturaForm: { id: null, titulo: '', texto: '', imagen: null },
      guardandoLectura: false,
      volverAlEditor: false
    }
  },
  computed: {
    totalPuntos () { return this.preguntas.reduce((t, p) => t + (Number(p.puntaje) || 0), 0) }
  },
  watch: {
    preguntas (v) { this.lista = v.slice() }
  },
  methods: {
    puntos,
    tipo (p) { return TIPOS[p.tipo] || { nombre: p.tipo, icono: 'icon-help-circle' } },
    recortar (texto, n) { return texto && texto.length > n ? texto.slice(0, n).trim() + '…' : texto },
    descargarFormato () {
      XLSX.writeFile(construirFormato(XLSX), 'Formato preguntas.xlsx')
    },
    nueva (tipo, lecturaId) {
      this.editando = null
      this.tipoNuevo = tipo || 'opcion_unica'
      this.lecturaNueva = lecturaId || null
      this.claveEditor++
      this.popupEditor = true
    },
    nombreLectura (id) {
      const l = this.lecturas.find(x => Number(x.id) === Number(id))
      return l ? l.titulo : ''
    },
    contarPalabras (texto) {
      const t = String(texto || '').trim()
      return t ? t.split(/\s+/).length : 0
    },
    nuevaLectura () {
      // Si se pide desde el editor de preguntas, al guardar se vuelve a él
      this.volverAlEditor = this.popupEditor
      this.popupEditor = false
      this.lecturaForm = { id: null, titulo: '', texto: '', imagen: null }
      this.popupLectura = true
    },
    editarLectura (l) {
      this.volverAlEditor = false
      this.lecturaForm = { id: l.id, titulo: l.titulo, texto: l.texto, imagen: l.imagen || null }
      this.popupLectura = true
    },
    async guardarLectura () {
      const f = this.lecturaForm
      if (!String(f.titulo).trim() || (!String(f.texto).trim() && !f.imagen)) {
        return this.$vs.notify({ color: 'warning', title: 'Lectura', text: 'Escriba el título y el texto de la lectura (o agregue una imagen)' })
      }
      this.guardandoLectura = true
      try {
        const url = this.$server_url + (f.id ? 'plan-lector/lecturas/' + f.id : 'plan-lector/pruebas/' + this.prueba.id + '/lecturas')
        const { data } = await this.$http.post(url, { titulo: f.titulo, texto: f.texto, imagen: f.imagen })
        if (data.status !== 1) {
          return this.$vs.notify({ color: 'danger', title: 'No se guardó', text: data.message, time: 5000 })
        }
        this.$vs.notify({ color: 'success', title: 'Listo', text: data.message })
        this.popupLectura = false
        this.$emit('actualizar')
        if (this.volverAlEditor && !f.id) {
          // Vuelve al editor con la lectura nueva ya elegida
          this.lecturaNueva = data.id
          this.claveEditor++
          setTimeout(() => { this.popupEditor = true }, 350)
        }
      } catch (e) {
        this.$vs.notify({ color: 'danger', title: 'Error', text: 'No hay conexión con el servidor' })
      } finally {
        this.guardandoLectura = false
      }
    },
    eliminarLectura (l) {
      const aviso = l.total_preguntas
        ? ` Sus ${l.total_preguntas} preguntas no se borran: quedan sin lectura.`
        : ''
      this.$vs.dialog({
        type: 'confirm',
        color: 'danger',
        title: 'Eliminar lectura',
        text: `¿Eliminar la lectura «${l.titulo}»?` + aviso,
        acceptText: 'Eliminar',
        cancelText: 'Cancelar',
        accept: async () => {
          try {
            const { data } = await this.$http.delete(this.$server_url + 'plan-lector/lecturas/' + l.id)
            this.$vs.notify({ color: data.status === 1 ? 'success' : 'danger', title: data.status === 1 ? 'Eliminada' : 'Error', text: data.message })
            if (data.status === 1) this.$emit('actualizar')
          } catch (e) {
            this.$vs.notify({ color: 'danger', title: 'Error', text: 'No hay conexión con el servidor' })
          }
        }
      })
    },
    editar (p) {
      this.editando = p
      this.claveEditor++
      this.popupEditor = true
    },
    guardada ({ otra, tipo, lecturaId }) {
      this.$emit('actualizar')
      if (otra) {
        // "Guardar y agregar otra" mantiene la lectura elegida
        this.lecturaNueva = lecturaId || null
        this.tipoNuevo = tipo
        this.editando = null
        this.claveEditor++
      } else {
        this.popupEditor = false
      }
    },
    importadas () {
      this.popupImportar = false
      this.$emit('actualizar')
    },
    async guardarOrden () {
      try {
        const { data } = await this.$http.post(this.$server_url + 'plan-lector/pruebas/' + this.prueba.id + '/preguntas/orden', {
          ids: this.lista.map(p => p.id)
        })
        if (data.status !== 1) throw new Error(data.message)
        this.$emit('actualizar')
      } catch (e) {
        this.$vs.notify({ color: 'danger', title: 'Orden', text: 'No se pudo guardar el nuevo orden' })
        this.lista = this.preguntas.slice()
      }
    },
    eliminar (p) {
      const aviso = p.respuestas
        ? ` Tiene ${p.respuestas} respuestas de estudiantes: se borrarán y sus notas se recalcularán.`
        : ''
      this.$vs.dialog({
        type: 'confirm',
        color: 'danger',
        title: 'Eliminar pregunta',
        text: '¿Eliminar esta pregunta?' + aviso,
        acceptText: 'Eliminar',
        cancelText: 'Cancelar',
        accept: async () => {
          try {
            const { data } = await this.$http.delete(this.$server_url + 'plan-lector/preguntas/' + p.id)
            this.$vs.notify({ color: data.status === 1 ? 'success' : 'danger', title: data.status === 1 ? 'Eliminada' : 'Error', text: data.message })
            if (data.status === 1) this.$emit('actualizar')
          } catch (e) {
            this.$vs.notify({ color: 'danger', title: 'Error', text: 'No hay conexión con el servidor' })
          }
        }
      })
    }
  }
}
</script>

<style>
.plpr-lecturas { margin-bottom: 18px; }
.plpr-lecturas-cab { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; margin-bottom: 8px; }
.plpr-lecturas-cab .pla-seccion { margin: 0; }
.plpr-lecturas-grilla { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 10px; }
.plpr-lectura { border: 1px solid #e2e8f0; border-top: 3px solid #046ae7; border-radius: 8px; padding: 12px 14px; background: #fff; display: flex; flex-direction: column; gap: 8px; }
.plpr-lectura-cab { display: flex; align-items: center; gap: 8px; }
.plpr-lectura-cab i.icon-book-open { color: #046ae7; }
.plpr-lectura-cab strong { flex: 1; min-width: 0; font-size: 14px; color: #0f172a; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.plpr-lectura-acciones { display: flex; gap: 4px; }
.plpr-lectura-texto { margin: 0; font-size: 12.5px; color: #475569; line-height: 1.5; white-space: pre-line; flex: 1; }
.plpr-lectura-pie { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.plpr-badge-lectura { background: #eef4fd; color: #0b4fa8; max-width: 320px; overflow: hidden; text-overflow: ellipsis; }
.plpr-lectura-area { min-height: 260px; font-size: 14px; }
.plpr-lectura-img { display: block; max-width: 100%; max-height: 120px; object-fit: contain; border: 1px solid #edf1f5; border-radius: 6px; align-self: flex-start; }
.plpr-pregunta { display: flex; gap: 14px; padding: 14px; border: 1px solid #e2e8f0; border-radius: 8px; background: #fff; margin-bottom: 10px; }
.plpr-pregunta:hover { border-color: #cfdbea; }
.plpr-izq { display: flex; flex-direction: column; align-items: center; gap: 6px; }
.plpr-asa { color: #94a3b8; cursor: grab; padding: 2px; }
.plpr-num { width: 28px; height: 28px; border-radius: 50%; background: #f1f5f9; color: #334155; font-weight: 700; font-size: 13px; display: inline-flex; align-items: center; justify-content: center; }
.plpr-cuerpo { flex: 1; min-width: 0; }
.plpr-meta { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 8px; }
.plpr-apoyo { font-size: 12px; color: #475569; background: #f8fafc; border-left: 3px solid #b6c7dc; padding: 6px 10px; margin-bottom: 8px; white-space: pre-line; }
.plpr-enunciado { font-weight: 600; color: #0f172a; margin: 0 0 8px; white-space: pre-line; }
.plpr-opciones { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: #475569; }
.plpr-opciones li { display: flex; align-items: center; gap: 6px; }
.plpr-opciones li.correcta { color: #1f7a4a; font-weight: 600; }
.plpr-opciones i { font-size: 13px; }
.plpr-letra { font-weight: 600; }
.plpr-flecha { color: #94a3b8; }
.plpr-detalle { font-size: 13px; color: #334155; margin: 0; }
.plpr-orden { margin: 0; padding-left: 20px; font-size: 13px; color: #334155; }
.plpr-acciones { display: flex; gap: 6px; align-items: flex-start; }
.plpr-vacio-tipos { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; margin-top: 14px; }
.plpr-vacio-tipo { display: inline-flex; align-items: center; gap: 6px; padding: 8px 12px; border: 1px solid #dde3ea; border-radius: 6px; background: #fff; cursor: pointer; font-family: inherit; font-size: 13px; color: #334155; }
.plpr-vacio-tipo:hover { border-color: #046ae7; color: #046ae7; }
</style>
