<template>
  <div class="pla">
    <vx-card>
      <div class="pla-cabecera">
        <div>
          <h3 class="pla-titulo">Pruebas Plan Lector</h3>
          <p class="pla-subtitulo">
            Cree pruebas diagnósticas, de plan lector o de cualquier tema, cargue sus preguntas y lecturas y compártalas con cada institución mediante su enlace o código QR.
            Los estudiantes entran sin usuario: escriben su nombre y rinden la prueba.
          </p>
        </div>
        <div class="pla-acciones">
          <vs-button type="border" color="primary" icon-pack="feather" icon="icon-download" @click="descargarFormato">Formato Excel</vs-button>
          <vs-button color="primary" icon-pack="feather" icon="icon-plus" @click="nueva">Nueva prueba</vs-button>
        </div>
      </div>

      <div class="pla-kpis">
        <div class="pla-kpi"><span class="pla-kpi-etiqueta">Pruebas</span><span class="pla-kpi-valor">{{ pruebas.length }}</span><span class="pla-kpi-nota">{{ activas }} activas</span></div>
        <div class="pla-kpi"><span class="pla-kpi-etiqueta">Enlaces de instituciones</span><span class="pla-kpi-valor">{{ suma('total_aplicaciones') }}</span></div>
        <div class="pla-kpi"><span class="pla-kpi-etiqueta">Estudiantes evaluados</span><span class="pla-kpi-valor">{{ suma('total_respuestas') }}</span></div>
        <div class="pla-kpi"><span class="pla-kpi-etiqueta">Respuestas por revisar</span><span class="pla-kpi-valor">{{ suma('por_revisar') }}</span><span class="pla-kpi-nota">preguntas abiertas</span></div>
      </div>

      <vs-table :data="pruebas" search max-items="15" pagination no-data-text="Todavía no hay pruebas. Cree la primera con «Nueva prueba».">
        <template slot="thead">
          <vs-th sort-key="titulo">Prueba</vs-th>
          <vs-th sort-key="total_preguntas">Preguntas</vs-th>
          <vs-th sort-key="total_aplicaciones">Instituciones</vs-th>
          <vs-th sort-key="total_respuestas">Evaluados</vs-th>
          <vs-th sort-key="promedio">Promedio</vs-th>
          <vs-th sort-key="estado">Estado</vs-th>
          <vs-th>Acciones</vs-th>
        </template>
        <template slot-scope="{ data }">
          <vs-tr v-for="tr in data" :key="tr.id" :data="tr">
            <vs-td :data="tr.titulo">
              <a class="pla-link" @click="abrir(tr)">{{ tr.titulo }}</a>
              <div class="pla-gris pla-pequeno mt-1">
                <span class="pla-badge mr-1">{{ nombreTipoPrueba(tr.tipo) }}</span>
                <template v-if="tr.libro || tr.tema"><i class="feather icon-book-open mr-1"></i>{{ tr.libro || tr.tema }}</template>
              </div>
              <div v-if="Number(tr.por_revisar)" class="mt-1"><span class="pla-badge pla-badge-ambar">{{ tr.por_revisar }} por revisar</span></div>
            </vs-td>
            <vs-td :data="tr.total_preguntas">{{ tr.total_preguntas }}</vs-td>
            <vs-td :data="tr.total_aplicaciones">{{ tr.total_aplicaciones }}</vs-td>
            <vs-td :data="tr.total_respuestas">{{ tr.total_respuestas }}</vs-td>
            <vs-td :data="tr.promedio">
              <span v-if="tr.promedio !== null">{{ numero(tr.promedio) }} <span class="pla-gris pla-pequeno">/ {{ Number(tr.nota_maxima) }}</span></span>
              <span v-else class="pla-gris">—</span>
            </vs-td>
            <vs-td :data="tr.estado">
              <span class="pla-badge" :class="Number(tr.estado) === 1 ? 'pla-badge-verde' : ''">{{ Number(tr.estado) === 1 ? 'Activa' : 'Inactiva' }}</span>
            </vs-td>
            <vs-td>
              <menu-acciones-pl :acciones="acciones(tr)" @accion="ejecutar($event, tr)" />
            </vs-td>
          </vs-tr>
        </template>
      </vs-table>
    </vx-card>

    <vs-popup class="pla-popup-medio" :title="editando ? 'Configuración de la prueba' : 'Nueva prueba'" :active.sync="popup">
      <prueba-formulario v-if="popup" :prueba="editando" @cancelar="popup = false" @guardada="guardada" />
    </vs-popup>
  </div>
