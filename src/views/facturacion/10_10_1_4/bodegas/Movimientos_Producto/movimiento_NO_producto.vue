<template>
<div fixed-height="true" class="mv">
    <!-- Encabezado -->
    <div class="mv-header">
        <div class="mv-titulo">
            <div class="mv-titulo-icono"><i class="feather icon-repeat"></i></div>
            <div>
                <h3>Movimientos No Operativos</h3>
                <span>Ingresos, egresos y combos de inventario</span>
            </div>
        </div>
        <button type="button" class="mv-btn-nuevo" @click="verificarIniciales()">
            <i class="feather icon-plus"></i> Nuevo Movimiento No Operativo
        </button>
    </div>

    <!-- Búsqueda por filtros -->
    <div v-if="conteoregistros>registrosmaximos" class="mv-filtros">
        <div class="mv-filtros-cabecera">
            <span class="mv-filtros-titulo"><i class="feather icon-filter"></i> Búsqueda por filtros</span>
            <div class="mv-segmento">
                <button type="button" :class="{ activo: tipo == '0' }" @click="cambiarTipoFiltro('0')">
                    <i class="feather icon-hash"></i> Código
                </button>
                <button type="button" :class="{ activo: tipo == '2' }" @click="cambiarTipoFiltro('2')">
                    <i class="feather icon-layers"></i> Tipo Movimiento
                </button>
            </div>
        </div>

        <!-- Por código -->
        <div v-if="tipo == 0" class="mv-buscador">
            <div class="mv-input">
                <i class="feather icon-search"></i>
                <input type="text" v-model="parametrobusqueda" placeholder="Buscar por código del movimiento..." autocomplete="off" @keyup.enter="getMovimientoProductoParametro()" />
            </div>
            <button type="button" class="mv-btn-buscar" @click="getMovimientoProductoParametro()">
                <i class="feather icon-search"></i> Buscar
            </button>
        </div>

        <!-- Por tipo de movimiento (ingresos / egresos / combos) -->
        <div v-else-if="tipo == 2" class="mv-tipos">
            <button
                v-for="op in options1.slice(1)"
                :key="'tipo-' + op.value"
                type="button"
                class="mv-tipo"
                :class="['mv-tipo-' + op.value, { activo: parametrobusqueda === op.value }]"
                @click="seleccionarTipo(op.value)"
            >
                <i class="feather" :class="op.value === 0 ? 'icon-arrow-up-circle' : (op.value === 1 ? 'icon-arrow-down-circle' : 'icon-layers')"></i>
                {{ op.text }}
            </button>
        </div>
    </div>

    <vs-table class="mv-tabla" max-items="10" pagination search :data="MovimientoProducto" no-data-text="No hay datos disponibles">
        <template slot="header">
            <vs-chip color="primary">Cantidad: <b> {{ MovimientoProducto.length }}</b></vs-chip>
        </template>
        <template slot="thead">
            <vs-th width="260"> Código </vs-th>
            <vs-th width="360"> Información Movimiento</vs-th>
            <vs-th width="220"> Estado </vs-th>
            <vs-th width="210"> Acciones </vs-th>
        </template>
        <template slot-scope="{ data }">
            <vs-tr :key="indextr" v-for="(tr, indextr) in data" :class="'mv-fila-' + tipoMov(tr)">
                <!-- Código -->
                <vs-td :data="data[indextr].fmp_id">
                    <span class="mv-badge-tipo" :class="'mv-t-' + tipoMov(tr)">
                        <i class="feather" :class="tipoMov(tr) === 'ING' ? 'icon-arrow-up-circle' : (tipoMov(tr) === 'EGR' ? 'icon-arrow-down-circle' : 'icon-layers')"></i>
                        {{ tipoMov(tr) === 'ING' ? 'Ingreso' : (tipoMov(tr) === 'EGR' ? 'Egreso' : (tipoMov(tr) === 'COMBO' ? 'Combos' : 'Movimiento')) }}
                    </span>
                    <div class="mv-codigo">{{ data[indextr].fmp_id }}</div>
                </vs-td>

                <!-- Información -->
                <vs-td>
                    <div class="mv-meta">
                        <div class="mv-kv"><i class="fas fa-calendar-alt"></i><span class="mv-k">Periodo escolar</span><span class="mv-v">{{ tr.periodoescolar }}</span></div>
                        <div class="mv-kv"><i class="fas fa-user"></i><span class="mv-k">Usuario creador</span><span class="mv-v">{{ tr.nombreusuario }}</span></div>
                        <div class="mv-kv"><i class="fas fa-plus-circle"></i><span class="mv-k">Fecha creación</span><span class="mv-v">{{ tr.dcreatedmov }}</span></div>
                        <div class="mv-kv"><i class="fas fa-edit"></i><span class="mv-k">Fecha modificación</span><span class="mv-v">{{ tr.dupdatedmov }}</span></div>
                    </div>
                </vs-td>

                <!-- Estado -->
                <vs-td>
                    <div v-if="tr.fmp_estado == 0" class="mv-estado" style="--c:#7367f0;"><i class="fas fa-pen"></i> Ingreso Activo</div>
                    <div v-else-if="tr.fmp_estado == 1" class="mv-estado" style="--c:#28C76F;"><i class="fas fa-check-circle"></i> Ingreso Finalizado</div>
                    <div v-else-if="tr.fmp_estado == 2" class="mv-estado" style="--c:#7367f0;"><i class="fas fa-pen"></i> Egreso Activo</div>
                    <div v-else-if="tr.fmp_estado == 3" class="mv-estado" style="--c:#28C76F;"><i class="fas fa-check-circle"></i> Egreso Finalizado</div>
                    <div v-else-if="tr.fmp_estado == 4" class="mv-estado" style="--c:#28C76F;"><i class="fas fa-layer-group"></i> Generado por edición de Combos</div>
                    <div v-else class="mv-estado" style="--c:#EA5455;"><i class="fas fa-question-circle"></i> Estado no definido</div>

                    <!-- Contifico: null = no aplica (movimientos anteriores o combos) | 0 = pendiente | 1 = enviado -->
                    <div v-if="tr.estadoContifico !== null && tr.estadoContifico !== undefined" class="mv-contifico">
                        <span v-if="Number(tr.estadoContifico) === 1" class="mv-pill mv-pill-ok"><i class="fas fa-paper-plane"></i> Contifico: {{ tr.contifico_codigo || 'Enviado' }}</span>
                        <span v-else-if="tr.revertido_por" class="mv-pill mv-pill-rev"><i class="fas fa-ban"></i> Contifico: no se enviará (revertido)</span>
                        <span v-else class="mv-pill mv-pill-pend"><i class="fas fa-hourglass-half"></i> Contifico: Pendiente de envío</span>
                    </div>
                    <!-- Reversas: este movimiento revirtió a otro / fue revertido por otro -->
                    <div v-if="tr.fmp_id_referencia" class="mv-contifico"><span class="mv-pill mv-pill-rev"><i class="fas fa-undo"></i> Reversa de {{ tr.fmp_id_referencia }}</span></div>
                    <div v-if="tr.revertido_por" class="mv-contifico"><span class="mv-pill mv-pill-rev"><i class="fas fa-undo"></i> Revertido por {{ tr.revertido_por }}</span></div>
                </vs-td>

                <!-- Acciones -->
                <vs-td :data="data[indextr].fmp_id">
                    <div class="mv-acciones">
                        <button v-if="tr.fmp_estado == 0 || tr.fmp_estado == 2" type="button" class="mv-btn mv-btn-editar" @click="idmovimiento = tr;getEditar(tr);"><i class="fas fa-pen"></i> Editar</button>
                        <button v-if="tr.fmp_estado == 1 || tr.fmp_estado == 3 || tr.fmp_estado == 4" type="button" class="mv-btn mv-btn-obs" @click="idmovimiento = tr;getEditarObservacion(tr);"><i class="fas fa-comment-dots"></i> Editar Observación</button>
                        <button v-if="contificoPendiente(tr) && contificoDisponible(tr.id_periodo)" type="button" class="mv-btn mv-btn-contifico" @click="abrirEnviarContifico(tr)"><i class="fas fa-paper-plane"></i> Enviar a Contifico</button>
                        <button v-if="tr.fmp_estado == 1" type="button" class="mv-btn mv-btn-pdf" @click="idmovimiento=tr;verificacionIngresoEgreso=1;popupDocumentoIngresoNO = true"><i class="far fa-file-pdf"></i> PDF Ingreso</button>
                        <button v-if="tr.fmp_estado == 3" type="button" class="mv-btn mv-btn-pdf" @click="idmovimiento=tr;verificacionIngresoEgreso=2;popupDocumentoIngresoNO = true"><i class="far fa-file-pdf"></i> PDF Egreso</button>
                        <button v-if="tr.fmp_estado == 4" type="button" class="mv-btn mv-btn-pdf" @click="idmovimiento=tr;verificacionIngresoEgreso=3;popupDocumentoComboNO = true"><i class="far fa-file-pdf"></i> PDF Combos</button>
                        <button v-if="puedeRevertir(tr) && contificoDisponible(tr.id_periodo)" type="button" class="mv-btn mv-btn-revertir" @click="abrirRevertir(tr)"><i class="fas fa-undo"></i> Revertir</button>
                        <button v-if="tr.fmp_estado == 0 || tr.fmp_estado == 2" type="button" class="mv-btn mv-btn-eliminar" @click="getPreguntaEliminarMovimientoNO(tr); idmovimiento = tr;"><i class="fas fa-trash-alt"></i> Eliminar</button>
                    </div>
                </vs-td>
            </vs-tr>
        </template>
    </vs-table>
    <!-- SECCION ENVIAR A CONTIFICO (movimientos guardados sin enviar) -->
    <vs-popup class="holamundo2 mvp" :title="movContifico ? `Enviar a Contifico: ${movContifico.fmp_id}` : 'Enviar a Contifico'" :active.sync="popupEnviarContifico">
        <div v-if="popupEnviarContifico && movContifico" class="mvp-cuerpo">
            <div class="mvp-aviso" :class="movLlevaPrecio ? 'mvp-aviso-ing' : 'mvp-aviso-egr'">
                <i class="fas" :class="movLlevaPrecio ? 'fa-arrow-circle-down' : 'fa-arrow-circle-up'"></i>
                <div>
                    Se creará el <b>{{ movLlevaPrecio ? 'ingreso (ING)' : 'egreso (EGR)' }}</b> en Contifico con los productos de este movimiento.
                    Si algún producto no existe en Contifico, no se enviará nada.
                </div>
            </div>

            <label class="mvp-label">Empresa de Contifico <span class="text-danger">*</span></label>
            <v-select
                :options="listaEmpresasContifico"
                :reduce="empresa => empresa.id"
                label="descripcion_corta"
                :get-option-label="etiquetaEmpresa"
                v-model="empresaContificoEnvio"
                placeholder="Seleccione una empresa..."
                class="w-full"
            />

            <!-- Precios: solo los ingresos los llevan (Contifico los ignora en egresos) -->
            <div v-if="movLlevaPrecio" class="mvp-precios">
                <div class="mvp-precios-titulo">
                    <span><i class="fas fa-tags"></i> Precio de cada producto</span>
                    <small>Sugerido desde el valor del producto (0 si no tiene). Edítelo si hace falta. No se guarda en la plataforma.</small>
                </div>
                <div v-if="cargandoProductosEnvio" class="mvp-cargando"><i class="fas fa-spinner fa-spin"></i> Cargando productos...</div>
                <div v-else class="mvp-tabla-wrap">
                    <table class="mvp-tabla">
                        <thead>
                            <tr>
                                <th>Código</th>
                                <th>Producto</th>
                                <th class="mvp-c">Cantidad</th>
                                <th class="mvp-c">Precio</th>
                                <th class="mvp-c">Subtotal</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="p in productosEnvio" :key="p.codigo">
                                <td class="mvp-cod">{{ p.codigo }}</td>
                                <td>{{ p.nombre }}</td>
                                <td class="mvp-c"><b>{{ p.cantidad }}</b></td>
                                <td class="mvp-c">
                                    <span class="mvp-moneda"><i>$</i><input
                                        v-model="p.precio"
                                        class="mvp-input"
                                        :class="{ 'mvp-input-cero': !(Number(p.precio) > 0) }"
                                        type="text"
                                        inputmode="decimal"
                                        placeholder="0.00"
                                        autocomplete="off"
                                        @keypress="soloPrecio($event)"
                                        @blur="p.precio = normalizarPrecio(p.precio)"
                                    /></span>
                                </td>
                                <td class="mvp-c mvp-subtotal">$ {{ (normalizarPrecio(p.precio) * p.cantidad).toFixed(2) }}</td>
                            </tr>
                            <tr v-if="productosEnvio.length === 0">
                                <td colspan="5" class="mvp-vacio">Este movimiento no tiene productos con cantidad.</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <div class="mvp-resumen">
                    <span><b>{{ productosEnvio.length }}</b> {{ productosEnvio.length === 1 ? 'producto' : 'productos' }} · <b>{{ unidadesEnvio }}</b> unidades</span>
                    <span class="mvp-total">Total estimado <b>$ {{ totalEstimadoEnvio.toFixed(2) }}</b></span>
                </div>
                <div v-if="preciosEnCeroEnvio > 0" class="mvp-alerta">
                    <i class="fas fa-exclamation-triangle"></i>
                    {{ preciosEnCeroEnvio }} {{ preciosEnCeroEnvio === 1 ? 'producto tiene' : 'productos tienen' }} precio 0: Contifico los valora a 0 y baja su costo promedio. No es obligatorio, pero se recomienda completarlos.
                </div>
            </div>
            <div v-else class="mvp-nota">
                <i class="fas fa-info-circle"></i>
                Los egresos no llevan precio: Contifico los valora con el costo promedio del producto.
            </div>

            <div class="flex justify-center gap-3 mt-6">
                <vs-button color="success" icon-pack="feather" icon="icon-send" @click="confirmarEnviarContifico()">Enviar a Contifico</vs-button>
                <vs-button color="danger" type="border" @click="popupEnviarContifico = false">Cancelar</vs-button>
            </div>
        </div>
    </vs-popup>
    <!-- SECCION REVERTIR (crea el movimiento contrario; Contifico no permite anular ni eliminar movimientos por API) -->
    <vs-popup class="holamundo2 mvp" :title="movRevertir ? `Revertir movimiento: ${movRevertir.fmp_id}` : 'Revertir movimiento'" :active.sync="popupRevertir">
        <div v-if="popupRevertir && movRevertir" class="mvp-cuerpo">
            <div v-if="cargandoRevertir" class="mvp-cargando"><i class="fas fa-spinner fa-spin"></i> Revisando el movimiento...</div>
            <template v-else-if="vistaRevertir">
                <div class="mvp-aviso mvp-aviso-rev">
                    <i class="fas fa-undo"></i>
                    <div>
                        <div>
                            Se creará el <b>{{ vistaRevertir.tipo_reversa === 'EGR' ? 'egreso' : 'ingreso' }} contrario</b> con los mismos productos y cantidades.
                            En la plataforma el stock <b>{{ vistaRevertir.tipo_reversa === 'EGR' ? 'se resta' : 'se devuelve' }}</b> y queda como estaba antes del movimiento.
                        </div>
                        <div class="mt-2">
                            <template v-if="vistaRevertir.enviado_contifico">
                                En Contifico también se crea el {{ vistaRevertir.tipo_reversa === 'EGR' ? 'egreso (EGR)' : 'ingreso (ING)' }} contrario
                                (el original es <b>{{ vistaRevertir.contifico_codigo }}</b>). Contifico no permite anular ni eliminar movimientos por API, por eso queda el historial de los dos.
                            </template>
                            <template v-else>
                                Este movimiento no se envió a Contifico, así que allá no se hace nada y ya no podrá enviarse.
                            </template>
                        </div>
                    </div>
                </div>

                <div v-if="vistaRevertir.origen_venta" class="mvp-alerta">
                    <i class="fas fa-exclamation-triangle"></i>
                    Este egreso se creó al enviar la venta <b>{{ vistaRevertir.origen_venta }}</b> como Egreso. Revertirlo devuelve el stock (plataforma y Contifico), pero
                    <b>la venta no se anula</b>: quedará marcada como «Enviado y revertido».
                </div>

                <div v-if="vistaRevertir.stock_insuficiente && vistaRevertir.stock_insuficiente.length > 0" class="mvp-alerta mvp-alerta-roja">
                    <i class="fas fa-ban"></i>
                    No se puede revertir ahora: el stock quedaría negativo en
                    <b>{{ vistaRevertir.stock_insuficiente.slice(0, 5).map(p => p.codigo).join(', ') }}</b><span v-if="vistaRevertir.stock_insuficiente.length > 5"> y {{ vistaRevertir.stock_insuficiente.length - 5 }} más</span>
                    (el stock actual es menor que lo que ingresó este movimiento).
                </div>

                <div class="mvp-precios">
                    <div class="mvp-precios-titulo">
                        <span><i class="fas fa-boxes"></i> Productos del movimiento</span>
                        <small v-if="vistaRevertir.lleva_precio">Contifico exige un precio en el ingreso de la reversa. Use el costo promedio vigente para no alterarlo; se sugiere el costo del egreso original (si tiene un solo producto) o el valor del producto. Edítelo si hace falta. No se guarda en la plataforma.</small>
                    </div>
                    <div class="mvp-tabla-wrap">
                        <table class="mvp-tabla">
                            <thead>
                                <tr>
                                    <th>Código</th>
                                    <th>Producto</th>
                                    <th class="mvp-c">Cantidad</th>
                                    <th v-if="vistaRevertir.lleva_precio" class="mvp-c">Precio</th>
                                    <th v-if="vistaRevertir.lleva_precio" class="mvp-c">Subtotal</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr v-for="p in productosRevertir" :key="p.codigo">
                                    <td class="mvp-cod">{{ p.codigo }}</td>
                                    <td>{{ p.nombre }}</td>
                                    <td class="mvp-c"><b>{{ p.cantidad }}</b></td>
                                    <td v-if="vistaRevertir.lleva_precio" class="mvp-c">
                                        <span class="mvp-moneda"><i>$</i><input
                                            v-model="p.precio"
                                            class="mvp-input"
                                            :class="{ 'mvp-input-cero': !(Number(p.precio) > 0) }"
                                            type="text"
                                            inputmode="decimal"
                                            placeholder="0.00"
                                            autocomplete="off"
                                            :title="p.origen_precio === 'costo_contifico' ? 'Sugerido: costo con el que Contifico valoró el egreso' : (p.origen_precio === 'pro_valor' ? 'Sugerido: valor del producto' : 'Sin precio sugerido')"
                                            @keypress="soloPrecio($event)"
                                            @blur="p.precio = normalizarPrecio(p.precio)"
                                        /></span>
                                    </td>
                                    <td v-if="vistaRevertir.lleva_precio" class="mvp-c mvp-subtotal">$ {{ (normalizarPrecio(p.precio) * p.cantidad).toFixed(2) }}</td>
                                </tr>
                                <tr v-if="productosRevertir.length === 0">
                                    <td :colspan="vistaRevertir.lleva_precio ? 5 : 3" class="mvp-vacio">Sin productos para enviar a Contifico.</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                    <div v-if="vistaRevertir.lleva_precio" class="mvp-resumen">
                        <span><b>{{ productosRevertir.length }}</b> {{ productosRevertir.length === 1 ? 'producto' : 'productos' }}</span>
                        <span class="mvp-total">Total estimado <b>$ {{ totalRevertir.toFixed(2) }}</b></span>
                    </div>
                    <div v-if="vistaRevertir.lleva_precio && preciosEnCeroRevertir > 0" class="mvp-alerta">
                        <i class="fas fa-exclamation-triangle"></i>
                        {{ preciosEnCeroRevertir }} {{ preciosEnCeroRevertir === 1 ? 'producto tiene' : 'productos tienen' }} precio 0: Contifico lo recibirá a 0 y bajará su costo promedio.
                    </div>
                </div>
            </template>

            <div class="flex justify-center gap-3 mt-6">
                <vs-button color="danger" icon-pack="feather" icon="icon-rotate-ccw" :disabled="cargandoRevertir || !vistaRevertir || (vistaRevertir.stock_insuficiente && vistaRevertir.stock_insuficiente.length > 0)" @click="confirmarRevertir()">Revertir movimiento</vs-button>
                <vs-button color="dark" type="border" @click="popupRevertir = false">Cancelar</vs-button>
            </div>
        </div>
    </vs-popup>
    <!-- Productos que no existen en Contifico -->
    <VerificacionProductosContifico
        :visible.sync="popupVerificacionContifico"
        :documento="movContifico ? movContifico.fmp_id : ''"
        :empresa="empresaVerificacionTexto"
        :verificacion="verificacionContifico"
    />
    <!-- SECCION REGISTRO -->
    <vs-popup class="informacionformhijo" @close="getMovimientoProductoParametro();" fullscreen :title="`Movimiento No Operativo: ${this.CompletoIngreso}`" :active.sync="popupNewIngresoNO">
        <NuevoIngresoNO v-if="popupNewIngresoNO" :btn_propiedades="btn_propiedades" :CompletoIngreso="CompletoIngreso" :SecuencialIngreso="SecuencialIngreso" @change="changeHandleNuevoMovimiento" @f_guardar="f_guardar" @actualizarBtnPropiedades="actualizarBtn" />
    </vs-popup>
    <!-- SECCION EDITAR -->
    <vs-popup class="informacionformhijo" @close="getMovimientoProductoParametro();" fullscreen :title="idmovimiento.fmp_estado === 0 ? `Editar Ingreso No Operativo: ${this.CompletoIngreso}` : `Editar Egreso No Operativo: ${this.CompletoIngreso}`" :active.sync="popupNewEditarNO">
        <NuevoIngresoNO v-if="popupNewEditarNO" :btn_propiedades="btn_propiedades" :CompletoIngreso="CompletoIngreso" :idmovimiento="idmovimiento" @change="changeHandleEditarMovimiento" @f_guardar="f_guardar" />
    </vs-popup>
    <!-- SECCION EDITAR OBSERVACIÓN -->
    <vs-popup class="holamundo2" @close="getMovimientoProductoParametro();" :title="`Editar Observación del Movimiento: ${this.CompletoIngreso}`" :active.sync="popupNewEditarObservacionNO">
        <ObservacionMovimientoNO v-if="popupNewEditarObservacionNO" :btn_propiedades="btn_propiedades" :CompletoIngreso="CompletoIngreso" :idmovimiento="idmovimiento" @change="changeHandleEditarObservacionMovimiento" />
    </vs-popup>
    <!-- SECCION INGRESO GENERAR PDF INGRESO Y EGRESO -->
    <vs-popup fullscreen class="holamundo2" @close="getMovimientoProductoParametro();" :title="`Documento No Operativo Generado: ${idmovimiento.fmp_id}`" :active.sync="popupDocumentoIngresoNO">
        <DocumentoIngresoNO v-if="popupDocumentoIngresoNO" :CompletoIngreso="CompletoIngreso" :idmovimiento="idmovimiento" :verificacionIngresoEgreso="verificacionIngresoEgreso" @change="changeHandleGenerarDocumentoIngreso" />
    </vs-popup>
    <!-- SECCION INGRESO GENERAR PDF COMBOS -->
    <vs-popup fullscreen class="holamundo2" @close="getMovimientoProductoParametro();" :title="`Generar Documento Combos: ${idmovimiento.fmp_id}`" :active.sync="popupDocumentoComboNO">
        <DocumentoComboNO v-if="popupDocumentoComboNO" :CompletoIngreso="CompletoIngreso" :idmovimiento="idmovimiento" :verificacionIngresoEgreso="verificacionIngresoEgreso" @change="changeHandleGenerarDocumentoCombos" />
    </vs-popup>
    <!-- SECCION INGRESO GENERAR PDF -->
    <vs-popup class="holamundo2" @close="getMovimientoProductoParametro();" fullscreen :title="`Generar Egreso No Operativo: ${this.CompletoIngreso2}`" :active.sync="popupNewGenerarEgresoNO">
        <GenerarEgresoNO v-if="popupNewGenerarEgresoNO" :CompletoIngreso2="CompletoIngreso2" :SecuenciaEgreso="SecuenciaEgreso" :idmovimiento="idmovimiento" @change="changeHandleEgresoNO" />
    </vs-popup>
    <!-- SECCION ELIMINAR MOVIMIENTO -->
    <vs-popup class="holamundo2" @close="getMovimientoProductoParametro();" :title="`Eliminar Movimiento: ${this.idmovimiento.fmp_id}`" :active.sync="popupActivoEliminarMovimientoNO">
        <eliminarMovimientoNO v-if="popupActivoEliminarMovimientoNO" :CompletoIngreso="CompletoIngreso" :SecuencialIngreso="SecuencialIngreso" :idmovimiento="idmovimiento" @change="changeHandleEliminarNO" />
    </vs-popup>
