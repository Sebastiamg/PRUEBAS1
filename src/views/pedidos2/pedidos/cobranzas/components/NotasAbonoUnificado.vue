<template>
<div class="abonos-nuevo-container p-3">
    <div v-if="menu != 0" class="mb-4">
        <button type="button" class="na-btn" @click="menu = 0;"><i class="fas fa-arrow-left"></i> Volver a la lista</button>
    </div>

    <!-- LISTA PRINCIPAL -->
    <div v-if="menu == 0" class="na">
        <div class="na-cabecera">
            <div>
                <div class="na-titulo">Historial de abonos (Notas)</div>
                <div class="na-sub">Pulse «Ver detalles» para ver a qué documentos se aplicó cada abono.</div>
            </div>
            <div class="na-resumen">
                <div class="na-kpi"><span>Abonos activos</span><b>{{ activos.length }}</b></div>
                <div class="na-kpi na-kpi-ok"><span>Valor activo</span><b>{{ dinero(sumaActivos) }}</b></div>
                <div class="na-kpi na-kpi-err"><span>Anulados</span><b>{{ anulados }}</b></div>
            </div>
        </div>

        <div class="na-filtros">
            <div class="na-chips">
                <span class="na-etq">Mostrar:</span>
                <button type="button" class="na-chip" :class="{ 'na-chip-activo': filtroOrigen === 'todos' }" @click="filtroOrigen = 'todos'; pagina = 1">Todos ({{ filas.length }})</button>
                <button v-for="o in origenes" :key="o.clave" type="button" class="na-chip" :class="{ 'na-chip-activo': filtroOrigen === o.clave }" @click="filtroOrigen = o.clave; pagina = 1">{{ o.nombre }} ({{ o.cantidad }})</button>
            </div>
            <input class="na-buscar" type="text" v-model="busqueda" @input="pagina = 1" placeholder="Buscar abono, comprobante o cuenta" />
        </div>

        <div class="na-tabla-wrap">
            <table class="na-tabla" :class="{ 'na-hay-abiertas': hayAbiertas }">
                <thead>
                    <tr><th style="width:30px"></th><th>Origen</th><th>Abono N°</th><th>Fecha</th><th>Tipo</th><th class="r">Valor</th><th>Estado</th><th>Acciones</th></tr>
                </thead>
                <tbody>
                    <tr v-if="!visibles.length"><td colspan="8" class="na-vacio">No hay abonos con ese filtro.</td></tr>
                    <template v-for="tr in visibles">
                        <tr :key="tr.abono_id" class="na-fila" :class="{ 'na-fila-abierta': abiertos[tr.abono_id], 'na-fila-anulada': tr.abono_estado == 1 }" @click="alternar(tr.abono_id)">
                            <td class="na-flecha"><i class="feather" :class="abiertos[tr.abono_id] ? 'icon-chevron-down' : 'icon-chevron-right'"></i></td>
                            <td><span class="na-origen" :class="'na-origen-' + tr.info.origen">{{ nombreOrigen(tr.info.origen) }}</span></td>
                            <td><b>{{ tr.abono_id }}</b></td>
                            <td class="na-nowrap">{{ soloFecha(tr.abono_fecha) }}</td>
                            <td>{{ tr.tipoNombre }}<span v-if="tr.abono_documento" class="na-muted"> #{{ tr.abono_documento }}</span></td>
                            <td class="r"><b>{{ dinero(tr.abono_notas) }}</b></td>
                            <td><span v-if="tr.abono_estado == 1" class="na-estado na-estado-err">Anulado</span><span v-else class="na-estado na-estado-ok">Activo</span></td>
                            <td class="na-acciones" @click.stop>
                                <button type="button" class="na-btn na-btn-chico" @click="alternar(tr.abono_id)"><i class="fas" :class="abiertos[tr.abono_id] ? 'fa-eye-slash' : 'fa-eye'"></i> {{ abiertos[tr.abono_id] ? 'Ocultar' : 'Ver detalles' }}</button>
                                <template v-if="tr.abono_estado != 1 && tr.estadoPerseo == 0 && (userRoot || AdminFacturador) && tr.info.origen !== 'contifico'">
                                    <button type="button" class="na-btn na-btn-chico na-btn-borde" title="Modificar este abono" @click="irEditar(tr)"><i class="fas fa-pen"></i> Editar</button>
                                    <button type="button" class="na-btn na-btn-chico na-btn-peligro" title="Anular este abono" @click="abono_id = ''; AnularAbono(tr)"><i class="fas fa-ban"></i> Anular</button>
                                </template>
                            </td>
                        </tr>
                        <tr v-if="abiertos[tr.abono_id]" :key="tr.abono_id + '-det'" class="na-detalle">
                            <td></td>
                            <td colspan="7">
                                <div class="na-datos">
                                    <span><b>Estado:</b> <span class="na-estado" :class="'na-estado-' + tr.info.clase">{{ tr.info.estado }}</span></span>
                                    <span><b>Cuenta:</b> {{ tr.cue_pag_nombre || (tr.info.origen === 'contifico' ? 'Caja (Contífico)' : '—') }}</span>
                                    <span><b>Comprobante:</b> {{ tr.abono_documento || '—' }}</span>
                                    <span v-if="tr.abono_cheque_numero"><b>Cheque N°:</b> {{ tr.abono_cheque_numero }}</span>
                                    <span><b>Creado por:</b> {{ tr.usuario_creador || '—' }}</span>
                                </div>
                                <div v-if="tr.info.origen === 'contifico'" class="na-aviso"><i class="fas fa-info-circle"></i> Cobro registrado en Contífico: aquí solo se consulta; no se edita ni se anula desde la plataforma.</div>
                                <table v-if="tr.aplicado.length" class="na-mini">
                                    <thead><tr><th>Documento al que se aplicó</th><th>Tipo</th><th>Factura</th><th class="r">Valor aplicado</th></tr></thead>
                                    <tbody>
                                        <tr v-for="x in tr.aplicado" :key="x.ven_codigo">
                                            <td><b class="na-mono">{{ x.ven_codigo }}</b></td>
                                            <td>{{ tipoDoc(x.ven_codigo) }}</td>
                                            <td class="na-mono">{{ facturaDoc(x.ven_codigo) }}</td>
                                            <td class="r"><b>{{ dinero(x.valor) }}</b></td>
                                        </tr>
                                    </tbody>
                                    <tfoot><tr><td colspan="3" class="r"><b>Total aplicado</b></td><td class="r"><b>{{ dinero(totalAplicado(tr)) }}</b></td></tr></tfoot>
                                </table>
                                <div v-else class="na-muted">Este abono no tiene distribución por documento registrada.</div>
                            </td>
                        </tr>
                    </template>
                </tbody>
            </table>
        </div>

        <div v-if="totalPaginas > 1" class="na-paginas">
            <button type="button" class="na-btn" :disabled="pagina <= 1" @click="pagina--">Anterior</button>
            <span>Página <b>{{ pagina }}</b> de {{ totalPaginas }}</span>
            <button type="button" class="na-btn" :disabled="pagina >= totalPaginas" @click="pagina++">Siguiente</button>
        </div>
    </div>

    <!-- EDIT FORM -->
    <div v-if="menu == 1" class="bg-white rounded-xl shadow-sm border border-gray-100 p-4 lg:p-5 max-w-4xl mx-auto">
        <h3 class="text-lg font-bold mb-4 text-gray-800 border-b pb-2">Editar Abono</h3>
        
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
                <label class="block text-sm font-semibold text-gray-600 mb-2">Fecha Abono</label>
                <flat-pickr :config="configdateTimePicker" v-model="datosEditar.abono_fecha" placeholder="Fecha de Abono" class="w-full border rounded p-2 text-gray-700 focus:outline-none focus:border-primary" :disabled="esChequeEnEdicion" />
            </div>

            <div>
                <label class="block text-sm font-semibold text-gray-600 mb-2">Destino</label>
                <div class="flex items-center gap-4 mt-2">
                    <vs-radio v-model="datosEditar.notasOfactura" vs-name="radiosNotas" vs-value="1">Notas</vs-radio>
                    <vs-radio v-model="datosEditar.notasOfactura" vs-name="radiosNotas" vs-value="0" disabled>Facturas</vs-radio>
                </div>
            </div>

            <div>
                <label class="block text-sm font-semibold text-gray-600 mb-2">Valor Abono</label>
                <vs-input v-model="datosEditar.abono_notas" type="number" class="w-full" :disabled="esChequeEnEdicion" />
            </div>

            <div>
                <label class="block text-sm font-semibold text-gray-600 mb-2">Tipo de Abono</label>
                <v-select :options="tipoOpciones" :reduce="tipoOpciones => tipoOpciones.value" label="label" placeholder="--Seleccione--" v-model="datosEditar.abono_tipo" class="w-full" :disabled="esChequeEnEdicion" />
            </div>

            <div>
                <label class="block text-sm font-semibold text-gray-600 mb-2">Cuenta destino</label>
                <v-select :options="Cuentas" :reduce="Cuentas => Cuentas.cue_pag_codigo" label="cue_pag_nombre" placeholder="--Seleccione--" v-model="datosEditar.abono_cuenta" class="w-full" />
            </div>

            <div>
                <label class="block text-sm font-semibold text-gray-600 mb-2">Documento / Comprobante</label>
                <vs-input v-model="datosEditar.abono_documento" class="w-full" />
            </div>

            <div class="md:col-span-2">
                <label class="block text-sm font-semibold text-gray-600 mb-2">Concepto / Observación</label>
                <vs-textarea v-model="datosEditar.abono_concepto" class="w-full" />
            </div>

            <div class="md:col-span-2">
                <label class="block text-sm font-semibold text-gray-600 mb-2">Distribución por documento</label>
                <div class="abono-edit-distribucion-head">
                    <span class="font-semibold">Total distribuido: ${{ Number(totalDistribuidoEditarAbono).toFixed(2) }}</span>
                    <span class="font-semibold">Valor abono: ${{ Number(datosEditar.abono_notas ? datosEditar.abono_notas : 0).toFixed(2) }}</span>
                </div>
                <div v-if="esChequeEnEdicion" class="abono-edit-nota-cheque">
                    En cheques solo puedes ajustar la distribución por documento. La fecha, el valor y el tipo permanecen fijos.
                </div>
                <div v-if="documentosAbonoEditarNuevo.length > 0" class="abono-edit-distribucion-body">
                    <div v-for="(doc, indexDoc) in documentosAbonoEditarNuevo" :key="doc.ven_codigo || indexDoc" class="abono-edit-distribucion-row" :class="{ 'abono-edit-distribucion-row-disabled': Number(doc.saldo_disponible) <= 0 }">
                        <span>{{ doc.ven_codigo }}</span>
                        <span>$ {{ Number(doc.saldo_disponible).toFixed(2) }}</span>
                        <vs-input type="number" class="abono-edit-input-mini" v-model="doc.abono_manual" min="0" :max="doc.saldo_disponible" :disabled="Number(doc.saldo_disponible) <= 0" @input="validarDistribucionEditar(indexDoc)" />
                    </div>
                </div>
                <div v-else class="abono-edit-empty">No hay documentos disponibles para distribución.</div>
            </div>
        </div>

        <div class="mt-6 flex justify-end gap-2 border-t pt-3">
            <button type="button" class="na-btn na-btn-peligro" @click="menu = 0">Cancelar</button>
            <button type="button" class="na-btn na-btn-primario" @click="guardarCambios"><i class="fas fa-check"></i> Guardar cambios</button>
        </div>
    </div>
    <div v-if="menu == 2">

    </div>
    <vs-popup v-if="promptVisible" title="Abonos Eliminación" :active.sync="promptVisible" class="popophijo">
        <vs-row>
            <vs-col vs-align="center" vs-lg="12" vs-sm="12" vs-xs="12" style="text-align: center;">
                <b style="font-size: 15px">Confirmar Eliminación De Abono</b>
            </vs-col>
            <vs-col vs-justify="center" vs-align="center" vs-lg="6" vs-sm="6" vs-xs="6">
                <vs-row vs-type="flex" vs-justify="center" vs-w="12">
                    ¿Estás seguro que deseas eliminar el abono con ID {{ abono_id.abono_id }}?
                </vs-row>
                <br><br>
                <vs-col vs-type="flex" vs-justify="center" vs-align="center" vs-w="12" class="mt-2">
                    <vs-button @click="eliminarAbono(abono_id)" color="danger" type="relief">Aceptar</vs-button>
                    <vs-button @click="cancelarEliminarAbono()" color="success" type="relief">Cancelar</vs-button>
                </vs-col>
            </vs-col>
        </vs-row>
    </vs-popup>
    <vs-popup v-if="Anularpopup" title="Abonos Anulacion" :active.sync="Anularpopup" class="popophijo">
        <vs-row>
            <vs-col vs-align="center" vs-lg="12" vs-sm="12" vs-xs="12" style="text-align: center;">
                <b style="font-size: 15px">Confirmar La Anulación del abono</b>
            </vs-col>
            <vs-col vs-justify="center" vs-align="center" vs-lg="12" vs-sm="12" vs-xs="12">
                <vs-row vs-type="flex" vs-justify="center" vs-w="12">
                    ¿Estás seguro que deseas anular el abono N°{{ abono_id.abono_id }}?
                </vs-row>
                <br><br>
                <vs-col vs-type="flex" vs-justify="center" vs-align="center" vs-w="12" class="mt-2">
                    <vs-button @click="Anular(abono_id)" color="danger" type="relief" class="mr-4">Aceptar</vs-button>
                    <vs-button @click="Anularpopup=false" color="success" type="relief">Cancelar</vs-button>
                </vs-col>
            </vs-col>
        </vs-row>
    </vs-popup>
