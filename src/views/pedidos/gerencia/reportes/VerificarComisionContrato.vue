<template>
<div class="vcc">
    <div v-if="!contrato" class="vcc-card vcc-buscar">
        <div class="vcc-buscar__campo">
            <label class="vcc-label">Contrato</label>
            <input v-model="texto" class="vcc-input" placeholder="Ej.: C-S26-0000001-KRV" @keydown.enter.prevent="cargar" />
        </div>
        <button class="vcc-btn" :disabled="cargando || !texto.trim()" @click="cargar">
            <feather-icon icon="SearchIcon" svgClasses="h-4 w-4" /> {{ cargando ? 'Cargando...' : 'Verificar' }}
        </button>
    </div>

    <div v-if="!d && !cargando && !contrato" class="vcc-empty">Escribe el código del contrato y pulsa <b>Verificar</b> para ver cuánto de la comisión falta pagar.</div>

    <template v-if="d">
        <div class="vcc-card">
            <div class="vcc-cab">
                <div>
                    <div class="vcc-codigo">{{ d.contrato }}</div>
                    <div class="vcc-inst">{{ d.institucion }}</div>
                    <div class="vcc-sub">{{ d.periodo }} · {{ d.asesor }}</div>
                </div>
                <span class="vcc-badge" :class="d.pendiente > 0 ? 'vcc-badge--naranja' : 'vcc-badge--verde'">{{ d.pendiente > 0 ? 'Pendiente de pagar' : 'Cubierto' }}</span>
            </div>
            <table class="vcc-tabla vcc-calculo">
                <tbody>
                    <tr><td>Venta <span class="vcc-badge" :class="d.tipo_venta === 'Verificada' ? 'vcc-badge--verde' : 'vcc-badge--amarillo'">{{ d.tipo_venta }}</span></td><td class="num">{{ m(d.venta) }}</td></tr>
                    <tr><td>Comisión ({{ d.porcentaje }} %)</td><td class="num">{{ m(d.comision) }}</td></tr>
                    <tr><td>(−) Pagos de anticipo</td><td class="num">{{ m(-d.anticipo) }}</td></tr>
                    <template v-if="d.convenio">
                        <tr><td class="vcc-sub">Convenio global</td><td class="num vcc-sub">{{ m(d.convenio.global) }}</td></tr>
                        <tr><td class="vcc-sub">Años del convenio <span v-if="d.convenio.contratos > 1">(÷ {{ d.convenio.contratos }} contratos)</span></td><td class="num vcc-sub">{{ d.convenio.anios }}</td></tr>
                        <tr><td class="vcc-sub">Convenio pagado <span v-if="d.convenio.aplicado_antes > 0">(menos {{ m(d.convenio.aplicado_antes) }} aplicado en años anteriores)</span></td><td class="num vcc-sub">{{ m(d.convenio.disponible) }}</td></tr>
                    </template>
                    <tr><td>(−) Cuota convenio del año <div class="vcc-sub" v-if="d.convenio">{{ m(d.convenio.global) }} ÷ {{ d.convenio.anios }} años<span v-if="d.convenio.contratos > 1"> ÷ {{ d.convenio.contratos }} contratos</span> = {{ m(d.convenio.cuota) }}<span v-if="d.convenio_usado < d.convenio.cuota">; se resta solo {{ m(d.convenio_usado) }}</span></div></td><td class="num">{{ m(-d.convenio_usado) }}</td></tr>
                    <tr class="vcc-total"><td>PENDIENTE DE PAGAR</td><td class="num">{{ m(d.pendiente) }}</td></tr>
                    <tr v-if="d.convenio_adelantado > 0"><td class="vcc-sub">Convenio adelantado para los próximos años</td><td class="num vcc-sub">{{ m(d.convenio_adelantado) }}</td></tr>
                    <tr v-if="d.pagado_de_mas > 0"><td class="t-rojo">Pagado de más</td><td class="num t-rojo">{{ m(d.pagado_de_mas) }}</td></tr>
                </tbody>
            </table>
        </div>

        <div class="vcc-card vcc-sinpad vcc-scroll">
            <div class="vcc-titulo">Pagos hechos</div>
            <table class="vcc-tabla">
                <thead>
                    <tr><th>Clase</th><th>Detalle</th><th>Beneficiario</th><th>N° factura</th><th>Forma de pago</th><th>Fecha</th><th class="num">Valor</th></tr>
                </thead>
                <tbody>
                    <tr v-for="(p, i) in d.pagos" :key="i">
                        <td><span class="vcc-badge" :class="p.clase === 'Convenio' ? 'vcc-badge--azul' : 'vcc-badge--amarillo'">{{ p.clase }}</span></td>
                        <td>{{ p.detalle }}</td>
                        <td>{{ p.beneficiario }}</td>
                        <td>{{ p.factura }}</td>
                        <td>{{ p.forma_pago }}</td>
                        <td class="vcc-nowrap">{{ fecha(p.fecha) }}</td>
                        <td class="num">{{ m(p.valor) }}</td>
                    </tr>
                    <tr v-if="!d.pagos.length"><td colspan="7" class="vcc-sin">Sin pagos registrados.</td></tr>
                </tbody>
            </table>
        </div>
    </template>
