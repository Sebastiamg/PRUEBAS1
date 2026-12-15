<template>
<div class="dc">
    <!-- Volver -->
    <button type="button" class="dc-volver" title="Regresar a la pantalla anterior" aria-label="Regresar a la pantalla anterior" @click="volver">
        <feather-icon icon="ArrowLeftIcon" svgClasses="w-5 h-5" /> Regresar
    </button>

    <!-- Encabezado -->
    <div class="dc-cab">
        <span class="dc-cab-icono"><feather-icon icon="UsersIcon" svgClasses="w-6 h-6" /></span>
        <div class="dc-cab-texto">
            <h1 class="dc-titulo">{{ nombre_curso }}</h1>
            <p class="dc-sub">Elige qué quieres trabajar con este curso.</p>
        </div>
    </div>

    <!-- Secciones del curso -->
    <ul class="dc-grid">
        <li v-for="item in data_curso" :key="item.vista">
            <a href="#" class="dc-tarjeta" @click.prevent="irSeleccion(item.vista)">
                <span class="dc-imagen-caja">
                    <img class="dc-imagen" :src="imagenDe(item)" :alt="item.titulo">
                </span>
                <span class="dc-tarjeta-texto">
                    <span class="dc-tarjeta-titulo">{{ item.titulo }}</span>
                    <span class="dc-tarjeta-desc">{{ descripcionDe(item) }}</span>
                </span>
                <feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" class="dc-flecha" />
            </a>
        </li>
    </ul>
</div>
</template>

<script>
export default {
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
        // Flecha: vuelve a la pantalla en la que estaba
        volver() {
            if (window.history.length > 1) this.$router.back()
            else this.$router.push('/docente/cursos_asig_docente')
        },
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
.dc-volver { display: inline-flex; align-items: center; gap: 6px; margin-bottom: 12px; padding: 7px 14px 7px 10px; font-size: 0.875rem; font-weight: 500; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 999px; cursor: pointer; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06); transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease; }
.dc-volver:hover { color: #0369a1; background: #f0f9ff; border-color: #bae6fd; }
.dc-cab { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; }
.dc-cab-icono { flex-shrink: 0; display: grid; place-items: center; width: 46px; height: 46px; color: #047857; background: #ecfdf5; border-radius: 12px; }
.dc-cab-texto { min-width: 0; }
.dc-titulo { margin: 0; font-size: 1.4rem; font-weight: 600; letter-spacing: -0.01em; color: #0f172a; }
.dc-sub { margin: 2px 0 0; font-size: 0.875rem; color: #64748b; }

.dc-grid { display: grid; grid-template-columns: 1fr; gap: 14px; margin: 0; padding: 0; list-style: none; }
.dc-tarjeta { display: flex; align-items: center; gap: 14px; height: 100%; padding: 14px; color: inherit; text-decoration: none; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease; }
.dc-tarjeta:hover { transform: translateY(-2px); border-color: #7dd3fc; box-shadow: 0 6px 18px rgba(15, 23, 42, 0.1); }
.dc-imagen-caja { flex-shrink: 0; display: grid; place-items: center; width: 84px; height: 84px; background: #f8fafc; border-radius: 12px; }
.dc-imagen { width: 68px; height: 68px; object-fit: contain; }
.dc-tarjeta-texto { flex: 1; min-width: 0; }
.dc-tarjeta-titulo { display: block; font-size: 1rem; font-weight: 600; color: #0f172a; }
.dc-tarjeta-desc { display: block; margin-top: 3px; font-size: 0.82rem; line-height: 1.35; color: #64748b; }
.dc-flecha { flex-shrink: 0; color: #cbd5e1; transition: transform 0.2s ease; }
.dc-tarjeta:hover .dc-flecha { color: #0284c7; transform: translateX(2px); }

@media (min-width: 640px) { .dc-grid { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1280px) { .dc-grid { grid-template-columns: repeat(3, 1fr); } }
</style>
