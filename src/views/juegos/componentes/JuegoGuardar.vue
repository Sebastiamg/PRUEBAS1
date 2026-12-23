<template>
  <vs-popup class="ju-guardar-popup" :title="previa ? 'Modo de prueba' : 'Guardar calificación'" :active="active" @update:active="$emit('update:active', $event)">
    <div class="ju-guardar">
      <vx-card v-if="puntaje !== null && puntaje !== ''" card-border no-shadow class="ju-guardar-puntaje" role="status">
        <div class="ju-guardar-cifra">
          <span class="ju-guardar-num text-success">{{ puntaje }}</span>
          <span class="ju-guardar-max">/ {{ maximo }}</span>
        </div>
        <div class="ju-guardar-etq">{{ etiqueta }}</div>
      </vx-card>
      <p v-if="previa" class="ju-guardar-texto">Estás probando el juego como docente: en este modo no se guardan calificaciones.</p>
      <p v-else class="ju-guardar-texto">¿Quieres enviar esta calificación? Tu docente podrá verla en tus notas. Si prefieres, puedes jugar otra vez antes de enviarla.</p>
    </div>
    <div class="ju-guardar-botones">
      <vs-button color="primary" type="flat" @click="$emit('update:active', false)">{{ previa ? 'Cerrar' : 'Cancelar' }}</vs-button>
      <vs-button color="primary" type="border" icon-pack="feather" icon="icon-rotate-cw" @click="$emit('repetir')">Jugar otra vez</vs-button>
      <vs-button v-if="!previa" color="primary" icon-pack="feather" icon="icon-send" @click="$emit('guardar')">Enviar calificación</vs-button>
    </div>
  </vs-popup>
</template>

<script>
/**
 * Ventana de fin de juego (vs-popup + vs-button de Vuexy): muestra la nota y ofrece «Enviar calificación» / «Jugar otra vez» / «Cancelar».
 * Eventos: update:active, guardar, repetir. En vista previa (docente) solo permite cerrar o repetir.
 */
export default {
  name: 'JuegoGuardar',
  props: {
    active: { type: Boolean, default: false },
    previa: { type: Boolean, default: false },
    puntaje: { type: [String, Number], default: null },
    maximo: { type: [String, Number], default: 10 },
    etiqueta: { type: String, default: 'tu nota' },
  },
}
</script>

<style scoped>
/* solo acomodo: los controles y el color son de Vuexy */
.ju-guardar-puntaje { margin-bottom: 14px; text-align: center; }
.ju-guardar-cifra { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: center; gap: 6px; }
.ju-guardar-num { font-size: 2.4rem; font-weight: 800; line-height: 1; }
.ju-guardar-max { font-size: 1.1rem; font-weight: 600; opacity: 0.7; }
.ju-guardar-etq { margin-top: 4px; font-size: 0.8rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; opacity: 0.7; }
.ju-guardar-texto { margin: 0; font-size: 0.92rem; line-height: 1.5; }
.ju-guardar-botones { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; margin-top: 18px; }
</style>
