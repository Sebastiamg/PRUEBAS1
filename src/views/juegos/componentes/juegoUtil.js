/**
 * Utilidades compartidas de las pantallas de juego (estudiante y vista previa del docente).
 */
export function usuarioJuego() {
  try { return JSON.parse(localStorage.getItem('usuario')) || {} } catch (e) { return {} }
}

// Estudiante = grupo 4. El docente y los demás roles entran a probar el juego (vista previa).
export function esEstudianteJuego() {
  return Number(usuarioJuego().id_group) === 4
}

// El juego se abre en otra pestaña (window.open): se cierra y, si no se pudo, se vuelve a la lista de juegos.
export function volverDelJuego(router) {
  const destino = esEstudianteJuego() ? '/estudiante/zonadiversion' : '/docente/juegos'
  if (window.opener) {
    window.close()
    setTimeout(() => { if (!window.closed) router.push(destino) }, 200)
  } else if (window.history.length > 1) {
    router.back()
  } else {
    router.push(destino)
  }
}
