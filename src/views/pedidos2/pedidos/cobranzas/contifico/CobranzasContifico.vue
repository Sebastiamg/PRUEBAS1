<template>
<!-- Equivale a cobranzas/cobranzas.vue de Perseo (modo nuevo): pestañas, búsqueda por empresa y CI/RUC, información del cliente y, debajo, el resumen de facturas y cobros (solo lectura; los cheques y las cuentas bancarias quedan ocultos) -->
<div class="cc">
    <vx-card class="mt-5">
        <vs-tabs alignment="fixed" class="mt-3">
            <!-- ===================== ABONOS Y CHEQUES ===================== -->
            <vs-tab :label="cobroEnPlataforma ? 'Abonos y Cheques' : 'Facturas y cobros'">
                <div class="p-5">
                    <div class="cc-franja">
                        <span class="cc-chip-sistema"><i class="fas fa-file-invoice-dollar"></i> Contífico</span>
                        <button v-if="periodoTienePerseo" type="button" class="cc-btn cc-btn-sm cc-btn-borde" @click="$emit('cambiar-sistema')">
                            <i class="fas fa-exchange-alt"></i> Cambiar sistema
                        </button>
                    </div>

                    <!-- Búsqueda: empresa + CI/RUC -->
                    <div class="cc-card cc-busqueda">
                        <div class="cc-busqueda-grid">
                            <div>
                                <label class="cc-label">Empresa <span class="cc-req">*</span></label>
                                <v-select :options="empresas" :reduce="e => e" :getOptionLabel="etiquetaEmpresa" v-model="empresaSel" placeholder="Seleccione empresa" @input="cambioEmpresa" class="cc-vselect" />
                                <small v-if="!empresaSel" class="cc-error">Campo requerido</small>
                            </div>
                            <div>
                                <label class="cc-label">CI o RUC del Cliente <span class="cc-req">*</span></label>
                                <div class="cc-fila-busqueda">
                                    <vs-input class="w-full" placeholder="Cédula, RUC o nombre (mínimo 3 caracteres)" v-model="busqueda" :disabled="!empresaSel" @keypress.enter="buscarCliente" />
                                    <button type="button" class="cc-btn cc-btn-primario" :disabled="!empresaSel || busqueda.trim().length < 3 || buscando" @click="buscarCliente">
                                        <i class="fas fa-search"></i> Buscar
                                    </button>
                                </div>
                                <small class="cc-muted"><i class="fas fa-info-circle"></i> Si no conoce el documento, puede buscarlo por institución abajo</small>
                            </div>
                        </div>

                        <div v-if="buscando" class="cc-vacio mt-3">Buscando en Contífico…</div>
                        <div v-else-if="busquedaHecha && !clienteSel && resultados.length === 0" class="cc-aviso cc-aviso-warn mt-3">
                            <i class="fas fa-exclamation-triangle"></i> No se encontraron clientes en Contífico con ese dato.
                        </div>
                        <div v-if="!clienteSel && resultados.length > 1" class="cc-resultados">
                            <div v-for="c in resultados" :key="c.id" class="cc-resultado" @click="seleccionarCliente(c)">
                                <b>{{ c.razon_social }}</b>
                                <span class="cc-muted">{{ c.cedula || c.ruc }}<span v-if="c.cedula && c.ruc"> · {{ c.ruc }}</span><span v-if="c.email"> · {{ c.email }}</span></span>
                            </div>
                        </div>
                    </div>

                    <!-- ¿No conoce el CI/RUC? -->
                    <div class="cc-card cc-acordeon" v-if="empresaSel">
                        <div class="cc-acordeon-cabecera" @click="mostrarInstitucion = !mostrarInstitucion">
                            <div>
                                <b><i class="fas fa-question-circle mr-1"></i> ¿No conoce el CI/RUC? Busque por nombre de institución</b>
                                <div class="cc-muted">Encuentre la institución y copie su RUC para buscar</div>
                            </div>
                            <i class="fas" :class="mostrarInstitucion ? 'fa-chevron-up' : 'fa-chevron-down'"></i>
                        </div>
                        <div v-show="mostrarInstitucion" class="cc-acordeon-cuerpo">
                            <cobranzas-filtro-local-ventas :periodoSelect="periodoObj" :listaEmpresas="empresas" @copiar-ruc="copiarRuc" />
                        </div>
                    </div>

                    <!-- Información del cliente -->
                    <div v-if="clienteSel" class="cc-card cc-info-cliente">
                        <div class="cc-info-cabecera">
                            <h5>Información del Cliente</h5>
                            <span class="cc-pill cc-pill-ok">Cliente validado en Contífico</span>
                        </div>
                        <div class="cc-info-cuerpo">
                            <div>
                                <p><b>Cliente:</b> {{ clienteSel.razon_social }}</p>
                                <p><b>Documento:</b> <span class="cc-mono">{{ clienteSel.cedula || clienteSel.ruc }}</span><span v-if="clienteSel.cedula && clienteSel.ruc" class="cc-muted"> · RUC {{ clienteSel.ruc }}</span></p>
                                <div class="cc-fila-empresa">
                                    <b>Empresa:</b>
                                    <v-select :options="empresas" :reduce="e => e" :getOptionLabel="etiquetaEmpresa" v-model="empresaSel" :clearable="false" @input="cambioEmpresaConCliente" class="cc-vselect cc-vselect-chico" />
                                </div>
                            </div>
                            <div class="cc-info-estados">
                                <div><span>Plataforma:</span><span class="cc-pill" :class="estadoPlataforma ? 'cc-pill-ok' : 'cc-pill-err'">{{ estadoPlataforma ? 'Encontrado' : 'No encontrado' }}</span></div>
                                <div><span>Contífico:</span><span class="cc-pill cc-pill-ok">Encontrado</span></div>
                            </div>
                        </div>
                        <div class="text-right">
                            <button type="button" class="cc-btn cc-btn-sm cc-btn-borde" @click="limpiarCliente"><i class="fas fa-search"></i> Buscar otro cliente</button>
                        </div>
                    </div>

                    <!-- Resumen y abonos (equivale a screenFacturasNotas.vue) -->
                    <div v-if="clienteSel && empresaSel" class="mt-4">
                        <div v-if="cargandoDocs" class="cc-vacio">Cargando documentos…</div>
                        <screen-facturas-notas-contifico
                            v-else
                            :empresa="empresaSel" :cliente="clienteSel" :ruc="rucSel || ''" :rucs="rucs"
                            :docsPre="docsPreVisibles" :documentos="documentosCobrables" :abonosContifico="abonos" :noCobrables="noCobrables" :sincronizando="sincronizando" :periodoSelect="periodoObj"
                            @cambio-ruc="cambioRuc" @actualizar="cargarTodo" @sincronizar="sincronizarFacturas(true)"
                        />
                    </div>

                    <!-- Sección cheques (equivale a cobranzasChequesNuevo.vue) -->
                    <div v-if="clienteSel && empresaSel && !cargandoDocs" class="mt-4">
                        <cheques-contifico :empresa="empresaSel" :cliente="clienteSel" :ruc="rucSel || ''" :periodoSelect="periodoObj" :documentos="documentosCobrables" :abonos="abonos" :facturas="docsPreVisibles" @actualizar="cargarTodo" />
                    </div>
                </div>
            </vs-tab>

            <!-- ===================== CUENTAS DE BANCO ===================== -->
            <vs-tab label="Cuentas de banco" v-if="empresaSel">
                <cuentas-bancarias-contifico :empresa="empresaSel" />
            </vs-tab>
        </vs-tabs>
    </vx-card>
