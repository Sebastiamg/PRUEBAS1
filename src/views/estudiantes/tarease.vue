<template>
<div class="ce-lista">
    <div class="ce-barra">
        <vs-chip color="primary" transparent>{{ filtradas.length }} {{ filtradas.length === 1 ? 'tarea enviada' : 'tareas enviadas' }}</vs-chip>
        <vs-input v-if="listaTareas.length > 4" v-model="busqueda" class="ce-buscar" icon-pack="feather" icon="icon-search" placeholder="Buscar tarea…" aria-label="Buscar tarea enviada" />
        <ToggleVista v-if="listaTareas.length > 1" v-model="vista" clave="tareas-enviadas" class="ce-toggle" />
    </div>

    <!-- Cargando -->
    <ul v-if="cargando" class="ce-items" :class="{ 'ce-en-grilla': vista === 'cuadricula' }" aria-busy="true" aria-label="Cargando tareas enviadas">
        <li v-for="n in 3" :key="'sk' + n">
            <vx-card class="ce-env ce-esqueleto">
                <span class="ce-sk ce-sk-linea"></span><span class="ce-sk ce-sk-linea ce-sk-corta"></span><span class="ce-sk ce-sk-linea"></span>
            </vx-card>
        </li>
    </ul>

    <vx-card v-else-if="!listaTareas.length" class="ce-vacio">
        <feather-icon icon="SendIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="estiloIcono('primary')" />
        <p class="ce-vacio-titulo">Aún no has enviado tareas</p>
        <p class="ce-vacio-texto">Cuando entregues una tarea aparecerá aquí con su nota y los comentarios de tu docente.</p>
    </vx-card>
    <vx-card v-else-if="!filtradas.length" class="ce-vacio">
        <feather-icon icon="SearchIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="estiloIcono('primary')" />
        <p class="ce-vacio-titulo">No hay tareas que coincidan</p>
        <p class="ce-vacio-texto">Prueba con otra palabra.</p>
    </vx-card>

    <ul v-else class="ce-items" :class="{ 'ce-en-grilla': vista === 'cuadricula' }" aria-label="Tareas enviadas">
        <li v-for="(tr, i) in filtradas" :key="i">
            <vx-card class="ce-env">
                <div class="ce-env-cab">
                    <div class="ce-env-titulo-caja">
                        <h3 class="ce-env-titulo">{{ tr.descripcion || tr.tareadocente || 'Tarea' }}</h3>
                        <p class="ce-env-fechas">
                            <span v-if="tr.fecha_inicio">Del {{ tr.fecha_inicio }}</span>
                            <span v-if="tr.fecha_final"> al {{ tr.fecha_final }}</span>
                        </p>
                        <div v-if="tr.tareadocente && tr.urldocente" class="ce-adjunto">
                            <vs-button color="primary" type="flat" size="small" icon-pack="feather" icon="icon-paperclip" :href="$data_url + 'tareas/' + tr.urldocente" target="_blank">Archivo del docente: {{ cortar(tr.tareadocente) }}</vs-button>
                        </div>
                    </div>
                    <!-- Nota -->
                    <vs-chip v-if="tr.nota != null" class="ce-nota" color="success" transparent title="Tu nota">
                        <feather-icon icon="AwardIcon" svgClasses="w-4 h-4" class="mr-1" /> Nota: <b class="ml-1">{{ tr.nota }}</b>
                    </vs-chip>
                    <vs-chip v-else color="warning" transparent><feather-icon icon="ClockIcon" svgClasses="w-4 h-4" class="mr-1" /> Por calificar</vs-chip>
                </div>

                <vs-divider class="ce-divisor" />

                <!-- Lo que envié -->
                <div class="ce-env-bloque">
                    <span class="ce-env-et"><feather-icon icon="SendIcon" svgClasses="w-4 h-4" /> Tu entrega <span v-if="tr.fecha" class="ce-env-fecha">· {{ tr.fecha }}</span></span>
                    <div v-if="tr.nombre && tr.url" class="ce-adjunto">
                        <vs-button color="primary" type="flat" size="small" icon-pack="feather" icon="icon-file" :href="$data_url + 'tareas/' + tr.url" target="_blank">{{ cortar(tr.nombre) }}</vs-button>
                    </div>
                    <p v-if="comentarioPropio(tr)" class="ce-env-texto">{{ tr.comentario_estudiante }}</p>
                </div>

                <!-- Comentario del docente -->
                <vs-alert v-if="tr.observacion" class="ce-env-obs" color="primary" icon-pack="feather" icon="icon-message-square" title="Comentario de tu docente" margin="0">
                    <p class="ce-env-texto" v-text="tr.observacion"></p>
                </vs-alert>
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
        // filtra por texto en la descripción y los nombres de archivo
        filtradas() {
            const norm = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
            const q = norm(this.busqueda).trim()
            if (!q) return this.listaTareas
            return this.listaTareas.filter(t => norm([t.descripcion, t.tareadocente, t.nombre, t.comentario_estudiante, t.observacion].join(' ')).includes(q))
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
            var url = this.$server_url+"tareaEstudianteRealizada?idcurso=" + me.idcurso + "&idusuario=" + me.usuario.idusuario;
            this.$http.get(url).then(function (response) {
                    me.listaTareas = response.data || [];
                    me.cargando = false
                })
                .catch(function (error) {
                    me.cargando = false
                });
        },
        // fondo suave del ícono, como las tarjetas de estadísticas de Vuexy
        estiloIcono(color) {
            return { background: 'rgba(var(--vs-' + color + '),.15)' }
        },
        // nombres largos de archivo se acortan
        cortar(t) {
            t = String(t || '')
            return t.length < 40 ? t : t.substring(0, 40) + '…'
        },
        // al enviar sin comentario el sistema guarda "--"
        comentarioPropio(tr) {
            const c = (tr.comentario_estudiante || '').trim()
            return c !== '' && c !== '--' && c !== 'null'
        },
    },
}
</script>

