<template>
<div class="pe">
    <vs-alert active="true" class="mt-2" color="danger" v-if="filtroCambioPeriodo.length > 2">
        <p class="text-center">
            <ion-icon name="warning-outline"></ion-icon> Existe más de 2 <b>períodos</b> para asignación en las instituciones
        </p>
    </vs-alert>

    <!-- ===================== Modal crear / editar ===================== -->
    <vs-popup class="pe-popup" classContent="popup-example" :title="titleModal" :active.sync="popupActivo2">
        <div class="pe-form">
            <!-- Datos del período -->
            <div class="pe-seccion">
                <div class="pe-seccion-titulo"><i class="fas fa-calendar-alt"></i> Datos del período</div>
                <div class="pe-grid">
                    <div class="pe-campo">
                        <label>Fecha inicial</label>
                        <flat-pickr :config="configdateTimePicker" v-model="periodo.fecha_inicial" placeholder="Fecha inicial" class="pe-input" />
                    </div>
                    <div class="pe-campo">
                        <label>Fecha final</label>
                        <flat-pickr :config="configdateTimePicker" v-model="periodo.fecha_final" placeholder="Fecha final" class="pe-input" />
                    </div>
                    <div class="pe-campo pe-ancho">
                        <label>Periodo escolar</label>
                        <input type="text" class="pe-input" placeholder="Periodo escolar" v-model="periodo.periodoescolar" />
                    </div>
                    <div class="pe-campo pe-ancho">
                        <label>Descripción</label>
                        <input type="text" class="pe-input" placeholder="Descripción" v-model="periodo.descripcion" />
                    </div>
                    <div class="pe-campo">
                        <label>Código contrato (Ejem. C23)</label>
                        <input type="text" class="pe-input" placeholder="Cod contrato" v-model="periodo.codigo_contrato" />
                    </div>
                    <div class="pe-campo">
                        <label>Región</label>
                        <div class="pe-segmento">
                            <button type="button" :class="{ 'pe-on': String(periodo.region_idregion) === '1' }" @click="periodo.region_idregion = '1'">Sierra</button>
                            <button type="button" :class="{ 'pe-on': String(periodo.region_idregion) === '2' }" @click="periodo.region_idregion = '2'">Costa</button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Porcentajes -->
            <div class="pe-seccion">
                <div class="pe-seccion-titulo"><i class="fas fa-percent"></i> Configuración de porcentajes</div>
                <div class="pe-grid pe-grid3">
                    <div class="pe-campo">
                        <label>Descuento</label>
                        <div class="pe-input-pct"><input type="text" class="pe-input" maxlength="3" placeholder="0" @keypress="validarkey_pvn_cantidad($event)" v-model="periodo.porcentaje_descuento" /><span class="pe-pct-simbolo" v-if="String(periodo.porcentaje_descuento).length"><i>{{ periodo.porcentaje_descuento }}</i>%</span></div>
                    </div>
                    <div class="pe-campo">
                        <label>Máximo autorizado</label>
                        <div class="pe-input-pct"><input type="text" class="pe-input" maxlength="3" placeholder="0" @keypress="validarkey_pvn_cantidad($event)" v-model="periodo.maximo_porcentaje_autorizado" /><span class="pe-pct-simbolo" v-if="String(periodo.maximo_porcentaje_autorizado).length"><i>{{ periodo.maximo_porcentaje_autorizado }}</i>%</span></div>
                    </div>
                    <div class="pe-campo">
                        <label>Obsequio</label>
                        <div class="pe-input-pct"><input type="text" class="pe-input" maxlength="3" placeholder="0" @keypress="validarkey_pvn_cantidad($event)" v-model="periodo.porcentaje_obsequio" /><span class="pe-pct-simbolo" v-if="String(periodo.porcentaje_obsequio).length"><i>{{ periodo.porcentaje_obsequio }}</i>%</span></div>
                    </div>
                </div>
            </div>

            <!-- Sistema contable -->
            <div class="pe-seccion pe-seccion-contable">
                <div class="pe-seccion-titulo"><i class="fas fa-calculator"></i> Sistema contable</div>
                <p class="psc-ayuda">Elija con qué sistema contable trabaja este período: Perseo, Contífico o los dos. Con uno solo, la plataforma solo muestra y usa ese sistema; con los dos, pregunta cuál usar donde corresponda.</p>
                <div class="psc-opciones">
                    <button type="button" v-for="s in sistemasCatalogo" :key="'psc' + s.id" class="psc-opcion" :class="{ 'psc-opcion-on': sistemaElegido(s.id) }" @click="alternarSistema(s.id)">
                        <i class="fas" :class="sistemaElegido(s.id) ? 'fa-check-square' : 'fa-square'"></i> {{ s.nombre }}
                    </button>
                    <span v-if="!sistemasCatalogo.length" class="psc-vacio">No hay sistemas contables activos. Créelos en SICOM → Sistema Contable.</span>
                </div>
                <small v-if="periodo.sistemas_contables.length === 0 && sistemasCatalogo.length" class="psc-error">Elija al menos un sistema contable.</small>
            </div>

            <!-- Permisos -->
            <div class="pe-seccion" v-for="g in gruposPermisos" :key="g.titulo">
                <div class="pe-seccion-titulo"><i class="fas" :class="g.icono"></i> {{ g.titulo }}</div>
                <div class="pe-permiso" v-for="p in g.items" :key="p.campo">
                    <span>{{ p.label }}</span>
                    <div class="pe-segmento pe-segmento-sn">
                        <button type="button" :class="{ 'pe-on': esSi(p.campo) }" @click="periodo[p.campo] = 1">Sí</button>
                        <button type="button" :class="{ 'pe-on pe-off': !esSi(p.campo) }" @click="periodo[p.campo] = 0">No</button>
                    </div>
                </div>
            </div>

            <!-- Limitación -->
            <div class="pe-seccion pe-seccion-aviso">
                <div class="pe-seccion-titulo"><i class="fas fa-hourglass-end"></i> Limitación para el asesor</div>
                <div class="pe-campo">
                    <label>Fecha límite</label>
                    <flat-pickr :config="configdateTimePicker" v-model="periodo.toDate" placeholder="Fecha límite" class="pe-input" />
                </div>
            </div>

            <div class="pe-botones">
                <button type="button" class="pe-btn pe-btn-guardar" @click="agregarPeriodo();"><i class="fas fa-check"></i> Guardar cambios</button>
                <button type="button" class="pe-btn pe-btn-cancelar" @click="popupActivo2 = false">Cancelar</button>
            </div>
        </div>
    </vs-popup>

    <!-- ===================== Lista ===================== -->
    <div v-if="usuario.id_group == '1'">
        <!-- Encabezado -->
        <div class="pe-header">
            <div class="pe-titulo">
                <div class="pe-titulo-icono"><i class="fas fa-calendar-alt"></i></div>
                <div>
                    <h3>Periodo escolar</h3>
                    <span>Fechas, porcentajes, permisos y sistema contable de cada período · Ruta: /a_periodos</span>
                </div>
            </div>
            <button type="button" class="pe-btn-nuevo" @click="limpiarcampos();addPeriodo();">
                <i class="feather icon-plus"></i> Agregar periodo
            </button>
        </div>

        <!-- Resumen -->
        <div class="pe-resumen">
            <div class="pe-stat" style="--c:#046AE7;">
                <i class="fas fa-calendar-alt"></i>
                <div><b>{{ arregloPeriodos.length }}</b><span>Períodos</span></div>
            </div>
            <div class="pe-stat" style="--c:#28c76f;">
                <i class="fas fa-check-circle"></i>
                <div><b>{{ periodosActivos }}</b><span>Activos</span></div>
            </div>
            <div class="pe-stat" style="--c:#0b8fb3;">
                <i class="fas fa-school"></i>
                <div><b>{{ filtroCambioPeriodo.length || 0 }}</b><span>Para asignar instituciones</span></div>
            </div>
        </div>

        <!-- Períodos para asignación de instituciones (información importante: se destaca) -->
        <div class="pe-asignacion" v-if="filtroCambioPeriodo.length">
            <div class="pe-asignacion-cab">
                <div class="pe-asignacion-icono"><i class="fas fa-bullhorn"></i></div>
                <div>
                    <b>Períodos para asignación de instituciones</b>
                    <span>Son los períodos marcados como «Activo para asignar periodo». Solo debe haber 2 a la vez.</span>
                </div>
            </div>
            <div class="pe-asignacion-lista">
                <span class="pe-asignacion-item" v-for="(item, key) in filtroCambioPeriodo" :key="key"><i class="fas fa-calendar-check"></i> {{ item.periodoescolar }}</span>
            </div>
        </div>

        <!-- Tabla -->
        <vs-table class="pe-tabla" max-items="50" search pagination :data="arregloPeriodos" no-data-text="No hay períodos registrados">
            <template slot="thead">
                <vs-th width="24%">Período</vs-th>
                <vs-th width="17%">Porcentajes</vs-th>
                <vs-th width="12%">Sistema contable</vs-th>
                <vs-th width="30%">Permisos</vs-th>
                <vs-th width="9%">Estado</vs-th>
                <vs-th width="8%">Acciones</vs-th>
            </template>
            <template slot-scope="{data}">
                <vs-tr :key="indextr" v-for="(tr, indextr) in data" :class="tr.estado == '1' ? 'pe-fila-activa' : 'pe-fila-inactiva'">
                    <!-- Período -->
                    <vs-td :data="tr.periodoescolar">
                        <div class="pe-periodo-top">
                            <span class="pe-id">#{{ tr.idperiodoescolar }}</span>
                            <span class="pe-region" :class="tr.region_idregion == '1' ? 'pe-region-sierra' : 'pe-region-costa'">{{ tr.region_idregion == '1' ? 'Sierra' : (tr.region_idregion == '2' ? 'Costa' : '—') }}</span>
                        </div>
                        <div class="pe-periodo-nombre">{{ tr.periodoescolar }}</div>
                        <div class="pe-periodo-desc">{{ tr.descripcion }}</div>
                        <div class="pe-kv"><span class="pe-k">Código contrato</span><span class="pe-codigo">{{ tr.codigo_contrato }}</span></div>
                        <div class="pe-kv"><span class="pe-k">Fecha límite</span><span class="pe-v">{{ tr.fecha_final }}</span></div>
                    </vs-td>

                    <!-- Porcentajes -->
                    <vs-td>
                        <div class="pe-pct"><span>Descuento</span><b>{{ tr.porcentaje_descuento }}%</b></div>
                        <div class="pe-pct"><span>Máx. autorizado</span><b>{{ tr.maximo_porcentaje_autorizado }}%</b></div>
                        <div class="pe-pct"><span>Obsequios</span><b>{{ tr.porcentaje_obsequio }}%</b></div>
                    </vs-td>

                    <!-- Sistema contable -->
                    <vs-td>
                        <span v-for="nom in nombresSistemas(tr.idperiodoescolar)" :key="'n' + tr.idperiodoescolar + nom" class="pe-sistema" :class="'pe-sistema-' + claseSistema(nom)">{{ nom }}</span>
                    </vs-td>

                    <!-- Permisos -->
                    <vs-td>
                        <div class="pe-perm" v-for="g in gruposPermisos" v-if="g.tabla !== false" :key="g.titulo">
                            <span class="pe-perm-k">{{ g.corto }}</span>
                            <span class="pe-perm-v">
                                <span class="pe-chip" v-for="n in permisosActivos(tr, g)" :key="g.titulo + n">{{ n }}</span>
                                <span class="pe-vacio" v-if="!permisosActivos(tr, g).length">—</span>
                            </span>
                        </div>
                        <span class="pe-chip pe-chip-oscuro" v-if="tr.cambiar_periodo == 1"><i class="fas fa-exchange-alt"></i> Activo para asignar periodo</span>
                    </vs-td>

                    <!-- Estado -->
                    <vs-td :data="tr.estado">
                        <span class="pe-estado" :class="tr.estado == '1' ? 'pe-estado-ok' : 'pe-estado-off'">{{ tr.estado == '1' ? 'Activo' : 'Inactivo' }}</span>
                    </vs-td>

                    <!-- Acciones -->
                    <vs-td :data="tr">
                        <div class="pe-acciones">
                            <button type="button" class="pe-ico pe-ico-editar" title="Editar" @click="update = true; openModal(tr);"><i class="fas fa-pen"></i></button>
                            <button type="button" v-if="tr.estado == '1'" class="pe-ico pe-ico-peligro" title="Desactivar" @click="desactivar(tr.idperiodoescolar)"><i class="fas fa-ban"></i></button>
                            <button type="button" v-if="tr.estado == '0'" class="pe-ico pe-ico-ok" title="Activar" @click="activar(tr.idperiodoescolar)"><i class="fas fa-check"></i></button>
                        </div>
                    </vs-td>
                </vs-tr>
            </template>
        </vs-table>
    </div>
