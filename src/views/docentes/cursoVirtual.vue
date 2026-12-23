<template>
<div class="cv">
    <EncabezadoCurso titulo="Tareas" :subtitulo="subtitulo" icono="ClipboardIcon" color="azul" regresarA="/docente/desglose_curso" />

    <!-- Pestañas: solo se monta la pestaña activa -->
    <vs-tabs v-model="tabIdx" color="primary" class="cv-tabs" alignment="left">
        <vs-tab v-for="t in pestanas" :key="t.id" :label="t.nombre + (cantidades[t.id] !== undefined ? ' (' + cantidades[t.id] + ')' : '')" icon-pack="feather" :icon="t.iconoVs"></vs-tab>
    </vs-tabs>

    <div>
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
                { id: 'archivos', nombre: 'Mis Archivos', iconoVs: 'icon-folder' },
                { id: 'tareas', nombre: 'Tareas', iconoVs: 'icon-clipboard' },
                { id: 'calificaciones', nombre: 'Calificaciones', iconoVs: 'icon-award' },
            ],
        }
    },
    computed: {
        // pestaña activa como número para vs-tabs
        tabIdx: {
            get() { return Math.max(0, this.pestanas.findIndex(t => t.id === this.tab)) },
            set(i) { if (this.pestanas[i]) this.tab = this.pestanas[i].id },
        },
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
/* Solo acomodo; las pestañas son vs-tabs de Vuexy */
.cv { padding-top: 12px; padding-bottom: 24px; }
.cv-tabs { margin-bottom: 20px; }
</style>
