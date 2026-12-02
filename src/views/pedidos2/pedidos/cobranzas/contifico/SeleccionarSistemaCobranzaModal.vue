<template>
    <vs-popup
        class="popup-selector-sistema"
        title="Cobranzas"
        :active.sync="activo"
        @close="$emit('cerrar')"
    >
        <div v-if="activo" class="text-center">
            <p class="mb-6 text-lg">¿Con qué sistema desea trabajar las cobranzas?</p>
            <div class="flex justify-center gap-6">
                <vs-button color="primary" type="gradient" size="large" class="px-8" @click="$emit('seleccionar', 'perseo')">
                    <i class="fas fa-cash-register mr-2"></i>
                    PERSEO
                </vs-button>
                <vs-button color="success" type="gradient" size="large" class="px-8" @click="$emit('seleccionar', 'contifico')">
                    <i class="fas fa-file-invoice-dollar mr-2"></i>
                    CONTIFICO
                </vs-button>
            </div>
        </div>
    </vs-popup>
</template>

<script>
// Pregunta, al entrar a Cobranzas, si se trabaja con Perseo (pantalla de siempre, sin cambios) o con Contifico (pantalla propia).
export default {
    name: 'SeleccionarSistemaCobranzaModal',
    props: {
        visible: { type: Boolean, default: false }
    },
    computed: {
        activo: {
            get() { return this.visible; },
            set(valor) { this.$emit('update:visible', valor); }
        }
    }
};
</script>
