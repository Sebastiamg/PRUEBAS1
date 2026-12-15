<template>
  <button v-if="disponible" type="button" class="plv" :class="{ activo: hablando }" :title="hablando ? 'Detener' : 'Escuchar en voz alta'" @click="alternar">
    <i class="feather" :class="hablando ? 'icon-square' : 'icon-volume-2'"></i>{{ hablando ? 'Detener' : etiqueta }}
  </button>
</template>

<script>
import { vozDisponible, leerEnVoz, detenerVoz } from '../planLector'

// Lee el texto con la voz del navegador (para los primeros años o quien necesite escuchar)
export default {
  name: 'BotonVoz',
  props: {
    texto: { type: String, default: '' },
    etiqueta: { type: String, default: 'Escuchar' }
  },
  data () {
    return { disponible: vozDisponible(), hablando: false }
  },
  beforeDestroy () {
    if (this.hablando) detenerVoz()
  },
  methods: {
    alternar () {
      if (this.hablando) {
        detenerVoz()
        this.hablando = false
        return
      }
      this.hablando = leerEnVoz(this.texto, () => { this.hablando = false })
    }
  }
}
</script>

<style>
.plv { display: inline-flex; align-items: center; gap: 6px; background: #fff; border: 1px solid #c9d8ec; border-radius: 6px; padding: 4px 10px; font-size: 12px; font-weight: 600; color: #0b4fa8; cursor: pointer; font-family: inherit; flex-shrink: 0; }
.plv:hover { background: #f2f7fe; border-color: #046ae7; }
.plv.activo { background: #046ae7; border-color: #046ae7; color: #fff; }
</style>
