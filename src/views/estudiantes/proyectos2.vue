<template>
<div class="ce-proyectos">
    <encabezado-curso titulo="Proyectos" :subtitulo="subtituloCurso" icono="BriefcaseIcon" color="violeta" regresar-a="/estudiante/cursos" />

    <div v-if="!cargando && proyectos_asignados.length > 1" class="ce-barra">
        <span class="ce-contador">{{ proyectos_asignados.length }} proyectos</span>
        <ToggleVista v-model="vista" clave="proyectos" />
    </div>

    <!-- Cargando -->
    <div v-if="cargando" class="ce-grid" :class="{ 'ce-lista': vista === 'lista' }" aria-busy="true" aria-label="Cargando proyectos">
        <vx-card v-for="n in 3" :key="'sk' + n" class="ce-tarjeta ce-esqueleto">
            <div class="ce-tarjeta-in"><span class="ce-sk ce-sk-icono"></span><span class="ce-sk ce-sk-linea"></span><span class="ce-sk ce-sk-linea ce-sk-corta"></span><span class="ce-sk ce-sk-boton"></span></div>
        </vx-card>
    </div>

    <div v-else-if="proyectos_asignados.length > 0" class="ce-grid" :class="{ 'ce-lista': vista === 'lista' }" aria-label="Proyectos asignados">
        <vx-card v-for="(tr, indextr) in proyectos_asignados" :key="indextr" class="ce-tarjeta">
            <div class="ce-tarjeta-in">
                <div class="ce-tarjeta-cab">
                    <vs-avatar color="primary" icon-pack="feather" icon="icon-briefcase" size="44px" class="flex-shrink-0" />
                    <div class="ce-tarjeta-texto">
                        <h5 class="ce-nombre">{{ tr.nombre }}</h5>
                        <p class="ce-area"><feather-icon icon="CalendarIcon" svgClasses="w-4 h-4" class="mr-1" /> Asignado: {{ fechaLarga(tr.updated_at) }}</p>
                    </div>
                </div>
                <p v-if="tr.descripcion" class="ce-desc">{{ tr.descripcion }}</p>

                <div class="ce-estado">
                    <template v-if="calificaciones[indextr] != undefined">
                        <vs-chip v-if="calificaciones[indextr] && calificaciones[indextr].calificacion != null" color="success"><feather-icon icon="AwardIcon" svgClasses="w-4 h-4" class="mr-1" /> Nota: {{ calificaciones[indextr].calificacion }}</vs-chip>
                        <vs-chip v-else color="warning"><feather-icon icon="ClockIcon" svgClasses="w-4 h-4" class="mr-1" /> Pendiente de calificación</vs-chip>
                    </template>
                    <vs-chip v-else><feather-icon icon="MinusCircleIcon" svgClasses="w-4 h-4" class="mr-1" /> Aún sin respuestas</vs-chip>
                    <vs-chip v-if="tr.estado == 0" color="danger"><feather-icon icon="LockIcon" svgClasses="w-4 h-4" class="mr-1" /> Suspendido</vs-chip>
                </div>

                <div class="ce-acciones">
                    <vs-button class="ce-btn-ver" color="primary" icon-pack="feather" icon="icon-edit" @click="verProyecto(tr)">{{ calificaciones[indextr] && calificaciones[indextr].calificacion != null ? 'Ver proyecto' : 'Ver y responder' }}</vs-button>
                    <vs-button v-if="calificaciones[indextr] && calificaciones[indextr].calificacion != null" color="primary" type="border" icon-pack="feather" icon="icon-message-square" @click="verComentario(calificaciones[indextr])">Ver comentario</vs-button>
                </div>
            </div>
        </vx-card>
    </div>

    <vx-card v-else class="ce-vacio">
        <vs-avatar color="primary" icon-pack="feather" icon="icon-briefcase" size="52px" />
        <h5 class="ce-vacio-titulo">Aún no tienes proyectos</h5>
        <p class="ce-vacio-texto">Tu docente todavía no te ha asignado ningún proyecto integrador.</p>
    </vx-card>

    <!-- Comentario del docente -->
    <vs-popup class="ce-popup" title="Comentario de tu docente" :active.sync="modalCalificacion">
        <div v-if="modalCalificacion" class="ce-comentario">
            <vs-chip v-if="tmpNota !== null && tmpNota !== undefined" color="success" class="ce-nota"><feather-icon icon="AwardIcon" svgClasses="w-4 h-4" class="mr-1" /> Tu nota: {{ tmpNota }}</vs-chip>
            <vs-alert :active="true" color="primary" icon-pack="feather" icon="icon-message-square" title="Comentario" class="ce-comentario-texto">{{ tmpComentarioProfesor || 'Tu docente no dejó comentarios.' }}</vs-alert>
        </div>
        <div class="ce-popup-botones"><vs-button color="primary" @click="modalCalificacion = false">Entendido</vs-button></div>
    </vs-popup>
