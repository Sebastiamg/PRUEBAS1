<template>
    <div class="lista-ventas-container">
        <!-- Header -->
        <div class="flex justify-between items-center mb-4">
            <div>
                <h3 class="text-xl font-bold">{{ totalizado ? 'Documentos de Venta del Totalizado' : 'Documentos de Venta del Contrato' }}</h3>
                <p class="text-sm text-gray-600">{{ contratoSeleccionado }}</p>
            </div>
            <div v-if="hayPreContificoEnviadas">
                <span v-if="sincronizandoFacturas" class="chip chip-primary"><i class="fas fa-sync fa-spin"></i>&nbsp;Buscando facturas y cobros en Contifico...</span>
                <button v-else class="lv-btn lv-btn-chico lv-btn-contifico-borde" @click="sincronizarFacturasContifico(true)"><i class="fas fa-sync"></i> Actualizar facturas y cobros</button>
            </div>
        </div>

        <!-- Loading -->
        <div v-if="loading" class="text-center py-12">
            <div class="loading-spinner mb-4">
                <div class="spinner"></div>
            </div>
            <p class="text-gray-600 text-lg">Cargando documentos de venta...</p>
        </div>

        <!-- Tabla de ventas -->
        <vs-table v-else-if="ventas.length > 0" class="lv-tabla" search :data="ventas" :max-items="10" pagination>
            <template slot="header">
                <span class="chip chip-primary">{{ ventas.length }} documentos encontrados</span>
            </template>

            <template slot="thead">
                <vs-th sort-key="ven_codigo" width="250">Código</vs-th>
                <vs-th>Información</vs-th>
                <vs-th>Detalles</vs-th>
                <vs-th width="200">Acciones</vs-th>
            </template>

            <template slot-scope="{data}">
                <vs-tr :data="venta" :key="index" v-for="(venta, index) in data">
                    <!-- Código -->
                    <vs-td>
                        <div class="lv-codigo">{{ venta.ven_codigo }}</div>
                        <div v-if="venta.empresa_logo" class="lv-logo">
                            <img :src="venta.empresa_logo" />
                        </div>
                        <div class="lv-badges">
                            <span v-if="venta.ven_p_libros_obsequios" class="lv-pill" style="background:#FF9F43;"><i class="fas fa-gift"></i> Libros Obsequio</span>
                            <span class="lv-pill" :style="{ background: colorTipoDocHex(venta.idtipodoc) }">{{ venta.tdo_nombre || 'Documento' }}</span>
                            <span v-if="esVentaContifico(venta)" class="lv-pill lv-pill-contifico">Contifico</span>
                            <span v-else class="lv-pill lv-pill-perseo">Perseo</span>
                        </div>
                    </vs-td>

                    <!-- Información -->
                    <vs-td>
                        <div class="lv-meta">
                            <div class="lv-kv"><i class="fas fa-building"></i><span class="lv-k">Empresa</span><span class="lv-v lv-v-fuerte">{{ venta.empresa_nombre }}</span></div>

                            <div class="lv-bloque">
                                <div class="lv-kv"><i class="fas fa-user"></i><span class="lv-k">Cliente</span><span class="lv-v lv-v-fuerte">{{ venta.cliente_nombre || 'Sin cliente' }}</span></div>
                                <div class="lv-sub">
                                    <span v-if="venta.cliente_ruc" class="lv-ruc">RUC/CI {{ venta.cliente_ruc }}</span>
                                    <span v-else class="lv-vacio">Sin RUC</span>
                                    <span v-if="venta.cliente_email" class="lv-email">{{ venta.cliente_email }}</span>
                                </div>
                            </div>

                            <div class="lv-bloque">
                                <div class="lv-kv"><i class="fas fa-school"></i><span class="lv-k">Institución</span><span class="lv-v lv-v-fuerte">{{ venta.institucion_nombre || 'Sin institución' }}</span></div>
                                <div class="lv-sub">
                                    <span v-if="venta.institucion_ruc" class="lv-ruc">RUC {{ venta.institucion_ruc }}</span>
                                    <span v-else class="lv-vacio">Sin RUC</span>
                                    <span v-if="venta.institucion_direccion" class="lv-email">{{ venta.institucion_direccion }}</span>
                                </div>
                            </div>

                            <div v-if="venta.prof_id" class="lv-kv"><i class="fas fa-file-alt"></i><span class="lv-k">Proforma</span><span class="lv-v lv-mono-morado">{{ venta.prof_id }}</span></div>
                        </div>
                    </vs-td>

                    <!-- Detalles -->
                    <vs-td>
                        <div class="lv-detalles">
                            <div class="lv-badges">
                                <span class="lv-pill" style="background:#6b7280;"><i class="fas fa-box"></i> {{ venta.total_items }} ítems</span>
                                <span class="lv-pill" style="background:#6b7280;"><i class="fas fa-book"></i> {{ venta.total_cantidad }} libros</span>
                            </div>

                            <!-- Totales -->
                            <div class="lv-totales">
                                <div class="lv-totales-fila">
                                    <span>Subtotal</span>
                                    <b>${{ parseFloat(venta.ven_subtotal || 0).toFixed(2) }}</b>
                                </div>
                                <div v-if="venta.ven_desc_por && parseFloat(venta.ven_desc_por) > 0" class="lv-totales-fila">
                                    <span>Descuento</span>
                                    <b class="lv-desc">{{ parseFloat(venta.ven_desc_por || 0).toFixed(0) }}%</b>
                                </div>
                                <div class="lv-totales-total">
                                    <span>TOTAL</span>
                                    <b>${{ parseFloat(venta.ven_valor || 0).toFixed(2) }}</b>
                                </div>
                            </div>

                            <!-- Estado -->
                            <div class="lv-estado" :style="{ '--c': colorEstadoHex(venta.est_ven_codigo) }">
                                {{ getEstadoTexto(venta.est_ven_codigo) }}
                            </div>

                            <!-- Fecha y Usuario -->
                            <div class="lv-meta lv-meta-chico">
                                <div class="lv-kv"><i class="far fa-calendar"></i><span class="lv-v">{{ formatFecha(venta.ven_fecha) }}</span></div>
                                <div class="lv-kv"><i class="far fa-user"></i><span class="lv-v">{{ venta.creado_por }}</span></div>
                            </div>

                            <!-- Datos Contifico -->
                            <div v-if="esVentaContifico(venta)" class="lv-caja lv-caja-contifico">
                                <div class="lv-caja-titulo">Datos Contifico</div>
                                <div class="lv-caja-fila">
                                    <span class="lv-k">Estado</span>
                                    <span v-if="contificoEnviada(venta) && venta.egreso_revertido_por" class="lv-pill" style="background:#6b7280;">Enviado y revertido</span>
                                    <span v-else-if="contificoEnviada(venta) && venta.est_ven_codigo !== 3" class="lv-pill" style="background:#28C76F;">Enviado</span>
                                    <span v-else-if="contificoEnviada(venta) && venta.est_ven_codigo === 3" class="lv-pill" style="background:#EA5455;">Envió y no válido</span>
                                    <span v-else class="lv-pill" style="background:#FF9F43;">Pendiente de envío</span>
                                </div>
                                <div v-if="venta.contifico_documento" class="lv-caja-fila">
                                    <span class="lv-k">Documento</span>
                                    <span class="lv-mono">{{ venta.contifico_documento }}</span>
                                </div>
                                <div v-if="venta.contifico_tipo" class="lv-caja-fila">
                                    <span class="lv-k">Enviado como</span>
                                    <span class="lv-v">{{ venta.contifico_tipo === 'EGR' ? (venta.egreso_revertido_por ? 'Egreso (revertido)' : 'Egreso') : 'Proforma / Pre-factura' }}</span>
                                </div>
                                <div v-if="venta.egreso_revertido_por" class="lv-caja-fila">
                                    <span class="lv-k">Reversa</span>
                                    <span class="lv-mono">{{ venta.egreso_revertido_por }}</span>
                                </div>
                                <div v-if="venta.fecha_envio_contifico" class="lv-caja-fila">
                                    <span class="lv-k">Enviado</span>
                                    <span class="lv-v">{{ venta.fecha_envio_contifico }}</span>
                                </div>
                                <!-- Factura (FAC) que el facturador emite en Contifico a partir de la pre-factura -->
                                <template v-if="contificoEnviada(venta) && venta.contifico_tipo === 'PRE' && venta.est_ven_codigo !== 3">
                                    <div class="lv-caja-fila">
                                        <span class="lv-k">Factura</span>
                                        <span v-if="venta.contifico_factura_id" class="lv-mono">{{ venta.contifico_factura_documento }}</span>
                                        <span v-else class="lv-pill" style="background:#6b7280;">Sin factura</span>
                                    </div>
                                    <div v-if="venta.contifico_factura_id" class="lv-caja-fila">
                                        <span class="lv-k">Estado factura</span>
                                        <span class="lv-pill" :style="{ background: estadoFacturaColor(venta) }">{{ estadoFacturaTexto(venta) }}</span>
                                    </div>
                                    <div v-if="facturaVigente(venta)" class="lv-caja-fila">
                                        <span class="lv-k">Total / Saldo</span>
                                        <span class="lv-v">$ {{ Number(venta.contifico_factura_total || 0).toFixed(2) }} / $ {{ Number(venta.contifico_factura_saldo || 0).toFixed(2) }}</span>
                                    </div>
                                    <div v-if="venta.contifico_factura_id && venta.contifico_factura_origen" class="lv-caja-fila">
                                        <span class="lv-k">Enlace</span>
                                        <span class="lv-v">{{ origenFacturaTexto(venta.contifico_factura_origen) }}</span>
                                    </div>
                                    <div v-if="venta.contifico_sync_fecha" class="lv-caja-fila">
                                        <span class="lv-k">Actualizado</span>
                                        <span class="lv-v">{{ venta.contifico_sync_fecha }}</span>
                                    </div>
                                    <div class="lv-caja-fila">
                                        <button v-if="!facturaVigente(venta)" class="lv-btn lv-btn-chico lv-btn-contifico-borde" @click="abrirEnlazarFactura(venta)">
                                            <i class="fas fa-link"></i> {{ venta.contifico_factura_id ? 'Enlazar otra factura' : 'Enlazar factura' }}
                                        </button>
                                        <button v-else class="lv-btn lv-btn-chico lv-btn-anular" @click="quitarEnlaceFactura(venta)">
                                            <i class="fas fa-unlink"></i> Quitar enlace
                                        </button>
                                    </div>
                                </template>
                            </div>

                            <!-- Pedido Perseo -->
                            <div v-if="venta.pedido_codigo" class="lv-caja">
                                <div class="lv-caja-titulo">Datos Perseo</div>
                                <div class="lv-caja-fila">
                                    <span class="lv-k">Pedido</span>
                                    <span class="lv-mono">{{ venta.pedido_codigo }}</span>
                                </div>
                                <div v-if="venta.estadoPerseo === 1" class="lv-caja-fila">
                                    <span class="lv-k">Estado</span>
                                    <span v-if="venta.est_ven_codigo !== 3" class="lv-pill" style="background:#28C76F;">Activo</span>
                                    <span v-else class="lv-pill" style="background:#EA5455;">No válido</span>
                                </div>
                            </div>
                        </div>
                    </vs-td>

                    <!-- Acciones -->
                    <vs-td>
                        <div class="lv-acciones">
                            <!-- Anulado por -->
                            <div v-if="venta.est_ven_codigo === 3 && venta.anulado_por" class="lv-nota-rojo">
                                <div class="lv-nota-meta">
                                    <span class="text-danger"><i class="fas fa-ban"></i> {{ venta.anulado_por }}</span>
                                    <span class="lv-vacio">{{ formatFecha(venta.fecha_anulacion) }}</span>
                                </div>
                                <button v-if="venta.observacionAnulacion" type="button" class="lv-btn lv-btn-anular lv-btn-chico" @click="mostrarObservacionAnulacion(venta.observacionAnulacion)">
                                    <i class="fas fa-eye"></i> Ver motivo
                                </button>
                            </div>

                            <button type="button" class="lv-btn lv-btn-pdf" @click="verPDF(venta)">
                                <i class="far fa-file-pdf"></i> Ver PDF
                            </button>

                            <button v-if="puedeMostrarBotonEditar(venta)" type="button" class="lv-btn lv-btn-editar" @click="editarVenta(venta)">
                                <i class="far fa-edit"></i> Editar
                            </button>

                            <button v-if="puedeMostrarBotonAnular(venta)" type="button" class="lv-btn lv-btn-anular" @click="verDetalle(venta)">
                                <i class="fas fa-ban"></i> Anular
                            </button>

                            <button v-if="puedeMostrarBotonAnularObsequios(venta)" type="button" class="lv-btn lv-btn-anular" @click="AnularObsequios(venta)">
                                <i class="fas fa-gift"></i> Anular Obsequios
                            </button>

                            <!-- Enviar a Perseo (no aplica a ventas generadas con Contifico) -->
                            <button
                                v-if="((venta.est_ven_codigo === 2 && venta.estadoPerseo !== 1 && (venta.idtipodoc == 1 || venta.idtipodoc == 2)) || userRoot) && !esVentaContifico(venta) && perseoDisponible(venta.periodo_id)"
                                type="button"
                                class="lv-btn lv-btn-perseo"
                                @click="enviarAPerseo(venta)"
                            >
                                <i class="fas fa-share"></i> Enviar a Perseo
                            </button>

                            <!-- Enviar a Contifico (ventas guardadas sin enviar) -->
                            <button
                                v-if="contificoPendiente(venta) && contificoDisponible(venta.periodo_id) && venta.est_ven_codigo !== 3 && [1, 2, 3, 4].includes(Number(venta.idtipodoc))"
                                type="button"
                                class="lv-btn lv-btn-contifico"
                                @click="enviarAContifico(venta)"
                            >
                                <i class="fas fa-paper-plane"></i> Enviar a Contifico
                            </button>
                        </div>
                    </vs-td>
                </vs-tr>
            </template>
        </vs-table>

        <!-- Sin ventas -->
        <div v-else-if="!loading" class="bg-orange-50 p-8 rounded text-center">
            <i class="fas fa-file-invoice text-4xl text-orange-400 mb-4"></i>
            <h4 class="text-orange-600 font-bold mb-2">No hay documentos de venta para este contrato</h4>
            <p class="text-orange-500">Aún no se han generado documentos de venta para este contrato</p>
        </div>

        <!-- Popup para PDF -->
        <vs-popup-history
            v-if="popupPDF" 
            fullscreen 
            class="popup-pdf-hijo" 
            :title="`Documento ${ventaSeleccionada.ven_codigo || ''}`" 
            :active.sync="popupPDF"
        >
            <ReporteVentasPDF 
                v-if="ventaSeleccionada" 
                :venta="ventaSeleccionada"
            />
        </vs-popup-history>

        <!-- Popup Anular Venta de Obsequios -->
        <vs-popup
            class="popup-anular-venta"
            title=""
            :active.sync="popupAnularObsequios"
        >
            <div class="anular-content">
                <div class="anular-header">
                    <div class="icon-container">
                        <i class="fas fa-gift"></i>
                    </div>
                    <h3 class="anular-title">Anular Venta de Obsequios</h3>
                </div>

                <div class="documento-info" v-if="ventaSeleccionada">
                    <div class="info-item">
                        <span class="label">Código:</span>
                        <span class="value">{{ ventaSeleccionada.ven_codigo }}</span>
                    </div>
                    <div class="info-item">
                        <span class="label">Total:</span>
                        <span class="value total">${{ parseFloat(ventaSeleccionada.ven_valor || 0).toFixed(2) }}</span>
                    </div>
                </div>

                <div class="anular-warning">
                    <i class="fas fa-info-circle"></i>
                    <p>Esta acción anulará la venta y <strong>revertirá las cantidades</strong> en el pedido de obsequios (disminuye aprobadas, aumenta pendientes).</p>
                </div>

                <div class="comentario-section">
                    <label class="comentario-label">
                        <i class="fas fa-comment-alt"></i>
                        Motivo de Anulación (Obligatorio)
                    </label>
                    <textarea
                        v-model="observacionAnularObsequios"
                        class="comentario-textarea"
                        placeholder="Describa el motivo por el cual está anulando esta venta de obsequios..."
                        rows="4"
                    ></textarea>
                </div>

                <div class="anular-actions">
                    <vs-button
                        @click="confirmarAnularObsequios"
                        color="danger"
                        type="filled"
                        class="btn-anular"
                    >
                        <i class="fas fa-ban mr-2"></i>
                        Confirmar Anulación
                    </vs-button>
                    <vs-button
                        @click="popupAnularObsequios = false"
                        color="dark"
                        type="border"
                        class="btn-cancelar"
                    >
                        <i class="fas fa-times mr-2"></i>
                        Cancelar
                    </vs-button>
                </div>
            </div>
        </vs-popup>

        <!-- Popup Anular Venta -->
        <vs-popup 
            class="popup-anular-venta" 
            title="" 
            :active.sync="popupAnular"
        >
            <div class="anular-content">
                <!-- Header -->
                <div class="anular-header">
                    <div class="icon-container">
                        <i class="fas fa-exclamation-triangle"></i>
                    </div>
                    <h3 class="anular-title">Anular Documento de Venta</h3>
                </div>
                
                <!-- Info del documento -->
                <div class="documento-info" v-if="ventaSeleccionada">
                    <div class="info-item">
                        <span class="label">Código:</span>
                        <span class="value">{{ ventaSeleccionada.ven_codigo }}</span>
                    </div>
                    <div class="info-item" v-if="ventaSeleccionada.pedido_codigo">
                        <span class="label">Pedido Perseo:</span>
                        <span class="value pedido-code">{{ ventaSeleccionada.pedido_codigo }}</span>
                    </div>
                    <div class="info-item">
                        <span class="label">Total:</span>
                        <span class="value total">${{ parseFloat(ventaSeleccionada.ven_valor || 0).toFixed(2) }}</span>
                    </div>
                </div>
                
                <!-- Advertencia -->
                <div class="anular-warning">
                    <i class="fas fa-info-circle"></i>
                    <p>Esta acción cambiará el estado del documento a <strong>Anulado</strong>. 
                    <span v-if="ventaSeleccionada && ventaSeleccionada.estadoPerseo === 1">
                        El pedido de Perseo quedará marcado como <strong>no válido</strong>.
                    </span>
                    </p>
                </div>
                
                <!-- Campo comentario -->
                <div class="comentario-section">
                    <label class="comentario-label">
                        <i class="fas fa-comment-alt"></i>
                        Motivo de Anulación (Obligatorio)
                    </label>
                    <textarea 
                        v-model="observacionAnulacion" 
                        class="comentario-textarea"
                        placeholder="Describa el motivo por el cual está anulando este documento..."
                        rows="4"
                    ></textarea>
                </div>
                
                <!-- Botones -->
                <div class="anular-actions">
                    <vs-button 
                        @click="confirmarAnular" 
                        color="danger"
                        type="filled"
                        class="btn-anular"
                    >
                        <i class="fas fa-ban mr-2"></i>
                        Confirmar Anulación
                    </vs-button>
                    <vs-button 
                        @click="popupAnular = false" 
                        color="dark"
                        type="border"
                        class="btn-cancelar"
                    >
                        <i class="fas fa-times mr-2"></i>
                        Cancelar
                    </vs-button>
                </div>
            </div>
        </vs-popup>

        <!-- Popup Ver Motivo de Anulación -->
        <vs-popup
            class="popup-motivo-anulacion"
            title=""
            :active.sync="popupMotivoAnulacion"
        >
            <div class="motivo-content">
                <div class="motivo-header">
                    <div class="motivo-icon">
                        <i class="fas fa-comment-dots"></i>
                    </div>
                    <h3 class="motivo-title">Motivo de Anulación</h3>
                </div>

                <div class="motivo-body">
                    <p class="motivo-texto">{{ observacionAnulacionSeleccionada }}</p>
                </div>

                <div class="motivo-actions">
                    <vs-button
                        @click="popupMotivoAnulacion = false"
                        color="danger"
                        type="filled"
                    >
                        <i class="fas fa-times mr-2"></i> Cerrar
                    </vs-button>
                </div>
            </div>
        </vs-popup>

        <!-- Modal Editar Venta PERSEO -->
        <VentaEditarModalPerseo 
            :visible.sync="popupEditar"
            :ventaId="ventaEditarId"
            :pedidoSeleccionado="pedidoData"
            :librosPedido="librosPedido"
            :periodo-select="periodoSelect ? periodoSelect : {}"
            @cerrar="cerrarEdicion"
            @venta-actualizada="handleVentaActualizada"
        />

        <!-- Modal Verificación de Productos Perseo -->
        <vs-popup :active.sync="mostrandoPopupProductos" title="Verificación de Productos en Perseo">
            <div v-if="ventaEnvioPerseo" class="verificacion-contexto">
                <div class="verificacion-contexto__item">
                    <span class="verificacion-contexto__label">Documento:</span>
                    <span class="verificacion-contexto__value">{{ ventaEnvioPerseo.ven_codigo ? ventaEnvioPerseo.ven_codigo : 'N/A' }}</span>
                </div>
                <div class="verificacion-contexto__item">
                    <span class="verificacion-contexto__label">Empresa:</span>
                    <span class="verificacion-contexto__value">
                        {{ ventaEnvioPerseo.empresa_nombre ? ventaEnvioPerseo.empresa_nombre : 'N/A' }}
                        (ID: {{ ventaEnvioPerseo.id_empresa ? ventaEnvioPerseo.id_empresa : 'N/A' }})
                    </span>
                </div>
            </div>
            <div v-if="enviandoProgreso" class="verificacion-body">
                <div class="verificacion-loading">
                    <div class="verificacion-spinner"></div>
                    <h4>Verificando productos en Perseo...</h4>
                    <p class="text-sm" style="color: #6b7280;">Por favor espere mientras verificamos los {{ productosFaltantes.length }} productos faltantes</p>
                </div>
                <div class="verificacion-lista">
                    <div 
                        v-for="item in progresoActualizacion" 
                        :key="item.codigo" 
                        class="verificacion-item"
                        :class="{
                            'verificacion-item--ok': item.estado === 'Actualizado',
                            'verificacion-item--error': item.estado === 'Error',
                            'verificacion-item--loading': item.estado === 'Actualizando',
                            'verificacion-item--neutral': item.estado === 'Sin cambios',
                            'verificacion-item--pending': item.estado === 'Pendiente'
                        }"
                    >
                        <div class="verificacion-item__info">
                            <i v-if="item.estado === 'Actualizado'" class="fas fa-check-circle" style="color: #28C76F;"></i>
                            <i v-else-if="item.estado === 'Error'" class="fas fa-times-circle" style="color: #EA5455;"></i>
                            <i v-else-if="item.estado === 'Actualizando'" class="fas fa-spinner fa-spin" style="color: #046AE7;"></i>
                            <i v-else-if="item.estado === 'Sin cambios'" class="fas fa-minus-circle" style="color: #6b7280;"></i>
                            <i v-else class="fas fa-clock" style="color: #FF9F43;"></i>
                            <div>
                                <span class="font-semibold">{{ item.codigo }}</span>
                                <div v-if="item.mensaje" class="text-xs" style="color: #6b7280;">{{ item.mensaje }}</div>
                            </div>
                        </div>
                        <vs-chip :color="getEstadoColorProducto(item.estado)" size="small">{{ item.estado }}</vs-chip>
                    </div>
                </div>
            </div>

            <div v-if="!enviandoProgreso && progresoActualizacion.length > 0" class="verificacion-body">
                <h4 class="mb-4 font-bold">Verificación completada</h4>

                <div 
                    class="verificacion-alerta"
                    :class="{
                        'verificacion-alerta--ok': progresoActualizacion.every(function(p){ return p.estado === 'Actualizado' || p.estado === 'Sin cambios'; }),
                        'verificacion-alerta--warning': productosNoEncontradosEnPerseo.length > 0,
                        'verificacion-alerta--error': productosNoEncontradosEnPerseo.length === 0 && progresoActualizacion.some(function(p){ return p.estado === 'Error'; })
                    }"
                >
                    <div v-if="progresoActualizacion.every(function(p){ return p.estado === 'Actualizado' || p.estado === 'Sin cambios'; })" class="text-center">
                        <i class="fas fa-check-circle" style="font-size: 28px; color: #28C76F; margin-bottom: 8px;"></i>
                        <h4 style="color: #065f46; font-weight: 600;">Todos los productos están listos</h4>
                        <p class="text-sm" style="color: #047857;">Ahora puedes enviar el pedido a Perseo</p>
                    </div>
                    <div v-else-if="productosNoEncontradosEnPerseo.length > 0" class="text-center">
                        <i class="fas fa-exclamation-triangle" style="font-size: 28px; color: #FF9F43; margin-bottom: 8px;"></i>
                        <h4 style="color: #9a3412; font-weight: 600;">Productos NO registrados en PERSEO</h4>
                        <p class="text-sm" style="color: #c2410c; margin-bottom: 8px;">
                            {{ productosNoEncontradosEnPerseo.length }} {{ productosNoEncontradosEnPerseo.length === 1 ? 'producto no se encuentra' : 'productos no se encuentran' }} registrados en PERSEO
                        </p>
                        <p class="text-sm font-semibold" style="color: #c2410c;">Comunícate con el personal de <strong>Contabilidad</strong> para registrar {{ productosNoEncontradosEnPerseo.length === 1 ? 'este producto' : 'estos productos' }}</p>
                    </div>
                    <div v-else class="text-center">
                        <i class="fas fa-exclamation-triangle" style="font-size: 28px; color: #EA5455; margin-bottom: 8px;"></i>
                        <h4 style="color: #991b1b; font-weight: 600;">Errores técnicos encontrados</h4>
                        <p class="text-sm" style="color: #b91c1c;">Comunícate con el equipo de <strong>Soporte</strong> para resolver estos problemas</p>
                    </div>
                </div>

                <div class="verificacion-resumen">
                    <div class="verificacion-resumen__item verificacion-resumen__item--ok">
                        <span class="verificacion-resumen__valor">{{ progresoActualizacion.filter(function(p){ return p.estado === 'Actualizado' || p.estado === 'Sin cambios'; }).length }}</span>
                        <span class="verificacion-resumen__label">Exitosos</span>
                    </div>
                    <div class="verificacion-resumen__item verificacion-resumen__item--error">
                        <span class="verificacion-resumen__valor">{{ progresoActualizacion.filter(function(p){ return p.estado === 'Error'; }).length }}</span>
                        <span class="verificacion-resumen__label">Con errores</span>
                    </div>
                    <div class="verificacion-resumen__item verificacion-resumen__item--total">
                        <span class="verificacion-resumen__valor">{{ progresoActualizacion.length }}</span>
                        <span class="verificacion-resumen__label">Total</span>
                    </div>
                </div>

                <div class="verificacion-lista verificacion-lista--scroll">
                    <div 
                        v-for="item in progresoActualizacion" 
                        :key="item.codigo" 
                        class="verificacion-item"
                        :class="{
                            'verificacion-item--ok': item.estado === 'Actualizado' || item.estado === 'Sin cambios',
                            'verificacion-item--error': item.estado === 'Error'
                        }"
                    >
                        <div class="verificacion-item__info">
                            <i v-if="item.estado === 'Actualizado'" class="fas fa-check-circle" style="color: #28C76F;"></i>
                            <i v-else-if="item.estado === 'Sin cambios'" class="fas fa-check-circle" style="color: #6b7280;"></i>
                            <i v-else-if="item.estado === 'Error'" class="fas fa-times-circle" style="color: #EA5455;"></i>
                            <div>
                                <span class="font-semibold">{{ item.codigo }}</span>
                                <div v-if="item.mensaje" class="text-xs" :style="{ color: item.estado === 'Error' ? '#EA5455' : item.estado === 'Actualizado' ? '#28C76F' : '#6b7280' }">{{ item.mensaje }}</div>
                            </div>
                        </div>
                        <vs-chip :color="getEstadoColorProducto(item.estado)" size="small">{{ item.estado }}</vs-chip>
                    </div>
                </div>

                <div class="verificacion-acciones">
                    <vs-button
                        v-if="progresoActualizacion.every(function(p){ return p.estado === 'Actualizado' || p.estado === 'Sin cambios'; }) && productosNoEncontradosEnPerseo.length === 0"
                        color="success"
                        @click="reintentarEnvioPerseo"
                        size="large"
                    >
                        <i class="fas fa-paper-plane mr-2"></i> Enviar a Perseo
                    </vs-button>
                    <vs-button
                        v-if="progresoActualizacion.some(function(p){ return p.estado === 'Error'; }) && productosNoEncontradosEnPerseo.length === 0"
                        color="warning"
                        @click="reiniciarVerificacion"
                        size="large"
                    >
                        <i class="fas fa-redo mr-2"></i> Reintentar Verificación
                    </vs-button>
                    <vs-button
                        color="dark"
                        type="border"
                        @click="cerrarPopupProductos"
                        size="large"
                    >
                        <i class="fas fa-times mr-2"></i> Cerrar
                    </vs-button>
                </div>
            </div>
        </vs-popup>

        <!-- Enlazar a mano la factura de Contifico de una venta -->
        <vs-popup class="holamundo" title="Enlazar factura de Contifico" :active.sync="popupEnlazarFactura">
            <div v-if="ventaEnlazar">
                <p class="mb-2">Venta <b>{{ ventaEnlazar.ven_codigo }}</b> (pre-factura <b>{{ ventaEnlazar.contifico_documento }}</b>)</p>
                <p class="mb-4 text-sm text-gray-600">Escriba el número de la factura que el facturador emitió en Contifico para este cliente, por ejemplo 001-005-000000010.</p>
                <vs-input class="w-full" label="Número de factura" placeholder="001-005-000000000" v-model="numeroFacturaEnlazar" @keyup.enter="enlazarFactura" />
                <div class="flex justify-end mt-6">
                    <vs-button color="dark" type="flat" class="mr-2" @click="popupEnlazarFactura = false">Cancelar</vs-button>
                    <vs-button color="success" :disabled="enlazandoFactura || !numeroFacturaEnlazar.trim()" @click="enlazarFactura">Enlazar</vs-button>
                </div>
            </div>
        </vs-popup>

        <!-- Enviar acta / nota de venta a Contifico: como Egreso o como Proforma/Pre-factura -->
        <EnviarContificoTipoModal
            :visible.sync="popupContificoTipo"
            :venta="ventaContificoTipo"
            @enviado="getVentas"
        />
    </div>
