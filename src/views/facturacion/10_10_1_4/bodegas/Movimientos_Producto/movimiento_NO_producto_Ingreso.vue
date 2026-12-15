<template>
<div class="mvi">
    <!-- DATOS DEL MOVIMIENTO -->
    <vx-card class="mb-4">
        <template slot="header">
            <h4>Datos del movimiento</h4>
        </template>
        <div class="mvi-grid">
            <div>
                <label class="mvi-label">Proveedor</label>
                <v-select :options="Proveedores" :reduce="Proveedores => Proveedores.prov_codigo" label="prov_nombre" class="w-full" placeholder="--Seleccione--" v-model="idmovimiento.prov_codigo" />
            </div>
            <div>
                <label class="mvi-label">Tipo de movimiento</label>
                <div class="mvi-tipo" :class="{ 'mvi-tipo-bloqueado': deshabilitarRadio }">
                    <label class="mvi-tipo-op mvi-tipo-ing" :class="{ 'mvi-tipo-activo': tipoIngreso == 0 }">
                        <input type="radio" value="0" v-model="tipoIngreso" :disabled="deshabilitarRadio" />
                        <i class="fas fa-arrow-circle-down"></i> Ingreso
                    </label>
                    <label class="mvi-tipo-op mvi-tipo-egr" :class="{ 'mvi-tipo-activo': tipoIngreso == 1 }">
                        <input type="radio" value="1" v-model="tipoIngreso" :disabled="deshabilitarRadio" />
                        <i class="fas fa-arrow-circle-up"></i> Egreso
                    </label>
                </div>
            </div>
        </div>

        <div class="mt-3">
            <label class="mvi-label">Detalle</label>
            <vs-textarea v-model="idmovimiento.observacion" rows="3" placeholder="Ingrese un detalle" class="w-full" />
        </div>

        <div class="mvi-nota" :class="tipoIngreso == 0 ? 'mvi-nota-ing' : 'mvi-nota-egr'">
            <i class="fas fa-info-circle"></i>
            <span v-if="tipoIngreso == 0">Las cantidades que se ingresen <b>aumentarán</b> el stock del/los producto(s).</span>
            <span v-else>Las cantidades que se ingresen <b>disminuirán</b> el stock del/los producto(s).</span>
        </div>

        <div class="mvi-acciones">
            <vs-button :color="btn_propiedades.btn_color" @click="f_guardar_movimiento()"> {{ btn_propiedades.btn_txt }} </vs-button>
        </div>
    </vx-card>

    <template v-if="CompletoIngreso">
        <!-- BUSQUEDA Y SELECCION DE PRODUCTOS -->
        <vx-card class="mb-4">
            <template slot="header">
                <h4>
                    <feather-icon icon="BookOpenIcon" size="14" class="inline mr-2"></feather-icon>
                    Productos del movimiento
                </h4>
            </template>

            <div class="mvi-buscar">
                <v-select class="mvi-buscar-select" placeholder="--Buscar y seleccionar productos--" multiple :closeOnSelect="false" v-model="pro_codigo" label="nombreCompleto" :options="productosDisponibles" :reduce="(productosDisponibles) => productosDisponibles.pro_codigo" :dir="$vs.rtl ? 'rtl' : 'ltr'" />
                <vs-button @click="AgregarItemsTabla();" color="success" icon-pack="feather" icon="icon-plus">Agregar a la tabla</vs-button>
            </div>

            <!-- Barra de la tabla -->
            <div class="mvi-toolbar">
                <span class="mvi-resumen">
                    <b>{{ resumenMov.productos }}</b> {{ resumenMov.productos === 1 ? 'producto' : 'productos' }}
                    <span class="mvi-punto">·</span>
                    <b>{{ resumenMov.unidades }}</b> {{ resumenMov.unidades === 1 ? 'unidad' : 'unidades' }}
                    <template v-if="tipoIngreso == 0 && contificoActivo">
                        <span class="mvi-punto">·</span>
                        Total estimado <b class="mvi-total-chip">$ {{ resumenMov.total.toFixed(2) }}</b>
                    </template>
                </span>
                <input v-model="filtroTabla" class="mvi-filtro" type="text" placeholder="Filtrar productos..." autocomplete="off" />
            </div>

            <div class="mvi-tabla-wrap">
                <table class="mvi-tabla">
                    <thead>
                        <tr>
                            <th class="mvi-c" style="width: 36px;">#</th>
                            <th style="min-width: 260px;">Producto</th>
                            <th class="mvi-c">Stock general</th>
                            <th class="mvi-c">Stock actual</th>
                            <th class="mvi-c">Cantidad</th>
                            <th class="mvi-c">Stock proyectado</th>
                            <th v-if="tipoIngreso == 0 && contificoActivo" class="mvi-c">Precio</th>
                            <th v-if="tipoIngreso == 0" class="mvi-c">Subtotal</th>
                            <th class="mvi-c" style="width: 70px;"></th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-if="DatosAcumuladosStockMasivo.length === 0">
                            <td :colspan="tipoIngreso == 0 ? 9 : 7" class="mvi-vacio">
                                <i class="feather icon-package"></i>
                                <div>Aún no se ha agregado ningún producto</div>
                                <small>Búsquelos arriba y use "Agregar a la tabla"</small>
                            </td>
                        </tr>
                        <tr v-for="(tr, k) in DatosAcumuladosStockMasivo" :key="tr.pro_codigo" v-show="filaVisible(tr)">
                            <td class="mvi-c"><span class="mvi-indice">{{ k + 1 }}</span></td>
                            <td>
                                <div class="mvi-nombre">{{ tr.pro_nombre }}</div>
                                <span class="mvi-codigo">{{ tr.pro_codigo }}</span>
                            </td>
                            <!-- Stock general (suma de todos los stocks) -->
                            <td class="mvi-c">
                                <div class="mvi-stock-par">
                                    <span class="mvi-dato">{{ tr.pro_reservar_anterior }}</span>
                                    <template v-if="tr.pro_reservar_nuevo > 0">
                                        <i class="fas fa-long-arrow-alt-right mvi-flecha"></i>
                                        <vx-tooltip v-if="tr.pro_reservar < 0" text="No se admiten valores negativos en el total." position="bottom" color="danger">
                                            <span class="mvi-chip mvi-chip-error">{{ tr.pro_reservar }}</span>
                                        </vx-tooltip>
                                        <span v-else class="mvi-chip" :class="tipoIngreso == 0 ? 'mvi-chip-ing' : 'mvi-chip-egr'">{{ tr.pro_reservar }}</span>
                                    </template>
                                </div>
                            </td>
                            <!-- Stock actual Calmed -->
                            <td class="mvi-c"><span class="mvi-dato">{{ tr.pro_stockCalmed_anterior }}</span></td>
                            <!-- Cantidad -->
                            <td class="mvi-c">
                                <vx-tooltip :text="tipoIngreso == 0 ? 'Stock a aumentar - Máx. 5 dígitos' : 'Stock a disminuir - Máx. 5 dígitos'" position="top" color="primary">
                                    <vs-input class="mvi-input-cant" placeholder="0" min="0" v-model="tr.pro_stockCalmed_nuevo" @blur="EstablecerDefaultVacio(tr, 'pro_stockCalmed_nuevo')" @input="actualizarProReservar(tr)" @keypress="validateInput($event, tr)" @paste="validatePaste" maxlength="5" />
                                </vx-tooltip>
                            </td>
                            <!-- Stock proyectado Calmed -->
                            <td class="mvi-c">
                                <template v-if="tr.pro_stockCalmed_nuevo > 0">
                                    <vx-tooltip v-if="tr.pro_stockCalmed < 0" text="No se admiten valores negativos." position="bottom" color="danger">
                                        <span class="mvi-chip mvi-chip-error"><i class="fas fa-exclamation-triangle"></i> {{ tr.pro_stockCalmed }}</span>
                                    </vx-tooltip>
                                    <span v-else class="mvi-chip" :class="tipoIngreso == 0 ? 'mvi-chip-ing' : 'mvi-chip-egr'">{{ tr.pro_stockCalmed }}</span>
                                </template>
                                <span v-else class="mvi-muted">—</span>
                            </td>
                            <!-- Precio (solo ingresos): sugerido desde pro_valor, editable. No se guarda en la BD -->
                            <td v-if="tipoIngreso == 0 && contificoActivo" class="mvi-c">
                                <span class="mvi-moneda"><i>$</i><input
                                    v-model="tr.precio_contifico"
                                    class="mvi-input-precio"
                                    :class="{ 'mvi-input-cero': !(Number(tr.precio_contifico) > 0) }"
                                    type="text"
                                    inputmode="decimal"
                                    placeholder="0.00"
                                    autocomplete="off"
                                    title="Precio unitario que se envía a Contifico (sugerido desde el valor del producto)"
                                    @keypress="soloPrecio($event)"
                                    @blur="tr.precio_contifico = normalizarPrecio(tr.precio_contifico)"
                                /></span>
                            </td>
                            <td v-if="tipoIngreso == 0" class="mvi-c">
                                <span v-if="tr.pro_reservar_nuevo > 0" class="mvi-subtotal">$ {{ subtotalFila(tr).toFixed(2) }}</span>
                                <span v-else class="mvi-muted">$ 0.00</span>
                            </td>
                            <td class="mvi-c">
                                <button type="button" class="mvi-icono-btn" title="Quitar de la tabla" @click="eliminarRegistroDB(tr)"><i class="feather icon-trash-2"></i></button>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </vx-card>

        <!-- FINALIZAR -->
        <vx-card v-if="DatosAcumuladosStockMasivo.length > 0" class="mb-4">
            <div class="mvi-final">
                <div class="mvi-aviso">
                    <i class="fas fa-exclamation-circle"></i>
                    <div>
                        Una vez de click en el botón "<b>{{ tipoIngreso == 0 ? 'Finalizar Ingreso No Operativo' : 'Finalizar Egreso No Operativo' }}</b>" no podrá volver a editar
                        y los stock's de los productos {{ tipoIngreso == 0 ? 'incrementarán' : 'disminuirán' }} las cantidades correspondientemente.
                    </div>
                </div>

                <!-- Enviar a Contifico (marcado: se crea el ING/EGR en Contifico al finalizar; desmarcado: queda pendiente y se envía desde la lista) -->
                <div v-if="contificoActivo" class="mov-contifico" :class="{ 'mov-contifico-off': !enviarContifico }">
                    <vs-checkbox v-model="enviarContifico" color="success">
                        <b>Enviar a Contifico</b>
                    </vs-checkbox>
                    <div class="mov-contifico-empresa">
                        <label>Empresa de Contifico <span v-if="enviarContifico" class="text-danger">*</span></label>
                        <v-select
                            :options="listaEmpresasContifico"
                            :reduce="empresa => empresa.id"
                            label="descripcion_corta"
                            :get-option-label="etiquetaEmpresa"
                            v-model="empresaContifico"
                            placeholder="Seleccione una empresa..."
                            class="w-full"
                        />
                    </div>
                    <small class="mov-contifico-texto">
                        <template v-if="enviarContifico">Al finalizar se crea el {{ tipoIngreso == 0 ? 'ingreso (ING)' : 'egreso (EGR)' }} en Contifico. Si falla, no se guarda nada.</template>
                        <template v-else>Solo se guardará en la plataforma. Podrá enviarlo a Contifico después desde la lista de movimientos{{ tipoIngreso == 0 ? ' (los precios se vuelven a mostrar para confirmarlos)' : '' }}.</template>
                    </small>
                    <small v-if="tipoIngreso == 1" class="mov-contifico-texto">Los egresos no llevan precio: Contifico los valora con el costo promedio del producto.</small>
                </div>

                <div v-if="contificoActivo && tipoIngreso == 0 && preciosEnCero > 0" class="mvi-alerta">
                    <i class="fas fa-exclamation-triangle"></i>
                    {{ preciosEnCero }} {{ preciosEnCero === 1 ? 'producto tiene' : 'productos tienen' }} precio 0. No es obligatorio, pero en Contifico se valoran a 0 y bajan el costo promedio del producto. Puede editar el precio en la tabla.
                </div>

                <div class="mvi-acciones">
                    <vs-button @click="guardarConStock()" type="relief">
                        {{ tipoIngreso == 0 ? 'Finalizar Ingreso No Operativo' : 'Finalizar Egreso No Operativo' }}
                    </vs-button>
                </div>
            </div>
        </vx-card>
    </template>

    <!-- Seccion popup de errroes -->
    <vs-popup class="informacionformhijodehijo" title="Stock's insuficientes" :active.sync="popupActivoErrorStock">
        <ErroresStock v-if="popupActivoErrorStock" :erroresStock_Lista="erroresStock_Lista" @change="changeHandleErrorStock" />
    </vs-popup>
    <!-- Productos que no existen en Contifico -->
    <VerificacionProductosContifico
        :visible.sync="popupVerificacionContifico"
        :documento="CompletoIngreso"
        :empresa="textoEmpresaContifico()"
        :verificacion="verificacionContifico"
    />
