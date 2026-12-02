<template>
<!-- Equivale a components/cobranzasChequesNuevo.vue de Perseo: «Sección Cheques» (registro, cobro y devolución de cheques) -->
<div class="cc-cheques">
    <vs-divider>Sección Cheques</vs-divider>

    <div class="cc-barra-acciones">
        <button type="button" class="cc-btn cc-btn-primario" @click="abrirRegistro"><i class="fas fa-plus"></i> Registro cheque</button>
    </div>

    <div class="cc-card cc-card-tabla">
        <vs-table stripe search max-items="10" pagination :data="cheques" no-data-text="No hay datos disponibles">
            <template slot="header">
                <span class="cc-cantidad">Cantidad <b>{{ cheques.length }}</b></span>
            </template>
            <template slot="thead">
                <vs-th>Cheque N°</vs-th>
                <vs-th>Valor</vs-th>
                <vs-th>Detalle</vs-th>
                <vs-th>Estado</vs-th>
                <vs-th>Acciones</vs-th>
            </template>
            <template slot-scope="{ data }">
                <vs-tr :key="i" v-for="(tr, i) in data">
                    <vs-td><span class="cc-cheque-numero">{{ tr.chq_numero }}</span></vs-td>
                    <vs-td><span class="cc-cheque-valor">$ {{ fmt(tr.chq_valor) }}</span></vs-td>
                    <vs-td>
                        <div class="cc-detalle-cheque">
                            <div class="cc-detalle-fila">
                                <span class="cc-pill" :class="Number(tr.chq_tipo) === 1 ? 'cc-pill-violeta' : 'cc-pill-muted'">{{ Number(tr.chq_tipo) === 1 ? 'Posfechado' : 'Garantía' }}</span>
                                <span v-if="Number(tr.chq_tipo) === 1" class="cc-fecha-cobro"><i class="far fa-calendar-alt"></i> Cobro: {{ tr.chq_fecha_cobro }}</span>
                            </div>
                            <div class="cc-detalle-fila"><span class="cc-etq">Banco</span><span class="cc-val">{{ tr.chq_nombrebanco }}</span></div>
                            <div class="cc-detalle-fila"><span class="cc-etq">Cuenta</span><span class="cc-val cc-mono">{{ tr.chq_cuenta }}</span></div>
                            <div class="cc-detalle-fila"><span class="cc-etq">Referencia</span><span class="cc-val">{{ tr.chq_referenca }}</span></div>
                            <div class="cc-detalle-fila"><span class="cc-etq">Creado</span><span class="cc-val">{{ tr.created_at }}</span></div>
                        </div>
                    </vs-td>
                    <vs-td>
                        <span class="cc-pill cc-pill-grande" :class="claseEstado(tr.chq_estado)">{{ textoEstado(tr.chq_estado) }}</span>
                    </vs-td>
                    <vs-td>
                        <div class="cc-acciones-cheque">
                            <button type="button" v-if="Number(tr.chq_estado) === 0" class="cc-btn cc-btn-ok" @click="abrirCobro(tr)"><i class="fas fa-hand-holding-usd"></i> Cobrar</button>
                            <button type="button" v-if="Number(tr.chq_estado) === 0" class="cc-btn cc-btn-peligro-borde" @click="cambiarEstado(tr.chq_id, 2)"><i class="fas fa-undo-alt"></i> Devolver</button>
                        </div>
                    </vs-td>
                </vs-tr>
            </template>
        </vs-table>
    </div>

    <!-- Registro de cheque -->
    <vs-popup title="Registro de cheque" :active.sync="popupRegistro" class="cc-popup">
        <div class="cc-form-grid">
            <div>
                <label class="cc-label">Banco *</label>
                <v-select :options="bancos" :reduce="b => b" label="ban_nombre" v-model="form.banco" placeholder="--Seleccione banco--" class="cc-vselect" />
            </div>
            <div>
                <label class="cc-label">Tipo *</label>
                <v-select :options="tiposCheque" :reduce="t => t.value" label="label" v-model="form.tipo" placeholder="--Seleccione tipo--" class="cc-vselect" />
            </div>
            <div>
                <label class="cc-label">Número de cheque *</label>
                <vs-input class="w-full" type="number" v-model="form.numero" />
            </div>
            <div>
                <label class="cc-label">Valor *</label>
                <vs-input class="w-full" type="number" v-model="form.valor" />
            </div>
            <div>
                <label class="cc-label">Cuenta del cheque *</label>
                <vs-input class="w-full" v-model="form.cuenta" />
            </div>
            <div>
                <label class="cc-label">Referencia *</label>
                <vs-input class="w-full" v-model="form.referencia" />
            </div>
            <div v-if="form.tipo === 1">
                <label class="cc-label">Fecha de cobro *</label>
                <vs-input class="w-full" type="date" v-model="form.fechaCobro" />
            </div>
        </div>
        <div class="cc-pie-popup">
            <button type="button" class="cc-btn cc-btn-ok" @click="guardarCheque"><i class="fas fa-check"></i> Guardar</button>
            <button type="button" class="cc-btn cc-btn-peligro-borde" @click="popupRegistro = false">Cancelar</button>
        </div>
    </vs-popup>

    <!-- Abono cheque (cobro) -->
    <vs-popup v-if="chequeSel" title="Abono Cheque" :active.sync="popupCobro" class="cc-popup cc-popup-ancho">
        <div class="cc-popup-cabecera">
            <div>
                <div class="cc-popup-titulo">Cobro del cheque N° {{ chequeSel.chq_numero }}</div>
                <div class="cc-muted">{{ chequeSel.chq_nombrebanco }} · Cuenta {{ chequeSel.chq_cuenta }}</div>
            </div>
            <div class="cc-chips-kpi">
                <div class="cc-kpi-mini"><span>Valor cheque</span><b>$ {{ fmt(chequeSel.chq_valor) }}</b></div>
                <div class="cc-kpi-mini"><span>Distribuido</span><b>$ {{ fmt(totalDistribuido) }}</b></div>
                <div class="cc-kpi-mini" :class="{ 'cc-kpi-mini-alerta': Math.abs(saldoPorDistribuir) > 0.005 }"><span>Saldo</span><b>$ {{ fmt(saldoPorDistribuir) }}</b></div>
            </div>
        </div>

        <div class="cc-form-grid">
            <div>
                <label class="cc-label">Fecha de cobro *</label>
                <vs-input class="w-full" type="date" v-model="cobro.fecha" />
            </div>
            <div>
                <label class="cc-label">En la cuenta *</label>
                <v-select :options="cuentasPago" :reduce="c => c.cue_pag_codigo" label="cue_pag_nombre" v-model="cobro.cuenta" placeholder="--Seleccione cuenta--" class="cc-vselect" />
            </div>
            <div>
                <label class="cc-label">Documento abono # *</label>
                <vs-input class="w-full" v-model="cobro.documento" />
            </div>
            <div>
                <label class="cc-label">Destino</label>
                <div class="cc-destino"><i class="fas fa-file-invoice-dollar"></i> Pre-facturas de Contífico</div>
            </div>
        </div>

        <div class="cc-card cc-card-flat mt-4">
            <div class="cc-card-titulo">Distribución del cobro</div>
            <div v-if="filas.length === 0" class="cc-vacio">No hay pre-facturas con saldo para distribuir el cheque.</div>
            <div v-else class="cc-tabla-wrap">
                <table class="cc-tabla">
                    <thead><tr><th>Documento</th><th class="r">Valor</th><th class="r">Ya abonado</th><th class="r">Disponible</th><th class="r" style="width:150px;">Abono</th></tr></thead>
                    <tbody>
                        <tr v-for="f in filas" :key="f.ven_codigo">
                            <td><b class="cc-mono">{{ f.ven_codigo }}</b></td>
                            <td class="r">$ {{ fmt(f.ven_valor) }}</td>
                            <td class="r">$ {{ fmt(f.ven_valor_abono) }}</td>
                            <td class="r">$ {{ fmt(f.saldo) }}</td>
                            <td class="r"><input class="cc-input-monto" type="number" min="0" step="0.01" :max="f.saldo" v-model="f.abono" /></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <div class="cc-pie-tabla">
                <span>Total distribuido: <b>$ {{ fmt(totalDistribuido) }}</b></span>
                <span>Saldo pendiente: <b>$ {{ fmt(saldoPorDistribuir) }}</b></span>
            </div>
        </div>

        <div class="cc-enviar" :class="{ activo: cobro.enviar }">
            <vs-checkbox v-model="cobro.enviar" color="success">Enviar a Contífico al guardar</vs-checkbox>
            <span class="cc-muted">Se registra un cobro de cheque (CQ) en cada pre-factura abonada.</span>
        </div>

        <div class="cc-pie-popup">
            <button type="button" class="cc-btn cc-btn-ok" @click="guardarCobro" :disabled="guardando"><i class="fas fa-check"></i> {{ cobro.enviar ? 'Guardar y enviar a Contífico' : 'Guardar sin enviar' }}</button>
            <button type="button" class="cc-btn cc-btn-peligro-borde" @click="popupCobro = false">Cancelar</button>
        </div>
    </vs-popup>
