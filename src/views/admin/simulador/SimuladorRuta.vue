<template>
<div class="sv">
    <!-- Barra -->
    <header class="sv-barra">
        <span class="sv-icono"><feather-icon icon="MonitorIcon" svgClasses="w-5 h-5" /></span>
        <div class="sv-textos">
            <h1 class="sv-titulo">{{ nombre }}</h1>
            <p v-if="asignatura" class="sv-sub">{{ asignatura }}</p>
        </div>
        <div class="sv-acciones">
            <a v-if="tutorial" :href="tutorial" target="_blank" rel="noopener noreferrer" class="sv-btn" title="Ver el tutorial"><feather-icon icon="VideoIcon" svgClasses="w-4 h-4" /><span class="sv-btn-t">Tutorial</span></a>
            <button type="button" class="sv-btn" title="Recargar el simulador" :disabled="estado === 'cargando'" @click="recargar"><feather-icon icon="RefreshCwIcon" svgClasses="w-4 h-4" /><span class="sv-btn-t">Recargar</span></button>
            <button type="button" class="sv-btn" :title="pantallaCompleta ? 'Salir de pantalla completa' : 'Pantalla completa'" :disabled="estado !== 'listo'" @click="alternarPantallaCompleta">
                <feather-icon :icon="pantallaCompleta ? 'Minimize2Icon' : 'Maximize2Icon'" svgClasses="w-4 h-4" /><span class="sv-btn-t">{{ pantallaCompleta ? 'Salir' : 'Pantalla completa' }}</span>
            </button>
            <button type="button" class="sv-btn sv-btn-cerrar" title="Cerrar" aria-label="Cerrar" @click="cerrar"><feather-icon icon="XIcon" svgClasses="w-4 h-4" /><span class="sv-btn-t">Cerrar</span></button>
        </div>
    </header>

    <!-- Cuerpo -->
    <main class="sv-cuerpo">
        <div v-if="estado === 'cargando'" class="sv-centro" role="status">
            <span class="sv-spinner" aria-hidden="true"></span>
            <p class="sv-centro-t">Cargando el simulador…</p>
        </div>

        <div v-if="estado === 'error'" class="sv-centro">
            <span class="sv-centro-icono"><feather-icon icon="AlertTriangleIcon" svgClasses="w-7 h-7" /></span>
            <p class="sv-centro-t">{{ mensajeError }}</p>
            <p class="sv-centro-d">Vuelve al listado y ábrelo de nuevo.</p>
            <div class="sv-centro-acciones">
                <button type="button" class="sv-btn sv-btn-pri" @click="cerrar">Cerrar</button>
            </div>
        </div>

        <div v-if="urlCompleta && estado !== 'error'" ref="marcoCaja" class="sv-marco-caja" :class="{ 'sv-oculto': estado === 'cargando' }">
            <iframe ref="marco" :key="intento" class="sv-marco" :title="nombre" :src="urlCompleta" frameborder="0"
                allow="fullscreen; autoplay; clipboard-write" allowfullscreen webkitallowfullscreen mozallowfullscreen @load="alCargar"></iframe>
        </div>
    </main>
</div>
</template>

<script>
/**
 * Visor del simulador (se abre en una pestaña nueva desde el listado). Recibe por localStorage lo que dejó el
 * listado al pulsar «Abrir»: simulador_url (obligatorio), simulador_nombre, simulador_asignatura, simulador_tutorial.
 */
export default {
    name: 'SimuladorRuta',
    data() {
        return {
            url: '',
            urlCompleta: '',
            nombre: 'Simulador',
            asignatura: '',
            tutorial: '',
            estado: 'cargando', // cargando | listo | error
            mensajeError: '',
            intento: 0,
            pantallaCompleta: false,
        }
    },
    created() {
        const leer = (k) => { const v = localStorage.getItem(k); return v && v !== 'null' ? v : '' }
        this.url = leer('simulador_url')
        this.nombre = leer('simulador_nombre') || 'Simulador'
        this.asignatura = leer('simulador_asignatura')
        this.tutorial = leer('simulador_tutorial')
        document.title = this.nombre + ' · Prolipa'
    },
    mounted() {
        document.addEventListener('fullscreenchange', this.alCambiarPantalla)
        window.addEventListener('keydown', this.alTeclear)
        this.construirUrl()
    },
    beforeDestroy() {
        document.removeEventListener('fullscreenchange', this.alCambiarPantalla)
        window.removeEventListener('keydown', this.alTeclear)
    },
    methods: {
        construirUrl() {
            if (!this.url) { this.fallar('No se encontró el simulador que querías abrir.'); return }
            // Si ya es una URL completa se usa tal cual; si no, vive en el servidor de archivos
            this.urlCompleta = /^https?:\/\//i.test(this.url) ? this.url : this.$data_url + 'archivos/upload/simuladores/' + this.url
            this.estado = 'cargando'
        },
        alCargar() { if (this.estado === 'cargando') this.estado = 'listo' },
        fallar(m) { this.mensajeError = m; this.estado = 'error' },
        recargar() {
            if (!this.url) return
            this.estado = 'cargando'
            this.mensajeError = ''
            this.intento++
        },
        alternarPantallaCompleta() {
            if (document.fullscreenElement) { document.exitFullscreen(); return }
            const caja = this.$refs.marcoCaja
            if (caja && caja.requestFullscreen) caja.requestFullscreen()
        },
        alCambiarPantalla() { this.pantallaCompleta = !!document.fullscreenElement },
        alTeclear(e) { if (e.key === 'Escape' && !document.fullscreenElement) this.cerrar() },
        cerrar() {
            // La pestaña la abrió el listado: se cierra; si el navegador no deja, se vuelve atrás
            window.close()
            setTimeout(() => { if (!window.closed) this.$router.back() }, 150)
        },
    },
}
</script>

