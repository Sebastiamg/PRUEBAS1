<template>
<div class="vx-row">
    <div class="vx-col w-full">
        <vx-card fixed-height="true">
            <!-- Buscador -->
            <vs-row>
                <vs-col type="flex" vs-justify="flex-start" vs-align="flex-start" class="m-2" vs-w="12">
                    <p>Ingrese una parte del documento a buscar</p>
                    <br>
                    <div class="vx-row flex" style="flex-wrap: wrap;">
                        <div class="vx-col w-full sm:w-1/2 md:w-1/2 lg:w-1/2 xl:w-1/2">
                            <vs-input
                                vs-w="7"
                                class="w-full"
                                @keyup.enter="getVentaDespachadasxParametro()"
                                icon-after="true"
                                style="margin: 0px 0px 20px 0px"
                                icon="search"
                                placeholder="Buscar documento..."
                                v-model="busquedaxcodigo"
                            />
                        </div>
                        <div class="vx-col w-full sm:w-1/2 md:w-1/2 lg:w-1/2 xl:w-1/2">
                            <vs-button color="warning" type="filled" style="margin-left: 10px" @click="getVentaDespachadasxParametro()" icon="search"></vs-button>
                        </div>
                        <div v-if="!contabilidad" class="vx-col w-full sm:w-1/2 md:w-1/2 lg:w-1/2 xl:w-1/2 ">
                          <vs-checkbox v-model="buscarTodosPeriodos"color="primary">
                            Buscar en TODOS los períodos
                          </vs-checkbox>
                        </div>
                    </div>
                </vs-col>
            </vs-row>

            <!-- Tabla de resultados -->
            <vs-table v-if="Ventas && Ventas.length > 0" class="pf-tabla" max-items="10" pagination search :data="Ventas">
                <template v-slot:header>
                    <vs-chip color="primary">Cantidad: <b>{{ Ventas.length }}</b></vs-chip>
                </template>

                <template v-slot:thead>
                    <vs-th width="240"># Documento</vs-th>
                    <vs-th>Información</vs-th>
                    <vs-th width="200">Detalles</vs-th>
                    <vs-th width="200">Estado</vs-th>
                    <vs-th width="210">Acciones</vs-th>
                </template>

                <template v-slot:default="{ data }">
                    <vs-tr :key="indextr" v-for="(tr, indextr) in data" :data="tr">

                        <!-- Columna: Documento -->
                        <vs-td :data="tr.ven_codigo">
                            <div class="pf-codigo">{{ tr.ven_codigo }}</div>
                            <div class="pf-badges">
                                <span v-if="tr.idtipodoc == 16 || tr.idtipodoc == 17" class="pf-pill" style="background:#EA5455;">
                                    {{ tr.idtipodoc == 16 ? 'Nota Crédito' : 'Nota Crédito Interna' }}
                                </span>
                                <span v-if="[2, 3, 4].includes(Number(tr.idtipodoc))" class="pf-pill" style="background:#7367F0;">
                                    {{ Number(tr.idtipodoc) === 2 ? 'ACTA (A)' : (Number(tr.idtipodoc) === 3 ? 'NOTA DE VENTA (BC)' : 'NOTA DE VENTA (AI)') }}
                                </span>
                                <span class="pf-pill" style="background:#046AE7;">
                                    {{ tr.ven_tipo_inst === 'V'|| !tr.ven_tipo_inst ? 'Venta Directa' : 'Venta Por Lista' }}
                                </span>
                                <span v-if="esVentaContifico(tr)" class="pf-pill pf-pill-contifico">Contifico</span>
                                <span v-else class="pf-pill pf-pill-perseo">Perseo</span>
                            </div>
                            <div class="pf-meta">
                                <div class="pf-kv"><i class="fas fa-user-tie"></i><span class="pf-k">Facturador</span><span class="pf-v">{{ tr.responsable }}</span></div>
                                <div v-if="tr.ven_tipo_inst === 'V' || !tr.ven_tipo_inst" class="pf-kv"><i class="fas fa-user-check"></i><span class="pf-k">Asesor</span><span class="pf-v">{{ tr.asesor }}</span></div>
                                <div v-if="tr.ven_idproforma" class="pf-kv"><i class="fas fa-file-alt"></i><span class="pf-k">Pre-Proforma</span><span class="pf-v">{{ tr.ven_idproforma }}</span></div>
                                <div class="pf-kv"><i class="fas fa-building"></i><span class="pf-k">Empresa</span><span class="pf-v">{{ tr.nombre }}</span></div>
                            </div>
                        </vs-td>

                        <!-- Columna: Información -->
                        <vs-td>
                            <div class="pf-meta">
                                <div class="pf-kv"><i class="fas fa-user"></i><span class="pf-k">Cliente</span><span class="pf-v pf-v-fuerte">{{ tr.cliente || 'No disponible' }}</span></div>
                                <div class="pf-kv"><i class="fas fa-id-card"></i><span class="pf-k">CI/RUC</span><span class="pf-v pf-ruc">{{ tr.cedula }}</span></div>
                                <div class="pf-kv"><i class="fas fa-map-marker-alt"></i><span class="pf-k">Despacho</span><span class="pf-v">{{ tr.nombreInstitucion }}</span></div>
                                <div class="pf-kv"><i class="fas fa-calendar-alt"></i><span class="pf-k">Período</span><span class="pf-v">{{ tr.periodoescolar }}</span></div>
                                <div class="pf-kv"><i class="fas fa-clock"></i><span class="pf-k">Fecha</span><span class="pf-v">{{ tr.ven_fecha }}</span></div>
                            </div>
                            <!-- Intercambio -->
                            <div v-if="tr.doc_intercambio" class="pf-nota pf-nota-rojo">
                                <b class="text-danger">{{ tr.idtipodoc == 1 ? 'Prefactura movida' : 'Nota movida' }}:</b>
                                <p>{{ tr.doc_intercambio }}</p>
                                <p><b>Responsable:</b> {{ tr.user_intercambio }}</p>
                                <p><b>Fecha:</b> {{ tr.fecha_intercambio }}</p>
                                <p v-if="tr.observacion_intercambio"><b>Obs.:</b> {{ tr.observacion_intercambio }}</p>
                            </div>
                            <div v-if="tr.observacionRegresarAPendiente" class="pf-nota pf-nota-amarillo">
                                <p class="font-bold text-danger">Observación de despacho:</p>
                                <p>{{ tr.observacionRegresarAPendiente }}</p>
                            </div>
                        </vs-td>

                        <!-- Columna: Detalles -->
                        <vs-td>
                            <div class="pf-badges">
                                <span class="pf-pill" style="background:#6b7280;"><i class="fas fa-book"></i> {{ tr.cantidad_despacho }} libros</span>
                                <span v-if="tr.impresion === 0" class="pf-pill" style="background: Teal;"><i class="fas fa-print"></i> No Impresa</span>
                                <span v-else-if="tr.impresion === 1" class="pf-pill" style="background: DodgerBlue;"><i class="fas fa-print"></i> Impresa</span>
                            </div>
                            <div v-if="tr.idPuntoventa" class="pf-grupo"><b>Grupo:</b> {{ tr.idPuntoventa }}</div>

                            <!-- Datos Contifico -->
                            <div v-if="esVentaContifico(tr)" class="pf-caja pf-caja-contifico">
                                <div class="pf-caja-titulo">Datos Contifico</div>
                                <div class="pf-caja-fila">
                                    <span class="pf-k">Estado</span>
                                    <span v-if="contificoEnviada(tr) && tr.egreso_revertido_por" class="pf-pill" style="background:#6b7280;">Enviado y revertido</span>
                                    <span v-else-if="contificoEnviada(tr) && tr.est_ven_codigo !== 3" class="pf-pill" style="background:#28C76F;">Enviado</span>
                                    <span v-else-if="contificoEnviada(tr) && tr.est_ven_codigo === 3" class="pf-pill" style="background:#EA5455;">Envió y no válido</span>
                                    <span v-else class="pf-pill" style="background:#FF9F43;">Pendiente de envío</span>
                                </div>
                                <div v-if="tr.contifico_documento" class="pf-caja-fila">
                                    <span class="pf-k">Documento</span>
                                    <span class="pf-mono">{{ tr.contifico_documento }}</span>
                                </div>
                                <div v-if="tr.contifico_tipo" class="pf-caja-fila">
                                    <span class="pf-k">Enviado como</span>
                                    <span class="pf-v">{{ tr.contifico_tipo === 'EGR' ? (tr.egreso_revertido_por ? 'Egreso (revertido)' : 'Egreso') : 'Proforma / Pre-factura' }}</span>
                                </div>
                                <div v-if="tr.egreso_revertido_por" class="pf-caja-fila">
                                    <span class="pf-k">Reversa</span>
                                    <span class="pf-mono">{{ tr.egreso_revertido_por }}</span>
                                </div>
                                <div v-if="tr.fecha_envio_contifico" class="pf-caja-fila">
                                    <span class="pf-k">Enviado</span>
                                    <span class="pf-v">{{ tr.fecha_envio_contifico }}</span>
                                </div>
                            </div>

                            <!-- Pedido Perseo -->
                            <div v-if="tr.pedido_codigo" class="pf-caja">
                                <div class="pf-caja-titulo">Datos Perseo</div>
                                <div class="pf-caja-fila">
                                    <span class="pf-k">Estado</span>
                                    <span v-if="tr.estadoPerseo === 1 && tr.est_ven_codigo !== 3" class="pf-pill" style="background:#28C76F;">Enviado</span>
                                    <span v-if="tr.estadoPerseo === 1 && tr.est_ven_codigo === 3" class="pf-pill" style="background:#EA5455;">Envio y no válido</span>
                                </div>
                                <div v-if="tr.pedido_codigo" class="pf-caja-fila"><span class="pf-k">Pedido</span><span class="pf-mono">{{ tr.pedido_codigo }}</span></div>
                                <div v-if="tr.factura_perseo" class="pf-caja-fila"><span class="pf-k">Factura</span><span class="pf-mono">{{ tr.factura_perseo }}</span></div>
                                <div v-if="tr.factura_perseo" class="pf-caja-fila"><span class="pf-k">Nota de crédito</span><span class="pf-mono">{{ tr.nota_credito }}</span></div>
                            </div>
                        </vs-td>

                        <!-- Columna: Estado -->
                        <vs-td>
                            <div v-if="tr.est_ven_codigo === 1" class="pf-estado" style="--c:#23BF23;"><i class="fas fa-check-circle"></i> Despachado</div>
                            <div v-if="tr.est_ven_codigo === 2" class="pf-estado" style="--c:#FF8C00;"><i class="fas fa-hourglass-half"></i> Pendiente de despacho</div>
                            <div v-if="tr.est_ven_codigo === 3" class="pf-estado" style="--c:#ff0000;"><i class="fas fa-ban"></i> Anulado</div>
                            <div v-if="tr.est_ven_codigo === 4" class="pf-estado" style="--c:#00BFBF;"><i class="fas fa-truck-loading"></i> En Proceso de Despach</div>

                            <!-- Info anulación -->
                            <div v-if="tr.est_ven_codigo === 3 && tr.usuario_anulado" class="pf-nota pf-nota-rojo">
                                <div><b>Anulado por:</b> {{ tr.usuario_anulado }}</div>
                                <div v-if="tr.fecha_anulacion"><b>Fecha:</b> {{ tr.fecha_anulacion }}</div>
                                <vs-button
                                    v-if="tr.observacionAnulacion"
                                    color="danger"
                                    size="small"
                                    type="border"
                                    class="mt-1"
                                    @click="mostrarMotivoAnulacion(tr.observacionAnulacion)"
                                >Ver motivo</vs-button>
                            </div>
                        </vs-td>

                        <!-- Columna: Acciones -->
                        <vs-td :data="tr.ven_codigo">
                            <div class="pf-acciones">
                                <!-- Ver PDF -->
                                <button type="button" class="pf-btn pf-btn-pdf" @click="verPDF(tr)">
                                    <i class="far fa-file-pdf"></i> Ver PDF
                                </button>

                                <!-- Despachar (solo root, solo estado 2) -->
                                <button
                                    v-if="userRoot && tr.est_ven_codigo === 2"
                                    type="button"
                                    class="pf-btn pf-btn-despachar"
                                    @click="ObjectedSelected = tr; popupDespachar = true;"
                                >
                                    <i class="fas fa-truck"></i> Despachar
                                </button>

                                <!-- Regresar a Pendiente (solo root) -->
                                <button
                                    v-if="userRoot && (tr.est_ven_codigo === 1 || tr.est_ven_codigo === 10 || tr.est_ven_codigo === 11 || tr.est_ven_codigo === 12)"
                                    type="button"
                                    class="pf-btn pf-btn-regresar"
                                    @click="ObjectedSelected = tr; popupRegresarAPendiente = true;"
                                >
                                    <i class="fas fa-undo"></i> Regresar
                                </button>

                                <!-- Anular -->
                                <button
                                    v-if="puedeAnularVenta(tr)"
                                    type="button"
                                    class="pf-btn pf-btn-anular"
                                    @click="prepararAnular(tr)"
                                >
                                    <i class="fas fa-ban"></i> Anular
                                </button>

                                <!-- Enviar a Perseo (no aplica a ventas generadas con Contifico) -->
                                <button
                                    v-if="((tr.est_ven_codigo === 2 && tr.estadoPerseo !== 1 && (tr.idtipodoc == 1 || tr.idtipodoc == 2)) || userRoot) && !esVentaContifico(tr) && perseoDisponible(tr.periodo_id)"
                                    type="button"
                                    class="pf-btn pf-btn-perseo"
                                    @click="enviarAPerseo(tr)"
                                >
                                    <i class="fas fa-share"></i> Enviar a Perseo
                                </button>

                                <!-- Enviar a Contifico (ventas guardadas sin enviar) -->
                                <button
                                    v-if="contificoPendiente(tr) && contificoDisponible(tr.periodo_id) && tr.est_ven_codigo !== 3 && [1, 2, 3, 4].includes(Number(tr.idtipodoc))"
                                    type="button"
                                    class="pf-btn pf-btn-contifico"
                                    @click="enviarAContifico(tr)"
                                >
                                    <i class="fas fa-paper-plane"></i> Enviar a Contifico
                                </button>
                            </div>
                        </vs-td>
                    </vs-tr>
                </template>
            </vs-table>

            <!-- Sin resultados -->
            <div v-if="!Ventas || Ventas.length === 0" class="text-center py-10 text-gray-400">
                <i class="fas fa-search" style="font-size: 40px;"></i>
                <p class="mt-3">Realiza una búsqueda para ver documentos</p>
            </div>

            <!-- Popup PDF con ReporteVentasPDF -->
            <vs-popup
                fullscreen
                :title="ventaSeleccionada ? `Documento ${ventaSeleccionada.ven_codigo}` : 'PDF'"
                :active.sync="popupPDF"
            >
                <ReporteVentasPDF
                    v-if="popupPDF && ventaSeleccionada"
                    :venta="ventaSeleccionada"
                    @estadoCambiado="getVentaDespachadasxParametro"
                />
            </vs-popup>

            <!-- Popup Despachar -->
            <vs-popup title="Confirmar Despacho" :active.sync="popupDespachar">
                <div v-if="popupDespachar" class="text-center p-4">
                    <p class="text-xl mb-4">¿Está seguro de despachar la venta <b>{{ ObjectedSelected.ven_codigo }}</b>?</p>
                    <div class="flex justify-center gap-3 mt-4">
                        <vs-button @click="f_despachar()" type="relief">Aceptar</vs-button>
                        <vs-button @click="popupDespachar = false" color="warning" type="relief">Cancelar</vs-button>
                    </div>
                </div>
            </vs-popup>

            <!-- Popup Regresar a Pendiente -->
            <vs-popup title="Regresar a Pendiente" :active.sync="popupRegresarAPendiente">
                <div v-if="popupRegresarAPendiente">
                    <p class="text-center mb-3">Regresar a pendiente: <b>{{ ObjectedSelected.ven_codigo }}</b></p>
                    <RegresarAPendiente :datadocumento="ObjectedSelected" @change="changePendiente" />
                </div>
            </vs-popup>

            <!-- Popup Anular -->
            <vs-popup title="Anular Documento" :active.sync="popupAnular">
                <div v-if="popupAnular && ventaAnular" class="p-4">
                    <div class="text-center mb-4">
                        <div style="width:60px;height:60px;background:linear-gradient(135deg,#ff6b6b,#ee5a6f);border-radius:50%;display:inline-flex;align-items:center;justify-content:center;margin-bottom:12px;">
                            <i class="fas fa-exclamation-triangle" style="color:white;font-size:28px;"></i>
                        </div>
                        <h4 class="font-bold text-xl">Anular Documento de Venta</h4>
                    </div>
                    <div class="p-3 rounded mb-4" style="background:linear-gradient(135deg,#667eea,#764ba2);color:white;">
                        <div class="flex justify-between mb-2">
                            <span class="text-sm opacity-90">Código:</span>
                            <span class="font-bold">{{ ventaAnular.ven_codigo }}</span>
                        </div>
                        <div class="flex justify-between mb-2" v-if="ventaAnular.pedido_codigo">
                            <span class="text-sm opacity-90">Pedido Perseo:</span>
                            <span class="font-mono font-bold">{{ ventaAnular.pedido_codigo }}</span>
                        </div>
                    </div>
                    <div class="p-3 bg-yellow-50 border-l-4 border-yellow-400 rounded mb-4 text-sm text-yellow-800">
                        <i class="fas fa-info-circle mr-2"></i>
                        Esta acción cambiará el estado del documento a <b>Anulado</b>.
                        <span v-if="ventaAnular.estadoPerseo === 1">El pedido de Perseo quedará marcado como no válido.</span>
                    </div>
                    <div class="mb-4">
                        <label class="block font-semibold text-sm mb-2">
                            <i class="fas fa-comment-alt mr-1 text-primary"></i>
                            Motivo de Anulación (Obligatorio)
                        </label>
                        <textarea
                            v-model="observacionAnulacion"
                            class="w-full border-2 border-gray-200 rounded p-3 text-sm"
                            placeholder="Describa el motivo por el cual está anulando este documento..."
                            rows="4"
                            style="resize:vertical;"
                        ></textarea>
                    </div>
                    <div class="flex justify-center gap-3">
                        <vs-button color="danger" type="filled" @click="confirmarAnular()">
                            <i class="fas fa-ban mr-2"></i> Confirmar Anulación
                        </vs-button>
                        <vs-button color="dark" type="border" @click="popupAnular = false">
                            <i class="fas fa-times mr-2"></i> Cancelar
                        </vs-button>
                    </div>
                </div>
            </vs-popup>

            <!-- Popup Ver Motivo Anulación -->
            <vs-popup title="Motivo de Anulación" :active.sync="popupMotivoAnulacion">
                <div class="p-4">
                    <div class="p-3 border-l-4 border-red-400 rounded bg-white text-sm text-gray-700" style="white-space:pre-wrap;">
                        {{ motivoAnulacionSeleccionado }}
                    </div>
                    <div class="flex justify-end mt-4">
                        <vs-button color="danger" type="filled" @click="popupMotivoAnulacion = false">Cerrar</vs-button>
                    </div>
                </div>
            </vs-popup>

            <!-- Enviar acta / nota de venta a Contifico: como Egreso o como Proforma/Pre-factura -->
            <EnviarContificoTipoModal
                :visible.sync="popupContificoTipo"
                :venta="ventaContificoTipo"
                @enviado="getVentaDespachadasxParametro"
            />
        </vx-card>
    </div>
