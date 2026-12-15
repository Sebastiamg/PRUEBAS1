<template>
<div class="rpc">
    <!-- Encabezado -->
    <div class="rpc-hero">
        <div>
            <span class="rpc-hero__eyebrow">Gerencia / Reportes</span>
            <h2 class="rpc-hero__title">Reporte Provisión</h2>
            <p class="rpc-hero__subtitle">¿Cuánto debo provisionar? Comisiones por contrato a la fecha de corte: pasivo, pagado por anticipado, anticipos sin factura y lo que viene.</p>
        </div>
        <div class="rpc-hero__actions">
            <button class="rpc-btn rpc-btn--green" :disabled="cargando || contratos.length === 0" @click="exportar">
                <feather-icon icon="DownloadIcon" svgClasses="h-4 w-4" /> Exportar Excel
            </button>
            <button class="rpc-btn rpc-btn--ghost" :disabled="cargando || periodosConsulta.length === 0" @click="consultar">
                <feather-icon icon="RefreshCwIcon" svgClasses="h-4 w-4" /> Recargar
            </button>
            <button class="rpc-btn rpc-btn--red" :disabled="cargando" @click="limpiar">
                <feather-icon icon="XIcon" svgClasses="h-4 w-4" /> Limpiar
            </button>
        </div>
    </div>

    <!-- Filtros -->
    <div class="rpc-card rpc-filtros">
        <div class="rpc-filtros__fila">
            <div class="rpc-modo">
                <button :class="{ on: modo === 'anio' }" @click="modo = 'anio'">Por año</button>
                <button :class="{ on: modo === 'periodo' }" @click="modo = 'periodo'">Por periodos</button>
            </div>
            <div class="rpc-campo">
                <label class="rpc-label">Fecha de corte</label>
                <input type="date" v-model="fechaCorte" class="rpc-input" />
            </div>
            <div class="rpc-campo">
                <label class="rpc-label">Tipo de venta</label>
                <select v-model="tipoVenta" class="rpc-input">
                    <option value="">Lista y directa</option>
                    <option value="2">Solo lista</option>
                    <option value="1">Solo directa</option>
                </select>
            </div>
            <button class="rpc-btn rpc-btn--mini" @click="verConfig = !verConfig">
                <feather-icon icon="SettingsIcon" svgClasses="h-4 w-4" /> Configuración
            </button>
        </div>

        <div v-if="modo === 'anio'">
            <label class="rpc-label">Años (incluye Sierra y Costa de cada año)</label>
            <div class="rpc-chips">
                <button v-for="a in anios" :key="a" class="rpc-chip" :class="{ 'rpc-chip--on': aniosSelect.includes(a) }" @click="alternarAnio(a)">{{ a }}</button>
            </div>
        </div>
        <div v-else>
            <label class="rpc-label">Periodos (puedes elegir varios)</label>
            <v-select multiple :options="periodosValidos" label="periodoescolar" :reduce="p => p.idperiodoescolar"
                v-model="periodosSelect" placeholder="Seleccione periodos..." class="w-full" />
        </div>
        <div class="rpc-filtros__fila rpc-filtros__fila--fin">
            <div class="rpc-links">
                <span class="rpc-label">Región:</span>
                <a href="#" :class="{ on: region === '' }" @click.prevent="region = ''">Todas</a>
                <a href="#" :class="{ on: region === 'sierra' }" @click.prevent="region = 'sierra'">Solo Sierra</a>
                <a href="#" :class="{ on: region === 'costa' }" @click.prevent="region = 'costa'">Solo Costa</a>
                <span class="rpc-sub" v-if="periodosConsulta.length">· {{ nombresConsulta }}</span>
            </div>
            <button class="rpc-btn rpc-btn--primary" :disabled="cargando || periodosConsulta.length === 0" @click="consultar">
                <feather-icon icon="SearchIcon" svgClasses="h-4 w-4" /> {{ cargando ? 'Cargando...' : 'Consultar' }}
            </button>
        </div>

        <div v-if="verConfig" class="rpc-config">
            <div class="rpc-campo">
                <label class="rpc-label">Mes en que se provisiona Sierra</label>
                <select v-model.number="mesSierra" class="rpc-input">
                    <option v-for="(n, i) in nombresMes" :key="'s' + i" :value="i + 1">{{ n }}</option>
                </select>
            </div>
            <div class="rpc-campo">
                <label class="rpc-label">Mes en que se provisiona Costa</label>
                <select v-model.number="mesCosta" class="rpc-input">
                    <option v-for="(n, i) in nombresMes" :key="'c' + i" :value="i + 1">{{ n }}</option>
                </select>
            </div>
            <div class="rpc-campo rpc-campo--ancho">
                <label class="rpc-label">Formas de pago que deben llegar con factura (las demás se toman como pago sin factura)</label>
                <v-select multiple :options="formasPago" label="nombre" :reduce="f => f.id" v-model="formasFactura" class="w-full" />
            </div>
        </div>
    </div>

    <div v-if="contratos.length === 0 && !cargando" class="rpc-empty">
        Elige uno o varios años (o periodos), la fecha de corte y pulsa <b>Consultar</b>.
    </div>

    <template v-if="contratos.length > 0">
        <!-- Resumen como la plantilla -->
        <div class="rpc-card">
            <div class="rpc-titulo">Resumen al {{ fechaTexto(corte) }} <span>¿cuánto debo provisionar?</span></div>
            <div class="rpc-tabla-wrap">
                <table class="rpc-tabla">
                    <thead>
                        <tr><th>Concepto</th><th class="num">Costa</th><th class="num">Sierra</th><th class="num">Total</th></tr>
                    </thead>
                    <tbody>
                        <tr v-for="c in conceptosResumen" :key="c.key" :class="c.clase">
                            <td>{{ c.label }}<div class="rpc-sub">{{ c.ayuda }}</div></td>
                            <td class="num">{{ m(resumen.Costa[c.key]) }}</td>
                            <td class="num">{{ m(resumen.Sierra[c.key]) }}</td>
                            <td class="num"><b>{{ m(resumen.Total[c.key]) }}</b></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p class="rpc-nota">Control: provisión del resumen = provisión mensual al corte →
                <b :class="cuadra ? 't-green' : 't-red'">{{ cuadra ? '✔ Cuadra' : '✘ Revisar' }}</b>
            </p>
        </div>

        <!-- Vistas -->
        <div class="rpc-card rpc-tools">
            <div class="rpc-chips">
                <button v-for="v in vistas" :key="v.key" class="rpc-chip" :class="{ 'rpc-chip--on': vista === v.key }" @click="vista = v.key">{{ v.label }}</button>
            </div>
        </div>

        <!-- Por periodo -->
        <div v-if="vista === 'periodo'" class="rpc-card rpc-tabla-wrap rpc-sinpad">
            <table class="rpc-tabla">
                <thead>
                    <tr>
                        <th>Periodo</th><th>Mes de provisión</th><th class="num">Contratos</th><th class="num">Comisión</th>
                        <th class="num">Facturado</th><th class="num">Convenio aplicado</th><th class="num">Provisión al corte</th>
                        <th class="num">Pagado por anticipado</th><th class="num">Anticipos sin factura</th><th class="num">Por provisionar a futuro</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="p in porPeriodo" :key="p.id_periodo">
                        <td><b>{{ p.periodo }}</b></td>
                        <td>{{ fechaTexto(p.mes_provision) }}</td>
                        <td class="num">{{ p.contratos }}</td>
                        <td class="num">{{ m(p.comision) }}</td>
                        <td class="num">{{ m(p.facturado) }}</td>
                        <td class="num">{{ m(p.convenio_aplicado) }}</td>
                        <td class="num t-amber">{{ m(p.provision) }}</td>
                        <td class="num">{{ m(p.pagado_anticipado) }}</td>
                        <td class="num">{{ m(p.anticipos_sin_factura) }}</td>
                        <td class="num">{{ m(p.futuro) }}</td>
                    </tr>
                </tbody>
                <tfoot>
                    <tr>
                        <td colspan="2">TOTAL</td>
                        <td class="num">{{ sumar(porPeriodo, 'contratos') }}</td>
                        <td class="num">{{ m(sumar(porPeriodo, 'comision')) }}</td>
                        <td class="num">{{ m(sumar(porPeriodo, 'facturado')) }}</td>
                        <td class="num">{{ m(sumar(porPeriodo, 'convenio_aplicado')) }}</td>
                        <td class="num">{{ m(sumar(porPeriodo, 'provision')) }}</td>
                        <td class="num">{{ m(sumar(porPeriodo, 'pagado_anticipado')) }}</td>
                        <td class="num">{{ m(sumar(porPeriodo, 'anticipos_sin_factura')) }}</td>
                        <td class="num">{{ m(sumar(porPeriodo, 'futuro')) }}</td>
                    </tr>
                </tfoot>
            </table>
            <p class="rpc-nota">Los anticipos del convenio que aún no se aplican a un contrato se suman en el resumen (pestaña Convenios).</p>
        </div>

        <!-- Por contrato -->
        <template v-if="vista === 'contrato'">
            <div class="rpc-card rpc-tools">
                <div class="rpc-chips">
                    <button v-for="e in estados" :key="e" class="rpc-chip" :class="{ 'rpc-chip--on': filtroEstado === e }" @click="filtroEstado = e; pagina = 1">
                        {{ e }} <span>{{ conteoEstado(e) }}</span>
                    </button>
                </div>
                <input v-model="busqueda" class="rpc-input rpc-input--buscar" placeholder="Buscar contrato, institución o asesor..." @input="pagina = 1" />
            </div>
            <div class="rpc-card rpc-tabla-wrap rpc-sinpad">
                <table class="rpc-tabla">
                    <thead>
                        <tr>
                            <th>Contrato / Institución</th><th>Periodo</th><th class="num">Venta</th><th class="num">%</th><th class="num">Comisión</th>
                            <th class="num">Facturado + convenio</th><th class="num">Provisión al corte</th><th class="num">Pagado anticipado</th>
                            <th class="num">Anticipos sin factura</th><th class="num">Futuro</th><th>Estado</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-if="contratosPagina.length === 0"><td colspan="11" class="rpc-sin">Sin resultados</td></tr>
                        <template v-for="c in contratosPagina">
                            <tr :key="'c' + c.id_pedido" class="rpc-fila" :class="{ 'rpc-fila--open': abiertas[c.id_pedido] }" @click="alternar(c.id_pedido)">
                                <td>
                                    <div class="rpc-inst">
                                        <feather-icon :icon="abiertas[c.id_pedido] ? 'ChevronDownIcon' : 'ChevronRightIcon'" svgClasses="h-4 w-4 text-gray-500" />
                                        <div>
                                            <div class="rpc-inst__nombre">{{ c.contrato }}</div>
                                            <div class="rpc-sub">{{ c.institucion }}</div>
                                            <div class="rpc-sub">{{ c.asesor }} · {{ c.tipo_venta }}</div>
                                        </div>
                                    </div>
                                </td>
                                <td class="rpc-nowrap">{{ c.periodo }}<div class="rpc-sub">{{ fechaTexto(c.mes_provision) }}</div></td>
                                <td class="num">{{ m(c.venta) }}<div><span class="rpc-badge" :class="c.venta_origen === 'Real' ? 'rpc-badge--green' : 'rpc-badge--slate'">{{ c.venta_origen }}</span></div></td>
                                <td class="num">{{ Number(c.porcentaje) }}%</td>
                                <td class="num">{{ m(c.comision) }}</td>
                                <td class="num">{{ m(c.facturado + c.convenio_aplicado) }}<div v-if="c.convenio_aplicado" class="rpc-sub">conv. {{ m(c.convenio_aplicado) }}</div></td>
                                <td class="num t-amber">{{ m(c.provision) }}</td>
                                <td class="num">{{ m(c.pagado_anticipado) }}</td>
                                <td class="num">{{ m(c.anticipos_sin_factura) }}</td>
                                <td class="num">{{ m(c.futuro) }}</td>
                                <td><span class="rpc-badge" :class="claseEstado(c.estado)">{{ c.estado }}</span></td>
                            </tr>
                            <tr v-if="abiertas[c.id_pedido]" :key="'d' + c.id_pedido" class="rpc-detalle">
                                <td colspan="11">
                                    <div class="rpc-sub rpc-ecuacion">
                                        <span v-if="c.estado === 'Periodo futuro'">Su mes de provisión ({{ fechaTexto(c.mes_provision) }}) aún no llega: lo facturado es pagado por anticipado y la comisión pendiente va a "por provisionar a futuro".</span>
                                        <span v-else>Provisión = máx(comisión, facturado) − facturado − convenio − pagos sin factura (no habrá) = <b>{{ m(c.provision) }}</b></span>
                                        <span v-if="c.pagos_sin_factura"> · Pagos sin factura (no habrá): {{ m(c.pagos_sin_factura) }}</span>
                                    </div>
                                    <table class="rpc-mini">
                                        <thead><tr><th>Beneficiario</th><th>N° factura</th><th>Fecha factura</th><th>Fecha pago</th><th>Forma</th><th class="num">Valor</th><th>Estado</th><th>Situación al corte</th></tr></thead>
                                        <tbody>
                                            <tr v-if="pagosDe(c.id_pedido).length === 0"><td colspan="8" class="rpc-sin">Sin pagos registrados</td></tr>
                                            <tr v-for="p in pagosDe(c.id_pedido)" :key="p.id">
                                                <td>{{ p.beneficiario }}</td><td>{{ p.num_factura }}</td><td>{{ p.fecha_factura }}</td><td>{{ p.fecha_pago }}</td>
                                                <td>{{ p.forma_pago }}</td><td class="num">{{ m(p.valor) }}</td><td>{{ p.estado }}</td><td>{{ p.situacion }}</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </td>
                            </tr>
                        </template>
                    </tbody>
                    <tfoot v-if="contratosFiltrados.length">
                        <tr>
                            <td colspan="4">TOTAL ({{ contratosFiltrados.length }} contratos)</td>
                            <td class="num">{{ m(sumar(contratosFiltrados, 'comision')) }}</td>
                            <td class="num">{{ m(sumar(contratosFiltrados, 'facturado') + sumar(contratosFiltrados, 'convenio_aplicado')) }}</td>
                            <td class="num">{{ m(sumar(contratosFiltrados, 'provision')) }}</td>
                            <td class="num">{{ m(sumar(contratosFiltrados, 'pagado_anticipado')) }}</td>
                            <td class="num">{{ m(sumar(contratosFiltrados, 'anticipos_sin_factura')) }}</td>
                            <td class="num">{{ m(sumar(contratosFiltrados, 'futuro')) }}</td>
                            <td></td>
                        </tr>
                    </tfoot>
                </table>
                <div class="rpc-paginas" v-if="totalPaginas > 1">
                    <button class="rpc-btn rpc-btn--mini" :disabled="pagina === 1" @click="pagina--">Anterior</button>
                    Página {{ pagina }} de {{ totalPaginas }}
                    <button class="rpc-btn rpc-btn--mini" :disabled="pagina === totalPaginas" @click="pagina++">Siguiente</button>
                </div>
            </div>
        </template>

        <!-- Convenios -->
        <div v-if="vista === 'convenio'" class="rpc-card rpc-tabla-wrap rpc-sinpad">
            <table class="rpc-tabla">
                <thead>
                    <tr>
                        <th>Institución</th><th>Inicio</th><th class="num">Años</th><th class="num">Anticipo global</th>
                        <th class="num">Pagado con factura</th><th class="num">Pagado sin factura</th><th class="num">Aplicado a contratos</th>
                        <th class="num">Pagado por anticipado</th><th class="num">Anticipos sin factura</th><th class="num">Saldo por aplicar</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-if="convenios.length === 0"><td colspan="10" class="rpc-sin">Sin convenios en los periodos</td></tr>
                    <tr v-for="cv in convenios" :key="cv.id">
                        <td><b>{{ cv.institucion }}</b><div class="rpc-sub">Convenio #{{ cv.id }} · {{ cv.estado }} · {{ cv.region }}</div></td>
                        <td>{{ cv.periodo_inicio }}</td>
                        <td class="num">{{ cv.anios }}</td>
                        <td class="num">{{ m(cv.anticipo_global) }}</td>
                        <td class="num">{{ m(cv.pagado_facturado) }}</td>
                        <td class="num">{{ m(cv.pagado_sin_factura) }}</td>
                        <td class="num">{{ m(cv.aplicado) }}</td>
                        <td class="num">{{ m(cv.pagado_anticipado) }}</td>
                        <td class="num">{{ m(cv.anticipos_sin_factura) }}</td>
                        <td class="num">{{ m(cv.saldo_por_aplicar) }}</td>
                    </tr>
                </tbody>
                <tfoot v-if="convenios.length">
                    <tr>
                        <td colspan="3">TOTAL</td>
                        <td class="num">{{ m(sumar(convenios, 'anticipo_global')) }}</td>
                        <td class="num">{{ m(sumar(convenios, 'pagado_facturado')) }}</td>
                        <td class="num">{{ m(sumar(convenios, 'pagado_sin_factura')) }}</td>
                        <td class="num">{{ m(sumar(convenios, 'aplicado')) }}</td>
                        <td class="num">{{ m(sumar(convenios, 'pagado_anticipado')) }}</td>
                        <td class="num">{{ m(sumar(convenios, 'anticipos_sin_factura')) }}</td>
                        <td class="num">{{ m(sumar(convenios, 'saldo_por_aplicar')) }}</td>
                    </tr>
                </tfoot>
            </table>
            <p class="rpc-nota">Lo pagado del convenio queda como anticipo hasta que se aplica a un contrato (documento Convenio en la liquidación).</p>
        </div>

        <!-- Mensual -->
        <div v-if="vista === 'mensual'" class="rpc-card rpc-tabla-wrap rpc-sinpad">
            <table class="rpc-tabla">
                <thead>
                    <tr>
                        <th>Mes</th><th>Tipo</th><th class="num">Provisión Costa</th><th class="num">Provisión Sierra</th><th class="num">Provisión total</th>
                        <th class="num">Gasto del mes</th><th class="num">Pagado por anticipado</th><th class="num">Anticipos sin factura</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="r in mensual" :key="r.mes" :class="{ 'rpc-corte': r.mes === corte, 'rpc-proy': r.tipo !== 'Real' }">
                        <td class="rpc-nowrap">{{ mesTexto(r.mes) }}</td>
                        <td><span class="rpc-badge" :class="r.tipo === 'Real' ? 'rpc-badge--green' : 'rpc-badge--slate'">{{ r.tipo }}</span></td>
                        <td class="num">{{ m(r.provision_costa) }}</td>
                        <td class="num">{{ m(r.provision_sierra) }}</td>
                        <td class="num"><b>{{ m(r.provision_total) }}</b></td>
                        <td class="num">{{ m(r.gasto_mes) }}</td>
                        <td class="num">{{ m(r.pagado_anticipado) }}</td>
                        <td class="num">{{ m(r.anticipos_sin_factura) }}</td>
                    </tr>
                </tbody>
            </table>
            <p class="rpc-nota">Hasta la fecha de corte = Real; después = Proyección con lo registrado hoy.</p>
        </div>
    </template>
