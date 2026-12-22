<template>
<div class="zn">
    <encabezado-curso titulo="Notas del juego" icono="AwardIcon" color="ambar" regresar-a="/docente/tipos_juegos_docente">
        <template slot="subtitulo"><b>{{ nombre_juego_calif }}</b> · Curso {{ nombre_curso_calif }} · {{ tipo_juego_calif }}</template>
        <button type="button" class="zn-btn" @click="$router.push('/docente/tipos_juegos_docente')">
            <feather-icon icon="SmileIcon" svgClasses="w-4 h-4" /> Ir a la Zona de diversión
        </button>
    </encabezado-curso>

    <div v-if="tipo_juego_calif == 'Rompecabezas'" class="zn-nota">
        <feather-icon icon="InfoIcon" svgClasses="w-5 h-5" />
        <span>La nota de este tipo de juego se muestra así: <b>cantidad de piezas . cantidad de movimientos</b>.</span>
    </div>

    <div v-if="cargando" class="zn-aviso">Cargando notas…</div>
    <div v-else-if="!calificaciones || !calificaciones.length" class="zn-vacio">
        <span class="zn-vacio-icono"><feather-icon icon="AwardIcon" svgClasses="w-6 h-6" /></span>
        <p class="zn-vacio-titulo">Todavía no hay notas en este curso</p>
        <p class="zn-desc">Cuando tus estudiantes jueguen, sus notas aparecerán aquí.</p>
    </div>
    <div v-else class="zn-tarjeta">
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
    </div>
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

<style>
    .btnwizard{
        width: 65px;
        height: 65px;
        font-size: 22px;
        padding: 0px;
        border-radius: 100%;
        border: 2px solid rgb(29, 90, 182);
        background-color: white;
        color: rgb(29, 90, 182);
        cursor: pointer;
    }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .btnwizard { background-color: #171e49; }
/* ==== fin modo oscuro ==== */
</style>

<style scoped>
.zn{ max-width: 1100px; }
.zn-desc{ margin: 2px 0 0; font-size: 0.875rem; color: #64748b; }
.zn-btn{ display: inline-flex; align-items: center; gap: 6px; height: 38px; padding: 0 16px; font-family: inherit; font-size: 0.85rem; font-weight: 600; color: #334155; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; cursor: pointer; transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease; }
.zn-btn:hover{ color: #0369a1; background: #f0f9ff; border-color: #7dd3fc; }
.zn-nota{ display: flex; align-items: flex-start; gap: 10px; margin-bottom: 16px; padding: 12px 14px; font-size: 0.875rem; color: #92400e; background: #fffbeb; border: 1px solid #fde68a; border-radius: 12px; }
.zn-aviso{ padding: 24px; text-align: center; font-size: 0.875rem; color: #64748b; }
.zn-vacio{ display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 32px 16px; text-align: center; border: 1px dashed #cbd5e1; border-radius: 16px; background: #fff; }
.zn-vacio-icono{ display: grid; place-items: center; width: 48px; height: 48px; border-radius: 999px; background: #f1f5f9; color: #94a3b8; }
.zn-vacio-titulo{ margin: 0; font-weight: 600; color: #334155; }
.zn-tarjeta{ padding: 8px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .zn-desc { color: #c2c6dc; }
body.theme-dark .zn-btn { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .zn-btn:hover { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); border-color: hsla(199,70%,60%,.45); }
body.theme-dark .zn-nota { color: hsl(23,75%,74%); background: hsla(48,100%,60%,.16); border: 1px solid hsla(48,70%,60%,.45); }
body.theme-dark .zn-aviso { color: #c2c6dc; }
body.theme-dark .zn-vacio { border: 1px dashed #414561; background: #171e49; }
body.theme-dark .zn-vacio-icono { background: #222a5c; color: #9aa3c7; }
body.theme-dark .zn-vacio-titulo { color: #ebeefd; }
body.theme-dark .zn-tarjeta { background: #171e49; border: 1px solid #414561; }
/* ==== fin modo oscuro ==== */
</style>
