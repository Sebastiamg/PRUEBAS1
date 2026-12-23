<template>
<div class="dc" id="knowledge-base-category-page">
    <!-- Encabezado -->
    <EncabezadoCurso :titulo="nombre_curso" subtitulo="Elige qué quieres trabajar con este curso." icono="UsersIcon" color="verde" regresarA="/docente/libro/desgloselibro" />

    <!-- Perfil director: docente que se está revisando -->
    <vx-card v-if="grupo_usuario == 10" class="dc-docente">
        <span><b>Docente:</b> {{ datoU.nombres }} {{ datoU.apellidos }}</span>
        <span><b>Email:</b> {{ datoU.email }}</span>
        <span><b>Cédula:</b> {{ datoU.cedula }}</span>
    </vx-card>

    <!-- Secciones del curso -->
    <ul class="dc-grid">
        <li v-for="item in items" :key="item.vista" class="dc-item">
            <vx-card class="dc-tarjeta" role="button" tabindex="0" :aria-label="'Abrir ' + item.titulo" @click="irSeleccion(item.vista)" @keyup.enter.self="irSeleccion(item.vista)">
                <div class="dc-tarjeta-int">
                    <img class="dc-imagen" :src="imagenDe(item)" :alt="item.titulo">
                    <div class="dc-tarjeta-texto">
                        <span class="dc-tarjeta-titulo">{{ item.titulo }}</span>
                        <span class="dc-tarjeta-desc">{{ descripcionDe(item) }}</span>
                        <span v-if="cargandoCantidad(item)" class="dc-cantidad dc-esqueleto" role="status" aria-label="Cargando cantidad"></span>
                        <vs-chip v-else-if="cantidadDe(item) !== null" class="dc-cantidad" :color="cantidadDe(item) > 0 ? 'primary' : ''">{{ textoCantidad(item) }}</vs-chip>
                    </div>
                    <feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" class="dc-flecha" />
                </div>
            </vx-card>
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
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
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
            // cuántos recursos tiene el curso en cada sección (se llena al cargar; mientras tanto no se muestra)
            cantidades: {},
            necesidadCargada: false,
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
      if (me.grupo_usuario != 10) me.cargarCantidades()
    },
    computed: {
        // Director ve las secciones de su perfil; el resto, las del docente
        items() {
            if (this.grupo_usuario == 10) return this.data_curso_director
            return this.tieneNecesidad ? [this.objetoNecesidad(), ...this.data_curso] : this.data_curso
        },
    },
    methods: {
        imagenDe(item) {
            if (item.titulo == 'Necesidades educativas') return imgAsset1
            return this.$data_url + 'archivos/upload/iconos/docente-curso/' + item.imagen
        },
        descripcionDe(item) {
            const textos = {
                'Necesidades educativas': 'Material para estudiantes con necesidades educativas.',
                'Tareas': 'Crea tareas, recibe las entregas y califica.',
                'Foros': 'Abre debates y revisa las respuestas.',
                'Actividades': 'Asigna las actividades interactivas del libro.',
                'Proyectos integradores': 'Proyectos para que tus estudiantes trabajen en equipo.',
                'Evaluaciones': 'Crea evaluaciones y revisa las calificaciones.',
            }
            return textos[item.titulo] || ''
        },
        // true mientras llega el número de la tarjeta (el director no muestra conteos)
        cargandoCantidad(item) {
            if (this.grupo_usuario == 10) return false
            if (item.titulo == 'Necesidades educativas') return !this.necesidadCargada
            return this.cantidades[item.titulo] === undefined
        },
        cantidadDe(item) {
            if (item.titulo == 'Necesidades educativas') return this.necesidadCargada && this.tieneNecesidad ? this.arregloAsignados.length : null
            if (this.cantidades[item.titulo] === -1) return null
            const n = this.cantidades[item.titulo]
            return n === undefined ? null : n
        },
        textoCantidad(item) {
            const n = this.cantidadDe(item)
            const nombres = {
                'Necesidades educativas': ['documento', 'documentos'],
                'Tareas': ['tarea', 'tareas'],
                'Foros': ['foro', 'foros'],
                'Actividades': ['actividad', 'actividades'],
                'Proyectos integradores': ['proyecto', 'proyectos'],
                'Evaluaciones': ['evaluación', 'evaluaciones'],
            }
            const [uno, varios] = nombres[item.titulo] || ['recurso', 'recursos']
            if (n === 0) return 'Sin ' + varios
            return n + ' ' + (n === 1 ? uno : varios)
        },
        // Pide en paralelo cuántos recursos tiene el curso; lo que falle simplemente no muestra número
        cargarCantidades() {
            const me = this
            const guardar = (titulo, n) => me.$set(me.cantidades, titulo, n)
            const lista = r => (Array.isArray(r.data) ? r.data : [])
            const codigo = localStorage.codigo
            const idcurso = localStorage.idcurso
            const url = me.$server_url
            me.$http.get(url + 'getTareasDocentes?idcurso=' + idcurso)
                .then(r => guardar('Tareas', Array.isArray(r.data && r.data.items) ? r.data.items.length : 0)).catch(() => guardar('Tareas', -1))
            me.$http.get(url + 'foros_curso/' + codigo)
                .then(r => guardar('Foros', lista(r).length)).catch(() => guardar('Foros', -1))
            const f = new FormData()
            f.append('docente', me.idusuario)
            f.append('codigo', codigo)
            me.$http.post(url + 'evaluacionesDocente', f)
                .then(r => guardar('Evaluaciones', lista(r).length)).catch(() => guardar('Evaluaciones', -1))
            me.$http.get(url + 'proyectos?curso=' + codigo)
                .then(r => guardar('Proyectos integradores', lista(r).length)).catch(() => guardar('Proyectos integradores', -1))
            // actividades: las del libro, sumadas por unidad
            me.$http.get(url + 'unidades_asignatura/' + localStorage.idasignatura)
                .then(r => Promise.all(lista(r).map(u => me.$http.get(url + 'actividades_libros_unidad/' + u.id_unidad_libro).then(a => lista(a).length).catch(() => 0))))
                .then(conteos => guardar('Actividades', conteos.reduce((a, b) => a + b, 0))).catch(() => guardar('Actividades', -1))
        },
        irSeleccion(vista) {
          this.$router.push(vista);
        },
        getNecesidadesEducativas(){
          let me = this
          const { idusuario,institucion_idInstitucion } = me.usuario
          NeetRepository.getNecesidadesEducativasxUsuario(idusuario,institucion_idInstitucion).then( r => {
            me.arregloAsignados = r.data
            me.necesidadCargada = true
            me.tieneNecesidad = Array.isArray(r.data) && r.data.length > 0
            try { localStorage.setItem(me.claveNecesidad(), me.tieneNecesidad ? '1' : '0') } catch (e) { /* sin espacio */ }
          })
        },
        claveNecesidad() {
          return 'curso_tiene_necesidad_' + [this.usuario.idusuario, this.usuario.institucion_idInstitucion].join('_')
        },
        objetoNecesidad(){
          return {
            titulo: 'Necesidades educativas',
            vista: '/docente/curso/necesidad/educativas',
            imagen: '@/assets/images/home/docenteHome/neet.png'
          }
        }
    },
    components: {
        'v-select': vSelect,
        EncabezadoCurso,
    },
}
</script>

