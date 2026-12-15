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
                <vs-button color="primary" size="large" class="px-8" @click="$emit('seleccionar', 'perseo')">
                    <i class="fas fa-cash-register mr-2"></i>
                    PERSEO
                </vs-button>
                <vs-button color="success" size="large" class="px-8" @click="$emit('seleccionar', 'contifico')">
                    <i class="fas fa-file-invoice-dollar mr-2"></i>
                    CONTIFICO
                </vs-button>
            </div>
        </div>
    </vs-popup>
</template>

<script>
import { consultarSistemasContables } from '@/mixins/ContificoActivoMixin';

// Pregunta, al entrar a Cobranzas, si se trabaja con Perseo (pantalla de siempre, sin cambios) o con Contifico (pantalla propia).
// Segun el sistema contable del periodo: con Perseo y Contifico pregunta; con uno solo va directo a ese sistema.
export default {
    name: 'SeleccionarSistemaCobranzaModal',
    props: {
        visible: { type: Boolean, default: false },
        periodoId: { type: [Number, String], default: null }
    },
    data() {
        return { preguntar: false };
    },
    computed: {
        activo: {
            get() { return this.visible && this.preguntar; },
            set(valor) { this.$emit('update:visible', valor); }
        }
    },
    watch: {
        visible: {
            immediate: true,
            handler(abierto) {
                if (!abierto) { this.preguntar = false; return; }
                const periodo = this.periodoId || localStorage.getItem('id_periodo_selected');
                consultarSistemasContables(this.$http, this.$server_url, periodo).then(sistemas => {
                    if (!this.visible) return; // se cerro mientras consultaba
                    if (sistemas.perseo && sistemas.contifico) {
                        this.preguntar = true; // el periodo tiene los dos: se pregunta
                    } else {
                        // el periodo tiene uno solo: se va directo a ese sistema, sin preguntar
                        this.$emit('seleccionar', sistemas.contifico ? 'contifico' : 'perseo');
                    }
                });
            }
        }
    }
};
</script>
