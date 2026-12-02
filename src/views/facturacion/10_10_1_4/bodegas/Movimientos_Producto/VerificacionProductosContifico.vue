<template>
    <vs-popup class="vp-popup" title="Verificación de Productos en Contifico" :active.sync="activo" @close="cerrar">
        <div v-if="activo && verificacion" class="vp">
            <!-- Documento y empresa -->
            <div class="vp-info">
                <div class="vp-info-item">
                    <span class="vp-k">Documento</span>
                    <span class="vp-v vp-mono">{{ documento }}</span>
                </div>
                <div v-if="empresa" class="vp-info-item">
                    <span class="vp-k">Empresa</span>
                    <span class="vp-v">{{ empresa }}</span>
                </div>
            </div>

            <h4 class="vp-titulo"><i class="feather icon-check-circle"></i> Verificación completada</h4>

            <!-- Aviso -->
            <div class="vp-alerta" :class="{ 'vp-alerta-error': !verificacion.solo_no_registrados }">
                <div class="vp-alerta-icono"><i class="feather icon-alert-triangle"></i></div>
                <div class="vp-alerta-titulo">{{ tituloAlerta }}</div>
                <div class="vp-alerta-sub">{{ subtituloAlerta }}</div>
                <div class="vp-alerta-aviso">
                    Comunícate con el personal de <b>Contabilidad</b> para registrar {{ verificacion.con_errores === 1 ? 'este producto' : 'estos productos' }}.
                </div>
                <div class="vp-alerta-nota">No se envió nada a Contifico.</div>
            </div>

            <!-- Contadores -->
            <div class="vp-stats">
                <div class="vp-stat vp-stat-ok">
                    <b>{{ verificacion.exitosos }}</b>
                    <span>Exitosos</span>
                </div>
                <div class="vp-stat vp-stat-error">
                    <b>{{ verificacion.con_errores }}</b>
                    <span>Con errores</span>
                </div>
                <div class="vp-stat vp-stat-total">
                    <b>{{ verificacion.total }}</b>
                    <span>Total</span>
                </div>
            </div>

            <!-- Productos con error -->
            <div class="vp-lista">
                <div v-for="p in verificacion.productos" :key="'vp-' + p.codigo" class="vp-item">
                    <i class="feather icon-x-circle vp-item-icono"></i>
                    <div class="vp-item-texto">
                        <div class="vp-item-codigo">{{ p.codigo }}</div>
                        <div v-if="p.nombre" class="vp-item-nombre">{{ p.nombre }}</div>
                        <div class="vp-item-mensaje">{{ p.mensaje }}</div>
                    </div>
                    <span class="vp-pill">{{ etiquetaEstado(p.estado) }}</span>
                </div>
            </div>

            <div class="vp-acciones">
                <button type="button" class="vp-btn vp-btn-copiar" @click="copiarCodigos">
                    <i class="feather icon-copy"></i> Copiar códigos
                </button>
                <button type="button" class="vp-btn vp-btn-cerrar" @click="cerrar">
                    <i class="feather icon-x"></i> Cerrar
                </button>
            </div>
        </div>
    </vs-popup>
</template>

<script>
// Modal "Verificación de Productos en Contifico": se muestra cuando al enviar un movimiento (ING/EGR) a Contifico
// hay productos que no existen, están inactivos o no se pudieron verificar. Recibe el detalle que arma el backend.
export default {
    name: 'VerificacionProductosContifico',
    props: {
        visible: { type: Boolean, default: false },
        // Código del movimiento (p. ej. MINO-C40-MWG-00000000112)
        documento: { type: String, default: '' },
        // Texto de la empresa (p. ej. "Grupocalmed 2026 (ID: 4)")
        empresa: { type: String, default: '' },
        // { total, exitosos, con_errores, solo_no_registrados, productos: [{ codigo, nombre, estado, mensaje }] }
        verificacion: { type: Object, default: null }
    },
    computed: {
        activo: {
            get() { return this.visible; },
            set(valor) { this.$emit('update:visible', valor); }
        },
        tituloAlerta() {
            return this.verificacion && this.verificacion.solo_no_registrados
                ? 'Productos NO registrados en CONTIFICO'
                : 'Productos con errores en CONTIFICO';
        },
        subtituloAlerta() {
            const n = this.verificacion ? this.verificacion.con_errores : 0;
            if (this.verificacion && this.verificacion.solo_no_registrados) {
                return n === 1 ? '1 producto no se encuentra registrado en CONTIFICO'
                    : n + ' productos no se encuentran registrados en CONTIFICO';
            }
            return n === 1 ? '1 producto tiene problemas en CONTIFICO' : n + ' productos tienen problemas en CONTIFICO';
        }
    },
    methods: {
        etiquetaEstado(estado) {
            if (estado === 'inactivo') return 'Inactivo';
            if (estado === 'error') return 'Sin verificar';
            return 'Error';
        },
        cerrar() {
            this.$emit('update:visible', false);
            this.$emit('cerrar');
        },
        // Copia los códigos (uno por línea) para pasarlos a Contabilidad
        copiarCodigos() {
            const texto = ((this.verificacion && this.verificacion.productos) || []).map(p => p.codigo).join('\n');
            const avisar = (ok) => this.$vs.notify({
                text: ok ? 'Códigos copiados' : 'No se pudo copiar',
                color: ok ? 'success' : 'danger',
                iconPack: 'feather',
                icon: ok ? 'icon-check' : 'icon-x',
                time: 2500
            });
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(texto).then(() => avisar(true)).catch(() => avisar(false));
                return;
            }
            try {
                const area = document.createElement('textarea');
                area.value = texto;
                document.body.appendChild(area);
                area.select();
                const ok = document.execCommand('copy');
                document.body.removeChild(area);
                avisar(ok);
            } catch (e) {
                avisar(false);
            }
        }
    }
};
</script>

