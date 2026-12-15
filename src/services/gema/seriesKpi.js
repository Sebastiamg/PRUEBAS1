/**
 * Series historicas de KPI para graficas sueltas (panel de captura, devolucion).
 *
 * Pide `dashboard/series-kpi` una sola vez por ambito y la guarda un minuto: abrir
 * varios KPIs seguidos no dispara una peticion por cada uno. Busca primero entre
 * "los mios" (incluye los de la unidad si captura o valida) y, si tiene permiso,
 * en el tablero N3.
 */

import api from './gemaApi'
import sesion from './gemaSesion'

const VIGENCIA_MS = 60 * 1000
const cache = {}

function pedir (ambito) {
  const hoy = Date.now()
  const guardada = cache[ambito]

  if (guardada && hoy - guardada.hora < VIGENCIA_MS) return guardada.promesa

  const promesa = api.get('dashboard/series-kpi', { ambito })
    .then((r) => (r.data && r.data.series) || [])
    .catch(() => [])

  cache[ambito] = { hora: hoy, promesa }

  return promesa
}

/** La serie de un KPI, o null si no hay (o no puede verla). */
export async function serieDeKpi (kpiId) {
  const ambitos = ['mios']
  // Quien valida ve los KPIs de la unidad en "equipo", no en "mios".
  if (sesion.puede('kpi_validacion') || sesion.esRoot) ambitos.push('equipo')
  if (sesion.puede('tablero_n3')) ambitos.push('n3')

  for (const ambito of ambitos) {
    const series = await pedir(ambito)
    const serie = series.find((s) => Number(s.kpi_id) === Number(kpiId))
    if (serie) return serie
  }

  return null
}

/** Descarta lo guardado (despues de capturar o validar, el historico cambia). */
export function olvidarSeries () {
  Object.keys(cache).forEach((k) => delete cache[k])
}
