<template>
<div class="ic">
    <!-- Consulta -->
    <div class="ic-card ic-filtros">
        <div class="ic-campo ic-campo--periodo">
            <label class="ic-label">Periodo</label>
            <v-select :options="arregloPeriodos" label="periodoescolar" v-model="periodo" :clearable="false" placeholder="Seleccione un periodo" class="w-full" />
        </div>
        <div class="ic-campo">
            <label class="ic-label">Tipo de venta</label>
            <div class="ic-seg">
                <button v-for="t in tiposVenta" :key="t.v" :class="{ on: tipoVenta === t.v }" @click="tipoVenta = t.v; consultar()">{{ t.l }}</button>
            </div>
        </div>
        <div class="ic-acciones">
            <button class="ic-btn" :disabled="cargando || !periodo" @click="consultar">
                <feather-icon icon="RefreshCwIcon" svgClasses="h-4 w-4" /> {{ cargando ? 'Cargando...' : 'Recargar' }}
            </button>
            <button class="ic-btn ic-btn--verde" :disabled="!filtrados.length" @click="exportar">
                <feather-icon icon="DownloadIcon" svgClasses="h-4 w-4" /> Excel
            </button>
        </div>
        <p class="ic-nota">Pendiente de pagar = comisión − pagos de anticipo − cuota del convenio del año (convenio global ÷ años, si ya está pagada; lo pagado de más queda adelantado para los próximos años).</p>
    </div>

    <div v-if="!cargando && !contratos.length" class="ic-empty">{{ periodo ? 'No hay contratos en ' + periodo.periodoescolar + ' con ese tipo de venta.' : 'Seleccione un periodo.' }}</div>

    <template v-if="contratos.length">
        <!-- Asesores: filtra totales y contratos -->
        <div class="ic-card ic-asesores">
            <div class="ic-asesores__cab">
                <div>
                    <div class="ic-asesores__titulo">Asesores</div>
                    <div class="ic-asesores__resumen">{{ asesoresSelect.length ? asesoresSelect.length + ' seleccionado' + (asesoresSelect.length > 1 ? 's' : '') : 'Todos los asesores' }} · {{ base.length }} contratos</div>
                </div>
                <div class="ic-asesores__acc">
                    <input v-model="buscaAsesor" class="ic-input ic-input--sm" placeholder="Buscar asesor" />
                    <button class="ic-btn ic-btn--gris" :disabled="!asesoresSelect.length" @click="asesoresSelect = []">Ver todos</button>
                </div>
            </div>
            <div class="ic-chips">
                <button class="ic-chip" :class="{ on: !asesoresSelect.length }" @click="asesoresSelect = []">
                    <span class="ic-chip__av">★</span>Todos<span class="ic-chip__n">{{ contratos.length }}</span>
                </button>
                <button v-for="a in asesoresVisibles" :key="a.nombre" class="ic-chip" :class="{ on: asesoresSelect.includes(a.nombre) }" @click="alternarAsesor(a.nombre)">
                    <span class="ic-chip__av">{{ iniciales(a.nombre) }}</span>{{ a.nombre }}<span class="ic-chip__n">{{ a.n }}</span>
                </button>
            </div>
        </div>

        <!-- Pestañas -->
        <div class="ic-tabs">
            <button :class="{ on: tab === 'totales' }" @click="tab = 'totales'">Totales por asesor</button>
            <button :class="{ on: tab === 'contratos' }" @click="tab = 'contratos'">Contratos <span class="ic-tabs__n">{{ filtrados.length }}</span></button>
        </div>

        <!-- ===== Totales ===== -->
        <template v-if="tab === 'totales'">
            <div class="ic-kpis">
                <div class="ic-kpi"><span>Contratos</span><b>{{ base.length }}</b><small>{{ contar(base, 'Verificada') }} verificados · {{ base.length - contar(base, 'Verificada') }} estimados</small></div>
                <div class="ic-kpi"><span>Venta</span><b>{{ m(totGeneral.venta) }}</b></div>
                <div class="ic-kpi"><span>Comisión</span><b>{{ m(totGeneral.comision) }}</b></div>
                <div class="ic-kpi"><span>(−) Pagos de anticipo</span><b>{{ m(totGeneral.anticipo) }}</b></div>
                <div class="ic-kpi"><span>(−) Cuota convenio del año</span><b>{{ m(totGeneral.convenio_usado) }}</b></div>
                <div class="ic-kpi ic-kpi--pend"><span>Pendiente de pagar</span><b>{{ m(totGeneral.pendiente) }}</b></div>
                <div class="ic-kpi"><span>Convenio adelantado</span><b>{{ m(totGeneral.convenio_adelantado) }}</b><small>para los próximos años</small></div>
            </div>

            <div class="ic-card ic-sinpad ic-scroll">
                <div class="ic-titulo">Totales por asesor <span>clic en un asesor para ver sus contratos</span></div>
                <table class="ic-tabla">
                    <thead><tr><th>Asesor</th><th class="num">Contratos</th><th class="num">Venta</th><th class="num">Comisión</th><th class="num">(−) Anticipos</th><th class="num">(−) Cuota convenio del año</th><th class="num">Pendiente de pagar</th><th class="num">Convenio adelantado</th><th class="num">% cubierto</th></tr></thead>
                    <tbody>
                        <tr v-for="a in porAsesor" :key="a.asesor" class="ic-click" @click="verAsesor(a.asesor)">
                            <td>{{ a.asesor || 'Sin asesor' }}</td><td class="num">{{ a.n }}</td><td class="num">{{ m(a.venta) }}</td><td class="num">{{ m(a.comision) }}</td><td class="num">{{ m(a.anticipo) }}</td>
                            <td class="num">{{ m(a.convenio_usado) }}</td><td class="num"><b>{{ m(a.pendiente) }}</b></td><td class="num">{{ m(a.convenio_adelantado) }}</td><td class="num">{{ pct(a) }}</td>
                        </tr>
                    </tbody>
                    <tfoot>
                        <tr><td>Total</td><td class="num">{{ base.length }}</td><td class="num">{{ m(totGeneral.venta) }}</td><td class="num">{{ m(totGeneral.comision) }}</td><td class="num">{{ m(totGeneral.anticipo) }}</td>
                            <td class="num">{{ m(totGeneral.convenio_usado) }}</td><td class="num">{{ m(totGeneral.pendiente) }}</td><td class="num">{{ m(totGeneral.convenio_adelantado) }}</td><td class="num">{{ pct(totGeneral) }}</td></tr>
                    </tfoot>
                </table>
            </div>
        </template>

        <!-- ===== Contratos ===== -->
        <template v-if="tab === 'contratos'">
            <div class="ic-card ic-filtros">
                <div class="ic-campo ic-campo--ancho">
                    <label class="ic-label">Buscar contrato o institución</label>
                    <input v-model="busqueda" class="ic-input" placeholder="Escribe para filtrar" />
                </div>
                <div class="ic-campo">
                    <label class="ic-label">Estado</label>
                    <div class="ic-seg">
                        <button v-for="e in estados" :key="e.v" :class="{ on: estado === e.v }" @click="estado = e.v">{{ e.l }}</button>
                    </div>
                </div>
                <div class="ic-campo">
                    <label class="ic-label">Venta</label>
                    <div class="ic-seg">
                        <button v-for="e in ventas" :key="e.v" :class="{ on: venta === e.v }" @click="venta = e.v">{{ e.l }}</button>
                    </div>
                </div>
                <div class="ic-campo">
                    <label class="ic-label">Convenio</label>
                    <div class="ic-seg">
                        <button v-for="e in convenios" :key="e.v" :class="{ on: convenio === e.v }" @click="convenio = e.v">{{ e.l }}</button>
                    </div>
                </div>
                <div class="ic-campo">
                    <label class="ic-label">Anticipos</label>
                    <div class="ic-seg">
                        <button v-for="e in anticipos" :key="e.v" :class="{ on: anticipoF === e.v }" @click="anticipoF = e.v">{{ e.l }}</button>
                    </div>
                </div>
                <div class="ic-acciones" v-if="hayFiltros">
                    <button class="ic-btn ic-btn--gris" @click="limpiar">Limpiar filtros</button>
                </div>
            </div>

            <div class="ic-kpis">
                <div class="ic-kpi"><span>Contratos</span><b>{{ filtrados.length }}</b><small>{{ contar(filtrados, 'Verificada') }} verificados · {{ filtrados.length - contar(filtrados, 'Verificada') }} estimados</small></div>
                <div class="ic-kpi"><span>Venta</span><b>{{ m(tot.venta) }}</b></div>
                <div class="ic-kpi"><span>Comisión</span><b>{{ m(tot.comision) }}</b></div>
                <div class="ic-kpi"><span>(−) Anticipos</span><b>{{ m(tot.anticipo) }}</b></div>
                <div class="ic-kpi"><span>(−) Cuota convenio del año</span><b>{{ m(tot.convenio_usado) }}</b></div>
                <div class="ic-kpi ic-kpi--pend"><span>Pendiente de pagar</span><b>{{ m(tot.pendiente) }}</b></div>
            </div>

            <div class="ic-card ic-sinpad ic-scroll">
                <div class="ic-titulo">Contratos <span>clic en un contrato para ver sus pagos · clic en un encabezado para ordenar</span></div>
                <table class="ic-tabla">
                    <thead>
                        <tr>
                            <th v-for="col in columnas" :key="col.k" :class="{ num: col.num, 'ic-orden': true }" @click="ordenarPor(col.k)">
                                {{ col.l }}<span v-if="orden.k === col.k">{{ orden.asc ? ' ▲' : ' ▼' }}</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="c in ordenados" :key="c.contrato" class="ic-click" @click="abrir(c.contrato)">
                            <td class="ic-nowrap"><b>{{ c.contrato }}</b></td>
                            <td class="ic-inst">{{ c.institucion }}<div class="ic-sub" v-if="c.convenio">Convenio: {{ c.convenio.texto }}</div></td>
                            <td class="ic-ase">{{ c.asesor }}</td>
                            <td><span class="ic-badge" :class="c.tipo_venta === 'Verificada' ? 'ic-badge--verde' : 'ic-badge--amarillo'">{{ c.tipo_venta }}</span></td>
                            <td class="num">{{ m(c.venta) }}</td>
                            <td class="num">{{ c.porcentaje }}%</td>
                            <td class="num">{{ m(c.comision) }}</td>
                            <td class="num">{{ m(c.anticipo) }}</td>
                            <td class="num">{{ c.convenio ? m(c.convenio_global) : '' }}</td>
                            <td class="num">{{ c.convenio ? c.convenio_anios : '' }}</td>
                            <td class="num">{{ c.convenio ? m(c.convenio_pagado) : '' }}</td>
                            <td class="num">{{ m(c.convenio_usado) }}</td>
                            <td class="num"><b>{{ m(c.pendiente) }}</b></td>
                            <td class="num">{{ m(c.convenio_adelantado) }}</td>
                            <td class="num" :class="{ 't-rojo': c.pagado_de_mas > 0 }">{{ m(c.pagado_de_mas) }}</td>
                            <td><span class="ic-badge" :class="claseEstado(estadoDe(c))">{{ estadoDe(c) }}</span></td>
                        </tr>
                        <tr v-if="!ordenados.length"><td colspan="16" class="ic-sin">Ningún contrato con esos filtros.</td></tr>
                    </tbody>
                    <tfoot v-if="ordenados.length">
                        <tr><td colspan="4">Total</td><td class="num">{{ m(tot.venta) }}</td><td></td><td class="num">{{ m(tot.comision) }}</td><td class="num">{{ m(tot.anticipo) }}</td><td></td><td></td><td class="num">{{ m(tot.convenio_pagado) }}</td><td class="num">{{ m(tot.convenio_usado) }}</td><td class="num">{{ m(tot.pendiente) }}</td><td class="num">{{ m(tot.convenio_adelantado) }}</td><td class="num">{{ m(tot.pagado_de_mas) }}</td><td></td></tr>
                    </tfoot>
                </table>
            </div>
        </template>
    </template>

    <div>
        <vs-popup :title="'Contrato ' + contratoAbierto" :active.sync="popupDetalle">
            <div v-if="popupDetalle">
                <VerificarComisionContrato :contrato="contratoAbierto" />
            </div>
        </vs-popup>
    </div>