</div>
</template>

<script>
import { descargarExcel } from './excelConEstilo'
import vSelect from 'vue-select'

const POR_PAGINA = 25
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

function finDeMes() {
    const h = new Date()
    const f = new Date(h.getFullYear(), h.getMonth() + 1, 0)
    return f.getFullYear() + '-' + String(f.getMonth() + 1).padStart(2, '0') + '-' + String(f.getDate()).padStart(2, '0')
}

export default {
    name: 'ReporteProvisionComisiones',
    components: {
        'v-select': vSelect,
    },
    props: {
        periodo: {
            type: Object,
            default: () => ({})
        },
    },
    data() {
        return {
            nombresMes: MESES,
            arrayPeriodos: [],
            formasPago: [],
            modo: 'anio',
            aniosSelect: [],
            periodosSelect: [],
            region: '',
            fechaCorte: finDeMes(),
            tipoVenta: '',
            verConfig: false,
            mesSierra: 9,
            mesCosta: 4,
            formasFactura: [1, 6, 7, 19],
            cargando: false,
            vista: 'periodo',
            busqueda: '',
            filtroEstado: 'Todos',
            pagina: 1,
            abiertas: {},
            // Datos del back
            corte: '',
            resumen: {},
            porPeriodo: [],
            contratos: [],
            convenios: [],
            mensual: [],
            pagos: [],
            vistas: [
                { key: 'periodo', label: 'Total por periodo' },
                { key: 'contrato', label: 'Detalle por contrato' },
                { key: 'convenio', label: 'Convenios' },
                { key: 'mensual', label: 'Provisión mensual' },
            ],
            estados: ['Todos', 'Provisionar', 'Cubierto', 'Periodo futuro', 'Facturado supera comisión'],
            conceptosResumen: [
                { key: 'provision', label: 'PROVISIÓN AL CORTE', ayuda: 'Registrar en el pasivo', clase: 'rpc-destacado' },
                { key: 'pagado_anticipado', label: 'Pagado por anticipado', ayuda: 'Activo: facturado de periodos que aún no se provisionan' },
                { key: 'anticipos_sin_factura', label: 'Anticipos sin factura', ayuda: 'Cuenta por cobrar hasta que llegue la factura' },
                { key: 'futuro', label: 'Por provisionar a futuro', ayuda: 'Comisión de periodos cuyo mes de provisión aún no llega' },
                { key: 'total_provisionar', label: 'TOTAL A PROVISIONAR (hoy + futuro)', ayuda: '', clase: 'rpc-total' },
            ],
        }
    },
    computed: {
        // Periodos de temporada (sin pruebas)
        periodosValidos() {
            return this.arrayPeriodos.filter(p => /(sierra|costa)\s*20\d{2}/.test(this.normalizar(p.periodoescolar)) && !this.normalizar(p.periodoescolar).includes('prueba'))
        },
        anios() {
            const set = new Set()
            this.periodosValidos.forEach(p => { const a = this.anioDe(p); if (a) set.add(a) })
            return Array.from(set).sort((a, b) => b - a)
        },
        periodosConsulta() {
            let lista
            if (this.modo === 'anio') {
                lista = this.periodosValidos.filter(p => this.aniosSelect.includes(this.anioDe(p)))
            } else {
                lista = this.arrayPeriodos.filter(p => this.periodosSelect.includes(p.idperiodoescolar))
            }
            if (this.region) lista = lista.filter(p => this.normalizar(p.periodoescolar).includes(this.region))
            return lista
        },
        nombresConsulta() {
            return this.periodosConsulta.map(p => p.periodoescolar).join(', ')
        },
        pagosPorPedido() {
            const mapa = {}
            this.pagos.forEach(p => { if (p.id_pedido) (mapa[p.id_pedido] = mapa[p.id_pedido] || []).push(p) })
            return mapa
        },
        contratosBuscados() {
            const q = this.normalizar(this.busqueda)
            if (!q) return this.contratos
            return this.contratos.filter(c => this.normalizar(c.contrato + ' ' + c.institucion + ' ' + c.asesor).includes(q))
        },
        contratosFiltrados() {
            if (this.filtroEstado === 'Todos') return this.contratosBuscados
            return this.contratosBuscados.filter(c => c.estado === this.filtroEstado)
        },
        totalPaginas() {
            return Math.max(1, Math.ceil(this.contratosFiltrados.length / POR_PAGINA))
        },
        contratosPagina() {
            const ini = (this.pagina - 1) * POR_PAGINA
            return this.contratosFiltrados.slice(ini, ini + POR_PAGINA)
        },
        cuadra() {
            const fila = this.mensual.find(r => r.mes === this.corte)
            if (!fila || !this.resumen.Total) return true
            return Math.abs(fila.provision_total - this.resumen.Total.provision) < 0.01
        },
    },
    mounted() {
        this.obtenerPeriodos()
        this.obtenerFormasPago()
    },
    methods: {
        async obtenerPeriodos() {
            try {
                const res = await this.$http.get(this.$server_url + 'periodo_nombre')
                this.arrayPeriodos = res.data || []
                if (this.periodo && this.periodo.idperiodoescolar) {
                    const a = this.anioDe(this.periodo)
                    if (a) this.aniosSelect = [a]
                    this.periodosSelect = [this.periodo.idperiodoescolar]
                }
            } catch (e) {
                this.$vs.notify({ title: 'Error', text: 'No se pudieron cargar los periodos', color: 'danger' })
            }
        },
        async obtenerFormasPago() {
            try {
                const res = await this.$http.get(this.$server_url + 'reporteProvisionComisiones/formasPago')
                this.formasPago = res.data.data || []
                if (Array.isArray(res.data.por_defecto)) this.formasFactura = res.data.por_defecto
            } catch (e) {
                this.formasPago = []
            }
        },
        anioDe(p) {
            const m = String((p && p.periodoescolar) || '').match(/20\d{2}/)
            return m ? Number(m[0]) : null
        },
        alternarAnio(a) {
            const i = this.aniosSelect.indexOf(a)
            if (i >= 0) this.aniosSelect.splice(i, 1)
            else this.aniosSelect.push(a)
        },
        async consultar() {
            if (this.periodosConsulta.length === 0) {
                this.$vs.notify({ title: 'Atención', text: 'Seleccione al menos un año o periodo', color: 'warning' })
                return
            }
            if (!this.fechaCorte) {
                this.$vs.notify({ title: 'Atención', text: 'Indique la fecha de corte', color: 'warning' })
                return
            }
            this.cargando = true
            this.abiertas = {}
            this.pagina = 1
            this.$vs.loading()
            try {
                const res = await this.$http.post(this.$server_url + 'reporteProvisionComisiones/provision', {
                    periodos: this.periodosConsulta.map(p => p.idperiodoescolar),
                    fecha_corte: this.fechaCorte,
                    mes_sierra: this.mesSierra,
                    mes_costa: this.mesCosta,
                    formas_factura: this.formasFactura,
                    tipos_venta: this.tipoVenta ? [Number(this.tipoVenta)] : [1, 2],
                })
                const d = res.data.data || {}
                this.corte = d.corte || ''
                this.resumen = d.resumen || {}
                this.porPeriodo = d.por_periodo || []
                this.contratos = d.contratos || []
                this.convenios = d.convenios || []
                this.mensual = d.mensual || []
                this.pagos = d.pagos || []
                if (this.contratos.length === 0) {
                    this.$vs.notify({ title: 'Sin datos', text: 'No hay contratos en los periodos elegidos', color: 'warning' })
                }
            } catch (e) {
                this.$vs.notify({ title: 'Error', text: 'No se pudo cargar el reporte', color: 'danger' })
            }
            this.$vs.loading.close()
            this.cargando = false
        },
        limpiar() {
            this.aniosSelect = []
            this.periodosSelect = []
            this.region = ''
            this.busqueda = ''
            this.filtroEstado = 'Todos'
            this.pagina = 1
            this.abiertas = {}
            this.corte = ''
            this.resumen = {}
            this.porPeriodo = []
            this.contratos = []
            this.convenios = []
            this.mensual = []
            this.pagos = []
        },
        alternar(id) {
            this.$set(this.abiertas, id, !this.abiertas[id])
        },
        conteoEstado(e) {
            return e === 'Todos' ? this.contratosBuscados.length : this.contratosBuscados.filter(c => c.estado === e).length
        },
        pagosDe(idPedido) {
            return this.pagosPorPedido[idPedido] || []
        },
        claseEstado(e) {
            return {
                'Provisionar': 'rpc-badge--amber',
                'Cubierto': 'rpc-badge--green',
                'Periodo futuro': 'rpc-badge--slate',
                'Facturado supera comisión': 'rpc-badge--red',
            }[e] || 'rpc-badge--slate'
        },
        // ---------- formato ----------
        sumar(lista, campo) {
            return this.redondear(lista.reduce((s, x) => s + Number(x[campo] || 0), 0))
        },
        redondear(n) {
            return Math.round(Number(n || 0) * 100) / 100
        },
        m(n) {
            const v = this.redondear(n)
            return (v === 0 ? 0 : v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        },
        fechaTexto(f) {
            if (!f) return ''
            const [a, mm, d] = String(f).substring(0, 10).split('-')
            return d + '/' + mm + '/' + a
        },
        mesTexto(f) {
            const [a, mm] = String(f).split('-')
            return MESES[Number(mm) - 1] + ' ' + a
        },
        normalizar(t) {
            return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
        },
        // ---------- Excel: mismas hojas, columnas y formato que la plantilla "Provisión de comisiones" ----------
        armarHojasExcel() {
            const MONEDA = '#,##0.00;\\(#,##0.00\\);"-"'
            const MONEDA_ROJA = '#,##0.00;[Red]\\(#,##0.00\\);"-"'
            const AZUL = 'FF1F3864'
            const AMARILLO = 'FFFFFF00'
            const AMARILLO_CLARO = 'FFFFF2CC'
            const DURAZNO = 'FFFCE4D6'
            const CELESTE = 'FFD9E1F2'
            const AZUL_DATO = 'FF0000FF'
            const ROJO = 'FFC00000'
            const E = {
                titulo: { b: 1, sz: 14, color: AZUL },
                nota: { i: 1, sz: 9, color: 'FF595959' },
                seccion: { b: 1, sz: 12, color: AZUL },
                grupo: { b: 1, color: AZUL },
                rojo: { b: 1, color: ROJO },
                cab: { b: 1, color: 'FFFFFFFF', fill: AZUL, h: 'center', vc: 1, wrap: 1, borde: 1 },
                totalTxt: { b: 1, color: 'FFFFFFFF', fill: AZUL, borde: 1 },
                totalNum: { b: 1, color: 'FFFFFFFF', fill: AZUL, borde: 1, fmt: MONEDA },
                txt: { borde: 1 },
                txtC: { borde: 1, h: 'center' },
                dato: { borde: 1, color: AZUL_DATO, fill: AMARILLO },
                datoC: { borde: 1, color: AZUL_DATO, fill: AMARILLO, h: 'center' },
                datoNum: { borde: 1, color: AZUL_DATO, fill: AMARILLO, fmt: MONEDA },
                datoClaro: { borde: 1, color: AZUL_DATO, fill: AMARILLO_CLARO, fmt: MONEDA },
                datoPct: { borde: 1, color: AZUL_DATO, fill: AMARILLO, fmt: '0.0%' },
                datoEntero: { borde: 1, color: AZUL_DATO, fill: AMARILLO, fmt: '0', h: 'center' },
                datoFecha: { borde: 1, color: AZUL_DATO, fill: AMARILLO, fmt: 'dd/mm/yyyy' },
                num: { borde: 1, fmt: MONEDA },
                numB: { borde: 1, fmt: MONEDA, b: 1 },
                numDif: { borde: 1, fmt: MONEDA_ROJA, b: 1 },
                numRojo: { borde: 1, fmt: MONEDA, b: 1, color: ROJO },
                provision: { borde: 1, fmt: MONEDA, b: 1, fill: DURAZNO },
                entero: { borde: 1, fmt: '0', h: 'center' },
                mes: { borde: 1, fmt: 'mmm\\-yyyy' },
                mesC: { borde: 1, fmt: 'mmm\\-yyyy', h: 'center' },
                proy: { borde: 1, i: 1, color: 'FF808080' },
                proyC: { borde: 1, i: 1, color: 'FF808080', h: 'center' },
                proyMes: { borde: 1, i: 1, color: 'FF808080', fmt: 'mmm\\-yyyy' },
                proyNum: { borde: 1, i: 1, color: 'FF808080', fmt: MONEDA },
                proyProv: { borde: 1, i: 1, b: 1, color: 'FF808080', fmt: MONEDA, fill: DURAZNO },
            }
            const r2 = v => this.redondear(v)
            const c = (v, e) => ({ v: v === null || v === undefined ? '' : v, e })
            const serial = f => {
                if (!f) return ''
                const [a, mm, d] = String(f).substring(0, 10).split('-').map(Number)
                return (Date.UTC(a, mm - 1, d) - Date.UTC(1899, 11, 30)) / 86400000
            }
            const cab = textos => textos.map(t => c(t, E.cab))
            const corte = this.corte
            const anioDe = t => { const m = String(t || '').match(/20\d{2}/); return m ? Number(m[0]) : '' }

            // Datos de apoyo
            const contratoConvenio = {}
            this.contratos.forEach(x => { if (x.convenio_id && !contratoConvenio[x.convenio_id]) contratoConvenio[x.convenio_id] = x.contrato })
            const convenioPorId = {}
            this.convenios.forEach(cv => { convenioPorId[cv.id] = cv })
            const beneficiarios = {}
            this.pagos.forEach(p => {
                if (!p.id_pedido || !p.beneficiario) return
                const l = beneficiarios[p.id_pedido] = beneficiarios[p.id_pedido] || []
                if (!l.includes(p.beneficiario)) l.push(p.beneficiario)
            })
            const contratoDePago = p => (p.id_pedido ? p.contrato : (contratoConvenio[p.id_convenio] || 'Convenio #' + p.id_convenio))
            const periodoDePago = p => {
                if (p.id_pedido) return p.periodo
                const cv = convenioPorId[p.id_convenio]
                return cv ? 'Convenio ' + cv.anios + ' años (desde ' + cv.periodo_inicio + ')' : 'Convenio'
            }
            const pagado = p => p.estado === 'Cerrado' && p.fecha_pago <= corte

            // 1. Resumen
            const R = this.resumen
            const fila = (t, k, eT, eN) => ['', c(t, eT), c(r2(R.Costa[k]), eN), c(r2(R.Sierra[k]), eN), c(r2(R.Total[k]), eN)]
            const destacadoT = { b: 1, sz: 12, fill: DURAZNO, borde: 1 }
            const destacadoN = { b: 1, sz: 12, fill: DURAZNO, borde: 1, fmt: MONEDA }
            const totalT = { b: 1, sz: 12, fill: CELESTE, borde: 1 }
            const totalN = { b: 1, sz: 12, fill: CELESTE, borde: 1, fmt: MONEDA }
            const iCorte = this.mensual.findIndex(m => m.mes === corte)
            const proximos = iCorte >= 0 ? this.mensual.slice(iCorte + 1, iCorte + 13) : []
            const resumen = {
                nombre: 'Resumen',
                anchos: [2, 48, 16, 16, 16],
                altos: { 1: 18, 4: 15.75, 6: 26.1, 7: 15.75, 11: 15.75, 13: 15.75, 14: 26.1 },
                filas: [
                    [c('RESUMEN – ¿cuánto debo provisionar?', E.titulo)],
                    [c('Periodos: ' + this.nombresConsulta, E.nota)],
                    [],
                    ['', c('Fecha de corte', { b: 1, sz: 12 }), c(serial(corte), { b: 1, sz: 12, color: AZUL_DATO, fill: AMARILLO, fmt: 'dd/mm/yyyy' }), c('← use el último día del mes', { i: 1, sz: 9 })],
                    [],
                    ['', ...cab(['Concepto', 'Costa', 'Sierra', 'TOTAL'])],
                    fila('PROVISIÓN AL CORTE (registrar en el pasivo)', 'provision', destacadoT, destacadoN),
                    fila('Pagado por anticipado (activo)', 'pagado_anticipado', E.txt, E.num),
                    fila('Anticipos sin factura (cuenta por cobrar)', 'anticipos_sin_factura', E.txt, E.num),
                    fila('Por provisionar a futuro', 'futuro', E.txt, E.num),
                    fila('TOTAL A PROVISIONAR (hoy + futuro)', 'total_provisionar', totalT, totalN),
                    [],
                    ['', c('Próximos 12 meses', E.seccion)],
                    ['', ...cab(['Mes', 'Gasto del mes', 'PROVISIÓN al cierre', 'Anticipos sin factura'])],
                    ...proximos.map(m => ['', c(serial(m.mes), E.mes), c(r2(m.gasto_mes), E.num), c(r2(m.provision_total), E.num), c(r2(m.anticipos_sin_factura), E.num)]),
                ],
            }

            // 2. Contratos (en la plataforma cada contrato es de un periodo: plazo 1 año)
            const contratos = {
                nombre: 'Contratos',
                anchos: [19, 30, 22, 9, 8, 8, 13, 8, 14, 12, 12, 12, 12, 12, 12, 14, 15, 14, 15, 15, 30, 10, 34, 9],
                altos: { 1: 18, 4: 54.95 },
                fijar: 'C5',
                filas: [
                    [c('CONTRATOS', E.titulo)],
                    [c('Un contrato por fila. Amarillo = dato de la plataforma. Venta estimada = pedido + alcances aprobados; venta real = la verificada (si aún no hay, se usa la estimada).', E.nota)],
                    [, , , , , , , , c('VENTA POR AÑO DEL CONTRATO', E.grupo), , , , , , , c('TOTALES DEL CONTRATO', E.grupo)],
                    cab(['Contrato', 'Institución', 'Asesor', 'Temporada', 'Año inicio', 'Plazo (años)', 'Periodo final', '% comisión',
                        'Venta estimada por año (referencia)', 'Venta real año 1', 'Venta real año 2', 'Venta real año 3', 'Venta real año 4', 'Venta real año 5', 'Venta real año 6',
                        'Venta total estimada', 'Venta total actualizada (real + estimada)', 'Comisión total estimada', 'Comisión total actualizada',
                        'Diferencia comisión (actualizada – estimada)', 'Beneficiario autorizado', 'Estado', 'Observaciones', 'Mes provisión']),
                    ...this.contratos.map(x => {
                        const real = x.venta_origen === 'Real'
                        const actualizada = real ? x.venta : x.venta_estimada
                        const comEstimada = r2(x.venta_estimada * Number(x.porcentaje || 0) / 100)
                        const cv = x.convenio_id ? convenioPorId[x.convenio_id] : null
                        const obs = [x.tipo_venta === 'Directa' ? 'Venta directa' : 'Venta por lista']
                        if (cv) obs.push('Convenio de ' + cv.anios + ' años desde ' + cv.periodo_inicio)
                        return [
                            c(x.contrato, E.dato), c(x.institucion, E.dato), c(x.asesor, E.dato), c(x.region, E.datoC), c(anioDe(x.periodo), E.datoEntero),
                            c(1, E.datoEntero), c(x.periodo, E.txtC), c(Number(x.porcentaje || 0) / 100, E.datoPct),
                            c(r2(x.venta_estimada), E.datoNum), c(real ? r2(x.venta) : '', E.datoNum),
                            c('', E.datoClaro), c('', E.datoClaro), c('', E.datoClaro), c('', E.datoClaro), c('', E.datoClaro),
                            c(r2(x.venta_estimada), E.num), c(r2(actualizada), E.num), c(comEstimada, E.num), c(r2(x.comision), E.num),
                            c(r2(x.comision - comEstimada), E.numDif),
                            c((beneficiarios[x.id_pedido] || []).join(' / '), E.dato), c(real ? 'Verificado' : 'Activo', E.dato), c(obs.join('. '), E.dato),
                            c(x.region === 'Costa' ? Number(this.mesCosta) : Number(this.mesSierra), E.entero),
                        ]
                    }),
                ],
            }

            // 3. Pagos (lo que el facturador registra en cada pago)
            const pagos = {
                nombre: 'Pagos',
                anchos: [19, 30, 12, 30, 12, 13, 14, 13, 10, 22, 18, 10],
                altos: { 1: 18, 4: 32.1 },
                fijar: 'B5',
                filas: [
                    [c('PAGOS', E.titulo)],
                    [c('Valor bruto – retenciones = neto pagado. Si el anticipo aún no tiene factura, el N° de factura queda vacío.', E.nota)],
                    [],
                    cab(['Contrato', 'Periodo', 'Fecha de pago', 'Beneficiario', 'N° factura', 'Valor bruto', 'Retenciones (IVA + renta)', 'Neto pagado', '¿Habrá factura?', 'Estado', 'Forma de pago', 'Pago']),
                    ...this.pagos.map(p => [
                        c(contratoDePago(p), E.dato), c(periodoDePago(p), E.dato), c(serial(p.fecha_pago), E.datoFecha), c(p.beneficiario, E.dato), c(p.num_factura, E.dato),
                        c(r2(p.valor), E.datoNum), c(r2(p.retencion), E.datoNum), c(r2(p.valor - p.retencion), E.numB), c(p.habra_factura ? 'Sí' : 'No', E.dato),
                        c(p.num_factura ? 'Con factura' : (p.habra_factura ? 'Pendiente de factura' : 'Sin factura (no habrá)'), E.txt),
                        c(p.forma_pago, E.txt), c(p.estado, E.txtC),
                    ]),
                ],
            }

            // 4. Facturas (pagos con N° de factura)
            const facturas = {
                nombre: 'Facturas',
                anchos: [19, 30, 12, 12, 30, 12, 13, 11, 13, 14, 13, 13, 13],
                altos: { 1: 18, 4: 32.1 },
                fijar: 'B5',
                filas: [
                    [c('FACTURAS', E.titulo)],
                    [c('Valor total = subtotal 0% + subtotal 15% + IVA (el IVA es gasto). Son las facturas que registra el facturador en los pagos.', E.nota)],
                    [],
                    cab(['Contrato', 'Periodo', 'N° factura', 'Fecha emisión', 'Emisor', 'Subtotal 0%', 'Subtotal 15%', 'IVA', 'Valor total', 'Retenciones (IVA + renta)', 'Neto a pagar', 'Pagado (bruto)', 'Saldo por pagar']),
                    ...this.pagos.filter(p => p.num_factura).map(p => {
                        const iva = Number(p.iva || 0)
                        const sub = Number(p.subtotal || 0) || (p.valor - iva)
                        const pag = pagado(p) ? p.valor : 0
                        return [
                            c(contratoDePago(p), E.dato), c(periodoDePago(p), E.dato), c(p.num_factura, E.dato), c(serial(p.fecha_factura), E.datoFecha), c(p.beneficiario, E.dato),
                            c(r2(iva > 0 ? 0 : sub), E.datoNum), c(r2(iva > 0 ? sub : 0), E.datoNum), c(r2(iva), E.datoNum), c(r2(p.valor), E.numB),
                            c(r2(p.retencion), E.datoNum), c(r2(p.valor - p.retencion), E.num), c(r2(pag), E.num), c(r2(p.valor - pag), E.num),
                        ]
                    }),
                ],
            }

            // 5. Provisión anual
            const convRegion = rg => this.convenios.filter(cv => cv.region === rg && (cv.pagado_anticipado || cv.anticipos_sin_factura))
            const totales = [0, 0, 0, 0, 0, 0]
            const filaPeriodo = (nombre, mesProv, vals) => {
                vals.forEach((v, i) => { totales[i] += v })
                return [c(nombre, E.txt), c(mesProv ? serial(mesProv) : '', E.mesC), c(r2(vals[0]), E.num), c(r2(vals[1]), E.num), c(r2(vals[2]), E.numRojo),
                    c(r2(vals[3]), E.num), c(r2(vals[4]), E.num), c(r2(vals[5]), E.num)]
            }
            const filasPeriodo = []
            ;['Costa', 'Sierra'].forEach(rg => {
                this.porPeriodo.filter(p => p.region === rg).forEach(p => filasPeriodo.push(filaPeriodo(p.periodo, p.mes_provision,
                    [p.comision, p.facturado + p.convenio_aplicado, p.provision, p.pagado_anticipado, p.anticipos_sin_factura, p.futuro])))
                const cvs = convRegion(rg)
                if (cvs.length) {
                    filasPeriodo.push(filaPeriodo(rg + ' – convenios (anticipos sin aplicar)', '',
                        [0, 0, 0, this.sumar(cvs, 'pagado_anticipado'), this.sumar(cvs, 'anticipos_sin_factura'), 0]))
                }
            })
            const filasDetalle = this.contratos.map(x => [
                c(x.contrato, E.txt), c(x.institucion, E.txt), c(x.periodo, E.txt), c(serial(x.mes_provision), E.mesC), c(r2(x.venta), E.num), c(x.venta_origen, E.txtC),
                c(r2(x.comision), E.num), c(r2(x.facturado + x.convenio_aplicado), E.num), c(r2(x.provision), E.provision), c(r2(x.pagado_anticipado), E.num),
                c(r2(x.anticipos_sin_factura), E.num), c(r2(x.futuro), E.num), c(x.estado, E.txtC), c(r2(x.convenio_aplicado), E.num), c(r2(x.pagos_sin_factura), E.num),
            ])
            ;['Costa', 'Sierra'].forEach(rg => convRegion(rg).forEach(cv => filasDetalle.push([
                c(contratoConvenio[cv.id] || 'Convenio #' + cv.id, E.txt), c(cv.institucion, E.txt), c(rg + ' – convenio desde ' + cv.periodo_inicio, E.txt), c('', E.mesC),
                c(0, E.num), c('Convenio', E.txtC), c(0, E.num), c(0, E.num), c(0, E.provision), c(r2(cv.pagado_anticipado), E.num), c(r2(cv.anticipos_sin_factura), E.num),
                c(0, E.num), c('Anticipo de convenio sin aplicar', E.txtC), c('', E.num), c('', E.num),
            ])))
            const filaCabDetalle = 5 + filasPeriodo.length + 1 + 3 + 1
            const anual = {
                nombre: 'Provisión anual',
                anchos: [19, 30, 22, 12, 14, 12, 14, 14, 14, 14, 14, 14, 24, 14, 14],
                fijar: 'B6',
                filtro: 'A' + filaCabDetalle + ':O' + (filaCabDetalle + filasDetalle.length),
                filas: [
                    [c('PROVISIÓN ANUAL', E.titulo)],
                    [c('Fecha de corte: ' + this.fechaTexto(corte), E.rojo)],
                    [c('Periodos: ' + this.nombresConsulta, E.nota)],
                    [c('Total por periodo', E.seccion)],
                    cab(['Periodo', 'Mes de provisión', 'Comisión', 'Facturado', 'PROVISIÓN AL CORTE', 'Pagado por anticipado', 'Anticipos sin factura', 'Por provisionar a futuro']),
                    ...filasPeriodo,
                    [c('TOTAL', E.totalTxt), c('', E.totalTxt), ...totales.map(v => c(r2(v), E.totalNum))],
                    [],
                    [],
                    [c('Detalle por contrato y periodo', E.seccion)],
                    cab(['Contrato', 'Institución', 'Periodo', 'Mes de provisión', 'Venta del año', 'Venta real o estimada', 'Comisión', 'Facturado',
                        'PROVISIÓN AL CORTE', 'Pagado por anticipado', 'Anticipos sin factura', 'Por provisionar a futuro', 'Estado',
                        'De lo facturado: convenio aplicado', 'Pagos sin factura (no habrá)']),
                    ...filasDetalle,
                ],
            }
            anual.altos = { 1: 18, 4: 15.75, 5: 45 }
            anual.altos[filaCabDetalle - 1] = 15.75
            anual.altos[filaCabDetalle] = 45

            // 6. Provisión mensual
            const mensual = {
                nombre: 'Provisión mensual',
                anchos: [12, 11, 15, 15, 16, 14, 16, 16],
                altos: { 1: 18, 4: 32.1 },
                fijar: 'C5',
                filas: [
                    [c('PROVISIÓN MENSUAL – consolidado de todos los contratos', E.titulo)],
                    [c('Hasta la fecha de corte = Real; después = Proyección con lo registrado hoy.', E.nota)],
                    [],
                    cab(['Mes', 'Tipo', 'Provisión Costa', 'Provisión Sierra', 'PROVISIÓN TOTAL', 'Gasto del mes', 'Pagado por anticipado', 'Anticipos sin factura']),
                    ...this.mensual.map(m => {
                        const p = m.tipo !== 'Real'
                        return [c(serial(m.mes), p ? E.proyMes : E.mes), c(m.tipo, p ? E.proyC : E.txtC), c(r2(m.provision_costa), p ? E.proyNum : E.num),
                            c(r2(m.provision_sierra), p ? E.proyNum : E.num), c(r2(m.provision_total), p ? E.proyProv : E.provision), c(r2(m.gasto_mes), p ? E.proyNum : E.num),
                            c(r2(m.pagado_anticipado), p ? E.proyNum : E.num), c(r2(m.anticipos_sin_factura), p ? E.proyNum : E.num)]
                    }),
                ],
            }

            return [resumen, contratos, pagos, facturas, anual, mensual]
        },
        exportar() {
            try {
                descargarExcel(this.armarHojasExcel(), 'Reporte_Provision_' + this.corte + '.xlsx')
            } catch (e) {
                this.$vs.notify({ title: 'Error', text: 'No se pudo generar el Excel', color: 'danger' })
            }
        },
    },
}
</script>

<style scoped>
.rpc { display: flex; flex-direction: column; gap: 14px; padding-bottom: 12px; }
.rpc-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px 16px; box-shadow: 0 1px 2px rgba(15, 23, 42, .04); }
.rpc-sinpad { padding: 0; }

