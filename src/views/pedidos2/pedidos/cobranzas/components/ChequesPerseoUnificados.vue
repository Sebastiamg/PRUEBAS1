<template>
<div class="m-2 cheques-nuevo-wrap">
    <vs-divider><span style="font-size: 16px; font-weight: 700; color: #334155;">Seccion Cheques</span></vs-divider>

    <p v-if="soloContifico" class="ch-ayuda"><i class="fas fa-info-circle"></i> Registre el cheque, copie sus datos y cóbrelo en Contífico (forma «Cheque», cuenta Caja) sobre la factura; al actualizar el cliente se enlaza solo por el número del cheque.</p>

    <div class="flex justify-start mb-2" v-if="AdminFacturador">
        <button type="button" class="ch-btn ch-btn-primario" @click="abrirRegistroCheque"><i class="fas fa-plus"></i> Registro cheque</button>
    </div>

    <vs-table stripe search max-items="10" pagination :data="filas" no-data-text="No hay datos disponibles">
        <template slot="header">
            <span class="ch-cantidad">Cantidad <b>{{ filas.length }}</b></span>
        </template>
        <template slot="thead">
            <vs-th>Cheque N°</vs-th>
            <vs-th>Valor</vs-th>
            <vs-th>Detalle</vs-th>
            <vs-th>Estado</vs-th>
            <vs-th>Acciones</vs-th>
        </template>
        <template slot-scope="{data}">
            <vs-tr :key="indextr" v-for="(tr, indextr) in data">
                <template v-if="tr.es_solo_contifico">
                <vs-td>{{ tr.chq_numero || '—' }}</vs-td>
                <vs-td>$ {{ tr.chq_valor | filtrarDecimal }}</vs-td>
                <vs-td>
                    <div><b>Cobro con cheque hecho directamente en Contífico</b></div>
                    <div><b>Fecha de cobro:</b> {{ fechaCorta(tr.fecha) }}</div>
                    <div><b>Abono N°:</b> {{ tr.abono_id }}</div>
                    <div class="ch-nota">Este cheque no se registró en la plataforma.</div>
                </vs-td>
                <vs-td>
                    <span class="ch-etq ch-etq-ok">Cobrado</span>
                    <span class="ch-etq ch-etq-contifico">Solo Contífico</span>
                </vs-td>
                <vs-td></vs-td>
                </template>
                <template v-else>
                <vs-td>
                    <span class="ch-grande">{{ tr.chq_numero }}</span>
                    <button v-if="contifico" type="button" class="ch-copiar" title="Copiar número de cheque" @click="copiar(tr.chq_numero, 'Número de cheque')"><i class="far fa-copy"></i></button>
                </vs-td>
                <vs-td>
                    <span class="ch-grande">$ {{ tr.chq_valor | filtrarDecimal }}</span>
                    <button v-if="contifico" type="button" class="ch-copiar" title="Copiar valor del cheque" @click="copiar(monto(tr.chq_valor), 'Valor del cheque')"><i class="far fa-copy"></i></button>
                </vs-td>
                <vs-td>
                    <div class="ch-dato"><span class="ch-k">Tipo</span><span class="ch-v">{{ tr.chq_tipo === 0 ? 'Garantía' : tr.chq_tipo === 1 ? 'Posfechado' : 'N/A' }}</span></div>
                    <div class="ch-dato"><span class="ch-k">Banco</span><span class="ch-v">{{ tr.chq_nombrebanco }}</span></div>
                    <div class="ch-dato"><span class="ch-k">Cuenta del cheque</span><span class="ch-v ch-mono">{{ tr.chq_cuenta }}</span><button v-if="contifico" type="button" class="ch-copiar" title="Copiar cuenta del cheque" @click="copiar(tr.chq_cuenta, 'Cuenta del cheque')"><i class="far fa-copy"></i></button></div>
                    <div class="ch-dato"><span class="ch-k">Referencia</span><span class="ch-v">{{ tr.chq_referenca || '—' }}</span><button v-if="contifico && tr.chq_referenca" type="button" class="ch-copiar" title="Copiar referencia" @click="copiar(tr.chq_referenca, 'Referencia')"><i class="far fa-copy"></i></button></div>
                    <div v-if="tr.chq_tipo === 1" class="ch-dato"><span class="ch-k">Fecha de cobro</span><span class="ch-v ch-v-alerta">{{ tr.chq_fecha_cobro }}</span><button v-if="contifico" type="button" class="ch-copiar" title="Copiar fecha de cobro" @click="copiar(fechaCorta(tr.chq_fecha_cobro), 'Fecha de cobro')"><i class="far fa-copy"></i></button></div>
                    <div class="ch-dato"><span class="ch-k">Creado</span><span class="ch-v">{{ tr.created_at }}</span></div>
                    <div v-if="contifico && alertaFecha(tr)" class="ch-fecha" :class="'ch-fecha-' + alertaFecha(tr).clase"><i :class="alertaFecha(tr).icono"></i> {{ alertaFecha(tr).corto }}</div>
                    <div v-if="contifico && Number(tr.chq_estado) === 1 && abonoDe(tr)" class="ch-nota">
                        Abono N° {{ tr.chq_id_abono }} · $ {{ abonoDe(tr).valor | filtrarDecimal }}
                        <span class="ch-etq" :class="abonoDe(tr).origen === 'contifico' ? 'ch-etq-contifico' : 'ch-etq-perseo'">{{ abonoDe(tr).origen === 'contifico' ? 'Cobrado en Contífico' : 'Cobrado en la plataforma' }}</span>
                        <span v-if="difiere(tr)" class="ch-etq ch-etq-warn" title="El cobro fue por un valor distinto al del cheque">Difiere</span>
                    </div>
                </vs-td>
                <vs-td>
                    <span v-if="tr.chq_estado == 0" class="ch-etq ch-etq-warn">Pendiente</span>
                    <span v-if="tr.chq_estado == 1" class="ch-etq ch-etq-ok">Cobrado</span>
                    <span v-if="tr.chq_estado == 2" class="ch-etq ch-etq-err">Devuelto</span>
                    <span v-if="tr.chq_estado == 3" class="ch-etq ch-etq-info">Protestado</span>
                </vs-td>
                <vs-td>
                    <div class="acciones-cheque">
                        <button type="button" v-if="!soloContifico && tr.chq_estado !== 2 && tr.chq_estado !== 1" class="ch-btn ch-btn-neutro" @click="abrirCobroCheque(tr)"><i class="fas fa-hand-holding-usd"></i> Cobrar</button>
                        <button type="button" v-if="(tr.chq_tipo == 1 || tr.chq_tipo == 0) && tr.chq_estado == 0" class="ch-btn ch-btn-peligro" @click="cambioEstadoCheque(tr.chq_id, 2)"><i class="fas fa-undo-alt"></i> Devolver</button>
                        <button type="button" v-if="contifico" class="ch-btn ch-btn-borde" title="Copia los datos del cheque para pegarlos al cobrar en Contífico" @click="copiarTodo(tr)"><i class="far fa-copy"></i> Copiar datos</button>
                    </div>
                </vs-td>
                </template>
            </vs-tr>
        </template>
    </vs-table>

    <!-- Facturas de Contífico a las que se puede cobrar el cheque (se cobra en Contífico) -->
    <div v-if="contifico" class="ch-facturas">
        <button type="button" class="ch-facturas-btn" @click="verFacturasContifico = !verFacturasContifico">
            <i class="fas" :class="verFacturasContifico ? 'fa-chevron-down' : 'fa-chevron-right'"></i>
            Facturas por cobrar en Contífico ({{ facturasConSaldo.length }}) · Saldo $ {{ saldoFacturasContifico | filtrarDecimal }}
        </button>
        <div v-if="verFacturasContifico" class="ch-facturas-cuerpo">
            <p class="ch-nota">El cheque se registra aquí, se copian sus datos y se cobra en Contífico (forma «Cheque», cuenta Caja) sobre la factura. Al actualizar desde Contífico el cobro se enlaza por el número de cheque.</p>
            <div v-if="!facturasConSaldo.length" class="ch-nota">No hay facturas de Contífico con saldo para este cliente.</div>
            <table v-else class="ch-tabla">
                <thead><tr><th>Factura N°</th><th>Pre-factura</th><th class="r">Total</th><th class="r">Saldo</th></tr></thead>
                <tbody>
                    <tr v-for="d in facturasConSaldo" :key="d.ven_codigo">
                        <td class="ch-mono">{{ d.factura }} <button type="button" class="ch-copiar" title="Copiar número de factura" @click="copiar(d.factura, 'Factura')"><i class="far fa-copy"></i></button></td>
                        <td class="ch-mono">{{ d.ven_codigo }}</td>
                        <td class="r">$ {{ d.factura_total | filtrarDecimal }}</td>
                        <td class="r"><b>$ {{ d.factura_saldo | filtrarDecimal }}</b> <button type="button" class="ch-copiar" title="Copiar saldo" @click="copiar(monto(d.factura_saldo), 'Saldo')"><i class="far fa-copy"></i></button></td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>

    <vs-popup v-if="popupCobroCheque" title="Abono Cheque" :active.sync="popupCobroCheque" class="popup-cobranza-estandar">
        <div class="mb-3 text-center">
            <b style="font-size: 13px">Cobro Cheque N° {{ chequeSeleccionado && chequeSeleccionado.chq_numero ? chequeSeleccionado.chq_numero : '' }}</b>
        </div>

        <div class="vx-row">
            <div class="vx-col w-full md:w-1/2 mb-3">
                <span>Temporada:</span>
                <vs-input class="w-full" :value="periodoSelect && periodoSelect.codigo_contrato ? periodoSelect.codigo_contrato : ''" disabled />
            </div>
            <div class="vx-col w-full md:w-1/2 mb-3">
                <span>N° Cuenta:</span>
                <vs-input class="w-full" v-model="tabCobroCheque.numeroCuenta" disabled />
            </div>
            <div class="vx-col w-full md:w-1/2 mb-3">
                <span>N° Cheque:</span>
                <vs-input class="w-full" v-model="tabCobroCheque.numeroCheque" disabled />
            </div>
            <div class="vx-col w-full md:w-1/2 mb-3">
                <span>Valor Cheque:</span>
                <vs-input class="w-full" v-model="tabCobroCheque.valor" disabled />
            </div>
            <div class="vx-col w-full md:w-1/2 mb-3">
                <span>Fecha de cobro:</span>
                <vs-input class="w-full" type="date" v-model="tabCobroCheque.fechaCobro" />
            </div>
            <div class="vx-col w-full md:w-1/2 mb-3">
                <span>En la Cuenta:</span>
                <v-select
                    :options="cuentas"
                    :reduce="item => item.cue_pag_codigo"
                    label="cue_pag_nombre"
                    class="w-full"
                    placeholder="--Seleccione Cuenta--"
                    v-model="tabCobroCheque.cuenta"
                />
            </div>
            <div class="vx-col w-full md:w-1/2 mb-3">
                <span>Destino:</span>
                <div>
                    <vs-radio v-model="tabCobroCheque.notasOfactura" class="mr-4" vs-name="radiosDestinoCheque" vs-value="0" disabled>Facturas</vs-radio>
                    <vs-radio v-model="tabCobroCheque.notasOfactura" vs-name="radiosDestinoCheque" vs-value="1">Notas</vs-radio>
                </div>
            </div>
            <div class="vx-col w-full mb-3">
                <div class="font-bold mb-2">Distribución del cobro</div>
                <div class="cheque-distribucion-head">
                    <span>Documento</span>
                    <span>Valor</span>
                    <span>Ya abonado</span>
                    <span>Disponible</span>
                    <span>Abono</span>
                </div>
                <div v-if="documentosCobroChequeNuevo.length > 0" class="cheque-distribucion-body">
                    <div v-for="(doc, indexDoc) in documentosCobroChequeNuevo" :key="doc.ven_codigo || indexDoc" class="cheque-distribucion-row" :class="{ 'cheque-distribucion-row-disabled': Number(doc.saldo_disponible) <= 0 }">
                        <span class="font-bold text-primary">{{ doc.ven_codigo }}</span>
                        <span>$ {{ Number(doc.ven_valor).toFixed(2) }}</span>
                        <span>$ {{ Number(doc.ven_valor_abono).toFixed(2) }}</span>
                        <span>$ {{ Number(doc.saldo_disponible).toFixed(2) }}</span>
                        <vs-input type="number" class="cheque-input-mini" v-model="doc.abono_manual" min="0" :max="doc.saldo_disponible" :disabled="Number(doc.saldo_disponible) <= 0" @input="validarDistribucionCheque(indexDoc)" />
                    </div>
                </div>
                <div v-else class="text-sm text-gray-600">
                    No hay notas disponibles para distribuir el cheque.
                </div>
                <div class="cheque-distribucion-footer">
                    <span>Total distribuido: <b>${{ totalDistribuidoCobroChequeNuevo | filtrarDecimal }}</b></span>
                    <span>Saldo pendiente: <b>${{ saldoPendienteCobroChequeNuevo | filtrarDecimal }}</b></span>
                </div>
            </div>
            <div class="vx-col w-full md:w-1/2 mb-3">
                <span>Documento Abono #:</span>
                <vs-input class="w-full" :disabled="tabCobroCheque.notasOfactura === ''" v-model="tabCobroCheque.documento" @blur="agregarDocumentoAConcepto" />
            </div>
            <!-- <div class="vx-col w-full mb-3">
                <span>Concepto del Abono:</span>
                <vs-textarea class="w-full" v-model="tabCobroCheque.concepto" :readonly="!tabCobroCheque.documento" />
            </div> -->
        </div>

        <div class="flex mt-3 justify-end" style="gap:8px;">
            <vs-button color="success" type="filled" @click="guardarCobroCheque">Guardar</vs-button>
            <vs-button color="danger" type="border" @click="popupCobroCheque = false">Cancelar</vs-button>
        </div>
    </vs-popup>

    <vs-popup title="Registro de cheque" :active.sync="popupRegistroCheque" class="popup-cobranza-estandar">
        <div class="vx-row">
            <div class="vx-col w-full md:w-1/2 mb-3">
                <span>Banco:</span>
                <v-select
                    :options="bancos"
                    :reduce="item => item"
                    label="ban_nombre"
                    class="w-full"
                    placeholder="--Seleccione banco--"
                    v-model="formCheque.bancoObj"
                    @input="setBancoNombre"
                />
            </div>
            <div class="vx-col w-full md:w-1/2 mb-3">
                <span>Tipo:</span>
                <v-select
                    :options="tipoChequeOptions"
                    :reduce="item => item.value"
                    label="label"
                    class="w-full"
                    placeholder="--Seleccione tipo--"
                    v-model="formCheque.chq_tipo"
                />
            </div>
            <div class="vx-col w-full md:w-1/2 mb-3">
                <span>Numero cheque:</span>
                <vs-input class="w-full" v-model="formCheque.chq_numero" />
            </div>
            <div class="vx-col w-full md:w-1/2 mb-3">
                <span>Valor:</span>
                <vs-input class="w-full" v-model="formCheque.chq_valor" />
            </div>
            <div class="vx-col w-full md:w-1/2 mb-3">
                <span>Cuenta cheque:</span>
                <vs-input class="w-full" v-model="formCheque.chq_cuenta" />
            </div>
            <div class="vx-col w-full md:w-1/2 mb-3">
                <span>Referencia:</span>
                <vs-input class="w-full" v-model="formCheque.chq_referenca" />
            </div>
            <div class="vx-col w-full md:w-1/2 mb-3" v-if="formCheque.chq_tipo == 1">
                <span>Fecha cobro:</span>
                <vs-input class="w-full" type="date" v-model="formCheque.chq_fecha_cobro" />
            </div>
        </div>

        <div class="flex justify-center mt-4" style="gap:10px;">
            <vs-button color="success" type="filled" @click="guardarCheque">Guardar</vs-button>
            <vs-button color="danger" type="border" @click="popupRegistroCheque = false">Cancelar</vs-button>
        </div>
    </vs-popup>
