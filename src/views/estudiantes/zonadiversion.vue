<template>
<div class="ce-zona-div">
    <encabezado-curso titulo="Zona de diversión" :subtitulo="subtituloCurso" icono="SmileIcon" color="violeta" regresar-a="/estudiante/cursos" />

    <div v-if="listaJuegos.length > 1" class="ju-herr">
        <vs-input v-if="listaJuegos.length > 6" v-model="busqueda" icon-pack="feather" icon="icon-search" placeholder="Buscar juego…" aria-label="Buscar juego" class="ju-buscar" />
        <ToggleVista v-model="vista" clave="zonadiversion" class="ju-toggle" />
    </div>

    <!-- Cargando -->
    <div v-if="cargando" class="ce-grid" aria-busy="true" aria-label="Cargando juegos">
        <vx-card v-for="n in 3" :key="'sk' + n" class="ce-esqueleto">
            <div class="ce-juego-in"><span class="ce-sk ce-sk-portada"></span><span class="ce-sk ce-sk-linea"></span><span class="ce-sk ce-sk-linea ce-sk-corta"></span><span class="ce-sk ce-sk-boton"></span></div>
        </vx-card>
    </div>

    <!-- Juegos -->
    <div v-else-if="juegosFiltrados.length > 0" class="ce-grid" :class="{ 'ju-lista': vista === 'lista' }" aria-label="Juegos del curso">
        <vx-card v-for="(item, indextr) in juegosFiltrados" :key="indextr" class="ce-juego">
            <div class="ce-juego-in">
                <div class="ce-portada">
                    <img v-if="item.imagen_juego" :src="'https://data.prolipadigital.com.ec/archivos/images/imagenes_juegos/portadas/' + item.imagen_juego" :alt="item.nombre_juego" loading="lazy" @error="$event.target.style.display='none'">
                    <feather-icon icon="PlayCircleIcon" svgClasses="w-10 h-10" class="ce-portada-icono" />
                    <vs-chip v-if="item.nombre_tipo_juego" color="primary" class="ce-portada-tipo">{{ item.nombre_tipo_juego }}</vs-chip>
                </div>
                <h5 class="ce-juego-titulo">{{ item.nombre_juego }}</h5>
                <vs-chip v-if="item.nombre_tipo_juego" class="ju-tipo-fila">{{ item.nombre_tipo_juego }}</vs-chip>
                <p v-if="item.descripcion_juego" class="ce-juego-desc">{{ item.descripcion_juego }}</p>
                <p class="ce-juego-fecha"><feather-icon icon="CalendarIcon" svgClasses="w-4 h-4" class="mr-1" /> Enviado: {{ item.updated_at }}</p>
                <div class="ce-acciones">
                    <vs-button class="ce-btn-ver" color="primary" icon-pack="feather" icon="icon-play" @click="abrirJuego(item)">Jugar</vs-button>
                    <vs-button color="primary" type="border" icon-pack="feather" icon="icon-award" title="Ver mis calificaciones de este juego" @click="verCalificaciones(item)">Mis notas</vs-button>
                </div>
            </div>
        </vx-card>
    </div>

    <vx-card v-else-if="listaJuegos.length" class="ce-vacio">
        <vs-avatar color="primary" icon-pack="feather" icon="icon-search" size="52px" />
        <h5 class="ce-vacio-titulo">No encontramos ese juego</h5>
    </vx-card>
    <vx-card v-else class="ce-vacio">
        <vs-avatar color="primary" icon-pack="feather" icon="icon-play-circle" size="52px" />
        <h5 class="ce-vacio-titulo">Aún no hay juegos en este curso</h5>
        <p class="ce-vacio-texto">Cuando tu docente envíe juegos para practicar los verás aquí.</p>
    </vx-card>

    <!-- Mis calificaciones del juego -->
    <vs-popup title="Mis calificaciones" :active.sync="modalCalificaciones">
        <p class="ce-popup-texto">Estas son las notas que se enviaron a tu docente.</p>
        <vs-table stripe :data="listaCalificaciones">
            <template slot="thead">
                <vs-th>Fecha</vs-th>
                <vs-th>Nota</vs-th>
            </template>
            <template slot-scope="{data}">
                <vs-tr v-for="(c, i) in data" :key="i">
                    <vs-td>{{ fechaLarga(c.updated_at) }}</vs-td>
                    <vs-td><vs-chip color="success"><feather-icon icon="AwardIcon" svgClasses="w-4 h-4" class="mr-1" /> {{ c.calificacion }}</vs-chip></vs-td>
                </vs-tr>
            </template>
        </vs-table>
        <div class="ce-popup-botones"><vs-button color="primary" @click="modalCalificaciones = false">Cerrar</vs-button></div>
    </vs-popup>
