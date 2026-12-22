<template>
<div class="cv">
    <EncabezadoCurso titulo="Tareas" :subtitulo="subtitulo" icono="ClipboardIcon" color="azul" regresarA="/docente/desglose_curso" />

    <!-- Pestañas: solo se monta la pestaña activa (igual que con vs-tabs) -->
    <div class="cv-tabs" role="tablist">
        <button v-for="t in pestanas" :key="t.id" type="button" role="tab" class="cv-tab"
            :class="{ 'cv-tab-activa': tab === t.id }" :aria-selected="String(tab === t.id)" @click="tab = t.id">
            <feather-icon :icon="t.icono" svgClasses="w-4 h-4" /> {{ t.nombre }}
            <span v-if="cantidades[t.id] !== undefined" class="cv-cuenta">{{ cantidades[t.id] }}</span>
        </button>
    </div>

    <div role="tabpanel">
        <v-contenido v-if="tab === 'archivos'" @cantidad="n => setCantidad('archivos', n)"></v-contenido>
        <v-tareas v-else-if="tab === 'tareas'" @cantidad="n => setCantidad('tareas', n)"></v-tareas>
        <v-calificaciones v-else-if="tab === 'calificaciones'" @cantidad="n => setCantidad('calificaciones', n)"></v-calificaciones>
    </div>
</div>
</template>

<script>
import contenido from './contenido'
import tareas from './tareas/screen.vue'
import estudiantes from './estudiantes'
import calificaciones from './calificaciones'
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
export default {
    components: {
        EncabezadoCurso,
        'v-contenido': contenido,
        'v-tareas': tareas,
        'v-estudiantes': estudiantes,
        'v-calificaciones': calificaciones,
    },
    data() {
        return {
            isNavOpen: false,
            nombreCurso: '',
            nombreasignatura:'',
            tab: 'archivos',
            cantidades: {},
            pestanas: [
                { id: 'archivos', nombre: 'Mis Archivos', icono: 'FolderIcon' },
                { id: 'tareas', nombre: 'Tareas', icono: 'ClipboardIcon' },
                { id: 'calificaciones', nombre: 'Calificaciones', icono: 'AwardIcon' },
            ],
        }
    },
    computed: {
        subtitulo() {
            // curso y asignatura suelen llamarse igual: no se repite
            const partes = [this.nombreCurso, this.nombreasignatura].filter(Boolean)
            return partes.filter((p, i) => partes.indexOf(p) === i).join(' · ')
        },
    },
    methods: {
        setCantidad(id, n) {
            this.$set(this.cantidades, id, n)
        },
    },
    mounted() {
        // El menú lateral se queda como estaba (antes esta pantalla lo contraía al entrar)
        this.nombreCurso = localStorage.nombrelibroSelec
        this.nombreasignatura = localStorage.nombreasignatura
    },
}
</script>

<style scoped>
button, select, input, textarea { font-family: inherit; }
.cv { padding-top: 12px; padding-bottom: 24px; }
.cv-tabs { display: flex; gap: 4px; margin-bottom: 20px; overflow-x: auto; overflow-y: hidden; border-bottom: 1px solid #e2e8f0; }
/* sin barra de desplazamiento visible (se sigue pudiendo deslizar) */
.cv-tabs { scrollbar-width: none; -ms-overflow-style: none; }
.cv-tabs::-webkit-scrollbar { display: none; }
.cv-tab { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; margin-bottom: -1px; padding: 10px 16px; font-size: 0.9rem; font-weight: 500; color: #64748b; background: none; border: 0; border-bottom: 2px solid transparent; cursor: pointer; transition: color 0.15s ease, border-color 0.15s ease; }
.cv-tab:hover { color: #0f172a; }
.cv-tab-activa { color: #0369a1; border-bottom-color: #0284c7; font-weight: 600; }
.cv-cuenta { padding: 0 8px; font-size: 0.72rem; font-weight: 600; line-height: 1.5; color: #475569; background: #f1f5f9; border-radius: 999px; }
.cv-tab-activa .cv-cuenta { color: #0369a1; background: #e0f2fe; }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .cv-tabs { border-bottom: 1px solid #414561; }
body.theme-dark .cv-tab { color: #c2c6dc; }
body.theme-dark .cv-tab:hover { color: #ebeefd; }
body.theme-dark .cv-tab-activa { color: hsl(201,75%,74%); }
body.theme-dark .cv-cuenta { color: #c2c6dc; background: #222a5c; }
body.theme-dark .cv-tab-activa .cv-cuenta { color: hsl(201,75%,74%); background: hsla(204,94%,60%,.16); }
/* ==== fin modo oscuro ==== */
</style>