</div>
</template>

<script>
import Vue from "vue";
import axios from "axios";
import vSelect from "vue-select";
import { guardarPrecios, normalizarPrecio as normalizarPrecioFn } from "./preciosMovimiento";
import { consultarContificoActivo } from "@/mixins/ContificoActivoMixin";
const ErroresStock = () => import("@/views/facturacion/10_10_1_4/bodegas/Movimientos_Producto/Stocks_Insuficientes_Informacion_Movimiento.vue");
const VerificacionProductosContifico = () => import("@/views/facturacion/10_10_1_4/bodegas/Movimientos_Producto/VerificacionProductosContifico.vue");
export default {
    data() {
        return {
            Proveedores: [],
            productosDisponibles: [],
            ProductosOriginales: [],
            Productos: [],
            pro_codigo: [],
            DatosAcumuladosStockMasivo: [],
            MovimientoProducto: [],
            datosSeleccionadoLibros: [],
            tipoIngreso: 0,
            filtroTabla: '',
            // Casilla "Enviar a Contifico" y empresa de Contifico que recibe el movimiento
            // Contifico activo para el periodo del movimiento (configuracion_general); apagado = pantalla como antes de Contifico
            contificoActivo: false,
            enviarContifico: true,
            empresaContifico: null,
            listaEmpresasContifico: [],
            // Modal "Verificación de Productos en Contifico" (productos que no existen en Contifico)
            popupVerificacionContifico: false,
            verificacionContifico: null,
            deshabilitarRadio: false,
            popupActivoErrorStock: false,
            erroresStock_Lista: [],
        };
    },
    components: {
        "v-select": vSelect,
        ErroresStock,
        VerificacionProductosContifico,
    },
    props: {
        idmovimiento: {
            type: Object,
            default: function () {
                return {}
            }
        },
        CompletoIngreso: {
            type: String,
            default: '',
        },
        btn_propiedades: Object,
    },
    computed: {
        // Productos con cantidad, unidades y total estimado (cantidad x precio; el precio solo aplica a ingresos)
        resumenMov() {
            let productos = 0, unidades = 0, total = 0;
            this.DatosAcumuladosStockMasivo.forEach(tr => {
                productos++;
                const cant = Number(tr.pro_reservar_nuevo) || 0;
                unidades += cant;
                total += cant * normalizarPrecioFn(tr.precio_contifico);
            });
            return { productos, unidades, total };
        },
        // Productos con cantidad pero precio 0 (aviso: Contifico los valora a 0)
        preciosEnCero() {
            return this.DatosAcumuladosStockMasivo.filter(tr => (Number(tr.pro_reservar_nuevo) || 0) > 0 && !(normalizarPrecioFn(tr.precio_contifico) > 0)).length;
        },
    },
    mounted() {
        consultarContificoActivo(this.$http, this.$server_url, localStorage.getItem("periodo_id")).then(activo => { this.contificoActivo = activo; });
        this.cargarEmpresasContifico();
        this.btn_propiedades.accion_guardar == 2 ? this.deshabilitarRadio = true : this.deshabilitarRadio = false;
        // console.log(this.idmovimiento, "yeeeeeeeeeeeee");
        if (this.idmovimiento.fmp_estado == 0) {
            this.tipoIngreso = 0;
        } else if (this.idmovimiento.fmp_estado == 2) {
            this.tipoIngreso = 1;
        }
        this.getProveedores();
        this.getProductosParaStocks();
        if (this.btn_propiedades.accion_guardar === 2) {
            console.log("editando")
        }
    },
    methods: {
        // Solo caracteres de un número decimal en el campo de precio
        soloPrecio(event) {
            const c = event.which ? event.which : event.keyCode;
            const ok = (c >= 48 && c <= 57) || c === 46 || c === 44;
            if (!ok) { event.preventDefault(); }
        },
        normalizarPrecio(v) {
            return normalizarPrecioFn(v);
        },
        subtotalFila(tr) {
            return normalizarPrecioFn(tr.precio_contifico) * (Number(tr.pro_reservar_nuevo) || 0);
        },
        // Filtra la tabla por código o nombre
        filaVisible(tr) {
            const t = (this.filtroTabla || '').toLowerCase().trim();
            if (!t) return true;
            return (tr.pro_codigo || '').toLowerCase().includes(t) || (tr.pro_nombre || '').toLowerCase().includes(t);
        },
        getProveedores() {
            this.$vs.loading();
            this.$http.get(this.$server_url + 'Get_provedor')
                .then(res => {
                    this.Proveedores = res.data;
                })
                .catch(err => {
                    console.log(err)
                })
                .finally(() => {
                    // this.$vs.loading.close();
                });
        },
        getProductosParaStocks() {
            let me = this;
            me.$vs.loading();
            this.$http.get(this.$server_url + 'GetProductosSoloStocks')
                .then(res => {
                    // Guardar los productos originales
                    this.ProductosOriginales = res.data;
                    // Agregar una nueva propiedad `nombreCompleto` a cada producto
                    this.Productos = res.data.map(producto => ({
                        ...producto,
                        nombreCompleto: `${producto.pro_nombre} - (${producto.pro_codigo})`
                    }));
                    this.actualizarProductosDisponibles(); // Inicializar opciones en el select
                    me.$vs.loading.close();
                })
                .catch(err => {
                    console.log(err);
                    me.$vs.loading.close();
                });
        },
        actualizarProductosDisponibles() {
            let me = this;
            // Filtrar productos que no están en la tabla
            this.productosDisponibles = this.Productos.filter(
                prod => !this.DatosAcumuladosStockMasivo.some(
                    p => p.pro_codigo === prod.pro_codigo
                )
            );
        },
        eliminarRegistroDB(tr) {
            let me = this;
            // Eliminar el producto de la tabla
            this.DatosAcumuladosStockMasivo = this.DatosAcumuladosStockMasivo.filter(
                item => item.pro_codigo !== tr.pro_codigo
            );
            me.$vs.notify({
                text: 'Producto quitado de la tabla con éxito',
                color: 'warning',
                iconPack: 'feather',
                icon: 'icon-check',
            });
            // Actualizar los productos disponibles para incluir el producto eliminado
            this.actualizarProductosDisponibles();
        },
        AgregarItemsTabla() {
            let me = this;
            // Obtener productos seleccionados
            const productosSeleccionados = me.Productos.filter(prod =>
                me.pro_codigo.includes(prod.pro_codigo)
            );
            // console.log(productosSeleccionados, "pordutosss");
            if (productosSeleccionados.length == 0) {
                me.$vs.notify({
                    title: "Alerta",
                    text: "No se ha seleccionado ningún producto para añadir a la tabla.",
                    color: "danger",
                    position: "top-center",
                });
                return;
            }
            // Agregar productos seleccionados a la tabla
            productosSeleccionados.forEach(producto => {
                // Verificar si el producto ya está en la tabla
                if (!me.DatosAcumuladosStockMasivo.some(p => p.pro_codigo === producto.pro_codigo)) {
                    // Buscar los valores originales del producto en ProductosOriginales
                    let productoOriginal = me.ProductosOriginales.find(p => p.pro_codigo === producto.pro_codigo);
                    // console.log(productoOriginal, "porddddddd");
                    if (productoOriginal) {
                        // Sumar los valores de los campos pro_stock, pro_stockCalmed, pro_deposito y pro_depositoCalmed
                        let suma = (productoOriginal.pro_stock || 0) + (productoOriginal.pro_stockCalmed || 0) +
                            (productoOriginal.pro_deposito || 0) + (productoOriginal.pro_depositoCalmed || 0);
                        // Obtener el valor de pro_reservar si existe en el producto
                        let pro_reservar_anterior = producto.pro_reservar || 0; // Asigna 0 si no existe pro_reservar
                        let pro_stock_anterior = producto.pro_stock || 0; // Asigna 0 si no existe pro_stock
                        let pro_stockCalmed_anterior = producto.pro_stockCalmed || 0; // Asigna 0 si no existe pro_stockCalmed
                        let pro_deposito_anterior = producto.pro_deposito || 0; // Asigna 0 si no existe pro_deposito
                        let pro_depositoCalmed_anterior = producto.pro_depositoCalmed || 0; // Asigna 0 si no existe pro_depositoCalmed
                        // Agregar el producto con la suma calculada
                        me.DatosAcumuladosStockMasivo.push({
                            ...productoOriginal, // Se usa el valor original sin modificación
                            // Precio unitario para Contifico (solo ingresos): sugerido desde pro_valor, editable. No se guarda en la BD.
                            precio_contifico: Number(productoOriginal.pro_valor) > 0 ? Number(productoOriginal.pro_valor) : 0,
                            valornuevosumado: suma,
                            calculoaplicara_pro_reservar: 0,
                            pro_reservar_nuevo: 0,
                            pro_stock_nuevo: 0,
                            pro_stockCalmed_nuevo: 0,
                            pro_deposito_nuevo: 0,
                            pro_depositoCalmed_nuevo: 0,
                            pro_reservar_anterior: pro_reservar_anterior,
                            pro_stock_anterior: pro_stock_anterior,
                            pro_stockCalmed_anterior: pro_stockCalmed_anterior,
                            pro_deposito_anterior: pro_deposito_anterior,
                            pro_depositoCalmed_anterior: pro_depositoCalmed_anterior
                        });
                        console.log(me.DatosAcumuladosStockMasivo, "dataj");
                    }
                }
                // console.log(me.DatosAcumuladosStockMasivo, "data nuewwwwww");
            });
            // Limpiar selección después de agregar y actualizar productos disponibles
            me.pro_codigo = []; // Limpiar v-model del select
            me.actualizarProductosDisponibles();
        },
        EstablecerDefaultVacio(tr, field) {
            if (!tr[field] || tr[field] === '') {
                tr[field] = 0; // Asignar valor 0 si está vacío
            }
        },
        actualizarProReservar(tr) {
            let suma4stocks = (Number(tr.pro_stock_nuevo) || 0) +
                (Number(tr.pro_stockCalmed_nuevo) || 0) +
                (Number(tr.pro_deposito_nuevo) || 0) +
                (Number(tr.pro_depositoCalmed_nuevo) || 0);

            if (this.tipoIngreso == 0) {
                // Si tipoIngreso es 0, se suma
                tr.pro_reservar_nuevo = suma4stocks;
                tr.pro_reservar = parseInt(tr.pro_reservar_anterior) + parseInt(suma4stocks);
                tr.pro_stock = tr.pro_stock_nuevo ? parseInt(tr.pro_stock_anterior) + parseInt(tr.pro_stock_nuevo) : parseInt(tr.pro_stock_anterior);
                tr.pro_stockCalmed = tr.pro_stockCalmed_nuevo ? parseInt(tr.pro_stockCalmed_anterior) + parseInt(tr.pro_stockCalmed_nuevo) : parseInt(tr.pro_stockCalmed_anterior);
                tr.pro_deposito = tr.pro_deposito_nuevo ? parseInt(tr.pro_deposito_anterior) + parseInt(tr.pro_deposito_nuevo) : parseInt(tr.pro_deposito_anterior);
                tr.pro_depositoCalmed = tr.pro_depositoCalmed_nuevo ? parseInt(tr.pro_depositoCalmed_anterior) + parseInt(tr.pro_depositoCalmed_nuevo) : parseInt(tr.pro_depositoCalmed_anterior);
            } else if (this.tipoIngreso == 1) {
                // Si tipoIngreso es 1, se resta
                tr.pro_reservar_nuevo = suma4stocks;
                tr.pro_reservar = parseInt(tr.pro_reservar_anterior) - parseInt(suma4stocks);
                tr.pro_stock = tr.pro_stock_nuevo ? parseInt(tr.pro_stock_anterior) - parseInt(tr.pro_stock_nuevo) : parseInt(tr.pro_stock_anterior);
                tr.pro_stockCalmed = tr.pro_stockCalmed_nuevo ? parseInt(tr.pro_stockCalmed_anterior) - parseInt(tr.pro_stockCalmed_nuevo) : parseInt(tr.pro_stockCalmed_anterior);
                tr.pro_deposito = tr.pro_deposito_nuevo ? parseInt(tr.pro_deposito_anterior) - parseInt(tr.pro_deposito_nuevo) : parseInt(tr.pro_deposito_anterior);
                tr.pro_depositoCalmed = tr.pro_depositoCalmed_nuevo ? parseInt(tr.pro_depositoCalmed_anterior) - parseInt(tr.pro_depositoCalmed_nuevo) : parseInt(tr.pro_depositoCalmed_anterior);
            }
        },
        validateInput(event, tr) {
            const charCode = event.which ? event.which : event.keyCode;
            // Permitir solo números
            if (charCode < 48 || charCode > 57) {
                event.preventDefault();
            }
            // Obtener el valor actual del input
            const currentValue = event.target.value;
            // Obtener el valor potencial si el nuevo carácter es agregado
            const newValue = parseInt(currentValue + String.fromCharCode(charCode));
        },
        validatePaste(event) {
            const clipboardData = event.clipboardData || window.clipboardData;
            const pastedText = clipboardData.getData('text/plain');

            // Filtrar solo los números del texto pegado
            const numbersOnly = pastedText.replace(/[^\d]/g, '');

            // Insertar el texto filtrado en la posición del cursor
            document.execCommand("insertText", false, numbersOnly);

            // Prevenir la acción de pegar por defecto
            event.preventDefault();
        },
        // Texto del select de empresa: "Grupocalmed 2026 - ID 4"
        etiquetaEmpresa(empresa) {
            return empresa.descripcion_corta + ' - ID ' + empresa.id;
        },
        // "Grupocalmed 2026 (ID: 4)" para el modal de verificación
        textoEmpresaContifico() {
            const empresa = this.listaEmpresasContifico.find(e => e.id === this.empresaContifico);
            return empresa ? empresa.descripcion_corta + ' (ID: ' + empresa.id + ')' : '';
        },
        // Mismas empresas que el modal de documentos de Contifico
        cargarEmpresasContifico() {
            this.$http.get(this.$server_url + 'empresa')
                .then(res => {
                    this.listaEmpresasContifico = (res.data || []).filter(empresa => ![2, 3].includes(empresa.id));
                });
        },
        guardarConStock() {
            let me = this;
            let datosParaGuardar = {};
            const usuariorespo = localStorage.getItem("usuario");
            const usuarioObjeto = JSON.parse(usuariorespo);
            // let periodo_id = localStorage.getItem('periodo_id');
            // console.log(me.DatosAcumuladosStockMasivo, "datos compeltos final");
            if (me.tipoIngreso == 0) {
                // Si me.tipoIngreso es 0, usar la estructura base
                datosParaGuardar = {
                    DatosAcumuladosStockMasivo: me.DatosAcumuladosStockMasivo,
                    tipoIngreso: me.tipoIngreso,
                    fmp_id: me.CompletoIngreso,
                    user_created: usuarioObjeto.idusuario,

                };
            } else if (me.tipoIngreso == 1) {
                // Si me.tipoIngreso es 1
                datosParaGuardar = {
                    DatosAcumuladosStockMasivo: me.DatosAcumuladosStockMasivo,
                    tipoIngreso: me.tipoIngreso,
                    fmp_id: me.CompletoIngreso,
                    user_created: usuarioObjeto.idusuario,
                };
            } else {
                console.log("tipoIngreso no controlado");
                return;
            }
            if (me.contificoActivo && me.enviarContifico && !me.empresaContifico) {
                me.$vs.notify({
                    text: 'Seleccione la empresa de Contifico o desmarque "Enviar a Contifico".',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle',
                    time: 6000,
                });
                return;
            }
            if (me.contificoActivo) {
                datosParaGuardar.enviar_contifico = !!me.enviarContifico;
                datosParaGuardar.contifico_empresa = me.empresaContifico;
            }
            // console.log(datosParaGuardar, "ffffffffffffffffffff");
            // return
            // Los precios (solo ING) viajan en cada producto como precio_contifico; se normalizan antes de enviar
            me.DatosAcumuladosStockMasivo.forEach(tr => { tr.precio_contifico = normalizarPrecioFn(tr.precio_contifico); });
            this.$vs.loading();
            this.$http.post(this.$server_url + 'guardarDatosMovimientosProducto_Stock', datosParaGuardar)
                .then(res => {
                    this.$vs.loading.close();
                    if (res.data.status == 0) {
                        me.$vs.notify({
                            text: res.data.message,
                            color: 'danger',
                            iconPack: 'feather',
                            icon: 'icon-x',
                            time: 7000,
                        })
                        me.$emit('change', {
                            verificacionemitsaveandedit: 1
                        });
                        return
                    } else if (res.data.status == 1) {
                        // ING guardado sin enviar a Contifico: se recuerdan SOLO en este navegador los precios capturados
                        if (me.contificoActivo && me.tipoIngreso == 0 && !me.enviarContifico) {
                            const mapa = {};
                            me.DatosAcumuladosStockMasivo.forEach(tr => {
                                if ((Number(tr.pro_reservar_nuevo) || 0) > 0) { mapa[tr.pro_codigo] = normalizarPrecioFn(tr.precio_contifico); }
                            });
                            guardarPrecios(me.CompletoIngreso, mapa);
                        }
                        me.$vs.notify({
                            text: res.data.message,
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-check',
                            time: 7000,
                        })
                        me.$emit('change', {
                            verificacionemitsaveandedit: 1
                        });
                    } else if (res.data.status == 4) {
                        // Error de Contifico: no se guardó nada, la pantalla queda abierta para corregir y reintentar
                        if (res.data.verificacion) {
                            // Productos que no existen / inactivos en Contifico: modal con el detalle
                            me.verificacionContifico = res.data.verificacion;
                            me.popupVerificacionContifico = true;
                        } else {
                            me.$vs.notify({
                                title: 'No se envió a Contifico',
                                text: res.data.message,
                                color: 'danger',
                                iconPack: 'feather',
                                icon: 'icon-x',
                                time: 15000,
                            })
                        }
                    } else if (res.data.status == 3) {
                        me.erroresStock_Lista = res.data;
                        me.popupActivoErrorStock = true;
                        // console.log('Capturo estado 3');
                    }

                })
                .catch(error => {
                    console.error('Error al guardar los datos:', error);
                    this.$vs.loading.close();
                    me.$vs.notify({
                        text: 'Error Interno, no puede guardar el Movimiento.',
                        color: 'danger',
                        iconPack: 'feather',
                        icon: 'icon-x',
                        time: 7000,
                    })
                    return
                });
        },
        f_guardar_movimiento() {
            // console.log("entra a guardar movimiento", this.idmovimiento, 'tipo ingreso ',this.tipoIngreso);
            this.$emit('f_guardar', {
                idmovimiento: this.idmovimiento,
                tipoIngreso: this.tipoIngreso
            });
            this.$emit('actualizarBtnPropiedades', {
                accion_guardar: 2, // Cambiar a modo editar
                btn_txt: 'Editar',
                btn_color: 'warning',
            });
            this.deshabilitarRadio = true;
        },
        changeHandleErrorStock(e) {
            let me = this;
            if (e.verificacionemitdeerrorlistado == 2) {
                me.popupActivoErrorStock = false;
                console.log("Emit recibido por cancelar.")
            } else if (e.verificacionemitdeerrorlistado == 1) {
                me.popupActivoErrorStock = false;
            }
        },
    },
};
</script>