</div>
</template>

    
<script>
import Vue from "vue";
import axios from "axios";
import vSelect from "vue-select";
import ContificoActivoMixin from "@/mixins/ContificoActivoMixin";
import { leerPrecios, borrarPrecios, normalizarPrecio as normalizarPrecioFn } from "./preciosMovimiento";
const NuevoIngresoNO = () => import('./movimiento_NO_producto_Ingreso')
const GenerarEgresoNO = () => import('./movimiento_NO_producto_Egreso')
const DocumentoIngresoNO = () => import('./Reportes/movimiento_NO_producto_IngresoGeneracionDocumento')
const DocumentoComboNO = () => import('./Reportes/movimiento_NO_producto_ComboGeneracionDocumento.vue')
const eliminarMovimientoNO = () => import('./movimiento_NO_producto_Eliminar.vue')
const ObservacionMovimientoNO = () => import('./movimiento_NO_producto_Observacion.vue')
const VerificacionProductosContifico = () => import('./VerificacionProductosContifico.vue')
export default {
    mixins: [ContificoActivoMixin],
    watch: {
        // Contifico activo por periodo (configuracion_general): solo se ofrece enviar o revertir si el periodo lo tiene activo
        MovimientoProducto(lista) { this.cargarContificoPeriodos((lista || []).map(m => m.id_periodo)); }
    },
    data() {
        return {
            options1: [{
                    text: '--Seleccione--',
                    value: null
                },
                {
                    text: 'Ingresos',
                    value: 0
                },
                {
                    text: 'Egresos',
                    value: 1
                },
                {
                    text: 'Combos',
                    value: 2
                },
            ],
            arregloLibros: [],
            MovimientoProducto: [],
            datosSeleccionadoLibros: [],
            infoPedido: {
                libro: '',
            },
            tipo: '0',
            busquedaxperiodo: "",
            busquedaxestadomovimiento: "",
            arregloMovimientoxPeriodo: [],
            SecuencialIngreso: "",
            SecuenciaEgreso: "",
            LetraIngreso: "",
            NombreIngreso: "",
            CompletoIngreso: "",
            CompletoIngreso2: "",
            PeriodoUser: "",
            popupNewIngresoNO: false,
            popupNewEditarNO: false,
            popupNewEditarObservacionNO: false,
            // Enviar a Contifico un movimiento guardado sin enviar
            popupEnviarContifico: false,
            movContifico: null,
            empresaContificoEnvio: null,
            listaEmpresasContifico: [],
            // Precios de los ING a enviar (se capturan de nuevo: no se guardan en la BD)
            productosEnvio: [],
            cargandoProductosEnvio: false,
            movLlevaPrecio: false,
            // Revertir un movimiento finalizado (crea el movimiento contrario)
            popupRevertir: false,
            movRevertir: null,
            vistaRevertir: null,
            productosRevertir: [],
            cargandoRevertir: false,
            // Modal "Verificación de Productos en Contifico" (productos que no existen en Contifico)
            popupVerificacionContifico: false,
            verificacionContifico: null,
            empresaVerificacionTexto: '',
            popupNewGenerarEgresoNO: false,
            popupDocumentoIngresoNO: false,
            popupDocumentoComboNO: false,
            popupActivoEliminarMovimientoNO: false,
            tabMovimientoProducto: {
                trans_nombre: "",
                trans_ruc: "",
                trans_direccion: "",
                trans_guia_remision: "",
            },
            parametrobusqueda: "",
            // Modo de búsqueda activo: 'codigomovimiento' (por código) | 'TipoMovimiento' (ingresos/egresos/combos)
            busqueda: 'codigomovimiento',
            valorBusqueda: "0",
            conteoregistros: 0,
            registrosmaximos: 0,
            idmovimiento: [],
            verificacionIngresoEgreso: 0,
            tipo_accion: 0, // 0 guardar, 1 editar
            prov_codigo: 0, //codigo proveedor
            btn_propiedades: {}, // propiedades del boton guardar o editar

        };
    },
    components: {
        "v-select": vSelect,
        NuevoIngresoNO,
        DocumentoIngresoNO,
        GenerarEgresoNO,
        eliminarMovimientoNO,
        DocumentoComboNO,
        ObservacionMovimientoNO,
        VerificacionProductosContifico,
    },
    computed: {
        unidadesEnvio() {
            return this.productosEnvio.reduce((t, p) => t + (Number(p.cantidad) || 0), 0);
        },
        totalEstimadoEnvio() {
            return this.productosEnvio.reduce((t, p) => t + normalizarPrecioFn(p.precio) * (Number(p.cantidad) || 0), 0);
        },
        preciosEnCeroEnvio() {
            return this.productosEnvio.filter(p => !(normalizarPrecioFn(p.precio) > 0)).length;
        },
        totalRevertir() {
            return this.productosRevertir.reduce((t, p) => t + normalizarPrecioFn(p.precio) * (Number(p.cantidad) || 0), 0);
        },
        preciosEnCeroRevertir() {
            return this.productosRevertir.filter(p => !(normalizarPrecioFn(p.precio) > 0)).length;
        },
    },
    mounted() {
        this.getMovimientoProductoConteo();
    },
    methods: {
        // Pestañas del filtro (Código / Tipo Movimiento): solo limpia si cambia de modo
        cambiarTipoFiltro(nuevo) {
            if (String(this.tipo) === nuevo) return;
            this.tipo = nuevo;
            this.busqueda = nuevo === '0' ? 'codigomovimiento' : 'TipoMovimiento';
            this.limpiar();
        },
        // MINO = ingreso, MENO = egreso, MCNO = combos
        tipoMov(tr) {
            const id = String(tr.fmp_id || '');
            if (id.indexOf('MINO') === 0) return 'ING';
            if (id.indexOf('MENO') === 0) return 'EGR';
            if (id.indexOf('MCNO') === 0) return 'COMBO';
            return 'OTRO';
        },
        // Texto del select de empresa: "Grupocalmed 2026 - ID 4"
        etiquetaEmpresa(empresa) {
            return empresa.descripcion_corta + ' - ID ' + empresa.id;
        },
        limpiar() {
            this.parametrobusqueda = '';
            this.getMovimientosTodos();
        },
        // Ingresos y egresos mezclados (sin combos), del más reciente al más antiguo: lo que se ve si no hay filtro elegido
        getMovimientosTodos() {
            let me = this;
            me.$vs.loading();
            me.$http.get(me.$server_url + 'GetMovimientos_NO_Producto_xfiltro?busqueda=todos')
                .then(res => { me.MovimientoProducto = Array.isArray(res.data) ? res.data : []; })
                .catch(err => { console.log(err + ' error'); me.MovimientoProducto = []; })
                .finally(() => { me.$vs.loading.close(); });
        },
        // Botones Ingresos / Egresos / Combos: al pulsar el activo se quita el filtro y vuelve la lista general
        seleccionarTipo(valor) {
            this.parametrobusqueda = this.parametrobusqueda === valor ? '' : valor;
            this.getMovimientoProductoParametro();
        },
        getSecuencialIngresoxID_Parametro(datos) {
            let me = this;
            //ID DE INGRESO NO OPERATIVO
            let id_ingreso = datos.id_documento;
            me.$vs.loading();
            let msj_1 = "No hay ID Tipo Documento para esta búsqueda"
            this.$http.get(this.$server_url + "GetTipoDocumento_secuenciaxid?id_documento=" + id_ingreso)
                .then(function (res) {
                    me.SecuencialIngreso = res.data.tdo_secuencial_calmed;
                    me.LetraIngreso = res.data.tdo_letra;
                    me.NombreIngreso = res.data.tdo_nombre;
                    me.getPeriodoxID_Parametro();
                    if (me.SecuencialIngreso.length === 0) {
                        me.f_notificaciones(msj_1, 'danger')
                        me.SecuencialIngreso = [];
                    } else {
                        if (res.data.message) {
                            let msj = res.data.message
                            me.f_notificaciones(msj, 'success')
                        }
                    }
                })
                .catch(function (error) {
                    if (error.response && error.response.status === 404) {
                        me.f_notificaciones(msj_1, 'danger')
                        me.Transportes = [];
                    } else {
                        console.log(error + " error");
                    }
                })
                .finally(() => {
                    me.$vs.loading.close();
                });
        },
        getSecuencialEgresoxID_Parametro() {
            let me = this;
            //ID DE INGRESO NO OPERATIVO
            let id_ingreso = 7;
            me.$vs.loading();
            this.$http.get(this.$server_url + "GetTipoDocumento_secuenciaxid?id_documento=" + id_ingreso)
                .then(function (res) {
                    me.SecuenciaEgreso = res.data.tdo_secuencial_calmed;
                    me.LetraIngreso = res.data.tdo_letra;
                    me.NombreIngreso = res.data.tdo_nombre;
                    me.getPeriodoxID_Parametro_Egreso();
                    if (me.SecuenciaEgreso.length === 0) {
                        me.f_notificaciones("No hay ID Tipo Documento para esta búsqueda", 'danger')
                        me.SecuenciaEgreso = [];
                        me.$vs.loading.close();
                    } else {
                        // me.filtroRegion();
                        me.$vs.loading.close();
                        if (res.data.message) {
                            me.f_notificaciones(res.data.message, 'success')
                        }
                    }
                })
                .catch(function (error) {
                    if (error.response && error.response.status === 404) {
                        me.f_notificaciones("No hay ID Tipo Documento para esta búsqueda", 'danger')
                        me.Transportes = [];
                    } else {
                        console.log(error + " error");
                    }
                })
                .finally(() => {
                    me.$vs.loading.close();
                });
        },
        getMovimientoxPeriodo() {
            let me = this;
            this.$http.get(this.$server_url + 'periodo2')
                //axios.get(this.$apifacturacion_url + 'f_Producto')
                .then(res => {
                    this.arregloMovimientoxPeriodo = res.data;
                })
                .catch(err => {
                    console.log(err)
                })
        },
        getPeriodoxID_Parametro() {
            let me = this;
            //ID DE INGRESO NO OPERATIVO
            const periodolocal = localStorage.getItem("periodo_id");
            const usuariorespo = localStorage.getItem("usuario");
            const usuarioObjeto = JSON.parse(usuariorespo);
            // me.$vs.loading();
            this.$http.get(this.$server_url + "GetPeriodo_xID?idperiodorecibido=" + periodolocal)
                .then(function (res) {
                    me.PeriodoUser = res.data;
                    me.CompletoIngreso = me.LetraIngreso + "-" + me.PeriodoUser[0].codigo_contrato + "-" + usuarioObjeto.iniciales + "-" + me.SecuencialIngreso;
                    me.guardarnuevoIngreso_Producto_NO();
                    if (me.PeriodoUser.length === 0) {
                        me.f_notificaciones("El usuario no tiene periodo", 'danger')
                        me.PeriodoUser = [];
                    } else {
                        // me.filtroRegion();
                        if (res.data.message) {
                            me.f_notificaciones(res.data.message, 'success')
                        }
                    }
                })
                .catch(function (error) {
                    if (error.response && error.response.status === 404) {
                        me.f_notificaciones("No hay Periodo para esta búsqueda", 'danger')
                        me.Transportes = [];
                    } else {
                        console.log(error + " error");
                    }
                })
                .finally(() => {
                    me.$vs.loading.close();
                });
        },
        getPeriodoxID_Parametro_Egreso() {
            let me = this;
            //ID DE INGRESO NO OPERATIVO
            const periodolocal = localStorage.getItem("periodo_id");
            const usuariorespo = localStorage.getItem("usuario");
            const usuarioObjeto = JSON.parse(usuariorespo);
            me.$vs.loading();
            this.$http.get(this.$server_url + "GetPeriodo_xID?idperiodorecibido=" + periodolocal)
                .then(function (res) {
                    me.PeriodoUser = res.data;
                    me.CompletoIngreso2 = me.LetraIngreso + "-" + me.PeriodoUser[0].codigo_contrato + "-" + usuarioObjeto.iniciales + "-" + me.SecuenciaEgreso;
                    me.popupNewGenerarEgresoNO = true;
                    if (me.PeriodoUser.length === 0) {
                        let msj = "El usuario no tiene periodo";
                        me.f_notificaciones(msj, 'danger')
                        me.PeriodoUser = [];
                    } else {
                        me.guardarnuevoIngreso_Producto_NO();
                        if (res.data.message) {
                            me.f_notificaciones(res.data.message, 'success');
                        }
                    }
                })
                .catch(function (error) {
                    if (error.response && error.response.status === 404) {
                        me.f_notificaciones("No hay Periodo para esta búsqueda", 'danger');
                        me.Transportes = [];
                    } else {
                        console.log(error + " error");
                    }
                })
                .finally(() => {
                    me.$vs.loading.close();
                });
        },
        verificarIniciales() {
            this.CompletoIngreso = "";
            const usuariorespo = localStorage.getItem("usuario");
            const usuarioObjeto = JSON.parse(usuariorespo);
            if (!usuarioObjeto.iniciales) {
                this.$vs.dialog({
                    type: 'confirm',
                    color: 'danger',
                    title: "Alerta",
                    // acceptText: 'Aceptar',
                    cancelText: 'Cancelar',
                    text: 'Usuario sin iniciales, no puede generar ACTA. Comuniquese con el equipo de soporte.',
                    // accept: this.aceptarLibrosObsequios
                })
                return
            } else {
                this.getNuevo();
            }
        },
        getMovimientoProductoConteo() {
            let me = this;
            me.$vs.loading()
            this.$http.get(this.$server_url + 'Get_Movimientos_NO_ProductoContador?conteo=' + me.registrosmaximos)
                .then(function (res) {
                    me.Verificacionconteo = res.data.mensaje;
                    me.conteoregistros = res.data.conteo;
                    // console.log(me.Verificacionconteo,"conteofianljeyson", me.conteoregistros)
                    me.MovimientoProducto = [];
                    // Sin ningún filtro elegido: ingresos y egresos mezclados, del más reciente al más antiguo (sin combos)
                    me.getMovimientosTodos();
                    // me.getMovimientoProducto();
                    // if (me.Verificacionconteo == 'data_menor') {
                    //     me.MovimientoProducto = [];
                    //     me.getMovimientoProducto();
                    //     // console.log("entro aqui");
                    // } else if (me.Verificacionconteo == 'data_igual') {
                    //     me.MovimientoProducto = [];
                    //     //Se manda la funcion apra que en los nuevos registros
                    //     me.getMovimientoProducto();
                    //     me.getMovimientoProducto_regduplicados();
                    //     me.getMovimientoxPeriodo();
                    //     me.getMovimientoProductoParametro();
                    //     // me.getMovimientoProductoParametro();
                    //     // console.log("entro ACA");
                    // }
                })
                .catch(function (error) {
                    if (error.response && error.response.status === 404) {
                        me.f_notificaciones('No hay Tipo Empaque para esta búsqueda', 'danger')
                        me.MovimientoProducto = [];
                    } else {
                        console.log(error + ' error');
                    }
                })
                .finally(() => {
                    me.$vs.loading.close();
                });
        },
        getMovimientoProducto() {
            let me = this;
            this.$http.get(this.$server_url + 'Get_Movimientos_NO_Producto')
                //axios.get(this.$apifacturacion_url + 'f_Producto')
                .then(res => {
                    //let resultado = res.data.productos.filter(p => p.proCodigo !== 0);
                    //this.Productos = resultado;
                    this.MovimientoProducto = res.data;
                    this.MovimientoProducto_sinfiltro = res.data;
                    me.$vs.loading.close()
                    // console.log(this.Productos);
                    // console.log(this.Grupos);
                })
                .catch(err => {
                    console.log(err);
                    me.$vs.loading.close()
                })
        },
        getMovimientoProducto_regduplicados() {
            let me = this;
            me.$vs.loading()
            this.$http.get(this.$server_url + 'Get_Movimientos_NO_Producto')
                //axios.get(this.$apifacturacion_url + 'f_Producto')
                .then(res => {
                    //let resultado = res.data.productos.filter(p => p.proCodigo !== 0);
                    //this.Productos = resultado;
                    this.MovimientoProducto_sinfiltro = res.data;
                    me.$vs.loading.close()
                    // console.log(this.Productos);
                    // console.log(this.Grupos);
                })
                .catch(err => {
                    console.log(err);
                    me.$vs.loading.close()
                })
        },
        getMovimientoProductoParametro() {
            let me = this;
            //this.showAgregarNuevo = true;
            // console.log("leee");
            if (me.parametrobusqueda === null || me.parametrobusqueda === undefined || me.parametrobusqueda === '' || me.parametrobusqueda === 'undefined') {
                me.getMovimientosTodos();
                return false;
            }
            me.MovimientoProducto = [];
            if (me.busqueda == 'codigomovimiento' && me.parametrobusqueda.length < 2) {
                me.f_notificaciones('Minimo 2 caracteres de busqueda', 'danger')
                return false;
            }
            // console.log(me.parametrobusqueda,"anmtes de busqueda");
            if (me.parametrobusqueda === null || me.parametrobusqueda === '' || me.parametrobusqueda === 'undefined') {
                me.f_notificaciones('Realice una búsqueda', 'danger')
                return false;
            }
            me.$vs.loading()
            //axios.get(this.$apifacturacion_url + 'f_Producto/GetxParametros?busqueda='+me.busqueda+'&razonbusqueda='+me.parametrobusqueda)
            this.$http.get(this.$server_url + 'GetMovimientos_NO_Producto_xfiltro?busqueda=' + me.busqueda + '&razonbusqueda=' + me.parametrobusqueda)
                .then(function (res) {
                    // console.log(res.data);
                    // let resultado = res.data.filter(c => c.cliCi !== 0);
                    me.MovimientoProducto = res.data;
                    if (me.MovimientoProducto.length === 0) {
                        me.f_notificaciones('No hay Movimientos para esta búsqueda', 'danger')
                        me.MovimientoProducto = [];
                    } else {
                        if (res.data.message) {
                            me.f_notificaciones(res.data.message, 'success')
                        }
                    }
                })
                .catch(function (error) {
                    if (error.response && error.response.status === 404) {
                        me.f_notificaciones('No hay Tipo Empaque para esta búsqueda', 'danger')
                        me.MovimientoProducto = [];
                    } else {
                        console.log(error + ' error');
                    }
                })
                .finally(() => {
                    me.$vs.loading.close();
                });
        },
        guardarnuevoIngreso_Producto_NO() {
            let me = this;
            const usuariorespo = localStorage.getItem("usuario");
            const usuarioObjeto = JSON.parse(usuariorespo);
            const periodolocal = localStorage.getItem("periodo_id");
            if (this.prov_codigo == 0) {
                let msj = "Seleccione un proveedor"
                me.f_notificaciones(msj, 'danger')
                return;
            }
            let datos = {
                "fmp_id": me.CompletoIngreso,
                "id_periodo": periodolocal,
                "fmp_estado": 0,
                "user_created": usuarioObjeto.idusuario,
                "secuencialconteo": parseInt(me.SecuencialIngreso),
                "prov_codigo": this.prov_codigo,
                "tipo_ingreso": this.tipo_ingreso,
                "observacion": this.observacion,
            }
            me.$vs.loading();
            this.$http.post(this.$server_url + 'Post_Registrar_modificar_movimiento_producto', datos)
                .then(res => {
                    me.CompletoIngreso = res.data.fmp_id;
                    console.log('exitoooooooooooooooooo', res.data, me.CompletoIngreso)
                    let msj = 'Movimiento guardado con exito'
                    me.f_notificaciones(msj, 'success', 'icon-check')
                })
                .catch(function () {
                    let msj = 'Movimiento no se pudo guardar'
                    me.f_notificaciones(msj, 'danger')
                })
                .finally(() => {
                    me.$vs.loading.close();
                });
        },
        getNuevo() {
            this.CompletoIngreso = '';
            this.btn_propiedades = {
                accion_guardar: 1, //1 - guardar, 2 - editar
                btn_txt: 'Guardar',
                btn_color: 'primary',
            }
            this.popupNewIngresoNO = true;
            // this.getSecuencialIngresoxID_Parametro();
        },
        getEditar(tr) {
            this.btn_propiedades = {
                accion_guardar: 2, //1 - guardar, 2 - editar
                btn_txt: 'Editar',
                btn_color: 'warning',
            }
            this.CompletoIngreso = tr.fmp_id;
            this.popupNewEditarNO = true;
        },
        // ---------- Contifico ----------
        // Solo los finalizados (ingreso 1 / egreso 3) guardados con estadoContifico = 0
        contificoPendiente(tr) {
            return tr.estadoContifico !== null && tr.estadoContifico !== undefined
                && Number(tr.estadoContifico) === 0 && (tr.fmp_estado == 1 || tr.fmp_estado == 3)
                && !tr.revertido_por; // revertido sin haberse enviado: ya no se envía a Contifico
        },
        // Se puede revertir un ingreso/egreso finalizado que no sea ya una reversa ni esté revertido
        puedeRevertir(tr) {
            return (tr.fmp_estado == 1 || tr.fmp_estado == 3) && /^(MINO|MENO)/.test(String(tr.fmp_id)) && !tr.fmp_id_referencia && !tr.revertido_por;
        },
        abrirRevertir(tr) {
            let me = this;
            me.movRevertir = tr;
            me.vistaRevertir = null;
            me.productosRevertir = [];
            me.cargandoRevertir = true;
            me.popupRevertir = true;
            me.$http.get(me.$server_url + 'api/contifico/empresas/' + (tr.contifico_empresa_id || 0) + '/movimientos/' + encodeURIComponent(tr.fmp_id) + '/revertir/vista')
                .then(res => {
                    const d = res.data && res.data.data;
                    me.vistaRevertir = d || null;
                    me.productosRevertir = ((d && d.productos) || []).map(p => ({
                        codigo: p.codigo, nombre: p.nombre, cantidad: p.cantidad, origen_precio: p.origen_precio,
                        precio: p.precio_sugerido > 0 ? p.precio_sugerido : 0,
                    }));
                })
                .catch(err => {
                    me.popupRevertir = false;
                    const data = err.response && err.response.data;
                    me.$vs.notify({ title: 'No se puede revertir', text: (data && data.message) ? data.message : 'Error al revisar el movimiento', color: 'danger', iconPack: 'feather', icon: 'icon-alert-circle', time: 9000 });
                })
                .finally(() => { me.cargandoRevertir = false; });
        },
        confirmarRevertir() {
            let me = this;
            let usuario = null;
            try { usuario = JSON.parse(localStorage.getItem('usuario')); } catch (e) { usuario = null; }
            const cuerpo = { user_id: usuario ? usuario.idusuario : null };
            if (me.vistaRevertir && me.vistaRevertir.lleva_precio) {
                cuerpo.precios = {};
                me.productosRevertir.forEach(p => { cuerpo.precios[p.codigo] = normalizarPrecioFn(p.precio); });
            }
            me.$vs.loading({ text: 'Revirtiendo movimiento...' });
            me.$http.post(me.$server_url + 'api/contifico/empresas/' + (me.movRevertir.contifico_empresa_id || 0) + '/movimientos/' + encodeURIComponent(me.movRevertir.fmp_id) + '/revertir', cuerpo)
                .then(res => {
                    me.$vs.loading.close();
                    if (res.data.status === 200) {
                        me.popupRevertir = false;
                        me.$vs.notify({ title: 'Movimiento revertido', text: res.data.message, color: 'success', iconPack: 'feather', icon: 'icon-check', time: 9000 });
                        me.getMovimientoProductoParametro();
                    } else {
                        me.$vs.notify({ title: 'Error', text: res.data.message || 'No se pudo revertir', color: 'danger', iconPack: 'feather', icon: 'icon-alert-circle', time: 10000 });
                    }
                })
                .catch(err => {
                    me.$vs.loading.close();
                    const data = err.response && err.response.data;
                    me.$vs.notify({ title: 'No se revirtió', text: (data && data.message) ? data.message : 'Error al revertir el movimiento', color: 'danger', iconPack: 'feather', icon: 'icon-alert-circle', time: 14000 });
                });
        },
        // Solo letras de un número decimal en el campo de precio
        soloPrecio(event) {
            const c = event.which ? event.which : event.keyCode;
            const ok = (c >= 48 && c <= 57) || c === 46 || c === 44;
            if (!ok) { event.preventDefault(); }
        },
        normalizarPrecio(v) {
            return normalizarPrecioFn(v);
        },
        // Productos del movimiento con el precio sugerido: lo recordado en este navegador, o pro_valor, o 0. Solo ING.
        cargarProductosEnvio(tr) {
            let me = this;
            me.productosEnvio = [];
            me.movLlevaPrecio = String(tr.fmp_id).indexOf('MINO') === 0;
            if (!me.movLlevaPrecio) { return; }
            me.cargandoProductosEnvio = true;
            const guardados = leerPrecios(tr.fmp_id);
            me.$http.get(me.$server_url + 'api/contifico/empresas/' + (tr.contifico_empresa_id || 0) + '/movimientos/' + encodeURIComponent(tr.fmp_id) + '/productos')
                .then(res => {
                    const lista = (res.data && res.data.data && res.data.data.productos) || [];
                    me.productosEnvio = lista.map(p => ({
                        codigo: p.codigo,
                        nombre: p.nombre,
                        cantidad: p.cantidad,
                        precio: guardados[p.codigo] !== undefined ? guardados[p.codigo] : (p.pro_valor > 0 ? p.pro_valor : 0),
                    }));
                })
                .catch(() => {
                    me.$vs.notify({ text: 'No se pudieron cargar los productos del movimiento.', color: 'danger', iconPack: 'feather', icon: 'icon-x', time: 6000 });
                })
                .finally(() => { me.cargandoProductosEnvio = false; });
        },
        abrirEnviarContifico(tr) {
            this.movContifico = tr;
            this.empresaContificoEnvio = tr.contifico_empresa_id || null;
            this.popupEnviarContifico = true;
            this.cargarProductosEnvio(tr);
            if (this.listaEmpresasContifico.length === 0) {
                // Mismas empresas que el modal de documentos de Contifico
                this.$http.get(this.$server_url + 'empresa')
                    .then(res => {
                        this.listaEmpresasContifico = (res.data || []).filter(empresa => ![2, 3].includes(empresa.id));
                    });
            }
        },
        confirmarEnviarContifico() {
            let me = this;
            if (!me.empresaContificoEnvio) {
                me.$vs.notify({ text: 'Seleccione la empresa de Contifico', color: 'warning', iconPack: 'feather', icon: 'icon-alert-triangle' });
                return;
            }
            me.$vs.loading({ text: 'Enviando a Contifico...' });
            // Precios (solo ING): lo que se ve en pantalla viaja a Contifico y no se guarda en la plataforma
            const cuerpo = {};
            if (me.movLlevaPrecio) {
                cuerpo.precios = {};
                me.productosEnvio.forEach(p => { cuerpo.precios[p.codigo] = normalizarPrecioFn(p.precio); });
            }
            me.$http.post(me.$server_url + 'api/contifico/empresas/' + me.empresaContificoEnvio + '/movimientos/' + encodeURIComponent(me.movContifico.fmp_id) + '/enviar', cuerpo)
                .then(res => {
                    me.$vs.loading.close();
                    if (res.data.status === 200) {
                        borrarPrecios(me.movContifico.fmp_id);
                        me.popupEnviarContifico = false;
                        me.$vs.notify({ title: 'Éxito', text: res.data.message || 'Movimiento enviado a Contifico', color: 'success', iconPack: 'feather', icon: 'icon-check', time: 6000 });
                        me.getMovimientoProductoParametro();
                    } else {
                        me.$vs.notify({ title: 'Error', text: res.data.message || 'No se pudo enviar a Contifico', color: 'danger', iconPack: 'feather', icon: 'icon-alert-circle', time: 10000 });
                    }
                })
                .catch(err => {
                    me.$vs.loading.close();
                    const data = err.response && err.response.data;
                    if (data && data.verificacion) {
                        // Productos que no existen / inactivos en Contifico: modal con el detalle
                        const empresa = me.listaEmpresasContifico.find(e => e.id === me.empresaContificoEnvio);
                        me.empresaVerificacionTexto = empresa ? empresa.descripcion_corta + ' (ID: ' + empresa.id + ')' : '';
                        me.verificacionContifico = data.verificacion;
                        me.popupEnviarContifico = false;
                        me.popupVerificacionContifico = true;
                        return;
                    }
                    me.$vs.notify({ title: 'Error', text: (data && data.message) ? data.message : 'Error al enviar a Contifico', color: 'danger', iconPack: 'feather', icon: 'icon-alert-circle', time: 12000 });
                });
        },
        getEditarObservacion(tr) {
            this.CompletoIngreso = tr.fmp_id;
            this.popupNewEditarObservacionNO = true;
        },
        actualizarBtn(nuevasPropiedades) {
            // Actualiza las propiedades del botón en el padre
            this.btn_propiedades = nuevasPropiedades;
        },
        getGenerarEgreso() {
            this.getSecuencialEgresoxID_Parametro();
        },
        getPreguntaEliminarMovimientoNO(tr) {
            console.log(tr, "tr de eliminar");
            this.popupActivoEliminarMovimientoNO = true;
        },
        changeHandleGenerarDocumentoIngreso(e) {
            let me = this;
            // console.log("realizarcchangeinicio")
            console.log(e.verificacionemit); // Debería imprimir 1
            if (e.verificacionemit == 1) {
                me.popupDocumentoIngresoNO = false;
            } else if (e.verificacionemit) {
                console.log("Hola");
            }
        },
        changeHandleGenerarDocumentoCombos(e) {
            let me = this;
            // console.log("realizarcchangeinicio")
            console.log(e.verificacionemit); // Debería imprimir 1
            if (e.verificacionemit == 1) {
                me.popupDocumentoIngresoNO = false;
            } else if (e.verificacionemit) {
                console.log("Hola");
            }
        },
        changeHandleEgresoNO(e) {
            let me = this;
            // console.log("realizarcchangeinicio")
            // console.log(e.verificacionemitsaveegreso); // Debería imprimir 1
            if (e.verificacionemitsaveegreso == 1) {
                me.popupNewGenerarEgresoNO = false;
                this.getMovimientoProductoParametro();
            } else if (e.verificacionemitsaveegreso) {
                console.log("Hola");
            }
        },
        changeHandleEditarMovimiento(e) {
            let me = this;
            // console.log("realizarcchangeinicio")
            // console.log(e.verificacionemitsaveandedit); // Debería imprimir 1
            if (e.verificacionemitsaveandedit == 1) {
                me.popupNewEditarNO = false;
                this.getMovimientoProductoParametro();
            } else if (e.verificacionemitsaveandedit) {
                console.log("Hola");
            }
        },
        changeHandleEditarObservacionMovimiento(e) {
            let me = this;
            // console.log("realizarcchangeinicio")
            // console.log(e.verificacionemiteditObservacion); // Debería imprimir 1
            if (e.verificacionemiteditObservacion == 1) {
                console.log("Emit Recibido por guardar");
                me.popupNewEditarObservacionNO = false;
                this.getMovimientoProductoParametro();
            } else if (e.verificacionemiteditObservacion == 2) {
                console.log("Emit Recibido por cancelar");
                me.popupNewEditarObservacionNO = false;
                this.getMovimientoProductoParametro();
            }
        },
        changeHandleNuevoMovimiento(e) {
            let me = this;
            // console.log("realizarcchangeinicio")
            // console.log(e.verificacionemitsaveandedit); // Debería imprimir 1
            if (e.verificacionemitsaveandedit == 1) {
                me.popupNewIngresoNO = false;
                this.getMovimientoProductoParametro();
            } else if (e.verificacionemitsaveandedit) {
                console.log("Hola");
            }
        },
        changeHandleEliminarNO(e) {
            let me = this;
            // console.log("realizarcchangeinicio")
            // console.log(e.verificacionemitdelete); // Debería imprimir 1
            if (e.verificacionemitdelete == 2) {
                // console.log("Viene del cancelar");
                //Viene del cancelar
                me.popupActivoEliminarMovimientoNO = false;
                // this.getMovimientoProductoParametro();
            } else if (e.verificacionemitdelete == 1) {
                //Viene del eliminar
                // console.log("Viene del eliminar");
                me.popupActivoEliminarMovimientoNO = false;
            }
            this.getMovimientoProductoParametro();
        },
        f_guardar(e) {
            // console.log('f_guardar',e)
            this.$vs.loading();
            this.tipo_ingreso = e.tipoIngreso == 0 ? 6 : 7; //6 = ingreso, 7= egreso
            this.prov_codigo = e.idmovimiento.prov_codigo;
            this.observacion = e.idmovimiento.observacion;
            let datos = {
                id_documento: this.tipo_ingreso,
                prov_codigo: e.idmovimiento.prov_codigo,
                observacion: e.idmovimiento.observacion,
            }
            if (this.CompletoIngreso != null & this.CompletoIngreso != "") {
                //si ya existe un movimiento no operativo, se envia a editar
                this.guardarnuevoIngreso_Producto_NO();
                return;
            } else {
                this.getSecuencialIngresoxID_Parametro(datos)
            }

        },
        f_notificaciones(msj, color, icono) {
            color == 'success' ? icono = "icon-check" : icono = "icon-x"
            this.$vs.notify({
                text: msj,
                color: color,
                iconPack: 'feather',
                icon: icono
            })
            return;
        }
    },
};
</script>

    
<style scoped>
.informacionformhijo {
    z-index: 51001;
    /* Asegúrate de que este valor sea alto para que el popup hijo del hijo pueda superponerse */
    /* position: fixed; */
    /* Asegúrate de que la posición sea adecuada */
}
</style>