</div>
</template>

<script>
import vSelect from 'vue-select';
import { mapState } from 'vuex';

export default {
    name: 'CobranzasChequesNuevo',
    components: {
        'v-select': vSelect,
    },
    props: {
        periodoSelect: {
            type: Object,
            default: function () {
                return {};
            }
        },
        empresaCobranza: {
            type: [Object, Array],
            default: function () {
                return {};
            }
        },
        datosCliente: {
            type: Array,
            default: function () {
                return [];
            }
        },
        // true cuando el cliente también está en Contífico: se muestran los cobros de Contífico y las facturas por cobrar
        contifico: { type: Boolean, default: false },
        // true cuando el cliente solo existe en Contífico (sin Perseo): no hay datosCliente, se usa clienteIdentificacion y no se ofrece «Cobrar» (el cobro lo registra el facturador en Contífico)
        soloContifico: { type: Boolean, default: false },
        clienteIdentificacion: { type: String, default: '' },
        // al cambiar, se vuelve a leer (lo sube la pantalla después de actualizar desde Contífico)
        refrescar: { type: Number, default: 0 }
    },
    data() {
        return {
            cheques: [],
            bancos: [],
            cuentas: [],
            popupRegistroCheque: false,
            popupCobroCheque: false,
            chequeSeleccionado: null,
            tipoChequeOptions: [{
                    label: 'Garantia',
                    value: 0
                },
                {
                    label: 'Posfechado',
                    value: 1
                }
            ],
            formCheque: {
                bancoObj: null,
                chq_tipo: null,
                chq_valor: '',
                chq_cuenta: '',
                chq_referenca: '',
                chq_numero: '',
                chq_fecha_cobro: '',
                chq_nombrebanco: '',
            },
            tabCobroCheque: {
                cuenta: '',
                numeroCuenta: '',
                numeroCheque: '',
                valor: '',
                fechaCobro: '',
                notasOfactura: '1',
                documento: '',
                banco: '',
                concepto: '',
            },
            documentosCobroChequeNuevo: [],
            docsContifico: [],
            abonosContifico: [],
            verFacturasContifico: false,
        };
    },
    computed: {
        ...mapState(['AdminFacturador']),
        facturasConSaldo() {
            return this.docsContifico.filter(d => d.origen === 'contifico' && d.factura && d.factura_saldo !== null && d.factura_saldo > 0.005);
        },
        saldoFacturasContifico() {
            return this.facturasConSaldo.reduce((s, d) => s + (parseFloat(d.factura_saldo) || 0), 0);
        },
        // cobros con cheque hechos en Contífico con un cheque que no se registró en la plataforma
        chequesSoloContifico() {
            const ids = {};
            this.cheques.forEach(c => { if (c.chq_id_abono) ids[Number(c.chq_id_abono)] = true; });
            return this.abonosContifico
                .filter(a => a.origen === 'contifico' && Number(a.tipo) === 2 && !ids[Number(a.abono_id)])
                .map(a => ({ es_solo_contifico: true, abono_id: a.abono_id, chq_numero: a.cheque_numero, chq_valor: a.valor, fecha: a.fecha }));
        },
        filas() {
            return this.contifico ? this.cheques.concat(this.chequesSoloContifico) : this.cheques;
        },
        totalDistribuidoCobroChequeNuevo() {
            let total = 0;
            for (let i = 0; i < this.documentosCobroChequeNuevo.length; i++) {
                total += this.documentosCobroChequeNuevo[i].abono_manual ? Number(this.documentosCobroChequeNuevo[i].abono_manual) : 0;
            }
            return total;
        },
        saldoPendienteCobroChequeNuevo() {
            return Number(this.tabCobroCheque.valor) - Number(this.totalDistribuidoCobroChequeNuevo);
        }
    },
    watch: {
        datosCliente: {
            handler() {
                this.cargarCheques();
            },
            deep: true
        },
        empresaCobranza: {
            handler() {
                this.cargarCheques();
            },
            deep: true
        },
        refrescar() { this.cargarCheques(); },
        clienteIdentificacion() { this.cargarCheques(); },
        contifico() { this.cargarContifico(); }
    },
    mounted() {
        this.cargarCheques();
    },
    methods: {
        // Documentos y cobros de Contífico del cliente (lecturas unificadas, solo lectura)
        cargarContifico() {
            const me = this;
            const cliente = me.getClienteBusqueda(), empresa = me.getEmpresaBusqueda();
            const periodo = me.periodoSelect && me.periodoSelect.idperiodoescolar ? me.periodoSelect.idperiodoescolar : '';
            if (!me.contifico || !cliente || !empresa || !periodo) { me.docsContifico = []; me.abonosContifico = []; return; }
            const params = { empresa: empresa, periodo: periodo, cliente: cliente };
            const base = me.$server_url + 'api/cobranzas/unificadas/';
            Promise.all([me.$http.get(base + 'documentos', { params: params }), me.$http.get(base + 'abonos', { params: params })])
                .then(rs => { me.docsContifico = rs[0].data.documentos || []; me.abonosContifico = rs[1].data.abonos || []; })
                .catch(() => { me.docsContifico = []; me.abonosContifico = []; });
        },
        abonoDe(tr) {
            return this.abonosContifico.find(a => Number(a.abono_id) === Number(tr.chq_id_abono)) || null;
        },
        difiere(tr) {
            const a = this.abonoDe(tr);
            return !!a && Math.abs((parseFloat(a.valor) || 0) - (parseFloat(tr.chq_valor) || 0)) > 0.005;
        },
        monto(n) { return (Math.round((parseFloat(n) || 0) * 100) / 100).toFixed(2); },
        fechaCorta(f) {
            const m = String(f || '').substr(0, 10).split('-');
            return m.length === 3 ? m[2] + '/' + m[1] + '/' + m[0] : '';
        },
        alertaFecha(tr) {
            if (Number(tr.chq_tipo) !== 1 || Number(tr.chq_estado) !== 0 || !tr.chq_fecha_cobro) return null;
            const p = String(tr.chq_fecha_cobro).substr(0, 10).split('-').map(Number);
            if (p.length !== 3 || !p[0]) return null;
            const ahora = new Date();
            const dias = Math.round((Date.UTC(p[0], p[1] - 1, p[2]) - Date.UTC(ahora.getFullYear(), ahora.getMonth(), ahora.getDate())) / 86400000);
            if (dias > 0) return { clase: 'espera', icono: 'fas fa-hourglass-half', corto: 'Faltan ' + dias + (dias === 1 ? ' día' : ' días') + ' para poder cobrarlo' };
            return { clase: 'listo', icono: 'fas fa-calendar-check', corto: dias === 0 ? 'Se puede cobrar hoy' : 'Ya se puede cobrar' };
        },
        copiarTodo(tr) {
            const l = [
                'Banco: ' + (tr.chq_nombrebanco || ''), 'Cheque N°: ' + tr.chq_numero, 'Cuenta del cheque: ' + (tr.chq_cuenta || ''),
                'Valor: ' + this.monto(tr.chq_valor), 'Tipo: ' + (Number(tr.chq_tipo) === 1 ? 'Posfechado' : 'Garantía')
            ];
            if (Number(tr.chq_tipo) === 1 && tr.chq_fecha_cobro) l.push('Fecha del cheque: ' + this.fechaCorta(tr.chq_fecha_cobro));
            if (tr.chq_referenca) l.push('Referencia: ' + tr.chq_referenca);
            this.copiar(l.join('\n'), 'Datos del cheque');
        },
        copiar(texto, etiqueta) {
            const me = this, t = String(texto === null || texto === undefined ? '' : texto);
            const ok = () => me.$vs.notify({ text: (etiqueta || 'Dato') + ' copiado.', color: 'success', iconPack: 'feather', icon: 'icon-check' });
            const respaldo = () => {
                const ta = document.createElement('textarea');
                ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
                document.body.appendChild(ta); ta.select();
                let listo = false;
                try { listo = document.execCommand('copy'); } catch (e) { listo = false; }
                document.body.removeChild(ta);
                if (listo) { ok(); } else { me.$vs.notify({ text: 'No se pudo copiar. Seleccione el texto y use Ctrl+C.', color: 'warning', iconPack: 'feather', icon: 'icon-info' }); }
            };
            if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(t).then(ok).catch(respaldo); } else { respaldo(); }
        },
        getClienteBusqueda() {
            if (this.datosCliente && this.datosCliente.length > 0 && this.datosCliente[0].identificacion) {
                return this.datosCliente[0].identificacion;
            }
            return this.clienteIdentificacion || '';
        },
        getEmpresaBusqueda() {
            if (this.empresaCobranza && this.empresaCobranza.id) {
                return this.empresaCobranza.id;
            }
            return '';
        },
        cargarCheques() {
            let me = this;
            let cliente = me.getClienteBusqueda();
            let empresa = me.getEmpresaBusqueda();
            let periodo = me.periodoSelect && me.periodoSelect.idperiodoescolar ? me.periodoSelect.idperiodoescolar : '';

            if (!cliente || !empresa || !periodo) {
                me.cheques = [];
                return;
            }

            me.cargarContifico();
            me.$vs.loading();
            this.$http.get(this.$server_url + 'GetCheque_todo?periodo=' + periodo + '&empresa=' + empresa + '&cliente=' + cliente)
                .then(res => {
                    me.cheques = res.data;
                    me.$vs.loading.close();
                })
                .catch(() => {
                    me.$vs.loading.close();
                    me.cheques = [];
                });
        },
        abrirRegistroCheque() {
            this.formCheque.bancoObj = null;
            this.formCheque.chq_tipo = null;
            this.formCheque.chq_valor = '';
            this.formCheque.chq_cuenta = '';
            this.formCheque.chq_referenca = this.periodoSelect && this.periodoSelect.codigo_contrato ? this.periodoSelect.codigo_contrato : '';
            this.formCheque.chq_numero = '';
            this.formCheque.chq_fecha_cobro = '';
            this.formCheque.chq_nombrebanco = '';
            this.popupRegistroCheque = true;
            this.cargarBancos();
        },
        cargarBancos() {
            let me = this;
            this.$http.get(this.$server_url + 'GetBanco_todo')
                .then(res => {
                    me.bancos = res.data;
                })
                .catch(() => {
                    me.bancos = [];
                });
        },
        setBancoNombre() {
            if (this.formCheque.bancoObj && this.formCheque.bancoObj.ban_nombre) {
                this.formCheque.chq_nombrebanco = this.formCheque.bancoObj.ban_nombre;
            }
        },
        guardarCheque() {
            let me = this;
            let cliente = me.getClienteBusqueda();
            let empresa = me.getEmpresaBusqueda();
            let periodo = me.periodoSelect && me.periodoSelect.idperiodoescolar ? me.periodoSelect.idperiodoescolar : '';

            if (!cliente || !empresa || !periodo) {
                me.$vs.notify({
                    text: 'No hay cliente, empresa o periodo para registrar cheque',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                });
                return;
            }

            if (!me.formCheque.bancoObj || me.formCheque.chq_tipo === null || !me.formCheque.chq_numero || !me.formCheque.chq_valor || !me.formCheque.chq_cuenta || !me.formCheque.chq_referenca) {
                me.$vs.notify({
                    text: 'Complete todos los campos obligatorios del cheque',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                });
                return;
            }

            let usuario = JSON.parse(localStorage.getItem('usuario'));
            let datos = {
                ban_codigo: me.formCheque.bancoObj.ban_codigo,
                chq_tipo: me.formCheque.chq_tipo,
                chq_valor: me.formCheque.chq_valor,
                chq_fecha_cobro: me.formCheque.chq_fecha_cobro,
                chq_cuenta: me.formCheque.chq_cuenta,
                chq_referenca: me.formCheque.chq_referenca,
                chq_numero: me.formCheque.chq_numero,
                chq_periodo: periodo,
                chq_empresa: empresa,
                chq_cliente: cliente,
                chq_nombrebanco: me.formCheque.chq_nombrebanco,
                user_created: usuario && usuario.idusuario ? usuario.idusuario : 0,
            };

            me.$vs.loading();
            this.$http.post(this.$server_url + 'cheque_registro_nuevo', datos)
                .then(res => {
                    me.$vs.loading.close();
                    if (res.data && res.data.status == 1) {
                        me.popupRegistroCheque = false;
                        me.$vs.notify({
                            text: 'Cheque registrado correctamente',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-check'
                        });
                        me.cargarCheques();
                    } else {
                        me.$vs.notify({
                            text: res.data && res.data.message ? res.data.message : 'No se pudo registrar el cheque',
                            color: 'danger',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        });
                    }
                })
                .catch(() => {
                    me.$vs.loading.close();
                    me.$vs.notify({
                        text: 'Error al registrar cheque',
                        color: 'danger',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    });
                });
        },
        abrirCobroCheque(cheque) {
            this.chequeSeleccionado = cheque;
            this.tabCobroCheque.cuenta = '';
            this.tabCobroCheque.numeroCuenta = cheque && cheque.chq_cuenta ? cheque.chq_cuenta : '';
            this.tabCobroCheque.numeroCheque = cheque && cheque.chq_numero ? cheque.chq_numero : '';
            this.tabCobroCheque.valor = cheque && cheque.chq_valor ? cheque.chq_valor : '';
            this.tabCobroCheque.fechaCobro = new Date().toISOString().substr(0, 10);
            this.tabCobroCheque.notasOfactura = '1';
            this.tabCobroCheque.documento = '';
            this.tabCobroCheque.banco = cheque && cheque.ban_codigo ? cheque.ban_codigo : '';
            this.tabCobroCheque.concepto = 'CLIENTE: ' + (this.datosCliente && this.datosCliente[0] && this.datosCliente[0].razonsocial ? this.datosCliente[0].razonsocial : '') + ' DOCUMENTO: ';
            this.popupCobroCheque = true;
            this.cargarCuentas();
            this.cargarDocumentosCobroChequeNuevo();
        },
        cargarDocumentosCobroChequeNuevo() {
            let me = this;
            let cliente = me.getClienteBusqueda();
            let periodo = me.periodoSelect && me.periodoSelect.idperiodoescolar ? me.periodoSelect.idperiodoescolar : '';
            let empresa = me.getEmpresaBusqueda();

            me.documentosCobroChequeNuevo = [];
            if (!cliente || !periodo || !empresa) {
                return;
            }

            this.$http.get(`${this.$server_url}get_facturasNotasxParametro?periodo=${periodo}&empresa=${empresa}&cliente=${cliente}&reporte=2`)
                .then(res => {
                    let datos = res.data || [];
                    me.documentosCobroChequeNuevo = datos
                        .filter(item => item.idtipodoc === 4 || item.idtipodoc === 3)
                        .map(item => {
                            let valor = item && item.ven_valor ? Number(item.ven_valor) : 0;
                            let abonado = item && item.ven_valor_abono ? Number(item.ven_valor_abono) : 0;
                            let saldo = valor - abonado;
                            if (saldo < 0) {
                                saldo = 0;
                            }
                            return {
                                ven_codigo: item.ven_codigo,
                                ven_valor: valor,
                                ven_valor_abono: abonado,
                                saldo_disponible: saldo,
                                abono_manual: 0,
                            };
                        });
                })
                .catch(() => {
                    me.documentosCobroChequeNuevo = [];
                });
        },
        validarDistribucionCheque(indexDoc) {
            let item = this.documentosCobroChequeNuevo[indexDoc];
            if (!item) {
                return;
            }
            let valor = item.abono_manual ? Number(item.abono_manual) : 0;
            let saldoDisponible = Number(item.saldo_disponible);
            if (valor < 0) {
                item.abono_manual = 0;
                return;
            }
            if (valor > saldoDisponible) {
                item.abono_manual = saldoDisponible;
            }
        },
        cargarCuentas() {
            let me = this;
            this.$http.get(this.$server_url + 'GetCuentasAll')
                .then(function(res) {
                    me.cuentas = res.data;
                })
                .catch(function() {
                    me.cuentas = [];
                });
        },
        agregarDocumentoAConcepto() {
            if (this.tabCobroCheque.documento) {
                this.tabCobroCheque.concepto = 'CLIENTE: ' + (this.datosCliente && this.datosCliente[0] && this.datosCliente[0].razonsocial ? this.datosCliente[0].razonsocial : '') + ' DOCUMENTO: ' + this.tabCobroCheque.documento;
            }
        },
        guardarCobroCheque() {
            let me = this;
            let cliente = me.getClienteBusqueda();
            let empresa = me.getEmpresaBusqueda();
            let periodo = me.periodoSelect && me.periodoSelect.idperiodoescolar ? me.periodoSelect.idperiodoescolar : '';
            let usuario = JSON.parse(localStorage.getItem('usuario'));

            if (!me.tabCobroCheque.cuenta) {
                me.$vs.notify({ text: 'Seleccione la cuenta destino del abono cheque', color: 'warning', iconPack: 'feather', icon: 'icon-alert-triangle' });
                return;
            }
            if (me.tabCobroCheque.notasOfactura === '') {
                me.$vs.notify({ text: 'Seleccione el destino del abono cheque', color: 'warning', iconPack: 'feather', icon: 'icon-alert-triangle' });
                return;
            }
            if (!me.tabCobroCheque.documento) {
                me.$vs.notify({ text: 'Ingrese el numero de documento del abono cheque', color: 'warning', iconPack: 'feather', icon: 'icon-alert-triangle' });
                return;
            }
            if (!me.tabCobroCheque.concepto || !me.tabCobroCheque.concepto.trim()) {
                me.$vs.notify({ text: 'Ingrese el concepto del abono cheque', color: 'warning', iconPack: 'feather', icon: 'icon-alert-triangle' });
                return;
            }
            if (Number(me.totalDistribuidoCobroChequeNuevo) !== Number(me.tabCobroCheque.valor)) {
                me.$vs.notify({ text: 'La suma distribuida debe coincidir con el valor del cheque', color: 'warning', iconPack: 'feather', icon: 'icon-alert-triangle' });
                return;
            }

            let formData = new FormData();
            formData.append('notasOfactura', me.tabCobroCheque.notasOfactura);
            formData.append('abono_fecha', me.tabCobroCheque.fechaCobro);
            formData.append('abono_tipo', 2);
            formData.append('abono_cuenta', me.tabCobroCheque.cuenta);
            formData.append('abono_documento', me.tabCobroCheque.documento);
            formData.append('abono_valor', me.tabCobroCheque.valor);
            formData.append('abono_cheque_numero', me.tabCobroCheque.numeroCheque);
            formData.append('abono_cheque_cuenta', me.tabCobroCheque.numeroCuenta);
            formData.append('abono_empresa', empresa);
            formData.append('abono_concepto', me.tabCobroCheque.concepto);
            formData.append('periodo', periodo);
            formData.append('user_created', usuario && usuario.idusuario ? usuario.idusuario : 0);
            formData.append('idClientePerseo', me.datosCliente && me.datosCliente[0] && me.datosCliente[0].clientesid ? me.datosCliente[0].clientesid : 0);
            formData.append('clienteCodigoPerseo', me.datosCliente && me.datosCliente[0] && me.datosCliente[0].clientescodigo ? me.datosCliente[0].clientescodigo : 0);
            formData.append('abono_cheque_banco', me.tabCobroCheque.banco);
            formData.append('abono_ruc_cliente', cliente);
            formData.append('estado', 1);
            formData.append('abono_ventas', JSON.stringify(me.documentosCobroChequeNuevo.map(item => ({
                ven_codigo: item.ven_codigo,
                ven_valor: item.ven_valor,
                ven_valor_abono: item.ven_valor_abono,
                abono_manual: item.abono_manual ? Number(item.abono_manual) : 0,
                saldo_disponible: item.saldo_disponible,
            }))));

            me.$vs.loading();
            this.$http.post(this.$server_url + 'cobro_cheque_registro_nuevo', formData)
                .then(function(res) {
                    me.$vs.loading.close();
                    if (res.data && res.data.status == 1) {
                        me.popupCobroCheque = false;
                        me.$vs.notify({ text: 'Se guardo correctamente', color: 'success', iconPack: 'feather', icon: 'icon-check' });
                        me.cargarCheques();
                        me.$emit('totalesActualizados');
                    } else {
                        me.$vs.notify({ text: res.data && res.data.message ? res.data.message : 'No se pudo registrar el cobro del cheque', color: 'danger', iconPack: 'feather', icon: 'icon-alert-triangle' });
                    }
                })
                .catch(function(error) {
                    me.$vs.loading.close();
                    me.$vs.notify({ text: error && error.response && error.response.data && error.response.data.message ? error.response.data.message : 'Error al cobrar cheque', color: 'danger', iconPack: 'feather', icon: 'icon-alert-triangle' });
                });
        },
        cambioEstadoCheque(chequeId, estado) {
            let me = this;
            let datos = {
                cheque_id: chequeId,
                estado: estado,
            };

            me.$vs.loading();
            this.$http.post(this.$server_url + 'estado_cheque', datos)
                .then(function(res) {
                    me.$vs.loading.close();
                    if (res.data && res.data.status == 1) {
                        me.$vs.notify({ text: res.data.message, color: 'success', iconPack: 'feather', icon: 'icon-check' });
                        me.cargarCheques();
                        me.$emit('totalesActualizados');
                    } else {
                        me.$vs.notify({ text: res.data && res.data.message ? res.data.message : 'No se pudo actualizar el cheque', color: 'warning', iconPack: 'feather', icon: 'icon-alert-triangle' });
                    }
                })
                .catch(function(error) {
                    me.$vs.loading.close();
                    me.$vs.notify({ text: error && error.response && error.response.data && error.response.data.message ? error.response.data.message : 'Error al actualizar el cheque', color: 'danger', iconPack: 'feather', icon: 'icon-alert-triangle' });
                });
        }
    }
}
</script>

