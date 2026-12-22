<template>
<div :class="desdeModal == 1 ? 'nv nv-modal' : 'nv'">
    <encabezado-curso v-if="desdeModal != 1" :titulo="editando ? 'Editar curso' : 'Nuevo curso'"
        :subtitulo="editando ? 'Cambia los datos del curso.' : 'Escribe el grado, el área, la asignatura y el paralelo.'"
        icono="UsersIcon" color="azul" regresar-a="/docente/libros2" />

    <form class="nv-form" novalidate @submit.prevent="enviar">
        <div class="nv-fila">
            <div class="nv-campo nv-campo-grande">
                <label class="nv-label" for="nv-nombre">Grado *</label>
                <input id="nv-nombre" ref="nombre" v-model="nombre" class="nv-input" :class="{ 'nv-input-error': intento && !nombre.trim() }" type="text" maxlength="100" placeholder="Ej.: Octavo" autocomplete="off">
            </div>
            <div class="nv-campo nv-campo-chico">
                <label class="nv-label" for="nv-aula">Paralelo *</label>
                <input id="nv-aula" v-model="aula" class="nv-input" :class="{ 'nv-input-error': intento && !aula.trim() }" type="text" maxlength="20" placeholder="Ej.: A" autocomplete="off">
            </div>
        </div>

        <div class="nv-campo">
            <label class="nv-label" for="nv-seccion">Área *</label>
            <input id="nv-seccion" v-model="seccion" class="nv-input" :class="{ 'nv-input-error': intento && !seccion.trim() }" type="text" maxlength="100" placeholder="Ej.: Estudios Sociales" autocomplete="off">
        </div>

        <!-- Asignatura (los usuarios del grupo 16 la reciben de la pantalla anterior) -->
        <div v-if="usuario.id_group != 16" class="nv-campo">
            <label class="nv-label" for="nv-asignatura">Asignatura *</label>
            <div class="nv-asig">
                <v-select id="nv-asignatura" class="nv-select" :class="{ 'nv-select-error': intento && !asignaturaElegida }" v-model="asignaturaSelected" :options="asignaturas" :dir="$vs.rtl ? 'rtl' : 'ltr'" placeholder="Elige la asignatura" append-to-body :calculate-position="posicionLista" />
                <button type="button" class="nv-btn nv-btn-sec" :aria-expanded="String(otraActivo)" @click="otraActivo = !otraActivo">Otra</button>
            </div>
        </div>

        <!-- Crear otra asignatura -->
        <div v-if="otraActivo" class="nv-otra">
            <p class="nv-aviso">
                <feather-icon icon="AlertTriangleIcon" svgClasses="w-5 h-5" class="nv-aviso-icono" />
                <span>
                    Antes de crear otra asignatura, verifica nuevamente en el listado de asignaturas.
                    Las asignaturas de naturales, sociales, lengua, matemática, computación y ECA que ya pertenecen a Prolipa serán eliminadas por un administrador.
                    Para más información escríbenos a soporte@prolipa.com.ec
                </span>
            </p>
            <label class="nv-label" for="nv-otra-nombre">Nombre de la asignatura</label>
            <div class="nv-asig">
                <input id="nv-otra-nombre" v-model="nombre_otra_asignatura" class="nv-input" type="text" maxlength="100" placeholder="Especifica la asignatura" autocomplete="off" @keydown.enter.prevent="crearOtraAsignatura">
                <button type="button" class="nv-btn nv-btn-pri" :disabled="!nombre_otra_asignatura.trim() || creandoAsignatura" @click="crearOtraAsignatura">{{ creandoAsignatura ? 'Guardando…' : 'Guardar' }}</button>
            </div>
        </div>

        <p v-if="intento && faltan" class="nv-error" role="alert">{{ faltan }}</p>

        <div class="nv-acciones">
            <button type="button" class="nv-btn nv-btn-sec" @click="cancelar">Cancelar</button>
            <button type="submit" class="nv-btn nv-btn-pri" :disabled="guardando">{{ guardando ? 'Guardando…' : (editando ? 'Guardar cambios' : 'Crear curso') }}</button>
        </div>
    </form>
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
        this.$nextTick(() => { if (this.$refs.nombre) this.$refs.nombre.focus() })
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
.nv { max-width: 720px; }
.nv-form { display: flex; flex-direction: column; gap: 16px; padding: 22px; text-align: left; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.nv-modal .nv-form { padding: 4px 6px 8px; border: 0; border-radius: 0; box-shadow: none; }
.nv-fila { display: flex; gap: 12px; }
.nv-campo { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.nv-campo-grande { flex: 2; }
.nv-campo-chico { flex: 1; }
.nv-label { font-size: 0.8rem; font-weight: 600; color: #475569; }
.nv-input { width: 100%; height: 40px; padding: 9px 12px; font-family: inherit; font-size: 0.9rem; color: #0f172a; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; outline: none; transition: border-color 0.15s ease, box-shadow 0.15s ease; }
.nv-input::placeholder { color: #94a3b8; }
.nv-input:focus { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.nv-input-error { border-color: #ef4444; }
.nv-asig { display: flex; gap: 8px; align-items: stretch; }
.nv-asig .nv-select { flex: 1; min-width: 0; }
.nv-select >>> .vs__dropdown-toggle { min-height: 40px; border-color: #cbd5e1; border-radius: 10px; }
.nv-select-error >>> .vs__dropdown-toggle { border-color: #ef4444; }
.nv-otra { display: flex; flex-direction: column; gap: 8px; padding: 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; }
.nv-aviso { display: flex; gap: 10px; margin: 0 0 4px; padding: 10px 12px; font-size: 0.82rem; line-height: 1.45; color: #92400e; background: #fffbeb; border: 1px solid #fde68a; border-radius: 10px; }
.nv-aviso-icono { flex-shrink: 0; display: flex; margin-top: 1px; color: #d97706; }
.nv-error { margin: 0; padding: 10px 12px; font-size: 0.85rem; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 10px; }
.nv-acciones { display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px; padding-top: 14px; border-top: 1px solid #eef2f7; }
.nv-btn { padding: 9px 18px; font-size: 0.875rem; font-weight: 500; white-space: nowrap; border: 1px solid transparent; border-radius: 10px; cursor: pointer; }
.nv-btn-sec { color: #475569; background: #fff; border-color: #cbd5e1; }
.nv-btn-sec:hover { background: #f8fafc; }
.nv-btn-pri { color: #fff; background: #0284c7; }
.nv-btn-pri:hover:not(:disabled) { background: #0369a1; }
.nv-btn-pri:disabled { opacity: 0.6; cursor: not-allowed; }
@media (max-width: 480px) { .nv-fila { flex-direction: column; } }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .nv-form { background: #171e49; border: 1px solid #414561; }
body.theme-dark .nv-label { color: #c2c6dc; }
body.theme-dark .nv-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .nv-input::placeholder { color: #9aa3c7; }
body.theme-dark .nv-select >>> .vs__dropdown-toggle { border-color: #414561; }
body.theme-dark .nv-otra { background: #1b2252; border: 1px solid #414561; }
body.theme-dark .nv-aviso { color: hsl(23,75%,74%); background: hsla(48,100%,60%,.16); border: 1px solid hsla(48,70%,60%,.45); }
body.theme-dark .nv-aviso-icono { color: hsl(32,75%,74%); }
body.theme-dark .nv-error { color: hsl(0,75%,74%); background: hsla(0,86%,60%,.16); border: 1px solid hsla(0,70%,60%,.45); }
body.theme-dark .nv-acciones { border-top: 1px solid #414561; }
body.theme-dark .nv-btn-sec { color: #c2c6dc; background: #171e49; border-color: #414561; }
body.theme-dark .nv-btn-sec:hover { background: #1b2252; }
/* ==== fin modo oscuro ==== */
</style>
