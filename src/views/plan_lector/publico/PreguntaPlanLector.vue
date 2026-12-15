<template>
  <article class="plq">
    <header class="plq-cabecera">
      <div class="plq-cabecera-info">
        <span class="plq-numero">Pregunta {{ numero }}</span>
        <span class="plq-estado" :class="{ 'plq-estado-ok': respondida }">{{ respondida ? 'Respondida' : 'Sin responder' }}</span>
        <span class="plq-valor">{{ pregunta.puntaje > 0 ? 'Vale ' + puntos(pregunta.puntaje) : 'No se califica' }}</span>
      </div>
      <div class="plq-cabecera-acciones">
        <boton-voz v-if="voz" :texto="textoVoz" etiqueta="Escuchar pregunta" />
        <button type="button" class="plq-marcar" :class="{ activa: marcada }" @click="$emit('marcar')">
          <i class="feather icon-flag"></i>{{ marcada ? 'Marcada para revisar' : 'Marcar para revisar' }}
        </button>
      </div>
    </header>

    <div v-if="pregunta.texto_apoyo" class="plq-apoyo">{{ pregunta.texto_apoyo }}</div>
    <p class="plq-enunciado">{{ pregunta.enunciado }}</p>
    <button v-if="pregunta.imagen" type="button" class="plq-imagen" title="Ampliar imagen" @click="$emit('ampliar', $data_url + pregunta.imagen)">
      <img :src="$data_url + pregunta.imagen" alt="Imagen de la pregunta">
      <span class="plq-lupa"><i class="feather icon-zoom-in"></i></span>
    </button>
    <p class="plq-ayuda">{{ ayuda }}</p>

    <!-- Opción única / Verdadero o falso -->
    <div v-if="tipo === 'opcion_unica' || tipo === 'verdadero_falso'" class="plq-opciones" :class="{ 'plq-vf': tipo === 'verdadero_falso', 'plq-con-imagenes': conImagenes }" role="radiogroup">
      <label v-for="(o, i) in pregunta.opciones" :key="o.id" class="plq-opcion" :class="{ elegida: value === o.id }">
        <input type="radio" class="plq-oculto" :name="'pl-' + pregunta.id" :checked="value === o.id" @change="$emit('input', o.id)">
        <span v-if="o.imagen" class="plq-opcion-imagen">
          <img :src="$data_url + o.imagen" :alt="'Opción ' + letras[i]">
          <button type="button" class="plq-lupa" title="Ampliar imagen" @click.prevent.stop="$emit('ampliar', $data_url + o.imagen)"><i class="feather icon-zoom-in"></i></button>
        </span>
        <span class="plq-opcion-linea">
          <span class="plq-control plq-radio"></span>
          <span v-if="tipo === 'opcion_unica'" class="plq-letra">{{ letras[i] }}.</span>
          <span class="plq-texto">{{ o.texto }}</span>
        </span>
      </label>
    </div>

    <!-- Selección múltiple -->
    <div v-else-if="tipo === 'opcion_multiple'" class="plq-opciones" :class="{ 'plq-con-imagenes': conImagenes }">
      <label v-for="(o, i) in pregunta.opciones" :key="o.id" class="plq-opcion" :class="{ elegida: seleccionadas.includes(o.id) }">
        <input type="checkbox" class="plq-oculto" :checked="seleccionadas.includes(o.id)" @change="alternar(o.id)">
        <span v-if="o.imagen" class="plq-opcion-imagen">
          <img :src="$data_url + o.imagen" :alt="'Opción ' + letras[i]">
          <button type="button" class="plq-lupa" title="Ampliar imagen" @click.prevent.stop="$emit('ampliar', $data_url + o.imagen)"><i class="feather icon-zoom-in"></i></button>
        </span>
        <span class="plq-opcion-linea">
          <span class="plq-control plq-check"><i class="feather icon-check"></i></span>
          <span class="plq-letra">{{ letras[i] }}.</span>
          <span class="plq-texto">{{ o.texto }}</span>
        </span>
      </label>
    </div>

    <!-- Respuesta corta -->
    <div v-else-if="tipo === 'respuesta_corta'" class="plq-escribir">
      <label class="plq-etiqueta" :for="'pl-corta-' + pregunta.id">Tu respuesta</label>
      <input :id="'pl-corta-' + pregunta.id" type="text" class="plq-input" :value="value || ''" maxlength="300" autocomplete="off"
             @input="$emit('input', $event.target.value)">
    </div>

    <!-- Abierta -->
    <div v-else-if="tipo === 'abierta'" class="plq-escribir">
      <label class="plq-etiqueta" :for="'pl-abierta-' + pregunta.id">Tu respuesta</label>
      <textarea :id="'pl-abierta-' + pregunta.id" class="plq-input plq-area" :value="value || ''" maxlength="5000" rows="7"
                @input="$emit('input', $event.target.value)"></textarea>
      <span class="plq-contador">{{ (value || '').length }} / 5000</span>
    </div>

    <!-- Emparejar -->
    <div v-else-if="tipo === 'emparejar'" class="plq-parejas">
      <div v-for="(premisa, i) in pregunta.premisas" :key="premisa.id" class="plq-pareja">
        <span class="plq-pareja-num">{{ i + 1 }}</span>
        <span class="plq-pareja-texto">{{ premisa.texto }}</span>
        <v-select class="plq-select" :options="pregunta.respuestas" :value="parejaDe(premisa.id)" :searchable="false"
                  placeholder="Elegir..." @input="elegirPareja(premisa.id, $event)" />
      </div>
    </div>

    <!-- Ordenar -->
    <div v-else-if="tipo === 'ordenar'" class="plq-ordenar">
      <draggable :value="ordenActual" handle=".plq-asa" :animation="150" @input="reordenar">
        <div v-for="(o, i) in ordenActual" :key="o.id" class="plq-item">
          <span class="plq-asa" title="Arrastrar"><i class="feather icon-menu"></i></span>
          <span class="plq-item-pos">{{ i + 1 }}</span>
          <span class="plq-item-texto">{{ o.texto }}</span>
          <span class="plq-item-flechas">
            <button type="button" :disabled="i === 0" aria-label="Subir" @click="mover(i, -1)"><i class="feather icon-chevron-up"></i></button>
            <button type="button" :disabled="i === ordenActual.length - 1" aria-label="Bajar" @click="mover(i, 1)"><i class="feather icon-chevron-down"></i></button>
          </span>
        </div>
      </draggable>
      <div v-if="!respondida" class="plq-ordenar-nota">
        Aún no cambias el orden.
        <button type="button" class="plq-enlace" @click="$emit('input', ordenActual.map(o => o.id))">Mantener este orden como mi respuesta</button>
      </div>
    </div>
  </article>
