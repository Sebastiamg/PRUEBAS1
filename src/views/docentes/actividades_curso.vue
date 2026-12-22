<template>
<div class="ac">
    <EncabezadoCurso titulo="Actividades" :subtitulo="nombre_curso" icono="ActivityIcon" color="ambar" regresarA="/docente/desglose_curso" />

    <!-- Unidad -->
    <section class="ac-tarjeta">
        <label class="ac-label" for="ac-unidad">Seleccione una unidad</label>
        <v-select inputId="ac-unidad" class="ac-select" :options="unidades" @input="getActividades()" :reduce="unidades => unidades.id_unidad_libro" label="label_unidad" v-model="unidadSelected" :clearable="false" placeholder="Seleccione una unidad"></v-select>

        <div class="ac-aviso">
            <feather-icon icon="InfoIcon" svgClasses="w-4 h-4" />
            <span>Puede compartir el link de las actividades a sus estudiantes para que las resuelvan.</span>
        </div>
    </section>

    <!-- Actividades -->
    <section class="ac-seccion">
        <h2 class="ac-seccion-titulo">Actividades <span class="ac-cuenta">{{ actividades.length }}</span></h2>

        <ul v-if="actividades.length" class="ac-lista">
            <li v-for="(item,$index) in actividades" :key="$index" class="ac-fila">
                <span class="ac-fila-icono"><feather-icon icon="FileTextIcon" svgClasses="w-5 h-5" /></span>
                <span class="ac-fila-texto">
                    <span class="ac-fila-titulo">{{ item.nombre_tema }}</span>
                    <span class="ac-fila-sub">pág. {{ item.page }}</span>
                </span>
                <button type="button" class="ac-btn ac-btn-pri" @click="copiarLink(item)">
                    <feather-icon icon="LinkIcon" svgClasses="w-4 h-4" /> Link
                </button>
            </li>
        </ul>
        <div v-else-if="cargado" class="ac-vacio">No hay actividades en esta unidad.</div>
    </section>
</div>
</template>


<script>
import Vue from 'vue'
import axios from 'axios'
import vSelect from 'vue-select'
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
Vue.use(axios)

export default {
    data() {
        return {
            usuario: [],
            unidades: [],
            actividades: [],
            idasignatura: '',
            unidades: [],
            unidadSelected: '',
            carpeta: '',
            nombre_curso: '',
            cargado: false,
        }
    },
    created() {
        this.usuario = JSON.parse(localStorage.getItem('usuario'));
        this.idasignatura = localStorage.idasignatura
        this.nombre_curso = localStorage.nombre_curso
        this.getUnidades()
    },
    computed: {},
    methods: {
        getUnidades() {
            let me = this
            me.$vs.loading()
            this.$http.get(this.$server_url+'unidades_asignatura/' + me.idasignatura)
                .then(function (response) {
                    me.unidades = response.data
                    me.carpeta = response.data[0].weblibro
                    me.unidadSelected = response.data[0].id_unidad_libro
                    me.$vs.loading.close()
                    me.getActividades()
                })
                .catch(function (error) {
                    me.$vs.loading.close()
                    me.cargado = true
                })
        },
        getActividades() {
            let me = this
            me.$vs.loading()
            this.$http.get(this.$server_url+'actividades_libros_unidad/' + me.unidadSelected)
                .then(function (response) {
                    me.actividades = response.data
                    me.cargado = true
                    me.$vs.loading.close()
                })
                .catch(function (error) { me.cargado = true })
        },
        copiarLink(item) {
            let me = this
            let host = location.protocol + '//' + location.hostname +':'+ location.port

            let ruta = host +'/actividades_digitales/'+ me.carpeta + '²actividades²' + item.link + '.html'
            let link = this.$data_url+'archivos/upload/libro/' + ruta
            var aux = document.createElement("input");
            aux.setAttribute("value", ruta);
            document.body.appendChild(aux);
            aux.select();

            try {
                var status = document.execCommand('copy');
                if (!status) {
                    me.$vs.notify({
                        text: 'Error al copiar el link',
                        color: 'warning',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    })
                } else {
                    me.$vs.notify({
                        text: 'Link copiado',
                        color: 'success',
                        iconPack: 'feather',
                        icon: 'icon-check'
                    })
                }
            } catch (err) {
                console.log('No se pudo copiar');
            }

            document.body.removeChild(aux);
        }
    },
    components: {
        'v-select': vSelect,
        EncabezadoCurso
    },
    mounted() {

    }
}
</script>

