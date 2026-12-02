<template>
    <div class="listado-pedidos-obsequios">
        <!-- Loading -->
        <div v-if="loading" class="text-center py-12">
            <div class="loading-spinner mb-4">
                <div class="spinner"></div>
            </div>
            <p class="text-gray-600 text-lg">Cargando pedidos de obsequios...</p>
        </div>

        <!-- Sin pedidos -->
        <div v-else-if="pedidosObsequios.length === 0" class="po-vacio">
            <div class="po-vacio-icono"><i class="fas fa-gift"></i></div>
            <h4>No hay pedidos de obsequios</h4>
            <p>No se encontraron pedidos de obsequios para este contexto</p>
        </div>

        <!-- Tabla de pedidos -->
        <vs-table v-else class="po-tabla" :data="pedidosObsequios" search>
            <template slot="header">
                <div class="po-header">
                    <div class="po-header-titulo">
                        <span class="po-header-icono"><i class="fas fa-gift"></i></span>
                        <div>
                            <div class="po-header-texto">Libros Docentes / Obsequios</div>
                            <div class="po-header-sub">Pedidos para generar la transacción</div>
                        </div>
                    </div>
                    <span class="po-contador">
                        <b>{{ pedidosObsequios.length }}</b> pedidos de obsequios encontrados
                    </span>
                </div>
            </template>

            <template slot="thead">
                <vs-th sort-key="id">ID</vs-th>
                <vs-th sort-key="nombreInstitucion">Institución</vs-th>
                <vs-th sort-key="total_unidades">Unidades</vs-th>
                <vs-th sort-key="porcentaje_descuento">Descuento</vs-th>
                <vs-th sort-key="estado_libros_obsequios">Estado</vs-th>
                <vs-th sort-key="creador">Creador</vs-th>
                <vs-th sort-key="created_at">Fecha Creación</vs-th>
                <vs-th>Acciones</vs-th>
            </template>

            <template slot-scope="{data}">
                <vs-tr :data="pedido" :key="index" v-for="(pedido, index) in data" :style="{ '--po-c': getEstadoHex(pedido.estado_libros_obsequios) }">
                    <vs-td>
                        <span class="po-id">#{{ pedido.id }}</span>
                    </vs-td>

                    <vs-td>
                        <div class="po-inst">
                            <p class="po-inst-nombre">{{ pedido.nombreInstitucion }}</p>
                            <p v-if="pedido.ciudad" class="po-inst-ciudad"><i class="fas fa-map-marker-alt"></i> {{ pedido.ciudad }}</p>
                        </div>
                    </vs-td>

                    <vs-td>
                        <div class="po-unidades">
                            <span class="po-unidades-num">{{ pedido.total_unidades || 0 }}</span>
                            <span class="po-unidades-txt">unidades</span>
                        </div>
                    </vs-td>

                    <vs-td>
                        <span class="po-pill" :class="pedido.porcentaje_descuento >= 100 ? 'po-pill-verde' : 'po-pill-naranja'">
                            {{ pedido.porcentaje_descuento || 0 }}%
                        </span>
                    </vs-td>

                    <vs-td>
                        <span class="po-estado" :style="{ '--c': getEstadoHex(pedido.estado_libros_obsequios) }">
                            <i class="fas fa-circle"></i>
                            {{ getEstadoTexto(pedido.estado_libros_obsequios) }}
                        </span>
                    </vs-td>

                    <vs-td>
                        <div class="po-creador">
                            <p class="po-creador-nombre">{{ pedido.creador || 'N/A' }}</p>
                            <p v-if="pedido.tipo_creador" class="po-creador-tipo">{{ pedido.tipo_creador }}</p>
                        </div>
                    </vs-td>

                    <vs-td>
                        <span class="po-fecha"><i class="far fa-calendar-alt"></i> {{ formatearFecha(pedido.created_at) }}</span>
                    </vs-td>

                    <vs-td>
                        <div class="po-acciones">
                            <!-- Botón Aprobar - Solo si está pendiente (estado 3, 6 o 7) -->
                            <button
                                v-if="[3, 6, 7].includes(pedido.estado_libros_obsequios) && (usuario.id_group == 22 || usuario.id_group == 23 || usuario.id_group == 1)"
                                type="button"
                                class="po-btn po-btn-aprobar"
                                @click="aprobarPedido(pedido)"
                            >
                                <i class="fas fa-check"></i> Aprobar
                            </button>

                            <!-- Botón Rechazar - Solo si está pendiente -->
                            <button
                                v-if="[3, 6, 7].includes(pedido.estado_libros_obsequios) && (usuario.id_group == 22 || usuario.id_group == 23 || usuario.id_group == 1)"
                                type="button"
                                class="po-btn po-btn-rechazar"
                                @click="rechazarPedido(pedido)"
                            >
                                <i class="fas fa-times"></i> Rechazar
                            </button>

                            <!-- Botón Generar Transacción - Solo si está aprobado (estado 4 o 5) -->
                            <button
                                v-if="[4, 5].includes(pedido.estado_libros_obsequios)"
                                type="button"
                                class="po-btn po-btn-generar"
                                @click="abrirModalVenta(pedido)"
                            >
                                <i class="fas fa-cash-register"></i>
                                <span class="po-btn-texto">Generar<br>Transacción</span>
                            </button>
                        </div>
                    </vs-td>
                </vs-tr>
            </template>
        </vs-table>

        <!-- Selector de sistema (Perseo / Contifico) previo al modal de transacción -->
        <SeleccionarSistemaVentaModal
            :visible.sync="popupSelectorSistema"
            @seleccionar="elegirSistema"
            @cerrar="popupSelectorSistema = false; pedidoPendienteSistema = null"
        />

        <!-- Modal para CREAR Transacción de Obsequios (Perseo) -->
        <ObsequiosModalPerseo
            :visible.sync="popupObsequiosPerseo"
            :pedido-obsequio="pedidoObsequioSeleccionado"
            :pedido-original="pedidoOriginal"
            :totalizado="totalizado"
            :periodo-select="periodoSelect"
            @venta-obsequio-generada="handleVentaObsequioGenerada"
            @cerrar="cerrarModalObsequio"
        />

        <!-- Modal para CREAR Acta de Obsequios con CONTIFICO (separado del flujo Perseo) -->
        <ObsequiosModalContifico
            :visible.sync="popupObsequiosContifico"
            :pedido-obsequio="pedidoObsequioSeleccionado"
            :pedido-original="pedidoOriginal"
            :totalizado="totalizado"
            :periodo-select="periodoSelect"
            @venta-obsequio-generada="handleVentaObsequioGenerada"
            @cerrar="cerrarModalObsequio"
        />

        <!-- Modal para Ver Todos los Pedidos de Obsequios -->
        <vs-popup
            class="popup-libros-obsequios-full"
            fullscreen
            title="Listado Completo de Pedidos Libros Hijos Docentes/Obsequios"
            :active.sync="popupLibrosObsequiosFull"
        >
            <div v-if="popupLibrosObsequiosFull" class="p-4">
                <LibrosObsequiosComponent :fromListadoVentas="true" />
            </div>
        </vs-popup>
    </div>