</div>
</template>

<script>
import historicoMixin from "@/mixins/historicomix";
import Vue from 'vue'
import axios from 'axios'
import vSelect from 'vue-select'
import moment from "moment";
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
import ToggleVista from '@/views/estudiantes/componentes/ToggleVista.vue'
Vue.filter('fecha', function (value) {
    if (value) {
        return moment(String(value)).format('YYYY-MM-DD HH:mm')
    }
});
export default {
    components: {
        'v-select': vSelect,
        EncabezadoCurso,
        ToggleVista,
    },
    mixins: [historicoMixin],
    data() {
        return {
            proyecto: '',
            proyectos_asignados: [],
            calificaciones: [],
            usuario: [],
            modalCalificacion: false,
            tmpComentarioProfesor: '',
            datos: {},
            miusuario: '',
            tmpNota: null,
            cargando: true,
            vista: 'cuadricula',
        }
    },
    computed: {
        subtituloCurso() {
            const p = this.proyectos_asignados[0]
            return p && p.nombreasignatura ? p.nombreasignatura : ''
        },
    },
    mounted() {
        let me = this;
        localStorage.removeItem('webq')
        localStorage.removeItem('edita')
        me.usuario = JSON.parse(localStorage.getItem('usuario'))
        me.miusuario = me.usuario;
        me.proyecto = JSON.parse(localStorage.getItem("curso_proyecto"));
        if (!me.proyecto) { this.$router.replace('/estudiante/cursos'); return } // sin curso elegido (recarga directa): vuelve a Mis cursos
        // console.log(me.proyecto)
        me.proyectosAsignados();

    },
    methods: {
        proyectosAsignados() {
            let me = this;
            me.cargando = true
            this.$http.get(this.$server_url + 'proyectos?curso='+localStorage.codigo_curso)
            // axios.get('https://foro.prolipadigital.com.ec/cursos-proyectos?idcurso=' + me.proyecto.idcurso + '&estado=true&_sort=updatedAt:DESC')
                .then(function (response) {
                    me.proyectos_asignados = response.data
                    // console.log(me.proyectos_asignados);
                    for (let index = 0; index < me.proyectos_asignados.length; index++) {
                        me.verCalificacion(me.proyectos_asignados[index])
                    }
                    me.cargando = false
                })
                .catch(function (error) {
                    me.cargando = false
                    console.log(error + ' no se enlazo a la base a buscar proyectos asignados para el estudiante')
                })
        },
        verCalificacion(item) {
            let me = this;
            // console.log(item.idproyecto, me.usuario.idusuario)
            this.$http.get(this.$server_url+'proyectos?respuestaEstudiante=yes&proyecto_id=' +item.proyecto_id+'&idusuario=' + me.miusuario.idusuario)
            // axios.get('https://foro.prolipadigital.com.ec/respuestas-proyectos?idproyecto=' + item.idproyecto + '&idusuario=' + me.usuario.idusuario)
                .then(function (response) {
                    me.calificaciones.push(response.data[0])
                    // console.log(me.calificaciones)
                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    me.$vs.loading.close()
                    console.log(error + ' no se enlazo a la base a buscar proyectos asignados para el estudiante')
                })
        },
        verProyecto(item) {
            let me = this;
            localStorage.edita = true;
            // console.log(item)
            if (item.estado == 0) {
                me.$vs.notify({
                    text: 'Este proyecto ha sido suspendido por su docente',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                me.proyectosAsignados();
                return
            }
            //guardar visita a este proyecto
            
            let h_idinstitucion = me.miusuario.institucion_idInstitucion;
            let h_idusuario = me.miusuario.idusuario;
            let h_idgrupo = me.miusuario.id_group;
            let h_idasignatura = item.asignatura_id;
            let h_nombreasignatura = item.nombreasignatura;
            let h_recursotipo = 5; //5 = proyecto
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'ver',
                'recurso_tipo': 'proyecto',
                'recurso_nombre': item.nombre,
                'recurso_detalle': '',
                'curso': item.curso,
                'idproyecto': item.proyecto_id,
            }
            let detalle = {
                'curso': item.curso,
                'idproyecto': item.idproyecto,
            }
            // console.log(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico)
            me.historicoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico);
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
            localStorage.webq = JSON.stringify(item);
            this.$router.push('/estudiante/ver_proyecto2');
        },
        verComentario(item) {
            let me = this;
            // console.log(item)
            // ventana con la nota y el comentario del docente
            me.tmpNota = item.calificacion
            me.tmpComentarioProfesor = item.comentario_docente
            me.modalCalificacion = true
        },
        volver() {
            let me = this;
            me.$router.go(-1)
        },
    }
}
</script>

