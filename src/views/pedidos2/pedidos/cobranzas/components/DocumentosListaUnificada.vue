<template>
<!-- Lista de documentos (pre-facturas o notas) del cliente para los popups «Ver» y «Ver Detalles». Solo lectura.
     Recibe las filas de f_venta que ya carga la pantalla y las muestra con origen, factura, abonado y saldo. -->
<div class="dl">
    <div class="dl-cabecera">
        <div>
            <div class="dl-titulo">{{ titulo }}</div>
            <div class="dl-sub">{{ subtitulo }}</div>
            <div v-if="rucUnico" class="dl-ruc"><span>CI / RUC</span><b>{{ rucUnico }}</b></div>
        </div>
        <div class="dl-resumen">
            <div class="dl-kpi"><span>Documentos</span><b>{{ filtrados.length }}</b></div>
            <div class="dl-kpi"><span>Total</span><b>{{ dinero(suma('ven_valor')) }}</b></div>
            <div class="dl-kpi"><span>Abonado</span><b>{{ dinero(suma('ven_valor_abono')) }}</b></div>
            <div class="dl-kpi dl-kpi-alerta"><span>Saldo</span><b>{{ dinero(suma('saldo')) }}</b></div>
        </div>
    </div>

    <div class="dl-filtros">
        <div class="dl-chips">
            <span class="dl-etq">Mostrar:</span>
            <button type="button" class="dl-chip" :class="{ 'dl-chip-activo': filtroOrigen === 'todos' }" @click="filtroOrigen = 'todos'; pagina = 1">Todos ({{ filas.length }})</button>
            <button v-for="o in origenes" :key="o.clave" type="button" class="dl-chip" :class="{ 'dl-chip-activo': filtroOrigen === o.clave }" @click="filtroOrigen = o.clave; pagina = 1">{{ o.nombre }} ({{ o.cantidad }})</button>
        </div>
        <input class="dl-buscar" type="text" v-model="busqueda" @input="pagina = 1" placeholder="Buscar documento o factura" />
    </div>

    <div class="dl-tabla-wrap">
        <table class="dl-tabla">
            <thead>
                <tr>
                    <th>Origen</th><th>Documento</th><th>Factura</th><th>Fecha</th>
                    <th v-if="modo === 'prefacturas'" class="r">Sub. total</th>
                    <th class="r">Total</th><th class="r">Abonado</th><th class="r">Saldo</th><th>Estado</th>
                </tr>
            </thead>
            <tbody>
                <tr v-if="!visibles.length"><td :colspan="modo === 'prefacturas' ? 9 : 8" class="dl-vacio">No hay documentos con ese filtro.</td></tr>
                <tr v-for="f in visibles" :key="f.ven_codigo">
                    <td><span class="dl-origen" :class="'dl-origen-' + f.info.origen">{{ nombreOrigen(f.info.origen) }}</span></td>
                    <td>
                        <b class="dl-mono">{{ f.ven_codigo }}</b>
                        <div class="dl-muted">{{ f.tipoNombre }}<span v-if="f.info.egreso" class="dl-marca">Egreso en Contífico</span></div>
                        <div v-if="variosRuc" class="dl-muted">{{ f.ruc_cliente }}</div>
                    </td>
                    <td class="dl-mono">{{ f.info.factura || '—' }}</td>
                    <td class="dl-nowrap">{{ soloFecha(f.ven_fecha) }}</td>
                    <td v-if="modo === 'prefacturas'" class="r">{{ dinero(f.ven_subtotal) }}</td>
                    <td class="r">{{ dinero(f.ven_valor) }}</td>
                    <td class="r">{{ dinero(f.ven_valor_abono) }}</td>
                    <td class="r"><b :class="{ 'dl-pendiente': f.saldo > 0.005 }">{{ dinero(f.saldo) }}</b></td>
                    <td><span class="dl-estado" :class="'dl-estado-' + f.info.clase">{{ f.info.estado }}</span></td>
                </tr>
            </tbody>
        </table>
    </div>

    <div v-if="totalPaginas > 1" class="dl-paginas">
        <button type="button" class="dl-btn" :disabled="pagina <= 1" @click="pagina--">Anterior</button>
        <span>Página <b>{{ pagina }}</b> de {{ totalPaginas }}</span>
        <button type="button" class="dl-btn" :disabled="pagina >= totalPaginas" @click="pagina++">Siguiente</button>
    </div>