</template>

<script>
const ObsequiosModalPerseo = () => import('./ObsequiosModalPerseo.vue');
const ObsequiosModalContifico = () => import('../../contifico/ObsequiosModalContifico.vue');
const SeleccionarSistemaVentaModal = () => import('../../components/SeleccionarSistemaVentaModal.vue');
const LibrosObsequiosComponent = () => import('@/views/pedidos2/pedidos/libros/librosObsequios/librosObsequios.vue');

export default {
    name: 'ListadoPedidosObsequios',
    components: {
        ObsequiosModalPerseo,
        ObsequiosModalContifico,
        SeleccionarSistemaVentaModal,
        LibrosObsequiosComponent
    },
    props: {
        contrato: {
            type: String,
            required: false,
            default: null
        },
        totalizado: {
            type: Object,
            required: false,
            default: () => ({})
        },
        pedidoOriginal: {
            type: Object,
            required: false,
            default: () => ({})
        },
        periodoSelect: {
            type: Object,
            required: false,
            default: () => ({})
        }
    },
    data() {
        return {
            pedidosObsequios: [],
            loading: false,
            popupObsequiosPerseo: false,
            popupObsequiosContifico: false,
            popupSelectorSistema: false,
            sistemaObsequio: 'perseo',
            pedidoPendienteSistema: null, // pedido elegido, a la espera de elegir Perseo/Contifico
            popupLibrosObsequiosFull: false,
            pedidoObsequioSeleccionado: null,
            usuario: JSON.parse(localStorage.getItem('usuario') || '{}')
        }
    },
    mounted() {
        this.obtenerPedidosObsequios();
    },
    watch: {
        contrato(newVal) {
            if (newVal) {
                this.obtenerPedidosObsequios();
            }
        },
        totalizado: {
            handler(newVal) {
                if (newVal && newVal.ca_codigo_agrupado) {
                    this.obtenerPedidosObsequios();
                }
            },
            deep: true
        }
    },
    methods: {
        async obtenerPedidosObsequios() {
            let me = this;

            var contratosConsulta = [];
            var totalizadoActual = me.totalizado ? me.totalizado : {};

            if (totalizadoActual && totalizadoActual.contratos) {
                contratosConsulta = totalizadoActual.contratos
                    .split(',')
                    .map(function(item) { return item ? item.trim() : ''; })
                    .filter(function(item) { return item !== ''; });
            }

            if (contratosConsulta.length === 0 && me.contrato) {
                contratosConsulta = [me.contrato];
            }

            if (contratosConsulta.length === 0) {
                me.pedidosObsequios = [];
                return;
            }

            me.loading = true;

            try {
                var solicitudes = contratosConsulta.map(function(contratoItem) {
                    return me.$http.get(me.$server_url + 'obtener_pedidos_obsequios_por_contrato', {
                        params: { contrato: contratoItem }
                    });
                });

                var respuestas = await Promise.all(solicitudes);
                var pedidosUnificados = [];
                var idsVistos = {};

                respuestas.forEach(function(respuesta) {
                    if (respuesta && respuesta.data && respuesta.data.status === 200 && respuesta.data.data && Array.isArray(respuesta.data.data)) {
                        respuesta.data.data.forEach(function(item) {
                            if (!idsVistos[item.id]) {
                                idsVistos[item.id] = true;
                                pedidosUnificados.push(item);
                            }
                        });
                    }
                });

                pedidosUnificados.sort(function(a, b) {
                    return (b.id || 0) - (a.id || 0);
                });

                me.loading = false;
                me.pedidosObsequios = pedidosUnificados;
            } catch (error) {
                me.loading = false;
                console.error('Error al obtener pedidos obsequios:', error);
                me.$vs.notify({
                    text: 'Error al cargar pedidos de obsequios',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-circle'
                });
                me.pedidosObsequios = [];
            }
        },

        getEstadoColor(estado) {
            const colores = {
                0: 'dark',      // abierto
                1: 'success',   // cerrado
                2: 'danger',    // rechazado
                3: 'primary',   // enviado
                4: 'success',   // aprobado gerencia
                5: 'success',   // aprobado facturador admin
                6: 'warning',   // aprobado/pendiente
                7: 'primary',   // preaprobado
                8: 'success',   // creado como obsequio
                9: '#d63ec2'    // creado como obsequio
            };
            return colores[estado] || 'dark';
        },

        // Mismos estados que getEstadoColor, en hexadecimal (para el diseño de tarjetas)
        getEstadoHex(estado) {
            const colores = {
                0: '#6b7280',   // abierto
                1: '#28c76f',   // cerrado
                2: '#ea5455',   // rechazado
                3: '#7367f0',   // enviado
                4: '#28c76f',   // aprobado gerencia
                5: '#28c76f',   // aprobado facturador admin
                6: '#ff9f43',   // aprobado/pendiente
                7: '#7367f0',   // preaprobado
                8: '#28c76f',   // obsequio
                9: '#d63ec2'    // facturación completa
            };
            return colores[estado] || '#6b7280';
        },

        getEstadoTexto(estado) {
            const textos = {
                0: 'Abierto',
                1: 'Cerrado',
                2: 'Rechazado',
                3: 'Enviado',
                4: 'Aprobado Gerencia',
                5: 'Aprobado Facturador',
                6: 'Aprobado / Pendiente', // con espacios para que pueda partirse en dos líneas
                7: 'Preaprobado',
                8: 'Obsequio',
                9: 'Facturación Completa'
            };
            return textos[estado] || 'Desconocido';
        },

        formatearFecha(fecha) {
            if (!fecha) return 'N/A';
            const date = new Date(fecha);
            return date.toLocaleDateString('es-EC', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        },

        // Primero se elige el sistema (Perseo / Contifico); el documento es el acta del pedido, sin elegir tipo
        abrirModalVenta(pedido) {
            console.log('Abriendo selector de sistema para pedido de obsequios:', pedido);
            // OJO: el pedido NO se asigna a pedidoObsequioSeleccionado todavía. Los modales cargan libros y descuento en un
            // watcher de `pedidoObsequio` que solo actúa con el modal ya visible; el pedido y la apertura deben ocurrir juntos.
            this.pedidoPendienteSistema = pedido;
            this.popupSelectorSistema = true;
        },

        elegirSistema(sistema) {
            this.sistemaObsequio = sistema;
            this.popupSelectorSistema = false;
            this.pedidoObsequioSeleccionado = this.pedidoPendienteSistema;
            this.pedidoPendienteSistema = null;
            if (sistema === 'contifico') {
                this.popupObsequiosContifico = true;
            } else {
                this.popupObsequiosPerseo = true;
            }
        },

        cerrarModalObsequio() {
            this.popupObsequiosPerseo = false;
            this.popupObsequiosContifico = false;
            this.popupSelectorSistema = false;
            this.pedidoPendienteSistema = null;
            this.pedidoObsequioSeleccionado = null;
        },

        handleVentaObsequioGenerada(ventaData) {
            console.log('Venta de obsequio generada:', ventaData);

            const esContifico = this.sistemaObsequio === 'contifico';
            this.$vs.notify({
                title: '✅ Transacción Generada',
                text: esContifico
                    ? 'El acta se guardó. Envíela a Contifico desde Pre-facturas o Ventas (como Egreso o Proforma/Pre-factura).'
                    : 'La transacción de obsequios se generó exitosamente en Perseo',
                color: 'success',
                iconPack: 'feather',
                icon: 'icon-check-circle',
                position: 'top-center',
                time: esContifico ? 8000 : 4000
            });

            // Cerrar modal
            this.cerrarModalObsequio();

            // Recargar lista de pedidos de obsequios
            this.obtenerPedidosObsequios();

            // Emitir evento al padre para que actualice otros componentes si es necesario
            this.$emit('venta-obsequio-generada', ventaData);
        },

        verTodosPedidosObsequios() {
            let me = this;

            // Guardar el pedido original en el store para que esté disponible en librosObsequios.vue
            me.$store.dispatch('setPedido', {});
            me.$store.dispatch('setPedido', me.pedidoOriginal);

            // Abrir el popup con el componente librosObsequios
            me.popupLibrosObsequiosFull = true;

            // Notificar al usuario
            me.$vs.notify({
                title: 'Abriendo Gestión de Libros Obsequios',
                text: 'Visualizando todos los pedidos de Libros Hijos Docentes/Obsequios',
                color: 'primary',
                iconPack: 'feather',
                icon: 'icon-list',
                position: 'top-right'
            });
        },

        aprobarPedido(pedido) {
            let me = this;

            me.$vs.dialog({
                type: 'confirm',
                color: 'success',
                title: 'Aprobar Pedido de Libros Obsequios',
                text: `¿Estás seguro de aprobar el pedido #${pedido.id}? No se generará venta, solo se cambiará el estado de aprobación según tu rol.`,
                accept: () => {
                    me.ejecutarAprobacion(pedido);
                },
                acceptText: 'Sí, aprobar',
                cancelText: 'Cancelar'
            });
        },

        ejecutarAprobacion(pedido) {
            let me = this;

            let formData = new FormData();
            formData.append('id', pedido.id);
            formData.append('observacion_asesor', 'Aprobado desde listado de ventas');
            formData.append('user_created_name', me.usuario.nombres + ' ' + me.usuario.apellidos);
            formData.append('user_created', me.usuario.idusuario);

            me.$vs.loading();
            me.$http.post(me.$server_url + 'AprobarLibrosObsequiosSoloEstado', formData)
                .then(function (res) {
                    me.$vs.loading.close();
                    if (res.data.status == 0) {
                        me.$vs.notify({
                            text: res.data.message,
                            color: 'warning',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        });
                        return;
                    }

                    let mensaje = res.data.message || 'Pedido aprobado correctamente';
                    if (res.data.tipo_aprobacion) {
                        mensaje = `Pedido aprobado correctamente como ${res.data.tipo_aprobacion}`;
                    }

                    me.$vs.notify({
                        text: mensaje,
                        color: 'success',
                        iconPack: 'feather',
                        icon: 'icon-check'
                    });

                    // Recargar lista
                    me.obtenerPedidosObsequios();
                })
                .catch(function (error) {
                    me.$vs.loading.close();
                    me.$vs.notify({
                        text: 'Error al aprobar el pedido',
                        color: 'danger',
                        iconPack: 'feather',
                        icon: 'icon-x'
                    });
                });
        },

        rechazarPedido(pedido) {
            let me = this;

            me.$vs.dialog({
                type: 'confirm',
                color: 'danger',
                title: 'Rechazar Pedido de Libros Obsequios',
                text: `¿Estás seguro de rechazar el pedido #${pedido.id}? Esta acción cambiará el estado del pedido a rechazado.`,
                accept: () => {
                    me.ejecutarRechazo(pedido);
                },
                acceptText: 'Sí, rechazar',
                cancelText: 'Cancelar'
            });
        },

        ejecutarRechazo(pedido) {
            let me = this;

            let formData = new FormData();
            formData.append('id', pedido.id);
            formData.append('estado_libros_obsequios', 2);

            me.$vs.loading();
            me.$http.post(me.$server_url + 'changeEstadoPedidoLibrosObsequios', formData)
                .then(function (res) {
                    me.$vs.loading.close();
                    if (res.data.status == 0) {
                        me.$vs.notify({
                            text: res.data.message,
                            color: 'warning',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        });
                        return;
                    }

                    me.$vs.notify({
                        text: 'Pedido rechazado correctamente',
                        color: 'success',
                        iconPack: 'feather',
                        icon: 'icon-check'
                    });

                    // Recargar lista
                    me.obtenerPedidosObsequios();
                })
                .catch(function (error) {
                    me.$vs.loading.close();
                    me.$vs.notify({
                        text: 'Error al rechazar el pedido',
                        color: 'danger',
                        iconPack: 'feather',
                        icon: 'icon-x'
                    });
                });
        }
    }
}
</script>

<style scoped>
.listado-pedidos-obsequios {
    padding: 20px 0;
}

.loading-spinner {
    display: flex;
    justify-content: center;
    align-items: center;
}

.spinner {
    border: 3px solid rgba(0, 0, 0, 0.1);
    border-left-color: #4CAF50;
    border-radius: 50%;
    width: 40px;
    height: 40px;
    animation: spin 1s linear infinite;
}

@keyframes spin {
    to { transform: rotate(360deg); }
}

/* ============================================================
   Libros Docentes / Obsequios: filas tipo tarjeta
   ============================================================ */

/* Sin pedidos */
.po-vacio {
    text-align: center;
    padding: 44px 20px;
    border: 2px dashed #dfe3ee;
    border-radius: 14px;
    background: #fafbfe;
}
.po-vacio-icono {
    width: 64px;
    height: 64px;
    margin: 0 auto 12px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #eeeafd;
    color: #7367f0;
    font-size: 26px;
}
.po-vacio h4 { margin: 0 0 4px; color: #4b5266; font-weight: 700; }
.po-vacio p { margin: 0; color: #8a91a5; font-size: 13px; }

/* Encabezado de la tabla */
.po-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    width: 100%;
    padding: 4px 2px 10px;
}
.po-header-titulo { display: flex; align-items: center; gap: 12px; }
.po-header-icono {
    width: 40px;
    height: 40px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, #7367f0, #9e95f5);
    color: #fff;
    font-size: 17px;
    box-shadow: 0 4px 10px rgba(115, 103, 240, .35);
}
.po-header-texto { font-size: 16px; font-weight: 800; color: #2c3e50; line-height: 1.2; }
.po-header-sub { font-size: 12px; color: #8a91a5; }
.po-contador {
    padding: 5px 14px;
    border-radius: 999px;
    background: #e8f8f0;
    color: #1f9d57;
    font-size: 12px;
    font-weight: 600;
}
.po-contador b { font-size: 14px; }

/* Tabla */
.po-tabla >>> .vs-table--tbody-table {
    border-collapse: separate;
    border-spacing: 0 10px;
}
.po-tabla >>> .vs-table--thead th,
.po-tabla >>> .vs-table--thead .vs-table--thead-th {
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: .06em;
    color: #8a91a5;
}
.po-tabla >>> .vs-table--tbody-table tbody tr {
    box-shadow: none;
    background: transparent;
}
.po-tabla >>> .vs-table--tbody-table tbody tr td {
    background: #ffffff;
    border-top: 1px solid #e8eaf1;
    border-bottom: 1px solid #e8eaf1;
    padding: 14px 12px;
    vertical-align: middle;
}
.po-tabla >>> .vs-table--tbody-table tbody tr td:first-child {
    border-left: 4px solid var(--po-c, #7367f0);
    border-top-left-radius: 12px;
    border-bottom-left-radius: 12px;
}
.po-tabla >>> .vs-table--tbody-table tbody tr td:last-child {
    border-right: 1px solid #e8eaf1;
    border-top-right-radius: 12px;
    border-bottom-right-radius: 12px;
}
.po-tabla >>> .vs-table--tbody-table tbody tr:hover td {
    background: #fafaff;
}

/* ID */
.po-id {
    display: inline-block;
    padding: 3px 10px;
    border-radius: 8px;
    background: #eeeafd;
    color: #5b3cc4;
    font-family: Consolas, Menlo, monospace;
    font-size: 13px;
    font-weight: 800;
}

/* Institución */
.po-inst { max-width: 320px; }
.po-inst-nombre { margin: 0; font-weight: 700; font-size: 13.5px; color: #2c3e50; line-height: 1.3; }
.po-inst-ciudad { margin: 3px 0 0; font-size: 11.5px; color: #8a91a5; }
.po-inst-ciudad i { color: #a3a9bd; margin-right: 3px; }

/* Unidades */
.po-unidades { display: flex; align-items: baseline; gap: 5px; }
.po-unidades-num { font-size: 20px; font-weight: 800; color: #5b3cc4; font-variant-numeric: tabular-nums; }
.po-unidades-txt { font-size: 11px; color: #8a91a5; text-transform: uppercase; letter-spacing: .04em; }

/* Píldoras */
.po-pill {
    display: inline-block;
    padding: 3px 11px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
}
.po-pill-verde { background: #e0f8ea; color: #1f9d57; }
.po-pill-naranja { background: #fff1e0; color: #d97706; }

/* Estado */
/* Estado: texto en hasta dos líneas (p. ej. «Facturación / Completa», «Aprobado / Facturador») */
.po-estado {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    max-width: 112px;
    padding: 5px 11px;
    border-radius: 14px;
    font-size: 11.5px;
    font-weight: 700;
    line-height: 1.2;
    color: var(--c);
    background: #fff;
    border: 1px solid var(--c);
}
.po-estado i { font-size: 7px; flex: 0 0 auto; }

/* Creador */
.po-creador { max-width: 130px; }
.po-creador-nombre { margin: 0; font-size: 12.5px; font-weight: 600; color: #2c3e50; line-height: 1.25; }
.po-creador-tipo { margin: 1px 0 0; font-size: 11px; color: #8a91a5; }

/* Fecha: puede partirse en dos líneas */
.po-fecha { display: block; max-width: 96px; font-size: 12px; color: #4b5266; line-height: 1.3; }
.po-fecha i { color: #a3a9bd; margin-right: 4px; }

/* Acciones */
.po-acciones {
    display: flex;
    flex-direction: column;
    gap: 7px;
    min-width: 120px;
}
.po-btn {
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
.po-btn-texto { text-align: left; line-height: 1.2; }
.po-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 10px rgba(34, 41, 47, .14); }
.po-btn:active { transform: translateY(0); }
.po-btn-aprobar  { background: linear-gradient(135deg, #3ad18a, #1f9d57); color: #fff; }
.po-btn-rechazar { background: #fff; color: #d12e2e; border-color: #f3c0c0; }
.po-btn-rechazar:hover { background: #fde8e8; }
.po-btn-generar  { background: linear-gradient(135deg, #8b80f5, #6153e0); color: #fff; }
</style>

<style>
/* Estilos globales para el popup de libros obsequios - Solo cuando está activo */
.popup-libros-obsequios-full.con--active .vs-popup {
    z-index: 50000 !important;
}

.popup-libros-obsequios-full.con--active .vs-popup--background {
    background: rgba(0, 0, 0, 0.7) !important;
    z-index: 50000 !important;
}

.popup-libros-obsequios-full.con--active .vs-popup--content {
    z-index: 50001 !important;
    background: #fff !important;
}

/* Asegurar que los botones y elementos dentro del popup sean clickeables */
.popup-libros-obsequios-full .vx-card,
.popup-libros-obsequios-full vs-button,
.popup-libros-obsequios-full button,
.popup-libros-obsequios-full .vs-table,
.popup-libros-obsequios-full vs-radio,
.popup-libros-obsequios-full vs-chip {
    position: relative;
    z-index: auto;
    pointer-events: auto;
}

/* Asegurar que los botones de la tabla principal sean clickeables */
.listado-pedidos-obsequios vs-button,
.listado-pedidos-obsequios button {
    position: relative;
    z-index: 10;
    pointer-events: auto;
}

/* Z-index para diálogos de confirmación - Por encima del popup principal */
.vs-dialog {
    z-index: 52000 !important;
}

.vs-dialog-dark {
    z-index: 51999 !important;
}
</style>
