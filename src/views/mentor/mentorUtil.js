// Utilidades compartidas de Mentoría Educativa.

export const TIPOS = ['Presentación institucional', 'Inducción de materiales', 'Capacitación docente', 'Asesoría pedagógica', 'Seguimiento pedagógico', 'Reunión de coordinación', 'Observación formativa', 'Evaluación autorizada', 'Soporte canalizado', 'Cierre anual', 'Entrega de informes', 'Otra']

export const hoy = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const fmt = (x) => (x ? String(x).slice(0, 10).split('-').reverse().join('/') : '—')

export const dinero = (n) => '$ ' + Number(n || 0).toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0)

// Estado efectivo de un acuerdo: Pendiente/En curso con fecha pasada = Vencido.
export const estadoAcuerdo = (a) => {
  if (a.estado === 'Cumplido' || a.estado === 'Cancelado') return a.estado
  return a.fecha_limite && String(a.fecha_limite).slice(0, 10) < hoy() ? 'Vencido' : a.estado
}

export const claseEstado = (s) => {
  if (s === 'Vencido') return 'is-red'
  if (s === 'Cumplido' || s === 'Ejecutada') return 'is-green'
  if (s === 'Pendiente' || s === 'En curso') return 'is-amber'
  return ''
}

export const ESTADOS_ACUERDO = ['Cumplido', 'En curso', 'Pendiente', 'Vencido', 'Cancelado']
export const COLORES_ACUERDO = ['#208661', '#4779b6', '#d4a032', '#c54e57', '#a0aab5']
export const ESTADOS_VISITA = ['Ejecutada', 'Planificada', 'Reprogramada', 'Cancelada']
export const COLORES_VISITA = ['#208661', '#4779b6', '#d4a032', '#a0aab5']