</template>

<script>
const ReporteVentasPDF = () => import('../imprimir/ReporteVentasPDF.vue');
const VentaEditarModalPerseo = () => import('../perseo/ventas/VentaEditarModalPerseo.vue');
const EnviarContificoTipoModal = () => import('../components/EnviarContificoTipoModal.vue');
import ContificoActivoMixin from '@/mixins/ContificoActivoMixin';

export default {
    mixins: [ContificoActivoMixin],
    watch: {
        // Contifico activo por periodo (configuracion_general): solo se ofrece enviar si el periodo lo tiene activo
        ventas(lista) { this.cargarContificoPeriodos((lista || []).map(v => v.periodo_id)); }
    },
    components: {
        ReporteVentasPDF,
        VentaEditarModalPerseo,
        EnviarContificoTipoModal
    },
    props: {
        contrato: {
            type: String,
            default: null
        },
        totalizado: {
            type: String,
            default: null
        },
        librosPedido: {
            type: Array,
            default: () => []
        },
        periodoSelect: {
            type: Object,
            default: () => ({})
        },
        pedidoOriginal: {
            type: Object,
            default: () => ({})
        },
        userRoot: {
            type: Boolean,
            default: false
        }
    },
    data() {
        return {
            ventas: [],
            loading: false,
            contratoSeleccionado: '',
            popupPDF: false,
            popupAnular: false,
            popupAnularObsequios: false,
            popupMotivoAnulacion: false,
            popupEditar: false,
            ventaSeleccionada: null,
            ventaEditarId: null,
            observacionAnulacion: '',
            observacionAnularObsequios: '',
            observacionAnulacionSeleccionada: '',
            usuario: null,
            puedeAnular: false,
            pedidoData: {},
            productosFaltantes: [],
            progresoActualizacion: [],
            productosNoEncontradosEnPerseo: [],
            mostrandoPopupProductos: false,
            enviandoProgreso: false,
            ventaEnvioPerseo: null,
            // Enviar acta / nota de venta a Contifico (Egreso o Proforma/Pre-factura)
            popupContificoTipo: false,
            ventaContificoTipo: null,
            // Facturas (FAC) de Contifico: busqueda en segundo plano y enlace manual
            sincronizandoFacturas: false,
            popupEnlazarFactura: false,
            ventaEnlazar: null,
            numeroFacturaEnlazar: '',
            enlazandoFactura: false
        }
    },
    computed: {
        // Hay pre-facturas enviadas a Contifico: solo entonces tiene sentido buscar facturas y cobros
        hayPreContificoEnviadas() {
            return (this.ventas || []).some(v => this.contificoEnviada(v) && v.contifico_tipo === 'PRE' && v.est_ven_codigo !== 3);
        }
    },
    mounted() {
        this.usuario = JSON.parse(localStorage.getItem('usuario'));
        this.contratoSeleccionado = this.contrato || this.totalizado;
        this.verificarPermisos();
        this.getVentas();
    },
    methods: {
        mostrarObservacionAnulacion(observacion) {
            this.observacionAnulacionSeleccionada = observacion;
            this.popupMotivoAnulacion = true;
        },
        verificarPermisos() {
            // Aquí puedes verificar permisos según el rol del usuario
            // Por ejemplo, solo root o administradores pueden anular
            this.puedeAnular = this.usuario.id_group == 1 || this.usuario.id_group == 11; // Ajustar según tus roles
        },

        puedeMostrarBotonAnular(venta) {
            if (!venta) {
                return false;
            }

            if (venta.ven_p_libros_obsequios) {
                return false;
            }

            if (venta.est_ven_codigo === 3) {
                return false;
            }

            if ((venta.est_ven_codigo === 4 || venta.est_ven_codigo === 1) && !this.userRoot) {
                return false;
            }

            return true;
        },

        puedeMostrarBotonEditar(venta) {
            if (!venta) {
                return false;
            }

            // No permitir editar ventas de obsequios
            if (venta.ven_p_libros_obsequios) {
                return false;
            }

            // Si la venta está enviada a Perseo (estadoPerseo === 1)
            if (venta.estadoPerseo === 1) {
                // Solo root (id_group === 1) y facturador (id_group === 11) pueden editar
                const idGroup = parseInt(this.usuario.id_group, 10);
                return idGroup === 1 || idGroup === 11;
            }

            // Si NO está enviada a Perseo, permitir editar si está en estado pendiente (2) o es root
            return venta.est_ven_codigo === 2 || this.userRoot;
        },

        puedeMostrarBotonAnularObsequios(venta) {
            if (!venta) {
                return false;
            }

            if (!venta.ven_p_libros_obsequios) {
                return false;
            }

            if (venta.est_ven_codigo === 3) {
                return false;
            }

            if ((venta.est_ven_codigo === 4 || venta.est_ven_codigo === 1) && !this.userRoot) {
                return false;
            }

            return true;
        },
        
        // ---------- Facturas (FAC) de Contifico ----------
        // contifico_factura_estado: P pendiente | C cobrada | A anulada en Contifico | E eliminada en Contifico
        facturaVigente(venta) {
            return !!venta.contifico_factura_id && ['A', 'E'].indexOf(venta.contifico_factura_estado) === -1;
        },
        estadoFacturaTexto(venta) {
            const e = venta.contifico_factura_estado;
            if (e === 'A') return 'Anulada en Contifico';
            if (e === 'E') return 'Eliminada en Contifico';
            return Number(venta.contifico_factura_saldo || 0) <= 0 ? 'Cobrada' : 'Pendiente de cobro';
        },
        estadoFacturaColor(venta) {
            const e = venta.contifico_factura_estado;
            if (e === 'A' || e === 'E') return '#EA5455';
            return Number(venta.contifico_factura_saldo || 0) <= 0 ? '#28C76F' : '#FF9F43';
        },
        origenFacturaTexto(origen) {
            return { 'AUTO-DESC': 'Automático (código de la venta)', 'AUTO-DATOS': 'Automático (total y productos)', 'MANUAL': 'Manual' }[origen] || origen;
        },
        // Llama a anclar o sincronizar de una empresa; si quedan clientes pendientes repite con el cursor desde_ruc (maximo 8 vueltas)
        async llamarFacturasContifico(empresa, accion, cuerpo) {
            const total = { vinculadas: 0, ambiguas: 0, sin_coincidencia: 0, creados: 0, completados: 0, anulados: 0, facturas_anuladas: 0, facturas_no_encontradas: 0, detenido: null };
            let desde = null;
            for (let vuelta = 0; vuelta < 8; vuelta++) {
                const res = await this.$http.post(this.$server_url + 'api/contifico/empresas/' + empresa + '/facturas/' + accion, Object.assign({}, cuerpo, desde ? { desde_ruc: desde } : {}));
                const d = res.data || {};
                Object.keys(d.resumen || {}).forEach(k => { if (typeof total[k] === 'number') total[k] += Number(d.resumen[k]) || 0; });
                if (d.detenido) { total.detenido = d.detenido; break; }
                if (!(d.clientes_pendientes > 0) || !d.ultimo_ruc) break;
                desde = d.ultimo_ruc;
            }
            return total;
        },
        // Busca la factura de las pre-facturas sin factura y copia saldo y cobros de las que ya la tienen
        async sincronizarFacturasContifico(manual) {
            if (this.sincronizandoFacturas || !this.hayPreContificoEnviadas) return;
            this.sincronizandoFacturas = true;
            const resumen = { vinculadas: 0, ambiguas: 0, creados: 0, completados: 0, anulados: 0, facturas_anuladas: 0, facturas_no_encontradas: 0 };
            let detenido = null;
            let fallo = false;
            try {
                const porEmpresa = {};
                this.ventas.filter(v => this.contificoEnviada(v) && v.contifico_tipo === 'PRE' && v.est_ven_codigo !== 3).forEach(v => {
                    (porEmpresa[v.id_empresa] = porEmpresa[v.id_empresa] || []).push(v);
                });
                for (const empresa of Object.keys(porEmpresa)) {
                    const lista = porEmpresa[empresa];
                    const sinFactura = lista.filter(v => !this.facturaVigente(v)).map(v => v.ven_codigo);
                    if (sinFactura.length) {
                        const a = await this.llamarFacturasContifico(empresa, 'anclar', { ven_codigos: sinFactura, forzar: manual === true });
                        resumen.vinculadas += a.vinculadas; resumen.ambiguas += a.ambiguas;
                        detenido = detenido || a.detenido;
                    }
                    const s = await this.llamarFacturasContifico(empresa, 'sincronizar', { ven_codigos: lista.map(v => v.ven_codigo), forzar: manual === true, user_created: this.usuario ? this.usuario.idusuario : null });
                    ['creados', 'completados', 'anulados', 'facturas_anuladas', 'facturas_no_encontradas'].forEach(k => { resumen[k] += s[k]; });
                    detenido = detenido || s.detenido;
                }
            } catch (e) {
                fallo = true;
                console.error('Facturas de Contifico:', e);
                if (manual === true) {
                    const data = e.response && e.response.data;
                    this.$vs.notify({ title: 'Error', text: (data && data.message) ? data.message : 'No se pudo consultar Contifico', color: 'danger', iconPack: 'feather', icon: 'icon-alert-circle' });
                }
            }
            this.sincronizandoFacturas = false;
            if (!fallo) { this.getVentas(true); }
            if (manual === true && !fallo) {
                const partes = [];
                if (resumen.vinculadas) partes.push(resumen.vinculadas + ' factura(s) enlazada(s)');
                if (resumen.ambiguas) partes.push(resumen.ambiguas + ' con más de una candidata (enlazar a mano)');
                if (resumen.creados + resumen.completados) partes.push((resumen.creados + resumen.completados) + ' cobro(s) copiado(s)');
                if (resumen.anulados) partes.push(resumen.anulados + ' cobro(s) anulado(s) porque se borraron en Contifico');
                if (resumen.facturas_anuladas) partes.push(resumen.facturas_anuladas + ' factura(s) anulada(s) en Contifico');
                if (resumen.facturas_no_encontradas) partes.push(resumen.facturas_no_encontradas + ' factura(s) eliminada(s) en Contifico');
                this.$vs.notify({ title: detenido ? 'Consulta incompleta' : 'Facturas actualizadas', text: detenido || (partes.length ? partes.join('. ') + '.' : 'Sin novedades en Contifico.'), color: detenido ? 'warning' : 'success', iconPack: 'feather', icon: 'icon-refresh-cw', time: 6000 });
            }
        },
        abrirEnlazarFactura(venta) {
            this.ventaEnlazar = venta;
            this.numeroFacturaEnlazar = '';
            this.popupEnlazarFactura = true;
        },
        enlazarFactura() {
            const me = this;
            if (me.enlazandoFactura || !me.ventaEnlazar || !me.numeroFacturaEnlazar.trim()) return;
            me.enlazandoFactura = true;
            me.$http.post(me.$server_url + 'api/contifico/empresas/' + me.ventaEnlazar.id_empresa + '/facturas/vincular', {
                ven_codigo: me.ventaEnlazar.ven_codigo, numero_factura: me.numeroFacturaEnlazar.trim()
            }).then(res => {
                me.enlazandoFactura = false;
                me.popupEnlazarFactura = false;
                const avisos = (res.data.avisos || []).join(' ');
                me.$vs.notify({ title: avisos ? 'Factura enlazada con aviso' : 'Factura enlazada', text: res.data.message + (avisos ? ' ' + avisos : ''), color: avisos ? 'warning' : 'success', iconPack: 'feather', icon: 'icon-link', time: 6000 });
                me.getVentas(true);
                me.sincronizarFacturasContifico(true);
            }).catch(e => {
                me.enlazandoFactura = false;
                const data = e.response && e.response.data;
                me.$vs.notify({ title: 'No se pudo enlazar', text: (data && data.message) ? data.message : 'Error al enlazar la factura', color: 'danger', iconPack: 'feather', icon: 'icon-alert-circle' });
            });
        },
        quitarEnlaceFactura(venta) {
            const me = this;
            me.$vs.dialog({
                type: 'confirm',
                color: 'danger',
                title: 'Quitar enlace',
                text: '¿Quitar el enlace de la venta ' + venta.ven_codigo + ' con la factura ' + venta.contifico_factura_documento + '? La factura no se modifica en Contifico; los cobros ya copiados se mantienen.',
                accept: function () {
                    me.$http.post(me.$server_url + 'api/contifico/empresas/' + venta.id_empresa + '/facturas/desvincular', { ven_codigo: venta.ven_codigo })
                        .then(res => {
                            me.$vs.notify({ title: 'Enlace quitado', text: res.data.message, color: 'success', iconPack: 'feather', icon: 'icon-check' });
                            me.getVentas(true);
                        })
                        .catch(e => {
                            const data = e.response && e.response.data;
                            me.$vs.notify({ title: 'Error', text: (data && data.message) ? data.message : 'No se pudo quitar el enlace', color: 'danger', iconPack: 'feather', icon: 'icon-alert-circle' });
                        });
                }
            });
        },
        // ---------- Contifico ----------
        // estadoContifico: null = venta de Perseo | 0 = guardada, pendiente de enviar | 1 = enviada
        esVentaContifico(venta) {
            return venta.estadoContifico !== null && venta.estadoContifico !== undefined;
        },
        contificoPendiente(venta) {
            return this.esVentaContifico(venta) && Number(venta.estadoContifico) === 0;
        },
        contificoEnviada(venta) {
            return this.esVentaContifico(venta) && Number(venta.estadoContifico) === 1;
        },
        enviarAContifico(venta) {
            let me = this;
            // Actas y notas de venta: se elige como enviar (Egreso o Proforma/Pre-factura)
            if (Number(venta.idtipodoc) !== 1) {
                me.ventaContificoTipo = venta;
                me.popupContificoTipo = true;
                return;
            }
            me.$vs.dialog({
                type: 'confirm',
                color: 'success',
                title: 'Enviar a Contifico',
                text: '¿Está seguro de enviar la venta ' + venta.ven_codigo + ' a Contifico? Se creará el documento en Contifico y no se puede deshacer desde aquí.',
                accept: function () {
                    me.ejecutarEnvioContifico(venta);
                }
            });
        },
        ejecutarEnvioContifico(venta) {
            let me = this;
            me.$vs.loading({ text: 'Enviando a Contifico...' });
            me.$http.post(me.$server_url + 'api/contifico/empresas/' + venta.id_empresa + '/ventas/' + encodeURIComponent(venta.ven_codigo) + '/enviar')
                .then(res => {
                    me.$vs.loading.close();
                    if (res.data.status === 200) {
                        me.$vs.notify({ title: 'Éxito', text: res.data.message || 'Venta enviada a Contifico exitosamente', color: 'success', iconPack: 'feather', icon: 'icon-check', time: 6000 });
                        me.getVentas();
                    } else {
                        me.$vs.notify({ title: 'Error', text: res.data.message || 'No se pudo enviar a Contifico', color: 'danger', iconPack: 'feather', icon: 'icon-alert-circle', time: 8000 });
                    }
                })
                .catch(err => {
                    me.$vs.loading.close();
                    const data = err.response && err.response.data;
                    me.$vs.notify({ title: 'Error', text: (data && data.message) ? data.message : 'Error al enviar a Contifico', color: 'danger', iconPack: 'feather', icon: 'icon-alert-circle', time: 10000 });
                });
        },

        colorEstadoHex(estado) {
            const colores = { 0: '#FF8C00', 1: '#23BF23', 2: '#FF8C00', 4: '#7367F0', 3: '#EA5455' };
            return colores[estado] || '#6b7280';
        },

        colorTipoDocHex(idtipodoc) {
            const colores = { 1: '#7367F0', 2: '#28C76F', 3: '#FF9F43', 4: '#EA5455' };
            return colores[idtipodoc] || '#6b7280';
        },

        getVentas(silencioso) {
            let me = this;
            if (silencioso !== true) { me.loading = true; }
            
            let url;
            if (me.totalizado) {
                url = `${me.$server_url}get_ventas_por_totalizado?totalizado=${me.totalizado}`;
            } else {
                url = `${me.$server_url}get_ventas_por_contrato?contrato=${me.contrato}`;
            }
            
            me.$http.get(url)
            .then(res => {
                me.loading = false;
                if (res.data.status === 200) {
                    me.ventas = res.data.data;
                } else {
                    me.ventas = [];
                }
                // Una sola vez al abrir: busca las facturas y los cobros en segundo plano (no bloquea la lista)
                if (silencioso !== true) { me.sincronizarFacturasContifico(false); }
            })
            .catch((e) => {
                me.loading = false;
                console.error('Error al cargar ventas:', e);
                me.$vs.notify({
                    text: 'Error al cargar los documentos de venta',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-circle'
                });
            });
        },
        
        getTipoDocumentoColor(idtipodoc) {
            const colores = {
                1: 'primary',    // Pre Factura
                2: 'success',    // Factura
                3: 'warning',    // Nota de Crédito
                4: 'danger'      // Nota de Débito
            };
            return colores[idtipodoc] || 'dark';
        },
        
        getEstadoColor(estado) {
            const colores = {
                0: 'warning',   // Pendiente
                1: 'success',   // Despachado
                2: 'warning',   // Pendiente de despacho
                4: 'primary',   // En proceso de despacho
                3: 'danger'     // Anulado
            };
            return colores[estado] || 'dark';
        },
        
        getEstadoTexto(estado) {
            const textos = {
                1: 'Despachado',
                2: 'Pendiente',
                4: 'En proceso de despacho',
                3: 'Anulado'
            };
            return textos[estado] || 'Desconocido';
        },
        
        formatFecha(fecha) {
            if (!fecha) return 'Sin fecha';
            
            try {
                const date = new Date(fecha);
                return date.toLocaleDateString('es-EC', {
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit'
                });
            } catch (e) {
                return fecha;
            }
        },
        
        verPDF(venta) {
            console.log('📄 Ver PDF:', venta);
            this.ventaSeleccionada = venta;
            this.popupPDF = true;
            // Aquí puedes implementar la visualización del PDF
        },
        
        verDetalle(venta) {
            let me = this;
            
            // Validar primero con la API antes de abrir el modal
            me.$vs.loading({ text: 'Validando...' });
            
            const payload = {
                ven_codigo: venta.ven_codigo,
                id_empresa: venta.id_empresa
            };
            
            me.$http.post(me.$server_url + 'api/perseo/ventas/validar-anular', payload)
                .then(res => {
                    me.$vs.loading.close();
                    
                    if (res.data.status == 1 && res.data.puede_anular) {
                        // Si puede anular, abrir el modal
                        console.log('🚫 Preparando anular venta:', venta);
                        me.ventaSeleccionada = venta;
                        me.observacionAnulacion = '';
                        me.popupAnular = true;
                    } else {
                        // Si no puede anular, mostrar dialog y recargar al aceptar
                        me.$vs.dialog({
                            type: 'alert',
                            color: 'warning',
                            title: 'No se puede anular',
                            text: res.data.message || 'No cumple con las condiciones para ser anulada',
                            accept: function() {
                                me.getVentas();
                            }
                        });
                    }
                })
                .catch(err => {
                    me.$vs.loading.close();
                    
                    const errorData = err.response && err.response.data ? err.response.data : null;
                    const errorMessage = errorData && errorData.message 
                        ? errorData.message 
                        : 'Error al validar la anulación';
                    
                    me.$vs.dialog({
                        type: 'alert',
                        color: 'danger',
                        title: 'Error',
                        text: errorMessage,
                        accept: function() {
                            me.getVentas();
                        }
                    });
                });
        },
        
        editarVenta(venta) {
            if (!venta || (venta.est_ven_codigo !== 2 && !this.userRoot)) {
                this.$vs.notify({
                    text: 'Solo se puede editar cuando la venta está en estado Pendiente de despacho',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                });
                return;
            }

            console.log('✏️ Preparando editar venta:', venta);
            this.ventaSeleccionada = venta;
            this.ventaEditarId = venta.ven_codigo;

            var pedidoOriginalSeguro = this.pedidoOriginal ? this.pedidoOriginal : {};
            var periodoDesdeSelect = null;
            var periodoDesdeVenta = null;
            var periodoDesdePedido = null;
            var idPeriodoFinal = 0;

            if (this.periodoSelect && this.periodoSelect.idperiodoescolar) {
                periodoDesdeSelect = this.periodoSelect.idperiodoescolar;
            } else if (this.periodoSelect && this.periodoSelect.id_periodo) {
                periodoDesdeSelect = this.periodoSelect.id_periodo;
            }

            if (venta && venta.idperiodoescolar) {
                periodoDesdeVenta = venta.idperiodoescolar;
            } else if (venta && venta.id_periodo) {
                periodoDesdeVenta = venta.id_periodo;
            }

            if (pedidoOriginalSeguro && pedidoOriginalSeguro.id_periodo) {
                periodoDesdePedido = pedidoOriginalSeguro.id_periodo;
            }

            if (periodoDesdeSelect) {
                idPeriodoFinal = periodoDesdeSelect;
            } else if (periodoDesdeVenta) {
                idPeriodoFinal = periodoDesdeVenta;
            } else if (periodoDesdePedido) {
                idPeriodoFinal = periodoDesdePedido;
            }
            
            // Preparar datos del pedido para el modal
            this.pedidoData = {
                id_periodo: idPeriodoFinal,
                contrato_generado: this.contrato ? this.contrato : (venta && venta.contrato ? venta.contrato : null),
                id_empresa: venta.id_empresa,
                pedido_id: venta && venta.id_pedido ? venta.id_pedido : null,
                tipo_venta: pedidoOriginalSeguro && pedidoOriginalSeguro.tipo_venta ? pedidoOriginalSeguro.tipo_venta : (venta && venta.tipo_venta ? venta.tipo_venta : null)
            };
            
            console.log('📋 pedidoData con tipo_venta:', this.pedidoData);
            
            this.popupEditar = true;
        },
        
        cerrarEdicion() {
            this.popupEditar = false;
            this.ventaEditarId = null;
            this.ventaSeleccionada = null;
        },
        
        handleVentaActualizada() {
            console.log('✅ Venta actualizada, recargando lista...');
            this.cerrarEdicion();
            this.getVentas();
            
            this.$vs.notify({
                title: 'Éxito',
                text: 'Venta actualizada exitosamente',
                color: 'success',
                iconPack: 'feather',
                icon: 'icon-check'
            });
        },
        
        enviarAPerseo(venta) {
            let me = this;
            me.ventaEnvioPerseo = venta;
            
            me.$vs.dialog({
                type: 'confirm',
                color: 'warning',
                title: 'Enviar a Perseo',
                text: '¿Está seguro de enviar la venta ' + venta.ven_codigo + ' a Perseo?',
                accept: function() {
                    me.ejecutarEnvioPerseo(venta);
                }
            });
        },

        ejecutarEnvioPerseo(venta) {
            let me = this;
            me.$vs.loading({ text: 'Enviando a Perseo...' });
            
            var payload = {
                ven_codigo: venta.ven_codigo,
                id_empresa: venta.id_empresa
            };
            
            me.$http.post(me.$server_url + 'api/perseo/ventas/enviar-perseo', payload)
                .then(function(res) {
                    me.$vs.loading.close();
                    
                    if (res.data.status === 200) {
                        me.$vs.notify({
                            title: 'Éxito',
                            text: res.data.message || 'Venta enviada a Perseo exitosamente',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-check',
                            time: 6000
                        });
                        me.getVentas();
                    } else if (res.data.codigosFaltantes) {
                        me.productosFaltantes = res.data.codigosFaltantes.split(',').map(function(c) { return c.trim(); });
                        me.progresoActualizacion = [];
                        me.mostrandoPopupProductos = true;
                        setTimeout(function() {
                            me.actualizarProductosFaltantes();
                        }, 500);
                    } else {
                        me.$vs.notify({
                            title: 'Error',
                            text: res.data.message || 'No se pudo enviar a Perseo',
                            color: 'danger',
                            iconPack: 'feather',
                            icon: 'icon-alert-circle',
                            time: 8000
                        });
                    }
                })
                .catch(function(err) {
                    me.$vs.loading.close();

                    var respData = (err.response && err.response.data) ? err.response.data : null;

                    if (respData && respData.codigosFaltantes) {
                        me.productosFaltantes = respData.codigosFaltantes.split(',').map(function(c) { return c.trim(); });
                        me.progresoActualizacion = [];
                        me.mostrandoPopupProductos = true;
                        setTimeout(function() {
                            me.actualizarProductosFaltantes();
                        }, 500);
                        return;
                    }

                    var errorMessage = (respData && respData.message) ? respData.message : 'Error al enviar la venta a Perseo';
                    me.$vs.notify({
                        title: 'Error',
                        text: errorMessage,
                        color: 'danger',
                        iconPack: 'feather',
                        icon: 'icon-alert-circle',
                        time: 10000
                    });
                });
        },

        actualizarProductosFaltantes() {
            let me = this;
            
            me.progresoActualizacion = me.productosFaltantes.map(function(codigo) {
                return { codigo: codigo, estado: 'Pendiente', mensaje: '' };
            });
            me.productosNoEncontradosEnPerseo = [];
            me.enviandoProgreso = true;

            var idEmpresa = (me.ventaEnvioPerseo && me.ventaEnvioPerseo.id_empresa) ? me.ventaEnvioPerseo.id_empresa : 1;
            var venCodigo = (me.ventaEnvioPerseo && me.ventaEnvioPerseo.ven_codigo) ? me.ventaEnvioPerseo.ven_codigo : '';

            var promesas = me.progresoActualizacion.map(function(item, index) {
                me.$set(me.progresoActualizacion[index], 'estado', 'Actualizando');
                me.$set(me.progresoActualizacion[index], 'mensaje', 'Verificando en Perseo...');

                return me.$http.post(me.$server_url + 'api/perseo/ventas/verificar-producto', {
                    codigo: item.codigo,
                    id_empresa: idEmpresa,
                    ven_codigo: venCodigo
                })
                    .then(function(res) {
                        if (res.data.estado === 1) {
                            me.$set(me.progresoActualizacion[index], 'estado', 'Actualizado');
                            me.$set(me.progresoActualizacion[index], 'mensaje', res.data.mensaje || 'Producto actualizado correctamente');
                        } else if (res.data.estado === 0) {
                            me.$set(me.progresoActualizacion[index], 'estado', 'Sin cambios');
                            me.$set(me.progresoActualizacion[index], 'mensaje', res.data.mensaje || 'No hay cambios necesarios');
                        } else {
                            me.$set(me.progresoActualizacion[index], 'estado', 'Error');
                            me.$set(me.progresoActualizacion[index], 'mensaje', res.data.mensaje || 'Error desconocido');
                            if (res.data.mensaje && res.data.mensaje.indexOf('no se encuentra en Perseo') > -1) {
                                me.productosNoEncontradosEnPerseo.push(item.codigo);
                            }
                        }
                    })
                    .catch(function(error) {
                        me.$set(me.progresoActualizacion[index], 'estado', 'Error');
                        var mensajeError = 'Error de conexión';
                        if (error.response && error.response.data) {
                            if (error.response.data.mensaje) {
                                mensajeError = error.response.data.mensaje;
                                if (mensajeError.indexOf('no se encuentra en Perseo') > -1) {
                                    me.productosNoEncontradosEnPerseo.push(item.codigo);
                                }
                            } else if (error.response.data.message) {
                                mensajeError = error.response.data.message;
                            } else if (typeof error.response.data === 'string') {
                                mensajeError = error.response.data;
                            }
                        } else if (error.message) {
                            mensajeError = error.message;
                        }
                        me.$set(me.progresoActualizacion[index], 'mensaje', mensajeError);
                    });
            });

            Promise.all(promesas).then(function() {
                me.enviandoProgreso = false;
                var actualizados = me.progresoActualizacion.filter(function(p) { return p.estado === 'Actualizado'; }).length;
                var errores = me.progresoActualizacion.filter(function(p) { return p.estado === 'Error'; }).length;
                var noEncontrados = me.productosNoEncontradosEnPerseo.length;
                
                if (noEncontrados > 0) {
                    me.$vs.notify({
                        text: noEncontrados + ' productos no están registrados en PERSEO. Contacta con Contabilidad.',
                        color: 'warning',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    });
                } else if (errores === 0) {
                    me.$vs.notify({
                        text: 'Verificación completada. ' + actualizados + ' productos procesados correctamente.',
                        color: 'success',
                        iconPack: 'feather',
                        icon: 'icon-check'
                    });
                } else {
                    me.$vs.notify({
                        text: 'Verificación completada con ' + errores + ' errores técnicos. Contacta con Soporte.',
                        color: 'danger',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    });
                }
            });
        },

        getEstadoColorProducto(estado) {
            switch (estado) {
                case 'Actualizado': return 'success';
                case 'Error': return 'danger';
                case 'Actualizando': return 'primary';
                case 'Sin cambios': return 'dark';
                case 'Pendiente':
                default: return 'warning';
            }
        },

        reiniciarVerificacion() {
            this.progresoActualizacion = [];
            this.productosNoEncontradosEnPerseo = [];
            this.actualizarProductosFaltantes();
        },

        cerrarPopupProductos() {
            this.mostrandoPopupProductos = false;
            this.progresoActualizacion = [];
            this.productosFaltantes = [];
            this.productosNoEncontradosEnPerseo = [];
        },

        reintentarEnvioPerseo() {
            this.mostrandoPopupProductos = false;
            if (this.ventaEnvioPerseo) {
                this.ejecutarEnvioPerseo(this.ventaEnvioPerseo);
            }
        },
        
        AnularObsequios(venta) {
            if (venta && (venta.est_ven_codigo === 4 || venta.est_ven_codigo === 1) && !this.userRoot) {
                this.$vs.notify({
                    title: 'Error',
                    text: 'No puede anular obsequios en proceso o despachados si no es usuario root',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-circle'
                });
                return;
            }

            this.ventaSeleccionada = venta;
            this.observacionAnularObsequios = '';
            this.popupAnularObsequios = true;
        },

        confirmarAnularObsequios() {
            let me = this;

            if (me.ventaSeleccionada && (me.ventaSeleccionada.est_ven_codigo === 4 || me.ventaSeleccionada.est_ven_codigo === 1) && !me.userRoot) {
                me.$vs.notify({
                    title: 'Error',
                    text: 'No puede anular obsequios en proceso o despachados si no es usuario root',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-circle'
                });
                return;
            }

            if (!me.observacionAnularObsequios || me.observacionAnularObsequios.trim() === '') {
                me.$vs.notify({
                    title: 'Error',
                    text: 'Debe escribir un motivo de anulación',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-circle'
                });
                return;
            }

            me.$vs.loading();

            const payload = {
                ven_codigo: me.ventaSeleccionada.ven_codigo,
                id_empresa: me.ventaSeleccionada.id_empresa,
                id_usuario: me.usuario.idusuario,
                observacionAnulacion: me.observacionAnularObsequios
            };

            me.$http.post(me.$server_url + 'Venta_Obsequios_Perseo_Anular', payload)
                .then(res => {
                    me.$vs.loading.close();
                    me.popupAnularObsequios = false;
                    me.observacionAnularObsequios = '';

                    if (res.data.status == 200) {
                        me.$vs.notify({
                            title: 'Venta Anulada',
                            text: res.data.message || 'Venta de obsequios anulada exitosamente',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-check'
                        });
                        me.getVentas();
                        me.$emit('venta-anulada');
                    } else {
                        me.$vs.notify({
                            title: 'Error',
                            text: res.data.message || 'No se pudo anular la venta de obsequios',
                            color: 'danger',
                            iconPack: 'feather',
                            icon: 'icon-alert-circle'
                        });
                    }
                })
                .catch(err => {
                    me.$vs.loading.close();
                    console.error('Error al anular obsequios:', err);
                    me.$vs.notify({
                        title: 'Error',
                        text: 'Error al anular la venta de obsequios',
                        color: 'danger',
                        iconPack: 'feather',
                        icon: 'icon-alert-circle'
                    });
                });
        },

        confirmarAnular() {
            let me = this;

            if (me.ventaSeleccionada && (me.ventaSeleccionada.est_ven_codigo === 4 || me.ventaSeleccionada.est_ven_codigo === 1) && !me.userRoot) {
                me.$vs.notify({
                    title: 'Error',
                    text: 'No puede anular un documento en proceso o despachado si no es usuario root',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-circle'
                });
                return;
            }
            
            if (!me.observacionAnulacion || me.observacionAnulacion.trim() === '') {
                me.$vs.notify({
                    title: 'Error',
                    text: 'Debe escribir un comentario para anular el documento',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-circle'
                });
                return;
            }
            
            me.$vs.loading();
            
            const payload = {
                ven_codigo: me.ventaSeleccionada.ven_codigo,
                id_empresa: me.ventaSeleccionada.id_empresa,
                id_usuario: me.usuario.idusuario,
                observacionAnulacion: me.observacionAnulacion
            };
            
            me.$http.post(me.$server_url + 'api/perseo/ventas/anular', payload)
                .then(res => {
                    me.$vs.loading.close();
                    me.popupAnular = false;
                    me.observacionAnulacion = '';
                    
                    if (res.data.status == 200) {
                        me.$vs.notify({
                            title: 'Éxito',
                            text: res.data.message || 'Venta anulada exitosamente',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-check'
                        });
                        me.getVentas();
                        me.$emit('venta-anulada');
                    } else {
                        me.$vs.notify({
                            title: 'Error',
                            text: res.data.message || 'No se pudo anular la venta',
                            color: 'danger',
                            iconPack: 'feather',
                            icon: 'icon-alert-circle'
                        });
                    }
                })
                .catch(err => {
                    me.$vs.loading.close();
                    console.error('Error al anular documento:', err);
                    me.$vs.notify({
                        title: 'Error',
                        text: 'Error al anular el documento',
                        color: 'danger',
                        iconPack: 'feather',
                        icon: 'icon-alert-circle'
                    });
                });
        }
    }
}
</script>