<style scoped>
/* ============================================================
   Movimientos No Operativos: lista (mismo patron visual que Pre-facturas y el modal Contifico)
   ============================================================ */
.mv {
    --mv-primario: #5b3cc4;
    --mv-primario-suave: #eeeafd;
    --mv-borde: #e8eaf1;
    --mv-texto: #2c3e50;
    --mv-muted: #8a91a5;
}

/* Encabezado */
.mv-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 14px;
    margin-bottom: 16px;
    padding: 16px 20px;
    background: #f3f1ff;
    border: 1px solid #d9d3fb;
    border-left: 4px solid var(--mv-primario);
    border-radius: 14px;
    box-shadow: 0 4px 18px rgba(34, 41, 47, .06);
}
.mv-titulo { display: flex; align-items: center; gap: 14px; }
.mv-titulo-icono {
    width: 44px;
    height: 44px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 20px;
    color: #fff;
    background: var(--mv-primario);
    box-shadow: 0 6px 14px rgba(91, 60, 196, .3);
}
.mv-titulo h3 { margin: 0; font-size: 17px; font-weight: 800; color: var(--mv-texto); }
.mv-titulo span { font-size: 12px; color: var(--mv-muted); }
.mv-btn-nuevo {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 11px 20px;
    border: none;
    border-radius: 10px;
    font-size: 13px;
    font-weight: 700;
    color: #fff;
    cursor: pointer;
    background: #28c76f;
    box-shadow: 0 6px 16px rgba(40, 199, 111, .3);
    transition: transform .1s, box-shadow .15s;
}
.mv-btn-nuevo:hover { transform: translateY(-1px); box-shadow: 0 8px 18px rgba(40, 199, 111, .38); }