</div>
</template>

<script>
import { mapState } from 'vuex';
import ContificoActivoMixin from '@/mixins/ContificoActivoMixin';
const ReporteVentasPDF = () => import('@/views/pedidos/facturacion/imprimir/ReporteVentasPDF.vue');
const RegresarAPendiente = () => import('@/views/bodega/codigos/components/Regresar_A_Pendiente.vue');
const EnviarContificoTipoModal = () => import('@/views/pedidos/facturacion/components/EnviarContificoTipoModal.vue');

export default {
    mixins: [ContificoActivoMixin],
    watch: {
        // Contifico activo por periodo (configuracion_general): solo se ofrece enviar si el periodo lo tiene activo
        Ventas(lista) { this.cargarContificoPeriodos((lista || []).map(v => v.periodo_id)); }
    },
    components: {
        ReporteVentasPDF,
        RegresarAPendiente,
        EnviarContificoTipoModal,
    },
    props: {
        periodoSelect: {
            type: Object,
            default: function () {
                return {};
            }
        },
        contabilidad: {
            type: Boolean,
            default: false,
        },
    },
    computed: {
        ...mapState(['auth', 'userRoot', 'susuario', 'ObjectPedido', 'userAsesor', 'groupFacturador']),
    },
    data() {
        return {
            Ventas: [],
            busquedaxcodigo: '',
            usuario: null,
            buscarTodosPeriodos: this.contabilidad == true ? true : false,

            // PDF
            popupPDF: false,
            ventaSeleccionada: null,

            // Despachar
            popupDespachar: false,
            ObjectedSelected: '',

            // Regresar a pendiente
            popupRegresarAPendiente: false,

            // Anular
            popupAnular: false,
            ventaAnular: null,
            observacionAnulacion: '',

            // Motivo anulación
            popupMotivoAnulacion: false,
            motivoAnulacionSeleccionado: '',

            // Enviar acta / nota de venta a Contifico (Egreso o Proforma/Pre-factura)
            popupContificoTipo: false,
            ventaContificoTipo: null,
        };
    },
    mounted() {
        this.usuario = JSON.parse(localStorage.getItem('usuario'));
    },
    methods: {
        // ─── Buscar ───────────────────────────────────────────────
        getVentaDespachadasxParametro() {
            let me = this;
            me.Ventas = [];
            if (me.busquedaxcodigo.length < 4) {
                me.$vs.notify({
                    text: 'Mínimo 4 caracteres de búsqueda',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle',
                });
                return;
            }
            let id = me.buscarTodosPeriodos ? '' : (me.periodoSelect ? me.periodoSelect.idperiodoescolar : '');
            let url = me.$server_url + 'GetVentasDespachadasxParametro?opcion=' + (me.buscarTodosPeriodos ? 2 : 1) + '&parte_documento=' + me.busquedaxcodigo;
            if (id) {
                url += '&periodo=' + id;
            }
            me.$vs.loading();
            me.$http.get(url)
                .then(function (res) {
                    me.$vs.loading.close();
                    me.Ventas = res.data || [];
                    if (me.Ventas.length === 0) {
                        me.$vs.notify({ text: 'No hay ventas para esta búsqueda', color: 'danger', iconPack: 'feather', icon: 'icon-x' });
                    }
                })
                .catch(function (error) {
                    me.$vs.loading.close();
                    me.Ventas = [];
                    if (error.response && error.response.status !== 404) {
                        console.error(error);
                    }
                    me.$vs.notify({ text: 'No hay ventas para esta búsqueda', color: 'danger', iconPack: 'feather', icon: 'icon-x' });
                });
        },

        // ─── Ver PDF ──────────────────────────────────────────────
        verPDF(tr) {
            // Mapear campos del endpoint viejo al formato que espera ReporteVentasPDF
            this.ventaSeleccionada = {
                ven_codigo: tr.ven_codigo,
                id_empresa: tr.id_empresa,
                idtipodoc: tr.idtipodoc,
                est_ven_codigo: tr.est_ven_codigo,
                ven_tipo_inst: tr.ven_tipo_inst,
                ven_fecha: tr.ven_fecha,
                ven_observacion: tr.ven_observacion,
                ven_transporte: tr.ven_transporte || 0,
                ven_desc_por: tr.ven_desc_por,
                pedido_codigo: tr.pedido_codigo,
                prof_id: tr.ven_idproforma || tr.prof_id,
                creado_por: tr.responsable,
                nombre_facturador: tr.responsable,
                cliente_nombre: tr.cliente,
                cliente_email: tr.email || '',
                cliente_telefono: tr.telefono || '',
                institucion_nombre: tr.nombreInstitucion,
                institucion_ruc: tr.cedula,
                institucion_direccion: tr.direccion || '',
                institucion_telefono: tr.telefonoInst || '',
                cedula: tr.cedula,
                asesor_guia: tr.asesor || '',
                id_pedido_guia: tr.id_pedido_guia || null,
            };
            this.popupPDF = true;
        },

        // ─── Permisos ─────────────────────────────────────────────
        puedeAnularVenta(tr) {
            if (!tr) return false;
            if (tr.est_ven_codigo === 3) return false;
            if ((tr.est_ven_codigo === 4 || tr.est_ven_codigo === 1) && !this.userRoot) return false;
            return true;
        },

        // ─── Anular ───────────────────────────────────────────────
        prepararAnular(tr) {
            if ((tr.est_ven_codigo === 4 || tr.est_ven_codigo === 1) && !this.userRoot) {
                this.$vs.notify({ text: 'No puede anular documentos en proceso o despachados si no es root', color: 'warning', iconPack: 'feather', icon: 'icon-alert-triangle' });
                return;
            }
            this.ventaAnular = tr;
            this.observacionAnulacion = '';
            this.popupAnular = true;
        },

        confirmarAnular() {
            let me = this;
            if (!me.observacionAnulacion || me.observacionAnulacion.trim() === '') {
                me.$vs.notify({ text: 'Debe escribir un motivo de anulación', color: 'danger', iconPack: 'feather', icon: 'icon-alert-circle' });
                return;
            }
            me.$vs.loading();
            const payload = {
                ven_codigo: me.ventaAnular.ven_codigo,
                id_empresa: me.ventaAnular.id_empresa,
                id_usuario: me.usuario.idusuario,
                observacionAnulacion: me.observacionAnulacion,
            };
            me.$http.post(me.$server_url + 'api/perseo/ventas/anular', payload)
                .then(res => {
                    me.$vs.loading.close();
                    me.popupAnular = false;
                    me.observacionAnulacion = '';
                    if (res.data.status == 200) {
                        me.$vs.notify({ title: 'Éxito', text: res.data.message || 'Venta anulada exitosamente', color: 'success', iconPack: 'feather', icon: 'icon-check' });
                        me.getVentaDespachadasxParametro();
                    } else {
                        me.$vs.notify({ title: 'Error', text: res.data.message || 'No se pudo anular', color: 'danger', iconPack: 'feather', icon: 'icon-alert-circle' });
                    }
                })
                .catch(err => {
                    me.$vs.loading.close();
                    console.error(err);
                    me.$vs.notify({ title: 'Error', text: 'Error al anular el documento', color: 'danger', iconPack: 'feather', icon: 'icon-alert-circle' });
                });
        },

        mostrarMotivoAnulacion(motivo) {
            this.motivoAnulacionSeleccionado = motivo;
            this.popupMotivoAnulacion = true;
        },

        // ─── Despachar ────────────────────────────────────────────
        f_despachar() {
            let me = this;
            me.$vs.loading();
            const datos = {
                ven_codigo: me.ObjectedSelected.ven_codigo,
                est_ven_codigo: 1,
                id_empresa: me.ObjectedSelected.id_empresa,
                user_despacha: me.usuario.idusuario,
            };
            me.$http.post(me.$server_url + 'Desactivar_venta', datos)
                .then(res => {
                    me.$vs.loading.close();
                    me.popupDespachar = false;
                    if (res.data.status == 0) {
                        me.$vs.notify({ text: res.data.message, color: 'danger', iconPack: 'feather', icon: 'icon-alert-triangle', time: 3000 });
                    } else {
                        me.$vs.notify({ text: 'Despacho exitoso', color: 'success', iconPack: 'feather', icon: 'icon-check' });
                    }
                    me.getVentaDespachadasxParametro();
                })
                .catch(error => {
                    me.$vs.loading.close();
                    console.error(error);
                    me.$vs.notify({ text: 'No se pudo despachar', color: 'danger', iconPack: 'feather', icon: 'icon-x' });
                });
        },

        // ─── Regresar a Pendiente ─────────────────────────────────
        changePendiente(e) {
            if (e.verificacionemitsaveandedit == 1) {
                this.popupRegresarAPendiente = false;
                this.getVentaDespachadasxParametro();
            } else if (e.verificacionemitsaveandedit == 2) {
                this.popupRegresarAPendiente = false;
            }
        },

        // ─── Enviar a Perseo ──────────────────────────────────────
        enviarAPerseo(tr) {
            let me = this;
            me.$vs.dialog({
                type: 'confirm',
                color: 'warning',
                title: 'Enviar a Perseo',
                text: '¿Está seguro de enviar la venta ' + tr.ven_codigo + ' a Perseo?',
                accept: function () {
                    me.ejecutarEnvioPerseo(tr);
                }
            });
        },

        // ─── Contifico ────────────────────────────────────────────
        // estadoContifico: null = venta de Perseo | 0 = guardada, pendiente de enviar | 1 = enviada
        esVentaContifico(tr) {
            return tr.estadoContifico !== null && tr.estadoContifico !== undefined;
        },
        contificoPendiente(tr) {
            return this.esVentaContifico(tr) && Number(tr.estadoContifico) === 0;
        },
        contificoEnviada(tr) {
            return this.esVentaContifico(tr) && Number(tr.estadoContifico) === 1;
        },

        enviarAContifico(tr) {
            let me = this;
            // Actas y notas de venta: se elige como enviar (Egreso o Proforma/Pre-factura)
            if (Number(tr.idtipodoc) !== 1) {
                me.ventaContificoTipo = tr;
                me.popupContificoTipo = true;
                return;
            }
            me.$vs.dialog({
                type: 'confirm',
                color: 'success',
                title: 'Enviar a Contifico',
                text: '¿Está seguro de enviar la venta ' + tr.ven_codigo + ' a Contifico? Se creará el documento en Contifico y no se puede deshacer desde aquí.',
                accept: function () {
                    me.ejecutarEnvioContifico(tr);
                }
            });
        },

        ejecutarEnvioContifico(tr) {
            let me = this;
            console.log(tr);
            me.$vs.loading({ text: 'Enviando a Contifico...' });
            me.$http.post(me.$server_url + 'api/contifico/empresas/' + tr.id_empresa + '/ventas/' + encodeURIComponent(tr.ven_codigo) + '/enviar')
                .then(res => {
                    me.$vs.loading.close();
                    if (res.data.status === 200) {
                        me.$vs.notify({ title: 'Éxito', text: res.data.message || 'Venta enviada a Contifico exitosamente', color: 'success', iconPack: 'feather', icon: 'icon-check', time: 6000 });
                        me.getVentaDespachadasxParametro();
                    } else {
                        me.$vs.notify({ title: 'Error', text: res.data.message || 'No se pudo enviar a Contifico', color: 'danger', iconPack: 'feather', icon: 'icon-alert-circle', time: 8000 });
                    }
                })
                .catch(err => {
                    me.$vs.loading.close();
                    const data = err.response && err.response.data;
                    const msg = (data && data.message) ? data.message : 'Error al enviar a Contifico';
                    me.$vs.notify({ title: 'Error', text: msg, color: 'danger', iconPack: 'feather', icon: 'icon-alert-circle', time: 10000 });
                });
        },

        ejecutarEnvioPerseo(tr) {
            let me = this;
            me.$vs.loading({ text: 'Enviando a Perseo...' });
            me.$http.post(me.$server_url + 'api/perseo/ventas/enviar-perseo', {
                ven_codigo: tr.ven_codigo,
                id_empresa: tr.id_empresa,
            })
                .then(res => {
                    me.$vs.loading.close();
                    if (res.data.status === 200) {
                        me.$vs.notify({ title: 'Éxito', text: res.data.message || 'Venta enviada a Perseo exitosamente', color: 'success', iconPack: 'feather', icon: 'icon-check', time: 6000 });
                        me.getVentaDespachadasxParametro();
                    } else {
                        me.$vs.notify({ title: 'Error', text: res.data.message || 'No se pudo enviar a Perseo', color: 'danger', iconPack: 'feather', icon: 'icon-alert-circle', time: 8000 });
                    }
                })
                .catch(err => {
                    me.$vs.loading.close();
                    const msg = (err.response && err.response.data && err.response.data.message) ? err.response.data.message : 'Error al enviar a Perseo';
                    me.$vs.notify({ title: 'Error', text: msg, color: 'danger', iconPack: 'feather', icon: 'icon-alert-circle', time: 10000 });
                });
        },
    },
};
</script>

