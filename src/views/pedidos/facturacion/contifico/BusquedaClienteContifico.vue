<template>
    <vs-popup
        class="popup-busqueda"
        title="Buscar Cliente Contifico"
        :active.sync="popupBusqueda"
        @close="cerrarBusqueda"
    >
        <div v-if="popupBusqueda">
            <!-- Campo de búsqueda -->
            <vx-card class="mb-4">
                <template slot="header">
                    <h4>Buscar Cliente Contifico</h4>
                </template>

                <div class="flex gap-2">
                    <vs-input
                        ref="inputBusqueda"
                        v-model="busqueda.texto"
                        @keypress.enter="buscarClienteContifico"
                        class="flex-1"
                        placeholder="Cédula, RUC, razón social o nombre comercial (mínimo 3 caracteres)"
                    />
                    <vs-button color="primary" @click="buscarClienteContifico" :disabled="!validarLongitud()">
                        Buscar
                    </vs-button>
                </div>
                <small class="block mt-1" :class="validarLongitud() ? 'text-gray-500' : 'text-red-500'">
                    {{ obtenerMensajeValidacion() }}
                </small>
            </vx-card>

            <!-- Resultados de búsqueda -->
            <vx-card v-if="arrayClientes.length > 0" class="mb-4">
                <template slot="header">
                    <div class="flex justify-between items-center">
                        <h4>Resultados de Búsqueda</h4>
                        <vs-chip color="primary">{{ resultadosFiltrados.length }} de {{ total }}</vs-chip>
                    </div>
                </template>

                <div v-if="hayMas" class="mb-3 text-sm" style="color: #ff9f43;">
                    Se muestran los primeros {{ arrayClientes.length }} de {{ total }} resultados. Afine la búsqueda para ver otros.
                </div>

                <!-- Buscador interno -->
                <div class="mb-3">
                    <vs-input
                        v-model="filtroInterno"
                        placeholder="Filtrar resultados por nombre, identificación o email..."
                        class="w-full"
                        icon-pack="feather"
                        icon="icon-search"
                    />
                </div>

                <!-- Lista de resultados -->
                <div class="lista-resultados">
                    <div
                        v-for="cliente in resultadosFiltrados"
                        :key="cliente.id"
                        class="item-resultado"
                        @click="seleccionarCliente(cliente)"
                    >
                        <div class="item-contenido">
                            <div class="item-principal">
                                <feather-icon icon="UserIcon" size="18" class="icono-cliente"></feather-icon>
                                <div class="item-info">
                                    <div class="cliente-nombre">{{ cliente.razon_social }}</div>
                                    <div v-if="cliente.nombre_comercial && cliente.nombre_comercial !== cliente.razon_social" class="text-sm text-gray-600">
                                        {{ cliente.nombre_comercial }}
                                    </div>
                                    <div class="cliente-detalles">
                                        <span class="detalle-item">
                                            <feather-icon icon="CreditCardIcon" size="12" class="mr-1"></feather-icon>
                                            {{ cliente.identificacion || 'Sin identificación' }}
                                        </span>
                                        <span v-if="cliente.email" class="detalle-item">
                                            <feather-icon icon="MailIcon" size="12" class="mr-1"></feather-icon>
                                            {{ cliente.email }}
                                        </span>
                                        <span v-else class="detalle-item sin-email">
                                            <feather-icon icon="MailIcon" size="12" class="mr-1"></feather-icon>
                                            Sin email
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div class="item-accion">
                                <feather-icon icon="CheckCircleIcon" size="18" class="icono-seleccionar"></feather-icon>
                            </div>
                        </div>
                    </div>

                    <!-- Mensaje cuando no hay resultados filtrados -->
                    <div v-if="resultadosFiltrados.length === 0" class="sin-resultados">
                        <feather-icon icon="SearchIcon" size="24" class="mb-2"></feather-icon>
                        <p>No se encontraron resultados con el filtro aplicado</p>
                    </div>
                </div>
            </vx-card>

            <!-- Cliente que no existe en Contifico: se crea (con lo que haya en la plataforma, SRI o Registro Civil) y se selecciona -->
            <div v-if="nuevo" class="bc-nuevo">
                <div class="bc-nuevo-cabecera">
                    <span class="bc-origen" :class="'bc-origen-' + nuevo.origen">
                        <i class="feather" :class="origenInfo().icono"></i> {{ origenInfo().texto }}
                    </span>
                    <span class="bc-etiqueta"><i class="feather icon-alert-circle"></i> No existe en Contifico</span>
                </div>

                <div class="bc-nuevo-ids">
                    <span class="bc-chip bc-chip-id"><i class="feather icon-credit-card"></i> {{ nuevo.form.identificacion }}</span>
                    <span class="bc-chip">{{ nuevo.form.tipo === 'J' ? 'Persona jurídica / sociedad' : 'Persona natural' }}</span>
                    <span v-if="nuevo.estadoSri" class="bc-chip" :class="nuevo.estadoSri === 'ACTIVO' ? 'bc-chip-ok' : 'bc-chip-aviso'">SRI: {{ nuevo.estadoSri }}</span>
                </div>

                <p v-if="nuevo.usuario" class="bc-nuevo-texto">
                    Usuario de la plataforma: <b>{{ nuevo.usuario.usuario }}</b>. Se creará en Contifico con los datos que ya tiene.
                </p>
                <p v-if="nuevo.mensaje" class="bc-nuevo-texto bc-nuevo-aviso">{{ nuevo.mensaje }}</p>

                <label class="bc-label">Nombre / Razón social <span class="text-danger">*</span></label>
                <input
                    v-model="nuevo.form.razon_social"
                    class="bc-input"
                    type="text"
                    maxlength="300"
                    placeholder="Apellidos y nombres, o razón social"
                    autocomplete="off"
                    @keyup.enter="crearYSeleccionar"
                />

                <button type="button" class="bc-mas" @click="mostrarOpcionales = !mostrarOpcionales">
                    <i class="feather" :class="mostrarOpcionales ? 'icon-chevron-up' : 'icon-chevron-down'"></i>
                    Datos opcionales (correo, teléfono, dirección)
                </button>
                <div v-if="mostrarOpcionales" class="bc-opcionales">
                    <div>
                        <label class="bc-label">Correo</label>
                        <input v-model="nuevo.form.email" class="bc-input" type="text" maxlength="50" placeholder="correo@ejemplo.com" autocomplete="off" />
                    </div>
                    <div>
                        <label class="bc-label">Teléfono</label>
                        <input v-model="nuevo.form.telefonos" class="bc-input" type="text" maxlength="50" placeholder="0999999999" autocomplete="off" />
                    </div>
                    <div class="bc-opcionales-ancho">
                        <label class="bc-label">Dirección</label>
                        <input v-model="nuevo.form.direccion" class="bc-input" type="text" maxlength="300" placeholder="Dirección" autocomplete="off" />
                    </div>
                </div>

                <button type="button" class="bc-btn-crear" @click="crearYSeleccionar">
                    <i class="feather icon-user-plus"></i> Crear en Contifico y Seleccionar
                </button>
            </div>

            <div class="flex justify-center gap-4 mt-6">
                <vs-button color="danger" type="border" @click="cerrarBusqueda">
                    Cancelar
                </vs-button>
            </div>
        </div>
    </vs-popup>