</div>
</template>

<script>
import historicoMixin from "@/mixins/historicomix";
import Vue from 'vue'
import axios from 'axios'
import vSelect from 'vue-select'
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
import ToggleVista from '@/views/estudiantes/componentes/ToggleVista.vue'
export default {
    mixins: [historicoMixin],
    components: {
        'v-select': vSelect,
        EncabezadoCurso,
        ToggleVista,
    },
    data() {
        return {
            data_curso: '',
            listaJuegos: [],
            listaCalificaciones: [],
            url_juego: '',
            modalCalificaciones: false,
            usuario: [],
            miusuario: [],
            cargando: true,
            busqueda: '',
            vista: 'cuadricula',
        }
    },
    computed: {
        subtituloCurso() {
            const c = this.data_curso || {}
            return [c.nombre, c.seccion, c.aula].filter(Boolean).join(' · ')
        },
        // busca sin tildes por nombre, tipo o descripción
        juegosFiltrados() {
            const norm = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
            const q = norm(this.busqueda).trim()
            if (!q) return this.listaJuegos
            return this.listaJuegos.filter(j => norm([j.nombre_juego, j.nombre_tipo_juego, j.descripcion_juego].join(' ')).includes(q))
        },
    },
    mounted() {
        let me = this;
        me.usuario = JSON.parse(localStorage.getItem('usuario'));
        me.miusuario = me.usuario
        me.data_curso = JSON.parse(localStorage.getItem('curso_juego'));
        if (!me.data_curso) { this.$router.replace('/estudiante/cursos'); return } // sin curso elegido (recarga directa): vuelve a Mis cursos
        // console.log(me.data_curso)
        me.getJuegosCurso();
    },
    methods: {
        getJuegosCurso() {
            let me = this;
            me.cargando = true

            let url = this.$server_url+'juegos_has_curso/'
            this.$http.get(url + me.data_curso.codigo)
                .then(function (res) {
                    me.listaJuegos = res.data || [];
                    me.cargando = false
                })
                .catch(function (error) {
                    console.log(error);
                    me.cargando = false
                })
        },
        abrirJuego(item) {
            let me = this;
            let h_idinstitucion = me.miusuario.institucion_idInstitucion;
            let h_idusuario = me.miusuario.idusuario;
            let h_idgrupo = me.miusuario.id_group;
            let h_idasignatura = localStorage.idasignatura
            let h_nombreasignatura = localStorage.nombreasignatura
            let h_recursotipo = 8; //8 = juego
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'abrir',
                'recurso_tipo': 'juego',
                'recurso_nombre': item.nombre_juego,
                'recurso_detalle': 'tipo de juego: '+item.nombre_tipo_juego,
            }
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)

            switch (item.id_tipo_juego) {
                case 1:
                    me.url_juego = 'jugarponchado'
                    break;
                case 2:
                    me.url_juego = 'jugarsopa_letras'
                    break;
                case 3:
                    me.url_juego = 'jugarSeleccionSimple_estudiante'
                    break;
                case 4:
                  me.url_juego = 'jugarMillonario_estudiante'
                    break;
                case 6:
                    me.url_juego = 'jugar_rompecabezas'
                    break;
            }
            if(me.url_juego == 'jugarMillonario_estudiante'){
              window.open('/' + me.url_juego + '/' + item.id_juego +'/'+me.data_curso.codigo, "_blank");
            }else{
              window.open('/' + me.url_juego + '/' + item.id_juego, "_blank");

            }
        },
        verCalificaciones(item) {
            let me = this;
            // console.log(item)
            me.$vs.loading()

            let formData = new FormData();
            formData.append('id_usuario', me.usuario.idusuario);
            formData.append('id_juego', item.id_juego);
            this.$http.post(this.$server_url+'calificaciones_estudiante_juego', formData)
                .then(function (res) {
                    me.listaCalificaciones = res.data;
                    if (me.listaCalificaciones.length > 0) {
                        me.modalCalificaciones = true;
                    } else {
                        me.$vs.notify({
                            time: 5000,
                            text: 'Este juego aun no lo ha realizado, y no tiene calificaciones.',
                            color: 'warning',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        })
                    }
                    me.$vs.loading.close()

                })
                .catch(function (error) {
                    console.log(error);
                    me.$vs.loading.close()

                })
        }
    }
}
</script>

