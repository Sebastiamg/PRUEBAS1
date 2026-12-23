<template>
    <div class="ft-flechas" :style="{ top: top + 'px', height: alto + 'px', '--ft-fondo': fondo }">
        <span v-show="puedeIzq" class="ft-fade ft-fade-izq"></span>
        <span v-show="puedeDer" class="ft-fade ft-fade-der"></span>
        <vs-button v-show="puedeIzq" class="ft-flecha ft-izq" color="primary" type="filled" radius size="small" icon-pack="feather" icon="icon-chevron-left" aria-label="Ver pestañas anteriores" @click="mover(-1)"></vs-button>
        <vs-button v-show="puedeDer" class="ft-flecha ft-der" color="primary" type="filled" radius size="small" icon-pack="feather" icon="icon-chevron-right" aria-label="Ver más pestañas" @click="mover(1)"></vs-button>
    </div>
</template>

<script>
// Flechas para desplazar las pestañas de vs-tabs cuando no caben (se monta solo, ver plugins/flechasTabs.js)
export default {
    name: 'FlechasTabs',
    props: { barra: { type: HTMLElement, required: true } },
    data() {
        return { puedeIzq: false, puedeDer: false, top: 0, alto: 0, fondo: '#fff' }
    },
    mounted() {
        this.barra.addEventListener('scroll', this.medir, { passive: true })
        window.addEventListener('resize', this.medir)
        if (window.ResizeObserver) {
            this._ro = new ResizeObserver(this.medir)
            this._ro.observe(this.barra)
            const ul = this.barra.querySelector('ul')
            if (ul) this._ro.observe(ul)
        }
        if (window.MutationObserver) {
            this._mo = new MutationObserver(() => { this.medir(); this.mostrarActiva() })
            this._mo.observe(this.barra, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] })
        }
        // Cambio de tema claro/oscuro: recalcula el color del degradado
        this._tema = new MutationObserver(() => setTimeout(this.medir, 120))
        this._tema.observe(document.body, { attributes: true, attributeFilter: ['class'] })
        this.medir()
        setTimeout(() => { this.medir(); this.mostrarActiva() }, 300)
    },
    beforeDestroy() {
        this.barra.removeEventListener('scroll', this.medir)
        window.removeEventListener('resize', this.medir)
        if (this._ro) this._ro.disconnect()
        if (this._mo) this._mo.disconnect()
        if (this._tema) this._tema.disconnect()
    },
    methods: {
        medir() {
            const b = this.barra
            this.fondo = this.colorFondo()
            this.top = b.offsetTop
            this.alto = b.offsetHeight
            this.puedeIzq = b.scrollLeft > 4
            this.puedeDer = b.scrollLeft + b.clientWidth < b.scrollWidth - 4
        },
        // Color de fondo real detrás de las pestañas (para el degradado del borde)
        colorFondo() {
            let el = this.barra
            while (el && el !== document.documentElement) {
                const c = getComputedStyle(el).backgroundColor
                if (c && c !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(c)) return c
                el = el.parentElement
            }
            return '#fff'
        },
        mover(dir) {
            this.barra.scrollBy({ left: dir * Math.max(160, this.barra.clientWidth * 0.6), behavior: 'smooth' })
        },
        // Mantiene a la vista la pestaña activa
        mostrarActiva() {
            const activa = this.barra.querySelector('.activeChild')
            if (!activa) return
            const b = this.barra
            const izq = activa.offsetLeft - 40
            const der = activa.offsetLeft + activa.offsetWidth + 40
            if (izq < b.scrollLeft) b.scrollTo({ left: Math.max(0, izq), behavior: 'smooth' })
            else if (der > b.scrollLeft + b.clientWidth) b.scrollTo({ left: der - b.clientWidth, behavior: 'smooth' })
        }
    }
}
</script>

<style>
.vs-tabs-position-top, .vs-tabs-position-bottom { position: relative; }
.ft-flechas { position: absolute; left: 0; right: 0; z-index: 200; pointer-events: none; }
.ft-flecha { position: absolute; top: 50%; transform: translateY(-50%); pointer-events: auto; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25); }
.ft-fade { position: absolute; top: 0; bottom: 0; width: 72px; pointer-events: none; }
.ft-fade-izq { left: 0; background: linear-gradient(to right, var(--ft-fondo) 35%, transparent); }
.ft-fade-der { right: 0; background: linear-gradient(to left, var(--ft-fondo) 35%, transparent); }
.ft-izq { left: 2px; }
.ft-der { right: 2px; }
</style>