<style scoped>
.lista-ventas-container {
    padding: 20px;
}

.loading-spinner {
    display: flex;
    justify-content: center;
    align-items: center;
}

.spinner {
    width: 60px;
    height: 60px;
    border: 6px solid #f3f3f3;
    border-top: 6px solid #007bff;
    border-radius: 50%;
    animation: spin 1s linear infinite;
}

@keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
}

/* Z-index para popup hijo */
.popup-pdf-hijo {
    z-index: 51010 !important;
}

/* Estilos del popup de anular */
.popup-anular-venta .anular-content {
    padding: 20px;
}

.popup-anular-venta .anular-header {
    text-align: center;
    margin-bottom: 25px;
}

.popup-anular-venta .icon-container {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 70px;
    height: 70px;
    background: linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%);
    border-radius: 50%;
    margin-bottom: 15px;
    box-shadow: 0 4px 15px rgba(238, 90, 111, 0.3);
}

.popup-anular-venta .icon-container i {
    font-size: 35px;
    color: white;
}

.popup-anular-venta .anular-title {
    font-size: 24px;
    font-weight: 700;
    color: #2c3e50;
    margin: 0;
}

.popup-anular-venta .documento-info {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    padding: 20px;
    border-radius: 12px;
    margin-bottom: 20px;
    box-shadow: 0 4px 15px rgba(102, 126, 234, 0.2);
}

