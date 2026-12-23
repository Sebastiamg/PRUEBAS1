import FlechasTabs from '@/components/FlechasTabs.vue'

// Añade flechas de desplazamiento a todo vs-tabs de posición superior/inferior (las pestañas hacen scroll horizontal)
export default {
    install(Vue) {
        const Flechas = Vue.extend(FlechasTabs)
        Vue.mixin({
            mounted() {
                if (!/^vs-?tabs$/i.test(this.$options.name || '')) return
                this.$nextTick(() => {
                    const barra = this.$el && this.$el.querySelector(':scope > .con-ul-tabs')
                    if (!barra || !/vs-tabs-position-(top|bottom)/.test(this.$el.className)) return
                    const flechas = new Flechas({ parent: this, propsData: { barra } })
                    flechas.$mount()
                    this.$el.appendChild(flechas.$el)
                    this._flechasTabs = flechas
                })
            },
            beforeDestroy() {
                if (this._flechasTabs) {
                    this._flechasTabs.$destroy()
                    if (this._flechasTabs.$el && this._flechasTabs.$el.parentNode) this._flechasTabs.$el.parentNode.removeChild(this._flechasTabs.$el)
                    this._flechasTabs = null
                }
            }
        })
    }
}