/* Filtros */
.mv-filtros {
    margin-bottom: 16px;
    padding: 14px 18px;
    background: #fff;
    border: 1px solid var(--mv-borde);
    border-radius: 14px;
    box-shadow: 0 4px 18px rgba(34, 41, 47, .06);
}
.mv-filtros-cabecera {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 10px;
    margin-bottom: 12px;
}
.mv-filtros-titulo {
    font-size: 12px;
    font-weight: 800;
    letter-spacing: .06em;
    text-transform: uppercase;
    color: var(--mv-muted);
}
.mv-filtros-titulo i { margin-right: 6px; color: var(--mv-primario); }
.mv-segmento {
    display: inline-flex;
    padding: 4px;
    gap: 4px;
    background: #f3f4f8;
    border-radius: 999px;
}
.mv-segmento button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 7px 16px;
    border: none;
    border-radius: 999px;
    background: transparent;
    font-size: 12px;
    font-weight: 700;
    color: #6b7280;
    cursor: pointer;
    transition: background .15s, color .15s, box-shadow .15s;
}
.mv-segmento button:hover { color: var(--mv-primario); }
.mv-segmento button.activo {
    background: #fff;
    color: var(--mv-primario);
    box-shadow: 0 2px 8px rgba(34, 41, 47, .12);
}
.mv-buscador { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }
.mv-input {
    position: relative;
    flex: 1;
    min-width: 260px;
    max-width: 520px;
}
.mv-input i {
    position: absolute;
    left: 14px;
    top: 50%;
    transform: translateY(-50%);
    color: var(--mv-muted);
}
.mv-input input {
    width: 100%;
    height: 42px;
    padding: 0 14px 0 40px;
    font-size: 13px;
    color: var(--mv-texto);
    border: 1px solid #e0e3ec;
    border-radius: 10px;
    background: #fbfbfe;
    outline: none;
    transition: border-color .15s, box-shadow .15s;
}
.mv-input input:focus {
    border-color: #7367f0;
    box-shadow: 0 0 0 3px rgba(115, 103, 240, .15);
    background: #fff;
}
.mv-btn-buscar {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 42px;
    padding: 0 22px;
    border: none;
    border-radius: 10px;
    font-size: 13px;
    font-weight: 700;
    color: #fff;
    cursor: pointer;
    background: var(--mv-primario);
    box-shadow: 0 6px 14px rgba(91, 60, 196, .28);
    transition: transform .1s;
}
.mv-btn-buscar:hover { transform: translateY(-1px); }

