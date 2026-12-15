<template>
  <li class="pt">
    <div class="pt-cab">
      <span class="pt-tema">{{ pregunta.nombre_tema }}</span>
      <div class="pt-chips">
        <span v-if="pregunta.nombre_tipo" class="pt-chip pt-chip-violeta">{{ pregunta.nombre_tipo }}</span>
        <span class="pt-chip pt-chip-azul">{{ pregunta.puntaje_pregunta }} pts</span>
        <span v-if="pregunta.clasificacion" class="pt-chip">{{ pregunta.clasificacion }}</span>
      </div>
    </div>

    <div class="pt-texto" v-html="renderLatex(pregunta.descripcion)"></div>
    <img v-if="hayImagen(pregunta.img_pregunta)" :src="$data_url + 'archivos/img/img_preguntas/' + pregunta.img_pregunta" class="pt-img" alt="Imagen de la pregunta">

    <details class="pt-opciones">
      <summary>Opciones ({{ opciones.length }})</summary>
      <ul class="pt-lista">
        <li v-for="(item, i) in opciones" :key="i" class="pt-opcion" :class="item.tipo === 1 ? 'pt-opcion-ok' : 'pt-opcion-mal'">
          <span class="pt-opcion-etiqueta">{{ item.tipo === 1 ? 'Respuesta correcta' : 'Respuesta incorrecta' }}</span>
          <span class="pt-opcion-texto" v-html="renderLatex(item.opcion)"></span>
          <img v-if="hayImagen(item.img_opcion)" :src="$data_url + 'archivos/img/img_preguntas/' + item.img_opcion" class="pt-img" alt="Imagen de la opción">
        </li>
      </ul>
      <p v-if="!opciones.length" class="pt-sin">No hay opciones para esta pregunta</p>
    </details>

    <div v-if="$slots.default" class="pt-acciones"><slot /></div>
  </li>
</template>

<script>
import { renderLatex } from '@/utils/renderLatex'

/** Tarjeta de una pregunta de evaluación (solo presentación). Las acciones van en el slot por defecto. */
export default {
  name: 'PreguntaTarjeta',
  props: {
    pregunta: { type: Object, required: true },
  },
  computed: {
    opciones() {
      return this.pregunta.opciones || []
    },
  },
  methods: {
    renderLatex,
    hayImagen(img) {
      return img != '' && img != 'null' && img != null
    },
  },
}
</script>

<style scoped>
.pt { display: flex; flex-direction: column; gap: 10px; padding: 14px 16px; list-style: none; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.pt-cab { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 12px; }
.pt-tema { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #6d28d9; }
.pt-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.pt-chip { padding: 2px 10px; font-size: 0.72rem; font-weight: 600; color: #475569; background: #f1f5f9; border-radius: 999px; }
.pt-chip-azul { color: #0369a1; background: #f0f9ff; }
.pt-chip-violeta { color: #6d28d9; background: #f5f3ff; }
.pt-texto { font-size: 0.92rem; line-height: 1.5; color: #0f172a; word-break: break-word; }
.pt-img { max-width: 160px; max-height: 120px; object-fit: contain; border-radius: 8px; border: 1px solid #e2e8f0; }
.pt-opciones { padding-top: 8px; border-top: 1px solid #f1f5f9; }
.pt-opciones summary { font-size: 0.82rem; font-weight: 600; color: #0369a1; cursor: pointer; user-select: none; }
.pt-lista { display: flex; flex-direction: column; gap: 8px; margin: 10px 0 0; padding: 0; list-style: none; }
.pt-opcion { display: flex; flex-direction: column; gap: 2px; padding: 8px 12px; border-radius: 10px; border: 1px solid transparent; }
.pt-opcion-ok { background: #ecfdf5; border-color: #a7f3d0; }
.pt-opcion-mal { background: #f8fafc; border-color: #e2e8f0; }
.pt-opcion-etiqueta { font-size: 0.7rem; font-weight: 700; letter-spacing: 0.03em; text-transform: uppercase; }
.pt-opcion-ok .pt-opcion-etiqueta { color: #047857; }
.pt-opcion-mal .pt-opcion-etiqueta { color: #dc2626; }
.pt-opcion-texto { font-size: 0.88rem; color: #334155; word-break: break-word; }
.pt-sin { margin: 8px 0 0; font-size: 0.82rem; color: #dc2626; }
.pt-acciones { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; padding-top: 10px; border-top: 1px solid #f1f5f9; }
</style>
