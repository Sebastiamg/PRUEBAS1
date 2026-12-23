<template>
  <div class="he-ev">
    <!-- Esqueleto de carga -->
    <div v-if="cargando" class="he-ev-carga" aria-busy="true" aria-label="Cargando evaluaciones">
      <div v-for="i in 2" :key="i" class="he-esqueleto he-esqueleto-fila"></div>
    </div>

    <!-- Estado vacío amable -->
    <vs-alert v-else-if="!total" color="success" icon-pack="feather" icon="icon-check-circle">
      No tienes evaluaciones por responder. Cuando tu docente active una, aparecerá aquí.
    </vs-alert>

    <!-- Evaluaciones disponibles, agrupadas por libro -->
    <div v-else>
      <div v-for="(tr, key) in materiasConEvaluaciones" :key="key" class="he-ev-grupo">
        <h3 class="he-ev-materia">
          <feather-icon icon="BookOpenIcon" svgClasses="w-4 h-4" /> {{ tr.nombrelibro }}
          <vs-chip color="danger">{{ tr.evaluaciones.length }}</vs-chip>
        </h3>
        <div class="he-ev-lista">
          <vx-card v-for="(item, key2) in tr.evaluaciones" :key="key2" class="he-ev-item" role="button" tabindex="0"
            :aria-label="'Responder evaluación ' + (item.nombre_evaluacion || '')" @click="verEvaluaciones(item)" @keyup.enter.self="verEvaluaciones(item)">
            <div class="he-ev-fila">
              <vs-avatar color="danger" icon-pack="feather" icon="icon-edit" />
              <div class="he-ev-texto">
                <span class="he-ev-titulo">{{ item.nombre_evaluacion || 'Evaluación' }}</span>
                <span class="he-ev-meta">
                  <span v-if="item.codigo_curso">Curso {{ item.codigo_curso }}</span>
                  <span v-if="item.docente">{{ item.docente }}</span>
                  <span v-if="item.duracion">{{ item.duracion }} min</span>
                </span>
              </div>
              <vs-chip :color="urgente(item) ? 'warning' : 'dark'">
                <feather-icon icon="ClockIcon" svgClasses="w-3 h-3" /> {{ vence(item) }}
              </vs-chip>
              <vs-button size="small" type="border" color="primary" icon-pack="feather" icon="icon-chevron-right" icon-after @click.stop="verEvaluaciones(item)">Responder</vs-button>
            </div>
          </vx-card>
        </div>
      </div>
    </div>
  </div>
</template>
<script>
/**
 * Evaluaciones disponibles del estudiante (home). Misma data y misma navegación que antes
 * (localStorage + /estudiante/evaluaciones); solo cambia la presentación.
 */
export default {
  data() {
    return{
      usuario:[],
    }
  },
  created(){
    this.usuario = JSON.parse(localStorage.getItem('usuario'))
  },
  props:{
    arrayMaterias:{
      type: Array,
      default: () => []
    },
    cargando:{
      type: Boolean,
      default: false
    }
  },
  computed:{
    materiasConEvaluaciones(){
      return this.arrayMaterias.filter(m => m.evaluaciones && m.evaluaciones.length > 0)
    },
    total(){
      return this.materiasConEvaluaciones.reduce((s, m) => s + m.evaluaciones.length, 0)
    },
  },
  methods:{
    // 'YYYY-MM-DD HH:mm:ss' -> Date
    aFecha(s){
      if(!s) return null
      const [f, h] = String(s).split(' ')
      const [y, m, d] = f.split('-').map(Number)
      const [hh, mm] = (h || '00:00').split(':').map(Number)
      return y ? new Date(y, m - 1, d, hh || 0, mm || 0) : null
    },
    urgente(item){
      const f = this.aFecha(item.fecha_fin)
      return !!f && (f - new Date()) < 24 * 3600 * 1000
    },
    vence(item){
      const f = this.aFecha(item.fecha_fin)
      if(!f) return 'Disponible'
      const hora = String(f.getHours()).padStart(2, '0') + ':' + String(f.getMinutes()).padStart(2, '0')
      const hoy = new Date()
      if(f.toDateString() === hoy.toDateString()) return 'Vence hoy, ' + hora
      const man = new Date(); man.setDate(hoy.getDate() + 1)
      if(f.toDateString() === man.toDateString()) return 'Vence mañana, ' + hora
      const mes = new Intl.DateTimeFormat('es-EC', { month: 'short' }).format(f).replace('.', '')
      return 'Hasta el ' + f.getDate() + ' ' + mes + ', ' + hora
    },
    verEvaluaciones(section) {
      localStorage.setItem('idasignatura',    section.id_asignatura)
      localStorage.setItem('codigo_curso',    section.codigo_curso)
      localStorage.setItem('nombreasignatura',section.nombreasignatura)
      localStorage.codigo                     = section.codigo_curso;
      localStorage.idcurso                    = section.idcurso;
      this.$router.push(`/estudiante/evaluaciones`);
    },
  },
}
</script>
<style scoped>
/* Solo acomodo: tarjetas, chips, botones y avisos son componentes de Vuexy */
.he-ev-grupo + .he-ev-grupo{ margin-top: 16px; }
.he-ev-materia{ display: flex; align-items: center; gap: 8px; margin: 0 0 8px; font-size: 0.8125rem; font-weight: 600; letter-spacing: 0.02em; opacity: 0.8; }
.he-ev-lista{ display: grid; gap: 8px; }
.he-ev-item{ margin-bottom: 0; cursor: pointer; transition: transform 0.2s ease, box-shadow 0.2s ease; }
.he-ev-item:hover{ transform: translateY(-2px); box-shadow: 0 6px 18px rgba(15, 23, 42, 0.12); }
.he-ev-item:focus-visible{ outline: 2px solid rgba(var(--vs-primary), 1); outline-offset: 2px; }
.he-ev-fila{ display: flex; align-items: center; gap: 14px; }
.he-ev-texto{ flex: 1; min-width: 0; }
.he-ev-titulo{ display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
.he-ev-meta{ display: flex; flex-wrap: wrap; gap: 2px 12px; margin-top: 2px; font-size: 0.8125rem; opacity: 0.7; }
/* Esqueleto de carga (Vuexy no trae) */
.he-esqueleto{ background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 37%, #f1f5f9 63%); background-size: 400% 100%; animation: he-ev-brillo 1.4s ease infinite; border-radius: 12px; }
.he-esqueleto-fila{ height: 68px; margin-bottom: 8px; }
@keyframes he-ev-brillo{ 0%{ background-position: 100% 50%; } 100%{ background-position: 0 50%; } }
@media (max-width: 640px){
  .he-ev-fila{ flex-wrap: wrap; }
  .he-ev-texto{ flex-basis: calc(100% - 60px); }
}
/* ==== modo oscuro (solo el esqueleto) ==== */
body.theme-dark .he-esqueleto{ background: linear-gradient(90deg, #171e49 25%, #232a5c 37%, #171e49 63%); background-size: 400% 100%; }
/* ==== fin modo oscuro ==== */
</style>