<style scoped>
.acciones-cheque {
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.cheques-nuevo-wrap :deep(.con-vs-table .vs-table--header) {
    padding-top: 8px;
    padding-bottom: 8px;
}

.cheques-nuevo-wrap :deep(.con-vs-table) {
    font-size: 14px;
}

.cheques-nuevo-wrap :deep(.con-vs-table .vs-table--thead th) {
    font-size: 12px;
    padding: 8px 10px;
    text-transform: uppercase;
    letter-spacing: 0.3px;
    color: #2c3e50;
    font-weight: 700;
    background: #f8fafc;
    border-bottom: 1px solid #dde3ec;
}

.cheques-nuevo-wrap :deep(.con-vs-table .vs-table--tbody td) {
    padding: 8px 10px;
    border-bottom: 1px solid #f1f5f9;
    vertical-align: middle;
    color: #2c3e50;
}

.cheques-nuevo-wrap :deep(.con-vs-table .vs-table--tbody tr:hover) {
    background: #f8fafc;
}

.cheque-distribucion-row-disabled {
    opacity: 0.6;
    background: #f8fafc;
}

.cheque-distribucion-head {
    font-size: 10px;
    font-weight: 600;
    text-transform: uppercase;
    background: #f8fafc;
    padding: 7px 10px;
    border-radius: 6px;
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 8px;
    align-items: center;
    border: 1px solid #dde3ec;
}

.cheque-distribucion-row {
    font-size: 12px;
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 8px;
    align-items: center;
    padding: 8px 10px;
    border-bottom: 1px solid #f1f5f9;
}

.cheque-distribucion-row:last-child {
    border-bottom: none;
}

.cheque-distribucion-body {
    border: 1px solid #dde3ec;
    border-radius: 6px;
    max-height: 300px;
    overflow-y: auto;
}

.cheque-distribucion-footer {
    padding: 12px;
    background: #f8fafc;
    border-top: 1px solid #dde3ec;
    border-radius: 0 0 6px 6px;
    display: flex;
    justify-content: space-between;
    font-weight: 600;
    font-size: 12px;
}

.cheques-nuevo-wrap :deep(.vs-button) {
    min-height: 32px;
    padding: 0.4rem 0.9rem;
    border-radius: 6px;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.2px;
    text-transform: uppercase;
}


.cheques-nuevo-wrap :deep(.vs-popup--content) {
    padding: 16px 18px;
}

.popup-cobranza-estandar :deep(.con-vs-popup) {
    border-radius: 10px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12);
}