</template>

<script>
export default {
    name: 'BusquedaClienteContifico',
    props: {
        visible: {
            type: Boolean,
            default: false
        },
        // id de la empresa local (o el objeto empresa): define las credenciales de Contifico
        empresa: {
            type: [Object, Number, String],
            default: null
        }
    },
    data() {
        return {
            popupBusqueda: this.visible,
            usuario: localStorage.usuario ? JSON.parse(localStorage.usuario) : {},
            busqueda: { texto: '' },
            filtroInterno: '',
            arrayClientes: [],
            total: 0,
            hayMas: false,
            // Cliente que no existe en Contifico: { origen, estadoSri, mensaje, usuario, form: { identificacion, tipo, razon_social, email, telefonos, direccion } }
            nuevo: null,
            mostrarOpcionales: false
        };
    },
    computed: {
        empresaId() {
            if (this.empresa && typeof this.empresa === 'object') {
                return this.empresa.id != null ? this.empresa.id : this.empresa.id_empresa;
            }
            return this.empresa;
        },
        resultadosFiltrados() {
            if (!this.filtroInterno || this.filtroInterno.trim() === '') {
                return this.arrayClientes;
            }
            const filtro = this.filtroInterno.toLowerCase().trim();
            return this.arrayClientes.filter(c =>
                (c.razon_social || '').toLowerCase().includes(filtro) ||
                (c.nombre_comercial || '').toLowerCase().includes(filtro) ||
                (c.identificacion || '').toLowerCase().includes(filtro) ||
                (c.email || '').toLowerCase().includes(filtro)
            );
        }
    },
    watch: {
        visible(newVal) {
            this.popupBusqueda = newVal;
            if (newVal) {
                this.resetearBusqueda();
                this.$nextTick(() => {
                    if (this.$refs.inputBusqueda && this.$refs.inputBusqueda.$el) {
                        const input = this.$refs.inputBusqueda.$el.querySelector('input');
                        if (input) input.focus();
                    }
                });
            }
        },
        popupBusqueda(newVal) {
            this.$emit('update:visible', newVal);
        }
    },
    methods: {
        resetearBusqueda() {
            this.busqueda.texto = '';
            this.filtroInterno = '';
            this.arrayClientes = [];
            this.total = 0;
            this.hayMas = false;
            this.nuevo = null;
            this.mostrarOpcionales = false;
        },

        validarLongitud() {
            return this.busqueda.texto.trim().length >= 3;
        },

        obtenerMensajeValidacion() {
            const longitud = this.busqueda.texto.trim().length;
            if (longitud === 0) return 'Ingrese cédula, RUC, razón social o nombre comercial';
            if (longitud < 3) return `Faltan ${3 - longitud} caracter(es). Mínimo 3 caracteres requeridos`;
            return `✓ ${longitud} caracteres - Puede buscar`;
        },

        // GET api/contifico/empresas/{empresa}/personas?search=  (API v2 de Contifico, via backend)
        buscarClienteContifico() {
            if (!this.validarLongitud()) {
                this.$vs.notify({
                    title: 'Error de Validación',
                    text: 'Debe ingresar al menos 3 caracteres para buscar',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-circle'
                });
                return;
            }
            if (!this.empresaId) {
                this.$vs.notify({
                    text: 'Primero seleccione una empresa',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                });
                return;
            }

            this.$vs.loading();
            this.$http.get(this.$server_url + `api/contifico/empresas/${this.empresaId}/personas`, {
                params: { search: this.busqueda.texto.trim() }
            })
                .then(res => {
                    this.$vs.loading.close();
                    const data = res.data || {};
                    this.arrayClientes = data.clientes || [];
                    this.total = data.total != null ? data.total : this.arrayClientes.length;
                    this.hayMas = !!data.hay_mas;
                    this.filtroInterno = '';
                    this.nuevo = null;

                    // Cédula/RUC que no está en Contifico: se busca en la plataforma, SRI y Registro Civil para crearla
                    const ident = this.identificacionEscrita();
                    if (ident && !this.hayCoincidenciaExacta(ident)) {
                        this.consultarOrigen(ident);
                    } else if (this.arrayClientes.length === 0) {
                        this.$vs.notify({
                            title: 'Sin resultados',
                            text: 'No se encontraron clientes en Contifico con esa búsqueda. Para crear uno nuevo escriba su cédula o RUC.',
                            color: 'warning',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        });
                    }
                })
                .catch(error => {
                    this.$vs.loading.close();
                    const respuesta = error.response && error.response.data;
                    let mensaje = 'Error al buscar los datos en Contifico';
                    if (respuesta && respuesta.errors) {
                        mensaje = Object.values(respuesta.errors).flat().join(' ');
                    } else if (respuesta && respuesta.message) {
                        mensaje = respuesta.message;
                    }
                    this.$vs.notify({
                        text: mensaje,
                        color: 'danger',
                        iconPack: 'feather',
                        icon: 'icon-x'
                    });
                });
        },

        // Selección directa (igual que Perseo): verifica el usuario local por identificación;
        // si no existe lo crea (pedidos2/pedidos crearUsuario) y emite el cliente con su idusuario local.
        seleccionarCliente(cliente) {
            if (!cliente.identificacion) {
                this.$vs.notify({
                    title: 'Error',
                    text: 'El cliente de Contifico no tiene cédula ni RUC',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-circle'
                });
                return;
            }

            this.$vs.loading();
            this.$http.get(this.$server_url + 'pedidos2/pedidos', {
                params: { getDatosClient: 1, busqueda: cliente.identificacion }
            })
                .then(res => {
                    if (!res.data || res.data === 0 || res.data.length === 0) {
                        // No existe en la base local: crearlo
                        this.crearUsuarioLocal(cliente);
                    } else {
                        this.$vs.loading.close();
                        this.enviarYCerrar(cliente, res.data[0]);
                    }
                })
                .catch(error => {
                    console.error(error);
                    this.$vs.loading.close();
                    this.$vs.notify({
                        title: 'Error',
                        text: 'Error al verificar el cliente',
                        color: 'danger',
                        iconPack: 'feather',
                        icon: 'icon-alert-circle'
                    });
                });
        },

        crearUsuarioLocal(cliente) {
            // Misma separación nombres/apellidos que el flujo de Perseo
            const palabras = (cliente.razon_social || '').trim().split(/\s+/);
            let nombres = '';
            let apellidos = '';
            if (palabras.length >= 3) {
                apellidos = palabras.slice(0, 2).join(' ');
                nombres = palabras.slice(2).join(' ');
            } else if (palabras.length === 2) {
                apellidos = palabras[0];
                nombres = palabras[1];
            } else {
                apellidos = palabras[0];
                nombres = palabras[0];
            }

            const emails = (cliente.email || '')
                .split(/[\r\n,;]+/)
                .map(e => e.trim())
                .filter(e => e !== '')
                .join('; ');

            const formData = new FormData();
            formData.append('crearUsuario', 1);
            formData.append('cedula', cliente.identificacion);
            formData.append('nombres', nombres);
            formData.append('apellidos', apellidos);
            formData.append('email', emails);
            formData.append('id_grupo', 33);
            formData.append('institucion', 66);
            formData.append('user_created', this.usuario.idusuario);
            formData.append('telefono', 0);

            this.$http.post(this.$server_url + 'pedidos2/pedidos', formData)
                .then(res => {
                    this.$vs.loading.close();
                    if (!res.data || !res.data[0]) {
                        this.$vs.notify({
                            title: 'Error',
                            text: 'No se pudo crear el usuario correctamente',
                            color: 'danger',
                            iconPack: 'feather',
                            icon: 'icon-alert-circle'
                        });
                        return;
                    }
                    this.enviarYCerrar(cliente, res.data[0]);
                })
                .catch(error => {
                    console.error(error);
                    this.$vs.loading.close();
                    this.$vs.notify({
                        title: 'Error',
                        text: 'Error al crear el usuario',
                        color: 'danger',
                        iconPack: 'feather',
                        icon: 'icon-alert-circle'
                    });
                });
        },

        // ---------- Cliente nuevo (no existe en Contifico) ----------
        // Solo si lo escrito es una cédula (10 dígitos) o un RUC (13)
        identificacionEscrita() {
            const texto = (this.busqueda.texto || '').trim();
            return /^(\d{10}|\d{13})$/.test(texto) ? texto : null;
        },

        hayCoincidenciaExacta(ident) {
            return this.arrayClientes.some(c => c.cedula === ident || c.ruc === ident || c.identificacion === ident
                || (ident.length === 13 && c.cedula === ident.substr(0, 10)));
        },

        origenInfo() {
            const origen = this.nuevo ? this.nuevo.origen : '';
            if (origen === 'plataforma') return { texto: 'Existe en la plataforma', icono: 'icon-database' };
            if (origen === 'sri') return { texto: 'Encontrado en el SRI', icono: 'icon-check-circle' };
            if (origen === 'registro_civil') return { texto: 'Encontrado en el Registro Civil', icono: 'icon-check-circle' };
            return { texto: 'No encontrado en SRI ni Registro Civil', icono: 'icon-alert-triangle' };
        },

        // GET api/contifico/empresas/{empresa}/personas/origen?identificacion=
        // Orden: Contifico -> plataforma -> SRI (RUC) -> Registro Civil (cédula) -> datos mínimos a mano
        consultarOrigen(ident) {
            this.$vs.loading({ text: 'Buscando en la plataforma, SRI y Registro Civil...' });
            this.$http.get(this.$server_url + `api/contifico/empresas/${this.empresaId}/personas/origen`, {
                params: { identificacion: ident }
            })
                .then(res => {
                    this.$vs.loading.close();
                    const d = res.data || {};
                    if (d.origen === 'contifico' && d.persona) {
                        // Ya existe en Contifico (p. ej. solo como proveedor): se muestra para seleccionarla
                        this.arrayClientes = [d.persona];
                        this.total = 1;
                        return;
                    }
                    const datos = d.datos || {};
                    this.nuevo = {
                        origen: d.origen,
                        estadoSri: d.estado_sri || null,
                        mensaje: d.mensaje || d.advertencia || '',
                        usuario: d.usuario || null,
                        form: {
                            identificacion: datos.identificacion || ident,
                            tipo: datos.tipo || 'N',
                            razon_social: datos.razon_social || '',
                            email: datos.email || '',
                            telefonos: datos.telefonos || '',
                            direccion: datos.direccion || ''
                        }
                    };
                    // Si la plataforma ya tenía correo, teléfono o dirección se muestran
                    this.mostrarOpcionales = !!(this.nuevo.form.email || this.nuevo.form.telefonos || this.nuevo.form.direccion);
                })
                .catch(error => {
                    this.$vs.loading.close();
                    const respuesta = error.response && error.response.data;
                    this.$vs.notify({
                        title: 'No se pudo consultar',
                        text: (respuesta && respuesta.message) ? respuesta.message : 'Error al consultar la cédula o el RUC',
                        color: 'danger',
                        iconPack: 'feather',
                        icon: 'icon-x',
                        time: 6000
                    });
                });
        },

        // POST api/contifico/empresas/{empresa}/personas: crea el cliente en Contifico y el usuario en la plataforma (si faltan) y lo selecciona
        crearYSeleccionar() {
            if (!this.nuevo) return;
            const f = this.nuevo.form;
            if (!f.razon_social || !f.razon_social.trim()) {
                this.$vs.notify({ text: 'Escriba el nombre o la razón social del cliente', color: 'warning', iconPack: 'feather', icon: 'icon-alert-triangle' });
                return;
            }
            this.$vs.loading({ text: 'Creando cliente en Contifico...' });
            this.$http.post(this.$server_url + `api/contifico/empresas/${this.empresaId}/personas`, {
                identificacion: f.identificacion,
                razon_social: f.razon_social.trim(),
                email: f.email,
                telefonos: f.telefonos,
                direccion: f.direccion,
                user_created: this.usuario.idusuario
            })
                .then(res => {
                    this.$vs.loading.close();
                    const d = res.data || {};
                    if (d.status !== 'success' || !d.persona || !d.usuario) {
                        this.$vs.notify({ title: 'Error', text: d.message || 'No se pudo crear el cliente', color: 'danger', iconPack: 'feather', icon: 'icon-alert-circle' });
                        return;
                    }
                    this.$vs.notify({ title: 'Cliente listo', text: d.message, color: 'success', iconPack: 'feather', icon: 'icon-check', time: 4000 });
                    this.enviarYCerrar(d.persona, d.usuario);
                })
                .catch(error => {
                    this.$vs.loading.close();
                    const respuesta = error.response && error.response.data;
                    let mensaje = 'Error al crear el cliente en Contifico';
                    if (respuesta && respuesta.errors) {
                        mensaje = Object.values(respuesta.errors).flat().join(' ');
                    } else if (respuesta && respuesta.message) {
                        mensaje = respuesta.message;
                    }
                    this.$vs.notify({ title: 'No se creó el cliente', text: mensaje, color: 'danger', iconPack: 'feather', icon: 'icon-x', time: 10000 });
                });
        },

        enviarYCerrar(cliente, datosUsuario) {
            this.$emit('cliente-seleccionado', {
                idusuario: datosUsuario.idusuario,
                nombre: datosUsuario.usuario,
                cedula: datosUsuario.cedula,
                email: datosUsuario.email,
                clientesidPerseo: 0,
                contifico_id: cliente.id,
                razon_social: cliente.razon_social,
                tipo: cliente.tipo,
                es_extranjero: cliente.es_extranjero,
                telefonos: cliente.telefonos,
                direccion: cliente.direccion
            });
            this.cerrarBusqueda();
        },

        cerrarBusqueda() {
            this.popupBusqueda = false;
            this.resetearBusqueda();
            this.$emit('cerrar');
        }
    }
};
</script>

