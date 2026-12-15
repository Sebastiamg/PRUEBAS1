<template>
  <div class="pla-menu">
    <button ref="boton" type="button" class="pla-menu-boton" :class="{ activo: abierto }" title="Acciones" @click.stop="alternar">
      <i class="feather icon-more-vertical"></i>
    </button>
    <div v-if="abierto" ref="lista" class="pla-menu-lista" :style="estilo" @click.stop>
      <button v-for="a in acciones" :key="a.clave" type="button" class="pla-menu-item"
              :class="{ peligro: a.peligro }" :disabled="a.deshabilitada" @click="elegir(a)">
        <i :class="'feather ' + a.icono"></i>
        <span>{{ a.texto }}</span>
      </button>
    </div>
  </div>
</template>

<script>
// Menú ⋮ de acciones por fila. La lista se cuelga del body para que no la recorte la tabla ni el popup.
let menuAbierto = null

export default {
  name: 'MenuAccionesPl',
  props: {
    acciones: { type: Array, required: true }
  },
  data () {
    return { abierto: false, estilo: {} }
  },
  beforeDestroy () {
    this.cerrar()
  },
  methods: {
    alternar () {
      if (this.abierto) return this.cerrar()
      if (menuAbierto && menuAbierto !== this) menuAbierto.cerrar()
      menuAbierto = this
      const r = this.$refs.boton.getBoundingClientRect()
      const ancho = 220
      const alto = this.acciones.length * 40 + 12
      let left = Math.min(r.right - ancho, window.innerWidth - ancho - 8)
      left = Math.max(8, left)
      let top = r.bottom + 4
      if (top + alto > window.innerHeight - 8) top = Math.max(8, r.top - alto - 4)
      this.estilo = { top: top + 'px', left: left + 'px', width: ancho + 'px' }
      this.abierto = true
      this.$nextTick(() => {
        if (!this.abierto) return
        this.nodoLista = this.$refs.lista || null
        if (this.nodoLista) document.body.appendChild(this.nodoLista)
        window.addEventListener('click', this.cerrar)
        window.addEventListener('scroll', this.cerrar, true)
        window.addEventListener('resize', this.cerrar)
        window.addEventListener('keydown', this.tecla)
      })
    },
    tecla (e) {
      if (e.key === 'Escape') this.cerrar()
    },
    cerrar () {
      if (menuAbierto === this) menuAbierto = null
      this.abierto = false
      // La lista vive en el body: si el componente se destruye (p. ej. "Abrir" cambia de ruta)
      // Vue ya no la quita, así que se saca a mano.
      if (this.nodoLista && this.nodoLista.parentNode) this.nodoLista.parentNode.removeChild(this.nodoLista)
      this.nodoLista = null
      window.removeEventListener('click', this.cerrar)
      window.removeEventListener('scroll', this.cerrar, true)
      window.removeEventListener('resize', this.cerrar)
      window.removeEventListener('keydown', this.tecla)
    },
    elegir (accion) {
      this.cerrar()
      this.$emit('accion', accion.clave)
    }
  }
}
</script>

<style>
.pla-menu { display: inline-block; }
.pla-menu-boton { width: 32px; height: 32px; border-radius: 6px; border: 1px solid #dde3ea; background: #fff; color: #475569; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; font-size: 16px; }
.pla-menu-boton:hover, .pla-menu-boton.activo { border-color: #046ae7; color: #046ae7; background: #f2f7fe; }
.pla-menu-lista { position: fixed; z-index: 160000; background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; box-shadow: 0 10px 30px rgba(15, 23, 42, .14); padding: 6px; }
.pla-menu-item { display: flex; align-items: center; gap: 10px; width: 100%; padding: 9px 10px; border: none; background: none; border-radius: 6px; cursor: pointer; font-size: 13px; color: #1e293b; text-align: left; font-family: inherit; }
.pla-menu-item:hover:not(:disabled) { background: #f2f7fe; color: #046ae7; }
.pla-menu-item.peligro { color: #c62828; }
.pla-menu-item.peligro:hover:not(:disabled) { background: #fdecec; color: #b42318; }
.pla-menu-item:disabled { opacity: .45; cursor: default; }
.pla-menu-item i { font-size: 15px; width: 16px; }
</style>
