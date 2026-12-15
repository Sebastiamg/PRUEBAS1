// Fechas 'YYYY-MM-DD' con el calendario local: toISOString() da el dia UTC y en Ecuador despues de las 19:00 ya es "manana".

function dosDigitos (n) {
  return n < 10 ? `0${n}` : String(n)
}

/** Date -> 'YYYY-MM-DD' segun el reloj local. */
export function aISO (fecha) {
  return `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(fecha.getDate())}`
}

export function hoyISO () {
  return aISO(new Date())
}

// A mediodia para que un cambio de hora nunca mueva el dia; null si no es una fecha.
function deISO (iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''))

  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12) : null
}

/** 0 = domingo ... 6 = sabado; null si la fecha no es valida. */
export function diaSemana (iso) {
  const d = deISO(iso)

  return d ? d.getDay() : null
}

export function sumarDias (iso, n) {
  const d = deISO(iso)
  if (!d) return ''

  d.setDate(d.getDate() + n)

  return aISO(d)
}

export function primerDiaMes (iso) {
  const d = deISO(iso || hoyISO())

  return d ? aISO(new Date(d.getFullYear(), d.getMonth(), 1, 12)) : ''
}

export function ultimoDiaMes (iso) {
  const d = deISO(iso || hoyISO())

  return d ? aISO(new Date(d.getFullYear(), d.getMonth() + 1, 0, 12)) : ''
}

/** Mueve n meses conservando el dia, recortado al largo del mes destino (31-ene + 1 = 28/29-feb). */
export function moverMeses (iso, n) {
  const d = deISO(iso)
  if (!d) return ''

  const destino = new Date(d.getFullYear(), d.getMonth() + n, 1, 12)
  const diasDelMes = new Date(destino.getFullYear(), destino.getMonth() + 1, 0, 12).getDate()
  destino.setDate(Math.min(d.getDate(), diasDelMes))

  return aISO(destino)
}

/** Marca de tiempo del servidor (created_at llega en UTC, '...Z') -> dia local 'YYYY-MM-DD'. */
export function fechaDeMarca (valor) {
  const texto = String(valor || '')

  if (/\d{2}:\d{2}.*(Z|[+-]\d{2}:?\d{2})$/.test(texto)) {
    const d = new Date(texto)
    if (!isNaN(d.getTime())) return aISO(d)
  }

  return texto.slice(0, 10)
}