<style scoped>
/* ============================================================
   Pre-facturas: filas tipo tarjeta
   ============================================================ */
.pf-tabla >>> .vs-table--tbody-table {
    border-collapse: separate;
    border-spacing: 0 12px;
}
.pf-tabla >>> .vs-table--thead th,
.pf-tabla >>> .vs-table--thead .vs-table--thead-th {
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: .06em;
    color: #8a91a5;
}
.pf-tabla >>> .vs-table--tbody-table tbody tr {
    box-shadow: none;
    background: transparent;
}
.pf-tabla >>> .vs-table--tbody-table tbody tr td {
    background: #ffffff;
    border-top: 1px solid #e8eaf1;
    border-bottom: 1px solid #e8eaf1;
    padding: 14px 12px;
    vertical-align: top;
}
.pf-tabla >>> .vs-table--tbody-table tbody tr td:first-child {
    border-left: 4px solid #7367f0;
    border-radius: 12px 0 0 12px;
    border-top-left-radius: 12px;
    border-bottom-left-radius: 12px;
    border-top: 1px solid #e8eaf1;
}
.pf-tabla >>> .vs-table--tbody-table tbody tr td:last-child {
    border-right: 1px solid #e8eaf1;
    border-radius: 0 12px 12px 0;
}
.pf-tabla >>> .vs-table--tbody-table tbody tr:hover td {
    background: #fafaff;
}

