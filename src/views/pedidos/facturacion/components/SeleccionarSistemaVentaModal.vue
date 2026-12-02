<template>
    <vs-popup
        class="popup-selector-sistema"
        title="Generar Transacción"
        :active.sync="activo"
        @close="$emit('cerrar')"
    >
        <div v-if="activo" class="text-center">
            <p class="mb-6 text-lg">¿Con qué sistema desea generar la transacción?</p>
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
export default {
    name: 'SeleccionarSistemaVentaModal',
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
