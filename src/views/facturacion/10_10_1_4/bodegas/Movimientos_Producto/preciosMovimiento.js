// Precios de los ingresos no operativos (ING) que se envían a Contifico.
//
// Contifico exige un precio por producto en los ING. La plataforma NO guarda precios en la BD ni modifica pro_valor:
// el precio se captura en la pantalla del movimiento (sugerido desde pro_valor, editable) y viaja a Contifico al enviar.
// Si el movimiento se guarda sin enviarlo, los precios capturados se recuerdan SOLO en este navegador (localStorage)
// para sugerirlos de nuevo cuando se envíe desde la lista. Si no están, se sugiere pro_valor (o 0).

const CLAVE = 'contifico_precios_mov';
const DIAS_VIGENCIA = 60;

function leerTodo() {
    try {
        const crudo = localStorage.getItem(CLAVE);
        const datos = crudo ? JSON.parse(crudo) : {};
        return datos && typeof datos === 'object' ? datos : {};
    } catch (e) {
        return {};
    }
}

function escribirTodo(datos) {
    try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch (e) { /* sin almacenamiento: no pasa nada */ }
}

// Guarda {pro_codigo: precio} de un movimiento y limpia lo que ya venció
export function guardarPrecios(fmpId, mapa) {
    const datos = leerTodo();
    const limite = Date.now() - DIAS_VIGENCIA * 24 * 3600 * 1000;
    Object.keys(datos).forEach(k => { if (!datos[k] || !datos[k].ts || datos[k].ts < limite) { delete datos[k]; } });
    datos[fmpId] = { ts: Date.now(), precios: mapa };
    escribirTodo(datos);
}

// {pro_codigo: precio} recordado para el movimiento, o {} si no hay
export function leerPrecios(fmpId) {
    const entrada = leerTodo()[fmpId];
    return entrada && entrada.precios ? entrada.precios : {};
}

export function borrarPrecios(fmpId) {
    const datos = leerTodo();
    if (datos[fmpId]) {
        delete datos[fmpId];
        escribirTodo(datos);
    }
}

// Normaliza lo que escribe el usuario: número >= 0 con hasta 4 decimales (0 si está vacío o inválido)
export function normalizarPrecio(valor) {
    const n = parseFloat(String(valor === null || valor === undefined ? '' : valor).replace(',', '.'));
    if (isNaN(n) || n < 0) { return 0; }
    return Math.round(n * 10000) / 10000;
}