<style scoped>
.ac-tarjeta { padding: 16px; margin-bottom: 20px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.ac-label { display: block; margin-bottom: 6px; font-size: 0.8rem; font-weight: 600; color: #475569; }
.ac-aviso { display: flex; align-items: flex-start; gap: 8px; margin-top: 14px; padding: 10px 12px; font-size: 0.82rem; color: #0369a1; background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 10px; }
.ac-aviso > span:first-child { flex-shrink: 0; margin-top: 1px; }

.ac-seccion-titulo { display: flex; align-items: center; gap: 8px; margin: 0 0 10px; font-size: 1rem; font-weight: 600; color: #0f172a; }
.ac-cuenta { padding: 1px 8px; font-size: 0.72rem; font-weight: 600; color: #64748b; background: #f1f5f9; border-radius: 999px; }
.ac-lista { margin: 0; padding: 0; list-style: none; overflow: hidden; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.ac-fila { display: flex; align-items: center; gap: 12px; padding: 12px 14px; }
.ac-fila + .ac-fila { border-top: 1px solid #f1f5f9; }
.ac-fila:hover { background: #f8fafc; }
.ac-fila-icono { flex-shrink: 0; display: grid; place-items: center; width: 36px; height: 36px; color: #b45309; background: #fffbeb; border-radius: 10px; }
.ac-fila-texto { flex: 1; min-width: 0; }
.ac-fila-titulo { display: block; font-size: 0.875rem; font-weight: 500; color: #0f172a; }
.ac-fila-sub { display: block; margin-top: 1px; font-size: 0.75rem; color: #64748b; }
.ac-btn { display: inline-flex; flex-shrink: 0; align-items: center; gap: 6px; padding: 6px 12px; font-family: inherit; font-size: 0.8rem; font-weight: 500; color: #334155; background: #fff; border: 1px solid #cbd5e1; border-radius: 8px; cursor: pointer; transition: background 0.15s ease, border-color 0.15s ease; }
.ac-btn-pri { color: #fff; background: #0284c7; border-color: #0284c7; }
.ac-btn-pri:hover { background: #0369a1; border-color: #0369a1; }
.ac-vacio { padding: 28px 16px; font-size: 0.875rem; color: #64748b; text-align: center; border: 1px dashed #cbd5e1; border-radius: 14px; }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .ac-tarjeta { background: #171e49; border: 1px solid #414561; }
body.theme-dark .ac-label { color: #c2c6dc; }
body.theme-dark .ac-aviso { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); border: 1px solid hsla(201,70%,60%,.45); }
body.theme-dark .ac-seccion-titulo { color: #ebeefd; }
body.theme-dark .ac-cuenta { color: #c2c6dc; background: #222a5c; }
body.theme-dark .ac-lista { background: #171e49; border: 1px solid #414561; }
body.theme-dark .ac-fila + .ac-fila { border-top: 1px solid #414561; }
body.theme-dark .ac-fila:hover { background: #1b2252; }
body.theme-dark .ac-fila-icono { color: hsl(26,75%,74%); background: hsla(48,100%,60%,.16); }
body.theme-dark .ac-fila-titulo { color: #ebeefd; }
body.theme-dark .ac-fila-sub { color: #c2c6dc; }
body.theme-dark .ac-btn { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .ac-vacio { color: #c2c6dc; border: 1px dashed #414561; }
/* ==== fin modo oscuro ==== */
</style>

<style>
/* vue-select dentro de la tarjeta de actividades */
.ac .ac-select .vs__dropdown-toggle { min-height: 40px; padding: 0 4px; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; }
.ac .ac-select.vs--open .vs__dropdown-toggle { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.ac .ac-select .vs__selected, .ac .ac-select .vs__search { font-size: 0.9rem; color: #0f172a; }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .ac .ac-select .vs__dropdown-toggle { background: #171e49; border: 1px solid #414561; }
body.theme-dark .ac .ac-select .vs__selected,
body.theme-dark .ac .ac-select .vs__search { color: #ebeefd; }
/* ==== fin modo oscuro ==== */
</style>