</div>
</template>

    
<script>
import {
    mapState
} from "vuex";
import vSelect from "vue-select";
import { infoAbono, nombreTipoDoc, NOMBRE_ORIGEN } from './origenDocumento.js';
import flatPickr from 'vue-flatpickr-component';

export default {
    components: {
        "v-select": vSelect,
        flatPickr,
    },
    data() {
        return {
            menu: 0,
            promptVisible: false,
            Anularpopup: false,
            ObjectSelected: '',
            usuario: [],
            Cuentas: [],
            datosEditar: {
                abono_id: '',
                abono_fecha: '',
                abono_notas: '',
                abono_tipo: '',
                abono_documento: '',
                abono_concepto: '',
                abono_cuenta: '',
                notasOfactura:'',
            },
            documentosAbonoEditarNuevo: [],
            tipoOpciones: [{
                    label: 'Depósito',
                    value: 0
                },
                {
                    label: 'Transferencia',
                    value: 1
                },
                {
                    label: 'Cheque',
                    value: 2
                },
            ],
            configdateTimePicker: {
                enableTime: true,
                dateFormat: 'Y-m-d',
                onChange: this.onDateChange,
            },
            arregloAbonoNotas: [],
            datoperiodo: 0,
            datoempresa: 0,
            datocliente: '',
            abono_id: '',
            // lista nueva
            docsCliente: [],
            abiertos: {},
            filtroOrigen: 'todos',
            busqueda: '',
            pagina: 1,
            tamano: 10,
        };
    },
    created() {
        let me = this
        me.usuario = JSON.parse(localStorage.getItem("usuario"))
    },
    props: {
        periodo: {
            type: Number,
            default: 0,
        },
        empresa: {
            type: Number,
            default: 0,
        },
        cliente: {
            type: [String, Number],
            default: 0,
        },
    },
    computed: {
        ...mapState(["auth", 'userRoot', 'susuario', 'userAsesor', 'AdminBodega', 'AdminFacturador']),
        filas() {
            return this.arregloAbonoNotas.map(a => Object.assign({}, a, {
                info: infoAbono(a),
                tipoNombre: { 0: 'Depósito', 1: 'Transferencia', 2: 'Cheque', 3: 'Retención', 4: 'Cruce' }[Number(a.abono_tipo)] || 'Otro',
                aplicado: this.aplicadoDe(a.abono_ventas)
            }));
        },
        activos() { return this.filas.filter(f => Number(f.abono_estado) !== 1); },
        sumaActivos() { return this.activos.reduce((s, f) => s + (parseFloat(f.abono_notas) || 0), 0); },
        anulados() { return this.filas.length - this.activos.length; },
        origenes() {
            const cuenta = {};
            this.filas.forEach(f => { cuenta[f.info.origen] = (cuenta[f.info.origen] || 0) + 1; });
            return ['perseo', 'contifico', 'plataforma'].filter(k => cuenta[k]).map(k => ({ clave: k, nombre: NOMBRE_ORIGEN[k], cantidad: cuenta[k] }));
        },
        filtrados() {
            const q = this.busqueda.trim().toLowerCase();
            return this.filas.filter(f => {
                if (this.filtroOrigen !== 'todos' && f.info.origen !== this.filtroOrigen) return false;
                return !q || [f.abono_id, f.abono_documento, f.cue_pag_nombre, f.abono_cheque_numero].join(' ').toLowerCase().indexOf(q) !== -1;
            });
        },
        totalPaginas() { return Math.max(1, Math.ceil(this.filtrados.length / this.tamano)); },
        visibles() { return this.filtrados.slice((this.pagina - 1) * this.tamano, this.pagina * this.tamano); },
        hayAbiertas() { return Object.keys(this.abiertos).some(k => this.abiertos[k]); },
        totalDistribuidoEditarAbono() {
            let total = 0;
            for (let i = 0; i < this.documentosAbonoEditarNuevo.length; i++) {
                total += this.documentosAbonoEditarNuevo[i].abono_manual ? Number(this.documentosAbonoEditarNuevo[i].abono_manual) : 0;
            }
            return Number(total.toFixed(2));
        },
        esChequeEnEdicion() {
            return Number(this.datosEditar.abono_tipo) === 2;
        },
        abonoVentasEditarJson() {
            return this.documentosAbonoEditarNuevo.map(item => {
                return {
                    ven_codigo: item.ven_codigo,
                    abono_manual: item.abono_manual ? Number(item.abono_manual) : 0,
                    saldo_disponible: item.saldo_disponible ? Number(item.saldo_disponible) : 0,
                    ven_valor: item.ven_valor ? Number(item.ven_valor) : 0,
                    ven_valor_abono: item.ven_valor_abono ? Number(item.ven_valor_abono) : 0,
                };
            });
        },
    },
    mounted() {
        let me = this;
        me.datoperiodo = me.periodo;
        me.datoempresa = me.empresa;
        me.datocliente = me.cliente;
        me.obtenerAbonosFacturas('notas')
        me.cargarDocsCliente();
        me.GetCuentasAll();

    },
    methods: {
        nombreOrigen(o) { return NOMBRE_ORIGEN[o] || o; },
        dinero(n) { return '$ ' + (parseFloat(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); },
        soloFecha(f) { return f ? String(f).substring(0, 10) : ''; },
        alternar(id) { this.$set(this.abiertos, id, !this.abiertos[id]); },
        aplicadoDe(raw) {
            let d = raw;
            if (typeof raw === 'string') { try { d = JSON.parse(raw); } catch (e) { d = null; } }
            if (!Array.isArray(d)) return [];
            return d.map(x => ({ ven_codigo: x.ven_codigo, valor: parseFloat(x.valor_pago !== undefined ? x.valor_pago : x.abono_manual) || 0 })).filter(x => x.ven_codigo && x.valor > 0);
        },
        totalAplicado(a) { return a.aplicado.reduce((s, x) => s + x.valor, 0); },
        docDe(codigo) { return this.docsCliente.find(d => d.ven_codigo === codigo) || null; },
        tipoDoc(codigo) { const d = this.docDe(codigo); return d ? d.tipo : nombreTipoDoc(0); },
        facturaDoc(codigo) { const d = this.docDe(codigo); return d && d.factura ? d.factura : '—'; },
        cargarDocsCliente() {
            const me = this;
            if (!me.datoperiodo || !me.datoempresa || !me.datocliente) return;
            me.$http.get(me.$server_url + 'api/cobranzas/unificadas/documentos', { params: { empresa: me.datoempresa, periodo: me.datoperiodo, cliente: me.datocliente } })
                .then(res => { me.docsCliente = res.data.documentos || []; })
                .catch(() => { me.docsCliente = []; });
        },
        GetCuentasAll() {
            let me = this;
            this.$vs.loading();
            this.$http.get(this.$server_url + 'GetCuentasAll')
                .then(res => {
                    me.Cuentas = res.data.filter(cuentas => cuentas.cue_pag_estado != 1)
                    this.$vs.loading.close();
                })
                .catch(function (error) {
                    console.log(error + ' error');
                    me.$vs.loading.close();
                });
        },
        onDateChange(selectedDates, dateStr, instance) {
            instance.close();
        },
        obtenerMapaDistribucionAnterior(abonoVentasRaw) {
            let mapa = {};
            if (!abonoVentasRaw) {
                return mapa;
            }

            let distribucion = [];
            if (typeof abonoVentasRaw === 'string') {
                try {
                    distribucion = JSON.parse(abonoVentasRaw);
                } catch (e) {
                    distribucion = [];
                }
            } else if (Array.isArray(abonoVentasRaw)) {
                distribucion = abonoVentasRaw;
            }

            if (!Array.isArray(distribucion)) {
                return mapa;
            }

            for (let i = 0; i < distribucion.length; i++) {
                let item = distribucion[i];
                let codigo = item && item.ven_codigo ? String(item.ven_codigo) : '';
                let valor = item && item.abono_manual ? Number(item.abono_manual) : 0;
                if (codigo && valor > 0) {
                    if (!mapa[codigo]) {
                        mapa[codigo] = 0;
                    }
                    mapa[codigo] += valor;
                }
            }

            return mapa;
        },
        cargarDocumentosParaEditar(tr) {
            let me = this;
            me.documentosAbonoEditarNuevo = [];
            let mapaAnterior = me.obtenerMapaDistribucionAnterior(tr.abono_ventas);
            this.$vs.loading();
            this.$http.get(this.$server_url + 'get_facturasNotasxParametro?periodo=' + me.datoperiodo + '&empresa=' + me.datoempresa + '&cliente=' + me.datocliente + '&reporte=0')
                .then(res => {
                    let docs = Array.isArray(res.data)
                        ? res.data.filter(doc => Number(doc.idtipodoc) === 3 || Number(doc.idtipodoc) === 4)
                        : [];
                    let codigosCargados = {};
                    me.documentosAbonoEditarNuevo = docs.map(doc => {
                        let codigo = doc && doc.ven_codigo ? String(doc.ven_codigo) : '';
                        let valor = doc && doc.ven_valor ? Number(doc.ven_valor) : 0;
                        let abonado = doc && doc.ven_valor_abono ? Number(doc.ven_valor_abono) : 0;
                        let asignadoAnterior = mapaAnterior[codigo] ? Number(mapaAnterior[codigo]) : 0;
                        let saldo = valor - abonado + asignadoAnterior;
                        if (saldo < 0) {
                            saldo = 0;
                        }
                        if (asignadoAnterior > saldo) {
                            asignadoAnterior = saldo;
                        }
                        codigosCargados[codigo] = true;
                        return {
                            ven_codigo: codigo,
                            ven_valor: valor,
                            ven_valor_abono: abonado,
                            saldo_disponible: Number(saldo.toFixed(2)),
                            abono_manual: Number(asignadoAnterior.toFixed(2)),
                        };
                    });

                    let codigosAnteriores = Object.keys(mapaAnterior);
                    for (let i = 0; i < codigosAnteriores.length; i++) {
                        let codigoAnterior = codigosAnteriores[i];
                        if (!codigosCargados[codigoAnterior]) {
                            let valorAnterior = Number(mapaAnterior[codigoAnterior]);
                            me.documentosAbonoEditarNuevo.push({
                                ven_codigo: codigoAnterior,
                                ven_valor: valorAnterior,
                                ven_valor_abono: 0,
                                saldo_disponible: Number(valorAnterior.toFixed(2)),
                                abono_manual: Number(valorAnterior.toFixed(2)),
                            });
                        }
                    }

                    this.$vs.loading.close();
                })
                .catch(() => {
                    this.$vs.loading.close();
                    me.$vs.notify({
                        text: 'No se pudieron cargar los documentos para la distribución.',
                        color: 'warning',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    });
                });
        },
        validarDistribucionEditar(indexDoc) {
            let item = this.documentosAbonoEditarNuevo[indexDoc];
            if (!item) {
                return;
            }
            let ingreso = item.abono_manual ? Number(item.abono_manual) : 0;
            let saldoDisponible = Number(item.saldo_disponible);
            if (ingreso < 0) {
                item.abono_manual = 0;
                return;
            }
            if (ingreso > saldoDisponible) {
                item.abono_manual = Number(saldoDisponible.toFixed(2));
            }
        },
        guardarCambios() {
            let me = this;

            if (!me.datosEditar.abono_notas || Number(me.datosEditar.abono_notas) <= 0) {
                me.$vs.notify({
                    text: 'El valor del abono debe ser mayor a 0.',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                });
                return;
            }

            if (me.documentosAbonoEditarNuevo.length == 0) {
                me.$vs.notify({
                    text: 'No hay documentos para distribuir este abono.',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                });
                return;
            }

            if (Number(me.totalDistribuidoEditarAbono) !== Number(me.datosEditar.abono_notas)) {
                me.$vs.notify({
                    text: 'La suma distribuida debe coincidir con el valor del abono.',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                });
                return;
            }

            this.$vs.loading();

            let formData = new FormData();
            formData.append("abono_id", me.datosEditar.abono_id);
            formData.append("abono_fecha", me.datosEditar.abono_fecha);
            formData.append("abono_notas", me.datosEditar.abono_notas);
            formData.append("notasOfactura", me.datosEditar.notasOfactura);
            formData.append("abono_tipo", me.datosEditar.abono_tipo);
            formData.append("abono_documento", me.datosEditar.abono_documento);
            formData.append("abono_concepto", me.datosEditar.abono_concepto);
            formData.append("abono_cuenta", me.datosEditar.abono_cuenta);
            formData.append("abono_ventas", JSON.stringify(me.abonoVentasEditarJson));
            formData.append("abono_empresa", me.datoempresa);
            formData.append("periodo", me.datoperiodo);
            formData.append("abono_ruc_cliente", me.datocliente);
            formData.append('user_created', me.usuario.idusuario);
            this.$http.post(this.$server_url + 'modificarAbonoNotas', formData)
                .then(res => {
                    me.$vs.loading.close(); // Cierra el loading
                    if (res.data.status === 0) {
                        me.$vs.notify({
                            text: res.data.message,
                            color: 'warning',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        });
                    } else if (res.data.status === 1) {
                        me.$vs.notify({
                            text: res.data.message,
                            color: 'primary',
                            iconPack: 'feather',
                            icon: 'icon-check'
                        });
                        me.menu = 0;
                        me.obtenerAbonosFacturas('notas')
                        me.$emit('actualizarTodo', true);
                    }
                })
                .catch(error => {
                    // me.$vs.loading.close(); // Cierra el loading en caso de error
                    // me.$vs.notify({
                    //     text: 'Error al guardar',
                    //     color: 'warning',
                    //     iconPack: 'feather',
                    //     icon: 'icon-alert-triangle'
                    // });
                });
        },
        irEditar(tr) {
            let me = this;
            me.datosEditar.abono_id = tr.abono_id;
            me.datosEditar.abono_fecha = tr.abono_fecha;
            me.datosEditar.abono_notas = tr.abono_notas;
            me.datosEditar.abono_tipo = tr.abono_tipo;
            me.datosEditar.abono_documento = tr.abono_documento;
            me.datosEditar.abono_cuenta = tr.abono_cuenta * 1;
            me.datosEditar.abono_concepto = tr.abono_concepto;
            me.datosEditar.notasOfactura = 1;
            me.cargarDocumentosParaEditar(tr);
            me.menu = 1
        },
        AnularAbono(tr) {
            let me = this;
            me.abono_id = tr;
            me.Anularpopup = true;
        },
        Anular(abono) {
            let me = this;
            this.$http.post(this.$server_url + 'anularAbono?', {
                    abono_id: abono.abono_id,
                    usuario: this.usuario.idusuario
                })
                .then(res => {
                    if (res.data.message) {
                        this.$vs.notify({
                            text: res.data.message,
                            color: "success",
                            iconPack: "feather",
                            icon: "icon-check-circle",
                        });
                    } else {
                        this.$vs.notify({
                            text: 'Abono anulado correctamente',
                            color: "success",
                            iconPack: "feather",
                            icon: "icon-check-circle",
                        });
                    }
                    me.obtenerAbonosFacturas('facturas')
                    me.menu = 0;
                    me.Anularpopup = false;

                })
                .catch(error => {
                    this.$vs.notify({
                        text: 'Error al anular el abono',
                        color: "danger",
                        iconPack: "feather",
                        icon: "icon-alert-circle",
                    });
                });

        },
        obtenerAbonosFacturas(documento) {
            let me = this;
            this.$vs.loading();
            this.$http.get(this.$server_url + 'obtenerAbonos?periodo=' + me.datoperiodo + '&empresa=' + me.datoempresa + '&cliente=' + me.datocliente)
                .then(res => {
                    let datos = res.data;
                    me.arregloAbonoNotas = datos.abonos_con_notas
                        .map(abono => ({
                            ...abono,
                            created_at: new Date(abono.created_at).toLocaleString(),
                            updated_at: new Date(abono.updated_at).toLocaleString()
                        }))
                        .filter(abono => abono.abono_tipo !== 4);
                    this.$vs.loading.close();
                })
                .catch(function (error) {
                    console.log(error + ' error');
                    me.$vs.loading.close();
                });
        },
    }
}
</script>

    
<style scoped>
.popophijo {
    z-index: 51003;
    position: fixed;
}

.abonos-nuevo-container {
    min-height: auto;
}

.custom-table-nuevo {
    width: 100%;
}

.custom-table-nuevo thead th {
    background: #f8fafc;
    color: #2c3e50;
    font-weight: 700;
    text-transform: uppercase;
    font-size: 10px;
    padding: 8px 10px;
    border-bottom: 1px solid #dde3ec;
    letter-spacing: 0.3px;
}

.custom-table-nuevo tbody td {
    padding: 8px 10px;
    border-bottom: 1px solid #f1f5f9;
    vertical-align: middle;
    color: #2c3e50;
}

.custom-table-nuevo tbody tr:hover {
    background: #f8fafc;
}

.abono-edit-distribucion-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: #f8fafc;
    border: 1px solid #dde3ec;
    border-radius: 6px;
    padding: 8px 10px;
    margin-bottom: 8px;
    font-weight: 600;
    font-size: 11px;
}

