<template>
  <div class="pla pld">
    <!-- Contenido aparte del vs-popup (se muda al body) para que Vue inserte bien lo nuevo -->
    <div>
    <vx-card class="mb-base">
      <button type="button" class="pld-volver" @click="$router.push('/plan-lector/pruebas')">
        <i class="feather icon-arrow-left"></i>Pruebas Plan Lector
      </button>

      <div v-if="!prueba" class="pla-gris mt-4">{{ error || 'Cargando la prueba...' }}</div>

      <div v-else class="pld-cabecera">
        <div class="pld-info">
          <div class="pld-titulo-fila">
            <h3 class="pla-titulo">{{ prueba.titulo }}</h3>
            <span class="pla-badge" :class="Number(prueba.estado) === 1 ? 'pla-badge-verde' : ''">{{ Number(prueba.estado) === 1 ? 'Activa' : 'Inactiva' }}</span>
          </div>
          <ul class="pld-datos">
            <li><i class="feather icon-tag"></i>{{ nombreTipoPrueba(prueba.tipo) }}</li>
            <li v-if="prueba.libro || prueba.tema"><i class="feather icon-book-open"></i>{{ prueba.libro || prueba.tema }}</li>
            <li v-if="lecturas.length"><i class="feather icon-file-text"></i>{{ lecturas.length }} {{ lecturas.length === 1 ? 'lectura' : 'lecturas' }}</li>
            <li><i class="feather icon-help-circle"></i>{{ preguntas.length }} {{ preguntas.length === 1 ? 'pregunta' : 'preguntas' }} · {{ puntos(totalPuntos) }}</li>
            <li><i class="feather icon-clock"></i>{{ prueba.tiempo_limite ? prueba.tiempo_limite + ' minutos' : 'Sin límite de tiempo' }}</li>
            <li><i class="feather icon-award"></i>Nota sobre {{ Number(prueba.nota_maxima) }} · aprueba con {{ Number(prueba.nota_aprobacion) }}</li>
            <li v-if="Number(prueba.mezclar_preguntas)"><i class="feather icon-shuffle"></i>Preguntas mezcladas</li>
          </ul>
          <p v-if="prueba.descripcion" class="pld-descripcion">{{ prueba.descripcion }}</p>
        </div>
        <div class="pla-acciones">
          <vs-button type="border" color="primary" icon-pack="feather" icon="icon-eye" :disabled="!preguntas.length" @click="vistaPrevia">Vista previa</vs-button>
          <vs-button type="border" color="primary" icon-pack="feather" icon="icon-sliders" @click="popupConfig = true">Configuración</vs-button>
        </div>
      </div>
    </vx-card>

    <vx-card v-if="prueba">
      <vs-tabs v-model="pestana" class="pld-tabs">
        <vs-tab :label="'Preguntas (' + preguntas.length + ')'" icon-pack="feather" icon="icon-list">
          <div class="pld-tab">
            <preguntas-prueba :prueba="prueba" :preguntas="preguntas" :lecturas="lecturas" :total-intentos="totalIntentos" @actualizar="cargar(false)" />
          </div>
        </vs-tab>
        <vs-tab :label="'Instituciones y enlaces (' + aplicaciones.length + ')'" icon-pack="feather" icon="icon-link">
          <div class="pld-tab">
            <enlaces-prueba :prueba="prueba" :aplicaciones="aplicaciones" @actualizar="cargar(false)" @ver-resultados="verResultados" />
          </div>
        </vs-tab>
        <vs-tab :label="etiquetaExamenes" icon-pack="feather" icon="icon-file-text">
          <div class="pld-tab">
            <examenes-prueba :prueba-id="prueba.id" :version="version" :estado-inicial="estadoExamenes" @conteo="porCalificar = $event" @cambio="huboCambio('examenes')" />
          </div>
        </vs-tab>
        <vs-tab label="Resultados" icon-pack="feather" icon="icon-bar-chart-2">
          <div class="pld-tab">
            <resultados-prueba :key="claveResultados" :prueba-id="prueba.id" :aplicacion-inicial="aplicacionResultados" :version="version" @cambio="huboCambio('resultados')" @ir-examenes="irExamenes" />
          </div>
        </vs-tab>
      </vs-tabs>
    </vx-card>
    </div>

    <vs-popup class="pla-popup-medio" title="Configuración de la prueba" :active.sync="popupConfig">
      <prueba-formulario v-if="popupConfig" :prueba="prueba" @cancelar="popupConfig = false" @guardada="configGuardada" />
    </vs-popup>
  </div>