.popup-anular-venta .info-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 0;
    border-bottom: 1px solid rgba(255, 255, 255, 0.2);
}

.popup-anular-venta .info-item:last-child {
    border-bottom: none;
}

.popup-anular-venta .info-item .label {
    color: rgba(255, 255, 255, 0.9);
    font-size: 13px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
}

.popup-anular-venta .info-item .value {
    color: white;
    font-size: 16px;
    font-weight: 700;
}

.popup-anular-venta .info-item .pedido-code {
    font-family: 'Courier New', monospace;
    background: rgba(255, 255, 255, 0.2);
    padding: 4px 12px;
    border-radius: 6px;
    font-size: 15px;
}

.popup-anular-venta .info-item .total {
    font-size: 20px;
    color: #90EE90;
}

.popup-anular-venta .anular-warning {
    background: #fff3cd;
    border-left: 4px solid #ffc107;
    padding: 15px;
    border-radius: 8px;
    margin-bottom: 20px;
    display: flex;
    gap: 12px;
    align-items: flex-start;
}

.popup-anular-venta .anular-warning i {
    color: #ff9800;
    font-size: 20px;
    margin-top: 2px;
}

.popup-anular-venta .anular-warning p {
    color: #856404;
    font-size: 14px;
    line-height: 1.6;
    margin: 0;
}

