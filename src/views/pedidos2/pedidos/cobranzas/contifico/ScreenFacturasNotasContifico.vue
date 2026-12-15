<template>
<!-- Equivale a cobranzas/screenFacturasNotas.vue de Perseo: nombre del cliente, indicadores, cobros y panel de resumen. Solo lectura: las facturas y sus cobros se registran en Contífico -->
<div class="cc-resumen">
    <!-- Nombre del cliente -->
    <div class="cc-cliente-titulo">
        <h3>{{ cliente.razon_social }}</h3>
        <div v-if="rucs.length > 1" class="cc-selector-ruc">
            <label class="cc-label">Identificación de los documentos</label>
            <v-select :options="rucs" :value="ruc" :clearable="false" @input="v => $emit('cambio-ruc', v)" class="cc-vselect" />
        </div>
    </div>

    <!-- Indicadores -->
    <div class="cc-kpis">
        <div class="cc-kpi cc-kpi-morado">
            <span class="cc-kpi-t">{{ cobroEnPlataforma ? 'Total pre-facturas' : 'Facturado' }}</span>
            <b>$ {{ fmt(cobroEnPlataforma ? totalDocs : totalFacturado) }}</b>
            <small>{{ cobroEnPlataforma ? docsPre.length + ' doc.' : docsConFactura.length + ' factura(s) de ' + docsPre.length + ' pre-factura(s)' }}</small>
        </div>
        <div class="cc-kpi cc-kpi-naranja">
            <span class="cc-kpi-t">{{ cobroEnPlataforma ? 'Gestionado' : 'Cobrado en Contífico' }}</span>
            <b>$ {{ fmt(cobroEnPlataforma ? totalAbonado : totalCobrado) }}</b>
            <small>{{ cobroEnPlataforma ? 'Abonos y cheques' : 'Según las facturas' }}</small>
        </div>
        <div class="cc-kpi cc-kpi-azul">
            <span class="cc-kpi-t">Saldo pendiente</span>
            <b>$ {{ fmt(cobroEnPlataforma ? saldoPendiente : saldoFacturas) }}</b>
            <small>Por cobrar</small>
        </div>
        <div class="cc-kpi cc-kpi-verde">
            <span class="cc-kpi-t">Avance</span>
            <b>{{ avanceMostrado.toFixed(1) }}%</b>
            <div class="cc-barra"><div class="cc-barra-relleno" :style="{ width: Math.min(avanceMostrado, 100) + '%' }"></div></div>
        </div>
    </div>

    <!-- Acciones -->
    <div class="cc-barra-acciones">
        <button v-if="cobroEnPlataforma" type="button" class="cc-btn cc-btn-ok" @click="abrirAbono"><i class="fas fa-plus"></i> Nuevo Abono</button>
        <button type="button" class="cc-btn cc-btn-borde" @click="popupAbonos = true" :disabled="abonosActivos.length === 0">
            <i class="fas fa-list"></i> {{ cobroEnPlataforma ? 'Ver Abonos' : 'Ver Cobros' }} ({{ abonosActivos.length }})
        </button>
        <button v-if="!cobroEnPlataforma" type="button" class="cc-btn cc-btn-borde" @click="$emit('sincronizar')" :disabled="sincronizando">
            <i class="fas fa-sync" :class="{ 'fa-spin': sincronizando }"></i> {{ sincronizando ? 'Consultando Contífico…' : 'Actualizar desde Contífico' }}
        </button>
    </div>


    <!-- Resumen (equivale al panel «Notas» de Perseo) -->
    <div class="cc-card cc-panel-resumen">
        <div class="cc-card-titulo">Pre-facturas y facturas</div>
        <div class="cc-contadores" v-if="cobroEnPlataforma">
            <div class="cc-contador"><span>Pre-facturas</span><b>{{ docsPre.length }}</b><em>$ {{ fmt(totalDocs) }}</em></div>
            <div class="cc-contador"><span>Abonos</span><b>{{ abonosActivos.length }}</b><em>$ {{ fmt(totalAbonosActivos) }}</em></div>
            <div class="cc-contador"><span>Enviados</span><b>{{ abonosEnviados }}</b><em>a Contífico</em></div>
            <div class="cc-contador"><span>Pendientes</span><b>{{ abonosPendientes }}</b><em>de envío</em></div>
            <div class="cc-contador cc-contador-saldo"><span>Saldo</span><b>$ {{ fmt(saldoPendiente) }}</b></div>
        </div>
        <div class="cc-contadores" v-else>
            <div class="cc-contador"><span>Pre-facturas</span><b>{{ docsPre.length }}</b><em>$ {{ fmt(totalDocs) }}</em></div>
            <div class="cc-contador"><span>Con factura</span><b>{{ docsConFactura.length }}</b><em>$ {{ fmt(totalFacturado) }}</em></div>
            <div class="cc-contador"><span>Sin factura</span><b>{{ docsSinFactura.length }}</b><em>por facturar</em></div>
            <div class="cc-contador"><span>Cobros</span><b>{{ abonosActivos.length }}</b><em>$ {{ fmt(totalAbonosActivos) }}</em></div>
            <div class="cc-contador cc-contador-saldo"><span>Saldo facturas</span><b>$ {{ fmt(saldoFacturas) }}</b></div>
        </div>
        <div class="text-center mt-3">
            <button type="button" class="cc-btn cc-btn-borde" @click="popupDetalles = true"><i class="fas fa-eye"></i> Ver Detalles</button>
        </div>
    </div>

    <!-- Popup: Abono -->
    <vs-popup v-if="popupAbono" title="Abono" :active.sync="popupAbono" class="cc-popup cc-popup-ancho">
        <div class="cc-popup-cabecera">
            <div>
                <div class="cc-popup-titulo">Abono a pre-facturas</div>
                <div class="cc-muted">Distribuye el valor entre las pre-facturas y valida que cuadre exacto.</div>
            </div>
            <div class="cc-chips-kpi">
                <div class="cc-kpi-mini"><span>Valor abono</span><b>$ {{ fmt(abono.valor) }}</b></div>
                <div class="cc-kpi-mini"><span>Distribuido</span><b>$ {{ fmt(totalDistribuido) }}</b></div>
                <div class="cc-kpi-mini" :class="{ 'cc-kpi-mini-alerta': Math.abs(saldoPorDistribuir) > 0.005 }"><span>Saldo</span><b>$ {{ fmt(saldoPorDistribuir) }}</b></div>
            </div>
        </div>
        <div class="cc-etiquetas">
            <span class="cc-etiqueta cc-etiqueta-activa">Destino: Pre-facturas</span>
            <span class="cc-etiqueta">Concepto automático</span>
            <span class="cc-etiqueta">Validación: suma exacta</span>
        </div>

        <div class="cc-form-grid">
            <div>
                <label class="cc-label">Fecha *</label>
                <vs-input class="w-full" type="date" v-model="abono.fecha" />
            </div>
            <div>
                <label class="cc-label">Cuenta *</label>
                <v-select :options="cuentasPago" :reduce="c => c.cue_pag_codigo" label="cue_pag_nombre" v-model="abono.cuenta" placeholder="--Seleccione--" class="cc-vselect" />
                <small v-if="abono.cuenta && !cuentaMapeada(abono.cuenta)" class="cc-error">
                    Esta cuenta no tiene cuenta bancaria de Contífico asociada (pestaña «Cuentas de banco»). No se podrá enviar.
                </small>
            </div>
            <div>
                <label class="cc-label">Tipo</label>
                <div class="cc-radios">
                    <label><input type="radio" :value="0" v-model="abono.tipo" /> Depósito</label>
                    <label><input type="radio" :value="1" v-model="abono.tipo" /> Transferencia</label>
                </div>
            </div>
            <div>
                <label class="cc-label">Documento abono # *</label>
                <vs-input class="w-full" :placeholder="abono.tipo === 0 ? 'Número de depósito' : 'Número de transferencia'" v-model="abono.documento" maxlength="100" />
            </div>
            <div>
                <label class="cc-label">Valor a distribuir *</label>
                <vs-input class="w-full" type="number" placeholder="Valor máximo a repartir" v-model="abono.valor" @input="alCambiarValor" />
            </div>
            <div>
                <label class="cc-label">Destino</label>
                <div class="cc-destino"><i class="fas fa-file-invoice-dollar"></i> Pre-facturas de Contífico</div>
            </div>
        </div>

        <div class="cc-card cc-card-flat mt-4">
            <div class="cc-card-titulo">Distribución por documento</div>
            <div v-if="filas.length === 0" class="cc-vacio">No hay pre-facturas con saldo para distribuir.</div>
            <div v-else class="cc-tabla-wrap">
                <table class="cc-tabla">
                    <thead><tr><th>Documento</th><th class="r">Valor</th><th class="r">Ya abonado</th><th class="r">Disponible</th><th class="r" style="width:170px;">Abono</th></tr></thead>
                    <tbody>
                        <tr v-for="f in filas" :key="f.ven_codigo">
                            <td><b class="cc-mono">{{ f.ven_codigo }}</b><div class="cc-muted">{{ numeroPre(f.contifico_documento) }}</div></td>
                            <td class="r">$ {{ fmt(f.ven_valor) }}</td>
                            <td class="r">$ {{ fmt(f.ven_valor_abono) }}</td>
                            <td class="r">$ {{ fmt(f.saldo) }}</td>
                            <td class="r">
                                <div class="cc-monto">
                                    <input class="cc-input-monto" type="number" min="0" step="0.01" :max="f.saldo" v-model="f.abono" @input="alEditarFila(f)" />
                                    <button type="button" class="cc-btn-saldo" title="Llenar con el saldo del documento o lo que quede por distribuir" @click="llenarSaldo(f)">Saldo</button>
                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <div class="cc-pie-tabla">
                <span>Total distribuido: <b>$ {{ fmt(totalDistribuido) }}</b></span>
                <span>Saldo pendiente: <b>$ {{ fmt(saldoPorDistribuir) }}</b></span>
            </div>
        </div>

        <div class="cc-enviar" :class="{ activo: abono.enviar }">
            <vs-checkbox v-model="abono.enviar" color="success">Enviar a Contífico al guardar</vs-checkbox>
            <span class="cc-muted">Se registra un cobro en cada pre-factura abonada. Si queda pendiente, puede enviarlo después desde «Ver Abonos».</span>
        </div>

        <div class="cc-pie-popup">
            <button type="button" class="cc-btn cc-btn-ok" @click="guardarAbono" :disabled="guardando">
                <i class="fas fa-check"></i> {{ abono.enviar ? 'Guardar y enviar a Contífico' : 'Guardar sin enviar' }}
            </button>
            <button type="button" class="cc-btn cc-btn-peligro-borde" @click="popupAbono = false">Cancelar</button>
        </div>
    </vs-popup>

    <!-- Popup: Ver Abonos -->
    <vs-popup fullscreen v-if="popupAbonos" title="Abonos" :active.sync="popupAbonos" class="cc-popup">
        <abonos-contifico :empresa="empresa" :abonos="abonosContifico" @actualizar="$emit('actualizar')" />
    </vs-popup>

    <!-- Popup: Ver Detalles -->
    <vs-popup fullscreen v-if="popupDetalles && !cobroEnPlataforma" title="Pre-facturas y facturas" :active.sync="popupDetalles" class="cc-popup">
        <div class="cc-tabla-wrap">
            <table class="cc-tabla">
                <thead><tr><th>Venta</th><th>Pre-factura</th><th>Factura</th><th>Estado factura</th><th class="r">Total factura</th><th class="r">Cobrado</th><th class="r">Saldo</th><th class="r">Abonado en plataforma</th><th>Actualizado</th></tr></thead>
                <tbody>
                    <tr v-for="d in docsPre" :key="d.ven_codigo">
                        <td><b class="cc-mono">{{ d.ven_codigo }}</b><div class="cc-muted">{{ (d.ven_fecha || '').substr(0, 10) }} · $ {{ fmt(d.ven_valor) }}</div></td>
                        <td class="cc-mono">{{ numeroPre(d.contifico_documento) }}</td>
                        <td class="cc-mono">{{ d.contifico_factura_id ? d.contifico_factura_documento : '' }}<span v-if="!d.contifico_factura_id" class="cc-pill cc-pill-muted">Sin factura</span></td>
                        <td><span v-if="d.contifico_factura_id" class="cc-pill" :class="claseEstadoFactura(d)">{{ textoEstadoFactura(d) }}</span></td>
                        <td class="r">{{ facturaVigente(d) ? '$ ' + fmt(d.contifico_factura_total) : '' }}</td>
                        <td class="r">{{ facturaVigente(d) ? '$ ' + fmt(cobradoDe(d)) : '' }}</td>
                        <td class="r"><b>{{ facturaVigente(d) ? '$ ' + fmt(d.contifico_factura_saldo) : '' }}</b></td>
                        <td class="r">
                            $ {{ fmt(d.ven_valor_abono) }}
                            <div v-if="facturaVigente(d) && Math.abs(cobradoDe(d) - (parseFloat(d.ven_valor_abono) || 0)) > 0.015" class="cc-muted" title="El cobrado en Contífico y lo abonado en la plataforma no coinciden: puede haber abonos anteriores sobre la pre-factura o un cobro por copiar.">
                                <span class="cc-pill cc-pill-warn">Difiere</span>
                            </div>
                        </td>
                        <td class="cc-muted">{{ d.contifico_sync_fecha || '' }}</td>
                    </tr>
                </tbody>
            </table>
        </div>
    </vs-popup>
    <vs-popup fullscreen v-if="popupDetalles && cobroEnPlataforma" title="Pre-facturas" :active.sync="popupDetalles" class="cc-popup">
        <div class="cc-tabla-wrap">
            <table class="cc-tabla">
                <thead><tr><th>Documento</th><th>Contífico</th><th>Fecha</th><th class="r">Valor</th><th class="r">Abonado</th><th class="r">Saldo</th><th>Estado</th></tr></thead>
                <tbody>
                    <tr v-for="d in docsPre" :key="d.ven_codigo">
                        <td><b class="cc-mono">{{ d.ven_codigo }}</b></td>
                        <td class="cc-mono">{{ numeroPre(d.contifico_documento) }}</td>
                        <td>{{ (d.ven_fecha || '').substr(0, 10) }}</td>
                        <td class="r">$ {{ fmt(d.ven_valor) }}</td>
                        <td class="r">$ {{ fmt(d.ven_valor_abono) }}</td>
                        <td class="r"><b>$ {{ fmt(saldoDe(d)) }}</b></td>
                        <td><span class="cc-pill" :class="saldoDe(d) > 0.005 ? 'cc-pill-warn' : 'cc-pill-ok'">{{ saldoDe(d) > 0.005 ? 'Con saldo' : 'Cobrada' }}</span></td>
                    </tr>
                </tbody>
            </table>
        </div>
    </vs-popup>
