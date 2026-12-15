// Ayudas comunes de las pantallas de Mentoría (avisos, confirmaciones, búsqueda por id).
import { hoy, fmt, dinero, pct, estadoAcuerdo, claseEstado } from './mentorUtil'

export default {
  inheritAttrs: false,

  props: {
    datos: { type: Object, required: true }
  },

  methods: {
    hoy,
    fmt,
    dinero,
    pct,
    estadoAcuerdo,
    claseEstado,

    avisar (texto, color = 'success') {
      this.$vs.notify({ text: texto, color, position: 'top-right' })
    },

    // Confirmación con el diálogo de Vuesax; resuelve true/false.
    confirmar (texto) {
      return new Promise(resolve => {
        this.$vs.dialog({
          type: 'confirm',
          color: 'warning',
          title: 'Confirmar',
          text: texto,
          acceptText: 'Sí, continuar',
          cancelText: 'Cancelar',
          accept: () => resolve(true),
          cancel: () => resolve(false),
          close: () => resolve(false)
        })
      })
    },

    expediente (id) {
      return this.datos.expedientes.find(e => e.id === id) || null
    },

    nombreExp (id) {
      const e = this.expediente(id)
      return e ? e.institucion + (e.periodo ? ' · ' + e.periodo : '') : 'Sin institución'
    },

    visita (id) {
      return this.datos.visitas.find(v => v.id === id) || null
    }
  }
}
