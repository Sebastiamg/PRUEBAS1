<template>
    <div class="fd">
        <vs-button v-show="puedeIzq" class="fd-flecha fd-izq" color="primary" type="filled" radius icon-pack="feather" icon="icon-chevron-left" aria-label="Ver anteriores" @click="mover(-1)"></vs-button>
        <div ref="fila" class="fd-fila" role="group" :aria-label="ariaLabel" @scroll.passive="medir" @click="verElegido">
            <slot />
        </div>
        <vs-button v-show="puedeDer" class="fd-flecha fd-der" color="primary" type="filled" radius icon-pack="feather" icon="icon-chevron-right" aria-label="Ver más" @click="mover(1)"></vs-button>
    </div>
</template>

<script>
/**
 * Fila de botones/chips de filtro que siempre queda en UNA sola línea.
 * Si no caben, se desplazan en horizontal con una flecha redonda en cada borde (sin barra de desplazamiento).
 * Uso: <fila-desplazable aria-label="Series"> <vs-button …/> <vs-button …/> </fila-desplazable>
 */
export default {
    name: 'FilaDesplazable',
    props: { ariaLabel: { type: String, default: '' } },
    data() {
        return { puedeIzq: false, puedeDer: false }
    },
    mounted() {
        window.addEventListener('resize', this.medir)
        if (window.ResizeObserver) {
            this._ro = new ResizeObserver(this.medir)
            this._ro.observe(this.$refs.fila)
        }
        // los botones pueden cambiar (series que llegan, filtros que aparecen): se vuelve a medir
        if (window.MutationObserver) {
            this._mo = new MutationObserver(this.medir)
            this._mo.observe(this.$refs.fila, { childList: true, subtree: true })
        }
        this.medir()
        setTimeout(this.medir, 300)
    },
    beforeDestroy() {
        window.removeEventListener('resize', this.medir)
        if (this._ro) this._ro.disconnect()
        if (this._mo) this._mo.disconnect()
    },
    methods: {
        medir() {
            const f = this.$refs.fila
            if (!f) return
            const izq = f.scrollLeft > 4
            const der = f.scrollLeft + f.clientWidth < f.scrollWidth - 4
            if (izq !== this.puedeIzq) this.puedeIzq = izq
            if (der !== this.puedeDer) this.puedeDer = der
        },
        mover(dir) {
            const f = this.$refs.fila
            if (!f) return
            const antes = f.scrollLeft
            const destino = antes + dir * f.clientWidth * 0.7
            f.scrollTo({ left: destino, behavior: 'smooth' })
            // si el navegador no animó el desplazamiento, se hace directo
            setTimeout(() => { if (Math.abs(f.scrollLeft - antes) < 1) f.scrollLeft = destino }, 400)
        },
        // deja a la vista el botón que se acaba de pulsar
        verElegido(e) {
            const b = e.target && e.target.closest ? e.target.closest('button') : null
            if (b && this.$refs.fila.contains(b) && b.scrollIntoView) b.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' })
        },
    },
}
</script>

<style scoped>
.fd { position: relative; min-width: 0; max-width: 100%; }
.fd-fila { display: flex; flex-wrap: nowrap; gap: 8px; overflow-x: auto; padding: 2px 0 6px; scrollbar-width: none; -ms-overflow-style: none; }
.fd-fila::-webkit-scrollbar { display: none; }
.fd-fila > * { flex-shrink: 0; white-space: nowrap; }
.fd-flecha { position: absolute; top: 50%; transform: translateY(-50%); z-index: 2; margin-top: -2px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25); }
.fd-izq { left: 0; }
.fd-der { right: 0; }
</style>
