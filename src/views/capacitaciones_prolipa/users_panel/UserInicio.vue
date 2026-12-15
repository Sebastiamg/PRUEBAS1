<template>
  <div class="user-inicio">
    <div class="ini-encabezado">
      <h2>Hola, {{ primerNombre }}</h2>
      <p>Aquí ves lo que tienes pendiente en tus capacitaciones y encuestas.</p>
    </div>

    <div v-if="cargando" class="ini-cargando">
      <div class="spinner"></div>
      <p>Revisando tus pendientes...</p>
    </div>

    <template v-else>
      <!-- Estado general -->
      <div class="ini-estado" :class="totalPendientes ? 'con-pendientes' : 'al-dia'">
        <Icon :name="totalPendientes ? 'warning' : 'check-circle'" size="1.6rem" :color="totalPendientes ? '#f59e0b' : '#10b981'" />
        <div>
          <h3 v-if="totalPendientes">Tienes {{ totalPendientes }} {{ totalPendientes === 1 ? 'pendiente' : 'pendientes' }}</h3>
          <h3 v-else>¡Estás al día!</h3>
          <p v-if="totalPendientes">Complétalos desde la lista de abajo.</p>
          <p v-else>No tienes capacitaciones ni encuestas por completar en este momento.</p>
        </div>
      </div>

      <!-- Pendientes -->
      <div v-if="totalPendientes" class="ini-bloque">
        <h4 class="ini-titulo">Lo que tienes pendiente</h4>
        <div class="ini-lista">
          <div v-for="enc in pendientes.encuestas" :key="'e' + enc.id" class="ini-item">
            <div class="ini-item-icono encuesta"><Icon name="quiz" size="1.2rem" color="#a78bfa" /></div>
            <div class="ini-item-info">
              <span class="ini-tipo">Encuesta</span>
              <h5>{{ enc.tema }}</h5>
              <p>
                {{ enc.total_preguntas }} preguntas
                <template v-if="enc.fecha_fin"> · Disponible hasta {{ fechaHora(enc.fecha_fin) }}</template>
                <span v-if="vencePronto(enc.fecha_fin)" class="ini-urgente">Vence pronto</span>
              </p>
            </div>
            <button type="button" class="ini-boton" @click="$emit('responder-encuesta', enc)">
              <Icon name="pencil" color="#fff" /> Responder
            </button>
          </div>

          <div v-for="cap in pendientes.enProgreso" :key="'p' + cap.id" class="ini-item">
            <div class="ini-item-icono progreso"><Icon name="hourglass" size="1.2rem" color="#fb923c" /></div>
            <div class="ini-item-info">
              <span class="ini-tipo">Evaluación sin terminar</span>
              <h5>{{ cap.tema }}</h5>
              <p>
                Llevas {{ progreso(cap) }}%
                <template v-if="cap.fecha_fin"> · Hasta {{ fechaHora(cap.fecha_fin) }}</template>
                <span v-if="vencePronto(cap.fecha_fin)" class="ini-urgente">Vence pronto</span>
              </p>
            </div>
            <button type="button" class="ini-boton" @click="$emit('continuar-evaluacion', cap)">
              <Icon name="play" color="#fff" /> Continuar
            </button>
          </div>

          <div v-for="cap in pendientes.porIniciar" :key="'i' + cap.id" class="ini-item">
            <div class="ini-item-icono capacitacion"><Icon name="book" size="1.2rem" color="#60a5fa" /></div>
            <div class="ini-item-info">
              <span class="ini-tipo">Capacitación</span>
              <h5>{{ cap.tema }}</h5>
              <p>
                {{ cap.recursos_count }} recursos · {{ cap.preguntas_count }} preguntas
                <template v-if="cap.fecha_fin"> · Hasta {{ fechaHora(cap.fecha_fin) }}</template>
                <span v-if="vencePronto(cap.fecha_fin)" class="ini-urgente">Vence pronto</span>
              </p>
            </div>
            <button type="button" class="ini-boton" @click="$emit('ver-detalles', cap)">
              <Icon name="rocket" color="#fff" /> Empezar
            </button>
          </div>
        </div>
      </div>

      <!-- Próximamente -->
      <div v-if="pendientes.proximas.length" class="ini-bloque">
        <h4 class="ini-titulo">Próximamente</h4>
        <div class="ini-lista">
          <div v-for="cap in pendientes.proximas" :key="'x' + cap.id" class="ini-item tenue">
            <div class="ini-item-icono"><Icon name="calendar" size="1.2rem" color="#94a3b8" /></div>
            <div class="ini-item-info">
              <span class="ini-tipo">Capacitación</span>
              <h5>{{ cap.tema }}</h5>
              <p>Se habilita el {{ fechaHora(cap.fecha_inicio) }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Resumen -->
      <div class="ini-bloque">
        <h4 class="ini-titulo">Tu resumen</h4>
        <div class="ini-cifras">
          <button type="button" class="ini-cifra" @click="$emit('ir-a', 'capacitaciones')">
            <Icon name="graduation" size="1.3rem" color="#10b981" />
            <strong>{{ completadas }}</strong>
            <span>Capacitaciones aprobadas</span>
          </button>
          <button type="button" class="ini-cifra" @click="$emit('ir-a', 'capacitaciones')">
            <Icon name="hourglass" size="1.3rem" color="#fb923c" />
            <strong>{{ pendientes.enProgreso.length }}</strong>
            <span>En progreso</span>
          </button>
          <button type="button" class="ini-cifra" @click="$emit('ir-a', 'encuestas')">
            <Icon name="quiz" size="1.3rem" color="#a78bfa" />
            <strong>{{ encuestasRespondidas }}</strong>
            <span>Encuestas respondidas</span>
          </button>
          <button type="button" class="ini-cifra" @click="$emit('ir-a', 'certificados')">
            <Icon name="certificate" size="1.3rem" color="#60a5fa" />
            <strong>{{ certificados }}</strong>
            <span>Certificados</span>
          </button>
        </div>
      </div>
    </template>
  </div>
</template>

<script>
import Icon from '../components/Icon.vue';

const TRES_DIAS = 3 * 24 * 60 * 60 * 1000;

export default {
  name: 'UserInicio',
  components: { Icon },
  props: {
    colaborador: { type: Object, required: true },
    capacitaciones: { type: Array, default: () => [] },
    encuestas: { type: Array, default: () => [] },
    certificados: { type: Number, default: 0 },
    pendientes: { type: Object, required: true },
    cargando: { type: Boolean, default: false }
  },
  computed: {
    primerNombre() {
      const nombres = (this.colaborador.nombres || '').trim();
      return nombres.split(' ')[0] || nombres;
    },
    totalPendientes() {
      return this.pendientes.encuestas.length + this.pendientes.enProgreso.length + this.pendientes.porIniciar.length;
    },
    completadas() {
      return this.capacitaciones.filter(c => c.ya_aprobo).length;
    },
    encuestasRespondidas() {
      return this.encuestas.filter(e => e.ya_respondida).length;
    }
  },
  methods: {
    progreso(cap) {
      return (cap.intento_en_progreso && cap.intento_en_progreso.porcentaje_progreso) || 0;
    },
    vencePronto(fecha) {
      if (!fecha) return false;
      const falta = new Date(fecha) - new Date();
      return falta > 0 && falta <= TRES_DIAS;
    },
    fechaHora(fecha) {
      if (!fecha) return '';
      return new Date(fecha).toLocaleDateString('es-ES', {
        year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
      });
    }
  }
};
</script>

<style scoped>
.user-inicio { width: 100%; max-width: 1100px; }

.ini-encabezado { margin-bottom: 20px; }
.ini-encabezado h2 { margin: 0 0 4px 0; font-size: 1.8rem; color: var(--cp-acento); }
.ini-encabezado p { margin: 0; color: var(--cp-texto-suave); font-size: 0.95rem; }

.ini-cargando { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 60px 0; color: var(--cp-texto-suave); }
.spinner { width: 40px; height: 40px; border: 3px solid rgba(96, 165, 250, 0.2); border-top-color: #60a5fa; border-radius: 50%; animation: girar 0.8s linear infinite; }
@keyframes girar { to { transform: rotate(360deg); } }

.ini-estado { display: flex; align-items: center; gap: 16px; padding: 18px 20px; border-radius: 14px; margin-bottom: 28px; border: 1px solid; }
.ini-estado.con-pendientes { background: rgba(245, 158, 11, 0.08); border-color: rgba(245, 158, 11, 0.35); }
.ini-estado.al-dia { background: rgba(16, 185, 129, 0.08); border-color: rgba(16, 185, 129, 0.35); }
.ini-estado h3 { margin: 0 0 2px 0; font-size: 1.15rem; color: var(--cp-texto); }
.ini-estado p { margin: 0; color: var(--cp-texto-suave); font-size: 0.9rem; }

.ini-bloque { margin-bottom: 28px; }
.ini-titulo { margin: 0 0 12px 0; font-size: 0.8rem; color: var(--cp-texto-suave); text-transform: uppercase; letter-spacing: 0.06em; }

.ini-lista { display: flex; flex-direction: column; gap: 10px; }
.ini-item { display: flex; align-items: center; gap: 14px; padding: 14px 16px; background: var(--cp-superficie); border: 1px solid var(--cp-linea); border-radius: 12px; }
.ini-item.tenue { opacity: 0.75; }
.ini-item-icono { width: 42px; height: 42px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; border-radius: 10px; background: rgba(148, 163, 184, 0.1); }
.ini-item-icono.encuesta { background: rgba(167, 139, 250, 0.12); }
.ini-item-icono.progreso { background: rgba(251, 146, 60, 0.12); }
.ini-item-icono.capacitacion { background: rgba(96, 165, 250, 0.12); }
.ini-item-info { flex: 1; min-width: 0; }
.ini-tipo { font-size: 0.72rem; font-weight: 700; color: var(--cp-texto-suave); text-transform: uppercase; letter-spacing: 0.05em; }
.ini-item-info h5 { margin: 2px 0; font-size: 1rem; color: var(--cp-texto); font-weight: 600; }
.ini-item-info p { margin: 0; font-size: 0.82rem; color: var(--cp-texto-suave); }
.ini-urgente { display: inline-block; margin-left: 8px; padding: 1px 8px; border-radius: 999px; background: rgba(239, 68, 68, 0.15); color: var(--cp-rojo); font-size: 0.72rem; font-weight: 700; }

.ini-boton { font-family: inherit; display: inline-flex; align-items: center; gap: 8px; flex-shrink: 0; padding: 9px 16px; border: none; border-radius: 8px; background: #3b82f6; color: #fff; font-size: 0.85rem; font-weight: 600; cursor: pointer; transition: background 0.2s; }
.ini-boton:hover { background: #2563eb; }

.ini-cifras { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; }
.ini-cifra { font-family: inherit; display: flex; flex-direction: column; align-items: flex-start; gap: 6px; padding: 16px; background: var(--cp-superficie); border: 1px solid var(--cp-linea); border-radius: 12px; color: var(--cp-texto); cursor: pointer; text-align: left; transition: border-color 0.2s; }
.ini-cifra:hover { border-color: rgba(96, 165, 250, 0.5); }
.ini-cifra strong { font-size: 1.6rem; line-height: 1; }
.ini-cifra span { font-size: 0.8rem; color: var(--cp-texto-suave); }

@media (max-width: 640px) {
  .ini-encabezado h2 { font-size: 1.4rem; }
  .ini-item { flex-wrap: wrap; }
  .ini-boton { width: 100%; justify-content: center; }
  .ini-cifras { grid-template-columns: repeat(2, 1fr); }
}
</style>