.popup-anular-venta .comentario-section {
    margin-bottom: 25px;
}

.popup-anular-venta .comentario-label {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    font-weight: 600;
    color: #2c3e50;
    margin-bottom: 10px;
}

.popup-anular-venta .comentario-label i {
    color: #667eea;
}

.popup-anular-venta .comentario-textarea {
    width: 100%;
    padding: 12px 15px;
    border: 2px solid #e0e0e0;
    border-radius: 8px;
    font-size: 14px;
    font-family: inherit;
    resize: vertical;
    transition: all 0.3s ease;
}

.popup-anular-venta .comentario-textarea:focus {
    outline: none;
    border-color: #667eea;
    box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
}

.popup-anular-venta .comentario-textarea::placeholder {
    color: #999;
}

.popup-anular-venta .anular-actions {
    display: flex;
    gap: 12px;
    justify-content: center;
}

.popup-anular-venta .btn-anular,
.popup-anular-venta .btn-cancelar {
    min-width: 180px;
    font-weight: 600;
    padding: 12px 24px;
}

.popup-anular-venta .btn-anular i,
.popup-anular-venta .btn-cancelar i {
    font-size: 14px;
}

/* Estilos para columna de Acciones */
.acciones-container {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 200px;
}

.perseo-info {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 8px 10px;
    background: #f5f5f5;
    border-radius: 4px;
    flex-wrap: wrap;
}

