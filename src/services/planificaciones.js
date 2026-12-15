/**
 * Descarga una planificación con un enlace firmado y temporal del back
 * (no expone la ruta del servidor de archivos).
 * Para verla está el componente components/planificaciones/VisorPlanificacion.vue.
 *
 * La ventana se abre antes de la petición para que el navegador no la bloquee
 * como popup; luego se le asigna la URL.
 */
export function descargarPlanificacion (vm, idplanificacion) {
  const ventana = window.open('', '_blank')
  return vm.$http.get(vm.$server_url + 'planificacion/' + idplanificacion + '/enlace')
    .then(res => {
      const url = vm.$server_url + res.data.ruta
      if (ventana) {
        ventana.location.href = url
      } else {
        window.open(url, '_blank')
      }
    })
    .catch(error => {
      if (ventana) ventana.close()
      vm.$vs.notify({
        text: 'No se pudo descargar la planificación',
        color: 'danger',
        iconPack: 'feather',
        icon: 'icon-x'
      })
      console.log(error)
    })
}
