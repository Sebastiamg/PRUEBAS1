// Utilidades compartidas por los componentes de Cobranzas con Contifico.
// Cada componente que lo usa recibe la prop `empresa` (objeto de la empresa de Contifico seleccionada).
export default {
    computed: {
        // Los cobros los registra el facturador en la web de Contifico (sobre la FAC) y la plataforma solo los lee (GUIA 3.21).
        // En false se OCULTA, sin borrar, el flujo anterior: nuevo abono, envio de abonos a Contifico, cheques y cuentas bancarias.
        cobroEnPlataforma() { return false; }
    },
    methods: {
        fmt(n) {
            return (Math.round((parseFloat(n) || 0) * 100) / 100).toFixed(2);
        },
        usuarioId() {
            const u = JSON.parse(localStorage.getItem('usuario') || '{}');
            return u.idusuario || 0;
        },
        notificar(texto, color, icono) {
            this.$vs.notify({ text: texto, color: color || 'primary', iconPack: 'feather', icon: icono || 'icon-info', time: 6000 });
        },
        mensajeError(err, defecto) {
            const d = err && err.response && err.response.data;
            if (d && d.message && typeof d.message === 'string') return d.message;
            if (d && d.message && typeof d.message === 'object') return Object.values(d.message).map(x => [].concat(x).join(' ')).join(' ');
            return defecto;
        },
        urlContifico(ruta) {
            return this.$server_url + 'api/contifico/empresas/' + this.empresa.id + '/' + ruta;
        },
        nombreTipoAbono(t) {
            return { 0: 'Depósito', 1: 'Transferencia', 2: 'Cheque', 3: 'Retención', 4: 'Cruce' }[Number(t)] || 'Otro';
        },
        estadoEnvioTexto(e) {
            return { 0: 'Pendiente de envío', 1: 'Enviado', 2: 'Envío parcial', 3: 'Enviando…', 4: 'Cobro de Contífico' }[Number(e)] || 'Sin estado';
        },
        // Clase de la etiqueta (colores suaves definidos en CobranzasContifico.vue)
        estadoEnvioClase(e) {
            return { 0: 'cc-pill-warn', 1: 'cc-pill-ok', 2: 'cc-pill-err', 3: 'cc-pill-info', 4: 'cc-pill-violeta' }[Number(e)] || 'cc-pill-muted';
        },
        resultadoCobroClase(estado) {
            return estado === 'OK' ? 'cc-pill-ok' : (estado === 'INCIERTO' ? 'cc-pill-warn' : 'cc-pill-err');
        }
    }
}