.perseo-label {
    font-size: 11px;
    color: #666;
    font-weight: 600;
    text-transform: uppercase;
}

.perseo-code {
    font-family: monospace;
    font-size: 13px;
    font-weight: 600;
    color: #333;
    background: #fff;
    padding: 2px 8px;
    border-radius: 3px;
    border: 1px solid #ddd;
}

.status-badge {
    font-size: 10px;
    padding: 3px 8px;
    border-radius: 3px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.3px;
}

.status-badge.success {
    background: #28C76F;
    color: white;
}

.status-badge.danger {
    background: #EA5455;
    color: white;
}

.anulado-box {
    padding: 6px 10px;
    background: #fff5f5;
    border-left: 3px solid #EA5455;
    border-radius: 3px;
    font-size: 12px;
}

.anulado-box__meta {
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.anulado-box__usuario {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-weight: 600;
}

.anulado-box__fecha {
    font-size: 11px;
}

.btn-accion-sm {
    width: auto;
    justify-content: flex-start;
    text-align: left;
    font-size: 12px;
    padding: 6px 10px !important;
    min-height: 32px !important;
}

.btn-ver-motivo {
    margin-top: 6px;
    width: 100%;
    justify-content: center;
}

.popup-motivo-anulacion .motivo-content {
    padding: 20px;
}

.popup-motivo-anulacion .motivo-header {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 18px;
}

.popup-motivo-anulacion .motivo-icon {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: rgba(234, 84, 85, 0.12);
    border: 1px solid rgba(234, 84, 85, 0.25);
}

.popup-motivo-anulacion .motivo-icon i {
    color: #EA5455;
    font-size: 20px;
}

.popup-motivo-anulacion .motivo-title {
    margin: 0;
    color: #1E1E1E;
    font-size: 20px;
    font-weight: 700;
}

.popup-motivo-anulacion .motivo-body {
    border: 1px solid #e4e7ed;
    border-left: 4px solid #EA5455;
    border-radius: 8px;
    padding: 14px;
    background: #fff;
}

.popup-motivo-anulacion .motivo-texto {
    margin: 0;
    color: #4b4b4b;
    line-height: 1.6;
    font-size: 14px;
    white-space: pre-wrap;
    word-break: break-word;
}

.popup-motivo-anulacion .motivo-actions {
    margin-top: 18px;
    display: flex;
    justify-content: flex-end;
}

.theme-dark .popup-motivo-anulacion .motivo-title {
    color: #c2c6dc;
}

.theme-dark .popup-motivo-anulacion .motivo-body {
    background: #10163a;
    border-color: #2c355f;
}

.theme-dark .popup-motivo-anulacion .motivo-texto {
    color: #c2c6dc;
}

.btn-accion-sm i {
    margin-right: 6px;
    font-size: 13px;
}

.info-compacta {
    padding: 8px;
    background: #f8f9fa;
    border-radius: 6px;
    border-left: 3px solid #046AE7;
}

/* Badge para items y cantidades */
.item-badge {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 4px 8px;
    background: #f5f5f5;
    border: 1px solid #e0e0e0;
    border-radius: 4px;
    font-size: 11px;
    font-weight: 600;
    color: #333;
}

.item-badge i {
    font-size: 11px;
    color: #666;
}

/* Clases chip personalizadas */
.chip {
    display: inline-block;
    padding: 4px 12px;
    border-radius: 4px;
    font-size: 12px;
    font-weight: 600;
    text-transform: capitalize;
}

.chip-primary {
    background: #046AE7;
    color: white;
}

.chip-success {
    background: #28C76F;
    color: white;
}

.chip-danger {
    background: #EA5455;
    color: white;
}

.chip-warning {
    background: #FF9F43;
    color: white;
}

.chip-dark {
    background: #1E1E1E;
    color: white;
}

/* Modal Verificación de Productos */
.verificacion-body {
    padding: 20px;
}

.verificacion-contexto {
    margin: 16px 20px 0 20px;
    padding: 10px 12px;
    border-radius: 8px;
    background: #eff6ff;
    border: 1px solid #bfdbfe;
}

.verificacion-contexto__item {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    margin-bottom: 4px;
}

.verificacion-contexto__item:last-child {
    margin-bottom: 0;
}

.verificacion-contexto__label {
    font-weight: 700;
    color: #046AE7;
}

.verificacion-contexto__value {
    font-weight: 600;
    color: #1e293b;
}

.verificacion-loading {
    text-align: center;
    margin-bottom: 20px;
}

.verificacion-loading h4 {
    font-size: 16px;
    font-weight: 600;
    color: #2c3e50;
    margin-top: 12px;
}

.verificacion-spinner {
    display: inline-block;
    width: 36px;
    height: 36px;
    border: 3px solid #e0e0e0;
    border-top: 3px solid #046AE7;
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
}

.verificacion-lista {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 20px;
}

.verificacion-lista--scroll {
    max-height: 256px;
    overflow-y: auto;
}

.verificacion-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 14px;
    border: 1px solid #e5e7eb;
    border-radius: 8px;
    transition: border-color 0.2s ease, background 0.2s ease;
}