<style scoped>
/* Estilos para el popup de búsqueda */
.popup-busqueda {
    z-index: 51005;
}

.popup-busqueda .vs-popup {
    padding: 20px;
    max-width: 800px;
    width: 90%;
    max-height: 80vh;
    overflow-y: auto;
}

.flex {
    display: flex;
}

.flex-1 {
    flex: 1 1 0%;
}

.items-center {
    align-items: center;
}

.justify-between {
    justify-content: space-between;
}

.justify-center {
    justify-content: center;
}

.gap-2 {
    gap: 0.5rem;
}

.gap-4 {
    gap: 1rem;
}

.mt-1 {
    margin-top: 0.25rem;
}

.mt-6 {
    margin-top: 1.5rem;
}

.mb-4 {
    margin-bottom: 1rem;
}

.p-3 {
    padding: 0.75rem;
}

.text-sm {
    font-size: 0.875rem;
}

.font-semibold {
    font-weight: 600;
}

.text-blue-700 {
    color: #1d4ed8;
}

.text-gray-500 {
    color: #6b7280;
}

.text-red-500 {
    color: #ef4444;
}

.text-gray-600 {
    color: #4b5563;
}

.bg-blue-50 {
    background-color: #eff6ff;
}

.rounded {
    border-radius: 0.375rem;
}