</template>

<script>
import vSelect from 'vue-select'
import 'vue-select/dist/vue-select.css'
import draggable from 'vuedraggable'
import { TIPOS, LETRAS, puntos, estaRespondida, textoParaVoz } from '../planLector'
import BotonVoz from './BotonVoz.vue'

// La lista se abre colgada del body para que no la recorte ningún contenedor.
const vSelectPl = { extends: vSelect, props: { appendToBody: { type: Boolean, default: true } } }

export default {
  name: 'PreguntaPlanLector',
  components: { 'v-select': vSelectPl, draggable, BotonVoz },
  props: {
    pregunta: { type: Object, required: true },
    value: { default: null },
    numero: { type: Number, default: 1 },
    marcada: { type: Boolean, default: false },
    voz: { type: Boolean, default: false }
  },
  data () {
    return { letras: LETRAS }
  },
  computed: {
    tipo () { return this.pregunta.tipo },
    ayuda () { return (TIPOS[this.tipo] || {}).ayuda || '' },
    respondida () { return estaRespondida(this.pregunta, this.value) },
    conImagenes () { return (this.pregunta.opciones || []).some(o => o.imagen) },
    textoVoz () { return textoParaVoz(this.pregunta) },
    seleccionadas () { return Array.isArray(this.value) ? this.value : [] },
    ordenActual () {
      const ops = this.pregunta.opciones || []
      if (!Array.isArray(this.value) || this.value.length !== ops.length) return ops
      const porId = {}
      ops.forEach(o => { porId[o.id] = o })
      const lista = this.value.map(id => porId[id]).filter(Boolean)
      return lista.length === ops.length ? lista : ops
    }
  },
  methods: {
    puntos,
    alternar (id) {
      const actual = this.seleccionadas.slice()
      const i = actual.indexOf(id)
      if (i === -1) actual.push(id)
      else actual.splice(i, 1)
      this.$emit('input', actual)
    },
    parejaDe (id) {
      return this.value && typeof this.value === 'object' && !Array.isArray(this.value) ? (this.value[id] || null) : null
    },
    elegirPareja (id, valor) {
      const actual = this.value && typeof this.value === 'object' && !Array.isArray(this.value) ? { ...this.value } : {}
      if (valor) actual[id] = valor
      else delete actual[id]
      this.$emit('input', actual)
    },
    reordenar (lista) {
      this.$emit('input', lista.map(o => o.id))
    },
    mover (i, paso) {
      const lista = this.ordenActual.slice()
      const j = i + paso
      if (j < 0 || j >= lista.length) return
      const tmp = lista[i]
      lista[i] = lista[j]
      lista[j] = tmp
      this.reordenar(lista)
    }
  }
}
</script>