</template>

<script>
import XLSX from 'xlsx'
import MenuAccionesPl from './MenuAccionesPl.vue'
import PruebaFormulario from './PruebaFormulario.vue'
import { construirFormato, numero, nombreTipoPrueba } from '../planLector'
import './planLectorAdmin.css'

export default {
  name: 'PruebasPlanLector',
  components: { MenuAccionesPl, PruebaFormulario },
  data () {
    return { pruebas: [], popup: false, editando: null }
  },
  computed: {
    activas () { return this.pruebas.filter(p => Number(p.estado) === 1).length }
  },
  mounted () {
    this.cargar()
  },
  methods: {
    nombreTipoPrueba,
    numero,
    suma (campo) {
      return this.pruebas.reduce((t, p) => t + (Number(p[campo]) || 0), 0)
    },
    async cargar () {
      this.$vs.loading()
      try {
        const { data } = await this.$http.get(this.$server_url + 'plan-lector/pruebas')
        if (data.status === 1) this.pruebas = data.pruebas
      } catch (e) {
        this.$vs.notify({ color: 'danger', title: 'Error', text: 'No se pudieron cargar las pruebas' })
      } finally {
        this.$vs.loading.close()
      }
    },
    acciones (p) {
      return [
        { clave: 'abrir', texto: 'Abrir', icono: 'icon-folder' },
        { clave: 'editar', texto: 'Configuración', icono: 'icon-sliders' },
        { clave: 'previa', texto: 'Vista previa', icono: 'icon-eye', deshabilitada: !Number(p.total_preguntas) },
        { clave: 'duplicar', texto: 'Duplicar', icono: 'icon-copy' },
        { clave: 'eliminar', texto: 'Eliminar', icono: 'icon-trash-2', peligro: true }
      ]
    },
    ejecutar (accion, p) {
      if (accion === 'abrir') this.abrir(p)
      if (accion === 'editar') { this.editando = p; this.popup = true }
      if (accion === 'previa') window.open('/plan-lector/vista-previa/' + p.id, '_blank')
      if (accion === 'duplicar') this.duplicar(p)
      if (accion === 'eliminar') this.eliminar(p)
    },
    abrir (p) {
      this.$router.push('/plan-lector/pruebas/' + p.id)
    },
    nueva () {
      this.editando = null
      this.popup = true
    },
    guardada (id, esNueva) {
      this.popup = false
      if (esNueva) this.$router.push('/plan-lector/pruebas/' + id)
      else this.cargar()
    },
    async duplicar (p) {
      this.$vs.loading()
      try {
        const { data } = await this.$http.post(this.$server_url + 'plan-lector/pruebas/' + p.id + '/duplicar')
        this.$vs.notify({ color: data.status === 1 ? 'success' : 'danger', title: data.status === 1 ? 'Listo' : 'Error', text: data.message })
        if (data.status === 1) this.cargar()
      } catch (e) {
        this.$vs.notify({ color: 'danger', title: 'Error', text: 'No hay conexión con el servidor' })
      } finally {
        this.$vs.loading.close()
      }
    },
    eliminar (p) {
      this.$vs.dialog({
        type: 'confirm',
        color: 'danger',
        title: 'Eliminar prueba',
        text: `¿Eliminar "${p.titulo}" con sus preguntas y enlaces? Solo se puede si ningún estudiante la ha rendido.`,
        acceptText: 'Eliminar',
        cancelText: 'Cancelar',
        accept: async () => {
          try {
            const { data } = await this.$http.delete(this.$server_url + 'plan-lector/pruebas/' + p.id)
            this.$vs.notify({ color: data.status === 1 ? 'success' : 'warning', title: data.status === 1 ? 'Eliminada' : 'No se eliminó', text: data.message, time: 5000 })
            if (data.status === 1) this.cargar()
          } catch (e) {
            this.$vs.notify({ color: 'danger', title: 'Error', text: 'No hay conexión con el servidor' })
          }
        }
      })
    },
    descargarFormato () {
      XLSX.writeFile(construirFormato(XLSX), 'Formato preguntas.xlsx')
    }
  }
}
</script>
