// Sistema contable (Perseo, Contifico o ambos) por periodo escolar.
// La regla vive en el backend: se configura en Instituciones > Periodos > "Sistema Contable" (catalogo en SICOM > Sistema Contable).
// GET api/contifico/estado?periodo=ID devuelve { perseo, contifico, sistemas, activo }. "activo" = Contifico (se conserva por compatibilidad).
// Un periodo sin configurar funciona solo con Perseo, como antes de la integracion. Aqui solo se consulta, con una cache corta
// para no repetir la peticion en cada pantalla.
const CACHE_MS = 60000;
const cache = {}; // periodo -> { hasta: timestamp, promesa: Promise<{ perseo, contifico }> }

// Devuelve una promesa con { perseo: bool, contifico: bool }.
// Si la consulta falla se asume el comportamiento anterior: solo Perseo.
export function consultarSistemasContables(http, serverUrl, periodoId) {
    const clave = periodoId ? String(periodoId) : 'sin_periodo';
    const ahora = Date.now();
    if (cache[clave] && cache[clave].hasta > ahora) return cache[clave].promesa;
    const url = serverUrl + 'api/contifico/estado' + (periodoId ? '?periodo=' + encodeURIComponent(periodoId) : '');
    const promesa = http.get(url)
        .then(res => {
            const d = (res && res.data) || {};
            // Si el servidor aun no informa "perseo" (version anterior), Perseo se considera activo
            return { perseo: d.perseo === undefined ? true : !!d.perseo, contifico: !!d.activo };
        })
        .catch(() => {
            delete cache[clave]; // no guardar el fallo: se reintenta la proxima vez
            return { perseo: true, contifico: false };
        });
    cache[clave] = { hasta: ahora + CACHE_MS, promesa };
    return promesa;
}

// Devuelve una promesa con true/false: Contifico esta activo en el periodo.
export function consultarContificoActivo(http, serverUrl, periodoId) {
    return consultarSistemasContables(http, serverUrl, periodoId).then(s => s.contifico);
}

// Devuelve una promesa con true/false: Perseo esta activo en el periodo.
export function consultarPerseoActivo(http, serverUrl, periodoId) {
    return consultarSistemasContables(http, serverUrl, periodoId).then(s => s.perseo);
}

// Mixin para listas: solo se muestra lo que CREA o ENVIA a Perseo o a Contifico si el periodo de la fila lo tiene activo.
// Lo ya enviado (pills, "Datos Contifico", abonos) sigue visible como historial.
export default {
    data() {
        return { contificoPorPeriodo: {}, perseoPorPeriodo: {} };
    },
    methods: {
        cargarContificoPeriodos(ids) {
            const unicos = Array.from(new Set((ids || []).filter(Boolean).map(Number)));
            unicos.forEach(id => {
                if (this.contificoPorPeriodo[id] !== undefined) return;
                consultarSistemasContables(this.$http, this.$server_url, id).then(s => {
                    this.$set(this.contificoPorPeriodo, id, s.contifico);
                    this.$set(this.perseoPorPeriodo, id, s.perseo);
                });
            });
        },
        contificoDisponible(periodoId) {
            return this.contificoPorPeriodo[Number(periodoId)] === true;
        },
        // Mientras no se conozca el periodo, Perseo se muestra (comportamiento de siempre); solo se oculta si el periodo no lo tiene activo.
        perseoDisponible(periodoId) {
            return this.perseoPorPeriodo[Number(periodoId)] !== false;
        }
    }
};