<style scoped>
/* Mismo patrón visual de Pre-facturas, del modal Contifico y de la lista de movimientos */
.vp {
    --vp-primario: #5b3cc4;
    --vp-primario-suave: #eeeafd;
    --vp-borde: #e8eaf1;
    --vp-texto: #2c3e50;
    --vp-muted: #8a91a5;
    padding: 4px 4px 8px;
}

/* Documento y empresa */
.vp-info {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    padding: 12px 16px;
    background: linear-gradient(135deg, #f3f1ff 0%, #ffffff 80%);
    border: 1px solid #d9d3fb;
    border-left: 4px solid var(--vp-primario);
    border-radius: 12px;
}
.vp-info-item { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.vp-k {
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: .06em;
    color: var(--vp-muted);
}
.vp-v { font-size: 13px; font-weight: 700; color: var(--vp-texto); word-break: break-all; }
.vp-mono { font-family: Consolas, Menlo, monospace; color: var(--vp-primario); }

.vp-titulo {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 18px 0 12px;
    font-size: 16px;
    font-weight: 800;
    color: var(--vp-texto);
}
.vp-titulo i { color: #28c76f; }

/* Aviso */
.vp-alerta {
    text-align: center;
    padding: 18px 16px;
    border-radius: 14px;
    background: #fff7ec;
    border: 1px solid #fadcb0;
    color: #b45309;
}
.vp-alerta-error { background: #fff5f5; border-color: #f3c0c0; color: #b42318; }
.vp-alerta-icono {
    width: 46px;
    height: 46px;
    margin: 0 auto 8px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 22px;
    color: #fff;
    background: linear-gradient(135deg, #ffb35c, #ff9f43);
    box-shadow: 0 6px 14px rgba(255, 159, 67, .35);
}
.vp-alerta-error .vp-alerta-icono {
    background: linear-gradient(135deg, #ff7b7c, #ea5455);
    box-shadow: 0 6px 14px rgba(234, 84, 85, .35);
}
.vp-alerta-titulo { font-size: 16px; font-weight: 800; }
.vp-alerta-sub { margin-top: 2px; font-size: 12px; }
.vp-alerta-aviso { margin-top: 10px; font-size: 12.5px; font-weight: 600; }
.vp-alerta-nota { margin-top: 6px; font-size: 11.5px; opacity: .85; }

/* Contadores */
.vp-stats {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
    margin: 16px 0;
}
.vp-stat {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 12px 8px;
    border-radius: 12px;
    border: 1px solid transparent;
}
.vp-stat b { font-size: 24px; line-height: 1.1; font-variant-numeric: tabular-nums; }
.vp-stat span { margin-top: 2px; font-size: 12px; font-weight: 600; }
.vp-stat-ok    { background: #e5f8ed; border-color: #bfe8cf; color: #1f9d57; }
.vp-stat-error { background: #fde8e8; border-color: #f3c0c0; color: #d12e2e; }
.vp-stat-total { background: #e8f4fd; border-color: #b9dcf5; color: #0b6fb3; }

/* Lista de productos con error */
.vp-lista {
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-height: 260px;
    overflow-y: auto;
    padding-right: 2px;
}
.vp-item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 14px;
    background: #fff5f5;
    border: 1px solid #f3c0c0;
    border-left: 4px solid #ea5455;
    border-radius: 10px;
}
.vp-item-icono { font-size: 20px; color: #ea5455; }
.vp-item-texto { flex: 1; min-width: 0; }
.vp-item-codigo { font-family: Consolas, Menlo, monospace; font-size: 13px; font-weight: 800; color: var(--vp-texto); }
.vp-item-nombre { font-size: 11.5px; color: #5a6178; }
.vp-item-mensaje { font-size: 11px; color: #b42318; }
.vp-pill {
    padding: 3px 12px;
    border-radius: 999px;
    background: #ea5455;
    color: #fff;
    font-size: 11px;
    font-weight: 700;
    white-space: nowrap;
}

/* Botones */
.vp-acciones { display: flex; justify-content: center; flex-wrap: wrap; gap: 12px; margin-top: 18px; }
.vp-btn {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 10px 24px;
    border-radius: 10px;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
    transition: transform .1s, box-shadow .15s;
}
.vp-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 10px rgba(34, 41, 47, .14); }
.vp-btn-copiar { background: var(--vp-primario-suave); color: var(--vp-primario); border: 1px solid #d9d3fb; }
.vp-btn-cerrar { background: #fff; color: var(--vp-texto); border: 1px solid #cfd3e3; }

@media (max-width: 600px) {
    .vp-stats { grid-template-columns: 1fr; }
}
</style>