.popup-cobranza-estandar :deep(.vs-popup--content) {
    padding: 14px 16px;
}

.popup-cobranza-estandar :deep(.vs-button) {
    min-height: 32px !important;
    padding: 0.4rem 0.9rem !important;
    border-radius: 6px !important;
    font-size: 11px !important;
    font-weight: 600 !important;
    letter-spacing: 0.2px !important;
    text-transform: uppercase;
}

.popup-cobranza-estandar :deep(.vs-table) {
    font-size: 12px;
}

.popup-cobranza-estandar :deep(.vs-table thead th) {
    font-size: 10px;
    text-transform: uppercase;
    letter-spacing: 0.3px;
    color: #2c3e50;
    font-weight: 700;
    background: #f8fafc;
    padding: 8px 10px;
    border-bottom: 1px solid #dde3ec;
}

.popup-cobranza-estandar :deep(.vs-table tbody td) {
    padding: 8px 10px;
    vertical-align: middle;
    border-bottom: 1px solid #f1f5f9;
}

.cheque-input-mini {
    min-height: 32px;
    padding: 6px 8px;
    border-radius: 4px;
    font-size: 12px;
}
.ch-nota { font-size: 13.5px; color: #475569; margin-top: 4px; }
.ch-etq { display: inline-block; margin: 2px 6px 2px 0; padding: 3px 10px; border-radius: 4px; border: 1px solid transparent; font-size: 13px; font-weight: 700; line-height: 1.25; }
.ch-etq-ok { background: #dcf3e6; color: #135c37; border-color: #94d3ae; }
.ch-etq-warn { background: #fff0cf; color: #7a4a00; border-color: #f0cd7c; }
.ch-etq-contifico { background: #d9f3f7; color: #075f6c; border-color: #9fd9e3; }
.ch-etq-perseo { background: #ece6ff; color: #4527a8; border-color: #c9b9f5; }
.ch-fecha { font-size: 13.5px; font-weight: 700; margin-top: 4px; }
.ch-fecha-espera { color: #b45309; }
.ch-fecha-listo { color: #135c37; }
.ch-facturas { margin-top: 16px; border: 1px solid #cbd5e1; border-radius: 5px; background: #f8fafc; }
.ch-facturas-btn { width: 100%; text-align: left; padding: 12px 16px; background: transparent; border: 0; font-size: 15px; font-weight: 700; color: #075f6c; cursor: pointer; }
.ch-facturas-cuerpo { padding: 4px 16px 16px; }
.ch-tabla { width: 100%; border-collapse: collapse; font-size: 14px; background: #fff; border: 1px solid #e2e8f0; margin-top: 8px; }
.ch-tabla th { background: #eef2f7; font-size: 12px; text-transform: uppercase; letter-spacing: .04em; padding: 8px 10px; text-align: left; color: #475569; }
.ch-tabla td { padding: 8px 10px; border-top: 1px solid #e2e8f0; }
.ch-tabla .r { text-align: right; }
.ch-mono { font-family: Consolas, monospace; }
.ch-copiar { border: 1px solid #cbd5e1; background: #fff; border-radius: 4px; padding: 1px 7px; color: #475569; cursor: pointer; margin-left: 4px; }
.ch-copiar:hover { background: #eef3fa; border-color: #1e6fd9; }
</style>

<style>
/* Tabla de cheques con el estilo de las pantallas nuevas: esquinas de 5 px, cabecera marcada, botones planos */
.cheques-nuevo-wrap .vs-table--content { border-radius: 5px; border: 1px solid #d5dde8; box-shadow: none; }
.cheques-nuevo-wrap .vs-table--header { padding: 10px 12px; }
.cheques-nuevo-wrap .vs-table--search-input { border-radius: 5px !important; border: 1px solid #b6c2d4 !important; font-size: 14px; }
.cheques-nuevo-wrap .vs-table th.vs-table--thead-th, .cheques-nuevo-wrap .vs-table--thead th { background: #f1f5f9; color: #334155; font-size: 12.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; border-bottom: 2px solid #cbd5e1; padding: 12px 10px; }
.cheques-nuevo-wrap .vs-table--tbody-table .tr-values td { font-size: 14px; color: #1e293b; padding: 12px 10px; vertical-align: top; border-bottom: 1px solid #e2e8f0; }
.cheques-nuevo-wrap .vs-table--tbody-table .tr-values:hover td { background: #f8fafc; }
.cheques-nuevo-wrap .ch-cantidad { display: inline-block; padding: 5px 14px; border-radius: 4px; background: #e6eaf0; border: 1px solid #b9c4d3; color: #2b394c; font-size: 14px; font-weight: 600; }
.cheques-nuevo-wrap .ch-btn { display: inline-flex; align-items: center; gap: 7px; padding: 8px 16px; border-radius: 5px; border: 1px solid transparent; font-size: 14px; font-weight: 700; cursor: pointer; line-height: 1.2; }
.cheques-nuevo-wrap .ch-btn-primario { background: #1e6fd9; border-color: #1e6fd9; color: #fff; }
.cheques-nuevo-wrap .ch-btn-primario:hover { background: #1a5fb9; }
.cheques-nuevo-wrap .ch-btn-ok { background: #1f8a4c; border-color: #1f8a4c; color: #fff; }
.cheques-nuevo-wrap .ch-btn-ok:hover { background: #176b3a; }
.cheques-nuevo-wrap .ch-btn-peligro { background: #fff; border-color: #c0392b; color: #a52a1e; }
.cheques-nuevo-wrap .ch-btn-peligro:hover { background: #c0392b; color: #fff; }
.cheques-nuevo-wrap .ch-btn-borde { background: #fff; border-color: #1e6fd9; color: #1a4f9c; }
.cheques-nuevo-wrap .ch-btn-borde:hover { background: #1e6fd9; color: #fff; }
.cheques-nuevo-wrap .acciones-cheque { display: flex; flex-direction: column; align-items: stretch; gap: 8px; }
.cheques-nuevo-wrap .ch-etq-err { background: #fde2e0; color: #9b1c1c; border-color: #f3a9a4; }
.cheques-nuevo-wrap .ch-etq-info { background: #dbeafe; color: #1a3f8c; border-color: #a4c3f2; }
.cheques-nuevo-wrap .ch-grande { font-size: 16px; font-weight: 700; color: #0f172a; }
.cheques-nuevo-wrap .ch-ayuda { margin: 0 0 10px; font-size: 13.5px; color: #64748b; }
.cheques-nuevo-wrap .ch-ayuda i { color: #1e6fd9; margin-right: 4px; }
.cheques-nuevo-wrap .ch-dato { display: flex; align-items: baseline; flex-wrap: wrap; gap: 5px; margin-bottom: 4px; font-size: 14px; }
.cheques-nuevo-wrap .ch-k { font-size: 13.5px; font-weight: 600; color: #64748b; }
.cheques-nuevo-wrap .ch-k::after { content: ':'; }
.cheques-nuevo-wrap .ch-v { font-weight: 700; color: #0f172a; }
.cheques-nuevo-wrap .ch-v-alerta { color: #b45309; }
.cheques-nuevo-wrap .ch-mono { font-family: Consolas, monospace; }
.cheques-nuevo-wrap .ch-btn-neutro { background: #fff; border-color: #475569; color: #1e293b; }
.cheques-nuevo-wrap .ch-btn-neutro:hover { background: #334155; border-color: #334155; color: #fff; }
.cheques-nuevo-wrap .ch-copiar { border: 1px solid #cbd5e1; background: #fff; border-radius: 4px; padding: 1px 7px; color: #475569; cursor: pointer; margin-left: 4px; font-size: 13px; }
.cheques-nuevo-wrap .ch-copiar:hover { background: #eef3fa; border-color: #1e6fd9; color: #1a4f9c; }
</style>
