<template>
  <div class="ju-lector">
    <header class="ju-lector-barra">
      <vs-button color="primary" icon-pack="feather" icon="icon-arrow-left" title="Regresar a los juegos" aria-label="Regresar a los juegos" class="ju-lector-volver" @click="volver"><span class="ju-lector-volver-texto">Regresar</span></vs-button>
      <feather-icon :icon="icono" svgClasses="w-5 h-5" class="ju-lector-icono" />
      <h1 class="ju-lector-titulo">{{ titulo }}</h1>
    </header>
    <div class="ju-lector-cuerpo">
      <div v-if="!src" class="ju-lector-cargando" role="status">Abriendo…</div>
      <iframe v-else class="ju-lector-iframe" :title="titulo" frameborder="0" allowfullscreen="true" webkitallowfullscreen="true" mozallowfullscreen="true" :src="src"></iframe>
    </div>
  </div>
</template>

<script>
import { volverDelJuego } from './juegoUtil'
/**
 * Pantalla completa para los juegos que son una plantilla externa dentro de un iframe (sopa de letras, rompecabezas):
 * barra con «Regresar», ícono y nombre del juego. Queda por encima de la barra superior y del menú lateral de la plantilla.
 */
export default {
  name: 'JuegoLector',
  props: {
    titulo: { type: String, default: 'Juego' },
    src: { type: String, default: '' },
    icono: { type: String, default: 'PlayCircleIcon' },
  },
  methods: {
    volver() { volverDelJuego(this.$router) },
  },
}
</script>

<style scoped>
.ju-lector { position: fixed; inset: 0; z-index: 60000; display: flex; flex-direction: column; background: #0f172a; }
.ju-lector-barra { display: flex; flex-shrink: 0; align-items: center; gap: 12px; height: 56px; padding: 0 14px; color: #f8fafc; background: #0f172a; border-bottom: 1px solid #1e293b; }
.ju-lector-volver { flex-shrink: 0; }
.ju-lector-icono { flex-shrink: 0; color: #c4b5fd; }
.ju-lector-titulo { flex: 1; min-width: 0; margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 1.05rem; font-weight: 600; color: #f8fafc; }
.ju-lector-cuerpo { position: relative; flex: 1; min-height: 0; background: #fff; }
.ju-lector-iframe { position: absolute; inset: 0; display: block; width: 100%; height: 100%; border: 0; }
.ju-lector-cargando { display: grid; place-items: center; height: 100%; font-size: 0.9rem; color: #64748b; }
@media (max-width: 480px) { .ju-lector-volver-texto { display: none; } }
</style>