</template>

<script>
import PreguntasPrueba from './PreguntasPrueba.vue'
import EnlacesPrueba from './EnlacesPrueba.vue'
import ExamenesPrueba from './ExamenesPrueba.vue'
import ResultadosPrueba from './ResultadosPrueba.vue'
import PruebaFormulario from './PruebaFormulario.vue'
import { puntos, nombreTipoPrueba } from '../planLector'
import './planLectorAdmin.css'

const PESTANAS = ['preguntas', 'enlaces', 'examenes', 'resultados']

export default {
  name: 'PruebaPlanLectorDetalle',
  components: { PreguntasPrueba, EnlacesPrueba, ExamenesPrueba, ResultadosPrueba, PruebaFormulario },
  data () {
    return {
      prueba: null,
      preguntas: [],
      lecturas: [],
      aplicaciones: [],
      totalIntentos: 0,
      error: '',
      pestana: Math.max(0, PESTANAS.indexOf(this.$route.query.ver)),
      popupConfig: false,
      aplicacionResultados: null,
      claveResultados: 0,
      version: 0,
      porCalificar: 0,
      estadoExamenes: 'todos'
    }
  },
  computed: {
    totalPuntos () { return this.preguntas.reduce((t, p) => t + (Number(p.puntaje) || 0), 0) },
    etiquetaExamenes () {
      return this.porCalificar ? 'Exámenes · ' + this.porCalificar + ' por calificar' : 'Exámenes (' + this.totalIntentos + ')'
    }
  },
  watch: {
    pestana (i) {
      const ver = PESTANAS[i] || 'preguntas'
      if (this.$route.query.ver !== ver) this.$router.replace({ query: { ...this.$route.query, ver } }).catch(() => {})
    }
  },
  mounted () {
    this.cargar(true)
  },
  methods: {
    puntos,
    nombreTipoPrueba,
    async cargar (conCarga) {
      if (conCarga) this.$vs.loading()
      try {
        const { data } = await this.$http.get(this.$server_url + 'plan-lector/pruebas/' + this.$route.params.id)
        if (data.status !== 1) {
          this.error = data.message
          return
        }
        this.prueba = data.prueba
        this.preguntas = data.preguntas
        this.lecturas = data.lecturas || []
        this.aplicaciones = data.aplicaciones
        this.totalIntentos = Number(data.total_intentos) || 0
      } catch (e) {
        this.error = 'No se pudo cargar la prueba'
        this.$vs.notify({ color: 'danger', title: 'Error', text: this.error })
      } finally {
        if (conCarga) this.$vs.loading.close()
      }
    },
    vistaPrevia () {
      window.open('/plan-lector/vista-previa/' + this.prueba.id, '_blank')
    },
    configGuardada () {
      this.popupConfig = false
      this.cargar(false)
      this.claveResultados++
      this.version++
    },
    verResultados (aplicacionId) {
      this.aplicacionResultados = aplicacionId
      this.claveResultados++
      this.pestana = 3
    },
    irExamenes (estado) {
      this.estadoExamenes = ''
      this.$nextTick(() => { this.estadoExamenes = estado || 'todos' })
      this.pestana = 2
    },
    // Lo que cambia en una pestaña (calificar, cerrar, eliminar) se refleja en la otra
    huboCambio () {
      this.cargar(false)
      this.version++
    }
  }
}
</script>

<style>
.pld-volver { display: inline-flex; align-items: center; gap: 6px; background: none; border: none; color: #64748b; cursor: pointer; padding: 0; font-size: 13px; font-family: inherit; }
.pld-volver:hover { color: #046ae7; }
.pld-cabecera { display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-top: 12px; }
.pld-info { min-width: 0; flex: 1; }
.pld-titulo-fila { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.pld-datos { list-style: none; padding: 0; margin: 10px 0 0; display: flex; flex-wrap: wrap; gap: 6px 18px; color: #475569; font-size: 13px; }
.pld-datos li { display: inline-flex; align-items: center; gap: 6px; }
.pld-datos i { color: #94a3b8; }
.pld-descripcion { margin: 10px 0 0; color: #475569; font-size: 13px; white-space: pre-line; max-width: 820px; }
.pld-tab { padding-top: 16px; }
.pld-tabs .vs-tabs--btn { font-weight: 600; }
</style>
