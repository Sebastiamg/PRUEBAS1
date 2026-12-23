<template>
  <div class="ju-ficha">
    <p v-if="!secciones.length" class="ju-ficha-vacio">{{ vacio }}</p>
    <vx-card v-for="(sec, i) in secciones" :key="i" card-border no-shadow class="ju-ficha-sec">
      <h6 v-if="sec.titulo" class="ju-ficha-tit"><feather-icon v-if="sec.icono" :icon="sec.icono" svgClasses="w-4 h-4" class="mr-1" /> {{ sec.titulo }}</h6>
      <div v-for="(f, j) in sec.filas" :key="j" class="ju-ficha-fila">
        <span class="ju-ficha-etq">{{ f.etiqueta }}</span>
        <template v-for="(v, k) in valores(f)">
          <p v-if="f.html" :key="k" class="ju-ficha-val" v-html="v"></p>
          <p v-else :key="k" class="ju-ficha-val">{{ v }}</p>
        </template>
      </div>
    </vx-card>
  </div>
</template>

<script>
/**
 * Ficha técnica de un juego con tarjetas de Vuexy (vx-card).
 * secciones: [{ titulo, icono (FeatherIcon), filas: [{ etiqueta, valor (texto o lista), html (bool: valor con HTML) }] }]
 */
export default {
  name: 'JuegoFicha',
  props: {
    secciones: { type: Array, default: () => [] },
    vacio: { type: String, default: 'Este juego no tiene ficha técnica.' },
  },
  methods: {
    // un valor o varios (lista de renglones); los vacíos no se muestran
    valores(f) {
      const v = (Array.isArray(f.valor) ? f.valor : [f.valor]).filter(x => x !== undefined && x !== null && x !== '')
      return v.length ? v : ['—']
    },
  },
}
</script>

<style scoped>
/* solo acomodo */
.ju-ficha { display: flex; flex-direction: column; gap: 12px; }
.ju-ficha-tit { display: flex; align-items: center; margin: 0 0 10px; text-transform: uppercase; letter-spacing: 0.05em; }
.ju-ficha-fila { display: flex; flex-direction: column; gap: 2px; padding: 8px 0; }
.ju-ficha-fila + .ju-ficha-fila { border-top: 1px solid rgba(128, 128, 128, 0.25); }
.ju-ficha-fila:first-of-type { padding-top: 0; }
.ju-ficha-etq { font-size: 0.78rem; font-weight: 600; opacity: 0.7; }
.ju-ficha-val { margin: 0; font-size: 0.92rem; line-height: 1.5; overflow-wrap: anywhere; }
.ju-ficha-vacio { padding: 24px 12px; text-align: center; opacity: 0.7; }
</style>