<style scoped>
.table_pedidos {
    width: 100%;
    border-collapse: collapse;
}

.table_pedidos tr:hover {
    background-color: #f8f8f8 !important;
}

/* Estilos para contenedores de stock */
.stock-container, .calmed-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 5px;
    padding: 8px 4px;
    min-width: 110px;
}

.stock-item, .calmed-actual {
    display: flex;
    flex-direction: column;
    line-height: 1.1;
}

.label {
    font-size: 9px;
    text-transform: uppercase;
    color: #a0a0a0;
    font-weight: 600;
    margin-bottom: 2px;
}

.value-base {
    font-size: 14px;
    font-weight: 600;
    color: #4a4a4a;
}

.variation-badge {
    display: flex;
    align-items: center;
    justify-content: center;
    background: #f0f0f0;
    border-radius: 12px;
    padding: 2px 8px;
    font-size: 11px;
    font-weight: bold;
}

.projected {
    border-radius: 6px;
    padding: 4px 10px;
    border: 1px dashed #ddd;
    box-shadow: 0 2px 4px rgba(0,0,0,0.05);
}

.value-total {
    font-size: 16px;
    font-weight: 800;
}

/* Estilos específicos para Calmed */
.calmed-header {
    margin-bottom: 5px;
}

.calmed-input-section {
    width: 100%;
    max-width: 90px;
}

