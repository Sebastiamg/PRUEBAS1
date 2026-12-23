<template>
<div class="ce-juegos">
    <encabezado-curso titulo="Juegos web" subtitulo="Juegos de tus libros para practicar jugando" icono="SmileIcon" color="violeta" regresar-a="/estudiante/cursos" :con-regresar="false" />

    <div v-if="juegos.length > 1" class="ju-herr">
        <ToggleVista v-model="vista" clave="juegos" class="ju-toggle" />
    </div>

    <div v-if="cargando" class="ce-grid" aria-busy="true" aria-label="Cargando juegos">
        <vx-card v-for="n in 4" :key="'sk' + n" class="ce-esqueleto">
            <div class="ce-juego-in"><span class="ce-sk ce-sk-portada"></span><span class="ce-sk ce-sk-linea"></span><span class="ce-sk ce-sk-boton"></span></div>
        </vx-card>
    </div>

    <div v-else-if="juegos.length" class="ce-grid" :class="{ 'ju-lista': vista === 'lista' }" aria-label="Juegos">
        <vx-card v-for="(item,$index) in juegos" :key="$index" class="ce-juego">
            <div class="ce-juego-in">
                <div class="ce-portada">
                    <img v-if="item.carpeta != null" :src="$data_url+'archivos/upload/juegos/'+item.carpeta+'/portada.jpg'" :alt="item.nombre" loading="lazy" @error="$event.target.style.display='none'">
                    <feather-icon icon="PlayCircleIcon" svgClasses="w-10 h-10" class="ce-portada-icono" />
                </div>
                <h5 class="ce-juego-titulo">{{ item.nombre }}</h5>
                <p v-if="item.descripcionlibro" class="ce-juego-desc">{{ item.descripcionlibro }}</p>
                <vs-button class="ce-juego-btn" color="primary" icon-pack="feather" icon="icon-play" @click="datojuego(item)">Jugar</vs-button>
            </div>
        </vx-card>
    </div>

    <vx-card v-else class="ce-vacio">
        <vs-avatar color="primary" icon-pack="feather" icon="icon-play-circle" size="52px" />
        <h5 class="ce-vacio-titulo">Todavía no tienes juegos</h5>
        <p class="ce-vacio-texto">Cuando actives un libro con juegos, aparecerán aquí.</p>
    </vx-card>
</div>
</template>

<script>
import historicoMixin from "@/mixins/historicomix";
import Vue from 'vue'
import axios from 'axios'
import vSelect from 'vue-select'
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
import ToggleVista from '@/views/estudiantes/componentes/ToggleVista.vue'
import 'vue-select/dist/vue-select.css';
Vue.use(axios)
export default {
    components: {
        'v-select': vSelect,
        EncabezadoCurso,
        ToggleVista,
    },
    mixins: [historicoMixin],
    data() {
        return {
            vista: 'cuadricula',
            activePrompt: false,
            activePrompt2: false,
            val: '',
            idlibro: '',
            valMultipe: {
                value1: '',
                value2: ''
            },
            select: [],
            juegos: [],
            usuario: [],
            miusuario:[],
            libros:[],
            cargando: true,
        }
    },
    created() {
        let me = this
        this.usuario = JSON.parse(localStorage.getItem('usuario'));
        me.miusuario = this.usuario
    },
    mounted() {
        this.getLibros()
    },
    methods: {
        async getLibros() {
            let me = this;
        
            // this.$http.get(this.$server_url+'codigoslibros?idusuario=' + me.usuario.idusuario)
            //     .then(function (response) {
            //         me.libros = response.data
            //         console.log(me.libros);
            //         me.libros.forEach(element => {
            //             this.$http.get(this.$server_url+'estudiantejuegos?idasignatura=' + element.asignatura_idasignatura)
            //                 .then(function (response) {
            //                     response.data.forEach(element => {
            //                         me.juegos.push(element);
            //                     });
            //                 })
            //                 .catch(function (error) {})
            //         });
            //     })
            //     .catch(function (error) {})
               this.$http.get(this.$server_url+'codigoslibrosEstudiante?idusuario='+me.usuario.idusuario)
                .then(res => {
                 me.juegos = res.data || []
                 me.cargando = false
                })
                .catch(error => {
                    console.log(error)
                    me.cargando = false
                })

        },
        datojuego(url) {
            let me = this;
            let h_idinstitucion = me.miusuario.institucion_idInstitucion;
            let h_idusuario = me.miusuario.idusuario;
            let h_idgrupo = me.miusuario.id_group;
            let h_idasignatura = url.asignatura_idasignatura
            let h_nombreasignatura = url.nombreasignatura
            let h_recursotipo = 8; //8 = juego
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'abrir',
                'recurso_tipo': 'juego',
                'recurso_nombre': url.nombre,
                'recurso_detalle': 'abrir juego web',
            }
          
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
            localStorage.url = url.carpeta;
            localStorage.nombrejuego = url.nombre || '';
            // this.$router.push('/estudiante/juego/digital');
            window.open('/estudiante/juego/digital','_blank')
        }
    },
}
</script>

