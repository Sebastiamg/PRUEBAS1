<template>
<!-- Equivale a la pestaña «Cuentas de banco» de Perseo: las cuentas son las de 1_1_cuenta_pago y se sincronizan con las cuentas bancarias de Contífico de la empresa -->
<div class="cc-cuentas p-5">
    <div class="cc-card">
        <div class="cc-card-titulo"><i class="fas fa-university"></i> Cuentas de banco · {{ nombreEmpresa }}</div>
        <div class="cc-acciones-fila mb-3">
            <button type="button" class="cc-btn cc-btn-ok" @click="abrirNueva"><i class="fas fa-plus"></i> Agregar cuenta</button>
            <button type="button" class="cc-btn cc-btn-borde" :disabled="sincronizando" @click="sincronizar()">
                <i class="fas fa-sync-alt" :class="{ 'fa-spin': sincronizando }"></i> Sincronizar con Contífico
            </button>
            <div style="min-width:260px;margin-left:auto;">
                <v-select :options="bancos" :reduce="b => b.ban_codigo" label="ban_nombre" v-model="filtroBanco" placeholder="Filtrar por banco" class="cc-vselect cc-vselect-chico" />
            </div>
        </div>
        <p class="cc-muted mb-3">
            Las cuentas nuevas de Contífico se traen al pulsar «Sincronizar» y al abrir esta pestaña; las ya importadas siguen sus cambios (nombre, número, banco, estado). Una cuenta que ya existía en la plataforma nunca se modifica: solo se enlaza por número, sin duplicarse.
            Contífico no permite crear ni editar cuentas desde la plataforma: una cuenta agregada aquí queda «Sin enlazar» hasta que se cree en Contífico con el mismo número.
        </p>
        <div v-if="cargando" class="cc-vacio">Cargando…</div>
        <div v-else-if="!cuentasFiltradas.length" class="cc-vacio">No hay cuentas.</div>
        <div v-else class="cc-cta-grid">
            <div v-for="c in cuentasFiltradas" :key="c.cue_pag_codigo" class="cc-cta-card" :class="{ 'cc-cta-inactiva': Number(c.cue_pag_estado) === 1 }">
                <div class="cc-cta-cab">
                    <div class="cc-cta-pills">
                        <span v-if="cuentaContifico(c.cue_pag_codigo)" class="cc-pill cc-pill-ok" :title="cuentaContifico(c.cue_pag_codigo).nombre"><i class="fas fa-link"></i> Enlazada con Contífico</span>
                        <span v-else-if="!tieneNumeroReal(c)" class="cc-pill cc-pill-muted">No aplica en Contífico</span>
                        <span v-else class="cc-pill cc-pill-warn">Sin enlazar</span>
                        <span v-if="Number(c.cue_pag_estado) === 1" class="cc-pill cc-pill-muted">Inactiva</span>
                    </div>
                    <div v-if="!protegida(c)" class="cc-cta-acciones">
                        <template v-if="Number(c.cue_pag_estado) === 0">
                            <button type="button" class="cc-btn cc-btn-sm cc-btn-borde" title="Editar" @click="abrirEditar(c)"><i class="fas fa-pen"></i></button>
                            <button type="button" class="cc-btn cc-btn-sm cc-btn-peligro-borde" title="Deshabilitar cuenta" @click="cambiarEstado(c)"><i class="fas fa-ban"></i></button>
                        </template>
                        <button v-else type="button" class="cc-btn cc-btn-sm cc-btn-ok" title="Habilitar cuenta" @click="cambiarEstado(c)"><i class="fas fa-check"></i></button>
                    </div>
                </div>
                <div class="cc-cta-banco">Banco {{ nombreBanco(c.ban_codigo) }}</div>
                <div v-if="Number(c.cue_pag_tipo_cuenta) === 1" class="cc-cta-notas">CTA. NOTAS</div>
                <p><b>N° Cta:</b> <span class="cc-mono">{{ c.cue_pag_numero }}</span></p>
                <p><b>Cta. Nombre:</b> {{ c.cue_pag_nombre }}</p>
                <p v-if="c.cue_pag_descripcion" class="cc-muted"><b>Descripción:</b> {{ c.cue_pag_descripcion }}</p>
            </div>
        </div>
    </div>

    <vs-popup :title="form.cue_pag_codigo ? 'Editar cuenta N° ' + form.cue_pag_numero : 'Agregar cuenta de banco'" :active.sync="popupForm" class="cc-popup cc-popup-medio">
        <p v-if="form.enlazada" class="cc-muted mb-3">Esta cuenta se importó de Contífico y sigue sus cambios: el banco, el número y el nombre se cambian en Contífico y llegan aquí al sincronizar. Aquí solo se edita la descripción (si la cambia, deja de seguir a Contífico) y si es cuenta de notas.</p>
        <div class="cc-cta-form">
            <div class="cc-cta-fila">
                <label class="cc-label">Banco *</label>
                <v-select :options="bancos" :reduce="b => b.ban_codigo" label="ban_nombre" v-model="form.ban_codigo" :disabled="form.enlazada" placeholder="--Seleccione banco--" class="cc-vselect" />
            </div>
            <div class="cc-cta-fila cc-cta-doble">
                <div>
                    <label class="cc-label">Número de cuenta *</label>
                    <vs-input class="w-full" type="number" v-model="form.cue_pag_numero" :disabled="form.enlazada" />
                </div>
                <div>
                    <label class="cc-label">Nombre de la cuenta *</label>
                    <vs-input class="w-full" v-model="form.cue_pag_nombre" :disabled="form.enlazada" />
                </div>
            </div>
            <div class="cc-cta-fila">
                <label class="cc-label">Descripción</label>
                <vs-input class="w-full" v-model="form.cue_pag_descripcion" />
            </div>
            <div class="cc-cta-fila cc-cta-switch">
                <label class="cc-label" style="margin:0 12px 0 0;">Cuenta de notas</label>
                <vs-switch color="dark" v-model="form.notas"><span slot="on">SI</span><span slot="off">NO</span></vs-switch>
            </div>
        </div>
        <div class="cc-pie-popup">
            <button type="button" class="cc-btn cc-btn-ok" :disabled="guardando" @click="guardar"><i class="fas fa-check"></i> Guardar</button>
            <button type="button" class="cc-btn cc-btn-peligro-borde" @click="popupForm = false">Cancelar</button>
        </div>
    </vs-popup>