.custom-input-stock :deep(.vs-input--input) {
    text-align: center;
    font-weight: bold;
    border: 1.5px solid #dcdcdc !important;
}

.custom-input-stock :deep(.vs-input--input:focus) {
    border-color: rgba(var(--vs-primary), 1) !important;
}

.calmed-footer {
    margin-top: 3px;
}

.calmed-result {
    display: flex;
    flex-direction: column;
    align-items: center;
    line-height: 1;
}

.result-error {
    border: 2px solid #EA5455 !important;
    border-radius: 8px;
    padding: 4px 8px;
    background-color: #fff5f5;
    animation: pulse-danger 1.5s infinite alternate;
}

@keyframes pulse-danger {
    from { transform: scale(1); box-shadow: 0 0 5px rgba(234, 84, 85, 0.2); }
    to { transform: scale(1.02); box-shadow: 0 0 12px rgba(234, 84, 85, 0.5); }
}

/* Clases de utilidad */
.bg-light-success { background-color: #e8f9f0; border-color: #28C76F !important; }
.bg-light-warning { background-color: #fff9e6; border-color: #FF9F43 !important; }
.bg-light-danger { background-color: #fff1f1; border-color: #EA5455 !important; }
.text-success { color: #28C76F; }
.text-warning { color: #FF9F43; }
.text-danger { color: #EA5455; }
</style>

<style scoped>
.mov-contifico {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 8px 22px;
    max-width: 900px;
    margin: 0 auto 18px;
    padding: 12px 18px;
    border-radius: 12px;
    background: #f3fbf6;
    border: 1px solid #bfe8cf;
    border-left: 4px solid #28c76f;
    text-align: left;
}
.mov-contifico.mov-contifico-off {
    background: #fff7ec;
    border-color: #fadcb0;
    border-left-color: #ff9f43;
}
.mov-contifico-empresa { min-width: 280px; }
.mov-contifico-empresa label { display: block; margin-bottom: 4px; font-size: 12px; font-weight: 700; }
.mov-contifico-texto { flex-basis: 100%; font-size: 12px; color: #5a6178; text-align: center; }
</style>

<style scoped>
/* ============================================================
   Movimiento No Operativo (crear ingreso / egreso): diseño de tarjetas
   ============================================================ */
.mvi {
    --mvi-primario: #5b3cc4;
    --mvi-borde: #e8eaf1;
    --mvi-muted: #8a91a5;
    padding-bottom: 20px;
}
.mvi >>> .vx-card {
    border-radius: 14px;
    border: 1px solid var(--mvi-borde);
    box-shadow: 0 2px 10px rgba(34, 41, 47, .05);
}
.mvi >>> .vx-card .vx-card__header { padding-bottom: 6px; }
.mvi >>> .vx-card .vx-card__title h4 { font-size: 15px; font-weight: 800; color: #2c3e50; }
.mvi >>> .vx-card .vx-card__title h4::before {
    content: ''; display: inline-block; width: 4px; height: 16px; margin-right: 8px;
    border-radius: 3px; background: var(--mvi-primario); vertical-align: -2px;
}

.mvi-label { display: block; margin-bottom: 6px; font-size: 12px; font-weight: 700; color: #2c3e50; }
.mvi-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
@media (max-width: 800px) { .mvi-grid { grid-template-columns: 1fr; } }

/* Tipo de movimiento */
.mvi-tipo { display: flex; gap: 10px; }
.mvi-tipo-op {
    flex: 1; display: flex; align-items: center; justify-content: center; gap: 8px;
    padding: 9px 12px; border: 2px solid var(--mvi-borde); border-radius: 10px;
    font-weight: 700; font-size: 13px; color: #6b7280; cursor: pointer; background: #fff;
    transition: border-color .15s, background .15s, color .15s;
}
.mvi-tipo-op input { display: none; }
.mvi-tipo-ing.mvi-tipo-activo { border-color: #28c76f; background: #f1fbf5; color: #1f9d57; }
.mvi-tipo-egr.mvi-tipo-activo { border-color: #ff9f43; background: #fff7ec; color: #d97706; }
.mvi-tipo-bloqueado .mvi-tipo-op { cursor: not-allowed; opacity: .75; }

.mvi-nota { display: flex; align-items: center; gap: 8px; margin-top: 12px; padding: 9px 12px; border-radius: 10px; font-size: 12.5px; color: #2c3e50; }
.mvi-nota-ing { background: #f1fbf5; border: 1px solid #bfe8cf; }
.mvi-nota-ing i { color: #28c76f; }
.mvi-nota-egr { background: #fff7ec; border: 1px solid #fadcb0; }
.mvi-nota-egr i { color: #ff9f43; }
.mvi-acciones { display: flex; justify-content: center; margin-top: 14px; }

/* Búsqueda */
.mvi-buscar { display: flex; gap: 10px; align-items: flex-start; flex-wrap: wrap; margin-bottom: 12px; }
.mvi-buscar-select { flex: 1 1 420px; min-width: 260px; }

/* Barra de la tabla */
.mvi-toolbar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 10px; }
.mvi-resumen { font-size: 12.5px; color: #5a6178; }
.mvi-resumen b { color: var(--mvi-primario); }
.mvi-punto { margin: 0 6px; color: #c0c5d4; }
.mvi-total-chip { padding: 2px 10px; border-radius: 999px; background: #eeeafd; font-variant-numeric: tabular-nums; }
.mvi-filtro {
    width: 230px; height: 34px; padding: 0 12px; border: 1.5px solid #dcdfe8; border-radius: 9px; font-size: 12.5px;
}
.mvi-filtro:focus { outline: none; border-color: #7367f0; box-shadow: 0 0 0 3px rgba(115, 103, 240, .15); }

/* Tabla */
.mvi-tabla-wrap { overflow-x: auto; border: 1px solid var(--mvi-borde); border-radius: 12px; }
.mvi-tabla { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.mvi-tabla thead th {
    padding: 10px 8px; background: #f6f7fb; color: var(--mvi-muted);
    font-size: 10.5px; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; text-align: left; white-space: nowrap;
}
.mvi-tabla tbody td { padding: 9px 8px; border-top: 1px solid #eef0f6; vertical-align: middle; }
.mvi-tabla tbody tr:hover td { background: #fafaff; }
.mvi-c { text-align: center !important; }
.mvi-indice {
    display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px;
    border-radius: 50%; background: #eeeafd; color: var(--mvi-primario); font-size: 11px; font-weight: 800;
}
.mvi-nombre { font-weight: 700; color: #2c3e50; font-size: 13px; line-height: 1.25; }
.mvi-codigo {
    display: inline-block; margin-top: 3px; padding: 1px 8px; border-radius: 999px; background: #eeeafd;
    color: var(--mvi-primario); font-family: Consolas, Menlo, monospace; font-size: 11px; font-weight: 700;
}
.mvi-dato { font-weight: 700; color: #4a4a4a; font-variant-numeric: tabular-nums; }
.mvi-muted { color: #c0c5d4; }
.mvi-stock-par { display: inline-flex; align-items: center; gap: 6px; }
.mvi-flecha { color: #a3a9bd; font-size: 11px; }
.mvi-chip {
    display: inline-flex; align-items: center; gap: 4px; padding: 3px 10px; border-radius: 999px;
    font-size: 12px; font-weight: 800; font-variant-numeric: tabular-nums;
}
.mvi-chip-ing { background: #e0f8ea; color: #1f9d57; }
.mvi-chip-egr { background: #fff1e0; color: #d97706; }
.mvi-chip-error { background: #fde8e8; color: #d12e2e; }

.mvi-input-cant { width: 84px; margin: 0 auto; }
.mvi-input-cant >>> .vs-input--input { text-align: center; font-weight: 800; border: 1.5px solid #dcdcdc !important; }
.mvi-input-cant >>> .vs-input--input:focus { border-color: rgba(var(--vs-primary), 1) !important; }

.mvi-input-precio {
    width: 92px; height: 32px; padding: 0 8px; text-align: right;
    border: 1.5px solid #dcdfe8; border-radius: 8px; font-weight: 800; font-variant-numeric: tabular-nums;
}
.mvi-input-precio:focus { outline: none; border-color: #7367f0; box-shadow: 0 0 0 3px rgba(115, 103, 240, .15); }
.mvi-input-cero { border-color: #f3c58a; background: #fffaf2; }
.mvi-subtotal { font-weight: 800; color: #2c3e50; font-variant-numeric: tabular-nums; }

.mvi-icono-btn {
    width: 30px; height: 30px; border: 1px solid #f3c0c0; border-radius: 8px; background: #fff; color: #d12e2e; cursor: pointer;
    transition: background .15s;
}
.mvi-icono-btn:hover { background: #fde8e8; }
.mvi-vacio { padding: 26px; text-align: center; color: var(--mvi-muted); }
.mvi-vacio i { font-size: 28px; display: block; margin-bottom: 6px; }
.mvi-vacio small { display: block; margin-top: 2px; }

/* Finalizar */
.mvi-final { max-width: 940px; margin: 0 auto; }
.mvi-aviso {
    display: flex; align-items: flex-start; gap: 10px; margin-bottom: 14px; padding: 12px 14px; border-radius: 12px;
    background: #fff7e6; border: 1px solid #fadcb0; border-left: 4px solid #ff9f43; color: #7a4a05; font-size: 13px; line-height: 1.45;
}
.mvi-aviso i { color: #ff9f43; font-size: 18px; margin-top: 1px; }
.mvi-alerta {
    margin: 0 auto 14px; max-width: 900px; padding: 9px 14px; border-radius: 10px;
    background: #fff7e6; border: 1px solid #fadcb0; color: #b45309; font-size: 12.5px; line-height: 1.4;
}
.mvi-alerta i { margin-right: 6px; }
</style>

<style scoped>
/* Signo de dólar visual dentro del campo de precio (no afecta el valor) */
.mvi-moneda { position: relative; display: inline-block; }
.mvi-moneda i {
    position: absolute; left: 9px; top: 50%; transform: translateY(-50%);
    font-style: normal; font-weight: 800; color: #8a91a5; pointer-events: none;
}
.mvi-moneda .mvi-input-precio { padding-left: 20px; }
</style>