<style scoped>
/* Solo acomodo (flex/grid/espaciado); el aspecto lo ponen los componentes Vuexy */
.ce-barra { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.ce-buscar { width: 280px; max-width: 100%; }
.ce-toggle { margin-left: auto; }
.ce-items { display: flex; flex-direction: column; gap: 16px; margin: 0; padding: 0; list-style: none; }
.ce-env { margin: 0; }
.ce-env >>> .vx-card__body { display: flex; flex-direction: column; gap: 12px; height: 100%; padding: 16px; }
.ce-env-cab { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; }
.ce-env-titulo-caja { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.ce-env-titulo { margin: 0; font-size: 0.95rem; font-weight: 600; line-height: 1.35; }
.ce-env-fechas { margin: 0; font-size: 0.78rem; opacity: 0.7; }
.ce-adjunto { max-width: 100%; }
.ce-nota { flex-shrink: 0; font-size: 1rem; }
.ce-divisor { margin: 0; }
.ce-env-bloque { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
.ce-env-et { display: inline-flex; align-items: center; gap: 5px; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.7; }
.ce-env-fecha { font-weight: 500; text-transform: none; letter-spacing: 0; }
.ce-env-texto { margin: 0; font-size: 0.875rem; line-height: 1.5; white-space: pre-line; }

.ce-vacio { text-align: center; }
.ce-vacio >>> .vx-card__body { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 40px 16px; }
.ce-vacio-titulo { margin: 0; font-size: 1rem; font-weight: 600; }
.ce-vacio-texto { margin: 0; max-width: 420px; font-size: 0.875rem; opacity: 0.75; }

/* Vista en cuadrícula: tarjetas en columnas */
.ce-en-grilla { display: grid; grid-template-columns: 1fr; gap: 20px; }
.ce-en-grilla > li { display: flex; }
.ce-en-grilla .ce-env { flex: 1; }
.ce-en-grilla .ce-env-cab { flex-direction: column-reverse; }
.ce-en-grilla .ce-env-titulo { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
@media (min-width: 760px) { .ce-en-grilla { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1360px) { .ce-en-grilla { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 520px) { .ce-env-cab { flex-direction: column-reverse; } }

/* Esqueletos de carga */
.ce-esqueleto { pointer-events: none; }
.ce-sk { display: block; background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%); background-size: 200% 100%; border-radius: 8px; animation: ce-brillo 1.4s ease-in-out infinite; }
.ce-sk-linea { height: 14px; width: 80%; margin-bottom: 10px; }
.ce-sk-corta { width: 45%; }
@keyframes ce-brillo { from { background-position: 200% 0; } to { background-position: -200% 0; } }
@media (prefers-reduced-motion: reduce) { .ce-sk { animation: none; } }
body.theme-dark .ce-sk { background: linear-gradient(90deg, #1b2252 25%, #262e63 50%, #1b2252 75%); background-size: 200% 100%; }
</style>