</div>
</template>

<script>
import vSelect from 'vue-select'
import VerificarComisionContrato from '@/views/pedidos/gerencia/reportes/VerificarComisionContrato.vue'
import { descargarExcel } from '@/views/pedidos/gerencia/reportes/excelConEstilo'

export default {
    name: 'InformacionContratos',
    components: { 'v-select': vSelect, VerificarComisionContrato },
    props: {
        arregloPeriodos: { type: Array, default: () => [] },
    },
    data() {
        return {
            periodo: null,
            tab: 'totales',
            tipoVenta: '2',
            tiposVenta: [{ v: '2', l: 'Lista' }, { v: '1', l: 'Directa' }, { v: '', l: 'Ambas' }],
            estados: [{ v: '', l: 'Todos' }, { v: 'Pendiente', l: 'Pendiente' }, { v: 'Cubierto', l: 'Cubierto' }, { v: 'Pagado de más', l: 'Pagado de más' }],
            ventas: [{ v: '', l: 'Todas' }, { v: 'Verificada', l: 'Verificada' }, { v: 'Estimada', l: 'Estimada' }],
            convenios: [{ v: '', l: 'Todos' }, { v: 'con', l: 'Con convenio' }, { v: 'sin', l: 'Sin convenio' }],
            anticipos: [{ v: '', l: 'Todos' }, { v: 'con', l: 'Con anticipo' }, { v: 'sin', l: 'Sin anticipo' }],
            columnas: [
                { k: 'contrato', l: 'Contrato' }, { k: 'institucion', l: 'Institución' }, { k: 'asesor', l: 'Asesor' }, { k: 'tipo_venta', l: 'Venta' },
                { k: 'venta', l: 'Valor venta', num: 1 }, { k: 'porcentaje', l: '%', num: 1 }, { k: 'comision', l: 'Comisión', num: 1 },
                { k: 'anticipo', l: '(−) Anticipos', num: 1 }, { k: 'convenio_global', l: 'Convenio global', num: 1 }, { k: 'convenio_anios', l: 'Años', num: 1 },
                { k: 'convenio_pagado', l: 'Convenio pagado', num: 1 }, { k: 'convenio_usado', l: '(−) Cuota del año', num: 1 },
                { k: 'pendiente', l: 'Pendiente de pagar', num: 1 }, { k: 'convenio_adelantado', l: 'Convenio adelantado', num: 1 },
                { k: 'pagado_de_mas', l: 'Pagado de más', num: 1 }, { k: 'estado', l: 'Estado' },
            ],
            asesoresSelect: [],
            buscaAsesor: '',
            estado: '',
            venta: '',
            convenio: '',
            anticipoF: '',
            busqueda: '',
            orden: { k: '', asc: true },
            cargando: false,
            contratos: [],
            popupDetalle: false,
            contratoAbierto: '',
        }
    },
    computed: {
        asesores() {
            const mapa = {}
            this.contratos.forEach(c => { mapa[c.asesor] = (mapa[c.asesor] || 0) + 1 })
            return Object.keys(mapa).sort((a, b) => a.localeCompare(b, 'es')).map(nombre => ({ nombre, n: mapa[nombre] }))
        },
        asesoresVisibles() {
            const q = this.normalizar(this.buscaAsesor)
            return this.asesores.filter(a => !q || this.asesoresSelect.includes(a.nombre) || this.normalizar(a.nombre).includes(q))
        },
        // Contratos de los asesores seleccionados (o todos): base de las dos pestañas
        base() {
            return this.asesoresSelect.length ? this.contratos.filter(c => this.asesoresSelect.includes(c.asesor)) : this.contratos
        },
        filtrados() {
            const q = this.normalizar(this.busqueda)
            return this.base.filter(c =>
                (!this.estado || this.estadoDe(c) === this.estado) &&
                (!this.venta || c.tipo_venta === this.venta) &&
                (!this.convenio || (this.convenio === 'con') === Boolean(c.convenio)) &&
                (!this.anticipoF || (this.anticipoF === 'con') === (Number(c.anticipo) > 0)) &&
                (!q || this.normalizar(c.contrato + ' ' + c.institucion).includes(q)))
        },
        ordenados() {
            const { k, asc } = this.orden
            if (!k) return this.filtrados
            const col = this.columnas.find(x => x.k === k)
            const val = c => (k === 'estado' ? this.estadoDe(c) : c[k])
            return this.filtrados.slice().sort((a, b) => {
                const r = col.num ? (Number(val(a)) || 0) - (Number(val(b)) || 0) : String(val(a) || '').localeCompare(String(val(b) || ''), 'es')
                return asc ? r : -r
            })
        },
        hayFiltros() {
            return this.estado || this.venta || this.convenio || this.anticipoF || this.busqueda
        },
        tot() {
            return this.sumar(this.filtrados)
        },
        totGeneral() {
            return this.sumar(this.base)
        },
        porAsesor() {
            const mapa = {}
            this.base.forEach(c => { (mapa[c.asesor] = mapa[c.asesor] || []).push(c) })
            return Object.keys(mapa).sort().map(a => ({ asesor: a, n: mapa[a].length, ...this.sumar(mapa[a]) }))
        },
    },
    watch: {
        arregloPeriodos: {
            immediate: true,
            handler(lista) {
                if (this.periodo || !lista || !lista.length) return
                const pid = Number(localStorage.getItem('pid'))
                this.periodo = lista.find(p => Number(p.idperiodoescolar) === pid) || lista[0]
            },
        },
        periodo(v) {
            if (v) this.consultar()
        },
        asesoresSelect(v) {
            try { localStorage.setItem('ic_asesores', JSON.stringify(v)) } catch (e) { /* sin almacenamiento */ }
        },
    },
    created() {
        try {
            const v = JSON.parse(localStorage.getItem('ic_asesores') || '[]')
            if (Array.isArray(v)) this.asesoresSelect = v
        } catch (e) { /* sin almacenamiento */ }
    },
    methods: {
        async consultar() {
            if (!this.periodo || !this.periodo.idperiodoescolar) return
            this.cargando = true
            try {
                const res = await this.$http.get(this.$server_url + 'verificarComisionContrato/listado', {
                    params: { periodo_id: this.periodo.idperiodoescolar, tipos_venta: this.tipoVenta ? [Number(this.tipoVenta)] : [1, 2] },
                })
                this.contratos = res.data.data || []
                if (this.contratos.length) this.asesoresSelect = this.asesoresSelect.filter(a => this.contratos.some(c => c.asesor === a))
            } catch (e) {
                this.contratos = []
                this.$vs.notify({ title: 'Error', text: 'No se pudo cargar la información de contratos', color: 'danger' })
            }
            this.cargando = false
        },
        sumar(lista) {
            const o = { venta: 0, comision: 0, anticipo: 0, convenio_pagado: 0, convenio_usado: 0, pendiente: 0, convenio_adelantado: 0, pagado_de_mas: 0 }
            lista.forEach(c => { Object.keys(o).forEach(k => { o[k] += Number(c[k]) || 0 }) })
            Object.keys(o).forEach(k => { o[k] = Math.round(o[k] * 100) / 100 })
            return o
        },
        contar(lista, tipo) {
            return lista.filter(c => c.tipo_venta === tipo).length
        },
        pct(a) {
            return a.comision ? ((a.anticipo + a.convenio_usado) / a.comision * 100).toFixed(1) + '%' : '-'
        },
        estadoDe(c) {
            return c.pendiente > 0 ? 'Pendiente' : c.pagado_de_mas > 0 ? 'Pagado de más' : 'Cubierto'
        },
        claseEstado(e) {
            return e === 'Pendiente' ? 'ic-badge--naranja' : e === 'Pagado de más' ? 'ic-badge--rojo' : 'ic-badge--verde'
        },
        verAsesor(a) {
            this.limpiar()
            this.asesoresSelect = [a]
            this.tab = 'contratos'
        },
        alternarAsesor(a) {
            this.asesoresSelect = this.asesoresSelect.includes(a) ? this.asesoresSelect.filter(x => x !== a) : this.asesoresSelect.concat(a)
        },
        iniciales(n) {
            return String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase()
        },
        limpiar() {
            this.estado = ''
            this.venta = ''
            this.convenio = ''
            this.anticipoF = ''
            this.busqueda = ''
        },
        ordenarPor(k) {
            this.orden = this.orden.k === k ? { k, asc: !this.orden.asc } : { k, asc: !this.columnas.find(x => x.k === k).num }
        },
        abrir(contrato) {
            this.contratoAbierto = contrato
            this.popupDetalle = true
        },
        normalizar(t) {
            return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
        },
        m(v) {
            return (Number(v) || 0).toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        },
        exportar() {
            const M = '#,##0.00;[Red]\\-#,##0.00;"-"'
            const cab = { b: 1, color: 'FFFFFFFF', fill: 'FF1F3864', h: 'center', vc: 1, wrap: 1, borde: 1 }
            const txt = { borde: 1 }, num = { borde: 1, fmt: M }, tN = { b: 1, fill: 'FFD9E1F2', borde: 1, fmt: M }, tT = { b: 1, fill: 'FFD9E1F2', borde: 1 }
            const c = (v, e) => ({ v, e })
            const t = this.tot
            const filas = [
                [c('Información contratos – ' + this.periodo.periodoescolar, { b: 1, sz: 14, color: 'FF1F3864' })],
                [c('Pendiente de pagar = comisión − pagos de anticipo − cuota del convenio del año (convenio global ÷ años, si ya está pagada).', { i: 1, sz: 9 })],
                [c('Asesores: ' + (this.asesoresSelect.length ? this.asesoresSelect.join(', ') : 'todos'), { i: 1, sz: 9 })],
                ['Contrato', 'Institución', 'Asesor', 'Venta', 'Valor venta', '% comisión', 'Comisión', '(−) Pagos de anticipo', 'Convenio global', 'Años', 'Convenio pagado', '(−) Cuota convenio del año', 'Pendiente de pagar', 'Convenio adelantado', 'Estado'].map(x => c(x, cab)),
                ...this.ordenados.map(x => [c(x.contrato, txt), c(x.institucion, txt), c(x.asesor, txt), c(x.tipo_venta, txt), c(x.venta, num), c(x.porcentaje, txt),
                    c(x.comision, num), c(x.anticipo, num), c(x.convenio ? x.convenio_global : '', num), c(x.convenio ? x.convenio_anios : '', txt), c(x.convenio ? x.convenio_pagado : '', num), c(x.convenio_usado, num), c(x.pendiente, num), c(x.convenio_adelantado, num), c(this.estadoDe(x), txt)]),
                [c('TOTAL', tT), c('', tT), c('', tT), c('', tT), c(t.venta, tN), c('', tT), c(t.comision, tN), c(t.anticipo, tN), c('', tT), c('', tT), c(t.convenio_pagado, tN), c(t.convenio_usado, tN), c(t.pendiente, tN), c(t.convenio_adelantado, tN), c('', tT)],
            ]
            const fin = 4 + this.ordenados.length
            try {
                descargarExcel([{ nombre: 'Contratos', filas, anchos: [20, 46, 32, 11, 14, 10, 14, 14, 14, 7, 14, 16, 16, 16, 13], altos: { 4: 32 }, fijar: 'B5', filtro: 'A4:O' + fin }],
                    'Informacion_contratos_' + String(this.periodo.periodoescolar || '').replace(/\s+/g, '_') + '.xlsx')
            } catch (e) {
                this.$vs.notify({ title: 'Error', text: 'No se pudo generar el Excel', color: 'danger' })
            }
        },
    },
}
</script>

