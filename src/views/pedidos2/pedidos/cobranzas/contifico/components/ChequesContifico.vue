<template>
<!-- Equivale a components/cobranzasChequesNuevo.vue de Perseo: «Sección Cheques» (registro, cobro y devolución de cheques) -->
<div class="cc-cheques">
    <vs-divider>Sección Cheques</vs-divider>

    <p v-if="!cobroEnPlataforma" class="cc-chq-ayuda"><i class="fas fa-info-circle"></i> Registre el cheque, copie sus datos y cóbrelo en Contífico (forma «Cheque», cuenta Caja) sobre la factura; al actualizar el cliente se enlaza solo por el número de cheque.</p>

    <div class="cc-barra-acciones">
        <button type="button" class="cc-btn cc-btn-primario" @click="abrirRegistro"><i class="fas fa-plus"></i> Registro cheque</button>
        <span class="cc-cantidad">Cheques <b>{{ cheques.length }}</b></span>
    </div>

    <!-- Facturas a las que se puede cobrar el cheque en Contífico -->
    <div v-if="!cobroEnPlataforma && facturasConSaldo.length" class="cc-card cc-card-flat mb-4">
        <div class="cc-card-titulo"><i class="fas fa-file-invoice-dollar"></i> Facturas por cobrar en Contífico</div>
        <div class="cc-tabla-wrap">
            <table class="cc-tabla">
                <thead><tr><th>Factura N°</th><th>Pre-factura</th><th class="r">Total</th><th class="r">Saldo</th></tr></thead>
                <tbody>
                    <tr v-for="d in facturasConSaldo" :key="d.ven_codigo">
                        <td class="cc-mono cc-nowrap">{{ d.contifico_factura_documento }} <button type="button" class="cc-copiar" title="Copiar número de factura" @click="copiar(d.contifico_factura_documento, 'Factura')"><i class="far fa-copy"></i></button></td>
                        <td class="cc-mono cc-nowrap">{{ d.ven_codigo }}</td>
                        <td class="r">$ {{ fmt(d.contifico_factura_total) }} <button type="button" class="cc-copiar" title="Copiar total" @click="copiar(monto(d.contifico_factura_total), 'Total')"><i class="far fa-copy"></i></button></td>
                        <td class="r"><b>$ {{ fmt(d.contifico_factura_saldo) }}</b> <button type="button" class="cc-copiar" title="Copiar saldo" @click="copiar(monto(d.contifico_factura_saldo), 'Saldo')"><i class="far fa-copy"></i></button></td>
                    </tr>
                </tbody>
            </table>
        </div>
        <div class="cc-pie-tabla"><span>Saldo total por cobrar: <b>$ {{ fmt(saldoFacturas) }}</b> <button type="button" class="cc-copiar" title="Copiar saldo total" @click="copiar(monto(saldoFacturas), 'Saldo total')"><i class="far fa-copy"></i></button></span></div>
    </div>

    <div v-if="!cheques.length && !chequesSoloContifico.length" class="cc-vacio">Este cliente no tiene cheques registrados.</div>

    <div v-if="cheques.length || chequesSoloContifico.length" class="cc-chq-grid">
        <div v-for="tr in cheques" :key="tr.chq_id" class="cc-chq-card" :class="'cc-chq-e' + Number(tr.chq_estado)">
            <div class="cc-chq-l1">
                <div class="cc-chq-id">
                    <span class="cc-chq-nro cc-mono">N° {{ tr.chq_numero }}</span>
                    <button type="button" class="cc-copiar" title="Copiar número" @click="copiar(tr.chq_numero, 'Número')"><i class="far fa-copy"></i></button>
                    <span class="cc-pill" :class="Number(tr.chq_tipo) === 1 ? 'cc-pill-violeta' : 'cc-pill-muted'">{{ Number(tr.chq_tipo) === 1 ? 'Posfechado' : 'Garantía' }}</span>
                    <span class="cc-chq-monto">$ {{ fmt(tr.chq_valor) }}</span>
                    <button type="button" class="cc-copiar" title="Copiar valor" @click="copiar(monto(tr.chq_valor), 'Valor')"><i class="far fa-copy"></i></button>
                    <span class="cc-chq-banco" :title="'Cuenta ' + tr.chq_cuenta + ' · Referencia ' + (tr.chq_referenca || '')">{{ tr.chq_nombrebanco }} <span class="cc-muted cc-mono">{{ tr.chq_cuenta }}</span></span>
                </div>
                <div class="cc-chq-der">
                    <span class="cc-pill" :class="claseEstado(tr.chq_estado)">{{ textoEstado(tr.chq_estado) }}</span>
                    <button type="button" class="cc-copiar" title="Copiar todos los datos del cheque" @click="copiarTodo(tr)"><i class="far fa-clone"></i></button>
                    <button type="button" v-if="cobroEnPlataforma && Number(tr.chq_estado) === 0" class="cc-copiar cc-copiar-ok" title="Cobrar" @click="abrirCobro(tr)"><i class="fas fa-hand-holding-usd"></i></button>
                    <button type="button" v-if="Number(tr.chq_estado) === 0" class="cc-copiar cc-copiar-peligro" title="Devolver cheque" @click="cambiarEstado(tr.chq_id, 2)"><i class="fas fa-undo-alt"></i></button>
                </div>
            </div>
            <div v-if="(Number(tr.chq_tipo) === 1 && tr.chq_fecha_cobro) || (Number(tr.chq_estado) === 1 && abonoDe(tr))" class="cc-chq-l3">
                <template v-if="Number(tr.chq_tipo) === 1 && tr.chq_fecha_cobro">
                    <span class="cc-muted">Fecha del cheque</span> <b class="cc-mono">{{ fechaCorta(tr.chq_fecha_cobro) }}</b>
                    <button type="button" class="cc-copiar" title="Copiar fecha del cheque" @click="copiar(fechaCorta(tr.chq_fecha_cobro), 'Fecha')"><i class="far fa-copy"></i></button>
                    <span v-if="alertaFecha(tr)" class="cc-chq-fecha-txt" :class="'cc-chq-fecha-' + alertaFecha(tr).clase" :title="alertaFecha(tr).detalle"><i :class="alertaFecha(tr).icono"></i> {{ alertaFecha(tr).corto }}</span>
                </template>
                <template v-if="Number(tr.chq_estado) === 1 && abonoDe(tr)">
                    <span class="cc-muted">Abono N° {{ tr.chq_id_abono }} · $ {{ fmt(abonoDe(tr).abono_notas) }}</span>
                    <span v-if="difiere(tr)" class="cc-pill cc-pill-warn" title="El cobro en Contífico fue por un valor distinto al del cheque">Difiere</span>
                </template>
            </div>
        </div>

        <!-- Cobros con cheque hechos en Contífico con un cheque que no se había registrado aquí -->
        <div v-for="a in chequesSoloContifico" :key="'a' + a.abono_id" class="cc-chq-card cc-chq-e1">
            <div class="cc-chq-l1">
                <div class="cc-chq-id">
                    <span class="cc-chq-nro cc-mono">N° {{ a.abono_cheque_numero || '—' }}</span>
                    <span class="cc-pill cc-pill-info" title="Cobro con cheque hecho directamente en Contífico; este cheque no se registró en la plataforma">Solo Contífico</span>
                    <span class="cc-chq-monto">$ {{ fmt(a.abono_notas) }}</span>
                </div>
                <div class="cc-chq-der"><span class="cc-pill cc-pill-ok">Cobrado</span></div>
            </div>
            <div class="cc-chq-l3"><span class="cc-muted">Cobrado el <b class="cc-mono">{{ fechaCorta(a.abono_fecha) }}</b> · Abono N° {{ a.abono_id }}</span></div>
        </div>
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
                <vs-input class="w-full" type="text" inputmode="numeric" maxlength="50" v-model="form.numero" />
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
        documentos: { type: Array, default: () => [] }, // pre-facturas con saldo
        abonos: { type: Array, default: () => [] }, // abonos del cliente (para enlazar cheques cobrados en Contífico)
        facturas: { type: Array, default: () => [] } // pre-facturas con su factura de Contífico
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
        facturasConSaldo() {
            return this.facturas.filter(d => d.contifico_factura_id && ['A', 'E'].indexOf(d.contifico_factura_estado) === -1 && (parseFloat(d.contifico_factura_saldo) || 0) > 0.005);
        },
        saldoFacturas() {
            return Math.round(this.facturasConSaldo.reduce((t, d) => t + (parseFloat(d.contifico_factura_saldo) || 0), 0) * 100) / 100;
        },
        chequesSoloContifico() {
            const ligados = this.cheques.map(c => Number(c.chq_id_abono)).filter(x => x);
            return this.abonos.filter(a => Number(a.abono_tipo) === 2 && Number(a.abono_estado) !== 1 && ligados.indexOf(Number(a.abono_id)) === -1);
        },
        totalDistribuido() {
            return Math.round(this.filas.reduce((s, f) => s + (parseFloat(f.abono) || 0), 0) * 100) / 100;
        },
        saldoPorDistribuir() {
            return this.chequeSel ? Math.round(((parseFloat(this.chequeSel.chq_valor) || 0) - this.totalDistribuido) * 100) / 100 : 0;
        }
    },
    watch: {
        ruc() { this.cargarCheques(); },
        'empresa.id'() { this.cargarCheques(); },
        abonos() { this.cargarCheques(); }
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

        monto(n) { return (Math.round((parseFloat(n) || 0) * 100) / 100).toFixed(2); },
        fechaCorta(f) {
            const m = String(f || '').substr(0, 10).split('-');
            return m.length === 3 ? m[2] + '/' + m[1] + '/' + m[0] : '';
        },
        // Cheque posfechado pendiente: avisa desde cuándo se puede cobrar (como la fecha en rojo de Perseo, pero con los días que faltan)
        alertaFecha(tr) {
            if (Number(tr.chq_tipo) !== 1 || Number(tr.chq_estado) !== 0 || !tr.chq_fecha_cobro) return null;
            const p = String(tr.chq_fecha_cobro).substr(0, 10).split('-').map(Number);
            if (p.length !== 3 || !p[0]) return null;
            const ahora = new Date();
            const dias = Math.round((Date.UTC(p[0], p[1] - 1, p[2]) - Date.UTC(ahora.getFullYear(), ahora.getMonth(), ahora.getDate())) / 86400000);
            const f = this.fechaCorta(tr.chq_fecha_cobro);
            if (dias > 0) return { clase: 'espera', icono: 'fas fa-hourglass-half', corto: 'Faltan ' + dias + (dias === 1 ? ' día' : ' días'), titulo: 'Aún no se puede cobrar', detalle: 'Cobrar a partir del ' + f + ' (faltan ' + dias + (dias === 1 ? ' día)' : ' días)') };
            if (dias === 0) return { clase: 'listo', icono: 'fas fa-calendar-check', corto: 'Se puede cobrar hoy', titulo: 'Se puede cobrar hoy', detalle: 'Fecha del cheque: ' + f };
            return { clase: 'listo', icono: 'fas fa-calendar-check', corto: 'Ya se puede cobrar', titulo: 'Ya se puede cobrar', detalle: 'Fecha del cheque: ' + f + ' (hace ' + (-dias) + (dias === -1 ? ' día)' : ' días)') };
        },
        // Datos del cheque tal como se digitan en el cobro de Contífico
        camposCheque(tr) {
            const campos = [
                { etq: 'Número', texto: String(tr.chq_numero), copia: String(tr.chq_numero), mono: true },
                { etq: 'Valor', texto: '$ ' + this.fmt(tr.chq_valor), copia: this.monto(tr.chq_valor), mono: true }
            ];
            if (Number(tr.chq_tipo) === 1 && tr.chq_fecha_cobro) { campos.push({ etq: 'Fecha del cheque', texto: this.fechaCorta(tr.chq_fecha_cobro), copia: this.fechaCorta(tr.chq_fecha_cobro), mono: true }); }
            campos.push({ etq: 'Banco', texto: tr.chq_nombrebanco, copia: tr.chq_nombrebanco });
            campos.push({ etq: 'Cuenta', texto: tr.chq_cuenta, copia: String(tr.chq_cuenta), mono: true });
            campos.push({ etq: 'Referencia', texto: tr.chq_referenca, copia: tr.chq_referenca });
            return campos.filter(c => c.texto !== null && c.texto !== undefined && String(c.texto) !== '');
        },
        copiarTodo(tr) {
            const lineas = this.camposCheque(tr).map(c => c.etq + ': ' + c.copia);
            this.copiar(lineas.join('\n'), 'Datos del cheque');
        },
        // Copia al portapapeles; la página se sirve por http (no es contexto seguro), por eso hay un respaldo con textarea
        copiar(texto, etiqueta) {
            const me = this, t = String(texto === null || texto === undefined ? '' : texto);
            const ok = () => me.notificar((etiqueta || 'Dato') + ' copiado.', 'success', 'icon-check');
            const respaldo = () => {
                const ta = document.createElement('textarea');
                ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
                document.body.appendChild(ta); ta.select();
                let listo = false;
                try { listo = document.execCommand('copy'); } catch (e) { listo = false; }
                document.body.removeChild(ta);
                if (listo) { ok(); } else { me.notificar('No se pudo copiar. Seleccione el texto y use Ctrl+C.', 'warning', 'icon-info'); }
            };
            if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(t).then(ok).catch(respaldo); } else { respaldo(); }
        },
        abonoDe(tr) { return this.abonos.find(a => Number(a.abono_id) === Number(tr.chq_id_abono)) || null; },
        difiere(tr) { const a = this.abonoDe(tr); return !!a && Math.abs((parseFloat(a.abono_notas) || 0) - (parseFloat(tr.chq_valor) || 0)) > 0.005; },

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
            f.numero = String(f.numero).trim();
            if (!/^[0-9]+$/.test(f.numero)) {
                me.notificar('El número de cheque solo debe tener dígitos.', 'warning', 'icon-alert-triangle');
                return;
            }
            me.$vs.loading();
            me.$http.post(me.$server_url + 'cheque_registro_nuevo', {
                ban_codigo: f.banco.ban_codigo, chq_tipo: f.tipo, chq_valor: f.valor, chq_fecha_cobro: f.fechaCobro || null,
                chq_cuenta: String(f.cuenta).trim(), chq_referenca: String(f.referencia).trim(), chq_numero: f.numero,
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

<style>
.cc-cheques .cc-barra-acciones { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.cc-chq-ayuda { margin: 0 0 10px; font-size: 13px; color: #6b7280; }
.cc-chq-ayuda i { color: #7367f0; margin-right: 4px; }
.cc-chq-grid { display: grid; grid-template-columns: 1fr; gap: 10px; }
.cc-chq-card { background: #fff; border: 0; border-left: 4px solid #ff9f43; border-radius: .5rem; padding: 10px 14px; box-shadow: 0 4px 25px 0 rgba(0, 0, 0, .1); }
.cc-chq-e1 { border-left-color: #28c76f; }
.cc-chq-e2 { border-left-color: #ea5455; background: #f6f6f8; color: #8b909c; }
.cc-chq-e3 { border-left-color: #7367f0; }
.cc-chq-l1, .cc-chq-l2, .cc-chq-l3 { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.cc-chq-l1 { justify-content: space-between; }
.cc-chq-id, .cc-chq-der { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.cc-chq-id .cc-chq-monto { margin-left: 14px; }
.cc-chq-nro { font-weight: 700; font-size: 14px; }
.cc-chq-l2 { margin-top: 4px; }
.cc-chq-monto { font-size: 20px; font-weight: 700; color: #2c2c2c; }
.cc-chq-e2 .cc-chq-monto { color: #8b909c; }
.cc-chq-banco { font-size: 13px; margin-left: 10px; }
.cc-chq-l3 { margin-top: 4px; padding-top: 4px; border-top: 1px dashed #eceef4; font-size: 12.5px; }
.cc-chq-fecha-txt { font-size: 12px; font-weight: 600; }
.cc-chq-fecha-espera { color: #c23b3c; }
.cc-chq-fecha-listo { color: #1f8f50; }
.cc-copiar-ok { color: #1f8f50; }
.cc-copiar-peligro { color: #ea5455; }
.cc-copiar { width: 22px; height: 22px; flex-basis: 22px; font-size: 11px; vertical-align: middle; }
.cc-chq-anulado { color: #9aa0ac; }
.cc-chq-fecha-txt { font-size: 12px; font-weight: 600; margin-top: 2px; }
.cc-chq-fecha-espera { color: #c23b3c; }
.cc-chq-fecha-listo { color: #1f8f50; }
.cc-copiar { border: 1px solid #dfe3ee; background: #fff; color: #7367f0; border-radius: 4px; width: 26px; height: 26px; cursor: pointer; font-size: 12px; line-height: 1; padding: 0; flex: 0 0 26px; }
.cc-copiar:hover { background: #f3f1ff; border-color: #7367f0; }
</style>
