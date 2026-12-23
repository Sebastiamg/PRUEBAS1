<template>
<div class="ac">
    <EncabezadoCurso titulo="Actividades" :subtitulo="nombre_curso" icono="ActivityIcon" color="ambar" regresarA="/docente/desglose_curso" />

    <!-- Unidad -->
    <vx-card class="ac-tarjeta">
        <label class="ac-label" for="ac-unidad">Seleccione una unidad</label>
        <v-select inputId="ac-unidad" class="w-full" :options="unidades" @input="getActividades()" :reduce="unidades => unidades.id_unidad_libro" label="label_unidad" v-model="unidadSelected" :clearable="false" placeholder="Seleccione una unidad" :dir="$vs.rtl ? 'rtl' : 'ltr'"></v-select>

        <vs-alert class="ac-aviso" active="true" color="primary" icon-pack="feather" icon="icon-info">Puede compartir el link de las actividades a sus estudiantes para que las resuelvan.</vs-alert>
    </vx-card>

    <!-- Actividades -->
    <section class="ac-seccion">
        <h2 class="ac-seccion-titulo">Actividades <vs-chip color="primary" transparent>{{ actividades.length }}</vs-chip></h2>

        <ul v-if="actividades.length" class="ac-lista">
            <li v-for="(item,$index) in actividades" :key="$index">
                <vx-card class="ac-fila">
                    <feather-icon icon="FileTextIcon" svgClasses="w-5 h-5" class="ac-fila-icono p-3 inline-flex rounded-full text-warning" :style="{ background: 'rgba(var(--vs-warning),.15)' }" />
                    <div class="ac-fila-texto">
                        <span class="ac-fila-titulo">{{ item.nombre_tema }}</span>
                        <span class="ac-fila-sub">pág. {{ item.page }}</span>
                    </div>
                    <vs-button color="primary" icon-pack="feather" icon="icon-link" @click="copiarLink(item)">Link</vs-button>
                </vx-card>
            </li>
        </ul>
        <vx-card v-else-if="cargado" class="ac-vacio">No hay actividades en esta unidad.</vx-card>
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
/* Solo acomodo (flex/grid/espaciado); el aspecto lo ponen los componentes Vuexy */
.ac-label { display: block; margin-bottom: 6px; font-size: 0.8rem; font-weight: 600; }
.ac-aviso { margin-top: 14px; }
.ac-seccion-titulo { display: flex; align-items: center; gap: 8px; margin: 0 0 10px; font-size: 1rem; font-weight: 600; }
.ac-lista { display: flex; flex-direction: column; gap: 10px; margin: 0; padding: 0 0 72px; list-style: none; }
.ac-fila { margin: 0; }
.ac-fila >>> .vx-card__body { display: flex; align-items: center; gap: 12px; padding: 12px 14px; }
.ac-fila-icono { flex-shrink: 0; }
.ac-fila-texto { flex: 1; min-width: 0; }
.ac-fila-titulo { display: block; font-size: 0.875rem; font-weight: 500; }
.ac-fila-sub { display: block; margin-top: 1px; font-size: 0.75rem; opacity: 0.7; }
.ac-vacio { text-align: center; font-size: 0.875rem; opacity: 0.8; }
</style>