</div>
</template>

<script>
import flatPickr from 'vue-flatpickr-component';
import 'flatpickr/dist/flatpickr.css';
import Vue from 'vue'
import axios from 'axios'
import vSelect from 'vue-select'
import moment from 'moment'
import $ from 'jquery'
export default {
    data: () => ({
        //para el modal
        popupActivo1: false,
        popupActivo2: false,
        //para actualizar
        update: true,
        id: 0,
        titleModal: '',
        arregloPeriodos: [],
        usuario: '',
        usuario_id: '',
        periodo: {
            fecha_inicial: '',
            fecha_final: '',
            descripcion: '',
            codigo_contrato: '',
            region_idregion: '1',
            periodoescolar: '',
            fromDate: null,
            toDate: null,
            pedido_facturacion: 0,
            pedido_gerencia: 0,
            pedido_bodega: 0,
            pedido_asesor: 0,
            permiso_fichero_mercado: 0,
            obsequios_admin: 0,
            obsequios_facturador: 0,
            obsequios_gerencia: 0,
            obsequio_asesor: 0,
            cambiar_periodo: 0,
            porcentaje_descuento: 0,
            maximo_porcentaje_autorizado: 0,
            porcentaje_obsequio: 0,
            reporte_contabilidad:0,
            reporte_gerencia: 0,
            sistemas_contables: [],
        },
        sistemasCatalogo: [],
        // Permisos del período: se usan en el formulario y en la tabla (el nombre de cada campo no cambia)
        gruposPermisos: [
            { titulo: 'Permisos reportes', corto: 'Reportes', icono: 'fa-chart-bar', items: [
                { campo: 'reporte_contabilidad', label: 'Visible para reporte de contabilidad', chip: 'Contabilidad' },
                { campo: 'reporte_gerencia', label: 'Visible para reporte de gerencia', chip: 'Gerencia' }] },
            { titulo: 'Permisos pedidos', corto: 'Pedidos', icono: 'fa-clipboard-list', items: [
                { campo: 'pedido_facturacion', label: 'Visible para pedidos (facturador)', chip: 'Facturación' },
                { campo: 'pedido_gerencia', label: 'Visible para pedidos (gerencia)', chip: 'Gerencia' },
                { campo: 'pedido_bodega', label: 'Visible para pedidos (bodega)', chip: 'Bodega' },
                { campo: 'pedido_asesor', label: 'Visible para pedidos (asesor)', chip: 'Asesor' }] },
            { titulo: 'Permisos fichero de mercado', corto: 'Fichero', icono: 'fa-folder-open', items: [
                { campo: 'permiso_fichero_mercado', label: 'Visible para mostrar en fichero de mercado', chip: 'Activo' }] },
            { titulo: 'Permisos obsequios', corto: 'Obsequios', icono: 'fa-gift', items: [
                { campo: 'obsequios_admin', label: 'Visible para obsequios (admin)', chip: 'Admin' },
                { campo: 'obsequios_facturador', label: 'Visible para obsequios (facturador)', chip: 'Facturador' },
                { campo: 'obsequios_gerencia', label: 'Visible para obsequios (gerencia)', chip: 'Gerencia' },
                { campo: 'obsequio_asesor', label: 'Visible para obsequios (asesor)', chip: 'Asesor' }] },
            { titulo: 'Permisos activación periodo', corto: 'Activación', icono: 'fa-toggle-on', tabla: false, items: [
                { campo: 'cambiar_periodo', label: 'Visible para el asesor cambiar de período', chip: 'Asesor cambia período' }] }
        ],
        mapaSistemas: {},
        configdateTimePicker: {
            enableTime: true,
            dateFormat: 'Y-m-d'
        },
        userRoot: false,
        filtroCambioPeriodo: 0,
        periodosActivos:0,
    }),
    components: {
        flatPickr,
    },
    mounted() {
        let me = this;
        me.usuario = JSON.parse(localStorage.getItem('usuario'));
        me.usuario_id = me.usuario.idusuario
        console.log(me.usuario_id)
        me.getAdmin();
        me.getUserRoot(me.usuario);
        me.cargarSistemasContables();
    },
    methods: {
        claseSistema(nombre) {
            return String(nombre).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
        },
        esSi(campo) {
            return Number(this.periodo[campo]) === 1;
        },
        permisosActivos(tr, grupo) {
            return grupo.items.filter(p => Number(tr[p.campo]) === 1).map(p => p.chip);
        },
        // Sistema contable por periodo: catalogo activo (SICOM > Sistema Contable) y sistemas de cada periodo
        cargarSistemasContables() {
            let me = this;
            me.$http.get(me.$server_url + 'api/sistemas-contables?solo_activos=1').then(res => {
                me.sistemasCatalogo = (res.data && res.data.data) || [];
            }).catch(() => { me.sistemasCatalogo = []; });
            me.$http.get(me.$server_url + 'api/sistemas-contables/periodos').then(res => {
                me.mapaSistemas = (res.data && res.data.data) || {};
            }).catch(() => { me.mapaSistemas = {}; });
        },
        // Un periodo sin sistema configurado trabaja solo con Perseo
        idsPerseo() {
            let p = this.sistemasCatalogo.find(s => s.codigo === 'PERSEO');
            return p ? [p.id] : [];
        },
        sistemaElegido(id) {
            return this.periodo.sistemas_contables.indexOf(id) !== -1;
        },
        alternarSistema(id) {
            let lista = this.periodo.sistemas_contables.slice();
            let i = lista.indexOf(id);
            if (i === -1) { lista.push(id); } else { lista.splice(i, 1); }
            this.periodo.sistemas_contables = lista;
        },
        nombresSistemas(periodoId) {
            let ids = this.mapaSistemas[periodoId] || [];
            if (!ids.length) { return ['Perseo']; }
            return this.sistemasCatalogo.length ? this.sistemasCatalogo.filter(s => ids.indexOf(s.id) !== -1).map(s => s.nombre) : [];
        },
        validarkey_pvn_cantidad(event) {
            // Verificar si la tecla presionada es un número.
            if (!/\d/.test(event.key)) {
                event.preventDefault();
                return;
            }
            // Validar el formato del número
            // if (!/^\d{0,5}(\.\d{0,3})?$/.test(numentero)) {
            //     libro.pvn_cantidad = '';
            //     console.log("reset");
            // }
        },
        getUserRoot(dato) {
            let me = this;
            this.$http.get(this.$server_url + 'permisos/' + dato.idusuario)
                .then((result) => {
                    if (result.data.length > 0) {
                        me.userRoot = true;
                    }
                    if (this.usuario.id_group == 11 || this.userRoot == true) {
                        this.disableAsesor = false
                        this.disableFacturador = true
                    } else {
                        this.disableAsesor = true
                        this.disableFacturador = false
                    }
                })
                .catch((err) => {
                    console.log(err)
                })
        },
        getAdmin() {
            let me = this;
            me.$vs.loading()
            this.$http.get(this.$server_url + 'periodo')
                .then(function (response) {
                    me.arregloPeriodos = response.data;
                    let datos = response.data
                    if (datos.length > 0) {
                        //solo puede activo 2 periodos para cambiar
                        let preData = datos.filter(p => p.cambiar_periodo == '1')
                        me.filtroCambioPeriodo = preData
                    }
                    me.periodosActivos = datos.filter(p => p.estado == '1').length;
                    // console.log("Períodos activos:", me.periodosActivos);
                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    me.$vs.loading.close()
                })
        },
        addPeriodo() {
            let me = this;
            if (me.userRoot) {
                me.id = 0
                me.popupActivo2 = true;
            } else {
                me.$vs.notify({
                    time: 8000,
                    text: 'No tiene permiso para agregar periodos escolares, consulte con el administradores.',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
            }
        },
        //para agregar periodo
        agregarPeriodo() {
            let me = this;
            let formData = new FormData();
            //validacion
            if (me.periodo.codigo_contrato == null || me.periodo.codigo_contrato == "" || me.periodo.codigo_contrato == undefined || me.periodo.codigo_contrato == "null") {
                me.$vs.notify({
                    text: 'Código de contrato obligatorio',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-check'
                })
                return
            }
            formData.append('id',                   me.id);
            formData.append('fecha_inicial',        me.periodo.fecha_inicial);
            formData.append('fecha_final',          me.periodo.fecha_final);
            formData.append('descripcion',          me.periodo.descripcion);
            formData.append('region_idregion',      me.periodo.region_idregion);
            formData.append('periodoescolar',       me.periodo.periodoescolar);
            formData.append('fhasta_limite',        me.periodo.toDate);
            formData.append('codigo_contrato',      me.periodo.codigo_contrato);
            //permisos reportes
            formData.append('reporte_contabilidad', me.periodo.reporte_contabilidad)
            formData.append('reporte_gerencia', me.periodo.reporte_gerencia)
            //pedidos
            formData.append('pedido_facturacion', me.periodo.pedido_facturacion);
            formData.append('pedido_gerencia', me.periodo.pedido_gerencia)
            formData.append('pedido_bodega', me.periodo.pedido_bodega);
            formData.append('pedido_asesor', me.periodo.pedido_asesor);
            //fichero de mercado
            formData.append('permiso_fichero_mercado', me.periodo.permiso_fichero_mercado);
            //obsequios
            formData.append('obsequios_admin', me.periodo.obsequios_admin);
            formData.append('obsequios_facturador', me.periodo.obsequios_facturador);
            formData.append('obsequios_gerencia', me.periodo.obsequios_gerencia);
            formData.append('obsequio_asesor', me.periodo.obsequio_asesor);
            //cambiar periodo
            formData.append('cambiar_periodo', me.periodo.cambiar_periodo);
            formData.append('porcentaje_descuento', parseInt(me.periodo.porcentaje_descuento));
            formData.append('maximo_porcentaje_autorizado', parseInt(me.periodo.maximo_porcentaje_autorizado));
            formData.append('porcentaje_obsequio', parseInt(me.periodo.porcentaje_obsequio));
            //sistema contable (Perseo, Contifico o ambos)
            if (!me.periodo.sistemas_contables.length) {
                me.$vs.notify({ text: 'Elija al menos un sistema contable', color: 'warning', iconPack: 'feather', icon: 'icon-alert-triangle' })
                return
            }
            formData.append('sistemas_contables', me.periodo.sistemas_contables.join(','));
            me.$vs.loading()
            this.$http.post(this.$server_url + 'periodo', formData)
                .then(res => {
                    me.getAdmin();
                    me.cargarSistemasContables();
                    me.popupActivo1 = false
                    me.popupActivo2 = false
                    me.$vs.loading.close()
                    me.$vs.notify({
                        text: 'Periodo guardado exitosamente',
                        color: 'success',
                        iconPack: 'feather',
                        icon: 'icon-check'
                    })
                })
                .catch(err => {
                    me.$vs.loading.close()
                    let d = err && err.response && err.response.data
                    me.$vs.notify({
                        text: (d && d.message) ? d.message : 'No se pudo guardar el período',
                        color: 'danger',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    })
                })
        },
        openModal(data = {}) {
            let me = this;
            if (me.userRoot) {
                this.popupActivo1                   = true;
                this.id                             = data.idperiodoescolar;
                this.titleModal                     = "Modificar Periodo";
                this.periodo.fecha_inicial          = data.fecha_inicial;
                this.periodo.fecha_final            = data.fecha_final;
                this.periodo.descripcion            = data.descripcion;
                this.periodo.region_idregion        = data.region_idregion;
                this.periodo.periodoescolar         = data.periodoescolar;
                this.periodo.fromDate               = data.finicio_limite;
                this.periodo.toDate                 = data.fhasta_limite;
                this.periodo.codigo_contrato        = data.codigo_contrato
                //permisos de reporte
                this.periodo.reporte_contabilidad   = data.reporte_contabilidad
                this.periodo.reporte_gerencia       = data.reporte_gerencia
                //pedidos
                this.periodo.pedido_facturacion = data.pedido_facturacion
                this.periodo.pedido_gerencia = data.pedido_gerencia
                this.periodo.pedido_bodega = data.pedido_bodega
                this.periodo.pedido_asesor = data.pedido_asesor
                //fichero de mercado
                this.periodo.permiso_fichero_mercado = data.permiso_fichero_mercado
                //obsequios
                this.periodo.obsequios_admin = data.obsequios_admin
                this.periodo.obsequios_facturador = data.obsequios_facturador
                this.periodo.obsequios_gerencia = data.obsequios_gerencia
                this.periodo.obsequio_asesor = data.obsequio_asesor
                //cambiar periodo
                this.periodo.cambiar_periodo = data.cambiar_periodo
                this.periodo.porcentaje_descuento = data.porcentaje_descuento
                this.periodo.maximo_porcentaje_autorizado = data.maximo_porcentaje_autorizado
                this.periodo.porcentaje_obsequio = data.porcentaje_obsequio
                //sistema contable: los del periodo, o solo Perseo si nunca se configuro
                let ids = me.mapaSistemas[data.idperiodoescolar] || []
                this.periodo.sistemas_contables = ids.length ? ids.slice() : this.idsPerseo()
                me.popupActivo2 = true
            } else {
                me.$vs.notify({
                    time: 8000,
                    text: 'No tiene permiso para editar periodos escolares, consulte con el administrador.',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
            }
        },
        limpiarcampos() {
            this.id                           = 0;
            this.titleModal                   = "Crear Periodo";
            this.periodo.fecha_inicial        = "";
            this.periodo.fecha_final          = "";
            this.periodo.descripcion          = "";
            this.periodo.region_idregion      = "";
            this.periodo.periodoescolar       = "";
            this.periodo.fromDate             = "";
            this.periodo.toDate               = "";
            this.periodo.codigo_contrato      = "";
            //permisos reportes
            this.periodo.reporte_contabilidad = 0
            this.periodo.reporte_gerencia     = 0
            //pedidos
            this.periodo.pedido_facturacion   = 0
            this.periodo.pedido_gerencia      = 0
            this.periodo.pedido_bodega        = 0
            this.periodo.pedido_asesor        = 0
            //fichero de mercado
            this.periodo.permiso_fichero_mercado = 0
            //obsequios
            this.periodo.obsequios_admin      = 0
            this.periodo.obsequios_facturador = 0
            this.periodo.obsequios_gerencia   = 0
            this.periodo.obsequio_asesor      = 0
            //cambiar periodo
            this.periodo.cambiar_periodo      = 0
            this.periodo.porcentaje_descuento = 35
            this.periodo.maximo_porcentaje_autorizado = 45
            this.periodo.porcentaje_obsequio  = 2
            this.periodo.sistemas_contables   = this.idsPerseo()
        },
        // desactivar el estado de la tabla
        desactivar(idperiodoescolar) {
            let me = this;
            if (me.userRoot) {
                let me = this;
                let formData = new FormData();
                formData.append('idperiodoescolar', idperiodoescolar);
                me.$vs.loading()
                this.$http.post(this.$server_url + 'periodo/desactivar', formData)
                    .then(res => {
                        me.getAdmin();
                        me.$vs.loading.close()
                        me.$vs.notify({
                            text: 'Periodo  actualizado',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-check'
                        })
                    })
            } else {
                me.$vs.notify({
                    time: 8000,
                    text: 'No tiene permiso para desactivar periodos escolares, consulte con el administrador.',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
            }
        },
        activar(idperiodoescolar) {
            let me = this;
            if (me.userRoot) {
                let formData = new FormData();
                formData.append('idperiodoescolar', idperiodoescolar);
                me.$vs.loading()
                this.$http.post(this.$server_url + 'periodo/activar', formData)
                    .then(res => {
                        me.getAdmin();
                        me.$vs.loading.close()
                        me.$vs.notify({
                            text: 'Periodo  actualizado',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-check'
                        })
                    })
            } else {
                me.$vs.notify({
                    time: 8000,
                    text: 'No tiene permiso para activar periodos escolares, consulte con el administrador.',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
            }
        },
    },
}
</script>

<style scoped>
.features {
    display: flex;
    flex-direction: column;
}

.features li {
    display: flex;
    align-items: center;
    gap: 0.5rem;
}

.features li+* {
    margin-top: 0.75rem;
}

.features .icon {
    background-color: #1FCAC5;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: #fff;
    border-radius: 50%;
    width: 20px;
    height: 20px;
}

.features .icon svg {
    width: 14px;
    height: 14px;
}

.features+* {
    margin-top: 1.25rem;
}
</style>

<style>
/* Períodos (Instituciones → Períodos): mismo patrón visual que Empresas y Sistema Contable, en el azul de la plataforma. Prefijo pe-. */
.pe { --pe-primario: #046AE7; --pe-suave: #e6f0fd; --pe-borde: #e8eaf1; --pe-texto: #2c3e50; --pe-muted: #6b7388; }
.pe-header { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px; margin: 16px 0; padding: 16px 20px; background: #eef5fe; border: 1px solid #c3dafb; border-left: 4px solid var(--pe-primario); border-radius: 10px; box-shadow: 0 4px 18px rgba(34, 41, 47, .06); }
.pe-titulo { display: flex; align-items: center; gap: 14px; }
.pe-titulo-icono { width: 44px; height: 44px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 20px; color: #fff; background: var(--pe-primario); box-shadow: 0 6px 14px rgba(4, 106, 231, .3); }
.pe-titulo h3 { margin: 0; font-size: 18px; font-weight: 800; color: var(--pe-texto); }
.pe-titulo span { font-size: 13px; color: var(--pe-muted); }
.pe-btn-nuevo { display: inline-flex; align-items: center; gap: 8px; padding: 11px 20px; border: none; border-radius: 8px; font-size: 14px; font-weight: 700; color: #fff; cursor: pointer; background: #28c76f; box-shadow: 0 6px 16px rgba(40, 199, 111, .3); }
.pe-btn-nuevo:hover { background: #20b060; }
.pe-resumen { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; margin-bottom: 12px; }
.pe-stat { display: flex; align-items: center; gap: 12px; padding: 12px 16px; background: #fff; border: 1px solid var(--pe-borde); border-radius: 10px; box-shadow: 0 4px 18px rgba(34, 41, 47, .06); }
.pe-stat > i { width: 38px; height: 38px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 16px; color: var(--c); background: #f5f6fa; border: 1px solid var(--c); }
.pe-stat b { display: block; font-size: 20px; line-height: 1.1; color: var(--pe-texto); }
.pe-stat span { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; color: var(--pe-muted); }
.pe-asignacion { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px 24px; margin-bottom: 10px; padding: 18px 22px; background: #fff7e6; border: 1px solid #f7c873; border-left: 6px solid #ff9f43; border-radius: 10px; box-shadow: 0 4px 18px rgba(255, 159, 67, .18); }
.pe-asignacion-cab { display: flex; align-items: center; gap: 14px; }
.pe-asignacion-icono { width: 44px; height: 44px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 19px; color: #fff; background: #ff9f43; flex: 0 0 auto; }
.pe-asignacion-cab b { display: block; font-size: 16px; font-weight: 800; color: #7a4100; }
.pe-asignacion-cab span { font-size: 13px; color: #8a6a3c; }
.pe-asignacion-lista { display: flex; flex-wrap: wrap; gap: 10px; }
.pe-asignacion-item { display: inline-flex; align-items: center; gap: 8px; padding: 9px 18px; font-size: 15px; font-weight: 800; color: #fff; background: #046AE7; border-radius: 8px; box-shadow: 0 4px 12px rgba(4, 106, 231, .3); }
.pe-asignacion-item i { font-size: 14px; }
.pe-chip { display: inline-block; margin: 2px 4px 2px 0; padding: 3px 10px; font-size: 12.5px; font-weight: 600; color: #334155; background: #eef2f7; border: 1px solid #d5dde8; border-radius: 12px; }
.pe-chip-ok { color: #0d5c2e; background: #d4f5e2; border-color: #8fdcae; }
.pe-chip-oscuro { color: #fff; background: #475569; border-color: #475569; }
/* Tabla: filas tipo tarjeta */
.pe-tabla .vs-table--tbody-table { border-collapse: separate; border-spacing: 0 12px; }
.pe-tabla .vs-table--tbody-table .tr-values td { background: #fff; padding: 26px 24px; vertical-align: top; border-top: 1px solid var(--pe-borde); border-bottom: 1px solid var(--pe-borde); }
.pe-tabla .vs-table--tbody-table .tr-values td:first-child { border-left: 4px solid #28c76f; border-radius: 8px 0 0 8px; padding-left: 30px; }
.pe-tabla .vs-table--tbody-table .tr-values td:last-child { border-right: 1px solid var(--pe-borde); border-radius: 0 8px 8px 0; padding-right: 30px; }
.pe-tabla .pe-fila-inactiva td { background: #f8f9fb !important; }
.pe-tabla .pe-fila-inactiva td:first-child { border-left-color: #ea5455 !important; }
.pe-tabla .vs-table--thead th { font-size: 12px; text-transform: uppercase; letter-spacing: .05em; color: var(--pe-muted); }
.pe-periodo-top { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
.pe-id { font-family: Consolas, monospace; font-weight: 700; color: var(--pe-muted); }
.pe-region { padding: 2px 10px; font-size: 11.5px; font-weight: 800; text-transform: uppercase; letter-spacing: .04em; border-radius: 4px; border: 1px solid; }
.pe-region-sierra { color: #0b5d75; background: #d9f3f7; border-color: #9fd9e3; }
.pe-region-costa { color: #8a5200; background: #fff1d6; border-color: #f2c48a; }
.pe-periodo-nombre { font-size: 16px; font-weight: 800; color: var(--pe-texto); }
.pe-periodo-desc { font-size: 13.5px; color: var(--pe-muted); margin: 2px 0 12px; }
.pe-kv { display: flex; align-items: center; gap: 10px; margin-top: 8px; font-size: 13.5px; }
.pe-k { font-size: 11.5px; font-weight: 800; text-transform: uppercase; letter-spacing: .04em; color: var(--pe-muted); min-width: 108px; }
.pe-v { color: var(--pe-texto); font-weight: 600; }
.pe-codigo { padding: 1px 8px; font-family: Consolas, monospace; font-size: 13px; font-weight: 700; color: #0553b8; background: var(--pe-suave); border-radius: 4px; }
.pe-pct { display: flex; justify-content: space-between; align-items: baseline; gap: 14px; padding: 8px 0; border-bottom: 1px dotted #dbe1ea; font-size: 13px; }
.pe-pct:last-child { border-bottom: none; }
.pe-pct span { color: var(--pe-muted); font-weight: 600; }
.pe-pct b { font-size: 15px; color: var(--pe-texto); }
.pe-sistema { display: block; width: max-content; margin-bottom: 8px; padding: 6px 14px; font-size: 12.5px; font-weight: 800; color: #fff; background: #475569; border-radius: 4px; }
.pe-sistema-perseo { background: #046AE7; }
.pe-sistema-contifico { background: #0d7a3c; }
.pe-perm { display: flex; gap: 12px; align-items: baseline; padding: 7px 0; border-bottom: 1px dotted #dbe1ea; }
.pe-perm-k { flex: 0 0 74px; font-size: 11.5px; font-weight: 800; text-transform: uppercase; letter-spacing: .04em; color: var(--pe-muted); }
.pe-perm-v { flex: 1; }
.pe-vacio { color: #a3a9bd; }
.pe-estado { display: inline-block; padding: 6px 14px; font-size: 12.5px; font-weight: 800; border-radius: 4px; border: 1px solid; }
.pe-estado-ok { color: #0d5c2e; background: #d4f5e2; border-color: #8fdcae; }
.pe-estado-off { color: #8a1f1f; background: #fde2e2; border-color: #f0a3a3; }
.pe-acciones { display: flex; gap: 12px; align-items: center; }
.pe-ico { width: 38px; height: 38px; display: inline-flex; align-items: center; justify-content: center; font-size: 15px; background: #fff; border: 1px solid #cbd5e1; border-radius: 6px; cursor: pointer; color: #475569; }
.pe-ico:hover { background: #f1f5f9; }
.pe-ico-editar { color: #046AE7; border-color: #9cc3f2; }
.pe-ico-ok { color: #0d7a3c; border-color: #8fdcae; }
.pe-ico-peligro { color: #c62828; border-color: #f0a3a3; }
/* Modal */
.pe-popup .vs-popup { width: 820px; max-width: 96vw; border-radius: 14px; overflow: visible; }
.pe-popup .vs-popup--header { position: relative; min-height: 52px; padding-right: 60px; border-radius: 14px 14px 0 0; background: #046AE7; }
.pe-popup .vs-popup--title { width: 100%; }
.pe-popup .vs-popup--title h3 { color: #fff; font-weight: 800; font-size: 16px; }
.pe-popup .vs-popup--close { position: absolute !important; top: 50% !important; right: 14px !important; transform: translateY(-50%) !important; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; border-radius: 50%; background: #fff; color: #046AE7; box-shadow: 0 2px 8px rgba(0, 0, 0, .25); cursor: pointer; z-index: 5; }
.pe-popup .vs-popup--close:hover { background: #fde8e8; color: #d12e2e; transform: translateY(-50%) scale(1.08) !important; }
.pe-popup .vs-popup--content { max-height: 78vh; padding: 18px 20px; border-radius: 0 0 14px 14px; background: #f7f7fb; }
.pe-seccion { margin-bottom: 14px; padding: 16px 18px; background: #fff; border: 1px solid #e8eaf1; border-radius: 12px; }
.pe-seccion-titulo { margin-bottom: 12px; padding-bottom: 8px; font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: .05em; color: #046AE7; border-bottom: 1px solid #eef0f6; }
.pe-seccion-titulo i { margin-right: 6px; }
.pe-seccion-aviso { border-left: 4px solid #ff9f43; }
.pe-seccion-contable { border-left: 4px solid #046AE7; }
.pe-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 16px; }
.pe-grid3 { grid-template-columns: repeat(3, 1fr); }
.pe-ancho { grid-column: 1 / -1; }
.pe-campo label { display: block; margin-bottom: 5px; font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: .04em; color: #6b7388; }
.pe-input { width: 100%; height: 42px; padding: 0 12px; font-family: inherit; font-size: 14.5px; color: #1e293b; background: #fbfbfe; border: 1px solid #e0e3ec; border-radius: 8px; outline: none; transition: border-color .15s, box-shadow .15s; }
.pe-input:focus { border-color: #046AE7; box-shadow: 0 0 0 3px rgba(4, 106, 231, .15); background: #fff; }
/* El % va pegado al número: se repite el valor invisible para que el símbolo quede justo a su lado (solo visual) */
.pe-input-pct { position: relative; }
.pe-input-pct .pe-pct-simbolo { position: absolute; left: 13px; top: 0; bottom: 0; display: flex; align-items: center; font-size: 14.5px; font-weight: 700; color: #6b7388; pointer-events: none; white-space: pre; }
.pe-input-pct .pe-pct-simbolo i { visibility: hidden; font-style: normal; font-weight: 400; }
.pe-segmento { display: inline-flex; padding: 3px; background: #f1f3f9; border-radius: 10px; }
.pe-segmento button { padding: 8px 20px; font-size: 14px; font-weight: 700; color: #6b7280; background: transparent; border: none; border-radius: 8px; cursor: pointer; }
.pe-segmento button.pe-on { color: #fff; background: #046AE7; box-shadow: 0 2px 6px rgba(4, 106, 231, .3); }
.pe-segmento button.pe-on.pe-off { background: #8a91a5; box-shadow: none; }
.pe-segmento-sn button { padding: 6px 18px; }
.pe-permiso { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 0; border-bottom: 1px dotted #dbe1ea; font-size: 14px; color: #2c3e50; }
.pe-permiso:last-child { border-bottom: none; }
.pe-botones { display: flex; gap: 14px; margin-top: 6px; }
.pe-btn { padding: 11px 26px; font-size: 14px; font-weight: 700; border-radius: 8px; cursor: pointer; border: 1px solid transparent; }
.pe-btn-guardar { color: #fff; background: #046AE7; box-shadow: 0 6px 14px rgba(4, 106, 231, .28); }
.pe-btn-guardar:hover { background: #0555bd; }
.pe-btn-cancelar { color: #c62828; background: #fff; border-color: #f0a3a3; }
/* Sistema contable (selector de botones con casilla) */
.psc-ayuda { margin: 0 0 10px; font-size: 13px; color: #64748b; }
.psc-opciones { display: flex; flex-wrap: wrap; gap: 12px; }
.psc-opcion { display: inline-flex; align-items: center; gap: 8px; padding: 10px 20px; font-size: 15px; font-weight: 700; color: #475569; background: #fff; border: 1px solid #cbd5e1; border-radius: 8px; cursor: pointer; }
.psc-opcion:hover { background: #f1f5f9; }
.psc-opcion-on { color: #fff; background: #046AE7; border-color: #046AE7; }
.psc-opcion-on:hover { background: #0555bd; }
.psc-vacio, .psc-error { display: block; margin-top: 6px; font-size: 13px; color: #c62828; }
</style>