<style scoped>
/* ---- juegos web: solo acomodo (los controles son Vuexy) ---- */
.ju-herr { display: flex; align-items: center; justify-content: flex-end; margin-bottom: 16px; }
.ce-grid { display: grid; grid-template-columns: 1fr; gap: 14px; }
.ce-juego-in { display: flex; flex-direction: column; gap: 8px; height: 100%; }
.ce-portada { position: relative; display: grid; place-items: center; height: 150px; overflow: hidden; color: #7367f0; background: rgba(115, 103, 240, 0.12); border-radius: 8px; }
.ce-portada img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.ce-juego-titulo { margin: 4px 0 0; line-height: 1.3; }
.ce-juego-desc { margin: 0; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: 0.85rem; line-height: 1.45; opacity: 0.75; }
.ce-juego-btn { margin-top: auto; }
@media (min-width: 640px) { .ce-grid:not(.ju-lista) { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1024px) { .ce-grid:not(.ju-lista) { grid-template-columns: repeat(3, 1fr); } }
@media (min-width: 1440px) { .ce-grid:not(.ju-lista) { grid-template-columns: repeat(4, 1fr); } }

/* ---- vista en lista ---- */
.ju-lista { grid-template-columns: minmax(0, 1fr); gap: 10px; }
.ju-lista .ce-juego-in { display: grid; grid-template-columns: 72px minmax(0, 1fr) auto; grid-template-areas: "portada titulo boton" "portada desc boton"; align-items: center; gap: 2px 14px; }
.ju-lista .ce-portada { grid-area: portada; width: 72px; height: 56px; border-radius: 8px; }
.ju-lista .ce-portada-icono { transform: scale(0.6); }
.ju-lista .ce-juego-titulo { grid-area: titulo; margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ju-lista .ce-juego-desc { grid-area: desc; -webkit-line-clamp: 1; }
.ju-lista .ce-juego-btn { grid-area: boton; margin-top: 0; }
@media (max-width: 479px) { .ju-lista .ce-juego-in { grid-template-columns: 56px minmax(0, 1fr); grid-template-areas: "portada titulo" "portada desc" "boton boton"; } .ju-lista .ce-portada { width: 56px; height: 56px; } .ju-lista .ce-juego-btn { margin-top: 8px; } }

/* ---- estado vacío y esqueleto de carga ---- */
.ce-vacio >>> .vx-card__body { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 40px 16px; text-align: center; }
.ce-vacio-titulo { margin: 0; }
.ce-vacio-texto { margin: 0; max-width: 420px; font-size: 0.875rem; opacity: 0.7; }
.ce-esqueleto { pointer-events: none; }
.ce-sk { display: block; background: linear-gradient(90deg, rgba(128,128,128,.12) 25%, rgba(128,128,128,.24) 50%, rgba(128,128,128,.12) 75%); background-size: 200% 100%; border-radius: 8px; animation: ce-brillo 1.4s ease-in-out infinite; }
.ce-sk-portada { height: 150px; width: 100%; }
.ce-sk-linea { height: 14px; width: 80%; }
.ce-sk-boton { height: 36px; width: 100%; margin-top: 4px; }
@keyframes ce-brillo { from { background-position: 200% 0; } to { background-position: -200% 0; } }
@media (prefers-reduced-motion: reduce) { .ce-sk { animation: none; } }
</style>
