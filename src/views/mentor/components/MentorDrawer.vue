<template>
  <div>
    <div ref="caja">
      <div class="mnt-fondo" @click="$emit('cerrar')" />
      <aside class="mnt-drawer" :style="{ width: 'min(' + ancho + 'px, 100%)' }" @keydown.esc="$emit('cerrar')">
        <header class="mnt-drawer-cab">
          <h2>{{ titulo }}</h2>
          <button type="button" class="mnt-drawer-x" aria-label="Cerrar" @click="$emit('cerrar')">×</button>
        </header>
        <form class="mnt-drawer-form" style="display: flex; flex-direction: column; flex: 1; min-height: 0" @submit.prevent="$emit('guardar')">
          <div class="mnt-drawer-cuerpo"><slot /></div>
          <footer class="mnt-drawer-pie">
            <button type="button" class="mnt-btn secundario" @click="$emit('cerrar')">Cancelar</button>
            <button class="mnt-btn" :disabled="guardando">{{ guardando ? 'Guardando...' : 'Guardar' }}</button>
          </footer>
        </form>
      </aside>
    </div>
  </div>
</template>

<script>
// Panel lateral para los formularios. Se muda al <body> para que ningún contenedor
// con transform de la plataforma lo encierre (mismo caso que VistaPrevia de capacitaciones).
export default {
  name: 'MentorDrawer',

  props: {
    titulo: { type: String, default: '' },
    guardando: { type: Boolean, default: false },
    ancho: { type: Number, default: 620 }
  },

  mounted () {
    document.body.appendChild(this.$refs.caja)
    document.body.style.overflow = 'hidden'
  },

  beforeDestroy () {
    document.body.style.overflow = ''
    if (this.$refs.caja && this.$refs.caja.parentNode) this.$refs.caja.parentNode.removeChild(this.$refs.caja)
  }
}
</script>
