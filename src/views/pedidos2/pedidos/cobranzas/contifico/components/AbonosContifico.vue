<template>
<!-- Equivale a components/notasAbonoNuevo.vue de Perseo: lista de abonos del cliente (contenido del popup «Ver Abonos») -->
<div class="cc-abonos">
    <div v-if="abonos.length === 0" class="cc-vacio">Todavía no hay abonos de Contífico para este cliente en el período.</div>
    <div v-else class="cc-tabla-wrap">
        <table class="cc-tabla">
            <thead>
                <tr><th>Fecha</th><th>Tipo</th><th>Documento</th><th>Cuenta</th><th class="r">Valor</th><th>Estado</th><th>Acciones</th></tr>
            </thead>
            <tbody>
                <tr v-for="a in abonos" :key="a.abono_id">
                    <td>{{ (a.abono_fecha || '').substr(0, 10) }}</td>
                    <td>{{ nombreTipoAbono(a.abono_tipo) }}</td>
                    <td class="cc-mono">{{ a.abono_documento }}</td>
                    <td>{{ a.cue_pag_nombre }}</td>
                    <td class="r"><b>$ {{ fmt(a.abono_notas) }}</b></td>
                    <td>
                        <span v-if="Number(a.abono_estado) === 1" class="cc-pill cc-pill-muted">Anulado</span>
                        <span v-else class="cc-pill" :class="estadoEnvioClase(a.estadoContifico)">{{ estadoEnvioTexto(a.estadoContifico) }}</span>
                    </td>
                    <td>
                        <div class="cc-acciones-fila">
                            <button type="button" v-if="puedeEnviar(a)" class="cc-btn cc-btn-sm cc-btn-ok" @click="enviarAbono(a)" :disabled="enviandoId === a.abono_id">
                                <i class="fas fa-paper-plane"></i> {{ Number(a.estadoContifico) === 2 ? 'Reenviar' : 'Enviar a Contífico' }}
                            </button>
                            <button type="button" v-if="puedeAnular(a)" class="cc-btn cc-btn-sm cc-btn-peligro-borde" @click="confirmarAnular(a)">
                                <i class="fas fa-ban"></i> Anular
                            </button>
                            <button type="button" class="cc-btn cc-btn-sm cc-btn-borde" @click="verCobros(a)">
                                <i class="fas fa-eye"></i> Detalle
                            </button>
                        </div>
                    </td>
                </tr>
            </tbody>
        </table>
    </div>
    <div class="cc-nota mt-3">
        <i class="fas fa-info-circle"></i>
        Un abono enviado a Contífico no se puede editar, anular ni eliminar desde la plataforma (Contífico no permite borrar cobros por API).
    </div>

    <vs-popup title="Detalle del envío a Contífico" :active.sync="popupCobros" class="cc-popup">
        <div v-if="abonoDetalle">
            <p class="mb-3">
                Abono <b class="cc-mono">{{ abonoDetalle.abono_documento }}</b> ·
                <span class="cc-pill" :class="estadoEnvioClase(abonoDetalle.estadoContifico)">{{ estadoEnvioTexto(abonoDetalle.estadoContifico) }}</span>
                <span v-if="abonoDetalle.fecha_envio_contifico" class="cc-muted"> · {{ abonoDetalle.fecha_envio_contifico }}</span>
            </p>
            <div v-if="cobrosDetalle.length === 0" class="cc-vacio">Todavía no se ha enviado ningún cobro.</div>
            <table v-else class="cc-tabla">
                <thead><tr><th>Pre-factura</th><th>Forma</th><th class="r">Monto</th><th>Resultado</th></tr></thead>
                <tbody>
                    <tr v-for="c in cobrosDetalle" :key="c.ven_codigo">
                        <td class="cc-mono">{{ c.ven_codigo }}</td>
                        <td>{{ c.forma }}</td>
                        <td class="r">$ {{ fmt(c.monto) }}</td>
                        <td>
                            <span class="cc-pill" :class="resultadoCobroClase(c.estado)">{{ c.estado }}</span>
                            <div class="cc-muted" v-if="c.mensaje">{{ c.mensaje }}</div>
                            <div class="cc-muted" v-else-if="c.cobro_id">Cobro {{ c.cobro_id }}</div>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    </vs-popup>
</div>
</template>

<script>
import cobranzasContificoMixin from '../cobranzasContificoMixin'

export default {
    name: 'AbonosContifico',
    mixins: [cobranzasContificoMixin],
    props: {
        empresa: { type: Object, required: true },
        abonos: { type: Array, default: () => [] }
    },
    data() {
        return { enviandoId: null, popupCobros: false, abonoDetalle: null, cobrosDetalle: [] }
    },
    methods: {
        puedeEnviar(a) {
            return Number(a.abono_estado) === 0 && [0, 2].includes(Number(a.estadoContifico));
        },
        // Solo se anula un abono que todavía no se envió (los cobros enviados no se pueden borrar por API)
        puedeAnular(a) {
            return Number(a.abono_estado) === 0 && Number(a.estadoContifico) === 0;
        },
        confirmarAnular(a) {
            this.$vs.dialog({
                type: 'confirm', color: 'danger', title: 'Anular abono',
                text: 'Se anulará el abono ' + a.abono_documento + ' y se devolverá lo abonado a sus pre-facturas. ¿Desea continuar?',
                acceptText: 'Anular', cancelText: 'Cancelar',
                accept: () => this.anularAbono(a)
            });
        },
        anularAbono(a) {
            const me = this;
            me.$vs.loading();
            me.$http.post(me.$server_url + 'anularAbono', { abono_id: a.abono_id, usuario: me.usuarioId() })
                .then(() => me.notificar('Abono anulado.', 'success', 'icon-check'))
                .catch(err => me.notificar(me.mensajeError(err, 'No se pudo anular el abono.'), 'danger'))
                .then(() => { me.$vs.loading.close(); me.$emit('actualizar'); });
        },
        enviarAbono(a) {
            const me = this;
            me.enviandoId = a.abono_id; me.$vs.loading();
            me.$http.post(me.urlContifico('abonos/' + a.abono_id + '/enviar'), { user_id: me.usuarioId() })
                .then(res => me.notificar(res.data.message, 'success', 'icon-check'))
                .catch(err => me.notificar(me.mensajeError(err, 'No se pudo enviar el abono a Contífico.'), 'danger'))
                .then(() => { me.enviandoId = null; me.$vs.loading.close(); me.$emit('actualizar'); });
        },
        verCobros(a) {
            const me = this;
            me.$http.get(me.urlContifico('abonos/' + a.abono_id + '/estado')).then(res => {
                me.abonoDetalle = Object.assign({}, a, res.data.data);
                me.cobrosDetalle = res.data.data.cobros || [];
                me.popupCobros = true;
            }).catch(err => me.notificar(me.mensajeError(err, 'No se pudo leer el estado del abono.'), 'danger'));
        }
    }
}
</script>