</div>
</template>

<script>
import vSelect from 'vue-select'
import cobranzasContificoMixin from '../cobranzasContificoMixin'

const CUENTAS_INTERNAS = [6, 8, 9]; // retenciones y cruces: no se editan ni se deshabilitan (igual que en Perseo)

export default {
    name: 'CuentasBancariasContifico',
    mixins: [cobranzasContificoMixin],
    components: { 'v-select': vSelect },
    props: {
        empresa: { type: Object, required: true }
    },
    data() {
        return {
            cargando: false, sincronizando: false, guardando: false, popupForm: false, filtroBanco: null,
            datos: { plataforma: [], contifico: [], mapeo: [], bancos: [] },
            form: { cue_pag_codigo: null, ban_codigo: null, cue_pag_numero: '', cue_pag_nombre: '', cue_pag_descripcion: '', notas: false, enlazada: false }
        }
    },
    computed: {
        nombreEmpresa() { return this.empresa.descripcion_corta || this.empresa.nombre || ''; },
        bancos() { return this.datos.bancos || []; },
        cuentasFiltradas() {
            const lista = this.datos.plataforma || [];
            return this.filtroBanco ? lista.filter(c => Number(c.ban_codigo) === Number(this.filtroBanco)) : lista;
        }
    },
    watch: {
        'empresa.id'() { this.iniciar(); }
    },
    created() { this.iniciar(); },
    methods: {
        // Al abrir la pestaña se trae lo nuevo de Contífico y luego se muestra la lista
        iniciar() {
            this.sincronizar(true);
        },
        cargar() {
            const me = this;
            me.cargando = true;
            return me.$http.get(me.urlContifico('cuentas-bancarias'))
                .then(res => { me.datos = res.data.data; me.$emit('mapeo', me.datos.mapeo || []); })
                .catch(err => me.notificar(me.mensajeError(err, 'No se pudieron cargar las cuentas.'), 'danger'))
                .then(() => { me.cargando = false; });
        },
        sincronizar(silencioso) {
            const me = this;
            me.sincronizando = true;
            return me.$http.post(me.urlContifico('cuentas-bancarias/sincronizar'))
                .then(res => { if (silencioso !== true || (res.data.data && (res.data.data.importadas || res.data.data.enlazadas))) { me.notificar(res.data.message, 'success', 'icon-check'); } })
                .catch(err => { if (silencioso !== true) { me.notificar(me.mensajeError(err, 'No se pudo sincronizar con Contífico.'), 'danger'); } })
                .then(() => { me.sincronizando = false; return me.cargar(); });
        },
        nombreBanco(codigo) {
            const b = this.bancos.find(x => Number(x.ban_codigo) === Number(codigo));
            return b ? b.ban_nombre : '';
        },
        cuentaContifico(cuePagCodigo) {
            const m = (this.datos.mapeo || []).find(x => Number(x.cue_pag_codigo) === Number(cuePagCodigo));
            return m ? ((this.datos.contifico || []).find(b => b.id === m.cuenta_bancaria_id) || { nombre: 'Cuenta de Contífico' }) : null;
        },
        tieneNumeroReal(c) { return String(c.cue_pag_numero || '').replace(/[0\s]/g, '') !== ''; },
        protegida(c) { return CUENTAS_INTERNAS.indexOf(Number(c.cue_pag_codigo)) >= 0; },
        abrirNueva() {
            this.form = { cue_pag_codigo: null, ban_codigo: null, cue_pag_numero: '', cue_pag_nombre: '', cue_pag_descripcion: '', notas: false, enlazada: false };
            this.popupForm = true;
        },
        abrirEditar(c) {
            this.form = { cue_pag_codigo: c.cue_pag_codigo, ban_codigo: c.ban_codigo, cue_pag_numero: c.cue_pag_numero, cue_pag_nombre: c.cue_pag_nombre, cue_pag_descripcion: c.cue_pag_descripcion || '', notas: Number(c.cue_pag_tipo_cuenta) === 1, enlazada: !!this.cuentaContifico(c.cue_pag_codigo) && !!c.sigue_contifico };
            this.popupForm = true;
        },
        guardar() {
            const me = this, f = me.form;
            if (!f.ban_codigo || !String(f.cue_pag_numero).trim() || !String(f.cue_pag_nombre).trim()) {
                me.notificar('Complete banco, número y nombre de la cuenta.', 'warning', 'icon-info');
                return;
            }
            me.guardando = true;
            const tipo = f.notas ? 1 : 0;
            let peticion;
            if (f.cue_pag_codigo) {
                // Edición: mismo endpoint que usa la pestaña de Perseo
                peticion = me.$http.post(me.$server_url + 'cuenta_registro', {
                    editar: 'yes', cue_pag_codigo: f.cue_pag_codigo, ban_codigo: f.ban_codigo, cue_pag_numero: f.cue_pag_numero,
                    cue_pag_nombre: f.cue_pag_nombre, cue_pag_descripcion: f.cue_pag_descripcion, cue_pag_tipo_cuenta: tipo
                }).then(res => {
                    if (Number(res.data.status) !== 1) { throw { response: { data: res.data } }; }
                    me.notificar('Cuenta actualizada.', 'success', 'icon-check');
                });
            } else {
                peticion = me.$http.post(me.urlContifico('cuentas-bancarias/crear'), {
                    ban_codigo: f.ban_codigo, cue_pag_numero: String(f.cue_pag_numero), cue_pag_nombre: f.cue_pag_nombre,
                    cue_pag_descripcion: f.cue_pag_descripcion, cue_pag_tipo_cuenta: tipo, user_created: me.usuarioId()
                }).then(res => { me.notificar(res.data.message, res.data.warning ? 'warning' : 'success', res.data.warning ? 'icon-info' : 'icon-check'); });
            }
            peticion
                .then(() => { me.popupForm = false; return me.cargar(); })
                .catch(err => me.notificar(me.mensajeError(err, 'No se pudo guardar la cuenta.'), 'danger'))
                .then(() => { me.guardando = false; });
        },
        cambiarEstado(c) {
            const me = this;
            const nuevo = Number(c.cue_pag_estado) === 1 ? 0 : 1;
            me.$http.post(me.$server_url + 'desactivar_activar_cuenta', { cue_pag_codigo: c.cue_pag_codigo, cue_pag_estado: nuevo })
                .then(() => { me.notificar(nuevo === 1 ? 'Cuenta deshabilitada.' : 'Cuenta habilitada.', 'success', 'icon-check'); return me.cargar(); })
                .catch(err => me.notificar(me.mensajeError(err, 'No se pudo cambiar el estado.'), 'danger'));
        }
    }
}
</script>