<style scoped>
.ic { display: flex; flex-direction: column; gap: 14px; }
.ic-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px 16px; }
.ic-sinpad { padding: 0; }
.ic-scroll { overflow-x: auto; }
.ic-filtros { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 12px; }
.ic-campo { display: flex; flex-direction: column; min-width: 150px; }
.ic-campo--ancho { flex: 1 1 240px; }
.ic-campo--periodo { flex: 0 1 220px; }
.ic-seg { display: inline-flex; border: 1px solid #cbd5e1; border-radius: 10px; overflow: hidden; }
.ic-seg button { padding: 7px 12px; font-size: 12px; font-weight: 700; background: #fff; color: #334155; border: 0; border-right: 1px solid #e2e8f0; cursor: pointer; white-space: nowrap; }
.ic-seg button:last-child { border-right: 0; }
.ic-seg button.on { background: #1e3a8a; color: #fff; }
.ic-tabs { display: flex; gap: 6px; border-bottom: 2px solid #e2e8f0; }
.ic-tabs button { padding: 9px 18px; font-size: 13px; font-weight: 800; color: #64748b; background: transparent; border: 0; border-bottom: 3px solid transparent; margin-bottom: -2px; cursor: pointer; }
.ic-tabs button.on { color: #1e3a8a; border-bottom-color: #1e3a8a; }
.ic-tabs__n { display: inline-block; margin-left: 4px; padding: 0 7px; border-radius: 9px; background: #e2e8f0; color: #334155; font-size: 11px; }
.ic-nota { flex-basis: 100%; margin: 0; font-size: 11px; color: #64748b; }
.ic-sub { font-size: 11px; color: #64748b; }
.ic-kpi small { font-size: 11px; color: #64748b; }
.t-rojo { color: #dc2626; font-weight: 700; }
.ic-label { font-size: 11px; font-weight: 700; color: #64748b; margin-bottom: 4px; }
.ic-input { border: 1px solid #cbd5e1; border-radius: 10px; padding: 7px 10px; font-size: 13px; background: #fff; }
.ic-acciones { display: flex; gap: 8px; }
.ic-btn { display: inline-flex; align-items: center; gap: 6px; border: 0; border-radius: 10px; padding: 8px 14px; font-size: 13px; font-weight: 700; background: #2563eb; color: #fff; cursor: pointer; }
.ic-btn--verde { background: #059669; }
.ic-btn--gris { background: #e2e8f0; color: #334155; }
.ic-asesores { display: flex; flex-direction: column; gap: 12px; }
.ic-asesores__cab { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }
.ic-asesores__titulo { font-size: 15px; font-weight: 800; color: #0f172a; }
.ic-asesores__resumen { font-size: 12px; color: #64748b; }
.ic-asesores__acc { display: flex; gap: 8px; align-items: center; }
.ic-input--sm { width: 200px; padding: 6px 10px; }
.ic-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.ic-chip { display: inline-flex; align-items: center; gap: 8px; padding: 5px 6px 5px 5px; border: 1px solid #cbd5e1; border-radius: 999px; background: #fff; color: #334155; font-size: 12px; font-weight: 700; cursor: pointer; transition: background .15s, border-color .15s; }
.ic-chip:hover { border-color: #1e3a8a; background: #f8fafc; }
.ic-chip__av { display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; border-radius: 50%; background: #e2e8f0; color: #1e3a8a; font-size: 10px; font-weight: 800; }
.ic-chip__n { min-width: 22px; padding: 1px 7px; border-radius: 999px; background: #f1f5f9; color: #475569; font-size: 11px; text-align: center; }
.ic-chip.on { background: #1e3a8a; border-color: #1e3a8a; color: #fff; }
.ic-chip.on .ic-chip__av { background: #fff; color: #1e3a8a; }
.ic-chip.on .ic-chip__n { background: rgba(255,255,255,.2); color: #fff; }
.ic-btn:disabled { opacity: .5; cursor: not-allowed; }
.ic-empty { border: 1px dashed #cbd5e1; border-radius: 14px; padding: 28px; text-align: center; color: #64748b; background: #fff; }
.ic-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; }
.ic-kpi { display: flex; flex-direction: column; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 10px 12px; }
.ic-kpi span { font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; }
.ic-kpi b { font-size: 18px; font-weight: 800; color: #0f172a; font-variant-numeric: tabular-nums; }
.ic-kpi--pend { background: #fff7ed; border-color: #fed7aa; }
.ic-kpi--pend b { color: #c2410c; }
.ic-titulo { font-size: 14px; font-weight: 800; color: #0f172a; padding: 12px 14px 6px; }
.ic-titulo span { font-size: 11px; font-weight: 600; color: #64748b; margin-left: 6px; }
.ic-tabla { width: 100%; border-collapse: collapse; font-size: 13px; }
.ic-tabla th { font-size: 10px; font-weight: 800; text-transform: uppercase; padding: 8px 10px; color: #334155; background: #f8fafc; border-bottom: 1px solid #e2e8f0; text-align: left; white-space: nowrap; }
.ic-tabla td { padding: 7px 10px; border-bottom: 1px solid #f1f5f9; }
.ic-tabla .num { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
.ic-tabla tfoot td { font-weight: 800; background: #f8fafc; border-top: 2px solid #e2e8f0; }
.ic-orden { cursor: pointer; user-select: none; }
.ic-orden:hover { color: #1e3a8a; }
.ic-inst { min-width: 260px; }
.ic-ase { min-width: 170px; }
.ic-click { cursor: pointer; }
.ic-click:hover { background: #f8fafc; }
.ic-sin { text-align: center; color: #94a3b8; padding: 18px !important; }
.ic-nowrap { white-space: nowrap; }
.ic-badge { display: inline-block; font-size: 11px; font-weight: 700; border-radius: 6px; padding: 2px 8px; white-space: nowrap; }
.ic-badge--verde { background: #d1fae5; color: #065f46; }
.ic-badge--amarillo { background: #fef3c7; color: #92400e; }
.ic-badge--naranja { background: #ffedd5; color: #9a3412; }
.ic-badge--rojo { background: #fee2e2; color: #991b1b; }
</style>