</div>
</template>

<script>
import vSelect from 'vue-select'
import cobranzasContificoMixin from './cobranzasContificoMixin'
import AbonosContifico from './components/AbonosContifico.vue'

export default {
    name: 'ScreenFacturasNotasContifico',
    components: { 'v-select': vSelect, AbonosContifico },
    mixins: [cobranzasContificoMixin],
    props: {
        empresa: { type: Object, required: true },
        cliente: { type: Object, required: true },
        ruc: { type: String, default: '' },
        rucs: { type: Array, default: () => [] },
        docsPre: { type: Array, default: () => [] },      // todas las pre-facturas de Contífico del cliente (con y sin saldo)
        documentos: { type: Array, default: () => [] },   // las que tienen saldo
        abonosContifico: { type: Array, default: () => [] },
        noCobrables: { type: Number, default: 0 },
        sincronizando: { type: Boolean, default: false },
        periodoSelect: { type: [Object, String], default: () => ({}) }
    },
    data() {
        return {
            popupAbono: false, popupAbonos: false, popupDetalles: false, guardando: false,
            cuentasPago: [], mapeo: [], filas: [],
            abono: this.abonoVacio()
        }
    },
    computed: {
        periodoId() { return this.periodoSelect && this.periodoSelect.idperiodoescolar ? this.periodoSelect.idperiodoescolar : ''; },
        abonosActivos() { return this.abonosContifico.filter(a => Number(a.abono_estado) === 0); },
        totalDocs() { return this.docsPre.reduce((s, d) => s + (parseFloat(d.ven_valor) || 0), 0); },
        totalAbonado() { return this.docsPre.reduce((s, d) => s + (parseFloat(d.ven_valor_abono) || 0), 0); },
        saldoPendiente() { return Math.max(this.totalDocs - this.totalAbonado, 0); },
        avance() { return this.totalDocs > 0 ? (this.totalAbonado / this.totalDocs) * 100 : 0; },
        // Facturas de Contífico vigentes (no anuladas ni eliminadas) de las pre-facturas del cliente
        docsConFactura() { return this.docsPre.filter(d => this.facturaVigente(d)); },
        docsSinFactura() { return this.docsPre.filter(d => !this.facturaVigente(d)); },
        totalFacturado() { return this.docsConFactura.reduce((s, d) => s + (parseFloat(d.contifico_factura_total) || 0), 0); },
        saldoFacturas() { return this.docsConFactura.reduce((s, d) => s + (parseFloat(d.contifico_factura_saldo) || 0), 0); },
        totalCobrado() { return Math.max(this.totalFacturado - this.saldoFacturas, 0); },
        avanceMostrado() {
            if (this.cobroEnPlataforma) return this.avance;
            return this.totalFacturado > 0 ? (this.totalCobrado / this.totalFacturado) * 100 : 0;
        },
        totalAbonosActivos() { return this.abonosActivos.reduce((s, a) => s + (parseFloat(a.abono_notas) || 0), 0); },
        abonosEnviados() { return this.abonosActivos.filter(a => Number(a.estadoContifico) === 1).length; },
        abonosPendientes() { return this.abonosActivos.filter(a => [0, 2].includes(Number(a.estadoContifico))).length; },
        totalDistribuido() { return Math.round(this.filas.reduce((s, f) => s + (parseFloat(f.abono) || 0), 0) * 100) / 100; },
        saldoPorDistribuir() { return Math.round(((parseFloat(this.abono.valor) || 0) - this.totalDistribuido) * 100) / 100; }
    },
    created() {
        if (!this.cobroEnPlataforma) return; // las cuentas de pago solo hacen falta para el abono de la plataforma (oculto)
        this.$http.get(this.$server_url + 'GetCuentasAll').then(res => { this.cuentasPago = (res.data || []).filter(c => Number(c.cue_pag_estado) !== 1); });
    },
    methods: {
        abonoVacio() {
            const d = new Date();
            const f = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
            return { fecha: f, cuenta: null, tipo: 1, documento: '', valor: '', enviar: true };
        },
        // Igual que se ve en Contífico: «PRE 202611000019»
        numeroPre(numero) {
            const n = String(numero || '').trim();
            return n ? (/^PRE\b/i.test(n) ? n : 'PRE ' + n) : '';
        },
        // contifico_factura_estado: P pendiente | C cobrada | A anulada | E eliminada en Contífico
        facturaVigente(d) { return !!d.contifico_factura_id && ['A', 'E'].indexOf(d.contifico_factura_estado) === -1; },
        cobradoDe(d) { return Math.max((parseFloat(d.contifico_factura_total) || 0) - (parseFloat(d.contifico_factura_saldo) || 0), 0); },
        textoEstadoFactura(d) {
            if (d.contifico_factura_estado === 'A') return 'Anulada';
            if (d.contifico_factura_estado === 'E') return 'Eliminada';
            return (parseFloat(d.contifico_factura_saldo) || 0) <= 0.005 ? 'Cobrada' : 'Con saldo';
        },
        claseEstadoFactura(d) {
            if (d.contifico_factura_estado === 'A' || d.contifico_factura_estado === 'E') return 'cc-pill-err';
            return (parseFloat(d.contifico_factura_saldo) || 0) <= 0.005 ? 'cc-pill-ok' : 'cc-pill-warn';
        },
        saldoDe(d) { return Math.round(((parseFloat(d.ven_valor) || 0) - (parseFloat(d.ven_valor_abono) || 0)) * 100) / 100; },
        cuentaMapeada(cod) { return this.mapeo.some(m => Number(m.cue_pag_codigo) === Number(cod)); },

        abrirAbono() {
            const me = this;
            me.abono = me.abonoVacio();
            me.filas = me.documentos.map(d => ({
                ven_codigo: d.ven_codigo, contifico_documento: d.contifico_documento, ven_valor: d.ven_valor, ven_valor_abono: d.ven_valor_abono, saldo: d.saldo, abono: ''
            }));
            me.$http.get(me.urlContifico('cuentas-bancarias')).then(res => { me.mapeo = (res.data.data && res.data.data.mapeo) || []; }).catch(() => { me.mapeo = []; });
            me.popupAbono = true;
        },
        // «Valor a distribuir» es el límite del abono: lo que se reparte entre las pre-facturas no puede superarlo.
        // Lo que todavía se puede asignar a una fila = valor del abono - lo asignado a las demás filas (y nunca más que su disponible).
        restanteParaFila(f) {
            const otros = this.filas.filter(x => x !== f).reduce((s, x) => s + (parseFloat(x.abono) || 0), 0);
            return Math.max(Math.round(((parseFloat(this.abono.valor) || 0) - otros) * 100) / 100, 0);
        },
        formatearMonto(v) {
            return v > 0 ? (Math.round(v * 100) / 100).toFixed(2) : '';
        },
        // Al escribir en una fila: no se acepta pasar del disponible del documento ni del valor del abono
        alEditarFila(f) {
            const v = parseFloat(f.abono) || 0;
            if (v < 0) { f.abono = ''; return; }
            if (v <= 0) return;
            const valor = parseFloat(this.abono.valor) || 0;
            if (!(valor > 0)) {
                f.abono = '';
                this.notificar('Ingrese primero el valor a distribuir.', 'warning', 'icon-alert-triangle');
                return;
            }
            const restante = this.restanteParaFila(f);
            if (v > restante + 0.005) {
                f.abono = this.formatearMonto(Math.min(f.saldo, restante));
                this.notificar('Se supera el valor del abono ($ ' + this.fmt(valor) + '). Solo quedan $ ' + this.fmt(restante) + ' por distribuir.', 'warning', 'icon-alert-triangle');
            } else if (v > f.saldo + 0.005) {
                f.abono = this.formatearMonto(f.saldo);
                this.notificar('El abono de ' + f.ven_codigo + ' no puede superar su disponible ($ ' + this.fmt(f.saldo) + ').', 'warning', 'icon-alert-triangle');
            }
        },
        // «Saldo»: llena el saldo de la pre-factura o, si no alcanza, lo que quede por distribuir del valor del abono
        llenarSaldo(f) {
            if (!(parseFloat(this.abono.valor) > 0)) {
                this.notificar('Ingrese primero el valor a distribuir.', 'warning', 'icon-alert-triangle');
                return;
            }
            const restante = this.restanteParaFila(f);
            if (restante <= 0.005) {
                this.notificar('Ya distribuyó todo el valor del abono.', 'warning', 'icon-alert-triangle');
                return;
            }
            f.abono = this.formatearMonto(Math.min(f.saldo, restante));
        },
        // Si se baja el valor del abono por debajo de lo ya repartido, se avisa para que se ajuste la distribución
        alCambiarValor() {
            const valor = parseFloat(this.abono.valor) || 0;
            if (this.totalDistribuido > valor + 0.005) {
                this.notificar('El valor del abono ($ ' + this.fmt(valor) + ') es menor a lo ya distribuido ($ ' + this.fmt(this.totalDistribuido) + '). Ajuste la distribución.', 'warning', 'icon-alert-triangle');
            }
        },

        async guardarAbono() {
            const me = this, a = me.abono;
            const lineas = me.filas.map(f => ({ ven_codigo: f.ven_codigo, abono_manual: Math.round((parseFloat(f.abono) || 0) * 100) / 100 })).filter(l => l.abono_manual > 0);
            const errores = [];
            if (!(parseFloat(a.valor) > 0)) errores.push('Ingrese el valor a distribuir.');
            if (me.saldoPorDistribuir < -0.005) errores.push('La distribución supera el valor del abono.');
            else if (me.saldoPorDistribuir > 0.005) errores.push('Falta distribuir $ ' + me.fmt(me.saldoPorDistribuir) + ': la suma distribuida debe coincidir exactamente con el valor del abono.');
            me.filas.forEach(f => { if ((parseFloat(f.abono) || 0) > f.saldo + 0.005) errores.push('El abono de ' + f.ven_codigo + ' supera su disponible (' + me.fmt(f.saldo) + ').'); });
            if (!a.cuenta) errores.push('Seleccione la cuenta.');
            if (!a.fecha) errores.push('Ingrese la fecha.');
            if (!String(a.documento).trim()) errores.push('Ingrese el número de documento del abono.');
            if (errores.length) { me.notificar(errores.join(' '), 'warning', 'icon-alert-triangle'); return; }

            const totalSaldo = me.filas.reduce((s, f) => s + f.saldo, 0);
            me.guardando = true; me.$vs.loading();
            try {
                const res = await me.$http.post(me.urlContifico('abonos'), {
                    notasOfactura: 1, abono_fecha: a.fecha, abono_tipo: a.tipo, abono_cuenta: a.cuenta, abono_documento: String(a.documento).trim(),
                    abono_valor: me.totalDistribuido, abono_empresa: me.empresa.id, periodo: me.periodoId,
                    abono_totalNotas: totalSaldo.toFixed(2), abono_totalFacturas: '0.00', user_created: me.usuarioId(), user_id: me.usuarioId(),
                    abono_concepto: ('Abono ' + me.nombreTipoAbono(a.tipo).toLowerCase() + ' #' + String(a.documento).trim() + ' - ' + (me.cliente.razon_social || '')).substr(0, 500),
                    abono_ruc_cliente: me.ruc, abono_ventas: JSON.stringify(lineas), abono_total_distribuido: me.totalDistribuido, enviar_contifico: !!a.enviar
                });
                if (res.data.status !== 1) { me.notificar(res.data.message, 'warning', 'icon-alert-triangle'); return; }
                const ok = !res.data.envio || res.data.envio.status === 1;
                me.notificar(res.data.message, ok ? 'success' : 'warning', ok ? 'icon-check' : 'icon-alert-triangle');
                me.popupAbono = false;
                me.$emit('actualizar');
            } catch (err) {
                me.notificar(me.mensajeError(err, 'No se pudo guardar el abono.'), 'danger');
            } finally {
                me.guardando = false; me.$vs.loading.close();
            }
        }
    }
}
</script>