<style scoped>
/* ---- proyectos: solo acomodo (los controles son Vuexy) ---- */
.ce-barra { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.ce-contador { font-size: 0.85rem; font-weight: 600; opacity: 0.7; }
.ce-grid { display: grid; grid-template-columns: 1fr; gap: 14px; }
.ce-tarjeta-in { display: flex; flex-direction: column; gap: 14px; height: 100%; padding: 4px; }
.ce-tarjeta-cab { display: flex; align-items: center; gap: 12px; }
.ce-tarjeta-texto { flex: 1; min-width: 0; }
.ce-nombre { margin: 0; line-height: 1.3; }
.ce-area { display: flex; align-items: flex-start; margin: 3px 0 0; font-size: 0.78rem; opacity: 0.7; }
.ce-desc { margin: 0; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; font-size: 0.85rem; line-height: 1.5; }
.ce-estado { display: flex; flex-wrap: wrap; gap: 6px; }
.ce-estado >>> .vs-chip--text { display: inline-flex; align-items: center; }
.ce-acciones { display: flex; flex-wrap: wrap; gap: 8px; margin-top: auto; padding-top: 4px; }
.ce-acciones:empty { display: none; }
.ce-btn-ver { flex: 1; }
/* Vista en lista: fila compacta */
.ce-lista > .ce-tarjeta .ce-tarjeta-in { flex-direction: row; flex-wrap: wrap; align-items: center; gap: 8px 16px; }
.ce-lista .ce-tarjeta-cab { flex: 1 1 260px; min-width: 0; }
.ce-lista .ce-desc { flex: 2 1 240px; min-width: 0; -webkit-line-clamp: 1; }
.ce-lista .ce-estado, .ce-lista .ce-acciones { flex: 0 0 auto; margin-top: 0; padding-top: 0; }
.ce-lista .ce-btn-ver { flex: none; }
@media (max-width: 639px) { .ce-lista .ce-acciones { flex: 1 1 100%; } .ce-lista .ce-btn-ver { flex: 1; } }
.ce-grid:not(.ce-lista) { grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); }
/* Tarjeta en cuadrícula: botones a todo el ancho, uno bajo otro */
.ce-grid:not(.ce-lista) .ce-acciones { flex-direction: column; }
.ce-grid:not(.ce-lista) .ce-acciones .vs-button { width: 100%; justify-content: center; }
.ce-acciones .vs-button { white-space: nowrap; }
.ce-grid:not(.ce-lista) .ce-btn-ver { flex: none; }
/* Estado vacío */
.ce-vacio >>> .vx-card__body { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 40px 16px; text-align: center; }
.ce-vacio-titulo { margin: 0; }
.ce-vacio-texto { margin: 0; max-width: 420px; font-size: 0.875rem; opacity: 0.7; }
/* Esqueleto de carga */
.ce-esqueleto { pointer-events: none; }
.ce-sk { display: block; background: linear-gradient(90deg, rgba(128,128,128,.12) 25%, rgba(128,128,128,.24) 50%, rgba(128,128,128,.12) 75%); background-size: 200% 100%; border-radius: 8px; animation: ce-brillo 1.4s ease-in-out infinite; }
.ce-sk-icono { width: 44px; height: 44px; border-radius: 12px; }
.ce-sk-linea { height: 14px; width: 80%; }
.ce-sk-corta { width: 45%; }
.ce-sk-boton { height: 36px; width: 100%; margin-top: 4px; }
@keyframes ce-brillo { from { background-position: 200% 0; } to { background-position: -200% 0; } }
@media (prefers-reduced-motion: reduce) { .ce-sk { animation: none; } }
/* Ventana del comentario */
.ce-comentario { display: flex; flex-direction: column; gap: 12px; }
.ce-nota { align-self: flex-start; }
.ce-comentario-texto { white-space: pre-line; overflow-wrap: anywhere; }
.ce-popup-botones { display: flex; justify-content: flex-end; margin-top: 16px; }
</style>