</div>
</template>

<script>
import vSelect from 'vue-select'
import cobranzasContificoMixin from './cobranzasContificoMixin'
import ScreenFacturasNotasContifico from './ScreenFacturasNotasContifico.vue'
import ChequesContifico from './components/ChequesContifico.vue'
import CuentasBancariasContifico from './components/CuentasBancariasContifico.vue'
import { consultarSistemasContables } from '@/mixins/ContificoActivoMixin';
import CobranzasFiltroLocalVentas from '../components/cobranzasFiltroLocalVentas.vue'

// Cobranzas con Contifico. Mismo orden y ubicación de componentes que la pantalla de Perseo; no usa ni modifica nada de Perseo.
// Los cobros los registra el facturador en la web de Contifico sobre la factura (FAC): aqui solo se consultan (GUIA 3.21).
// Al elegir el cliente se buscan las facturas de sus pre-facturas y se copian sus cobros a la tabla abono (facturas/anclar y facturas/sincronizar).
// El flujo anterior (nuevo abono, envio a Contifico, cheques, cuentas bancarias) sigue en el codigo pero oculto: ver cobroEnPlataforma en cobranzasContificoMixin.js.
export default {
    name: 'CobranzasContifico',
    components: {
        'v-select': vSelect,
        ScreenFacturasNotasContifico, ChequesContifico, CuentasBancariasContifico,
        CobranzasFiltroLocalVentas
    },
    mixins: [cobranzasContificoMixin],
    props: {
        periodoSelect: { type: [Object, String], default: () => ({}) }
    },
    data() {
        return {
            empresas: [],
            empresaSel: null,
            busqueda: '',
            buscando: false,
            busquedaHecha: false,
            resultados: [],
            clienteSel: null,
            estadoPlataforma: false,
            mostrarInstitucion: false,
            cargandoDocs: false,
            cargado: false,
            docsPre: [],        // pre-facturas de Contífico del cliente (todas las identificaciones)
            noCobrables: 0,
            rucs: [],
            rucSel: null,
            abonos: [],
            sincronizando: false,
            periodoTienePerseo: true // si el periodo solo tiene Contifico no hay otro sistema al que cambiar
        }
    },
    computed: {
        periodoObj() { return this.periodoSelect && typeof this.periodoSelect === 'object' ? this.periodoSelect : {}; },
        periodoId() { return this.periodoObj.idperiodoescolar || ''; },
        docsPreVisibles() { return this.docsPre.filter(d => !this.rucSel || d.ruc_cliente === this.rucSel); },
        documentosCobrables() { return this.docsPreVisibles.filter(d => d.saldo > 0.005); }
    },
    created() {
        consultarSistemasContables(this.$http, this.$server_url, this.periodoId || localStorage.getItem('id_periodo_selected')).then(s => { this.periodoTienePerseo = s.perseo; });
        this.$http.get(this.$server_url + 'empresa').then(res => {
            this.empresas = (res.data || []).filter(e => e.contifico_api_key);
        }).catch(() => this.notificar('No se pudieron cargar las empresas.', 'danger'));
    },
    methods: {
        // En este componente la empresa seleccionada se llama empresaSel (los demás la reciben como prop `empresa`)
        urlContifico(ruta) {
            return this.$server_url + 'api/contifico/empresas/' + this.empresaSel.id + '/' + ruta;
        },
        etiquetaEmpresa(e) {
            return e && (e.descripcion_corta || e.nombre) ? (e.descripcion_corta || e.nombre) + ' (ID ' + e.id + ')' : '';
        },
        cambioEmpresa() {
            this.limpiarCliente();
        },
        cambioEmpresaConCliente() {
            if (this.clienteSel) this.cargarTodo().then(() => this.sincronizarFacturas(false));
        },

        // ---------- cliente ----------
        copiarRuc(ruc) {
            this.busqueda = String(ruc || '');
            this.mostrarInstitucion = false;
            if (this.empresaSel && this.busqueda.trim().length >= 3) this.buscarCliente();
        },
        buscarCliente() {
            const me = this;
            if (!me.empresaSel || me.busqueda.trim().length < 3) return;
            me.buscando = true; me.busquedaHecha = false; me.resultados = []; me.clienteSel = null;
            me.$http.get(me.urlContifico('personas'), { params: { search: me.busqueda.trim() } })
                .then(res => {
                    me.resultados = res.data.clientes || [];
                    if (me.resultados.length === 1) me.seleccionarCliente(me.resultados[0]);
                })
                .catch(err => me.notificar(me.mensajeError(err, 'No se pudo buscar en Contífico.'), 'danger'))
                .then(() => { me.buscando = false; me.busquedaHecha = true; });
        },
        seleccionarCliente(c) {
            this.clienteSel = c;
            this.resultados = [];
            this.estadoPlataforma = false;
            const doc = c.cedula || c.ruc;
            this.$http.get(this.$server_url + 'getClienteLocal', { params: { cedula: doc } })
                .then(() => { this.estadoPlataforma = true; })
                .catch(() => { this.estadoPlataforma = false; });
            this.cargarTodo().then(() => this.sincronizarFacturas(false));
        },
        limpiarCliente() {
            this.clienteSel = null; this.busqueda = ''; this.busquedaHecha = false; this.resultados = [];
            this.docsPre = []; this.abonos = []; this.rucs = []; this.rucSel = null; this.noCobrables = 0; this.cargado = false;
        },

        // ---------- documentos y abonos ----------
        cargarTodo() {
            const me = this;
            if (!me.clienteSel || !me.empresaSel) return Promise.resolve();
            const ids = [me.clienteSel.cedula, me.clienteSel.ruc].filter((v, i, a) => v && a.indexOf(v) === i);
            // Solo la primera carga oculta los componentes; en las recargas se actualizan sin desmontarlos (así no se cierran sus popups)
            if (!me.cargado) me.cargandoDocs = true;
            return me.$http.get(me.$server_url + 'get_facturasNotasxParametro', {
                params: { periodo: me.periodoId, empresa: me.empresaSel.id, cliente: ids.join('|'), reporte: 0 }
            }).then(res => {
                const todos = (res.data || []).map(d => {
                    d.saldo = Math.round(((parseFloat(d.ven_valor) || 0) - (parseFloat(d.ven_valor_abono) || 0)) * 100) / 100;
                    return d;
                });
                const pre = todos.filter(d => Number(d.estadoContifico) === 1 && d.contifico_tipo === 'PRE' && Number(d.est_ven_codigo) !== 3);
                me.noCobrables = todos.filter(d => (parseFloat(d.ven_valor) || 0) > 0 && pre.indexOf(d) === -1 && Number(d.est_ven_codigo) !== 3 && d.saldo > 0.005).length;
                me.docsPre = pre;
                me.rucs = pre.map(d => d.ruc_cliente).filter((v, i, a) => v && a.indexOf(v) === i);
                if (!me.rucSel || me.rucs.indexOf(me.rucSel) === -1) me.rucSel = me.rucs.length ? me.rucs[0] : (ids[0] || null);
                return me.cargarAbonos();
            }).catch(() => me.notificar('No se pudieron cargar los documentos del cliente.', 'danger'))
                .then(() => { me.cargandoDocs = false; me.cargado = true; });
        },
        cargarAbonos() {
            const me = this;
            if (!me.rucSel) { me.abonos = []; return Promise.resolve(); }
            return me.$http.get(me.$server_url + 'obtenerAbonos', { params: { cliente: me.rucSel, periodo: me.periodoId, empresa: me.empresaSel.id } })
                .then(res => {
                    const todos = (res.data && res.data.abonos_all) || [];
                    me.abonos = todos.filter(a => a.estadoContifico !== null && a.estadoContifico !== undefined);
                });
        },
        cambioRuc(v) {
            this.rucSel = v;
            this.cargarAbonos();
        },

        // ---------- facturas y cobros de Contífico ----------
        // Busca la factura de las pre-facturas sin factura vigente y copia saldo y cobros de las demás; después recarga sin desmontar.
        // forzar = true ignora la caché de lecturas (botón «Actualizar desde Contífico»).
        async sincronizarFacturas(forzar) {
            const me = this;
            if (me.cobroEnPlataforma || me.sincronizando || !me.empresaSel) return;
            if (!me.docsPre.length) {
                if (forzar === true) me.notificar('Este cliente no tiene pre-facturas enviadas a Contífico en este período.', 'warning', 'icon-info');
                return;
            }
            const vigente = d => !!d.contifico_factura_id && ['A', 'E'].indexOf(d.contifico_factura_estado) === -1;
            const sinFactura = me.docsPre.filter(d => !vigente(d)).map(d => d.ven_codigo);
            const todas = me.docsPre.map(d => d.ven_codigo);
            const resumen = { vinculadas: 0, ambiguas: 0, creados: 0, completados: 0, anulados: 0, facturas_anuladas: 0, facturas_no_encontradas: 0 };
            let detenido = null, fallo = false, leidoFresco = false; // «Actualizar» fuerza la lectura solo en el primer paso: el segundo reutiliza la caché recién llenada
            me.sincronizando = true;
            try {
                for (const paso of [['anclar', sinFactura], ['sincronizar', todas]]) {
                    if (!paso[1].length) continue;
                    let desde = null;
                    for (let vuelta = 0; vuelta < 8; vuelta++) {
                        const res = await me.$http.post(me.urlContifico('facturas/' + paso[0]), Object.assign({ ven_codigos: paso[1], forzar: forzar === true && !leidoFresco, user_created: me.usuarioId() }, desde ? { desde_ruc: desde } : {}));
                        const d = res.data || {};
                        Object.keys(d.resumen || {}).forEach(k => { if (typeof resumen[k] === 'number') resumen[k] += Number(d.resumen[k]) || 0; });
                        if (d.detenido) { detenido = d.detenido; break; }
                        if (!(d.clientes_pendientes > 0) || !d.ultimo_ruc) break;
                        desde = d.ultimo_ruc;
                    }
                    leidoFresco = true;
                    if (detenido) break;
                }
            } catch (err) {
                fallo = true;
                if (forzar === true) me.notificar(me.mensajeError(err, 'No se pudo consultar Contífico.'), 'danger');
            }
            me.sincronizando = false;
            if (!fallo) await me.cargarTodo();
            if (forzar === true && !fallo) {
                const partes = [];
                if (resumen.vinculadas) partes.push(resumen.vinculadas + ' factura(s) enlazada(s)');
                if (resumen.ambiguas) partes.push(resumen.ambiguas + ' con más de una candidata (enlácelas a mano en Ventas)');
                if (resumen.creados + resumen.completados) partes.push((resumen.creados + resumen.completados) + ' cobro(s) copiado(s)');
                if (resumen.anulados) partes.push(resumen.anulados + ' cobro(s) anulado(s) porque se borraron en Contífico');
                if (resumen.facturas_anuladas) partes.push(resumen.facturas_anuladas + ' factura(s) anulada(s) en Contífico');
                if (resumen.facturas_no_encontradas) partes.push(resumen.facturas_no_encontradas + ' factura(s) eliminada(s) en Contífico');
                me.notificar(detenido || (partes.length ? partes.join('. ') + '.' : 'Sin novedades en Contífico.'), detenido ? 'warning' : 'success', 'icon-refresh-cw');
            }
        }
    }
}
</script>