.verificacion-item--ok {
    border-color: #a7f3d0;
    background: #f0fdf4;
}

.verificacion-item--error {
    border-color: #fecaca;
    background: #fef2f2;
}

.verificacion-item--loading {
    border-color: #bfdbfe;
    background: #eff6ff;
}

.verificacion-item--neutral {
    border-color: #e5e7eb;
    background: #f9fafb;
}

.verificacion-item--pending {
    border-color: #fef3c7;
    background: #fffbeb;
}

.verificacion-item__info {
    display: flex;
    align-items: center;
    gap: 10px;
}

.verificacion-item__info i {
    font-size: 16px;
}

.verificacion-alerta {
    padding: 20px;
    border-radius: 10px;
    border: 1px solid transparent;
    margin-bottom: 20px;
}

.verificacion-alerta--ok {
    background: #dcfce7;
    border-color: #86efac;
}

.verificacion-alerta--warning {
    background: #ffedd5;
    border-color: #fdba74;
}

.verificacion-alerta--error {
    background: #fee2e2;
    border-color: #fca5a5;
}

.verificacion-resumen {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
    margin-bottom: 20px;
}

.verificacion-resumen__item {
    text-align: center;
    padding: 12px;
    border-radius: 8px;
}

.verificacion-resumen__item--ok {
    background: #f0fdf4;
}