</div>
</template>

<script>
export default {
    name: 'VerificarComisionContrato',
    props: {
        // Si viene el contrato (desde Información contratos) se carga solo y no se muestra el buscador
        contrato: { type: String, default: '' },
    },
    data() {
        return {
            texto: '',
            cargando: false,
            d: null,
        }
    },
    watch: {
        contrato: {
            immediate: true,
            handler(v) {
                if (v) {
                    this.texto = v
                    this.cargar()
                }
            },
        },
    },
    methods: {
        async cargar() {
            const contrato = this.texto.trim()
            if (!contrato) return
            this.cargando = true
            try {
                const res = await this.$http.get(this.$server_url + 'verificarComisionContrato/detalle', { params: { contrato } })
                this.d = res.data.data
            } catch (e) {
                this.d = null
                const msg = e.response && e.response.data && e.response.data.message
                this.$vs.notify({ title: 'Atención', text: msg || 'No se pudo cargar el contrato', color: 'warning' })
            }
            this.cargando = false
        },
        m(v) {
            return (Number(v) || 0).toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        },
        fecha(f) {
            const s = String(f || '').slice(0, 10).split('-')
            return s.length === 3 ? s[2] + '/' + s[1] + '/' + s[0] : ''
        },
    },
}
</script>

<style scoped>
.vcc { display: flex; flex-direction: column; gap: 14px; padding-bottom: 12px; }
.vcc-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px 16px; }
.vcc-sinpad { padding: 0; }
.vcc-scroll { overflow-x: auto; }
.vcc-buscar { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 12px; }
.vcc-buscar__campo { flex: 1 1 280px; max-width: 420px; }
.vcc-label { display: block; font-size: 11px; font-weight: 700; color: #64748b; margin-bottom: 4px; }
.vcc-input { width: 100%; border: 1px solid #cbd5e1; border-radius: 10px; padding: 8px 12px; font-size: 14px; }
.vcc-btn { display: inline-flex; align-items: center; gap: 6px; border: 0; border-radius: 10px; padding: 9px 16px; font-size: 13px; font-weight: 700; background: #2563eb; color: #fff; cursor: pointer; }
.vcc-btn:disabled { opacity: .5; cursor: not-allowed; }
.vcc-empty { border: 1px dashed #cbd5e1; border-radius: 14px; padding: 32px; text-align: center; color: #64748b; background: #fff; }
.vcc-cab { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 10px; margin-bottom: 10px; }
.vcc-codigo { font-size: 12px; font-weight: 800; color: #2563eb; }
.vcc-inst { font-size: 16px; font-weight: 800; color: #0f172a; }
.vcc-sub { font-size: 11px; color: #64748b; font-weight: 400; }
.vcc-titulo { font-size: 14px; font-weight: 800; color: #0f172a; padding: 12px 14px 6px; }
.vcc-tabla { width: 100%; border-collapse: collapse; font-size: 13px; }
.vcc-tabla th { font-size: 10px; font-weight: 800; text-transform: uppercase; padding: 8px 10px; color: #334155; background: #f8fafc; border-bottom: 1px solid #e2e8f0; text-align: left; white-space: nowrap; }
.vcc-tabla td { padding: 8px 10px; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
.vcc-tabla .num { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
.vcc-calculo { max-width: 620px; }
.vcc-total td { background: #fff7ed; font-weight: 800; font-size: 15px; color: #9a3412; }
.vcc-sin { text-align: center; color: #94a3b8; padding: 18px !important; }
.vcc-nowrap { white-space: nowrap; }
.vcc-badge { display: inline-block; font-size: 11px; font-weight: 700; border-radius: 6px; padding: 2px 8px; white-space: nowrap; }
.vcc-badge--verde { background: #d1fae5; color: #065f46; }
.vcc-badge--amarillo { background: #fef3c7; color: #92400e; }
.vcc-badge--naranja { background: #ffedd5; color: #9a3412; }
.vcc-badge--azul { background: #dbeafe; color: #1e40af; }
.t-rojo { color: #dc2626; font-weight: 700; }
</style>