<style>
/* Estilos compartidos de Cobranzas con Contífico (sin «scoped» para que también alcancen a los popups).
   Paleta sobria: neutros del proyecto, verde apagado para las acciones positivas y etiquetas con fondo suave. Esquinas de 4 a 6 px. */
.cc-franja { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; flex-wrap: wrap; gap: 8px; }
.cc-chip-sistema { display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px; border-radius: 4px; font-size: 12px; font-weight: 700; color: #fff; background: #00cfe8; }
.cc-label { display: block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; color: #8a91a5; margin-bottom: 5px; }
.cc-req { color: #c0392b; }
.cc-muted { color: #7a8299; font-size: 12.5px; }
.cc-error { color: #b3363a; font-size: 12px; display: block; margin-top: 3px; }
.cc-mono { font-family: monospace; }
.cc-vacio { color: #7a8299; font-size: 13.5px; padding: 10px 2px; }
.cc-nota { color: #7a8299; font-size: 12.5px; }
.cc-vselect { width: 100%; }
.cc-vselect-chico { max-width: 300px; font-size: 12.5px; }

/* ---------- Botones ---------- */
.cc-btn { display: inline-flex; align-items: center; justify-content: center; gap: 7px; padding: 9px 18px; border-radius: 4px; border: 1px solid transparent; font-size: 13.5px; font-weight: 600; line-height: 1.2; cursor: pointer; transition: background .15s, border-color .15s, color .15s, box-shadow .15s; white-space: nowrap; }
.cc-btn:disabled { opacity: .5; cursor: not-allowed; }
.cc-btn-sm { padding: 6px 13px; font-size: 12.5px; }
.cc-btn-primario { background: #1e6fd9; color: #fff; }
.cc-btn-primario:hover:not(:disabled) { background: #1a5fb9; }
.cc-btn-ok { background: #2f7d62; color: #fff; }
.cc-btn-ok:hover:not(:disabled) { background: #276a53; }
.cc-btn-borde { background: #fff; color: #1e6fd9; border-color: #9cbdeb; }
.cc-btn-borde:hover:not(:disabled) { background: #eef4fc; border-color: #1e6fd9; }
.cc-btn-peligro-borde { background: #fff; color: #b3363a; border-color: #e3a9ab; }
.cc-btn-peligro-borde:hover:not(:disabled) { background: #fbeaea; border-color: #b3363a; }

/* ---------- Etiquetas de estado (fondo suave) ---------- */
.cc-pill { display: inline-block; padding: 3px 10px; border-radius: 4px; font-size: 12px; font-weight: 700; white-space: nowrap; border: 1px solid transparent; }
.cc-pill-grande { padding: 5px 14px; font-size: 13px; }
.cc-pill-ok { background: #e9f3ee; color: #1f6a50; border-color: #cfe5da; }
.cc-pill-warn { background: #fbf1e1; color: #9a5b0c; border-color: #f0dcb8; }
.cc-pill-err { background: #fbeaea; color: #a8323a; border-color: #f0c8c8; }
.cc-pill-info { background: #e6f4f8; color: #0b7a96; border-color: #bfe3ee; }
.cc-pill-violeta { background: #eeeafd; color: #5b3cc4; border-color: #d9d1f7; }
.cc-pill-muted { background: #eef0f4; color: #5a6178; border-color: #dfe2ea; }

/* ---------- Tarjetas ---------- */
.cc-card { background: #fff; border: 1px solid #e8eaf1; border-radius: 6px; padding: 16px 18px; margin-bottom: 14px; box-shadow: 0 1px 4px rgba(34, 41, 47, 0.05); }
.cc-card-flat { box-shadow: none; background: #fafbfd; }
.cc-card-tabla { padding: 8px 12px; }
.cc-card-titulo { font-weight: 700; color: #2c3e50; margin-bottom: 10px; display: flex; align-items: center; gap: 8px; font-size: 14.5px; }

.cc-busqueda-grid { display: grid; grid-template-columns: minmax(220px, 1fr) minmax(260px, 2fr); gap: 16px; align-items: start; }
.cc-fila-busqueda { display: flex; gap: 8px; align-items: center; }
.cc-resultados { margin-top: 12px; display: grid; gap: 8px; }
.cc-resultado { display: flex; flex-direction: column; padding: 9px 12px; border: 1px solid #e8eaf1; border-radius: 4px; cursor: pointer; }
.cc-resultado:hover { background: #f4f8fd; border-color: #9cbdeb; }

.cc-acordeon { background: #f6f7fb; border-style: dashed; }
.cc-acordeon-cabecera { display: flex; justify-content: space-between; align-items: center; cursor: pointer; gap: 10px; }
.cc-acordeon-cuerpo { margin-top: 12px; padding-top: 12px; border-top: 1px dashed #cdd2e0; }

.cc-info-cabecera { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
.cc-info-cabecera h5 { margin: 0; font-weight: 700; color: #2c3e50; }
.cc-info-cuerpo { display: grid; grid-template-columns: 2fr 1fr; gap: 18px; border-top: 1px solid #edeff5; padding-top: 12px; margin-bottom: 12px; }
.cc-info-cuerpo p { margin: 0 0 7px; font-size: 14px; color: #2c3e50; }
.cc-info-estados { border-left: 1px solid #e8eaf1; padding-left: 16px; display: grid; gap: 10px; align-content: start; font-size: 13px; font-weight: 600; color: #5a6178; }
.cc-info-estados > div { display: flex; justify-content: space-between; align-items: center; }
.cc-fila-empresa { display: flex; align-items: center; gap: 8px; font-size: 14px; }

.cc-cliente-titulo { display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 10px; margin-bottom: 12px; }
.cc-cliente-titulo h3 { margin: 0; font-weight: 700; color: #2c3e50; }
.cc-selector-ruc { min-width: 240px; }

/* ---------- Indicadores ---------- */
.cc-kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 14px; }
.cc-kpi { border-radius: 6px; padding: 13px 16px; color: #2c3e50; display: flex; flex-direction: column; gap: 2px; border: 1px solid transparent; border-left-width: 4px; }
.cc-kpi b { font-size: 21px; line-height: 1.25; }
.cc-kpi small { color: #7a8299; font-size: 12px; }
.cc-kpi-t { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; color: #7a8299; }
.cc-kpi-morado { background: #f6f4fe; border-color: #e3defa; border-left-color: #7367f0; }
.cc-kpi-naranja { background: #fdf7ee; border-color: #f4e3c6; border-left-color: #d8942f; }
.cc-kpi-azul { background: #f2f7fd; border-color: #d6e4f6; border-left-color: #1e6fd9; }
.cc-kpi-verde { background: #f1f7f4; border-color: #d3e6dc; border-left-color: #2f7d62; }
.cc-barra { height: 6px; background: #dcebe3; border-radius: 3px; overflow: hidden; margin-top: 7px; }
.cc-barra-relleno { height: 100%; background: #2f7d62; border-radius: 3px; }

.cc-barra-acciones { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }
.cc-panel-resumen { border-top: 3px solid #d8942f; }
.cc-contadores { display: flex; gap: 10px; flex-wrap: wrap; }
.cc-contador { background: #f6f7fb; border: 1px solid #e8eaf1; border-radius: 4px; padding: 9px 16px; min-width: 124px; display: flex; flex-direction: column; }
.cc-contador span { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; color: #7a8299; }
.cc-contador b { font-size: 19px; color: #2c3e50; }
.cc-contador em { font-style: normal; font-size: 12.5px; color: #9a5b0c; font-weight: 600; }
.cc-contador-saldo { background: #fdf7ee; border-color: #f4e3c6; }

.cc-aviso { border-radius: 4px; padding: 10px 14px; font-size: 13px; margin-bottom: 12px; }
.cc-aviso-warn { background: #fbf1e1; color: #8a520a; border: 1px solid #f0dcb8; }
.cc-aviso-info { background: #eef4fc; color: #1a5fb9; border: 1px solid #cfe0f5; }

/* ---------- Tablas ---------- */
.cc-tabla-wrap { overflow-x: auto; }
.cc-tabla { width: 100%; border-collapse: collapse; font-size: 14px; color: #2c3e50; }
.cc-tabla th { text-align: left; background: #f6f7fb; color: #5a6178; font-size: 11.5px; text-transform: uppercase; letter-spacing: .04em; padding: 10px; border-bottom: 1px solid #e8eaf1; }
.cc-tabla td { padding: 10px; border-bottom: 1px solid #edeff5; vertical-align: middle; }
.cc-tabla .r { text-align: right; }
.cc-acciones-fila { display: flex; gap: 6px; flex-wrap: wrap; }
.cc-select-nativo { width: 100%; padding: 7px 9px; border: 1px solid #cdd2e0; border-radius: 4px; font-size: 13.5px; }

/* ---------- Sección de cheques ---------- */
.cc-cantidad { display: inline-block; padding: 5px 14px; border-radius: 4px; background: #eef4fc; color: #1a5fb9; font-size: 13px; font-weight: 600; border: 1px solid #cfe0f5; }
.cc-cantidad b { margin-left: 4px; }
.cc-cheques .vs-table--tbody-table .tr-values td, .cc-cheques .vs-table--thead th { font-size: 14px; }
.cc-cheques .vs-table--thead th { text-transform: uppercase; font-size: 12px; letter-spacing: .04em; color: #5a6178; }
.cc-cheques .vs-table--tbody-table .tr-values td { padding-top: 14px; padding-bottom: 14px; vertical-align: top; }
.cc-cheques .vs-table--search-input { border-radius: 4px; }
.cc-cheque-numero { font-family: monospace; font-weight: 700; font-size: 15px; color: #2c3e50; }
.cc-cheque-valor { font-weight: 700; font-size: 16px; color: #2c3e50; }
.cc-detalle-cheque { display: grid; gap: 5px; font-size: 13.5px; min-width: 280px; }
.cc-detalle-fila { display: flex; align-items: baseline; gap: 10px; }
.cc-etq { min-width: 82px; font-size: 11.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; color: #8a91a5; }
.cc-val { color: #2c3e50; font-weight: 500; }
.cc-fecha-cobro { color: #a8323a; font-weight: 600; font-size: 13px; }
.cc-acciones-cheque { display: flex; flex-direction: column; gap: 8px; align-items: stretch; min-width: 140px; }

/* ---------- Popups ---------- */
.cc-popup .vs-popup { border-radius: 6px; }
.cc-popup-ancho .vs-popup { width: 980px; max-width: 96vw; }
.cc-popup-medio .vs-popup { width: 860px; max-width: 96vw; }
.cc-nowrap { white-space: nowrap; }
.cc-popup-cabecera { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; border: 1px solid #e8eaf1; border-radius: 6px; padding: 13px 16px; margin-bottom: 10px; background: #fff; }
.cc-popup-titulo { font-size: 17px; font-weight: 700; color: #2c3e50; }
.cc-chips-kpi { display: flex; gap: 8px; }
.cc-kpi-mini { border: 1px solid #e8eaf1; border-radius: 4px; padding: 5px 13px; display: flex; flex-direction: column; background: #fff; min-width: 100px; }
.cc-kpi-mini span { font-size: 10.5px; font-weight: 700; text-transform: uppercase; color: #7a8299; letter-spacing: .04em; }
.cc-kpi-mini b { font-size: 15px; color: #2c3e50; }
.cc-kpi-mini-alerta { background: #fdf7ee; border-color: #f4e3c6; }
.cc-kpi-mini-alerta b { color: #9a5b0c; }
.cc-etiquetas { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 12px; }
.cc-etiqueta { border: 1px solid #e8eaf1; background: #fff; border-radius: 4px; padding: 3px 10px; font-size: 12px; font-weight: 600; color: #5a6178; }
.cc-etiqueta-activa { background: #eef4fc; border-color: #cfe0f5; color: #1a5fb9; }
.cc-form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 14px; }
.cc-radios { display: flex; gap: 16px; align-items: center; padding-top: 7px; font-size: 14px; color: #2c3e50; }
.cc-radios label { display: flex; align-items: center; gap: 6px; cursor: pointer; }
.cc-destino { padding: 9px 12px; border-radius: 4px; background: #f1f7f4; border: 1px solid #d3e6dc; color: #1f6a50; font-size: 13.5px; font-weight: 600; }
.cc-input-monto { width: 100px; text-align: right; border: 1px solid #cdd2e0; border-radius: 4px; padding: 6px 9px; font-size: 14px; }
.cc-monto { display: flex; align-items: center; justify-content: flex-end; gap: 6px; }
.cc-btn-saldo { border: 1px solid #9cbdeb; color: #1e6fd9; background: #fff; border-radius: 4px; padding: 4px 10px; font-size: 12px; font-weight: 600; cursor: pointer; }
.cc-btn-saldo:hover { background: #eef4fc; border-color: #1e6fd9; }
.cc-pie-tabla { display: flex; gap: 22px; justify-content: flex-end; padding: 12px 4px 0; font-size: 14px; color: #2c3e50; }
.cc-enviar { margin-top: 14px; padding: 11px 14px; border-radius: 4px; border: 1px dashed #cdd2e0; display: flex; flex-direction: column; gap: 4px; }
.cc-enviar.activo { border-color: #b7d6c7; background: #f1f7f4; }
.cc-pie-popup { margin-top: 18px; display: flex; gap: 8px; justify-content: center; }

@media (max-width: 900px) {
    .cc-kpis { grid-template-columns: repeat(2, 1fr); }
    .cc-busqueda-grid, .cc-info-cuerpo { grid-template-columns: 1fr; }
    .cc-info-estados { border-left: none; padding-left: 0; }
}
</style>