<style scoped>
.sv { position: fixed; inset: 0; z-index: 99999; display: flex; flex-direction: column; color: #e2e8f0; background: #0f172a; font-family: inherit; }

/* Barra */
.sv-barra { display: flex; flex-shrink: 0; align-items: center; gap: 12px; padding: 10px 16px; background: #111c33; border-bottom: 1px solid #1e293b; }
.sv-icono { display: grid; flex-shrink: 0; place-items: center; width: 38px; height: 38px; color: #c4b5fd; background: rgba(139, 92, 246, 0.18); border-radius: 11px; }
.sv-textos { flex: 1; min-width: 0; }
.sv-titulo { margin: 0; font-size: 1rem; font-weight: 600; line-height: 1.25; color: #f8fafc; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sv-sub { margin: 1px 0 0; font-size: 0.78rem; color: #94a3b8; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sv-acciones { display: flex; flex-shrink: 0; align-items: center; gap: 8px; }
.sv-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 36px; padding: 0 12px; font-family: inherit; font-size: 0.82rem; font-weight: 500; color: #e2e8f0; white-space: nowrap; text-decoration: none; background: rgba(148, 163, 184, 0.12); border: 1px solid rgba(148, 163, 184, 0.22); border-radius: 10px; cursor: pointer; transition: background 0.15s ease, border-color 0.15s ease; }
.sv-btn:hover:not(:disabled) { color: #fff; background: rgba(148, 163, 184, 0.24); border-color: rgba(148, 163, 184, 0.4); }
.sv-btn:disabled { opacity: 0.45; cursor: not-allowed; }
.sv-btn-pri { color: #fff; background: #0284c7; border-color: #0284c7; }
.sv-btn-pri:hover:not(:disabled) { background: #0369a1; border-color: #0369a1; }
.sv-btn-cerrar:hover:not(:disabled) { background: rgba(239, 68, 68, 0.28); border-color: rgba(248, 113, 113, 0.5); }

/* Cuerpo */
.sv-cuerpo { position: relative; flex: 1; min-height: 0; padding: 12px; }
.sv-marco-caja { width: 100%; height: 100%; overflow: hidden; background: #fff; border-radius: 14px; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35); }
.sv-marco-caja:fullscreen { border-radius: 0; box-shadow: none; }
.sv-oculto { visibility: hidden; }
.sv-marco { display: block; width: 100%; height: 100%; border: 0; background: #fff; }

/* Cargando / error */
.sv-centro { position: absolute; inset: 12px; z-index: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 24px; text-align: center; background: #111c33; border: 1px dashed #1e293b; border-radius: 14px; }
.sv-centro-t { margin: 0; font-size: 1rem; font-weight: 600; color: #f1f5f9; }
.sv-centro-d { margin: 0; font-size: 0.85rem; color: #94a3b8; }
.sv-centro-icono { display: grid; place-items: center; width: 56px; height: 56px; color: #fca5a5; background: rgba(239, 68, 68, 0.16); border-radius: 999px; }
.sv-centro-acciones { display: flex; gap: 8px; margin-top: 6px; }
.sv-spinner { width: 36px; height: 36px; border: 3px solid rgba(148, 163, 184, 0.25); border-top-color: #38bdf8; border-radius: 50%; animation: sv-giro 0.8s linear infinite; }
@keyframes sv-giro { to { transform: rotate(360deg); } }

@media (max-width: 760px) {
    .sv-barra { padding: 8px 10px; gap: 8px; }
    .sv-btn { padding: 0 10px; }
    .sv-btn-t { display: none; }
    .sv-cuerpo { padding: 6px; }
    .sv-centro { inset: 6px; }
    .sv-marco-caja { border-radius: 10px; }
}
</style>
