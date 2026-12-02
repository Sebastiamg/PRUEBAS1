<template>
    <vs-popup
        class="popup-enviar-contifico-tipo"
        :title="'Enviar a Contifico: ' + (venta ? venta.ven_codigo : '')"
        :active.sync="activo"
        @close="cerrar"
    >
        <div v-if="activo && venta">
            <p class="ect-pregunta">¿Cómo desea enviar este documento a Contifico?</p>

            <div class="ect-opciones">
                <div
                    class="ect-opcion"
                    :class="{ 'ect-opcion-activa ect-egr': tipo === 'EGR' }"
                    @click="tipo = 'EGR'"
                >
                    <i class="fas fa-sign-out-alt ect-icono"></i>
                    <div class="ect-titulo">Egreso</div>
                    <div class="ect-texto">
                        Movimiento de inventario de egreso. Descuenta el stock en Contifico y
                        queda registrado en Movimientos No Operativos. No lleva cliente.
                    </div>
                </div>

                <div
                    class="ect-opcion"
                    :class="{ 'ect-opcion-activa ect-pre': tipo === 'PRE' }"
                    @click="tipo = 'PRE'"
                >
                    <i class="fas fa-file-invoice-dollar ect-icono"></i>
                    <div class="ect-titulo">Proforma / Pre-factura</div>
                    <div class="ect-texto">
                        Documento PRE con el cliente y los valores de la venta.
                        Valida que el cliente exista en Contifico.
                    </div>
                </div>
            </div>

            <div class="ect-aviso">
                <i class="fas fa-exclamation-triangle mr-1"></i>
                Se crea el documento en Contifico y no se puede deshacer desde aquí.
            </div>

            <div class="flex justify-center gap-4 mt-5">
                <vs-button color="success" icon="send" icon-pack="material-icons" :disabled="!tipo || enviando" @click="enviar">
                    Enviar
                </vs-button>
                <vs-button color="danger" type="border" icon="close" icon-pack="material-icons" :disabled="enviando" @click="cerrar">
                    Cancelar
                </vs-button>
            </div>
        </div>
    </vs-popup>
</template>

<script>
// Elige como enviar a Contifico un acta / nota de venta guardada (estadoContifico = 0): como EGRESO o como PROFORMA/PRE-FACTURA.
// Hace el POST api/contifico/empresas/{empresa}/ventas/{ven_codigo}/enviar con {tipo_envio} y avisa con 'enviado' al terminar bien.
export default {
    name: 'EnviarContificoTipoModal',
    props: {
        visible: { type: Boolean, default: false },
        venta: { type: Object, default: null }
    },
    data() {
        return { tipo: null, enviando: false };
    },
    computed: {
        activo: {
            get() { return this.visible; },
            set(valor) { this.$emit('update:visible', valor); }
        }
    },
    watch: {
        visible(valor) {
            if (valor) { this.tipo = null; this.enviando = false; }
        }
    },
    methods: {
        cerrar() {
            if (this.enviando) { return; }
            this.$emit('update:visible', false);
        },
        enviar() {
            let me = this;
            if (!me.tipo || !me.venta) { return; }
            me.enviando = true;
            // Usuario logueado: en Egreso firma el movimiento no operativo (MENO-...-<iniciales>-...)
            let usuario = null;
            try { usuario = JSON.parse(localStorage.getItem('usuario')); } catch (e) { usuario = null; }
            me.$vs.loading({ text: 'Enviando a Contifico...' });
            me.$http.post(
                me.$server_url + 'api/contifico/empresas/' + me.venta.id_empresa + '/ventas/' + encodeURIComponent(me.venta.ven_codigo) + '/enviar',
                { tipo_envio: me.tipo, user_id: usuario ? usuario.idusuario : null }
            )
                .then(res => {
                    me.$vs.loading.close();
                    me.enviando = false;
                    if (res.data.status === 200) {
                        me.$vs.notify({ title: 'Éxito', text: res.data.message || 'Enviado a Contifico', color: 'success', iconPack: 'feather', icon: 'icon-check', time: 6000 });
                        me.$emit('update:visible', false);
                        me.$emit('enviado', res.data);
                    } else {
                        me.$vs.notify({ title: 'Error', text: res.data.message || 'No se pudo enviar a Contifico', color: 'danger', iconPack: 'feather', icon: 'icon-alert-circle', time: 8000 });
                    }
                })
                .catch(err => {
                    me.$vs.loading.close();
                    me.enviando = false;
                    const data = err.response && err.response.data;
                    me.$vs.notify({ title: 'Error', text: (data && data.message) ? data.message : 'Error al enviar a Contifico', color: 'danger', iconPack: 'feather', icon: 'icon-alert-circle', time: 15000 });
                });
        }
    }
};
</script>

<style scoped>
.ect-pregunta { text-align: center; font-size: 1.05rem; margin-bottom: 18px; }
.ect-opciones { display: flex; gap: 16px; flex-wrap: wrap; justify-content: center; }
.ect-opcion {
    flex: 1 1 220px; max-width: 280px; cursor: pointer; text-align: center;
    border: 2px solid #e5e7eb; border-radius: 10px; padding: 18px 14px; background: #fff;
    transition: border-color .15s, box-shadow .15s, transform .15s;
}
.ect-opcion:hover { border-color: #b9b4f5; transform: translateY(-1px); }
.ect-opcion-activa { box-shadow: 0 4px 14px rgba(0, 0, 0, .12); }
.ect-opcion-activa.ect-egr { border-color: #ff9f43; background: #fff8f0; }
.ect-opcion-activa.ect-pre { border-color: #7367f0; background: #f6f5ff; }
.ect-icono { font-size: 28px; margin-bottom: 8px; color: #6b7280; }
.ect-egr.ect-opcion-activa .ect-icono { color: #ff9f43; }
.ect-pre.ect-opcion-activa .ect-icono { color: #7367f0; }
.ect-titulo { font-weight: 700; font-size: 1.05rem; margin-bottom: 6px; }
.ect-texto { font-size: .85rem; color: #6b7280; line-height: 1.35; }
.ect-aviso {
    margin-top: 16px; padding: 8px 12px; border-radius: 6px; font-size: .85rem;
    background: #fff7e6; color: #b45309; text-align: center;
}
</style>
