<template>
<!-- Tabla única de documentos y abonos del cliente (Perseo + Contífico + plataforma). Solo lectura.
     Los datos vienen de api/cobranzas/unificadas/documentos y /abonos (CobranzasUnificadasController), con una columna de origen. -->
<div class="cut">
    <div class="cut-cabecera">
        <div class="cut-titulo">Documentos y abonos del cliente</div>
        <div class="cut-vistas">
            <button type="button" class="cut-btn" :class="{ 'cut-btn-activo': vista === 'documentos' }" @click="vista = 'documentos'; pagina = 1">
                Documentos <span class="cut-cuenta">{{ docs.length }}</span>
            </button>
            <button type="button" class="cut-btn" :class="{ 'cut-btn-activo': vista === 'abonos' }" @click="vista = 'abonos'; pagina = 1">
                Abonos <span class="cut-cuenta">{{ abonos.length }}</span>
            </button>
        </div>
    </div>

    <div class="cut-filtros">
        <div class="cut-origenes">
            <span class="cut-etq">Mostrar:</span>
            <button type="button" class="cut-chip" :class="{ 'cut-chip-activo': filtroOrigen === 'todos' }" @click="filtroOrigen = 'todos'; pagina = 1">Todos ({{ lista.length }})</button>
            <button v-for="o in origenesDisponibles" :key="o.clave" type="button" class="cut-chip" :class="['cut-chip-' + o.clave, { 'cut-chip-activo': filtroOrigen === o.clave }]" @click="filtroOrigen = o.clave; pagina = 1">
                {{ o.nombre }} ({{ o.cantidad }})
            </button>
        </div>
        <div class="cut-acciones">
            <input class="cut-buscar" type="text" v-model="busqueda" @input="pagina = 1" :placeholder="vista === 'documentos' ? 'Buscar documento o factura' : 'Buscar comprobante o cuenta'" />
            <button type="button" class="cut-btn" :disabled="cargando" @click="cargar"><i class="feather icon-refresh-cw"></i> {{ cargando ? 'Actualizando…' : 'Actualizar' }}</button>
        </div>
    </div>

    <div v-if="error" class="cut-aviso">{{ error }}</div>
    <div v-else-if="cargando && !cargado" class="cut-vacio">Cargando documentos…</div>

    <!-- DOCUMENTOS -->
    <div v-else-if="vista === 'documentos'" class="cut-tabla-wrap">
        <table class="cut-tabla" :class="{ 'cut-hay-abiertas': hayAbiertas(abiertos) }">
            <thead>
                <tr>
                    <th style="width:34px"></th>
                    <th>Origen</th><th>Documento</th><th>Fecha</th><th>Factura</th>
                    <th class="r">Total</th><th v-if="hayDevuelto" class="r">Devuelto</th><th class="r">Abonado</th><th class="r">Saldo</th><th>Estado</th>
                </tr>
            </thead>
            <tbody>
                <tr v-if="!visibles.length"><td :colspan="hayDevuelto ? 10 : 9" class="cut-vacio">No hay documentos con ese filtro.</td></tr>
                <template v-for="d in visibles">
                    <tr :key="d.ven_codigo" class="cut-fila" :class="{ 'cut-fila-abierta': abiertos[d.ven_codigo] }" @click="alternar(d.ven_codigo)">
                        <td class="cut-flecha"><i class="feather" :class="abiertos[d.ven_codigo] ? 'icon-chevron-down' : 'icon-chevron-right'"></i></td>
                        <td><span class="cut-origen" :class="'cut-origen-' + d.origen">{{ nombreOrigen(d.origen) }}</span></td>
                        <td><b class="cut-mono">{{ d.ven_codigo }}</b><div class="cut-muted">{{ d.tipo }}<span v-if="d.egreso_contifico" class="cut-marca">Egreso en Contífico</span></div></td>
                        <td class="cut-nowrap">{{ soloFecha(d.fecha) }}</td>
                        <td class="cut-mono">{{ d.factura || '—' }}</td>
                        <td class="r">{{ dinero(d.total) }}</td>
                        <td v-if="hayDevuelto" class="r">{{ d.devuelto > 0 ? dinero(d.devuelto) : '—' }}</td>
                        <td class="r">{{ dinero(d.abonado) }}</td>
                        <td class="r"><b :class="{ 'cut-saldo-pendiente': d.saldo > 0.005 }">{{ dinero(d.saldo) }}</b></td>
                        <td><span class="cut-estado" :class="'cut-estado-' + d.estado_clase">{{ d.estado }}</span></td>
                    </tr>
                    <tr v-if="abiertos[d.ven_codigo]" :key="d.ven_codigo + '-det'" class="cut-detalle">
                        <td></td>
                        <td :colspan="hayDevuelto ? 9 : 8">
                            <div v-if="d.pre_contifico || d.factura_total !== null" class="cut-detalle-datos">
                                <span v-if="d.pre_contifico"><b>Pre-factura en Contífico:</b> {{ d.pre_contifico }}</span>
                                <span v-if="d.factura_total !== null"><b>Factura de Contífico:</b> {{ d.factura }} · total {{ dinero(d.factura_total) }} · saldo {{ dinero(d.factura_saldo) }}</span>
                            </div>
                            <div class="cut-acciones-fila">
                                <span class="cut-acc-titulo">Acciones</span>
                                <template v-if="d.origen === 'contifico' && contificoActivo">
                                    <button type="button" class="cut-btn cut-btn-contifico" :disabled="actualizando" @click.stop="$emit('actualizar-contifico')"><i class="fas fa-sync" :class="{ 'fa-spin': actualizando }"></i> Actualizar desde Contífico</button>
                                    <button type="button" class="cut-btn" @click.stop="alternarEnlace(d)"><i class="fas fa-link"></i> {{ d.factura ? 'Corregir enlace de factura' : 'Enlazar factura' }}</button>
                                </template>
                                <button type="button" class="cut-btn cut-btn-ok" :disabled="!!motivoSinAbono(d)" :title="motivoSinAbono(d)" @click.stop="$emit('nuevo-abono', d)"><i class="fas fa-plus"></i> Nuevo abono</button>
                                <span v-if="d.origen === 'contifico' && !contificoActivo" class="cut-motivo"><i class="fas fa-power-off"></i> Contífico está desactivado para este período: solo consulta.</span>
                                <span v-if="motivoSinAbono(d)" class="cut-motivo"><i class="fas fa-info-circle"></i> {{ motivoSinAbono(d) }}</span>
                            </div>
                            <div v-if="enlaceAbierto === d.ven_codigo" class="cut-enlace">
                                <label class="cut-etq">Número de la factura en Contífico</label>
                                <input class="cut-buscar" type="text" v-model.trim="numeroEnlace" placeholder="001-001-000000123" maxlength="30" @keyup.enter="enlazar(d)" />
                                <button type="button" class="cut-btn cut-btn-activo" :disabled="enlazando || !numeroEnlace" @click.stop="enlazar(d)">{{ enlazando ? 'Enlazando…' : 'Enlazar' }}</button>
                                <button type="button" class="cut-btn" @click.stop="enlaceAbierto = null">Cancelar</button>
                                <span class="cut-muted">Solo enlaza la factura con la pre-factura; no modifica nada en Contífico.</span>
                            </div>
                            <div v-if="abonosDe(d.ven_codigo).length" class="cut-mini-wrap">
                                <table class="cut-mini">
                                    <thead><tr><th>Origen</th><th>Abono N°</th><th>Fecha</th><th>Tipo</th><th>Comprobante</th><th>Cuenta</th><th class="r">Aplicado a este documento</th></tr></thead>
                                    <tbody>
                                        <tr v-for="a in abonosDe(d.ven_codigo)" :key="a.abono_id">
                                            <td><span class="cut-origen" :class="'cut-origen-' + a.origen">{{ nombreOrigen(a.origen) }}</span></td>
                                            <td>{{ a.abono_id }}</td><td class="cut-nowrap">{{ soloFecha(a.fecha) }}</td><td>{{ a.tipo_nombre }}</td><td>{{ a.comprobante || '—' }}</td><td>{{ a.cuenta || '—' }}</td>
                                            <td class="r"><b>{{ dinero(a.aplicadoA) }}</b></td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                            <div v-else class="cut-muted">Este documento no tiene abonos con distribución registrada.</div>
                        </td>
                    </tr>
                </template>
            </tbody>
            <tfoot v-if="visibles.length">
                <tr>
                    <td></td><td colspan="4" class="r"><b>Total de los {{ filtrados.length }} documento(s) filtrados</b></td>
                    <td class="r"><b>{{ dinero(suma('total')) }}</b></td><td v-if="hayDevuelto" class="r"><b>{{ dinero(suma('devuelto')) }}</b></td>
                    <td class="r"><b>{{ dinero(suma('abonado')) }}</b></td><td class="r"><b>{{ dinero(suma('saldo')) }}</b></td><td></td>
                </tr>
            </tfoot>
        </table>
    </div>

    <!-- ABONOS -->
    <div v-else class="cut-tabla-wrap">
        <table class="cut-tabla" :class="{ 'cut-hay-abiertas': hayAbiertas(abonosAbiertos) }">
            <thead><tr><th style="width:34px"></th><th>Origen</th><th>Abono N°</th><th>Fecha</th><th>Tipo</th><th class="r">Valor</th><th>Estado</th><th>Detalles</th></tr></thead>
            <tbody>
                <tr v-if="!visibles.length"><td colspan="8" class="cut-vacio">No hay abonos con ese filtro.</td></tr>
                <template v-for="a in visibles">
                    <tr :key="a.abono_id" class="cut-fila" :class="{ 'cut-fila-abierta': abonosAbiertos[a.abono_id] }" @click="alternarAbono(a.abono_id)">
                        <td class="cut-flecha"><i class="feather" :class="abonosAbiertos[a.abono_id] ? 'icon-chevron-down' : 'icon-chevron-right'"></i></td>
                        <td><span class="cut-origen" :class="'cut-origen-' + a.origen">{{ nombreOrigen(a.origen) }}</span></td>
                        <td><b>{{ a.abono_id }}</b></td>
                        <td class="cut-nowrap">{{ soloFecha(a.fecha) }}</td>
                        <td>{{ a.tipo_nombre }}</td>
                        <td class="r"><b>{{ dinero(a.valor) }}</b></td>
                        <td><span class="cut-estado" :class="'cut-estado-' + a.estado_clase">{{ a.estado }}</span></td>
                        <td><button type="button" class="cut-btn cut-btn-chico" @click.stop="alternarAbono(a.abono_id)"><i class="fas" :class="abonosAbiertos[a.abono_id] ? 'fa-eye-slash' : 'fa-eye'"></i> {{ abonosAbiertos[a.abono_id] ? 'Ocultar' : 'Ver detalles' }}</button></td>
                    </tr>
                    <tr v-if="abonosAbiertos[a.abono_id]" :key="a.abono_id + '-det'" class="cut-detalle">
                        <td></td>
                        <td colspan="7">
                            <div class="cut-detalle-datos">
                                <span><b>Comprobante:</b> {{ a.comprobante || '—' }}</span>
                                <span><b>Cuenta:</b> {{ a.cuenta || '—' }}</span>
                                <span v-if="a.cheque_numero"><b>Cheque N°:</b> {{ a.cheque_numero }}</span>
                            </div>
                            <div v-if="a.aplicado.length" class="cut-mini-wrap">
                                <table class="cut-mini">
                                    <thead><tr><th>Documento al que se aplicó</th><th>Tipo</th><th>Factura</th><th class="r">Valor aplicado</th></tr></thead>
                                    <tbody>
                                        <tr v-for="x in a.aplicado" :key="x.ven_codigo">
                                            <td><b class="cut-mono">{{ x.ven_codigo }}</b></td>
                                            <td>{{ tipoDoc(x.ven_codigo) }}</td>
                                            <td class="cut-mono">{{ facturaDoc(x.ven_codigo) }}</td>
                                            <td class="r"><b>{{ dinero(x.valor) }}</b></td>
                                        </tr>
                                    </tbody>
                                    <tfoot><tr><td colspan="3" class="r"><b>Total aplicado</b></td><td class="r"><b>{{ dinero(totalAplicado(a)) }}</b></td></tr></tfoot>
                                </table>
                                <div v-if="Math.abs(totalAplicado(a) - a.valor) > 0.005" class="cut-aviso-suave"><i class="fas fa-exclamation-triangle"></i> El valor aplicado ({{ dinero(totalAplicado(a)) }}) es distinto del valor del abono ({{ dinero(a.valor) }}).</div>
                            </div>
                            <div v-else class="cut-muted">Este abono no tiene distribución por documento registrada.</div>
                        </td>
                    </tr>
                </template>
            </tbody>
            <tfoot v-if="visibles.length">
                <tr><td></td><td colspan="4" class="r"><b>Total de los {{ filtrados.length }} abono(s) filtrados</b></td><td class="r"><b>{{ dinero(suma('valor')) }}</b></td><td colspan="2"></td></tr>
            </tfoot>
        </table>
    </div>

    <div v-if="totalPaginas > 1" class="cut-paginas">
        <button type="button" class="cut-btn" :disabled="pagina <= 1" @click="pagina--">Anterior</button>
        <span>Página <b>{{ pagina }}</b> de {{ totalPaginas }}</span>
        <button type="button" class="cut-btn" :disabled="pagina >= totalPaginas" @click="pagina++">Siguiente</button>
    </div>
