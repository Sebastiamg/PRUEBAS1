// Origen, factura y estado de una venta (fila de f_venta) o de un abono, para las pantallas de Cobranzas Unificadas.
// Misma regla que app/Http/Controllers/CobranzasUnificadasController.php (origenDocumento / origenAbono): si cambia una, cambia la otra.

export const NOMBRE_ORIGEN = { perseo: 'Perseo', contifico: 'Contífico', plataforma: 'Plataforma' };

function num(v) {
    return v === null || v === undefined || v === '' ? null : Number(v);
}

// Devuelve { origen, egreso, estado, clase, factura }
export function infoDocumento(r) {
    const ec = num(r.estadoContifico);
    const salida = { origen: 'plataforma', egreso: false, estado: 'Solo plataforma', clase: 'muted', factura: '' };
    if (ec === 1 && r.contifico_tipo === 'PRE') {
        salida.origen = 'contifico';
        const vigente = !!r.contifico_factura_id && ['A', 'E'].indexOf(r.contifico_factura_estado) === -1;
        salida.estado = vigente ? 'Facturado' : 'Sin factura';
        salida.clase = vigente ? 'ok' : 'warn';
        salida.factura = vigente ? (r.contifico_factura_documento || '') : '';
        return salida;
    }
    if (ec === 1 && r.contifico_tipo === 'EGR') {
        salida.egreso = true; salida.estado = 'Egreso enviado'; salida.clase = 'info';
        return salida;
    }
    if (ec === 0) {
        salida.estado = 'Por enviar'; salida.clase = 'warn';
        return salida;
    }
    if (Number(r.idtipodoc) === 1) {
        salida.origen = 'perseo';
        const enviado = Number(r.estadoPerseo) === 1;
        salida.estado = enviado ? 'Enviado' : 'Por enviar';
        salida.clase = enviado ? 'ok' : 'warn';
        salida.factura = r.factura_perseo || '';
    }
    return salida;
}

export function infoAbono(a) {
    const ec = num(a.estadoContifico);
    if (ec === 4) return { origen: 'contifico', estado: 'Cobro de Contífico', clase: 'info' };
    if (ec !== null) {
        const t = { 0: 'Pendiente de envío a Contífico', 1: 'Enviado a Contífico', 2: 'Envío parcial a Contífico', 3: 'Enviando a Contífico' }[ec] || 'Contífico';
        return { origen: 'plataforma', estado: t, clase: ec === 1 ? 'ok' : 'warn' };
    }
    if (Number(a.estadoPerseo) === 1) return { origen: 'perseo', estado: 'Enviado a Perseo', clase: 'ok' };
    return { origen: 'perseo', estado: 'Solo plataforma (sin enviar a Perseo)', clase: 'muted' };
}

export function nombreTipoDoc(id) {
    return { 1: 'Pre-factura', 2: 'Acta', 3: 'Nota de venta (BC)', 4: 'Nota de venta (AI)', 12: 'Guía', 20: 'Factura operativa' }[Number(id)] || 'Documento';
}