/* Filtro por tipo: ingresos / egresos / combos */
.mv-tipos { display: flex; flex-wrap: wrap; gap: 10px; }
.mv-tipo {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 10px 22px;
    border: 2px solid var(--mv-borde);
    border-radius: 12px;
    background: #fbfbfe;
    font-size: 13px;
    font-weight: 700;
    color: #5a6178;
    cursor: pointer;
    transition: transform .1s, border-color .15s, background .15s, box-shadow .15s;
}
.mv-tipo i { font-size: 18px; }
.mv-tipo:hover { transform: translateY(-1px); }
.mv-tipo-0 i { color: #28c76f; }
.mv-tipo-1 i { color: #ff9f43; }
.mv-tipo-2 i { color: #7367f0; }
.mv-tipo-0.activo { border-color: #28c76f; background: #e5f8ed; color: #1f9d57; box-shadow: 0 4px 12px rgba(40, 199, 111, .2); }
.mv-tipo-1.activo { border-color: #ff9f43; background: #fff4e5; color: #d97706; box-shadow: 0 4px 12px rgba(255, 159, 67, .22); }
.mv-tipo-2.activo { border-color: #7367f0; background: var(--mv-primario-suave); color: var(--mv-primario); box-shadow: 0 4px 12px rgba(115, 103, 240, .22); }

/* Tabla: filas tipo tarjeta */
.mv-tabla >>> .vs-table--tbody-table {
    border-collapse: separate;
    border-spacing: 0 12px;
}
.mv-tabla >>> .vs-table--thead th,
.mv-tabla >>> .vs-table--thead .vs-table--thead-th {
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: .06em;
    color: var(--mv-muted);
}
.mv-tabla >>> .vs-table--tbody-table tbody tr {
    box-shadow: none;
    background: transparent;
}
.mv-tabla >>> .vs-table--tbody-table tbody tr td {
    background: #ffffff;
    border-top: 1px solid var(--mv-borde);
    border-bottom: 1px solid var(--mv-borde);
    padding: 14px 12px;
    vertical-align: top;
}
.mv-tabla >>> .vs-table--tbody-table tbody tr td:first-child {
    border-left: 4px solid #7367f0;
    border-top-left-radius: 12px;
    border-bottom-left-radius: 12px;
}
.mv-tabla >>> .vs-table--tbody-table tbody tr td:last-child {
    border-right: 1px solid var(--mv-borde);
    border-top-right-radius: 12px;
    border-bottom-right-radius: 12px;
}
.mv-tabla >>> .vs-table--tbody-table tbody tr:hover td { background: #fafaff; }
.mv-tabla >>> tr.mv-fila-ING td:first-child { border-left-color: #28c76f; }
.mv-tabla >>> tr.mv-fila-EGR td:first-child { border-left-color: #ff9f43; }
.mv-tabla >>> tr.mv-fila-COMBO td:first-child { border-left-color: #7367f0; }

/* Codigo */
.mv-badge-tipo {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 3px 12px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 800;
    color: #fff;
}
.mv-t-ING   { background: #28c76f; }
.mv-t-EGR   { background: #ff9f43; }
.mv-t-COMBO { background: #7367f0; }
.mv-t-OTRO  { background: #6b7280; }
.mv-codigo {
    margin-top: 8px;
    font-family: Consolas, Menlo, monospace;
    font-size: 13px;
    font-weight: 800;
    color: var(--mv-primario);
    word-break: break-all;
}

/* Lista clave / valor */
.mv-meta { display: flex; flex-direction: column; gap: 5px; }
.mv-kv { display: flex; align-items: baseline; gap: 6px; font-size: 12px; line-height: 1.35; }
.mv-kv i { width: 14px; text-align: center; color: #a3a9bd; font-size: 11px; }
.mv-k {
    font-size: 10.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: .04em;
    color: var(--mv-muted);
    white-space: nowrap;
}
.mv-v { color: var(--mv-texto); font-weight: 500; }

/* Estado */
.mv-estado {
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
}
.mv-contifico { margin-top: 8px; }
.mv-pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3px 10px;
    border-radius: 999px;
    color: #fff;
    font-size: 10.5px;
    font-weight: 700;
    line-height: 1.4;
}
.mv-pill-ok   { background: #00cfe8; }
.mv-pill-pend { background: #ff9f43; }

/* Acciones */
.mv-acciones { display: flex; flex-direction: column; gap: 7px; min-width: 170px; }
.mv-btn {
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
.mv-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 10px rgba(34, 41, 47, .14); }
.mv-btn:active { transform: translateY(0); }
.mv-btn-editar   { background: #e5f8ed; color: #1f9d57; border-color: #bfe8cf; }
.mv-btn-obs      { background: #fff4e5; color: #d97706; border-color: #fadcb0; }
.mv-btn-pdf      { background: var(--mv-primario-suave); color: var(--mv-primario); border-color: #d9d3fb; }
.mv-btn-contifico { background: #28c76f; color: #fff; }
.mv-btn-eliminar { background: #fff; color: #d12e2e; border-color: #f3c0c0; }
.mv-btn-eliminar:hover { background: #fde8e8; }

@media (max-width: 768px) {
    .mv-header { padding: 14px; }
    .mv-btn-nuevo { width: 100%; justify-content: center; }
}
</style>

<style>
/* Popup «Enviar a Contifico» de la lista de movimientos (precios de los ingresos) */
.mvp .vs-popup { width: 860px; max-width: 96vw; }
</style>

<style scoped>
.mvp-cuerpo { padding: 4px 6px 10px; }
.mvp-aviso {
    display: flex; align-items: flex-start; gap: 12px;
    padding: 12px 14px; margin-bottom: 14px; border-radius: 12px;
    font-size: 13px; line-height: 1.4; color: #2c3e50;
}
.mvp-aviso i { font-size: 20px; margin-top: 1px; }
.mvp-aviso-ing { background: #f3fbf6; border: 1px solid #bfe8cf; border-left: 4px solid #28c76f; }
.mvp-aviso-ing i { color: #28c76f; }
.mvp-aviso-egr { background: #fff7ec; border: 1px solid #fadcb0; border-left: 4px solid #ff9f43; }
.mvp-aviso-egr i { color: #ff9f43; }
.mvp-label { display: block; margin-bottom: 6px; font-size: 12px; font-weight: 700; color: #2c3e50; }

.mvp-precios { margin-top: 16px; padding: 12px; border: 1px solid #e8eaf1; border-radius: 12px; background: #fff; }
.mvp-precios-titulo { display: flex; flex-direction: column; gap: 2px; margin-bottom: 10px; }
.mvp-precios-titulo span { font-weight: 800; color: #5b3cc4; font-size: 13px; }
.mvp-precios-titulo small { color: #8a91a5; font-size: 11.5px; }
.mvp-cargando { padding: 18px; text-align: center; color: #8a91a5; }

.mvp-tabla-wrap { max-height: 320px; overflow: auto; border: 1px solid #e8eaf1; border-radius: 10px; }
.mvp-tabla { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.mvp-tabla thead th {
    position: sticky; top: 0; z-index: 1;
    padding: 8px 10px; background: #f6f7fb; color: #8a91a5;
    font-size: 10.5px; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; text-align: left;
}
.mvp-tabla tbody td { padding: 6px 10px; border-top: 1px solid #eef0f6; vertical-align: middle; }
.mvp-tabla tbody tr:hover td { background: #fafaff; }
.mvp-c { text-align: center !important; }
.mvp-cod { font-family: Consolas, Menlo, monospace; font-weight: 700; color: #5b3cc4; white-space: nowrap; }
.mvp-input {
    width: 90px; height: 30px; padding: 0 8px; text-align: right;
    border: 1.5px solid #dcdfe8; border-radius: 8px; font-weight: 700; font-variant-numeric: tabular-nums;
}
.mvp-input:focus { outline: none; border-color: #7367f0; box-shadow: 0 0 0 3px rgba(115, 103, 240, .15); }
.mvp-input-cero { border-color: #f3c58a; background: #fffaf2; }
.mvp-subtotal { font-weight: 700; color: #2c3e50; font-variant-numeric: tabular-nums; }
.mvp-vacio { padding: 18px; text-align: center; color: #8a91a5; }

.mvp-resumen { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-top: 10px; font-size: 12.5px; color: #5a6178; }
.mvp-total b { font-size: 16px; color: #5b3cc4; margin-left: 6px; font-variant-numeric: tabular-nums; }
.mvp-alerta {
    margin-top: 10px; padding: 8px 12px; border-radius: 10px;
    background: #fff7e6; border: 1px solid #fadcb0; color: #b45309; font-size: 12px; line-height: 1.4;
}
.mvp-alerta i { margin-right: 6px; }
.mvp-nota { margin-top: 16px; padding: 10px 14px; border-radius: 10px; background: #f3f4fa; color: #5a6178; font-size: 12.5px; }
.mvp-nota i { margin-right: 6px; color: #7367f0; }
</style>

<style scoped>
.mv-btn-revertir { background: #fff; color: #d97706; border-color: #fadcb0; }
.mv-btn-revertir:hover { background: #fff4e5; }
.mv-pill-rev { background: #8a91a5; }
.mvp-aviso-rev { background: #fff7ec; border: 1px solid #fadcb0; border-left: 4px solid #ff9f43; }
.mvp-aviso-rev i { color: #ff9f43; }
.mvp-alerta-roja { background: #fff1f1; border-color: #f3c0c0; color: #b91c1c; }
</style>

<style scoped>
/* Signo de dólar visual dentro del campo de precio (no afecta el valor) */
.mvp-moneda { position: relative; display: inline-block; }
.mvp-moneda i {
    position: absolute; left: 9px; top: 50%; transform: translateY(-50%);
    font-style: normal; font-weight: 800; color: #8a91a5; pointer-events: none;
}
.mvp-moneda .mvp-input { padding-left: 20px; }
</style>