</div>
</template>

<script>
export default {
    name: 'TablaDocumentosUnificada',
    props: {
        empresa: { type: Object, required: true },
        cliente: { type: String, required: true },   // cédula y/o RUC separados por |
        periodoSelect: { type: [Object, String], default: function () { return {}; } },
        refrescar: { type: Number, default: 0 },      // al cambiar, se vuelve a leer
        actualizando: { type: Boolean, default: false }, // la pantalla está sincronizando con Contífico
        // false = Contífico apagado (configuración del período) o empresa sin Contífico: el historial se ve, pero no se ofrece consultar ni enlazar
        contificoActivo: { type: Boolean, default: true }
    },
    data() {
        return { docs: [], abonos: [], cargando: false, cargado: false, error: '', vista: 'documentos', filtroOrigen: 'todos', busqueda: '', pagina: 1, tamano: 15, abiertos: {}, abonosAbiertos: {}, enlaceAbierto: null, numeroEnlace: '', enlazando: false };
    },
    computed: {
        periodoId() { return this.periodoSelect && typeof this.periodoSelect === 'object' ? this.periodoSelect.idperiodoescolar : ''; },
        lista() { return this.vista === 'documentos' ? this.docs : this.abonosConAplicado; },
        abonosConAplicado() { return this.abonos; },
        origenesDisponibles() {
            const cuenta = {};
            this.lista.forEach(x => { cuenta[x.origen] = (cuenta[x.origen] || 0) + 1; });
            return ['perseo', 'contifico', 'plataforma'].filter(k => cuenta[k]).map(k => ({ clave: k, nombre: this.nombreOrigen(k), cantidad: cuenta[k] }));
        },
        filtrados() {
            const q = this.busqueda.trim().toLowerCase();
            return this.lista.filter(x => {
                if (this.filtroOrigen !== 'todos' && x.origen !== this.filtroOrigen) return false;
                if (!q) return true;
                const texto = this.vista === 'documentos'
                    ? [x.ven_codigo, x.factura, x.tipo, x.pre_contifico].join(' ')
                    : [x.abono_id, x.comprobante, x.cuenta, x.tipo_nombre].join(' ');
                return texto.toLowerCase().indexOf(q) !== -1;
            });
        },
        totalPaginas() { return Math.max(1, Math.ceil(this.filtrados.length / this.tamano)); },
        visibles() { return this.filtrados.slice((this.pagina - 1) * this.tamano, this.pagina * this.tamano); },
        hayDevuelto() { return this.docs.some(d => d.devuelto > 0); }
    },
    watch: {
        refrescar() { this.cargar(); },
        cliente() { this.cargar(); },
        'empresa.id'() { this.cargar(); },
        vista() { this.filtroOrigen = 'todos'; },
        filtroOrigen() { this.pagina = 1; }
    },
    created() { this.cargar(); },
    methods: {
        cargar() {
            const me = this;
            if (!me.cliente || !me.empresa || !me.periodoId) return;
            me.cargando = true; me.error = '';
            const params = { empresa: me.empresa.id, periodo: me.periodoId, cliente: me.cliente };
            const base = me.$server_url + 'api/cobranzas/unificadas/';
            Promise.all([me.$http.get(base + 'documentos', { params: params }), me.$http.get(base + 'abonos', { params: params })])
                .then(rs => { me.docs = rs[0].data.documentos || []; me.abonos = rs[1].data.abonos || []; me.cargado = true; if (me.pagina > me.totalPaginas) me.pagina = 1; })
                .catch(() => { me.error = 'No se pudieron cargar los documentos del cliente. Pulse Actualizar para reintentar.'; })
                .then(() => { me.cargando = false; });
        },
        alternar(codigo) { this.$set(this.abiertos, codigo, !this.abiertos[codigo]); },
        hayAbiertas(mapa) { return Object.keys(mapa).some(k => mapa[k]); },
        alternarAbono(id) { this.$set(this.abonosAbiertos, id, !this.abonosAbiertos[id]); },
        docDe(codigo) { return this.docs.find(d => d.ven_codigo === codigo) || null; },
        tipoDoc(codigo) { const d = this.docDe(codigo); return d ? d.tipo : '—'; },
        facturaDoc(codigo) { const d = this.docDe(codigo); return d && d.factura ? d.factura : '—'; },
        totalAplicado(a) { return a.aplicado.reduce((s, x) => s + (parseFloat(x.valor) || 0), 0); },
        // Por qué no se puede crear un abono desde esta fila ('' = se puede). Cada origen usa solo sus propios métodos de cobro.
        motivoSinAbono(d) {
            if (d.origen === 'contifico') return 'Este documento se cobra en Contífico: el facturador registra el cobro allí y aquí se copia al actualizar.';
            if (d.idtipodoc === 1) return 'Las pre-facturas de Perseo son solo informativas: el abono se registra sobre las notas.';
            if (d.idtipodoc !== 3 && d.idtipodoc !== 4) return 'Este tipo de documento no se cobra con abonos.';
            if (d.saldo <= 0.005) return 'El documento no tiene saldo por cobrar.';
            return '';
        },
        alternarEnlace(d) {
            this.numeroEnlace = '';
            this.enlaceAbierto = this.enlaceAbierto === d.ven_codigo ? null : d.ven_codigo;
        },
        enlazar(d) {
            const me = this;
            if (me.enlazando || !me.numeroEnlace) return;
            me.enlazando = true;
            me.$http.post(me.$server_url + 'api/contifico/empresas/' + me.empresa.id + '/facturas/vincular', { ven_codigo: d.ven_codigo, numero_factura: me.numeroEnlace })
                .then(res => {
                    const avisos = (res.data.avisos || []).join(' ');
                    me.$vs.notify({ title: avisos ? 'Factura enlazada con aviso' : 'Factura enlazada', text: res.data.message + (avisos ? ' ' + avisos : ''), color: avisos ? 'warning' : 'success', iconPack: 'feather', icon: 'icon-check', time: 7000 });
                    me.enlaceAbierto = null; me.numeroEnlace = '';
                    me.$emit('actualizar-contifico');
                    me.cargar();
                })
                .catch(e => {
                    const data = e.response && e.response.data;
                    me.$vs.notify({ title: 'No se pudo enlazar', text: data && data.message ? data.message : 'Error al enlazar la factura', color: 'danger', iconPack: 'feather', icon: 'icon-alert-circle', time: 8000 });
                })
                .then(() => { me.enlazando = false; });
        },
        abonosDe(codigo) {
            const salida = [];
            this.abonos.forEach(a => {
                a.aplicado.forEach(x => { if (x.ven_codigo === codigo) salida.push(Object.assign({}, a, { aplicadoA: x.valor })); });
            });
            return salida;
        },
        suma(campo) { return this.filtrados.reduce((s, x) => s + (parseFloat(x[campo]) || 0), 0); },
        nombreOrigen(o) { return { perseo: 'Perseo', contifico: 'Contífico', plataforma: 'Plataforma' }[o] || o; },
        dinero(n) { return '$ ' + (parseFloat(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); },
        soloFecha(f) { return f ? String(f).substring(0, 10) : ''; }
    }
}
</script>

<style>
/* Tabla única de cobranzas. Contenedores y botones con esquinas poco redondeadas, etiquetas en negrita y de buen contraste. */
.cut { background: #fff; border-radius: 5px; box-shadow: 0 2px 12px rgba(0,0,0,.08); padding: 20px 16px; margin-top: 20px; }
.cut-cabecera { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 16px; }
.cut-titulo { font-size: 19px; font-weight: 700; color: #1e293b; }
.cut-vistas { display: flex; gap: 8px; }
.cut-btn { display: inline-flex; align-items: center; gap: 7px; padding: 8px 16px; border-radius: 5px; border: 1px solid #b6c2d4; background: #fff; color: #1e3a5f; font-size: 14px; font-weight: 600; cursor: pointer; }
.cut-btn:hover:not(:disabled) { background: #eef3fa; border-color: #1e6fd9; }
.cut-btn-chico { padding: 5px 12px; font-size: 13px; }
.cut-btn:disabled { opacity: .5; cursor: not-allowed; }
.cut-btn-activo { background: #1e6fd9; border-color: #1e6fd9; color: #fff; }
.cut-btn-activo:hover:not(:disabled) { background: #1a5fb9; color: #fff; }
.cut-cuenta { background: rgba(0,0,0,.12); border-radius: 4px; padding: 0 8px; font-size: 13px; }
.cut-btn-activo .cut-cuenta { background: rgba(255,255,255,.28); }
.cut-filtros { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 14px; }
.cut-origenes { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.cut-etq { font-size: 14px; font-weight: 600; color: #475569; }
.cut-chip { padding: 6px 14px; border-radius: 4px; border: 1px solid #cbd5e1; background: #f8fafc; color: #334155; font-size: 14px; font-weight: 600; cursor: pointer; }
.cut-chip-activo { background: #334155; border-color: #334155; color: #fff; }
.cut-chip-perseo.cut-chip-activo { background: #5b3fd0; border-color: #5b3fd0; }
.cut-chip-contifico.cut-chip-activo { background: #0a7f90; border-color: #0a7f90; }
.cut-acciones { display: flex; align-items: center; gap: 10px; }
.cut-buscar { height: 38px; width: 260px; border: 1px solid #b6c2d4; border-radius: 5px; padding: 0 12px; font-size: 14px; }
.cut-buscar::placeholder { color: #94a3b8; opacity: 1; font-size: 14px; }
.cut-tabla-wrap { overflow-x: auto; }
.cut-tabla { width: 100%; border-collapse: collapse; font-size: 13.5px; color: #1e293b; }
.cut-tabla thead th { background: #f1f5f9; color: #334155; font-size: 12.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; padding: 10px 4px; border-bottom: 2px solid #cbd5e1; text-align: left; white-space: nowrap; }
.cut-tabla td { padding: 10px 4px; border-bottom: 1px solid #e2e8f0; vertical-align: middle; white-space: nowrap; }
.cut-tabla .r { text-align: right; }
.cut-tabla tfoot td { background: #f8fafc; border-top: 2px solid #cbd5e1; border-bottom: 0; font-size: 14.5px; }
.cut-fila { cursor: pointer; }
.cut-fila:hover { background: #f8fafc; }
.cut-flecha { color: #64748b; text-align: center; }
.cut-detalle td { white-space: normal; background: #f8fafc; border-bottom: 1px solid #cbd5e1; padding: 14px 16px; }
.cut-detalle-datos { display: flex; flex-wrap: wrap; gap: 22px; margin-bottom: 10px; font-size: 14px; }
.cut-mini { width: 100%; border-collapse: collapse; font-size: 13.5px; background: #fff; border: 1px solid #e2e8f0; }
.cut-mini th { background: #eef2f7; font-size: 12px; text-transform: uppercase; letter-spacing: .04em; padding: 8px 10px; text-align: left; color: #475569; }
.cut-mini td { padding: 8px 10px; border-top: 1px solid #e2e8f0; white-space: nowrap; }
.cut-mini .r { text-align: right; }
.cut-mono { font-family: Consolas, monospace; font-size: 13px; }
.cut-nowrap { white-space: nowrap; }
.cut-muted { color: #64748b; font-size: 14px; }
.cut-muted .cut-marca { display: table; margin-left: 0; margin-top: 3px; }
.cut-vacio { text-align: center; color: #64748b; padding: 22px 8px; font-size: 14.5px; }
.cut-aviso { padding: 12px 16px; border-radius: 5px; background: #fdecea; border: 1px solid #f5b5b0; color: #9b1c1c; font-size: 14px; font-weight: 600; }
.cut-saldo-pendiente { color: #b45309; }
.cut-marca { display: inline-block; margin-left: 8px; padding: 1px 8px; border-radius: 4px; background: #e0f2fe; color: #075985; border: 1px solid #a5d3ef; font-size: 12px; font-weight: 700; }
.cut-aplicado { display: inline-block; margin: 2px 8px 2px 0; padding: 2px 8px; border-radius: 4px; background: #f1f5f9; border: 1px solid #d5dde8; font-size: 13px; }
/* Origen y estado: negrita, buen contraste, esquinas de 4 px */
.cut-origen, .cut-estado { display: inline-block; padding: 4px 9px; border-radius: 4px; border: 1px solid transparent; font-size: 13px; font-weight: 700; line-height: 1.25; white-space: nowrap; }
.cut-origen-perseo { background: #ece6ff; color: #4527a8; border-color: #c9b9f5; }
.cut-origen-contifico { background: #d9f3f7; color: #075f6c; border-color: #9fd9e3; }
.cut-origen-plataforma { background: #e6eaf0; color: #2b394c; border-color: #c2ccd9; }
.cut-estado-ok { background: #dcf3e6; color: #135c37; border-color: #94d3ae; }
.cut-estado-warn { background: #fff0cf; color: #7a4a00; border-color: #f0cd7c; }
.cut-estado-info { background: #dbeafe; color: #1a3f8c; border-color: #a4c3f2; }
.cut-estado-muted { background: #e6eaf0; color: #2b394c; border-color: #c2ccd9; }
.cut-paginas { display: flex; justify-content: center; align-items: center; gap: 14px; margin-top: 16px; font-size: 14px; }
.cut-acciones-fila { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 12px; padding: 10px 12px; background: #fff; border: 1px solid #d5dde8; border-radius: 5px; }
.cut-acc-titulo { font-size: 12.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; color: #475569; margin-right: 4px; }
.cut-btn-ok { background: #1f8a4c; border-color: #1f8a4c; color: #fff; }
.cut-btn-ok:hover:not(:disabled) { background: #176b3a; border-color: #176b3a; color: #fff; }
.cut-btn-contifico { border-color: #0a7f90; color: #075f6c; }
.cut-btn-contifico:hover:not(:disabled) { background: #0a7f90; border-color: #0a7f90; color: #fff; }
.cut-motivo { font-size: 13.5px; font-weight: 600; color: #7a4a00; }
.cut-enlace { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 12px; padding: 10px 12px; background: #e6f6f8; border: 1px solid #9fd9e3; border-radius: 5px; }
.cut-aviso-suave { margin-top: 8px; padding: 8px 12px; border-radius: 4px; background: #fff0cf; border: 1px solid #f0cd7c; color: #7a4a00; font-size: 13.5px; font-weight: 700; }
.cut-mini tfoot td { background: #f8fafc; border-top: 2px solid #cbd5e1; }
/* Fila desplegada: resalta; las demás se atenúan (al pasar el cursor se aclaran) */
.cut-fila { transition: opacity .15s; }
.cut-hay-abiertas .cut-fila:not(.cut-fila-abierta) { opacity: .45; }
.cut-hay-abiertas .cut-fila:not(.cut-fila-abierta):hover { opacity: .85; }
.cut-fila-abierta td { background: #eef2f7; }
</style>
