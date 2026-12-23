<template>
<div class="zn">
    <encabezado-curso titulo="Notas del juego" icono="AwardIcon" color="ambar" regresar-a="/docente/tipos_juegos_docente">
        <template slot="subtitulo"><b>{{ nombre_juego_calif }}</b> · Curso {{ nombre_curso_calif }} · {{ tipo_juego_calif }}</template>
        <vs-button color="primary" type="border" icon-pack="feather" icon="icon-play-circle" @click="$router.push('/docente/tipos_juegos_docente')">Ir a la Zona de diversión</vs-button>
    </encabezado-curso>

    <vs-alert v-if="tipo_juego_calif == 'Rompecabezas'" class="zn-nota" active="true" color="warning" icon-pack="feather" icon="icon-info">
        La nota de este tipo de juego se muestra así: <b>cantidad de piezas . cantidad de movimientos</b>.
    </vs-alert>

    <div v-if="cargando" class="zn-aviso">Cargando notas…</div>
    <vx-card v-else-if="!calificaciones || !calificaciones.length">
        <div class="zn-vacio">
            <feather-icon icon="AwardIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="{ background: 'rgba(var(--vs-primary),.15)' }" />
            <p class="zn-vacio-titulo">Todavía no hay notas en este curso</p>
            <p class="zn-desc">Cuando tus estudiantes jueguen, sus notas aparecerán aquí.</p>
        </div>
    </vx-card>
    <vx-card v-else>
        <vs-table stripe pagination max-items="25" search :data="calificaciones">
            <template slot="thead">
                <vs-th>Estudiante</vs-th>
                <vs-th>Cédula</vs-th>
                <vs-th>Calificaciones</vs-th>
            </template>

            <template slot-scope="{data}">
            <vs-tr :data="tr" :key="indextr" v-for="(tr, indextr) in data">
                <vs-td>
                    {{data[indextr].nombres}} {{data[indextr].apellidos}}
                </vs-td>
                <vs-td>
                    {{data[indextr].cedula}}
                </vs-td>
                <vs-td :data="item" :key="index" v-for="(item, index) in data[indextr].calificaciones">
                    {{item.calificacion}}
                </vs-td>
            </vs-tr>
            </template>
        </vs-table>
    </vx-card>
</div>
</template>


<script>
    import flatPickr from 'vue-flatpickr-component';
    import 'flatpickr/dist/flatpickr.css';
    import Vue from 'vue'
    import axios from 'axios'
    import vSelect from 'vue-select'
    import moment from 'moment'
    import $ from 'jquery'
    import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
    export default {
        data(){
            return {
                calificaciones: [],
                cargando: true,
                usuario: [],
                tabActivo: 1,
                id_juego: '',
                id_tipo_juego: '',
                nombre_tipo_juego: '',
                juegoElimin: [],
                activePromptEliminar: false,
                url_juego: '',
                nombre_juego_calif: '',
                tipo_juego_calif: '',
                nombre_curso_calif: '',
            }
        },
        components: {
                'v-select': vSelect,
                flatPickr,
                EncabezadoCurso,
        },
        created(){
            let me = this
            me.usuario = JSON.parse(localStorage.getItem('usuario'));
            me.id_tipo_juego = localStorage.getItem('id_tipo_juego')
            me.nombre_tipo_juego = localStorage.getItem('nombre_tipo_juego')
        },
        mounted() {
            let me = this
            me.nombre_juego_calif = localStorage.nombre_juego_calif
            me.tipo_juego_calif = localStorage.tipo_juego_calif
            me.nombre_curso_calif = localStorage.nombre_curso_calif
            me.getCalificaciones()
        },
        methods: {
            getCalificaciones(){
                let me = this
                me.$vs.loading()
                const formData = new FormData();
                formData.append('codigo', localStorage.codigo_calif);
                formData.append('id_juego', localStorage.id_curso_calif);
                this.$http.post(this.$server_url+'j_juegos_tipo_curso_doc', formData)
                .then(res => {
                    me.calificaciones = res.data.items;
                    me.cargando = false
                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    console.log(error);
                    me.cargando = false
                    me.$vs.loading.close()
                })
            },
            openConfirmEliminar(){
                let me = this;
                me.activePromptEliminar = true;
            },
        },
    }
</script>

<style scoped>
/* Solo acomodo (flex/grid/espaciado); el aspecto lo ponen los componentes Vuexy */
.zn { max-width: 1100px; padding-bottom: 72px; }
.zn-desc { margin: 2px 0 0; font-size: 0.875rem; opacity: 0.7; }
.zn-nota { margin-bottom: 16px; }
.zn-aviso { padding: 24px; text-align: center; font-size: 0.875rem; opacity: 0.7; }
.zn-vacio { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 16px; text-align: center; }
.zn-vacio-titulo { margin: 0; font-weight: 600; }
</style>
