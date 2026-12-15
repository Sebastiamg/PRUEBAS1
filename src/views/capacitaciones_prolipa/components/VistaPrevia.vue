<template>
  <div class="vista-previa" ref="modalContainer" v-scroll-top>
    <div class="modal-inner">
      <div class="preview-header">
        <h2><Icon name="eye" /> Vista Previa de la Capacitación</h2>
        <div class="header-acciones">
          <button @click="verCertificado" class="btn-certificado" :disabled="cargando">
            <Icon name="certificate" /> Ver certificado
          </button>
          <button @click="cerrarModal" class="btn-cerrar">
            <Icon name="close" /> Cerrar
          </button>
        </div>
      </div>

    <div v-if="cargando" class="loading">
      <div class="spinner"></div>
      <p>Cargando vista previa...</p>
    </div>

    <div v-else-if="capacitacion" class="preview-content">
      <!-- Información General -->
      <div class="preview-section">
        <div class="section-header">
          <h3>📋 Información General</h3>
        </div>
        <div class="info-grid">
          <div class="info-item">
            <span class="info-label">Tema:</span>
            <span class="info-value">{{ capacitacion.tema }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">Estado:</span>
            <span class="badge-estado" :class="'badge-' + capacitacion.estado">
              {{ capacitacion.estado }}
            </span>
          </div>
          <div class="info-item">
            <span class="info-label">Puntaje Mínimo:</span>
            <span class="info-value">{{ capacitacion.sin_calificacion ? 'Sin calificación' : capacitacion.puntaje_minimo_aprobacion + '%' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">Intentos Permitidos:</span>
            <span class="info-value">{{ capacitacion.intentos_permitidos || 'Ilimitados' }}</span>
          </div>
        </div>
        <p class="descripcion">{{ capacitacion.descripcion }}</p>
      </div>

      <!-- Navegación por Tabs -->
      <div class="tabs-navigation">
        <button 
          @click="cambiarTab('material')" 
          class="tab-btn"
          :class="{ active: tabActual === 'material' }"
        >
          <Icon name="book" /> Material de Apoyo
          <span class="tab-count">({{ capacitacion.recursos ? capacitacion.recursos.length : 0 }})</span>
        </button>
        <button 
          @click="cambiarTab('evaluacion')" 
          class="tab-btn"
          :class="{ active: tabActual === 'evaluacion' }"
        >
          <Icon name="question" /> Evaluación
          <span class="tab-count">({{ capacitacion.preguntas ? capacitacion.preguntas.length : 0 }})</span>
        </button>
        <button
          @click="cambiarTab('probar')"
          class="tab-btn tab-probar"
          :class="{ active: tabActual === 'probar' }"
        >
          <Icon name="play" /> Probar como colaborador
        </button>
      </div>

      <!-- TAB: Probar como colaborador (simulación: no guarda nada) -->
      <div v-if="tabActual === 'probar'" class="tab-content animate-fade-in">
        <div class="preview-section probar">
          <div class="probar-aviso">
            <Icon name="info" /> Simulación: así recorre la capacitación el colaborador. No se guarda nada ni cuenta como intento.
          </div>

          <!-- Paso 1: material -->
          <div v-if="prueba.paso === 'material'">
            <h3><Icon name="book" /> Material de estudio</h3>
            <div v-for="(recurso, index) in (capacitacion.recursos || [])" :key="'pr' + (recurso.id || index)" class="recurso-preview">
              <div class="recurso-header">
                <div class="recurso-numero">#{{ index + 1 }}</div>
                <div class="recurso-info">
                  <h4>{{ recurso.nombre_recurso }}</h4>
                  <p v-if="recurso.descripcion" class="recurso-desc">{{ recurso.descripcion }}</p>
                </div>
              </div>
              <div v-if="recurso.tipo_recurso === 'video'" class="recurso-contenido">
                <VideoPlayer :url="recurso.url_recurso" />
              </div>
              <div v-else class="recurso-link">
                <a :href="recurso.url_recurso" target="_blank" class="btn-ver">
                  <Icon name="external-link" /> Ver Recurso
                </a>
              </div>
            </div>
            <div class="probar-acciones">
              <button class="btn-probar" :disabled="!preguntasPrueba.length" @click="iniciarPrueba">
                <Icon name="play" /> Iniciar evaluación
              </button>
            </div>
          </div>

          <!-- Paso 2: evaluación, una pregunta a la vez -->
          <div v-else-if="prueba.paso === 'evaluacion' && preguntaActual" class="probar-evaluacion">
            <div class="probar-progreso">
              Pregunta {{ prueba.indice + 1 }} de {{ preguntasPrueba.length }}
              <div class="probar-barra"><div :style="{ width: ((prueba.indice + 1) / preguntasPrueba.length * 100) + '%' }"></div></div>
            </div>
            <p class="probar-enunciado">{{ preguntaActual.enunciado }}</p>
            <div v-if="preguntaActual.imagen_url" class="pregunta-imagen">
              <img :src="preguntaActual.imagen_url" alt="Imagen de apoyo" />
            </div>

            <textarea
              v-if="preguntaActual.tipo_pregunta === 'abierta'"
              v-model="prueba.respuestas[preguntaActual.id]"
              :key="'pt' + preguntaActual.id"
              class="probar-textarea"
              rows="4"
              maxlength="3000"
              placeholder="Escribe tu respuesta..."
            ></textarea>
            <div v-else :key="'pq' + preguntaActual.id" class="probar-opciones">
              <p v-if="preguntaActual.tipo_pregunta === 'multiple'" class="probar-ayuda">Puedes marcar varias opciones.</p>
              <label
                v-for="opcion in preguntaActual.opciones"
                :key="'po' + opcion.id"
                class="probar-opcion"
                :class="{ marcada: estaMarcada(opcion.id) }"
              >
                <input
                  :type="preguntaActual.tipo_pregunta === 'multiple' ? 'checkbox' : 'radio'"
                  :name="'probar-' + preguntaActual.id"
                  :checked="estaMarcada(opcion.id)"
                  @change="marcar(opcion.id)"
                />
                <span>{{ opcion.texto_opcion }}</span>
              </label>
            </div>

            <div class="probar-acciones">
              <button class="btn-probar secundario" :disabled="prueba.indice === 0" @click="prueba.indice--">
                <Icon name="arrow-left" /> Anterior
              </button>
              <button v-if="prueba.indice < preguntasPrueba.length - 1" class="btn-probar" @click="prueba.indice++">
                Siguiente <Icon name="arrow-right" />
              </button>
              <button v-else class="btn-probar" @click="finalizarPrueba">
                <Icon name="check" /> Finalizar evaluación
              </button>
            </div>
          </div>

          <!-- Paso 3: resultado -->
          <div v-else-if="prueba.paso === 'resultado'" class="probar-resultado" :class="resultadoPrueba.aprobado ? 'ok' : 'mal'">
            <h3 v-if="capacitacion.sin_calificacion">¡Gracias! Tus respuestas se registraron</h3>
            <template v-else>
              <h3>{{ resultadoPrueba.aprobado ? '¡Felicitaciones! Has aprobado' : 'No aprobaste esta vez' }}</h3>
              <p class="probar-puntaje">{{ resultadoPrueba.puntaje }}%</p>
              <p>Puntaje mínimo: {{ capacitacion.puntaje_minimo_aprobacion }}% · {{ resultadoPrueba.correctas }} de {{ resultadoPrueba.calificables }} correctas</p>
            </template>
            <p v-if="resultadoPrueba.sinResponder" class="probar-ayuda">Quedaron {{ resultadoPrueba.sinResponder }} pregunta(s) sin responder (el colaborador no puede finalizar así).</p>
            <div class="probar-acciones">
              <button v-if="resultadoPrueba.aprobado" class="btn-probar" @click="verCertificado">
                <Icon name="certificate" /> Ver certificado
              </button>
              <button class="btn-probar secundario" @click="reiniciarPrueba">
                <Icon name="refresh" /> Volver a probar
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB: Material de Apoyo -->
      <div v-if="tabActual === 'material'" class="tab-content animate-fade-in">
        <div class="preview-section">
          <h3><Icon name="book" /> Material de Apoyo</h3>
          
          <div v-if="capacitacion.recursos && capacitacion.recursos.length > 0" class="recursos-lista">
            <div v-for="(recurso, index) in capacitacion.recursos" :key="recurso.id || index" class="recurso-preview" :class="{ 'recurso-video': recurso.tipo_recurso === 'video' }">
              <div class="recurso-header">
                <div class="recurso-numero">#{{ index + 1 }}</div>
                <div class="recurso-info">
                  <h4>{{ recurso.nombre_recurso }}</h4>
                  <span class="recurso-tipo">{{ tipoRecursoLabel(recurso.tipo_recurso) }}</span>
                  <p v-if="recurso.descripcion" class="recurso-desc">{{ recurso.descripcion }}</p>
                </div>
              </div>

              <!-- Reproductor de Video -->
              <div v-if="recurso.tipo_recurso === 'video'" class="recurso-contenido">
                <VideoPlayer :url="recurso.url_recurso" />
              </div>

              <!-- Enlace para otros recursos -->
              <div v-else class="recurso-link">
                <a :href="recurso.url_recurso" target="_blank" class="btn-ver">
                  <Icon name="external-link" /> Ver Recurso
                </a>
              </div>
            </div>
          </div>

          <div v-else class="empty-state">
            <Icon name="alert" size="3rem" color="#94a3b8" />
            <p>No hay material de apoyo configurado</p>
          </div>
        </div>
      </div>

      <!-- TAB: Evaluación -->
      <div v-if="tabActual === 'evaluacion'" class="tab-content animate-fade-in">
        <div class="preview-section">
          <h3><Icon name="question" /> Banco de Preguntas</h3>
          
          <div v-if="capacitacion.preguntas && capacitacion.preguntas.length > 0" class="preguntas-lista">
            <div v-for="(pregunta, pIndex) in capacitacion.preguntas" :key="pregunta.id || pIndex" class="pregunta-preview">
              <div class="pregunta-header">
                <span class="pregunta-numero">Pregunta {{ pIndex + 1 }}</span>
                <span class="pregunta-tipo" :class="'tipo-' + pregunta.tipo_pregunta">
                  {{ tipoPreguntaLabel(pregunta.tipo_pregunta) }}
                </span>
              </div>
              
              <div class="pregunta-enunciado">
                <p>{{ pregunta.enunciado }}</p>
                
                <!-- Imagen de apoyo si existe -->
                <div v-if="pregunta.imagen_url" class="pregunta-imagen">
                  <img :src="pregunta.imagen_url" alt="Imagen de apoyo" @error="imagenError($event, pIndex)" />
                </div>
              </div>

              <p v-if="pregunta.tipo_pregunta === 'abierta'" class="nota-abierta">
                El colaborador escribe su respuesta; no se califica.
              </p>
              <div v-else class="pregunta-opciones">
                <div v-for="(opcion, oIndex) in pregunta.opciones" :key="opcion.id || oIndex" class="opcion-item" :class="{ correcta: opcion.es_correcta && !capacitacion.sin_calificacion }">
                  <div class="opcion-indicador">
                    <Icon v-if="pregunta.tipo_pregunta === 'multiple'" :name="opcion.es_correcta && !capacitacion.sin_calificacion ? 'check-square' : 'square'" />
                    <Icon v-else :name="opcion.es_correcta && !capacitacion.sin_calificacion ? 'check-circle' : 'circle'" />
                  </div>
                  <span class="opcion-texto">{{ opcion.texto_opcion }}</span>
                  <span v-if="opcion.es_correcta && !capacitacion.sin_calificacion" class="badge-correcta">
                    <Icon name="check" /> Correcta
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div v-else class="empty-state">
            <Icon name="alert" size="3rem" color="#94a3b8" />
            <p>No hay preguntas configuradas para la evaluación</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
</template>

<script>
import Icon from './Icon.vue';
import VideoPlayer from './VideoPlayer.vue';

export default {
  name: 'VistaPrevia',
  components: {
    Icon,
    VideoPlayer
  },
  directives: {
    scrollTop: {
      inserted(el) {
        // Forzar scroll apenas se inserta el elemento
        el.scrollTop = 0;
        el.scrollTo(0, 0);
      }
    }
  },
  props: {
    capacitacionId: {
      type: Number,
      required: true
    }
  },
  data() {
    return {
      cargando: true,
      capacitacion: null,
      tabActual: 'material',
      // Simulación "Probar como colaborador" (solo en memoria)
      prueba: { paso: 'material', indice: 0, respuestas: {} }
    };
  },
  mounted() {
    // Se muda al body: dentro del panel admin algún contenedor rompe el position: fixed
    // y la vista quedaba encerrada en la tarjeta, sin ocupar la pantalla ni dejar scrollear
    document.body.appendChild(this.$el);

    // Bloquear scroll del body
    document.body.style.overflow = 'hidden';
    
    // Forzar scroll a 0 en el siguiente frame de animación
    requestAnimationFrame(() => {
      if (this.$refs.modalContainer) {
        this.$refs.modalContainer.scrollTop = 0;
      }
    });
    
    // Cargar datos
    this.cargarCapacitacion();
  },
  beforeDestroy() {
    // Restaurar scroll del body al cerrar
    document.body.style.overflow = '';
    if (this.$el && this.$el.parentNode) {
      this.$el.parentNode.removeChild(this.$el);
    }
  },
  computed: {
    preguntasPrueba() {
      return ((this.capacitacion && this.capacitacion.preguntas) || []).filter(p => p.activa !== false && p.activa !== 0);
    },
    preguntaActual() {
      return this.preguntasPrueba[this.prueba.indice] || null;
    },
    // Misma regla que el back: abiertas no cuentan; sin calificación siempre aprueba
    resultadoPrueba() {
      const r = this.prueba.respuestas;
      let correctas = 0, calificables = 0, sinResponder = 0;
      this.preguntasPrueba.forEach(p => {
        const resp = r[p.id];
        const vacia = p.tipo_pregunta === 'multiple' ? !(resp && resp.length) : !(resp || resp === 0) || (typeof resp === 'string' && !resp.trim());
        if (vacia) sinResponder++;
        if (p.tipo_pregunta === 'abierta') return;
        calificables++;
        const buenas = (p.opciones || []).filter(o => o.es_correcta).map(o => o.id).sort();
        if (p.tipo_pregunta === 'multiple') {
          const marcadas = (resp || []).slice().sort();
          if (buenas.length && buenas.join(',') === marcadas.join(',')) correctas++;
        } else if (buenas.includes(resp)) {
          correctas++;
        }
      });
      const sinCal = !!(this.capacitacion && this.capacitacion.sin_calificacion);
      const puntaje = sinCal ? 100 : (calificables ? Math.round(correctas / calificables * 10000) / 100 : 100);
      const minimo = Number(this.capacitacion ? this.capacitacion.puntaje_minimo_aprobacion : 0) || 0;
      return { correctas, calificables, sinResponder, puntaje, aprobado: sinCal || puntaje >= minimo };
    }
  },
  methods: {
    iniciarPrueba() {
      this.prueba = { paso: 'evaluacion', indice: 0, respuestas: {} };
      this.subirScroll();
    },
    estaMarcada(opcionId) {
      const resp = this.prueba.respuestas[this.preguntaActual.id];
      return this.preguntaActual.tipo_pregunta === 'multiple' ? (resp || []).includes(opcionId) : resp === opcionId;
    },
    marcar(opcionId) {
      const id = this.preguntaActual.id;
      if (this.preguntaActual.tipo_pregunta === 'multiple') {
        const actual = (this.prueba.respuestas[id] || []).slice();
        const i = actual.indexOf(opcionId);
        if (i >= 0) actual.splice(i, 1); else actual.push(opcionId);
        this.$set(this.prueba.respuestas, id, actual);
      } else {
        this.$set(this.prueba.respuestas, id, opcionId);
      }
    },
    finalizarPrueba() {
      this.prueba.paso = 'resultado';
      this.subirScroll();
    },
    reiniciarPrueba() {
      this.prueba = { paso: 'material', indice: 0, respuestas: {} };
      this.subirScroll();
    },
    subirScroll() {
      this.$nextTick(() => {
        if (this.$refs.modalContainer) this.$refs.modalContainer.scrollTo({ top: 0, behavior: 'smooth' });
      });
    },

    async cargarCapacitacion() {
      this.cargando = true;
      
      try {
        const response = await this.$http.get(
          `${this.$server_url}capacitaciones_prolipa/admin/capacitaciones/${this.capacitacionId}`
        );
        
        if (response.data.success) {
          this.capacitacion = response.data.data;
        }
      } catch (error) {
        this.$emit('show-toast', { mensaje: 'Error al cargar la vista previa', tipo: 'error' });
      } finally {
        this.cargando = false;
      }
    },

    tipoRecursoLabel(tipo) {
      const labels = {
        video: '🎥 Video',
        pdf: '📄 PDF',
        documento: '📝 Documento',
        enlace: '🔗 Enlace',
        imagen: '🖼️ Imagen'
      };
      return labels[tipo] || '📎 Recurso';
    },

    tipoPreguntaLabel(tipo) {
      const labels = {
        simple: 'Selección Simple',
        multiple: 'Selección Múltiple',
        vf: 'Verdadero/Falso',
        abierta: 'Respuesta abierta'
      };
      return labels[tipo] || tipo;
    },

    imagenError(event, pIndex) {
      event.target.style.display = 'none';
    },

    cambiarTab(tab) {
      this.tabActual = tab;
      // Scroll suave hacia arriba del modal cuando se cambia de tab
      this.$nextTick(() => {
        if (this.$refs.modalContainer) {
          this.$refs.modalContainer.scrollTo({
            top: 0,
            behavior: 'smooth'
          });
        }
      });
    },

    // Certificado de ejemplo (estándar o personalizado, según el formato elegido) en otra pestaña
    verCertificado() {
      window.open(
        `${this.$server_url}capacitaciones_prolipa/admin/capacitaciones/${this.capacitacionId}/certificado-ejemplo`,
        '_blank'
      );
    },

    cerrarModal() {
      this.$emit('cerrar');
    }
  }
};
</script>

<style scoped>
.vista-previa {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(11, 15, 25, 0.95);
  /* Encima del menú lateral y la barra superior de la plataforma (llegan a ~52000) */
  z-index: 100000;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 0;
  margin: 0;
  display: block;
}

.modal-inner {
  width: 100%;
  max-width: 1400px;
  padding: 24px;
  margin: 0 auto;
  min-height: 100vh;
  position: relative;
  box-sizing: border-box;
}

.preview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 2px solid rgba(255, 255, 255, 0.1);
}

.preview-header h2 {
  color: #60a5fa;
  margin: 0;
  font-size: 1.75rem;
}

.btn-cerrar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background-color: rgba(239, 68, 68, 0.1);
  color: #ef4444;
  border: 1px solid rgba(239, 68, 68, 0.3);
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.header-acciones {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.btn-certificado {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background-color: rgba(96, 165, 250, 0.12);
  color: #60a5fa;
  border: 1px solid rgba(96, 165, 250, 0.35);
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-certificado:hover {
  background-color: rgba(96, 165, 250, 0.22);
}

.nota-abierta {
  margin: 8px 0 0;
  padding: 10px 14px;
  border: 1px dashed rgba(148, 163, 184, 0.4);
  border-radius: 8px;
  color: #94a3b8;
  font-style: italic;
}

.btn-cerrar:hover {
  background-color: rgba(239, 68, 68, 0.2);
}

.loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80px 20px;
  color: #94a3b8;
}

.spinner {
  width: 50px;
  height: 50px;
  border: 4px solid rgba(59, 130, 246, 0.1);
  border-top-color: #3b82f6;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 16px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.preview-content {
  /* Eliminado max-width ya que está en modal-inner */
}

.preview-section {
  background-color: rgba(15, 23, 42, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  padding: 24px;
  margin-bottom: 24px;
}

.section-header h3 {
  color: #ffffff;
  margin: 0 0 16px 0;
  font-size: 1.25rem;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  margin-bottom: 16px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.info-label {
  font-size: 0.85rem;
  color: #94a3b8;
  font-weight: 600;
}

.info-value {
  font-size: 1.1rem;
  color: #60a5fa;
  font-weight: 600;
}

.badge-estado {
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: capitalize;
  display: inline-block;
  width: fit-content;
}

.badge-activa {
  background-color: rgba(59, 130, 246, 0.2);
  color: #60a5fa;
}

.badge-inactiva {
  background-color: rgba(239, 68, 68, 0.2);
  color: #ef4444;
}

.badge-borrador {
  background-color: rgba(148, 163, 184, 0.2);
  color: #94a3b8;
}

.descripcion {
  color: #cbd5e1;
  font-size: 1rem;
  line-height: 1.6;
  margin: 16px 0 0 0;
  padding-top: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.05);
}

/* Tabs */
.tabs-navigation {
  display: flex;
  gap: 8px;
  margin-bottom: 24px;
  border-bottom: 2px solid rgba(255, 255, 255, 0.05);
}

.tab-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  background: transparent;
  border: none;
  color: #94a3b8;
  font-weight: 600;
  font-size: 0.95rem;
  cursor: pointer;
  border-bottom: 3px solid transparent;
  transition: all 0.2s;
}

.tab-btn:hover {
  color: #ffffff;
}

.tab-btn.active {
  color: #60a5fa;
  border-bottom-color: #3b82f6;
}

.tab-probar.active,
.tab-probar:hover {
  color: #34d399;
}

.probar-aviso {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 20px;
  padding: 10px 14px;
  border-radius: 8px;
  background: rgba(52, 211, 153, 0.1);
  border: 1px solid rgba(52, 211, 153, 0.3);
  color: #6ee7b7;
  font-size: 0.9rem;
}

.probar-acciones {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 20px;
  flex-wrap: wrap;
}

.btn-probar {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  border: none;
  border-radius: 8px;
  background: #2563eb;
  color: #fff;
  font-weight: 600;
  cursor: pointer;
}

.btn-probar.secundario {
  background: transparent;
  border: 1px solid rgba(148, 163, 184, 0.4);
  color: #cbd5e1;
}

.btn-probar:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.probar-progreso {
  color: #94a3b8;
  font-size: 0.9rem;
  margin-bottom: 16px;
}

.probar-barra {
  height: 6px;
  margin-top: 6px;
  border-radius: 3px;
  background: rgba(148, 163, 184, 0.2);
  overflow: hidden;
}

.probar-barra div {
  height: 100%;
  background: #3b82f6;
  transition: width 0.3s;
}

.probar-enunciado {
  color: #f1f5f9;
  font-size: 1.15rem;
  font-weight: 600;
  line-height: 1.5;
  margin: 0 0 16px;
}

.probar-opciones {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.probar-opcion {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 10px;
  border: 1px solid rgba(148, 163, 184, 0.25);
  background: rgba(255, 255, 255, 0.03);
  color: #e2e8f0;
  cursor: pointer;
}

.probar-opcion.marcada {
  border-color: #3b82f6;
  background: rgba(59, 130, 246, 0.15);
}

.probar-textarea {
  width: 100%;
  box-sizing: border-box;
  padding: 12px;
  border-radius: 10px;
  border: 1px solid rgba(148, 163, 184, 0.3);
  background: rgba(255, 255, 255, 0.04);
  color: #f1f5f9;
  font: inherit;
  resize: vertical;
}

.probar-ayuda {
  color: #94a3b8;
  font-size: 0.85rem;
  margin: 0 0 6px;
}

.probar-resultado {
  text-align: center;
  padding: 24px;
  border-radius: 12px;
  color: #e2e8f0;
}

.probar-resultado.ok {
  border: 1px solid rgba(16, 185, 129, 0.4);
  background: rgba(16, 185, 129, 0.08);
}

.probar-resultado.mal {
  border: 1px solid rgba(239, 68, 68, 0.4);
  background: rgba(239, 68, 68, 0.08);
}

.probar-resultado h3 {
  color: #f1f5f9;
}

.probar-puntaje {
  font-size: 2.5rem;
  font-weight: 800;
  margin: 8px 0;
}

.probar-resultado .probar-acciones {
  justify-content: center;
}

.tab-count {
  background-color: rgba(59, 130, 246, 0.2);
  color: #60a5fa;
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 0.8rem;
}

.tab-content {
  animation: fadeIn 0.3s ease-out;
}

/* Recursos */
.recursos-lista {
  display: flex;
  flex-direction: column;
  gap: 20px;
  overflow: visible;
}

.recurso-preview {
  background-color: rgba(30, 41, 59, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  overflow: hidden;
}

.recurso-preview.recurso-video {
  padding-bottom: 0;
}

.recurso-header {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 20px;
}

.recurso-numero {
  width: 40px;
  height: 40px;
  background: linear-gradient(135deg, #3b82f6, #1d4ed8);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  color: white;
  flex-shrink: 0;
}

.recurso-info {
  flex: 1;
}

.recurso-info h4 {
  margin: 0 0 8px 0;
  color: #ffffff;
  font-size: 1.1rem;
}

.recurso-tipo {
  display: inline-block;
  background-color: rgba(139, 92, 246, 0.2);
  color: #a78bfa;
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 0.8rem;
  font-weight: 600;
}

.recurso-desc {
  color: #94a3b8;
  margin: 8px 0 0 0;
  font-size: 0.9rem;
}

.recurso-contenido {
  padding: 0 20px 20px 20px;
}

.recurso-link {
  padding: 0 20px 20px 20px;
  display: flex;
  justify-content: flex-end;
}

.btn-ver {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background-color: #3b82f6;
  color: white;
  text-decoration: none;
  border-radius: 8px;
  font-weight: 600;
  transition: all 0.2s;
}

.btn-ver:hover {
  background-color: #2563eb;
  transform: translateY(-1px);
}

/* Preguntas */
.preguntas-lista {
  display: flex;
  flex-direction: column;
  gap: 20px;
  overflow: visible;
}

.pregunta-preview {
  background-color: rgba(30, 41, 59, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  padding: 20px;
  border-left: 4px solid #3b82f6;
}

.pregunta-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.pregunta-numero {
  font-weight: 700;
  color: #60a5fa;
  font-size: 1rem;
}

.pregunta-tipo {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 0.8rem;
  font-weight: 600;
}

.pregunta-tipo.tipo-simple {
  background-color: rgba(59, 130, 246, 0.2);
  color: #60a5fa;
}

.pregunta-tipo.tipo-multiple {
  background-color: rgba(139, 92, 246, 0.2);
  color: #a78bfa;
}

.pregunta-tipo.tipo-vf {
  background-color: rgba(251, 191, 36, 0.2);
  color: #fbbf24;
}

.pregunta-enunciado {
  margin-bottom: 16px;
}

.pregunta-enunciado p {
  color: #ffffff;
  font-size: 1.05rem;
  line-height: 1.6;
  margin: 0 0 12px 0;
}

.pregunta-imagen {
  margin-top: 12px;
  padding: 12px;
  background-color: rgba(15, 23, 42, 0.5);
  border-radius: 8px;
  text-align: center;
}

.pregunta-imagen img {
  max-width: 100%;
  max-height: 300px;
  border-radius: 6px;
  object-fit: contain;
}

.pregunta-opciones {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.opcion-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background-color: rgba(15, 23, 42, 0.4);
  border: 2px solid rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  transition: all 0.2s;
}

.opcion-item.correcta {
  background-color: rgba(59, 130, 246, 0.1);
  border-color: rgba(59, 130, 246, 0.3);
}

.opcion-indicador {
  color: #94a3b8;
  font-size: 1.2rem;
  flex-shrink: 0;
}

.opcion-item.correcta .opcion-indicador {
  color: #60a5fa;
}

.opcion-texto {
  flex: 1;
  color: #cbd5e1;
  font-size: 0.95rem;
}

.opcion-item.correcta .opcion-texto {
  color: #ffffff;
  font-weight: 600;
}

.badge-correcta {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  background-color: rgba(59, 130, 246, 0.2);
  color: #60a5fa;
  border-radius: 12px;
  font-size: 0.75rem;
  font-weight: 600;
}

/* Empty State */
.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: #94a3b8;
}

.empty-state p {
  margin-top: 12px;
  font-size: 1.1rem;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-fade-in {
  animation: fadeIn 0.3s ease-out;
}

/* Responsive */
@media (max-width: 768px) {
  .vista-previa {
    padding: 16px;
  }

  .preview-header {
    flex-direction: column;
    gap: 16px;
    align-items: flex-start;
  }

  .info-grid {
    grid-template-columns: 1fr;
  }

  .tabs-navigation {
    overflow-x: auto;
  }
}
</style>
