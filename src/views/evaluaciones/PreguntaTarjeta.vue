<template>
  <li class="pt">
    <vx-card class="pt-card">
      <div class="pt-cab">
        <span class="pt-tema">{{ pregunta.nombre_tema }}</span>
        <div class="pt-chips">
          <vs-chip v-if="pregunta.nombre_tipo" color="primary">{{ pregunta.nombre_tipo }}</vs-chip>
          <vs-chip color="warning">{{ pregunta.puntaje_pregunta }} pts</vs-chip>
          <vs-chip v-if="pregunta.clasificacion">{{ pregunta.clasificacion }}</vs-chip>
        </div>
      </div>

      <div class="pt-texto" v-html="renderLatex(pregunta.descripcion)"></div>
      <img v-if="hayImagen(pregunta.img_pregunta)" :src="$data_url + 'archivos/img/img_preguntas/' + pregunta.img_pregunta" class="pt-img" alt="Imagen de la pregunta">

      <vs-collapse class="pt-opciones">
        <vs-collapse-item>
          <div slot="header">Opciones ({{ opciones.length }})</div>
          <ul class="pt-lista">
            <li v-for="(item, i) in opciones" :key="i" class="pt-opcion" :class="item.tipo === 1 ? 'pt-opcion-ok' : 'pt-opcion-mal'">
              <vs-chip :color="item.tipo === 1 ? 'success' : 'danger'">{{ item.tipo === 1 ? 'Respuesta correcta' : 'Respuesta incorrecta' }}</vs-chip>
              <span class="pt-opcion-texto" v-html="renderLatex(item.opcion)"></span>
              <img v-if="hayImagen(item.img_opcion)" :src="$data_url + 'archivos/img/img_preguntas/' + item.img_opcion" class="pt-img" alt="Imagen de la opción">
            </li>
          </ul>
          <p v-if="!opciones.length" class="pt-sin">No hay opciones para esta pregunta</p>
        </vs-collapse-item>
      </vs-collapse>

      <div v-if="$slots.default" class="pt-acciones"><slot /></div>
    </vx-card>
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
/* Solo acomodo: tarjeta, chips y desplegable son de Vuexy */
.pt { display: flex; list-style: none; }
.pt-card { width: 100%; margin-bottom: 0; }
.pt-cab { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 12px; margin-bottom: 10px; }
.pt-tema { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: rgba(var(--vs-primary), 1); }
.pt-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.pt-texto { font-size: 0.92rem; line-height: 1.5; word-break: break-word; }
.pt-img { margin-top: 8px; max-width: 160px; max-height: 120px; object-fit: contain; border-radius: 8px; }
.pt-opciones { margin-top: 10px; padding: 0; }
.pt-opciones >>> .vs-collapse-item--header { font-size: 0.9rem; font-weight: 600; padding: 8px 4px; }
.pt-lista { display: flex; flex-direction: column; gap: 8px; margin: 0; padding: 0; list-style: none; }
.pt-opcion { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; padding: 6px 12px; border-left: 3px solid; border-radius: 4px; }
.pt-opcion-ok { border-color: rgba(var(--vs-success), 1); }
.pt-opcion-mal { border-color: rgba(var(--vs-danger), 1); }
.pt-opcion-texto { font-size: 0.88rem; word-break: break-word; }
.pt-sin { margin: 8px 0 0; font-size: 0.82rem; color: rgba(var(--vs-danger), 1); }
.pt-acciones { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; margin-top: 12px; padding-top: 12px; border-top: 1px solid rgba(0, 0, 0, 0.08); }
</style>