.abono-edit-distribucion-body {
    border: 1px solid #dde3ec;
    border-radius: 6px;
    max-height: 280px;
    overflow-y: auto;
}

.abono-edit-distribucion-row {
    display: grid;
    grid-template-columns: 1fr 1fr 140px;
    gap: 8px;
    align-items: center;
    padding: 8px 10px;
    border-bottom: 1px solid #f1f5f9;
    font-size: 12px;
}

.abono-edit-distribucion-row:last-child {
    border-bottom: none;
}

.abono-edit-distribucion-row-disabled {
    opacity: 0.6;
    background: #f8fafc;
}

.abono-edit-input-mini {
    width: 100%;
    min-height: 32px;
    font-size: 12px;
}

.abono-edit-nota-cheque {
    margin-bottom: 12px;
    padding: 10px 12px;
    border-radius: 6px;
    background: #eff6ff;
    color: #1d4ed8;
    font-size: 12px;
    font-weight: 600;
    border-left: 4px solid #046AE7;
}

.abono-edit-empty {
    border: 1px dashed #cbd5e1;
    border-radius: 6px;
    padding: 12px;
    color: #64748b;
    font-size: 12px;
    text-align: center;
    background: #f8fafc;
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

.popup-cobranza-estandar :deep(.vs-input),
.popup-cobranza-estandar :deep(.vs-textarea) {
    height: 32px !important;
    padding: 6px 10px !important;
    border: 1px solid #dde3ec !important;
    border-radius: 6px !important;
    font-size: 12px !important;
}

.popup-cobranza-estandar :deep(.vs-input:focus),
.popup-cobranza-estandar :deep(.vs-textarea:focus) {
    border-color: #046AE7 !important;
    box-shadow: 0 0 0 3px rgba(4, 106, 231, 0.1);
}

.popup-cobranza-estandar :deep(.v-select .vs__control) {
    min-height: 32px !important;
    border: 1px solid #dde3ec !important;
    border-radius: 6px !important;
    font-size: 12px;
}

.popup-cobranza-estandar :deep(.v-select .vs__control:focus) {
    border-color: #046AE7 !important;
    box-shadow: 0 0 0 3px rgba(4, 106, 231, 0.1);
}

.popup-cobranza-estandar :deep(label) {
    display: block;
    font-size: 12px;
    font-weight: 600;
    color: #2c3e50;
    margin-bottom: 6px;
    text-transform: uppercase;
    letter-spacing: 0.3px;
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

.popup-cobranza-estandar :deep(.con-vs-popup) {
    border-radius: 10px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12);
}

.popup-cobranza-estandar :deep(.vs-popup--content) {
    padding: 14px 16px;
}
</style>

<style>
/* Historial de abonos (Notas) de Cobranzas Unificadas: mismo estilo que la tabla única */
.na { color: #1e293b; }
.na-cabecera { display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 14px; margin-bottom: 16px; }
.na-titulo { font-size: 20px; font-weight: 700; }
.na-sub { font-size: 14px; color: #64748b; margin-top: 4px; }
.na-resumen { display: flex; gap: 10px; flex-wrap: wrap; }
.na-kpi { min-width: 130px; padding: 8px 14px; background: #f8fafc; border: 1px solid #d5dde8; border-left: 4px solid #1e6fd9; border-radius: 5px; display: flex; flex-direction: column; }
.na-kpi span { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; color: #64748b; }
.na-kpi b { font-size: 18px; }
.na-kpi-ok { border-left-color: #1f8a4c; }
.na-kpi-err { border-left-color: #c0392b; }
.na-filtros { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 14px; }
.na-chips { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.na-etq { font-size: 14px; font-weight: 600; color: #475569; }
.na-chip { padding: 6px 14px; border-radius: 4px; border: 1px solid #cbd5e1; background: #f8fafc; color: #334155; font-size: 14px; font-weight: 600; cursor: pointer; }
.na-chip-activo { background: #334155; border-color: #334155; color: #fff; }
.na-buscar { height: 38px; width: 290px; border: 1px solid #b6c2d4; border-radius: 5px; padding: 0 12px; font-size: 14px; }
.na-buscar::placeholder { color: #94a3b8; opacity: 1; }
.na-tabla-wrap { overflow-x: auto; }
.na-tabla { width: 100%; border-collapse: collapse; font-size: 14px; }
.na-tabla thead th { background: #f1f5f9; color: #334155; font-size: 12.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; padding: 11px 8px; border-bottom: 2px solid #cbd5e1; text-align: left; white-space: nowrap; }
.na-tabla td { padding: 10px 8px; border-bottom: 1px solid #e2e8f0; vertical-align: middle; }
.na-tabla .r { text-align: right; }
.na-fila { cursor: pointer; transition: opacity .15s; }
.na-fila:hover { background: #f8fafc; }
.na-fila-anulada td { color: #7b8794; }
.na-flecha { color: #64748b; text-align: center; }
.na-acciones { white-space: nowrap; }
.na-acciones .na-btn { margin-right: 6px; }
.na-nowrap { white-space: nowrap; }
.na-muted { color: #64748b; font-size: 13.5px; }
.na-mono { font-family: Consolas, monospace; font-size: 13px; }
.na-vacio { text-align: center; color: #64748b; padding: 22px 8px; }
.na-detalle td { background: #f8fafc; padding: 14px 16px; border-bottom: 1px solid #cbd5e1; }
.na-datos { display: flex; flex-wrap: wrap; gap: 8px 24px; margin-bottom: 10px; font-size: 14px; }
.na-aviso { margin-bottom: 10px; padding: 8px 12px; border-radius: 4px; background: #dbeafe; border: 1px solid #a4c3f2; color: #1a3f8c; font-size: 13.5px; font-weight: 700; }
.na-mini { width: 100%; border-collapse: collapse; font-size: 13.5px; background: #fff; border: 1px solid #e2e8f0; }
.na-mini th { background: #eef2f7; font-size: 12px; text-transform: uppercase; letter-spacing: .04em; padding: 8px 10px; text-align: left; color: #475569; }
.na-mini td { padding: 8px 10px; border-top: 1px solid #e2e8f0; }
.na-mini tfoot td { background: #f8fafc; border-top: 2px solid #cbd5e1; }
.na-mini .r { text-align: right; }
.na-origen, .na-estado { display: inline-block; padding: 4px 10px; border-radius: 4px; border: 1px solid transparent; font-size: 13px; font-weight: 700; line-height: 1.25; white-space: nowrap; }
.na-origen-perseo { background: #ece6ff; color: #4527a8; border-color: #c9b9f5; }
.na-origen-contifico { background: #d9f3f7; color: #075f6c; border-color: #9fd9e3; }
.na-origen-plataforma { background: #e6eaf0; color: #2b394c; border-color: #c2ccd9; }
.na-estado-ok { background: #dcf3e6; color: #135c37; border-color: #94d3ae; }
.na-estado-warn { background: #fff0cf; color: #7a4a00; border-color: #f0cd7c; }
.na-estado-err { background: #fde2e0; color: #9b1c1c; border-color: #f3a9a4; }
.na-estado-info { background: #dbeafe; color: #1a3f8c; border-color: #a4c3f2; }
.na-estado-muted { background: #e6eaf0; color: #2b394c; border-color: #c2ccd9; }
.na-btn { display: inline-flex; align-items: center; gap: 7px; padding: 8px 16px; border-radius: 5px; border: 1px solid #b6c2d4; background: #fff; color: #1e3a5f; font-size: 14px; font-weight: 600; cursor: pointer; }
.na-btn:hover:not(:disabled) { background: #eef3fa; border-color: #1e6fd9; }
.na-btn:disabled { opacity: .5; cursor: not-allowed; }
.na-btn-chico { padding: 5px 12px; font-size: 13px; }
.na-btn-borde { border-color: #1e6fd9; color: #1a4f9c; }
.na-btn-peligro { border-color: #c0392b; color: #a52a1e; }
.na-btn-peligro:hover:not(:disabled) { background: #c0392b; border-color: #c0392b; color: #fff; }
.na-btn-primario { background: #1e6fd9; border-color: #1e6fd9; color: #fff; }
.na-btn-primario:hover:not(:disabled) { background: #1a5fb9; border-color: #1a5fb9; }
.na-paginas { display: flex; justify-content: center; align-items: center; gap: 14px; margin-top: 16px; font-size: 14px; }
/* La fila desplegada resalta; las demás se atenúan (se aclaran al pasar el cursor) */
.na-hay-abiertas .na-fila:not(.na-fila-abierta) { opacity: .45; }
.na-hay-abiertas .na-fila:not(.na-fila-abierta):hover { opacity: .85; }
.na-fila-abierta td { background: #eef2f7; }
</style>
