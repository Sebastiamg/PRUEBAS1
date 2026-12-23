<template>
  <div class="tv" role="group" aria-label="Cambiar la forma de ver la lista">
    <vs-button
      size="small"
      color="primary"
      :type="value === 'cuadricula' ? 'filled' : 'border'"
      icon-pack="feather"
      icon="icon-grid"
      :aria-pressed="String(value === 'cuadricula')"
      title="Ver en cuadrícula"
      aria-label="Ver en cuadrícula"
      @click="elegir('cuadricula')" />
    <vs-button
      size="small"
      color="primary"
      :type="value === 'lista' ? 'filled' : 'border'"
      icon-pack="feather"
      icon="icon-list"
      :aria-pressed="String(value === 'lista')"
      title="Ver en lista"
      aria-label="Ver en lista"
      @click="elegir('lista')" />
  </div>
</template>

<script>
/**
 * Selector «cuadrícula / lista» para las pantallas del estudiante (botones vs-button de Vuexy).
 * Uso:  <ToggleVista v-model="vista" clave="libros" />   y   <div :class="vista === 'lista' ? 'x-lista' : 'x-grilla'">
 * `vista` vale 'cuadricula' o 'lista'. Si se pasa `clave`, la elección se recuerda en este navegador (localStorage)
 * y se emite al montarse, así que el padre puede arrancar con cualquier valor por defecto.
 */
export default {
  name: 'ToggleVista',
  props: {
    value: { type: String, default: 'cuadricula' },
    // nombre con el que se recuerda la elección; sin clave no se guarda
    clave: { type: String, default: '' },
  },
  created() {
    if (!this.clave) return
    let guardado = null
    try { guardado = localStorage.getItem('vista.' + this.clave) } catch (e) { /* sin almacenamiento */ }
    if (guardado === 'cuadricula' || guardado === 'lista') this.$emit('input', guardado)
  },
  methods: {
    elegir(v) {
      if (v === this.value) return
      this.$emit('input', v)
      if (!this.clave) return
      try { localStorage.setItem('vista.' + this.clave, v) } catch (e) { /* sin almacenamiento */ }
    },
  },
}
</script>

<style scoped>
/* solo acomodo: los botones son de Vuexy */
.tv { display: inline-flex; flex-shrink: 0; gap: 6px; }
</style>