<style>
.plq { background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 22px 24px 24px; }
.plq-cabecera { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding-bottom: 14px; margin-bottom: 18px; border-bottom: 1px solid #edf1f5; flex-wrap: wrap; }
.plq-cabecera-info { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.plq-numero { font-size: 15px; font-weight: 700; color: #1e293b; }
.plq-estado { font-size: 12px; color: #64748b; padding: 2px 8px; border-radius: 4px; background: #f1f5f9; }
.plq-estado-ok { color: #1f7a4a; background: #e7f6ee; }
.plq-valor { font-size: 12px; color: #64748b; }
.plq-cabecera-acciones { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.plq-imagen { position: relative; display: block; padding: 0; margin: 4px 0 12px; border: 1px solid #e2e8f0; border-radius: 6px; background: #fff; cursor: zoom-in; max-width: 100%; }
.plq-imagen img { display: block; max-width: 100%; max-height: 360px; object-fit: contain; border-radius: 6px; }
.plq-lupa { position: absolute; right: 6px; bottom: 6px; width: 30px; height: 30px; border-radius: 6px; border: 1px solid #dbe2ea; background: rgba(255, 255, 255, .92); color: #334155; display: inline-flex; align-items: center; justify-content: center; cursor: zoom-in; padding: 0; }
.plq-opcion-linea { display: flex; align-items: flex-start; gap: 10px; min-width: 0; }
.plq-opciones.plq-con-imagenes { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
.plq-opciones.plq-con-imagenes .plq-opcion { flex-direction: column; align-items: stretch; gap: 10px; }
.plq-opcion-imagen { position: relative; display: flex; align-items: center; justify-content: center; background: #f8fafc; border-radius: 4px; min-height: 100px; }
.plq-opcion-imagen img { display: block; max-width: 100%; max-height: 170px; object-fit: contain; }
.plq-marcar { display: inline-flex; align-items: center; gap: 6px; background: none; border: 1px solid transparent; border-radius: 6px; padding: 4px 8px; font-size: 12px; color: #64748b; cursor: pointer; font-family: inherit; }
.plq-marcar:hover { background: #f8fafc; border-color: #e2e8f0; }
.plq-marcar.activa { color: #c2410c; background: #fff4ec; border-color: #fbd5bb; }
.plq-apoyo { white-space: pre-line; background: #f8fafc; border-left: 3px solid #046ae7; padding: 12px 16px; margin-bottom: 16px; font-size: 14px; line-height: 1.6; color: #334155; border-radius: 0 6px 6px 0; }
.plq-enunciado { font-size: 16px; line-height: 1.55; color: #0f172a; font-weight: 500; white-space: pre-line; margin: 0 0 6px; }
.plq-ayuda { font-size: 13px; color: #64748b; margin: 0 0 16px; }
.plq-oculto { position: absolute; opacity: 0; width: 0; height: 0; pointer-events: none; }

.plq-opciones { display: flex; flex-direction: column; gap: 8px; }
.plq-vf { flex-direction: row; }
.plq-vf .plq-opcion { flex: 1; }
.plq-opcion { position: relative; display: flex; align-items: flex-start; gap: 10px; padding: 12px 14px; border: 1px solid #dbe2ea; border-radius: 6px; cursor: pointer; background: #fff; transition: border-color .15s, background .15s; }
.plq-opcion:hover { border-color: #b6c7dc; background: #fbfcfe; }
.plq-opcion.elegida { border-color: #046ae7; background: #f0f6fe; }
.plq-opcion:focus-within { outline: 2px solid #9cc3f5; outline-offset: 1px; }
.plq-control { flex-shrink: 0; width: 18px; height: 18px; margin-top: 2px; border: 2px solid #94a3b8; background: #fff; display: inline-flex; align-items: center; justify-content: center; }
.plq-radio { border-radius: 50%; }
.plq-check { border-radius: 4px; color: #fff; font-size: 12px; }
.plq-check i { opacity: 0; }
.elegida .plq-radio { border-color: #046ae7; box-shadow: inset 0 0 0 3px #fff; background: #046ae7; }
.elegida .plq-check { border-color: #046ae7; background: #046ae7; }
.elegida .plq-check i { opacity: 1; }
.plq-letra { font-weight: 600; color: #475569; min-width: 16px; }
.plq-texto { color: #1e293b; line-height: 1.45; white-space: pre-line; }

.plq-escribir { position: relative; }
.plq-etiqueta { display: block; font-size: 13px; font-weight: 600; color: #334155; margin-bottom: 6px; }
.plq-input { width: 100%; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 12px; font-size: 15px; font-family: inherit; color: #0f172a; background: #fff; }
.plq-input:focus { outline: none; border-color: #046ae7; box-shadow: 0 0 0 3px rgba(4, 106, 231, .12); }
.plq-area { resize: vertical; min-height: 140px; line-height: 1.5; }
.plq-contador { display: block; text-align: right; font-size: 11px; color: #94a3b8; margin-top: 4px; }

.plq-parejas { display: flex; flex-direction: column; gap: 8px; }
.plq-pareja { display: grid; grid-template-columns: 28px 1fr minmax(180px, 1fr); align-items: center; gap: 10px; padding: 10px 12px; border: 1px solid #dbe2ea; border-radius: 6px; }
.plq-pareja-num { width: 24px; height: 24px; border-radius: 50%; background: #f1f5f9; color: #475569; font-size: 12px; font-weight: 600; display: inline-flex; align-items: center; justify-content: center; }
.plq-pareja-texto { color: #1e293b; line-height: 1.4; }
.plq-select .vs__dropdown-toggle { min-height: 38px; border-color: #cbd5e1; }

.plq-ordenar { display: flex; flex-direction: column; gap: 8px; }
.plq-item { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border: 1px solid #dbe2ea; border-radius: 6px; background: #fff; margin-bottom: 8px; }
.plq-asa { color: #94a3b8; cursor: grab; padding: 4px; display: inline-flex; }
.plq-item-pos { width: 24px; height: 24px; border-radius: 50%; background: #046ae7; color: #fff; font-size: 12px; font-weight: 600; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
.plq-item-texto { flex: 1; color: #1e293b; line-height: 1.4; }
.plq-item-flechas { display: inline-flex; gap: 4px; }
.plq-item-flechas button { width: 32px; height: 32px; border: 1px solid #dbe2ea; background: #fff; border-radius: 6px; cursor: pointer; color: #334155; display: inline-flex; align-items: center; justify-content: center; }
.plq-item-flechas button:hover:not(:disabled) { border-color: #046ae7; color: #046ae7; }
.plq-item-flechas button:disabled { opacity: .35; cursor: default; }
.plq-ordenar-nota { font-size: 13px; color: #64748b; }
.plq-enlace { background: none; border: none; color: #046ae7; cursor: pointer; font-size: 13px; padding: 0 0 0 4px; font-family: inherit; text-decoration: underline; }

body > .vs__dropdown-menu { z-index: 150000; }

@media (max-width: 640px) {
  .plq { padding: 16px; }
  .plq-vf { flex-direction: column; }
  .plq-pareja { grid-template-columns: 24px 1fr; }
  .plq-pareja .plq-select { grid-column: 1 / -1; }
  .plq-enunciado { font-size: 15px; }
}
</style>