<style scoped>
/* ---- zona de diversión: solo acomodo (los controles son Vuexy) ---- */
.ju-herr { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
.ju-buscar { flex: 1; max-width: 360px; }
.ju-toggle { margin-left: auto; }
.ce-grid { display: grid; grid-template-columns: 1fr; gap: 14px; }
.ce-juego-in { display: flex; flex-direction: column; gap: 8px; height: 100%; }
.ce-portada { position: relative; display: grid; place-items: center; height: 150px; overflow: hidden; color: #7367f0; background: rgba(115, 103, 240, 0.12); border-radius: 8px; }
.ce-portada img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.ce-portada-tipo { position: absolute; left: 8px; bottom: 8px; margin: 0; }
.ce-juego-titulo { margin: 4px 0 0; line-height: 1.3; }
.ce-juego-desc { margin: 0; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: 0.85rem; line-height: 1.45; opacity: 0.75; }
.ce-juego-fecha { display: flex; align-items: center; margin: 0; font-size: 0.75rem; opacity: 0.6; }
.ju-tipo-fila { display: none; width: fit-content; margin: 0; }
.ce-acciones { display: flex; flex-wrap: wrap; gap: 8px; margin-top: auto; padding-top: 6px; }
.ce-btn-ver { flex: 1; }
.ce-popup-texto { margin: 0 0 14px; font-size: 0.9rem; opacity: 0.75; }
.ce-popup-botones { display: flex; justify-content: flex-end; margin-top: 16px; }
@media (min-width: 640px) { .ce-grid:not(.ju-lista) { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1024px) { .ce-grid:not(.ju-lista) { grid-template-columns: repeat(3, 1fr); } }
@media (min-width: 1440px) { .ce-grid:not(.ju-lista) { grid-template-columns: repeat(4, 1fr); } }

/* ---- vista en lista ---- */
.ju-lista { grid-template-columns: minmax(0, 1fr); gap: 10px; }
.ju-lista .ce-juego-in { display: grid; grid-template-columns: 72px minmax(0, 1fr) auto auto; grid-template-areas: "portada titulo tipo acciones" "portada desc tipo acciones" "portada fecha tipo acciones"; align-items: center; gap: 2px 14px; }
.ju-lista .ce-portada { grid-area: portada; width: 72px; height: 56px; border-radius: 8px; }
.ju-lista .ce-portada-tipo { display: none; }
.ju-lista .ce-portada-icono { transform: scale(0.6); }
.ju-lista .ce-juego-titulo { grid-area: titulo; margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ju-lista .ce-juego-desc { grid-area: desc; -webkit-line-clamp: 1; }
.ju-lista .ce-juego-fecha { grid-area: fecha; }
.ju-lista .ju-tipo-fila { grid-area: tipo; display: inline-flex; }
.ju-lista .ce-acciones { grid-area: acciones; flex-wrap: nowrap; margin-top: 0; padding-top: 0; }
.ju-lista .ce-btn-ver { flex: none; }
@media (max-width: 639px) { .ju-lista .ce-juego-in { grid-template-columns: 64px minmax(0, 1fr); grid-template-areas: "portada titulo" "portada tipo" "portada fecha" "acciones acciones"; } .ju-lista .ce-portada { width: 64px; height: 64px; } .ju-lista .ce-juego-desc { display: none; } .ju-lista .ce-acciones { padding-top: 8px; } .ju-lista .ce-acciones > * { flex: 1; } }

/* ---- estado vacío y esqueleto de carga ---- */
.ce-vacio >>> .vx-card__body { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 40px 16px; text-align: center; }
.ce-vacio-titulo { margin: 0; }
.ce-vacio-texto { margin: 0; max-width: 420px; font-size: 0.875rem; opacity: 0.7; }
.ce-esqueleto { pointer-events: none; }
.ce-sk { display: block; background: linear-gradient(90deg, rgba(128,128,128,.12) 25%, rgba(128,128,128,.24) 50%, rgba(128,128,128,.12) 75%); background-size: 200% 100%; border-radius: 8px; animation: ce-brillo 1.4s ease-in-out infinite; }
.ce-sk-portada { height: 150px; width: 100%; }
.ce-sk-linea { height: 14px; width: 80%; }
.ce-sk-corta { width: 45%; }
.ce-sk-boton { height: 36px; width: 100%; margin-top: 4px; }
@keyframes ce-brillo { from { background-position: 200% 0; } to { background-position: -200% 0; } }
@media (prefers-reduced-motion: reduce) { .ce-sk { animation: none; } }
</style>
