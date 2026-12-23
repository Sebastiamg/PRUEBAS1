<template>
  <div class="ce-lista">
    <!-- Contador y buscador -->
    <div class="ce-barra">
      <vs-chip color="primary" transparent>{{ filtradas.length }} {{ filtradas.length === 1 ? 'tarea pendiente' : 'tareas pendientes' }}</vs-chip>
      <vs-input v-if="listaTareas.length > 4" v-model="busqueda" class="ce-buscar" icon-pack="feather" icon="icon-search" placeholder="Buscar tarea…" aria-label="Buscar tarea" />
      <ToggleVista v-if="listaTareas.length > 1" v-model="vista" clave="tareas-pendientes" class="ce-toggle" />
    </div>

    <!-- Cargando -->
    <ul v-if="cargando" class="ce-items" :class="{ 'ce-en-grilla': vista === 'cuadricula' }" aria-busy="true" aria-label="Cargando tareas">
      <li v-for="n in 3" :key="'sk' + n">
        <vx-card class="ce-item ce-esqueleto">
          <span class="ce-sk ce-sk-icono"></span>
          <span class="ce-item-cuerpo"><span class="ce-sk ce-sk-linea"></span><span class="ce-sk ce-sk-linea ce-sk-corta"></span></span>
        </vx-card>
      </li>
    </ul>

    <!-- Sin tareas -->
    <vx-card v-else-if="!listaTareas.length" class="ce-vacio">
      <feather-icon icon="CheckCircleIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-success" :style="estiloIcono('success')" />
      <p class="ce-vacio-titulo">¡Estás al día!</p>
      <p class="ce-vacio-texto">No tienes tareas pendientes en este curso.</p>
    </vx-card>
    <vx-card v-else-if="!filtradas.length" class="ce-vacio">
      <feather-icon icon="SearchIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="estiloIcono('primary')" />
      <p class="ce-vacio-titulo">No hay tareas que coincidan</p>
      <p class="ce-vacio-texto">Prueba con otra palabra.</p>
    </vx-card>

    <!-- Tareas: las que vencen primero, arriba -->
    <ul v-else class="ce-items" :class="{ 'ce-en-grilla': vista === 'cuadricula' }" aria-label="Tareas pendientes">
      <li v-for="(tr, i) in filtradas" :key="tr.idtarea || i">
        <vx-card class="ce-item">
          <feather-icon :icon="hasAttachment(tr) ? 'PaperclipIcon' : 'ClipboardIcon'" svgClasses="w-5 h-5" class="ce-icono p-3 inline-flex rounded-full" :class="'text-' + (estado(tr).color || 'primary')" :style="estiloIcono(estado(tr).color || 'primary')" />

          <div class="ce-item-cuerpo">
            <h3 class="ce-item-titulo">{{ tr.descripcion || tr.nombre || 'Tarea sin descripción' }}</h3>
            <div class="ce-item-meta">
              <vs-chip :color="estado(tr).color" :transparent="!!estado(tr).color">
                <feather-icon :icon="estado(tr).icono" svgClasses="w-4 h-4" class="mr-1" /> {{ estado(tr).texto }}
              </vs-chip>
              <span class="ce-meta-fecha"><feather-icon icon="CalendarIcon" svgClasses="w-4 h-4" /> Entrega: <b>{{ formatDate(tr.fecha_final) }}</b></span>
              <span v-if="tr.fecha_inicio" class="ce-meta-fecha ce-meta-sec">Desde {{ formatDate(tr.fecha_inicio) }}</span>
            </div>
            <div v-if="hasAttachment(tr)" class="ce-adjunto">
              <vs-button color="primary" type="flat" size="small" icon-pack="feather" icon="icon-download" :href="$data_url + 'tareas/' + tr.url" target="_blank" :title="'Descargar ' + tr.nombre">{{ truncateText(tr.nombre, 40) || 'Descargar archivo' }}</vs-button>
            </div>
          </div>

          <vs-button class="ce-item-btn" color="primary" icon-pack="feather" icon="icon-send" @click="realizar(tr)">Entregar</vs-button>
        </vx-card>
      </li>
    </ul>
  </div>
