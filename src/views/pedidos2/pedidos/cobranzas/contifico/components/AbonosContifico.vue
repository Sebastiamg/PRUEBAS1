<template>
<!-- Equivale a components/notasAbonoNuevo.vue de Perseo: lista de abonos del cliente (contenido del popup «Ver Abonos») -->
<div class="cc-abonos">
    <div v-if="abonos.length === 0" class="cc-vacio">Todavía no hay cobros de Contífico para este cliente en el período.</div>
    <div v-else class="cc-tabla-wrap">
        <table class="cc-tabla">
            <thead>
                <tr><th>Fecha</th><th>Tipo</th><th>Comprobante</th><th>Cuenta</th><th class="r">Valor</th><th>Estado</th><th>Acciones</th></tr>
            </thead>
            <tbody>
                <tr v-for="a in abonos" :key="a.abono_id">
                    <td>{{ (a.abono_fecha || '').substr(0, 10) }}</td>
                    <td>{{ nombreTipoAbono(a.abono_tipo) }}</td>
                    <td class="cc-mono">{{ comprobanteDe(a) }}</td>
                    <td>{{ cuentaDe(a) }}</td>
                    <td class="r"><b>$ {{ fmt(a.abono_notas) }}</b></td>
                    <td>
                        <span v-if="Number(a.abono_estado) === 1" class="cc-pill cc-pill-muted">Anulado</span>
                        <span v-else class="cc-pill" :class="estadoEnvioClase(a.estadoContifico)">{{ estadoEnvioTexto(a.estadoContifico) }}</span>
                    </td>
                    <td>
                        <div class="cc-acciones-fila">
                            <button type="button" v-if="cobroEnPlataforma && puedeEnviar(a)" class="cc-btn cc-btn-sm cc-btn-ok" @click="enviarAbono(a)" :disabled="enviandoId === a.abono_id">
                                <i class="fas fa-paper-plane"></i> {{ Number(a.estadoContifico) === 2 ? 'Reenviar' : 'Enviar a Contífico' }}
                            </button>
                            <button type="button" v-if="cobroEnPlataforma && puedeAnular(a)" class="cc-btn cc-btn-sm cc-btn-peligro-borde" @click="confirmarAnular(a)">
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
        <span v-if="!cobroEnPlataforma">Los cobros los registra el facturador en Contífico sobre la factura; aquí solo se consultan. Si un cobro se borra en Contífico, la siguiente actualización lo anula en la plataforma.</span>
        <span v-else>Un abono enviado a Contífico no se puede editar, anular ni eliminar desde la plataforma (Contífico no permite borrar cobros por API).</span>
    </div>

    <!-- Detalle de un cobro importado de Contífico: los documentos (facturas) que cubre -->
    <vs-popup title="Detalle del cobro de Contífico" :active.sync="popupImportado" class="cc-popup cc-popup-medio">
        <div v-if="abonoDetalle">
            <p class="mb-3">
                Comprobante <b class="cc-mono">{{ comprobanteDe(abonoDetalle) }}</b> ·
                <span class="cc-pill cc-pill-violeta">{{ nombreTipoAbono(abonoDetalle.abono_tipo) }}</span>
                <span class="cc-muted"> · {{ (abonoDetalle.abono_fecha || '').substr(0, 10) }}</span>
            </p>
            <p class="mb-3"><span class="cc-etq">ID del cobro</span> <b class="cc-mono">{{ abonoDetalle.contifico_transaccion_id || '—' }}</b></p>
            <table class="cc-tabla">
                <thead><tr><th>Venta</th><th>Factura</th><th class="r">Cobrado en Contífico</th><th class="r">Aplicado a la venta</th><th>Observación</th></tr></thead>
                <tbody>
                    <tr v-for="(d, i) in documentosImportado" :key="i">
                        <td class="cc-nowrap"><b class="cc-mono" v-if="d.ven_codigo">{{ d.ven_codigo }}</b><span v-else class="cc-pill cc-pill-warn">Sin venta enlazada</span></td>
                        <td class="cc-mono cc-nowrap">{{ d.factura_documento || '' }}</td>
                        <td class="r">$ {{ fmt(d.valor_pago) }}</td>
                        <td class="r">$ {{ fmt(d.abono_manual) }}</td>
                        <td>
                            <span v-if="d.ven_codigo && Number(d.abono_manual) + 0.005 < Number(d.valor_pago)" class="cc-pill cc-pill-warn">{{ Number(d.abono_manual) <= 0 ? 'La venta ya estaba pagada en la plataforma' : 'Solo se aplicó el saldo de la venta' }}</span>
                        </td>
                    </tr>
                </tbody>
            </table>
            <div class="cc-nota mt-3" v-if="documentosImportado.some(d => !d.ven_codigo)">
                Hay facturas de este cobro que todavía no están enlazadas a una venta de la plataforma; cuando se enlacen y se actualice, se sumarán a este cobro.
            </div>
        </div>
    </vs-popup>

    <vs-popup title="Detalle del envío a Contífico" :active.sync="popupCobros" class="cc-popup cc-popup-medio">
        <div v-if="abonoDetalle">
            <p class="mb-3">
                Abono <b class="cc-mono">{{ abonoDetalle.abono_documento }}</b> ·
                <span class="cc-pill" :class="estadoEnvioClase(abonoDetalle.estadoContifico)">{{ estadoEnvioTexto(abonoDetalle.estadoContifico) }}</span>
                <span v-if="abonoDetalle.fecha_envio_contifico" class="cc-muted"> · {{ abonoDetalle.fecha_envio_contifico }}</span>
            </p>
            <div v-if="cobrosDetalle.length === 0" class="cc-vacio">Todavía no se ha enviado ningún cobro.</div>
            <table v-else class="cc-tabla">
                <thead><tr><th>Pre-factura</th><th>Forma</th><th class="r">Monto</th><th>Resultado</th><th>ID del cobro</th></tr></thead>
                <tbody>
                    <tr v-for="c in cobrosDetalle" :key="c.ven_codigo">
                        <td class="cc-mono cc-nowrap">{{ c.ven_codigo }}</td>
                        <td>{{ c.forma }}</td>
                        <td class="r">$ {{ fmt(c.monto) }}</td>
                        <td>
                            <span class="cc-pill" :class="resultadoCobroClase(c.estado)">{{ c.estado }}</span>
                            <div class="cc-muted" v-if="c.mensaje">{{ c.mensaje }}</div>
                        </td>
                        <td class="cc-mono cc-nowrap">{{ c.cobro_id || '—' }}</td>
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
        return { enviandoId: null, popupCobros: false, popupImportado: false, abonoDetalle: null, cobrosDetalle: [], documentosImportado: [] }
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
        // Un cobro con cheque de Contífico trae el comprobante genérico «CHEQUE»: se muestra con el número del cheque
        comprobanteDe(a) {
            const doc = a.abono_documento || '';
            return Number(a.abono_tipo) === 2 && a.abono_cheque_numero && doc.toUpperCase() === 'CHEQUE' ? 'CHEQUE N° ' + a.abono_cheque_numero : doc;
        },
        // Contífico no devuelve la cuenta de un cobro (cuenta_id llega vacío): se muestra la caja cuando la forma de cobro es CAJA o CAJACHEQUE
        cuentaDe(a) {
            if (a.cue_pag_nombre) return a.cue_pag_nombre;
            if (Number(a.estadoContifico) !== 4) return '';
            return /\((CAJA|CAJACHEQUE)\)/.test(a.abono_concepto || '') ? 'Caja (Contífico)' : 'Contífico';
        },
        verCobros(a) {
            const me = this;
            // Cobro importado de Contífico: el detalle ya viene en abono_ventas (un elemento por factura)
            if (Number(a.estadoContifico) === 4) {
                let docs = [];
                try { docs = JSON.parse(a.abono_ventas) || []; } catch (e) { docs = []; }
                me.abonoDetalle = a;
                me.documentosImportado = docs;
                me.popupImportado = true;
                return;
            }
            me.$http.get(me.urlContifico('abonos/' + a.abono_id + '/estado')).then(res => {
                me.abonoDetalle = Object.assign({}, a, res.data.data);
                me.cobrosDetalle = res.data.data.cobros || [];
                me.popupCobros = true;
            }).catch(err => me.notificar(me.mensajeError(err, 'No se pudo leer el estado del abono.'), 'danger'));
        }
    }
}
</script>