<style scoped>
/* Solo acomodo (flex/grid/espaciado); el aspecto lo ponen los componentes Vuexy */
.dc-docente { margin-bottom: 18px; }
.dc-docente >>> .vx-card__body { display: flex; flex-wrap: wrap; gap: 6px 24px; padding: 10px 14px; font-size: 0.85rem; }
.dc-grid { display: grid; grid-template-columns: 1fr; gap: 14px; margin: 0; padding: 0; list-style: none; }
.dc-item { display: flex; }
.dc-tarjeta { width: 100%; margin-bottom: 0; cursor: pointer; transition: transform 0.2s ease, box-shadow 0.2s ease; }
.dc-tarjeta:hover { transform: translateY(-2px); box-shadow: 0 8px 22px rgba(15, 23, 42, 0.14); }
.dc-tarjeta:focus-visible { outline: 2px solid rgba(var(--vs-primary), 1); outline-offset: 2px; }
.dc-tarjeta-int { display: flex; align-items: center; gap: 14px; }
.dc-imagen { flex-shrink: 0; width: 68px; height: 68px; object-fit: contain; }
.dc-tarjeta-texto { flex: 1; min-width: 0; }
.dc-tarjeta-titulo { display: block; font-size: 1rem; font-weight: 600; }
.dc-cantidad { margin: 8px 0 0; white-space: nowrap; }
.dc-esqueleto { display: block; width: 110px; height: 26px; border-radius: 13px; background: rgba(128, 128, 128, 0.18); animation: dc-pulso 1.2s ease-in-out infinite; }
@keyframes dc-pulso { 50% { opacity: 0.45; } }
.dc-tarjeta-desc { display: block; margin-top: 3px; font-size: 0.82rem; line-height: 1.35; opacity: 0.7; }
.dc-flecha { flex-shrink: 0; opacity: 0.5; transition: transform 0.2s ease; }
.dc-tarjeta:hover .dc-flecha { transform: translateX(2px); }

@media (min-width: 640px) { .dc-grid { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1280px) { .dc-grid { grid-template-columns: repeat(3, 1fr); } }
@media (prefers-reduced-motion: reduce) { .dc-tarjeta, .dc-flecha, .dc-esqueleto { transition: none; animation: none; } .dc-tarjeta:hover { transform: none; } }
</style>
