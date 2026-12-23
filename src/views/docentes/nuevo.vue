<template>
<div :class="desdeModal == 1 ? 'nv nv-modal' : 'nv'">
    <encabezado-curso v-if="desdeModal != 1" :titulo="editando ? 'Editar curso' : 'Nuevo curso'"
        :subtitulo="editando ? 'Cambia los datos del curso.' : 'Escribe el grado, el área, la asignatura y el paralelo.'"
        icono="UsersIcon" color="azul" regresar-a="/docente/libros2" />

    <component :is="desdeModal == 1 ? 'div' : 'vx-card'">
    <form class="nv-form" novalidate @submit.prevent="enviar">
        <div class="nv-fila">
            <vs-input ref="nombre" v-model="nombre" class="nv-campo-grande" label="Grado *" :danger="intento && !nombre.trim()" maxlength="100" placeholder="Ej.: Octavo" autocomplete="off" />
            <vs-input v-model="aula" class="nv-campo-chico" label="Paralelo *" :danger="intento && !aula.trim()" maxlength="20" placeholder="Ej.: A" autocomplete="off" />
        </div>

        <vs-input v-model="seccion" class="w-full" label="Área *" :danger="intento && !seccion.trim()" maxlength="100" placeholder="Ej.: Estudios Sociales" autocomplete="off" />

        <!-- Asignatura (los usuarios del grupo 16 la reciben de la pantalla anterior) -->
        <div v-if="usuario.id_group != 16" class="nv-campo">
            <label class="vs-input--label" for="nv-asignatura">Asignatura *</label>
            <div class="nv-asig">
                <v-select id="nv-asignatura" class="nv-select" :class="{ 'nv-select-error': intento && !asignaturaElegida }" v-model="asignaturaSelected" :options="asignaturas" :dir="$vs.rtl ? 'rtl' : 'ltr'" placeholder="Elige la asignatura" append-to-body :calculate-position="posicionLista" />
                <vs-button color="primary" type="border" :aria-expanded="String(otraActivo)" @click="otraActivo = !otraActivo">Otra</vs-button>
            </div>
        </div>

        <!-- Crear otra asignatura -->
        <div v-if="otraActivo" class="nv-otra">
            <vs-alert active="true" color="warning" icon-pack="feather" icon="icon-alert-triangle">
                Antes de crear otra asignatura, verifica nuevamente en el listado de asignaturas.
                Las asignaturas de naturales, sociales, lengua, matemática, computación y ECA que ya pertenecen a Prolipa serán eliminadas por un administrador.
                Para más información escríbenos a soporte@prolipa.com.ec
            </vs-alert>
            <div class="nv-asig">
                <vs-input v-model="nombre_otra_asignatura" class="nv-campo-grande" label="Nombre de la asignatura" maxlength="100" placeholder="Especifica la asignatura" autocomplete="off" @keydown.enter.prevent="crearOtraAsignatura" />
                <vs-button color="primary" :disabled="!nombre_otra_asignatura.trim() || creandoAsignatura" @click="crearOtraAsignatura">{{ creandoAsignatura ? 'Guardando…' : 'Guardar' }}</vs-button>
            </div>
        </div>

        <vs-alert v-if="intento && faltan" active="true" color="danger" icon-pack="feather" icon="icon-alert-circle" role="alert">{{ faltan }}</vs-alert>

        <div class="nv-acciones">
            <vs-button color="primary" type="border" @click="cancelar">Cancelar</vs-button>
            <vs-button color="primary" button="submit" :disabled="guardando">{{ guardando ? 'Guardando…' : (editando ? 'Guardar cambios' : 'Crear curso') }}</vs-button>
        </div>
    </form>
    </component>
</div>
</template>

<script>
import Vue from 'vue'
import axios from 'axios'
import vSelect from 'vue-select'
import 'vue-select/dist/vue-select.css';
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
Vue.use(axios)

const sinValor = (v) => !v || v === 'undefined' || v === 'null'