.verificacion-resumen__item--error {
    background: #fef2f2;
}

.verificacion-resumen__item--total {
    background: #eff6ff;
}

.verificacion-resumen__valor {
    display: block;
    font-size: 24px;
    font-weight: 700;
}

.verificacion-resumen__item--ok .verificacion-resumen__valor {
    color: #28C76F;
}

.verificacion-resumen__item--error .verificacion-resumen__valor {
    color: #EA5455;
}

.verificacion-resumen__item--total .verificacion-resumen__valor {
    color: #046AE7;
}

.verificacion-resumen__label {
    display: block;
    font-size: 12px;
    font-weight: 500;
    margin-top: 2px;
}

.verificacion-resumen__item--ok .verificacion-resumen__label {
    color: #28C76F;
}

.verificacion-resumen__item--error .verificacion-resumen__label {
    color: #EA5455;
}

.verificacion-resumen__item--total .verificacion-resumen__label {
    color: #046AE7;
}

.verificacion-acciones {
    display: flex;
    justify-content: center;
    gap: 12px;
    flex-wrap: wrap;
}

.fa-spin {
    animation: fa-spin 1s infinite linear;
}

@keyframes fa-spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
}
</style>

<style scoped>
/* ============================================================
   Documentos de venta: filas tipo tarjeta (mismo patrón de Pre-facturas y del modal Contifico)
   ============================================================ */
.lv-tabla >>> .vs-table--tbody-table {
    border-collapse: separate;
    border-spacing: 0 12px;
}
.lv-tabla >>> .vs-table--thead th,
.lv-tabla >>> .vs-table--thead .vs-table--thead-th {
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: .06em;
    color: #8a91a5;
}
.lv-tabla >>> .vs-table--tbody-table tbody tr { box-shadow: none; background: transparent; }
.lv-tabla >>> .vs-table--tbody-table tbody tr td {
    background: #ffffff;
    border-top: 1px solid #e8eaf1;
    border-bottom: 1px solid #e8eaf1;
    padding: 14px 12px;
    vertical-align: top;
}
.lv-tabla >>> .vs-table--tbody-table tbody tr td:first-child {
    border-left: 4px solid #7367f0;
    border-top-left-radius: 12px;
    border-bottom-left-radius: 12px;
}
.lv-tabla >>> .vs-table--tbody-table tbody tr td:last-child {
    border-right: 1px solid #e8eaf1;
    border-top-right-radius: 12px;
    border-bottom-right-radius: 12px;
}
.lv-tabla >>> .vs-table--tbody-table tbody tr:hover td { background: #fafaff; }

.lv-codigo {
    font-family: Consolas, Menlo, monospace;
    font-size: 14px;
    font-weight: 800;
    color: #5b3cc4;
    word-break: break-all;
}
.lv-logo { margin-top: 8px; }
.lv-logo img { width: 96px; height: 32px; object-fit: contain; }
.lv-badges { display: flex; flex-wrap: wrap; gap: 5px; margin: 8px 0; }
.lv-pill {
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
.lv-pill-contifico { background: #00cfe8; }
.lv-pill-perseo { background: #7367f0; }

.lv-meta { display: flex; flex-direction: column; gap: 6px; max-width: 360px; }
.lv-meta-chico { margin-top: 8px; gap: 3px; }
.lv-bloque { padding-top: 6px; border-top: 1px dashed #e1e4ef; }
.lv-kv { display: flex; align-items: baseline; gap: 6px; font-size: 12px; line-height: 1.35; }
.lv-kv i { width: 14px; text-align: center; color: #a3a9bd; font-size: 11px; }
.lv-k {
    font-size: 10.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: .04em;
    color: #8a91a5;
    white-space: nowrap;
}
.lv-v { color: #2c3e50; font-weight: 500; }
.lv-v-fuerte { font-weight: 700; }
.lv-sub { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 4px 0 0 20px; }
.lv-ruc {
    padding: 1px 10px;
    border-radius: 999px;
    background: #eeeafd;
    color: #5b3cc4;
    font-size: 11px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
}
.lv-email { font-size: 11px; color: #0b6fb3; word-break: break-all; }
.lv-vacio { font-size: 11px; color: #a3a9bd; }
.lv-mono-morado { font-family: Consolas, Menlo, monospace; font-weight: 700; color: #7367f0; }
.lv-mono { font-family: Consolas, Menlo, monospace; font-size: 12px; font-weight: 700; color: #2c3e50; }

.lv-detalles { max-width: 280px; }
.lv-totales {
    margin-top: 6px;
    padding: 10px 12px;
    border-radius: 12px;
    background: #f8f9fd;
    border: 1px solid #e8eaf1;
}
.lv-totales-fila { display: flex; justify-content: space-between; font-size: 12px; color: #5a6178; padding: 2px 0; }
.lv-totales-fila b { color: #2c3e50; font-variant-numeric: tabular-nums; }
.lv-desc { color: #e0841a !important; }
.lv-totales-total {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 8px;
    padding: 8px 12px;
    border-radius: 10px;
    color: #fff;
    font-weight: 700;
    background: #28c76f;
    box-shadow: 0 4px 12px rgba(40, 199, 111, .28);
}
.lv-totales-total span { font-size: 11px; letter-spacing: .1em; opacity: .9; }
.lv-totales-total b { font-size: 18px; font-variant-numeric: tabular-nums; }

.lv-estado {
    display: inline-flex;
    align-items: center;
    margin-top: 10px;
    padding: 4px 14px;
    border-radius: 999px;
    font-size: 11.5px;
    font-weight: 700;
    color: var(--c);
    background: #fff;
    border: 1px solid var(--c);
}

.lv-caja { margin-top: 10px; padding: 8px 10px; border-radius: 10px; background: #f6f7fb; border: 1px solid #e8eaf1; }
.lv-caja-contifico { background: #effbfd; border-color: #bfeaf2; }
.lv-caja-titulo { font-size: 10.5px; font-weight: 800; text-transform: uppercase; letter-spacing: .06em; color: #5a6178; margin-bottom: 4px; }
.lv-caja-fila { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 2px 0; font-size: 12px; }

.lv-acciones { display: flex; flex-direction: column; gap: 7px; min-width: 170px; }
.lv-nota-rojo { padding: 8px 10px; border-radius: 8px; background: #fff5f5; border-left: 3px solid #ea5455; font-size: 11.5px; }
.lv-nota-meta { display: flex; flex-direction: column; gap: 2px; margin-bottom: 4px; }
.lv-btn {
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
.lv-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 10px rgba(34, 41, 47, .14); }
.lv-btn:active { transform: translateY(0); }
.lv-btn-chico { padding: 5px 10px; font-size: 11px; }
.lv-btn-pdf      { background: #eeeafd; color: #5b3cc4; border-color: #d9d3fb; }
.lv-btn-editar   { background: #fff4e5; color: #d97706; border-color: #fadcb0; }
.lv-btn-anular   { background: #fff; color: #d12e2e; border-color: #f3c0c0; }
.lv-btn-anular:hover { background: #fde8e8; }
.lv-btn-perseo   { background: #ff9f43; color: #fff; }
.lv-btn-contifico { background: #28c76f; color: #fff; }
.lv-btn-contifico-borde { background: #fff; color: #1f9d57; border-color: #bfe8d0; }
.lv-btn-contifico-borde:hover { background: #effbf4; }
</style>
