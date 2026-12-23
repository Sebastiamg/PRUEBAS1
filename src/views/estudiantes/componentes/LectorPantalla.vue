<template>
  <div class="le-lector">
    <!-- Barra superior: Regresar + ícono + nombre -->
    <header class="le-lector-barra">
      <vs-button class="le-lector-volver" type="border" color="primary" size="small" icon-pack="feather" icon="icon-arrow-left" :title="etiquetaVolver" :aria-label="etiquetaVolver" @click="volver">
        <span class="le-lector-volver-texto">Regresar</span>
      </vs-button>
      <feather-icon :icon="icono" svgClasses="w-5 h-5 text-primary" class="le-lector-icono" />
      <h1 class="le-lector-titulo">{{ titulo }}</h1>
    </header>

    <!-- Contenido del lector (iframe del recurso) -->
    <div class="le-lector-cuerpo">
      <div v-if="!src" class="le-lector-cargando" role="status">Abriendo…</div>
      <iframe v-else class="le-lector-iframe" :title="titulo" frameborder="0" allowfullscreen="true" webkitallowfullscreen="true" mozallowfullscreen="true" :src="src"></iframe>
    </div>
  </div>
</template>

<script>
/**
 * Lector a pantalla completa de un recurso digital del estudiante (libro, cuaderno, plan lector, juego):
 * barra superior limpia con «Regresar» y el iframe del recurso debajo. El iframe (y su URL) lo arma cada pantalla.
 */
export default {
  name: 'LectorPantalla',
  props: {
    titulo: { type: String, default: 'Lector' },
    src: { type: String, default: '' },
    icono: { type: String, default: 'BookOpenIcon' },
    // Pantalla a la que se vuelve si no se puede cerrar la pestaña ni ir atrás
    regresarA: { type: String, default: '/estudiante/libros' },
    etiquetaVolver: { type: String, default: 'Regresar a la pantalla anterior' },
  },
  methods: {
    volver() {
      // Si se abrió en otra pestaña (window.open) se cierra y se vuelve a la pantalla de origen
      if (window.opener) {
        window.close()
        setTimeout(() => { if (!window.closed) this.$router.push(this.regresarA) }, 200)
      } else if (window.history.length > 1) {
        this.$router.back()
      } else {
        this.$router.push(this.regresarA)
      }
    },
  },
}
</script>

<style scoped>
/* Solo acomodo de pantalla completa: el botón es de Vuexy */
.le-lector { position: fixed; inset: 0; z-index: 60000; display: flex; flex-direction: column; background: #fff; }
.le-lector-barra { display: flex; flex-shrink: 0; align-items: center; gap: 12px; height: 52px; padding: 0 14px; background: #fff; border-bottom: 1px solid #e2e8f0; }
.le-lector-icono { flex-shrink: 0; display: flex; }
.le-lector-titulo { flex: 1; min-width: 0; margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 1rem; font-weight: 600; }
.le-lector-cuerpo { position: relative; flex: 1; min-height: 0; background: #fff; }
.le-lector-iframe { position: absolute; inset: 0; display: block; width: 100%; height: 100%; border: 0; }
.le-lector-cargando { display: grid; place-items: center; height: 100%; font-size: 0.9rem; opacity: 0.7; }
@media (max-width: 480px) { .le-lector-volver-texto { display: none; } }

/* ==== modo oscuro (solo la barra propia) ==== */
body.theme-dark .le-lector, body.theme-dark .le-lector-barra { background: #171e49; border-bottom-color: #414561; }
/* ==== fin modo oscuro ==== */
</style>