.block {
    display: block;
}

.font-semibold {
    font-weight: 600;
}

.mb-2 {
    margin-bottom: 0.5rem;
}

.mb-3 {
    margin-bottom: 0.75rem;
}

/* Estilos para lista de resultados */
.lista-resultados {
    max-height: 400px;
    overflow-y: auto;
    border: 1px solid #e0e0e0;
    border-radius: 8px;
}

.item-resultado {
    border-bottom: 1px solid #f0f0f0;
    transition: all 0.2s ease;
    cursor: pointer;
}

.item-resultado:last-child {
    border-bottom: none;
}

.item-resultado:hover {
    background-color: #f8f9fa;
}

.item-contenido {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    gap: 16px;
}

.item-principal {
    display: flex;
    align-items: center;
    gap: 12px;
    flex: 1;
    min-width: 0;
}

.icono-cliente {
    color: #2196F3;
    flex-shrink: 0;
}

.item-info {
    flex: 1;
    min-width: 0;
}

.cliente-nombre {
    font-weight: 600;
    font-size: 14px;
    color: #2c3e50;
    margin-bottom: 6px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.cliente-detalles {
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.detalle-item {
    display: flex;
    align-items: center;
    font-size: 12px;
    color: #6b7280;
}

.sin-email {
    color: #9ca3af;
    font-style: italic;
}

.item-accion {
    flex-shrink: 0;
}

.icono-seleccionar {
    color: #4CAF50;
    transition: transform 0.2s ease;
}

.item-resultado:hover .icono-seleccionar {
    transform: scale(1.2);
}

.sin-resultados {
    text-align: center;
    padding: 40px 20px;
    color: #9ca3af;
}

.sin-resultados p {
    margin: 0;
    font-size: 14px;
}

.w-full {
    width: 100%;
}

.mr-1 {
    margin-right: 0.25rem;
}

.mb-2 {
    margin-bottom: 0.5rem;
}

/* Responsive */
@media (max-width: 768px) {
    .item-contenido {
        flex-direction: column;
        align-items: flex-start;
        gap: 12px;
    }
    
    .item-principal {
        width: 100%;
    }
    
    .item-accion {
        width: 100%;
        text-align: center;
    }
}
</style>

<style scoped>
/* Cliente nuevo: mismo patrón visual de Pre-facturas y del modal de documentos */
.bc-nuevo {
    margin-top: 16px;
    padding: 16px 18px;
    background: linear-gradient(135deg, #f3f1ff 0%, #ffffff 80%);
    border: 1px solid #d9d3fb;
    border-left: 4px solid #5b3cc4;
    border-radius: 14px;
    box-shadow: 0 4px 18px rgba(34, 41, 47, .06);
}
.bc-nuevo-cabecera { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
.bc-origen {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 14px;
    border-radius: 999px;
    color: #fff;
    font-size: 12px;
    font-weight: 700;
}
.bc-origen-plataforma { background: linear-gradient(135deg, #3ad18a, #1f9d57); }
.bc-origen-sri,
.bc-origen-registro_civil { background: linear-gradient(135deg, #00cfe8, #0b8fb3); }
.bc-origen-ninguno { background: linear-gradient(135deg, #ffb35c, #ff9f43); }
.bc-etiqueta { font-size: 11px; font-weight: 700; color: #d97706; }
.bc-etiqueta i { margin-right: 3px; }
.bc-nuevo-ids { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }
.bc-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 3px 12px;
    border-radius: 999px;
    background: #f3f4f8;
    color: #5a6178;
    font-size: 12px;
    font-weight: 600;
}
.bc-chip-id { background: #eeeafd; color: #5b3cc4; font-weight: 800; font-variant-numeric: tabular-nums; }
.bc-chip-ok { background: #e5f8ed; color: #1f9d57; }
.bc-chip-aviso { background: #fff4e5; color: #d97706; }
.bc-nuevo-texto { margin: 0 0 10px; font-size: 12.5px; color: #5a6178; }
.bc-nuevo-aviso { color: #b45309; font-weight: 600; }
.bc-label { display: block; margin: 8px 0 4px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; color: #8a91a5; }
.bc-input {
    width: 100%;
    height: 40px;
    padding: 0 12px;
    font-size: 13px;
    color: #2c3e50;
    border: 1px solid #e0e3ec;
    border-radius: 10px;
    background: #fff;
    outline: none;
    transition: border-color .15s, box-shadow .15s;
}
.bc-input:focus { border-color: #7367f0; box-shadow: 0 0 0 3px rgba(115, 103, 240, .15); }
.bc-mas {
    margin: 10px 0 0;
    padding: 0;
    border: none;
    background: none;
    font-size: 12px;
    font-weight: 700;
    color: #5b3cc4;
    cursor: pointer;
}
.bc-opcionales { display: grid; grid-template-columns: 1fr 1fr; gap: 0 12px; }
.bc-opcionales-ancho { grid-column: 1 / -1; }
.bc-btn-crear {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    width: 100%;
    margin-top: 16px;
    padding: 11px 16px;
    border: none;
    border-radius: 10px;
    font-size: 13.5px;
    font-weight: 800;
    color: #fff;
    cursor: pointer;
    background: linear-gradient(135deg, #3ad18a, #1f9d57);
    box-shadow: 0 6px 16px rgba(40, 199, 111, .3);
    transition: transform .1s, box-shadow .15s;
}
.bc-btn-crear:hover { transform: translateY(-1px); box-shadow: 0 8px 18px rgba(40, 199, 111, .38); }
@media (max-width: 600px) { .bc-opcionales { grid-template-columns: 1fr; } }
</style>