</template>

<script>
import Vue from 'vue'
import axios from 'axios'
import ToggleVista from '@/views/estudiantes/componentes/ToggleVista.vue'
Vue.use(axios)
export default {
    components: { ToggleVista },
    data() {
        return {
            vista: 'lista',
            listaTareas: [],
            usuario: [],
            idcurso: '',
            cargando: true,
            busqueda: '',
        }
    },
    computed: {
        // ordena por fecha de entrega (las más cercanas primero) y filtra por texto
        filtradas() {
            const norm = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
            const q = norm(this.busqueda).trim()
            let l = this.listaTareas.slice().sort((a, b) => this.parseFecha(a.fecha_final) - this.parseFecha(b.fecha_final))
            if (q) l = l.filter(t => norm([t.nombre, t.descripcion].join(' ')).includes(q))
            return l
        },
    },
    created() {
        this.usuario = JSON.parse(localStorage.getItem('usuario'));
        this.idcurso = localStorage.getItem('idcurso')
    },
    mounted() {
        if (!this.idcurso) { this.$router.replace('/estudiante/cursos'); return } // recarga directa sin curso elegido
        this.getTareas();
    },
    methods: {
        getTareas(id) {
            let me = this;
            me.cargando = true
            var url = this.$server_url+"tareaEstudiantePendiente?idcurso=" + me.idcurso + "&idusuario=" + me.usuario.idusuario;
            this.$http.get(url).then(function (response) {
                    me.listaTareas = response.data || [];
                    me.cargando = false
                })
                .catch(function (error) {
                    me.listaTareas = [];
                    me.cargando = false
                });
        },
        realizar(item){
            localStorage.idtarea = item.idtarea;
            localStorage.nombre = item.nombre;
            localStorage.url = item.url;
            localStorage.descripcion = item.descripcion;
            localStorage.fecha_inicio = item.fecha_inicio;
            localStorage.fecha_final = item.fecha_final;
            this.$router.push('/estudiante/tarea');
        },
        foro(item){
            localStorage.idtarea = item.idtarea;
            localStorage.nombre = item.nombre;
            localStorage.url = item.url;
            localStorage.descripcion = item.descripcion;
            localStorage.fecha_inicio = item.fecha_inicio;
            localStorage.fecha_final = item.fecha_final;
            this.$router.push('/estudiante/foro');
        },
        hasAttachment(tarea) {
            return !!(tarea && tarea.url && String(tarea.url).trim() !== '' && tarea.url !== 'null');
        },
        truncateText(text, maxLength) {
            if (!text) return '';
            if (text.length <= maxLength) return text;
            return text.substring(0, maxLength) + '...';
        },
        // "2024-05-01 10:00:00" -> Date (también en Safari)
        parseFecha(s) {
            if (!s) return new Date(NaN)
            return new Date(String(s).replace(' ', 'T'))
        },
        formatDate(dateString) {
            if (!dateString) return 'Sin fecha';
            try {
                const date = this.parseFecha(dateString);
                if (isNaN(date)) return dateString
                return date.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
            } catch (error) {
                return dateString;
            }
        },
        // fondo suave del ícono, como las tarjetas de estadísticas de Vuexy
        estiloIcono(color) {
            return { background: 'rgba(var(--vs-' + color + '),.15)' }
        },
        // estado según el tiempo que falta: venció / vence hoy / pronto / a tiempo
        estado(tarea) {
            const fin = this.parseFecha(tarea.fecha_final)
            if (isNaN(fin)) return { nivel: 'ok', color: null, icono: 'ClockIcon', texto: 'Sin fecha límite' }
            const ms = fin - new Date()
            const horas = ms / 36e5
            const dias = Math.ceil(ms / 864e5)
            if (ms <= 0) return { nivel: 'alta', color: 'danger', icono: 'AlertTriangleIcon', texto: 'Venció' }
            if (horas <= 24) return { nivel: 'alta', color: 'danger', icono: 'AlertCircleIcon', texto: horas < 1 ? 'Vence en menos de 1 hora' : 'Vence hoy' }
            if (dias <= 3) return { nivel: 'media', color: 'warning', icono: 'ClockIcon', texto: 'Vence en ' + dias + ' días' }
            return { nivel: 'ok', color: 'success', icono: 'ClockIcon', texto: 'Vence en ' + dias + ' días' }
        },
    },
}
</script>