export default {
    components: { 'v-select': vSelect, EncabezadoCurso },
    props: {
        // 1 = se muestra dentro de una ventana (modal) en vez de como pantalla
        desdeModal: {
            type: Number,
            default: 0
        },
        // En ventana: id del curso a editar (vacío = crear)
        idCursoEditar: {
            type: [String, Number],
            default: ''
        },
        // En ventana: parte con la asignatura que el docente tiene abierta (como en Zona de diversión)
        usarAsignaturaActual: {
            type: Boolean,
            default: true
        },
    },
    data() {
        return {
            nombre: '',
            seccion: '',
            materia: '',
            aula: '',
            usuario: {},
            idcurso: '',
            editando: false,
            asignaturas: [],
            asignaturaSelected: null,
            otraActivo: false,
            nombre_otra_asignatura: '',
            intento: false,
            guardando: false,
            creandoAsignatura: false,
        }
    },
    computed: {
        asignaturaElegida() {
            return !!(this.asignaturaSelected && this.asignaturaSelected.id)
        },
        faltan() {
            if (!this.nombre.trim() || !this.aula.trim() || !this.seccion.trim()) return 'Escribe el grado, el área y el paralelo.'
            if (this.usuario.id_group != 16 && !this.asignaturaElegida) return 'Elige la asignatura.'
            return ''
        },
    },
    created() {
        const me = this
        this.usuario = JSON.parse(localStorage.getItem('usuario')) || {}
        const idEditar = this.desdeModal == 1 ? this.idCursoEditar : localStorage.idcurso
        this.editando = !sinValor(idEditar)
        if (this.editando) {
            this.$http.get(this.$server_url + 'curso/' + idEditar)
                .then(function (response) {
                    me.idcurso = response.data.idcurso
                    me.nombre = response.data.nombre || ''
                    me.seccion = response.data.seccion || ''
                    me.materia = response.data.materia
                    me.aula = response.data.aula || ''
                    me.asignaturaSelected = { id: localStorage.idasignatura, label: localStorage.nombreasignatura }
                })
                .catch(function () {
                    me.$f_notificacion('No se pudieron cargar los datos del curso.', 'danger', 'icon-alert-triangle')
                })
        }
        if (this.desdeModal == 1 && this.usarAsignaturaActual && !this.editando) {
            this.asignaturaSelected = { id: localStorage.idasignatura, label: localStorage.nombreasignatura }
        }
    },
    mounted() {
        this.getAsignaturas()
        this.$nextTick(() => { const c = this.$refs.nombre; if (c && c.$refs.vsinput) c.$refs.vsinput.focus() })
    },
    methods: {
        // La lista se dibuja fuera de la ventana para que no se corte
        posicionLista(lista, componente, { width }) {
            lista.style.width = width
            const r = componente.$refs.toggle.getBoundingClientRect()
            lista.style.position = 'fixed'
            lista.style.top = r.bottom + 'px'
            lista.style.left = r.left + 'px'
        },
        cancelar() {
            if (this.desdeModal == 1) this.$emit('changeReturn', 0)
            else this.$router.go(-1)
        },
        getAsignaturas() {
            const me = this
            this.$http.get(this.$server_url + 'asignaturasDoc/' + me.usuario.idusuario).then(res => {
                me.asignaturas = res.data;
            })
            .catch(function (error) {
                console.log(error);
            })
        },
        enviar() {
            const me = this
            me.intento = true
            if (me.faltan || me.guardando) return
            me.guardando = true

            let formData = new FormData();
            formData.append("idusuario", me.usuario.idusuario);
            formData.append("idcurso", me.idcurso);
            formData.append("nombre", me.nombre.trim());
            formData.append("seccion", me.seccion.trim());
            formData.append("materia", '---');
            formData.append("aula", me.aula.trim());
            if (me.usuario.id_group == 16) {
                formData.append('id_asignatura', localStorage.idasignatura)
            } else {
                formData.append("id_asignatura", me.asignaturaSelected.id);
            }
            this.$http.post(this.$server_url + 'curso', formData)
                .then(function () {
                    me.$f_notificacion(me.editando ? 'Curso actualizado con éxito' : 'Curso creado con éxito')
                    if (me.desdeModal == 1) me.$emit('changeReturn', 1)
                    else me.$router.go(-1)
                })
                .catch(function () {
                    me.guardando = false
                    me.$f_notificacion('No se pudo guardar el curso. Intenta de nuevo.', 'danger', 'icon-alert-triangle')
                })
        },
        crearOtraAsignatura() {
            const me = this
            if (!me.nombre_otra_asignatura.trim() || me.creandoAsignatura) return
            let formData = new FormData();

            formData.append('otraAsignatura', "yes");
            formData.append('nombreasignatura', me.nombre_otra_asignatura.trim());
            formData.append('area_idarea', 83);
            formData.append('nivel_idnivel', 30);
            formData.append('tipo_asignatura', 0);
            me.creandoAsignatura = true
            this.$http.post(this.$server_url + 'asignatura', formData)
            .then(function (res) {
                me.asignaturaSelected = { id: res.data.idasignatura, label: res.data.nombreasignatura }
                me.asignaturaDocente(res.data.idasignatura)
            })
            .catch(function () {
                me.creandoAsignatura = false
                me.$f_notificacion('No se pudo crear la asignatura.', 'danger', 'icon-alert-triangle')
            })
        },
        asignaturaDocente(id_asignatura) {
            const me = this
            let formData = new FormData();
            formData.append('usuario_idusuario', me.usuario.idusuario);
            formData.append('asignatura_idasignatura', id_asignatura);

            this.$http.post(this.$server_url + 'guardar_asignatura_usuario', formData)
            .then(function () {
                me.getAsignaturas()
                me.nombre_otra_asignatura = ''
                me.otraActivo = false
                me.$f_notificacion('Asignatura creada y seleccionada')
            })
            .catch(function () {
                me.$f_notificacion('La asignatura se creó, pero no se pudo asignar a tu usuario.', 'warning', 'icon-alert-triangle')
            })
            .finally(function () { me.creandoAsignatura = false })
        }
    },
}
</script>

<style>
/* lista de asignaturas (se dibuja en el body): por encima de la ventana */
body > .vs__dropdown-menu { z-index: 60000; }
</style>

<style scoped>
/* Solo acomodo: campos, botones y avisos son de Vuexy */
.nv { max-width: 720px; }
.nv-form { display: flex; flex-direction: column; gap: 16px; text-align: left; }
.nv-fila { display: flex; gap: 12px; }
.nv-campo { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.nv-campo-grande { flex: 2; min-width: 0; }
.nv-campo-chico { flex: 1; min-width: 0; }
.nv-asig { display: flex; gap: 8px; align-items: flex-end; }
.nv-asig .nv-select { flex: 1; min-width: 0; align-self: stretch; }
.nv-select-error >>> .vs__dropdown-toggle { border-color: rgba(var(--vs-danger), 1); }
.nv-otra { display: flex; flex-direction: column; gap: 10px; }
.nv-acciones { display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px; }
@media (max-width: 480px) { .nv-fila { flex-direction: column; } }
</style>