/* Documento */
.pf-codigo {
    font-family: Consolas, Menlo, monospace;
    font-size: 14px;
    font-weight: 800;
    color: #5b3cc4;
    word-break: break-all;
}
.pf-badges { display: flex; flex-wrap: wrap; gap: 5px; margin: 8px 0; }
.pf-pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 10px;
    border-radius: 999px;
    color: #fff;
    font-size: 10.5px;
    font-weight: 700;
    line-height: 1.4;
}
.pf-pill-contifico { background: #00cfe8; }
.pf-pill-perseo { background: #7367f0; }

/* Lista clave / valor */
.pf-meta { display: flex; flex-direction: column; gap: 5px; }
.pf-kv {
    display: flex;
    align-items: baseline;
    gap: 6px;
    font-size: 12px;
    line-height: 1.35;
}
.pf-kv i { width: 14px; text-align: center; color: #a3a9bd; font-size: 11px; }
.pf-k {
    font-size: 10.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: .04em;
    color: #8a91a5;
    white-space: nowrap;
}
.pf-v { color: #2c3e50; font-weight: 500; }
.pf-v-fuerte { font-weight: 700; }
.pf-ruc {
    display: inline-block;
    padding: 1px 8px;
    border-radius: 999px;
    background: #eeeafd;
    color: #5b3cc4;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
}
.pf-grupo { margin-top: 6px; font-size: 11px; color: #8a91a5; }
.pf-mono { font-family: Consolas, Menlo, monospace; font-size: 12px; font-weight: 700; color: #2c3e50; }

/* Notas (intercambio, observación, anulación) */
.pf-nota {
    margin-top: 10px;
    padding: 8px 10px;
    border-radius: 8px;
    font-size: 11.5px;
    line-height: 1.4;
}
.pf-nota p { margin: 0; }
.pf-nota-rojo { background: #fff5f5; border-left: 3px solid #ea5455; }
.pf-nota-amarillo { background: #fffbea; border-left: 3px solid #ff9f43; }

/* Cajas de datos Perseo / Contifico */
.pf-caja {
    margin-top: 10px;
    padding: 8px 10px;
    border-radius: 10px;
    background: #f6f7fb;
    border: 1px solid #e8eaf1;
}
.pf-caja-contifico { background: #effbfd; border-color: #bfeaf2; }
.pf-caja-titulo {
    font-size: 10.5px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: .06em;
    color: #5a6178;
    margin-bottom: 4px;
}
.pf-caja-fila {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    padding: 2px 0;
    font-size: 12px;
}

/* Estado */
.pf-estado {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 12px;
    border-radius: 999px;
    font-size: 11.5px;
    font-weight: 700;
    color: var(--c);
    background: #fff;
    border: 1px solid var(--c);
    margin-bottom: 4px;
}

/* Acciones */
.pf-acciones {
    display: flex;
    flex-direction: column;
    gap: 7px;
    min-width: 170px;
}
.pf-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    width: 100%;
    padding: 8px 12px;
    border: 1px solid transparent;
    border-radius: 9px;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
    transition: transform .1s, box-shadow .15s, background .15s;
}
.pf-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 10px rgba(34, 41, 47, .14); }
.pf-btn:active { transform: translateY(0); }
.pf-btn-pdf       { background: #eeeafd; color: #5b3cc4; border-color: #d9d3fb; }
.pf-btn-despachar { background: #e0f6fb; color: #0a8aa8; border-color: #b8e8f2; }
.pf-btn-regresar  { background: #fff4e5; color: #d97706; border-color: #fadcb0; }
.pf-btn-anular    { background: #fff; color: #d12e2e; border-color: #f3c0c0; }
.pf-btn-anular:hover { background: #fde8e8; }
.pf-btn-perseo    { background: #ff9f43; color: #fff; }
.pf-btn-contifico { background: #28c76f; color: #fff; }
</style>
