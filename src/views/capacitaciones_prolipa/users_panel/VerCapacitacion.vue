<template>
  <div class="ver-capacitacion">
    <div class="capacitacion-header">
      <button @click="$emit('volver')" class="btn-volver">
        <Icon name="arrow-left" /> Volver a Mis Capacitaciones
      </button>
    </div>

    <div v-if="cargando" class="loading-container">
      <p><Icon name="hourglass" /> Cargando capacitación...</p>
    </div>

    <div v-else-if="capacitacion" class="capacitacion-content">
      <!-- CABECERA -->
      <div class="info-header">
        <h1>{{ capacitacion.tema }}</h1>
        <span class="badge-disponible"><Icon name="check-circle" /> Disponible</span>
      </div>

      <p class="descripcion">{{ capacitacion.descripcion }}</p>

      <!-- PROGRESS BAR SI YA TIENE INTENTOS -->
      <div v-if="intentoActual" class="intento-actual-card">
        <div class="intento-header">
          <h3><Icon name="chart" /> Tu Progreso</h3>
          <span class="intento-numero">Intento {{ intentoActual.numero_intento }} de {{ capacitacion.intentos_permitidos || '∞' }}</span>
        </div>

        <div v-if="intentoActual.estado === 'completado'" class="resultado-box" :class="intentoActual.aprobado ? 'aprobado' : 'reprobado'">
          <div class="resultado-icon"><Icon :name="intentoActual.aprobado ? 'check-circle' : 'close'" /></div>
          <div class="resultado-info">
            <h4>{{ capacitacion.sin_calificacion ? '¡Completada!' : (intentoActual.aprobado ? '¡Aprobado!' : 'No Aprobado') }}</h4>
            <p v-if="!capacitacion.sin_calificacion">Puntaje: {{ intentoActual.puntaje_obtenido }}% (Mínimo: {{ capacitacion.puntaje_minimo_aprobacion }}%)</p>
          </div>
        </div>

        <div v-else-if="intentoActual.estado === 'en_progreso'" class="progress-box">
          <p><Icon name="clock" /> Tienes una evaluación en progreso. Puedes continuar donde lo dejaste.</p>
          <button @click="continuarEvaluacion" class="btn-continuar">
            <Icon name="play" /> Continuar Evaluación
          </button>
        </div>
      </div>

      <!-- TABS: MATERIAL DE ESTUDIO | EVALUACIÓN -->
      <div class="tabs-container">
        <button 
          class="tab-btn" 
          :class="{ active: tabActual === 'material' }"
          @click="cambiarTab('material')"
        >
          <Icon name="book" /> Material de Estudio
        </button>
        <button 
          class="tab-btn" 
          :class="{ active: tabActual === 'evaluacion' }"
          @click="cambiarTab('evaluacion')"
        >
          <Icon name="question" /> Evaluación
        </button>
      </div>

      <!-- TAB: MATERIAL DE ESTUDIO -->
      <div v-if="tabActual === 'material'" class="tab-content">
        <div class="recursos-lista">
          <div v-for="recurso in capacitacion.recursos" :key="recurso.id" class="recurso-card" :class="{ 'recurso-video': recurso.tipo_recurso === 'video' }">
            <div class="recurso-header">
              <div class="recurso-icon">
                <Icon :name="tipoRecursoIcon(recurso.tipo_recurso)" />
              </div>
              <div class="recurso-info">
                <h4>{{ recurso.nombre_recurso }}</h4>
                <p v-if="recurso.descripcion">{{ recurso.descripcion }}</p>
                <span class="recurso-tipo">{{ tipoRecursoLabel(recurso.tipo_recurso) }}</span>
                <span v-if="recursoVisto(recurso.id)" class="recurso-estado visto"><Icon name="check-circle" /> Visto</span>
                <span v-else class="recurso-estado pendiente">
                  <Icon name="clock" /> {{ recurso.tipo_recurso === 'video' ? 'Mira el video completo' : 'Ábrelo para revisarlo' }}
                </span>
              </div>
            </div>

            <!-- Reproductor de Video Embebido: hay que verlo completo (no deja adelantar) -->
            <div v-if="recurso.tipo_recurso === 'video'" class="recurso-contenido">
              <VideoPlayer
                :url="recurso.url_recurso"
                controlar-avance
                :ya-visto="recursoVisto(recurso.id)"
                :clave-progreso="'cp_video_' + idusuario + '_' + recurso.id"
                @visto="marcarVisto(recurso.id)"
              />
            </div>

            <!-- Enlace para PDFs y otros -->
            <div v-else class="recurso-accion">
              <a :href="recurso.url_recurso" target="_blank" class="btn-ver-recurso" @click="marcarVisto(recurso.id)">
                <Icon name="external-link" /> Ver Recurso
              </a>
            </div>
          </div>

          <div v-if="!capacitacion.recursos || capacitacion.recursos.length === 0" class="empty-recursos">
            <Icon name="alert" size="3rem" color="#94a3b8" />
            <p>No hay material de apoyo disponible</p>
          </div>
        </div>
      </div>

      <!-- TAB: EVALUACIÓN -->
      <div v-if="tabActual === 'evaluacion'" class="tab-content">
        <div class="evaluacion-info">
          <div class="info-item">
            <span class="info-label"><Icon name="list" /> Total de Preguntas:</span>
            <span class="info-value">{{ capacitacion.preguntas_count != null ? capacitacion.preguntas_count : (capacitacion.preguntas ? capacitacion.preguntas.length : 0) }}</span>
          </div>
          <div class="info-item">
            <span class="info-label"><Icon name="target" /> Puntaje Mínimo:</span>
            <span class="info-value">{{ capacitacion.sin_calificacion ? 'Sin calificación' : capacitacion.puntaje_minimo_aprobacion + '%' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label"><Icon name="refresh" /> Intentos Permitidos:</span>
            <span class="info-value">{{ capacitacion.intentos_permitidos || 'Ilimitados' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label"><Icon name="redo" /> Intentos Restantes:</span>
            <span class="info-value">{{ intentosRestantes }}</span>
          </div>
        </div>

        <div v-if="intentoActual && intentoActual.estado === 'en_progreso'" class="intento-progreso">
          <div class="alert-info">
            <Icon name="info" /> Tienes una evaluación en progreso
          </div>
          <div class="progreso-info">
            <p>Progreso actual: <strong>{{ intentoActual.porcentaje_progreso }}%</strong></p>
            <div class="progreso-barra">
              <div class="progreso-fill" :style="`width: ${intentoActual.porcentaje_progreso}%`"></div>
            </div>
          </div>
          <button @click="continuarEvaluacion" class="btn-continuar-eval">
            <Icon name="play" /> Continuar Evaluación
          </button>
        </div>

        <div v-else-if="puedeIniciarEvaluacion && !materialCompleto" class="accion-evaluacion material-pendiente">
          <p class="material-aviso">
            <Icon name="lock" /> Primero revisa todo el material de estudio
            ({{ recursosVistos }} de {{ totalRecursos }} visto{{ totalRecursos === 1 ? '' : 's' }}).
          </p>
          <button @click="cambiarTab('material')" class="btn-ir-material">
            <Icon name="book" /> Ir al material
          </button>
        </div>

        <div v-else-if="puedeIniciarEvaluacion" class="accion-evaluacion">
          <button @click="iniciarEvaluacion" class="btn-iniciar" :disabled="iniciando">
            <Icon :name="iniciando ? 'hourglass' : 'play'" /> {{ iniciando ? 'Iniciando...' : 'Iniciar Evaluación' }}
          </button>
          <p class="nota-importante">
            <Icon name="warning" /> <strong>Importante:</strong> Una vez iniciada, debes completar todas las preguntas. 
            Puedes salir y regresar mientras la capacitación esté vigente.
          </p>
        </div>

        <div v-else-if="!puedeIniciarEvaluacion && intentosRestantes === 0" class="sin-intentos">
          <p><Icon name="info" /> Has agotado todos los intentos disponibles para esta evaluación.</p>
          <p>Contacta al administrador si necesitas más oportunidades.</p>
        </div>

        <!-- HISTORIAL DE INTENTOS -->
        <div v-if="misIntentos.length > 0" class="historial-intentos">
          <h3><Icon name="chart" /> Historial de Intentos</h3>
          <div class="intento-item" v-for="intento in misIntentos" :key="intento.id">
            <div class="intento-numero-badge">
              #{{ intento.numero_intento }}
            </div>
            <div class="intento-detalles">
              <div class="intento-estado" :class="intento.estado">
                {{ estadoLabel(intento.estado) }}
              </div>
              <div v-if="intento.estado === 'completado'" class="intento-resultado">
                <span :class="intento.aprobado ? 'aprobado' : 'reprobado'">
                  <Icon :name="intento.aprobado ? 'check-circle' : 'close'" /> {{ capacitacion.sin_calificacion ? 'Completada' : (intento.aprobado ? 'Aprobado' : 'Reprobado') }}
                </span>
                <span v-if="!capacitacion.sin_calificacion" class="puntaje">{{ intento.puntaje_obtenido }}%</span>
              </div>
              <div class="intento-fecha">
                {{ formatearFecha(intento.created_at) }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import Icon from '../components/Icon.vue';
import VideoPlayer from '../components/VideoPlayer.vue';

export default {
  name: 'VerCapacitacion',
  components: {
    Icon,
    VideoPlayer
  },
  props: {
    capacitacionId: {
      type: Number,
      required: true
    },
    idusuario: {
      type: [Number, String],
      required: true
    }
  },
  data() {
    return {
      cargando: true,
      iniciando: false,
      capacitacion: null,
      intentoActual: null,
      misIntentos: [],
      tabActual: 'material',
      // Recursos que ya revisó (se guarda en el navegador por colaborador y capacitación)
      vistos: []
    };
  },
  computed: {
    intentosRestantes() {
      if (!this.capacitacion) return 0;
      if (this.capacitacion.intentos_permitidos === 0) return '∞';
      
      const usados = this.misIntentos.length;
      const restantes = this.capacitacion.intentos_permitidos - usados;
      return Math.max(0, restantes);
    },
    totalRecursos() {
      return this.capacitacion && this.capacitacion.recursos ? this.capacitacion.recursos.length : 0;
    },
    recursosVistos() {
      if (!this.capacitacion || !this.capacitacion.recursos) return 0;
      return this.capacitacion.recursos.filter(r => this.vistos.includes(r.id)).length;
    },
    // Debe revisar todo el material antes de la evaluación (si ya tiene intentos, no se le bloquea)
    materialCompleto() {
      if (this.misIntentos.length > 0 || this.intentoActual) return true;
      return this.recursosVistos >= this.totalRecursos;
    },
    puedeIniciarEvaluacion() {
      if (!this.capacitacion) return false;
      
      // Si tiene intento en progreso, no puede iniciar uno nuevo
      if (this.intentoActual && this.intentoActual.estado === 'en_progreso') return false;
      
      // Si tiene intentos restantes
      return this.intentosRestantes === '∞' || this.intentosRestantes > 0;
    }
  },
  mounted() {
    this.cargarCapacitacion();
  },
  methods: {
    async cargarCapacitacion() {
      this.cargando = true;
      try {
        const response = await this.$http.get(
          `${this.$server_url}capacitaciones_prolipa/usuario/capacitaciones/${this.capacitacionId}`,
          { params: { idusuario: this.idusuario } }
        );
        
        if (response.data.success) {
          const data = response.data.data;
          this.capacitacion = data.capacitacion;
          this.intentoActual = data.tiene_intento_en_progreso ? data.intento_en_progreso : null;
          this.vistos = this.leerVistos();
          
          // Cargar intentos
          await this.cargarIntentos();
        }
      } catch (error) {
        this.$vs.notify({ text: 'Error al cargar la capacitación', color: 'danger', iconPack: 'feather', icon: 'icon-alert-triangle' });
      } finally {
        this.cargando = false;
      }
    },

    async cargarIntentos() {
      try {
        const response = await this.$http.get(
          `${this.$server_url}capacitaciones_prolipa/usuario/mis-intentos`,
          {
            params: {
              idusuario: this.idusuario,
              capacitacion_id: this.capacitacionId
            }
          }
        );
        
        if (response.data.success) {
          this.misIntentos = response.data.data;
        }
      } catch (error) {
      }
    },

    async iniciarEvaluacion() {
      this.iniciando = true;
      try {
        const response = await this.$http.post(
          `${this.$server_url}capacitaciones_prolipa/usuario/capacitaciones/${this.capacitacionId}/iniciar-evaluacion`,
          { idusuario: this.idusuario }
        );
        
        if (response.data.success) {
          const intento = response.data.data.intento;
          this.$emit('iniciar-evaluacion', intento.id);
        }
      } catch (error) {
        const mensaje = (error.response && error.response.data && error.response.data.message) || 'Error al iniciar la evaluación';
        this.$vs.notify({ text: mensaje, color: 'danger', iconPack: 'feather', icon: 'icon-alert-triangle' });
      } finally {
        this.iniciando = false;
      }
    },

    continuarEvaluacion() {
      if (this.intentoActual) {
        this.$emit('iniciar-evaluacion', this.intentoActual.id);
      }
    },

    cambiarTab(tab) {
      this.tabActual = tab;
      // Scroll suave hacia arriba cuando se cambia de tab
      this.$nextTick(() => {
        window.scrollTo({
          top: 0,
          behavior: 'smooth'
        });
      });
    },

    claveVistos() {
      return 'cp_material_' + this.idusuario + '_' + this.capacitacionId;
    },
    leerVistos() {
      try { return JSON.parse(localStorage.getItem(this.claveVistos())) || []; } catch (e) { return []; }
    },
    recursoVisto(id) {
      return this.vistos.includes(id);
    },
    marcarVisto(id) {
      if (this.vistos.includes(id)) return;
      this.vistos = this.vistos.concat(id);
      try { localStorage.setItem(this.claveVistos(), JSON.stringify(this.vistos)); } catch (e) { /* sin localStorage */ }
    },

    tipoRecursoIcon(tipo) {
      const icons = {
        video: 'video',
        pdf: 'pdf',
        documento: 'document',
        enlace: 'link',
        imagen: 'image'
      };
      return icons[tipo] || 'file';
    },

    tipoRecursoLabel(tipo) {
      const labels = {
        video: 'Video',
        pdf: 'Documento PDF',
        documento: 'Documento',
        enlace: 'Enlace Web',
        imagen: 'Imagen'
      };
      return labels[tipo] || 'Recurso';
    },

    estadoLabel(estado) {
      const labels = {
        en_progreso: 'En Progreso',
        completado: 'Completado',
        abandonado: 'Abandonado',
        expirado: 'Expirado'
      };
      return labels[estado] || estado;
    },

    formatearFecha(fecha) {
      if (!fecha) return '';
      const date = new Date(fecha);
      return date.toLocaleString('es-ES', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    }
  }
};
</script>

<style scoped>
.recurso-estado {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-left: 8px;
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 0.8rem;
  font-weight: 600;
}
.recurso-estado.visto {
  background: rgba(16, 185, 129, 0.15);
  color: #10b981;
}
.recurso-estado.pendiente {
  background: rgba(245, 158, 11, 0.15);
  color: #f59e0b;
}
.material-aviso {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin: 0 0 16px;
  color: #f59e0b;
  font-weight: 600;
}
.btn-ir-material {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 24px;
  border: none;
  border-radius: 8px;
  background: #3b82f6;
  color: #fff;
  font-weight: 600;
  cursor: pointer;
}

.ver-capacitacion {
  background-color: var(--cp-superficie);
  min-height: 100vh;
  padding: 24px;
  color: var(--cp-texto);
}

.capacitacion-header {
  margin-bottom: 24px;
}

.btn-volver {
  background: rgba(59, 130, 246, 0.1);
  color: var(--cp-acento);
  border: 1px solid rgba(59, 130, 246, 0.3);
  padding: 10px 20px;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 600;
  transition: all 0.2s;
}

.btn-volver:hover {
  background: rgba(59, 130, 246, 0.2);
}

.loading-container {
  text-align: center;
  padding: 60px 20px;
  color: var(--cp-texto-suave);
  font-size: 1.1rem;
}

.info-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 16px;
}

.info-header h1 {
  margin: 0;
  font-size: 1.5rem;
  color: var(--cp-texto);
  flex: 1;
}

.badge-disponible {
  background-color: rgba(34, 197, 94, 0.2);
  color: var(--cp-verde);
  padding: 8px 16px;
  border-radius: 20px;
  font-size: 0.9rem;
  font-weight: 600;
  white-space: nowrap;
}

.descripcion {
  color: var(--cp-texto-medio);
  font-size: 0.95rem;
  line-height: 1.6;
  margin-bottom: 32px;
}

.intento-actual-card {
  background-color: var(--cp-panel);
  border: 1px solid var(--cp-linea-fuerte);
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 32px;
}

.intento-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.intento-header h3 {
  margin: 0;
  color: var(--cp-texto);
}

.intento-numero {
  color: var(--cp-texto-suave);
  font-size: 0.9rem;
}

.resultado-box {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  border-radius: 8px;
}

.resultado-box.aprobado {
  background-color: rgba(34, 197, 94, 0.1);
  border: 1px solid rgba(34, 197, 94, 0.3);
}

.resultado-box.reprobado {
  background-color: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.3);
}

.resultado-icon {
  font-size: 1.8rem;
}

.resultado-info h4 {
  margin: 0 0 4px 0;
  color: var(--cp-texto);
}

.resultado-info p {
  margin: 0;
  color: var(--cp-texto-medio);
  font-size: 0.95rem;
}

.progress-box {
  background-color: rgba(59, 130, 246, 0.1);
  border: 1px solid rgba(59, 130, 246, 0.3);
  padding: 16px;
  border-radius: 8px;
  text-align: center;
}

.progress-box p {
  margin: 0 0 12px 0;
  color: var(--cp-texto-medio);
}

.btn-continuar {
  background-color: #3b82f6;
  color: white;
  border: none;
  padding: 10px 24px;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
}

.tabs-container {
  display: flex;
  gap: 8px;
  margin-bottom: 24px;
  border-bottom: 2px solid var(--cp-linea-fuerte);
}

.tab-btn {
  background: transparent;
  border: none;
  color: var(--cp-texto-suave);
  padding: 10px 20px;
  font-weight: 600;
  cursor: pointer;
  border-bottom: 3px solid transparent;
  transition: all 0.2s;
}

.tab-btn.active {
  color: #3b82f6;
  border-bottom-color: #3b82f6;
}

.tab-content {
  animation: fadeIn 0.3s ease-in;
}

.recursos-lista {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.recurso-card {
  background-color: var(--cp-panel);
  border: 1px solid var(--cp-linea-fuerte);
  border-radius: 12px;
  padding: 20px;
  transition: all 0.3s;
}

.recurso-card.recurso-video {
  padding: 0;
  overflow: hidden;
}

.recurso-header {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
}

.recurso-card.recurso-video .recurso-header {
  padding-bottom: 16px;
  border-bottom: 1px solid var(--cp-linea-fuerte);
}

.recurso-contenido {
  padding: 0 20px 20px 20px;
  /* Video a un tamaño cómodo: no ocupa todo el ancho en pantallas grandes */
  width: 100%;
  box-sizing: border-box;
  max-width: 880px;
  margin: 0 auto;
}

.recurso-accion {
  display: flex;
  justify-content: flex-end;
  padding: 0 20px 20px 20px;
}

.recurso-card:not(.recurso-video) .recurso-header {
  padding-bottom: 0;
}

.empty-recursos {
  text-align: center;
  padding: 60px 20px;
  color: var(--cp-texto-suave);
}

.empty-recursos p {
  margin-top: 12px;
  font-size: 1.1rem;
}

.recurso-icon {
  font-size: 1.6rem;
  flex-shrink: 0;
}

.recurso-info {
  flex: 1;
}

.recurso-info h4 {
  margin: 0 0 4px 0;
  color: var(--cp-texto);
  font-size: 1rem;
}

.recurso-info p {
  margin: 0 0 8px 0;
  color: var(--cp-texto-suave);
  font-size: 0.9rem;
}

.recurso-tipo {
  display: inline-block;
  background-color: rgba(139, 92, 246, 0.2);
  color: var(--cp-morado);
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 0.8rem;
  font-weight: 600;
}

.btn-ver-recurso {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background-color: #3b82f6;
  color: white;
  text-decoration: none;
  padding: 10px 20px;
  border-radius: 8px;
  font-weight: 600;
  transition: all 0.2s;
  white-space: nowrap;
}

.btn-ver-recurso:hover {
  background-color: #2563eb;
  transform: translateY(-1px);
}

.evaluacion-info {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  margin-bottom: 32px;
}

.info-item {
  background-color: var(--cp-panel);
  padding: 16px;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.info-label {
  color: var(--cp-texto-suave);
  font-size: 0.85rem;
  font-weight: 600;
}

.info-value {
  color: #3b82f6;
  font-size: 1.2rem;
  font-weight: bold;
}

.accion-evaluacion {
  text-align: center;
  padding: 32px;
  background-color: var(--cp-panel);
  border-radius: 12px;
}

.intento-progreso {
  margin-top: 24px;
  padding: 20px;
  background-color: rgba(59, 130, 246, 0.05);
  border: 1px solid rgba(59, 130, 246, 0.3);
  border-radius: 12px;
}

.alert-info {
  background-color: rgba(59, 130, 246, 0.1);
  color: var(--cp-acento);
  padding: 12px;
  border-radius: 8px;
  margin-bottom: 16px;
  font-weight: 600;
}

.progreso-info {
  margin-bottom: 16px;
}

.progreso-info p {
  margin: 0 0 8px 0;
  color: var(--cp-texto-suave);
}

.progreso-barra {
  width: 100%;
  height: 12px;
  background-color: var(--cp-linea);
  border-radius: 6px;
  overflow: hidden;
}

.progreso-fill {
  height: 100%;
  background: linear-gradient(90deg, #3b82f6, #10b981);
  transition: width 0.3s;
  border-radius: 6px;
}

.btn-continuar-eval {
  width: 100%;
  background-color: #10b981;
  color: white;
  border: none;
  padding: 14px 24px;
  border-radius: 10px;
  font-weight: 700;
  font-size: 1rem;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-continuar-eval:hover {
  background-color: #059669;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);
}

.accion-evaluacion {
  text-align: center;
  padding: 32px;
  background-color: var(--cp-panel);
  border-radius: 12px;
}

.btn-iniciar {
  background-color: #22c55e;
  color: white;
  border: none;
  padding: 12px 32px;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.2s;
  margin-bottom: 16px;
}

.btn-iniciar:hover:not(:disabled) {
  background-color: #16a34a;
  transform: translateY(-2px);
}

.btn-iniciar:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.nota-importante {
  color: #f59e0b;
  font-size: 0.9rem;
  max-width: 500px;
  margin: 0 auto;
}

.sin-intentos {
  text-align: center;
  padding: 32px;
  color: var(--cp-texto-suave);
}

.historial-intentos {
  margin-top: 32px;
  padding-top: 32px;
  border-top: 1px solid var(--cp-linea-fuerte);
}

.historial-intentos h3 {
  margin: 0 0 16px 0;
  color: var(--cp-texto);
}

.intento-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  background-color: var(--cp-panel);
  border-radius: 8px;
  margin-bottom: 12px;
}

.intento-numero-badge {
  background-color: #3b82f6;
  color: white;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  flex-shrink: 0;
}

.intento-detalles {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
}

.intento-estado {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 0.85rem;
  font-weight: 600;
}

.intento-estado.completado {
  background-color: rgba(34, 197, 94, 0.2);
  color: var(--cp-verde);
}

.intento-estado.en_progreso {
  background-color: rgba(59, 130, 246, 0.2);
  color: var(--cp-acento);
}

.intento-resultado .aprobado {
  color: var(--cp-verde);
  font-weight: 600;
}

.intento-resultado .reprobado {
  color: var(--cp-rojo);
  font-weight: 600;
}

.intento-resultado .puntaje {
  margin-left: 12px;
  color: #3b82f6;
  font-weight: bold;
  font-size: 1.1rem;
}

.intento-fecha {
  color: #64748b;
  font-size: 0.85rem;
  margin-left: auto;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (max-width: 768px) {
  .info-header {
    flex-direction: column;
  }

  .info-header h1 {
    font-size: 1.5rem;
  }

  .evaluacion-info {
    grid-template-columns: 1fr;
  }

  .intento-detalles {
    flex-direction: column;
    align-items: flex-start;
  }

  .intento-fecha {
    margin-left: 0;
  }
}
</style>
