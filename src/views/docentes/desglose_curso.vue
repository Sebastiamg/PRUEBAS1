<template>
<div class="dc" id="knowledge-base-category-page">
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

    <!-- Perfil director: docente que se está revisando -->
    <div v-if="grupo_usuario == 10" class="dc-docente">
        <span><b>Docente:</b> {{ datoU.nombres }} {{ datoU.apellidos }}</span>
        <span><b>Email:</b> {{ datoU.email }}</span>
        <span><b>Cédula:</b> {{ datoU.cedula }}</span>
    </div>

    <!-- Secciones del curso -->
    <ul class="dc-grid">
        <li v-for="item in items" :key="item.vista">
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
import imgAsset1 from '@/assets/images/home/docenteHome/neet.png'
import Vue from 'vue'
import axios from 'axios'
import vSelect from 'vue-select'
import NeetRepository from '@/repositories/NeetRepository'
Vue.use(axios)

export default {
    data() {
        return {
            nombre_curso: '',
            data_curso: [{
                    titulo: 'Tareas',
                    vista: '/docente/curso/virtual/nombre_curso',
                    imagen: 'tareas.png'
                },
                {
                    titulo: 'Foros',
                    vista: '/docente/foros_curso',
                    imagen: 'foro.png'
                },
                {
                    titulo: 'Actividades',
                    vista: '/docente/actividades_curso',
                    imagen: 'actividad.png'
                },
                {
                    titulo: 'Proyectos integradores',
                    vista: '/docente/proyectos2',
                    imagen: 'proyecto.png'
                },
                {
                    titulo: 'Evaluaciones',
                    vista: '/evaluaciones',
                    imagen: 'evaluacion.png'
                },
            ],
            data_curso_recurso_externo: [{
                    titulo: 'Tareas',
                    vista: '/colegios/docente/curso/virtual/nombre_curso',
                    imagen: 'tareas.png'
                },
                {
                    titulo: 'Foros',
                    vista: '/colegios/docente/foros_curso',
                    imagen: 'foro.png'
                },
                {
                    titulo: 'Actividades',
                    vista: '/colegios/docente/actividades_curso',
                    imagen: 'actividad.png'
                },
                {
                    titulo: 'Evaluaciones',
                    vista: '/colegios/evaluaciones',
                    imagen: 'evaluacion.png'
                },
            ],
            data_curso_director: [{
                    titulo: 'Tareas',
                    vista: '/director/institucion/docentes/contenidos/libro/curso/tarea',
                    imagen: 'tareas.png'
                },
                {
                    titulo: 'Foros',
                    vista: '/director/institucion/docentes/contenidos/libro/curso/foro',
                    imagen: 'foro.png'
                },
                {
                    titulo: 'Actividades',
                    vista: '/director/institucion/docentes/contenidos/libro/curso/actividades',
                    imagen: 'actividad.png'
                },
                {
                    titulo: 'Proyectos integradores',
                    vista: '/director/institucion/docentes/contenidos/libro/curso/proyectos',
                    imagen: 'proyecto.png'
                },
                {
                    titulo: 'Evaluaciones',
                    vista: '/director/institucion/docentes/contenidos/libro/curso/evaluaciones',
                    imagen: 'evaluacion.png'
                },
            ],
            grupo_usuario: '',
            idusuario: '',
            datoU: '',
            //variables para necesidades educativas
            arregloAsignados:[],
            tieneNecesidad: false,
            //fin variables para necesidades educativas
        }
    },
    created() {
        this.usuario = JSON.parse(localStorage.getItem('usuario'));
        this.nombre_curso = localStorage.nombre_curso
        // console.log(localStorage.nombreasignatura)
        this.grupo_usuario = this.usuario.id_group;
        this.idusuario = this.usuario.idusuario;
        console.log(this.grupo_usuario,"iddddddddd");
        if (this.grupo_usuario == 10) { //director
            this.datoU = JSON.parse(localStorage.getItem('datoUser'))
            // console.log(this.datoU)
            this.idusuario = this.datoU.idusuario;
        }
        // Lo último que se supo: la tarjeta de Necesidades sale al instante y luego se confirma con el servidor
        this.tieneNecesidad = localStorage.getItem(this.claveNecesidad()) === '1'
    },
    mounted() {
      let me = this;
      me.getNecesidadesEducativas()
    },
    computed: {
        // Director ve las secciones de su perfil; el resto, las del docente
        items() {
            if (this.grupo_usuario == 10) return this.data_curso_director
            return this.tieneNecesidad ? [this.objetoNecesidad(), ...this.data_curso] : this.data_curso
        },
    },
    methods: {
        // Flecha: vuelve a la pantalla en la que estaba
        volver() {
            if (window.history.length > 1) this.$router.back()
            else this.$router.push('/docente/libro/desgloselibro')
        },
        imagenDe(item) {
            if (item.titulo == 'Necesidad Educativas') return imgAsset1
            return this.$data_url + 'archivos/upload/iconos/docente-curso/' + item.imagen
        },
        descripcionDe(item) {
            const textos = {
                'Necesidad Educativas': 'Material para estudiantes con necesidades educativas.',
                'Tareas': 'Crea tareas, recibe las entregas y califica.',
                'Foros': 'Abre debates y revisa las respuestas.',
                'Actividades': 'Asigna las actividades interactivas del libro.',
                'Proyectos integradores': 'Proyectos para que tus estudiantes trabajen en equipo.',
                'Evaluaciones': 'Crea evaluaciones y revisa las calificaciones.',
            }
            return textos[item.titulo] || ''
        },
        irSeleccion(vista) {
          this.$router.push(vista);
        },
        getNecesidadesEducativas(){
          let me = this
          const { idusuario,institucion_idInstitucion } = me.usuario
          NeetRepository.getNecesidadesEducativasxUsuario(idusuario,institucion_idInstitucion).then( r => {
            me.arregloAsignados = r.data
            me.tieneNecesidad = Array.isArray(r.data) && r.data.length > 0
            try { localStorage.setItem(me.claveNecesidad(), me.tieneNecesidad ? '1' : '0') } catch (e) { /* sin espacio */ }
          })
        },
        claveNecesidad() {
          return 'curso_tiene_necesidad_' + [this.usuario.idusuario, this.usuario.institucion_idInstitucion].join('_')
        },
        objetoNecesidad(){
          return {
            titulo: 'Necesidad Educativas',
            vista: '/docente/curso/necesidad/educativas',
            imagen: '@/assets/images/home/docenteHome/neet.png'
          }
        }
    },
    components: {
        'v-select': vSelect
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
.dc-docente { display: flex; flex-wrap: wrap; gap: 6px 24px; margin-bottom: 18px; padding: 10px 14px; font-size: 0.85rem; color: #334155; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; }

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
/* ==== modo oscuro (generado) ==== */
body.theme-dark .dc-volver { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .dc-volver:hover { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); border-color: hsla(201,70%,60%,.45); }
body.theme-dark .dc-cab-icono { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); }
body.theme-dark .dc-titulo { color: #ebeefd; }
body.theme-dark .dc-sub { color: #c2c6dc; }
body.theme-dark .dc-docente { color: #ebeefd; background: #1b2252; border: 1px solid #414561; }
body.theme-dark .dc-tarjeta { background: #171e49; border: 1px solid #414561; }
body.theme-dark .dc-tarjeta:hover { border-color: hsla(199,70%,60%,.45); }
body.theme-dark .dc-imagen-caja { background: #1b2252; }
body.theme-dark .dc-tarjeta-titulo { color: #ebeefd; }
body.theme-dark .dc-tarjeta-desc { color: #c2c6dc; }
body.theme-dark .dc-flecha { color: #9aa3c7; }
body.theme-dark .dc-tarjeta:hover .dc-flecha { color: hsl(200,75%,74%); }
/* ==== fin modo oscuro ==== */
</style>
