<template>
  <div class="ju-acciones">
    <vs-button v-if="!previa && !guardada" color="primary" icon-pack="feather" icon="icon-send" @click="$emit('guardar')">Enviar calificación</vs-button>
    <vs-chip v-else-if="!previa && guardada" color="success" role="status"><feather-icon icon="CheckCircleIcon" svgClasses="w-4 h-4" class="mr-1" /> Calificación enviada</vs-chip>
    <vs-button color="primary" type="border" icon-pack="feather" icon="icon-rotate-cw" @click="$emit('repetir')">Jugar otra vez</vs-button>
    <vs-button color="primary" type="border" icon-pack="feather" icon="icon-arrow-left" @click="volver">Volver</vs-button>
  </div>
</template>

<script>
import { volverDelJuego } from './juegoUtil'
/**
 * Botones de la pantalla final de un juego (vs-button): Enviar calificación · Jugar otra vez · Volver.
 * Eventos: guardar, repetir.
 */
export default {
  name: 'JuegoAcciones',
  props: {
    previa: { type: Boolean, default: false },
    guardada: { type: Boolean, default: false },
  },
  methods: {
    volver() { volverDelJuego(this.$router) },
  },
}
</script>

<style scoped>
/* solo acomodo */
.ju-acciones { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 12px; margin-top: 22px; }
.ju-acciones >>> .vs-chip--text { display: inline-flex; align-items: center; }
</style>