</div>
</template>

<script>
import { infoDocumento, nombreTipoDoc, NOMBRE_ORIGEN } from './origenDocumento.js';

export default {
    name: 'DocumentosListaUnificada',
    props: {
        documentos: { type: Array, default: function () { return []; } },
        titulo: { type: String, default: 'Documentos' },
        subtitulo: { type: String, default: '' },
        modo: { type: String, default: 'notas' } // 'prefacturas' o 'notas'
    },
    data() {
        return { filtroOrigen: 'todos', busqueda: '', pagina: 1, tamano: 10 };
    },
    computed: {
        filas() {
            return this.documentos.map(d => {
                const valor = parseFloat(d.ven_valor) || 0, abonado = parseFloat(d.ven_valor_abono) || 0;
                return Object.assign({}, d, { info: infoDocumento(d), tipoNombre: nombreTipoDoc(d.idtipodoc), saldo: Math.round((valor - abonado) * 100) / 100 });
            });
        },
        rucUnico() { const r = this.filas.map(f => f.ruc_cliente).filter((v, i, a) => v && a.indexOf(v) === i); return r.length === 1 ? r[0] : ''; },
        variosRuc() { return this.filas.map(f => f.ruc_cliente).filter((v, i, a) => v && a.indexOf(v) === i).length > 1; },
        origenes() {
            const cuenta = {};
            this.filas.forEach(f => { cuenta[f.info.origen] = (cuenta[f.info.origen] || 0) + 1; });
            return ['perseo', 'contifico', 'plataforma'].filter(k => cuenta[k]).map(k => ({ clave: k, nombre: NOMBRE_ORIGEN[k], cantidad: cuenta[k] }));
        },
        filtrados() {
            const q = this.busqueda.trim().toLowerCase();
            return this.filas.filter(f => {
                if (this.filtroOrigen !== 'todos' && f.info.origen !== this.filtroOrigen) return false;
                return !q || [f.ven_codigo, f.info.factura, f.ruc_cliente].join(' ').toLowerCase().indexOf(q) !== -1;
            });
        },
        totalPaginas() { return Math.max(1, Math.ceil(this.filtrados.length / this.tamano)); },
        visibles() { return this.filtrados.slice((this.pagina - 1) * this.tamano, this.pagina * this.tamano); },
        subtituloAuto() { return this.subtitulo; }
    },
    methods: {
        suma(campo) { return this.filtrados.reduce((s, f) => s + (parseFloat(f[campo]) || 0), 0); },
        nombreOrigen(o) { return NOMBRE_ORIGEN[o] || o; },
        dinero(n) { return '$ ' + (parseFloat(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); },
        soloFecha(f) { return f ? String(f).substring(0, 10) : ''; }
    }
}
</script>

<style>
/* Listas de documentos de los popups de Cobranzas Unificadas (esquinas de 4-5 px, etiquetas en negrita) */
.dl { padding: 4px 2px 8px; color: #1e293b; }
.dl-cabecera { display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 14px; margin-bottom: 16px; }
.dl-titulo { font-size: 20px; font-weight: 700; color: #1e293b; }
.dl-sub { font-size: 14px; color: #64748b; margin-top: 4px; }
.dl-ruc { display: inline-flex; align-items: baseline; gap: 8px; margin-top: 8px; padding: 4px 12px; border-radius: 4px; background: #f1f5f9; border: 1px solid #cbd5e1; font-size: 14px; color: #334155; }
.dl-ruc span { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; color: #64748b; }
.dl-ruc b { font-family: Consolas, monospace; font-size: 15px; color: #0f172a; }
.dl-resumen { display: flex; gap: 10px; flex-wrap: wrap; }
.dl-kpi { min-width: 120px; padding: 8px 14px; background: #f8fafc; border: 1px solid #d5dde8; border-left: 4px solid #1e6fd9; border-radius: 5px; display: flex; flex-direction: column; }
.dl-kpi span { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; color: #64748b; }
.dl-kpi b { font-size: 18px; color: #1e293b; }
.dl-kpi-alerta { border-left-color: #d97706; background: #fff8eb; }
.dl-kpi-alerta b { color: #b45309; }
.dl-filtros { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 14px; }
.dl-chips { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.dl-etq { font-size: 14px; font-weight: 600; color: #475569; }
.dl-chip { padding: 6px 14px; border-radius: 4px; border: 1px solid #cbd5e1; background: #f8fafc; color: #334155; font-size: 14px; font-weight: 600; cursor: pointer; }
.dl-chip-activo { background: #334155; border-color: #334155; color: #fff; }
.dl-buscar { height: 38px; width: 270px; border: 1px solid #b6c2d4; border-radius: 5px; padding: 0 12px; font-size: 14px; }
.dl-buscar::placeholder { color: #94a3b8; opacity: 1; }
.dl-tabla-wrap { overflow-x: auto; }
.dl-tabla { width: 100%; border-collapse: collapse; font-size: 14px; }
.dl-tabla thead th { background: #f1f5f9; color: #334155; font-size: 12.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; padding: 11px 8px; border-bottom: 2px solid #cbd5e1; text-align: left; white-space: nowrap; }
.dl-tabla td { padding: 10px 8px; border-bottom: 1px solid #e2e8f0; vertical-align: middle; white-space: nowrap; }
.dl-tabla tbody tr:hover td { background: #f8fafc; }
.dl-tabla .r { text-align: right; }
.dl-mono { font-family: Consolas, monospace; font-size: 13px; }
.dl-muted { color: #64748b; font-size: 13px; }
.dl-nowrap { white-space: nowrap; }
.dl-vacio { text-align: center; color: #64748b; padding: 22px 8px; }
.dl-pendiente { color: #b45309; }
.dl-marca { display: inline-block; margin-left: 8px; padding: 1px 8px; border-radius: 4px; background: #e0f2fe; color: #075985; border: 1px solid #a5d3ef; font-size: 12px; font-weight: 700; }
.dl-origen, .dl-estado { display: inline-block; padding: 4px 10px; border-radius: 4px; border: 1px solid transparent; font-size: 13px; font-weight: 700; line-height: 1.25; white-space: nowrap; }
.dl-origen-perseo { background: #ece6ff; color: #4527a8; border-color: #c9b9f5; }
.dl-origen-contifico { background: #d9f3f7; color: #075f6c; border-color: #9fd9e3; }
.dl-origen-plataforma { background: #e6eaf0; color: #2b394c; border-color: #c2ccd9; }
.dl-estado-ok { background: #dcf3e6; color: #135c37; border-color: #94d3ae; }
.dl-estado-warn { background: #fff0cf; color: #7a4a00; border-color: #f0cd7c; }
.dl-estado-info { background: #dbeafe; color: #1a3f8c; border-color: #a4c3f2; }
.dl-estado-muted { background: #e6eaf0; color: #2b394c; border-color: #c2ccd9; }
.dl-paginas { display: flex; justify-content: center; align-items: center; gap: 14px; margin-top: 16px; font-size: 14px; }
.dl-btn { padding: 8px 16px; border-radius: 5px; border: 1px solid #b6c2d4; background: #fff; color: #1e3a5f; font-size: 14px; font-weight: 600; cursor: pointer; }
.dl-btn:hover:not(:disabled) { background: #eef3fa; border-color: #1e6fd9; }
.dl-btn:disabled { opacity: .5; cursor: not-allowed; }
.dl-popup .vs-popup { width: 1150px !important; max-width: 96vw; }
</style>