<style scoped>
/* Solo acomodo (flex/grid/espaciado); el aspecto lo ponen los componentes Vuexy */
.ce-barra { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.ce-buscar { width: 280px; max-width: 100%; }
.ce-toggle { margin-left: auto; }
.ce-items { display: flex; flex-direction: column; gap: 12px; margin: 0; padding: 0; list-style: none; }
.ce-item { margin: 0; }
.ce-item >>> .vx-card__body { display: flex; align-items: center; gap: 14px; height: 100%; padding: 14px 16px; }
.ce-icono { flex-shrink: 0; }
.ce-item-cuerpo { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.ce-item-titulo { margin: 0; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: 0.95rem; font-weight: 600; line-height: 1.35; }
.ce-item-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; }
.ce-meta-fecha { display: inline-flex; align-items: center; gap: 4px; font-size: 0.8rem; opacity: 0.8; }
.ce-adjunto { max-width: 100%; }
.ce-item-btn { flex-shrink: 0; }

.ce-vacio { text-align: center; }
.ce-vacio >>> .vx-card__body { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 40px 16px; }
.ce-vacio-titulo { margin: 0; font-size: 1rem; font-weight: 600; }
.ce-vacio-texto { margin: 0; max-width: 420px; font-size: 0.875rem; opacity: 0.75; }

/* Vista en cuadrícula: tarjetas verticales */
.ce-en-grilla { display: grid; grid-template-columns: 1fr; gap: 20px; }
.ce-en-grilla > li { display: flex; }
.ce-en-grilla .ce-item { flex: 1; }
.ce-en-grilla .ce-item >>> .vx-card__body { flex-direction: column; align-items: stretch; gap: 12px; }
.ce-en-grilla .ce-icono { align-self: flex-start; }
.ce-en-grilla .ce-item-cuerpo { flex: 1 1 auto; }
.ce-en-grilla .ce-item-btn { width: 100%; margin-top: auto; }
@media (min-width: 700px) { .ce-en-grilla { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1280px) { .ce-en-grilla { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 640px) {
  .ce-item >>> .vx-card__body { flex-wrap: wrap; }
  .ce-item-cuerpo { flex-basis: calc(100% - 60px); }
  .ce-item-btn { width: 100%; }
  .ce-meta-sec { display: none; }
}

/* Esqueletos de carga */
.ce-esqueleto { pointer-events: none; }
.ce-sk { display: block; background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%); background-size: 200% 100%; border-radius: 8px; animation: ce-brillo 1.4s ease-in-out infinite; }
.ce-sk-icono { width: 44px; height: 44px; border-radius: 50%; flex-shrink: 0; }
.ce-sk-linea { height: 14px; width: 70%; }
.ce-sk-corta { width: 45%; margin-top: 8px; }
@keyframes ce-brillo { from { background-position: 200% 0; } to { background-position: -200% 0; } }
@media (prefers-reduced-motion: reduce) { .ce-sk { animation: none; } }
body.theme-dark .ce-sk { background: linear-gradient(90deg, #1b2252 25%, #262e63 50%, #1b2252 75%); background-size: 200% 100%; }
</style>