/* Encabezado */
.rpc-hero { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; padding: 20px 24px; border-radius: 16px; color: #fff; background: #1e3a8a; }
.rpc-hero__eyebrow { display: inline-block; font-size: 10px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; padding: 3px 10px; border-radius: 999px; background: rgba(255, 255, 255, .12); border: 1px solid rgba(255, 255, 255, .2); }
.rpc-hero__title { font-size: 22px; font-weight: 800; margin: 8px 0 2px; color: #fff; }
.rpc-hero__subtitle { font-size: 13px; color: #cbd5e1; margin: 0; }
.rpc-hero__actions { display: flex; flex-wrap: wrap; gap: 8px; }

/* Botones */
.rpc-btn { display: inline-flex; align-items: center; gap: 6px; border: 1px solid transparent; border-radius: 10px; padding: 8px 14px; font-size: 13px; font-weight: 700; cursor: pointer; }
.rpc-btn:disabled { opacity: .5; cursor: not-allowed; }
.rpc-btn--green { background: #059669; color: #fff; }
.rpc-btn--red { background: #dc2626; color: #fff; }
.rpc-btn--ghost { background: rgba(255, 255, 255, .12); color: #fff; border-color: rgba(255, 255, 255, .3); }
.rpc-btn--primary { background: #2563eb; color: #fff; min-width: 180px; justify-content: center; }
.rpc-btn--mini { background: #f1f5f9; color: #334155; border-color: #e2e8f0; padding: 6px 10px; font-size: 12px; }

/* Filtros */
.rpc-filtros { display: flex; flex-direction: column; gap: 12px; }
.rpc-filtros__fila { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 14px; }
.rpc-filtros__fila--fin { justify-content: space-between; align-items: center; }
.rpc-modo { display: inline-flex; border: 1px solid #cbd5e1; border-radius: 10px; overflow: hidden; }
.rpc-modo button { padding: 8px 14px; font-size: 13px; font-weight: 700; background: #fff; color: #334155; border: 0; cursor: pointer; }
.rpc-modo button.on { background: #1e3a8a; color: #fff; }
.rpc-campo { display: flex; flex-direction: column; }
.rpc-campo--ancho { flex: 1 1 420px; }
.rpc-label { display: block; font-size: 11px; font-weight: 700; color: #64748b; margin-bottom: 4px; }
.rpc-input { border: 1px solid #cbd5e1; border-radius: 10px; padding: 7px 10px; font-size: 13px; background: #fff; }
.rpc-input--buscar { flex: 1 1 260px; max-width: 420px; }
.rpc-links { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; font-size: 12px; }
.rpc-links .rpc-label { margin: 0; }
.rpc-links a { color: #2563eb; }
.rpc-links a.on { font-weight: 800; text-decoration: underline; }
.rpc-config { display: flex; flex-wrap: wrap; gap: 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px; }
.rpc-empty { border: 1px dashed #cbd5e1; border-radius: 14px; padding: 36px; text-align: center; color: #64748b; font-size: 14px; background: #fff; }

/* Chips */
.rpc-tools { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 12px; }
.rpc-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.rpc-chip { border: 1px solid #e2e8f0; background: #f8fafc; color: #334155; border-radius: 999px; padding: 5px 12px; font-size: 12px; font-weight: 700; cursor: pointer; }
.rpc-chip span { display: inline-block; min-width: 18px; margin-left: 4px; padding: 0 5px; border-radius: 999px; background: #e2e8f0; font-size: 11px; }
.rpc-chip--on { background: #1e3a8a; border-color: #1e3a8a; color: #fff; }
.rpc-chip--on span { background: rgba(255, 255, 255, .2); }

/* Tablas */
.rpc-titulo { font-size: 15px; font-weight: 800; color: #0f172a; margin-bottom: 8px; }
.rpc-titulo span { font-size: 12px; font-weight: 600; color: #64748b; margin-left: 6px; }
.rpc-tabla-wrap { overflow-x: auto; }
.rpc-tabla { width: 100%; border-collapse: collapse; font-size: 13px; }
.rpc-tabla th { font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: .05em; padding: 8px 10px; color: #334155; background: #f8fafc; border-bottom: 1px solid #e2e8f0; text-align: left; white-space: nowrap; }
.rpc-tabla td { padding: 9px 10px; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
.rpc-tabla .num { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
.rpc-tabla tfoot td { font-weight: 800; background: #f8fafc; border-top: 2px solid #e2e8f0; }
.rpc-destacado td { background: #fffbeb; font-weight: 700; }
.rpc-total td { background: #eef2ff; font-weight: 800; }
.rpc-corte td { background: #fffbeb; font-weight: 700; }
.rpc-proy td { color: #64748b; }
.rpc-fila { cursor: pointer; }
.rpc-fila:hover { background: #f8fafc; }
.rpc-fila--open { background: #f1f5f9; }
.rpc-detalle > td { background: #f8fafc; padding: 10px 14px 14px; border-bottom: 2px solid #cbd5e1; }
.rpc-ecuacion { margin-bottom: 8px; }
.rpc-inst { display: flex; gap: 6px; align-items: flex-start; }
.rpc-inst__nombre { font-weight: 700; color: #0f172a; }
.rpc-mini { width: 100%; border-collapse: collapse; font-size: 12px; background: #fff; }
.rpc-mini th { font-size: 10px; font-weight: 800; text-transform: uppercase; color: #64748b; padding: 5px 6px; border-bottom: 1px solid #e2e8f0; text-align: left; white-space: nowrap; }
.rpc-mini td { padding: 6px; border-bottom: 1px solid #f1f5f9; }
.rpc-mini .num { text-align: right; white-space: nowrap; }
.rpc-sin { text-align: center; color: #94a3b8; padding: 20px !important; }
.rpc-paginas { display: flex; align-items: center; justify-content: center; gap: 12px; padding: 10px; font-size: 12px; color: #475569; }
.rpc-nota { font-size: 11px; color: #64748b; padding: 8px 14px 10px; margin: 0; }

.rpc-badge { display: inline-block; font-size: 10px; font-weight: 700; border-radius: 6px; padding: 1px 6px; white-space: nowrap; }
.rpc-badge--green { background: #d1fae5; color: #065f46; }
.rpc-badge--amber { background: #fef3c7; color: #92400e; }
.rpc-badge--slate { background: #e2e8f0; color: #334155; }
.rpc-badge--red { background: #fee2e2; color: #991b1b; }
.rpc-sub { font-size: 11px; color: #64748b; }
.rpc-nowrap { white-space: nowrap; }
.t-green { color: #059669; }
.t-amber { color: #b45309; font-weight: 700; }
.t-red { color: #dc2626; font-weight: 700; }

@media (max-width: 640px) {
    .rpc-btn--primary { width: 100%; }
}
</style>
