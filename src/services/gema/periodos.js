// Periodos para las graficas del control de produccion: un mes (todos sus
// dias laborables, como los graficos "SEPTIEMBRE" del Excel) o todo el plan
// (un punto por semana, si no son demasiadas barras para leer).

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio',
  'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

export const TODO = 'todo'

/** Meses presentes en una lista de fechas 'YYYY-MM-DD', en orden: [{ clave: '2026-09', nombre: 'Septiembre 2026' }]. */
export function mesesDe (fechas) {
  const vistos = []

  fechas.forEach((f) => {
    const clave = String(f).slice(0, 7)
    if (vistos[vistos.length - 1] !== clave) vistos.push(clave)
  })

  return vistos.map((clave) => ({
    clave,
    nombre: `${MESES[Number(clave.slice(5, 7)) - 1]} ${clave.slice(0, 4)}`
  }))
}

/** El mes de hoy si esta en la lista; si no, el ultimo que ya empezo; si no, el primero. */
export function mesInicial (fechas, hoy) {
  const meses = mesesDe(fechas).map((m) => m.clave)
  const deHoy = String(hoy).slice(0, 7)

  if (meses.includes(deHoy)) return deHoy

  const pasados = meses.filter((m) => m <= deHoy)

  return pasados.length ? pasados[pasados.length - 1] : (meses[0] || TODO)
}

/** Lunes (YYYY-MM-DD) de la semana de una fecha. */
function lunesDe (iso) {
  const d = new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)), 12)
  const dia = d.getDay() === 0 ? 7 : d.getDay()
  d.setDate(d.getDate() - (dia - 1))

  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/**
 * Posiciones de `fechas` que entran en el periodo: todos los dias del mes, o
 * — para todo el plan — el ultimo dia de cada semana (los valores son
 * acumulados, asi que el ultimo dia de la semana ya resume la semana).
 */
export function indicesDelPeriodo (fechas, periodo) {
  if (periodo !== TODO) {
    return fechas.reduce((acc, f, i) => {
      if (String(f).slice(0, 7) === periodo) acc.push(i)
      return acc
    }, [])
  }

  const indices = []
  fechas.forEach((f, i) => {
    const siguiente = fechas[i + 1]
    if (!siguiente || lunesDe(siguiente) !== lunesDe(f)) indices.push(i)
  })

  return indices
}

/** 'dd/mm' */
export function diaMes (iso) {
  const s = String(iso || '')

  return s.length >= 10 ? `${s.slice(8, 10)}/${s.slice(5, 7)}` : '—'
}

/** 'dd/mm/aaaa' */
export function fechaLarga (iso) {
  const s = String(iso || '')

  return s.length >= 10 ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '—'
}

const DIAS = ['dom', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab']

/** 'lun 14/09' */
export function diaConNombre (iso) {
  const s = String(iso || '')
  if (s.length < 10) return '—'
  const d = new Date(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)), 12)

  return `${DIAS[d.getDay()]} ${diaMes(s)}`
}

export function numero (v, decimales = 1) {
  if (v === null || v === undefined || v === '') return '—'

  return (Number(v) || 0).toLocaleString('es-EC', { maximumFractionDigits: decimales })
}

/** Clase de color de un % de cumplimiento: verde si llega al 100, rojo si no. */
export function claseCumplimiento (pct) {
  if (pct === null || pct === undefined) return 'is-gris'

  return pct >= 100 ? 'is-verde' : 'is-rojo'
}
