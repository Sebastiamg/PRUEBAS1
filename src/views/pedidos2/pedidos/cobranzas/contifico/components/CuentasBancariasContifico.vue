<template>
<!-- Equivale a la pestaña «Cuentas de banco» de Perseo: aquí se asocia cada cuenta de pago de la plataforma con una cuenta bancaria de Contífico -->
<div class="cc-cuentas p-5">
    <div class="cc-card">
        <div class="cc-card-titulo"><i class="fas fa-university"></i> Cuentas de banco · {{ nombreEmpresa }}</div>
        <p class="cc-muted mb-3">
            Las transferencias y depósitos necesitan una cuenta bancaria de Contífico. Asocie cada cuenta de pago de la plataforma con la cuenta que le corresponde en Contífico.
            Los cheques no la necesitan. Las cuentas bancarias se crean en Contífico (Bancos → Configuraciones).
        </p>
        <div v-if="cargando" class="cc-vacio">Cargando…</div>
        <div v-else-if="datos.contifico.length === 0" class="cc-aviso cc-aviso-warn">
            Esta empresa no tiene cuentas bancarias en Contífico. Cree una en Contífico para poder enviar transferencias.
        </div>
        <div v-else class="cc-tabla-wrap">
            <table class="cc-tabla">
                <thead><tr><th>Cuenta de pago (plataforma)</th><th>N° de cuenta</th><th style="width:360px;">Cuenta bancaria en Contífico</th></tr></thead>
                <tbody>
                    <tr v-for="c in cuentasActivas" :key="c.cue_pag_codigo">
                        <td><b>{{ c.cue_pag_nombre }}</b></td>
                        <td class="cc-mono">{{ c.cue_pag_numero }}</td>
                        <td>
                            <select class="cc-select-nativo" :value="actual(c.cue_pag_codigo)" @change="guardar(c, $event.target.value)">
                                <option value="">— Sin equivalencia —</option>
                                <option v-for="b in datos.contifico" :key="b.id" :value="b.id">{{ b.nombre }} ({{ b.numero }})</option>
                            </select>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>
</div>
</template>

<script>
import cobranzasContificoMixin from '../cobranzasContificoMixin'

export default {
    name: 'CuentasBancariasContifico',
    mixins: [cobranzasContificoMixin],
    props: {
        empresa: { type: Object, required: true }
    },
    data() {
        return { cargando: false, datos: { plataforma: [], contifico: [], mapeo: [] } }
    },
    computed: {
        nombreEmpresa() { return this.empresa.descripcion_corta || this.empresa.nombre || ''; },
        cuentasActivas() { return (this.datos.plataforma || []).filter(c => Number(c.cue_pag_estado) !== 1); }
    },
    watch: {
        'empresa.id'() { this.cargar(); }
    },
    created() { this.cargar(); },
    methods: {
        cargar() {
            const me = this;
            me.cargando = true;
            me.$http.get(me.urlContifico('cuentas-bancarias'))
                .then(res => { me.datos = res.data.data; me.$emit('mapeo', me.datos.mapeo || []); })
                .catch(err => me.notificar(me.mensajeError(err, 'No se pudieron cargar las cuentas bancarias de Contífico.'), 'danger'))
                .then(() => { me.cargando = false; });
        },
        actual(cuePagCodigo) {
            const m = (this.datos.mapeo || []).find(x => Number(x.cue_pag_codigo) === Number(cuePagCodigo));
            return m ? m.cuenta_bancaria_id : '';
        },
        guardar(cuenta, cuentaBancariaId) {
            const me = this;
            me.$http.post(me.urlContifico('cuentas-bancarias/mapeo'), { cue_pag_codigo: cuenta.cue_pag_codigo, cuenta_bancaria_id: cuentaBancariaId })
                .then(res => { me.notificar(res.data.message, 'success', 'icon-check'); me.cargar(); })
                .catch(err => { me.notificar(me.mensajeError(err, 'No se pudo guardar la equivalencia.'), 'danger'); me.cargar(); });
        }
    }
}
</script>