</div>
</template>

<script>
import vSelect from 'vue-select'
import cobranzasContificoMixin from '../cobranzasContificoMixin'

export default {
    name: 'ChequesContifico',
    components: { 'v-select': vSelect },
    mixins: [cobranzasContificoMixin],
    props: {
        empresa: { type: Object, required: true },
        cliente: { type: Object, required: true },
        ruc: { type: String, default: '' },
        periodoSelect: { type: [Object, String], default: () => ({}) },
        documentos: { type: Array, default: () => [] } // pre-facturas con saldo
    },
    data() {
        return {
            cheques: [], bancos: [], cuentasPago: [],
            popupRegistro: false, popupCobro: false, guardando: false,
            chequeSel: null, filas: [],
            tiposCheque: [{ label: 'Garantía', value: 0 }, { label: 'Posfechado', value: 1 }],
            form: this.formVacio(),
            cobro: { fecha: '', cuenta: null, documento: '', enviar: true }
        }
    },
    computed: {
        periodoId() { return this.periodoSelect && this.periodoSelect.idperiodoescolar ? this.periodoSelect.idperiodoescolar : ''; },
        totalDistribuido() {
            return Math.round(this.filas.reduce((s, f) => s + (parseFloat(f.abono) || 0), 0) * 100) / 100;
        },
        saldoPorDistribuir() {
            return this.chequeSel ? Math.round(((parseFloat(this.chequeSel.chq_valor) || 0) - this.totalDistribuido) * 100) / 100 : 0;
        }
    },
    watch: {
        ruc() { this.cargarCheques(); },
        'empresa.id'() { this.cargarCheques(); }
    },
    created() {
        this.cargarCheques();
        this.$http.get(this.$server_url + 'GetBanco_todo').then(res => { this.bancos = res.data || []; });
        this.$http.get(this.$server_url + 'GetCuentasAll').then(res => { this.cuentasPago = (res.data || []).filter(c => Number(c.cue_pag_estado) !== 1); });
    },
    methods: {
        formVacio() {
            return { banco: null, tipo: null, numero: '', valor: '', cuenta: '', referencia: (this.periodoSelect && this.periodoSelect.codigo_contrato) || '', fechaCobro: '' };
        },
        hoy() {
            const d = new Date();
            return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        },
        textoEstado(e) { return { 0: 'Pendiente', 1: 'Cobrado', 2: 'Devuelto', 3: 'Protestado' }[Number(e)] || 'N/A'; },
        claseEstado(e) { return { 0: 'cc-pill-warn', 1: 'cc-pill-ok', 2: 'cc-pill-err', 3: 'cc-pill-violeta' }[Number(e)] || 'cc-pill-muted'; },

        cargarCheques() {
            const me = this;
            if (!me.ruc || !me.periodoId) { me.cheques = []; return; }
            me.$http.get(me.$server_url + 'GetCheque_todo', { params: { periodo: me.periodoId, empresa: me.empresa.id, cliente: me.ruc } })
                .then(res => { me.cheques = res.data || []; })
                .catch(() => { me.cheques = []; });
        },

        abrirRegistro() {
            this.form = this.formVacio();
            this.popupRegistro = true;
        },
        guardarCheque() {
            const me = this, f = me.form;
            if (!f.banco || f.tipo === null || !f.numero || !f.valor || !String(f.cuenta).trim() || !String(f.referencia).trim() || (f.tipo === 1 && !f.fechaCobro)) {
                me.notificar('Complete todos los campos obligatorios del cheque.', 'warning', 'icon-alert-triangle');
                return;
            }
            me.$vs.loading();
            me.$http.post(me.$server_url + 'cheque_registro_nuevo', {
                ban_codigo: f.banco.ban_codigo, chq_tipo: f.tipo, chq_valor: f.valor, chq_fecha_cobro: f.fechaCobro || null,
                chq_cuenta: String(f.cuenta).trim(), chq_referenca: String(f.referencia).trim(), chq_numero: parseInt(f.numero, 10),
                chq_periodo: me.periodoId, chq_empresa: me.empresa.id, chq_cliente: me.ruc, chq_nombrebanco: f.banco.ban_nombre, user_created: me.usuarioId()
            }).then(res => {
                if (res.data && res.data.status == 1) {
                    me.popupRegistro = false;
                    me.notificar('Cheque registrado correctamente.', 'success', 'icon-check');
                    me.cargarCheques();
                } else {
                    me.notificar((res.data && res.data.message) || 'No se pudo registrar el cheque.', 'danger', 'icon-alert-triangle');
                }
            }).catch(err => me.notificar(me.mensajeError(err, 'No se pudo registrar el cheque.'), 'danger'))
                .then(() => me.$vs.loading.close());
        },

        cambiarEstado(chequeId, estado) {
            const me = this;
            me.$vs.loading();
            me.$http.post(me.$server_url + 'estado_cheque', { cheque_id: chequeId, estado: estado })
                .then(res => {
                    if (res.data && res.data.status == 1) { me.notificar(res.data.message, 'success', 'icon-check'); me.cargarCheques(); }
                    else { me.notificar((res.data && res.data.message) || 'No se pudo cambiar el estado.', 'danger'); }
                })
                .catch(err => me.notificar(me.mensajeError(err, 'No se pudo cambiar el estado.'), 'danger'))
                .then(() => me.$vs.loading.close());
        },

        abrirCobro(ch) {
            this.chequeSel = ch;
            this.cobro = { fecha: this.hoy(), cuenta: null, documento: String(ch.chq_numero), enviar: true };
            this.filas = this.documentos.map(d => ({ ven_codigo: d.ven_codigo, ven_valor: d.ven_valor, ven_valor_abono: d.ven_valor_abono, saldo: d.saldo, abono: '' }));
            // Distribución automática: se reparte el valor del cheque por orden hasta agotarlo (se puede cambiar a mano)
            let resto = parseFloat(ch.chq_valor) || 0;
            this.filas.forEach(f => {
                const v = Math.min(resto, f.saldo);
                f.abono = v > 0 ? (Math.round(v * 100) / 100).toFixed(2) : '';
                resto = Math.round((resto - (v > 0 ? v : 0)) * 100) / 100;
            });
            this.popupCobro = true;
        },
        async guardarCobro() {
            const me = this, c = me.cobro, ch = me.chequeSel;
            const lineas = me.filas.map(f => ({ ven_codigo: f.ven_codigo, abono_manual: Math.round((parseFloat(f.abono) || 0) * 100) / 100 })).filter(l => l.abono_manual > 0);
            const errores = [];
            if (Math.abs(me.saldoPorDistribuir) > 0.005) errores.push('La suma distribuida debe coincidir exactamente con el valor del cheque.');
            me.filas.forEach(f => { if ((parseFloat(f.abono) || 0) > f.saldo + 0.005) errores.push('El abono de ' + f.ven_codigo + ' supera su disponible.'); });
            if (!c.cuenta) errores.push('Seleccione la cuenta.');
            if (!c.fecha) errores.push('Ingrese la fecha de cobro.');
            if (!String(c.documento).trim()) errores.push('Ingrese el documento del abono.');
            if (errores.length) { me.notificar(errores.join(' '), 'warning', 'icon-alert-triangle'); return; }

            const totalSaldo = me.filas.reduce((s, f) => s + f.saldo, 0);
            me.guardando = true; me.$vs.loading();
            try {
                const res = await me.$http.post(me.urlContifico('abonos'), {
                    notasOfactura: 1, abono_fecha: c.fecha, abono_tipo: 2, abono_cuenta: c.cuenta, abono_documento: String(c.documento).trim(),
                    abono_valor: me.totalDistribuido, abono_cheque_numero: ch.chq_numero, abono_cheque_cuenta: ch.chq_cuenta, abono_cheque_banco: ch.chq_nombrebanco,
                    abono_empresa: me.empresa.id, periodo: me.periodoId, abono_totalNotas: totalSaldo.toFixed(2), abono_totalFacturas: '0.00',
                    user_created: me.usuarioId(), user_id: me.usuarioId(), estado: 1,
                    abono_concepto: 'Cobro cheque N° ' + ch.chq_numero + ' ' + (ch.chq_nombrebanco || '') + ' - ' + (me.cliente.razon_social || ''),
                    abono_ruc_cliente: me.ruc, abono_ventas: JSON.stringify(lineas), abono_total_distribuido: me.totalDistribuido, enviar_contifico: !!c.enviar
                });
                if (res.data.status !== 1) { me.notificar(res.data.message, 'warning', 'icon-alert-triangle'); return; }
                const ok = !res.data.envio || res.data.envio.status === 1;
                me.notificar(res.data.message, ok ? 'success' : 'warning', ok ? 'icon-check' : 'icon-alert-triangle');
                me.popupCobro = false;
                me.cargarCheques();
                me.$emit('actualizar');
            } catch (err) {
                me.notificar(me.mensajeError(err, 'No se pudo guardar el cobro del cheque.'), 'danger');
            } finally {
                me.guardando = false; me.$vs.loading.close();
            }
        }
    }
}
</script>
