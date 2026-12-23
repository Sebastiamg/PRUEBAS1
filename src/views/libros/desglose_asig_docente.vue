<template>
<div class="dc">
    <encabezado-curso :titulo="nombre_curso" subtitulo="Elige qué quieres trabajar con este curso." icono="UsersIcon" color="verde" regresar-a="/docente/cursos_asig_docente" />

    <!-- Secciones del curso -->
    <ul class="dc-grid">
        <li v-for="item in data_curso" :key="item.vista" class="dc-item">
            <vx-card class="dc-tarjeta" role="button" tabindex="0" :aria-label="'Abrir ' + item.titulo" @click="irSeleccion(item.vista)" @keyup.enter.self="irSeleccion(item.vista)">
                <div class="dc-cuerpo">
                    <img class="dc-imagen" :src="imagenDe(item)" :alt="item.titulo">
                    <div class="dc-tarjeta-texto">
                        <span class="dc-tarjeta-titulo">{{ item.titulo }}</span>
                        <span class="dc-tarjeta-desc">{{ descripcionDe(item) }}</span>
                    </div>
                    <feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" class="dc-flecha" />
                </div>
            </vx-card>
        </li>
    </ul>
</div>
</template>

<script>
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
export default {
    components: { EncabezadoCurso },
    data() {
        return {
            usuario: [],
            id_asignatura: '',
            nombre_curso: '',
            data_curso: [
                { titulo: 'Tareas', vista: '/docente/curso/a_virtual/nombre_curso', imagen: 'tareas.png' },
                { titulo: 'Foros', vista: '/docente/a_foros_curso', imagen: 'foro.png' },
                { titulo: 'Proyectos integradores', vista: '/docente/a_proyectos', imagen: 'proyecto.png' },
                { titulo: 'Evaluaciones', vista: '/docente/a_evaluaciones', imagen: 'evaluacion.png' },
            ],
        }
    },
    created() {
        this.usuario = JSON.parse(localStorage.getItem('usuario'))
        this.id_asignatura = localStorage.getItem('idasignatura')
        this.nombre_curso = localStorage.getItem('nombre_curso') || ''
    },
    methods: {
        irSeleccion(vista) {
            this.$router.push(vista)
        },
        imagenDe(item) {
            return this.$data_url + 'archivos/upload/iconos/docente-curso/' + item.imagen
        },
        descripcionDe(item) {
            const textos = {
                'Tareas': 'Crea tareas, recibe las entregas y califica.',
                'Foros': 'Abre debates y revisa las respuestas.',
                'Proyectos integradores': 'Proyectos para que tus estudiantes trabajen en equipo.',
                'Evaluaciones': 'Crea evaluaciones y revisa los resultados.',
            }
            return textos[item.titulo] || ''
        },
    },
}
</script>

<style scoped>
/* Solo acomodo (flex/grid/espaciado); el aspecto lo ponen los componentes Vuexy */
.dc-grid { display: grid; grid-template-columns: 1fr; gap: 14px; margin: 0; padding: 0; list-style: none; }
.dc-item { display: flex; }
.dc-tarjeta { width: 100%; margin-bottom: 0; cursor: pointer; }
.dc-cuerpo { display: flex; align-items: center; gap: 14px; }
.dc-imagen { flex-shrink: 0; width: 68px; height: 68px; object-fit: contain; }
.dc-tarjeta-texto { flex: 1; min-width: 0; }
.dc-tarjeta-titulo { display: block; font-size: 1rem; font-weight: 600; }
.dc-tarjeta-desc { display: block; margin-top: 3px; font-size: 0.82rem; line-height: 1.35; opacity: 0.7; }
.dc-flecha { flex-shrink: 0; opacity: 0.5; }

@media (min-width: 640px) { .dc-grid { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1280px) { .dc-grid { grid-template-columns: repeat(3, 1fr); } }
</style>
