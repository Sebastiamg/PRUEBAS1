<template>
  <div class="ju-barra">
    <vs-button color="primary" icon-pack="feather" icon="icon-arrow-left" title="Regresar" aria-label="Regresar" @click="volver">Regresar</vs-button>
    <vs-chip v-if="previa" color="warning" class="ju-barra-previa" title="Estás probando el juego: no se guardan calificaciones">
      <feather-icon icon="EyeIcon" svgClasses="w-4 h-4" class="mr-1" /> Vista previa
    </vs-chip>
    <slot />
  </div>
</template>

<script>
import { volverDelJuego } from './juegoUtil'
/**
 * Barra superior de las pantallas de juego: «Regresar» (vs-button) y, si el docente prueba el juego, el aviso «Vista previa» (vs-chip).
 */
export default {
  name: 'JuegoBarra',
  props: { previa: { type: Boolean, default: false } },
  methods: {
    volver() { volverDelJuego(this.$router) },
  },
}
</script>

<style scoped>
/* solo acomodo */
.ju-barra { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 14px; }
.ju-barra-previa >>> .vs-chip--text { display: inline-flex; align-items: center; }
</style>