<style>
.cc-cta-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(420px, 1fr)); gap: 16px; }
/* Igual que la tarjeta (vx-card) de Perseo: fondo plano, sin borde de color y con su misma sombra suave */
.cc-cta-card { background: #fff; border: 0; border-radius: .5rem; padding: 16px 20px 14px; box-shadow: 0 4px 25px 0 rgba(0, 0, 0, .1); }
.cc-cta-card p { margin: 4px 0; font-size: 14px; }
.cc-cta-inactiva { background: #e2e3e5; }
.cc-cta-cab { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; min-height: 32px; }
.cc-cta-pills { display: flex; flex-wrap: wrap; gap: 6px; }
.cc-cta-acciones { display: flex; gap: 14px; align-items: center; }
.cc-cta-acciones .cc-btn { min-width: 42px; height: 38px; padding: 0 14px; font-size: 15px; }
.cc-cta-banco { text-align: center; font-weight: 700; font-size: 15px; margin: 2px 0 8px; color: #2c2c2c; }
.cc-cta-notas { color: #ea5455; font-weight: 700; font-size: 13px; margin-bottom: 4px; }
.cc-cta-form .cc-cta-fila { margin-bottom: 16px; }
.cc-cta-doble { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.cc-cta-switch { display: flex; align-items: center; }
</style>
