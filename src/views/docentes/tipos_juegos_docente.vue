<template>
<div class="zt">
    <encabezado-curso titulo="Zona de diversión" subtitulo="Elige un tipo de juego: crea el tuyo, asígnalo a tus cursos y mira las notas." icono="SmileIcon" color="rosa" :regresar-a="regresarA" />

    <div v-if="cargando" class="zt-aviso">Cargando juegos…</div>
    <vx-card v-else-if="!juegos || !juegos.length">
        <div class="zt-vacio">
            <feather-icon icon="SmileIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="{ background: 'rgba(var(--vs-primary),.15)' }" />
            <p class="zt-vacio-titulo">No hay juegos disponibles por ahora</p>
            <p class="zt-desc">Cuando haya tipos de juego disponibles aparecerán aquí.</p>
        </div>
    </vx-card>
    <ul v-else class="zt-grid">
        <li v-for="(item,$index) in juegos" :key="$index" class="zt-item">
            <vx-card class="zt-card" role="button" tabindex="0" :aria-label="'Ver mis juegos de ' + item.nombre_tipo_juego" @click="crearJuego(item)" @keyup.enter.self="crearJuego(item)">
                <template slot="no-body">
                    <div class="zt-portada-caja">
                        <img class="zt-portada" :src="$data_url+'archivos/images/imagenes_juegos/portadas/' + item.imagen_juego" :alt="'Portada de ' + item.nombre_tipo_juego" @error="$event.target.style.visibility = 'hidden'">
                    </div>
                    <div class="zt-cuerpo">
                        <span class="zt-nombre">{{item.nombre_tipo_juego}}</span>
                        <span class="zt-texto">{{item.descripcion_tipo_juego}}</span>
                        <vs-button class="zt-entrar w-full" type="border" color="primary" icon-pack="feather" icon="icon-arrow-right" icon-after @click.stop="crearJuego(item)">Ver mis juegos</vs-button>
                    </div>
                </template>
            </vx-card>
        </li>
    </ul>
</div>
</template>


<script>
import Vue from 'vue'
import axios from 'axios'
import vSelect from 'vue-select'
import 'vue-select/dist/vue-select.css';
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
Vue.use(axios)
export default {
    components: {
        'v-select': vSelect,
        EncabezadoCurso,
    },
    data() {
        return {
            activePrompt: false,
            activePrompt2: false,
            val: '',
            idjuego: '',
            valMultipe: {
                value1: '',
                value2: ''
            },
            select: [],
            juegos: [],
            cargando: true,
            juegosRecursosExternos:[],
            permisosExternos:[],
            getPermisoPonchado:'',
            getPermisoSopaLetras:'',
            getPermisoAdivinanza:'',
            usuario:'',
            grupo_usuario:'',
            asignatura_id:'',
        }
    },
    computed: {
        // A dónde ir si no hay historial
        regresarA() {
            return localStorage.getItem('tipo_asignatura') == 'docente' ? '/docente/cursos_asig_docente' : '/docente/desglose_curso'
        },
    },
    mounted() {
        this.usuario = JSON.parse(localStorage.getItem('usuario'))
        this.asignatura_id = localStorage.getItem("idasignatura")
        this.grupo_usuario = this.usuario.id_group;
        // this.idusuario = this.usuario.idusuario;
        // if (this.grupo_usuario == 10) { //director
        //     this.datoU = JSON.parse(localStorage.getItem('datoUser'))
        //     this.miusuario = this.datoU
        //     // console.log(this.datoU)
        //     // this.idusuario = this.datoU.idusuario;
        // }
        this.getJuegos()


    },
    methods: {
        async getJuegos() {
            let me = this;
            me.$vs.loading()
            this.$http.get(this.$server_url+'tipoJuegos')
                .then(function (response) {

                    me.juegos = response.data
                    me.cargando = false
                    me.$vs.loading.close()
                    //para recursos externos
                    if(me.getPermisoPonchado == '1' && me.getPermisoSopaLetras == '0' && me.getPermisoAdivinanza == '0'){
                        var datos = me.juegos.filter(p => p.id_tipo_juego == 1)
                        console.log('juegos',datos)
                        me.juegosRecursosExternos = datos
                        return;
                    }
                    if(me.getPermisoPonchado == '1' && me.getPermisoSopaLetras == '1' && me.getPermisoAdivinanza == '0'){
                        var datos = me.juegos.filter(p => p.id_tipo_juego == 1 || p.id_tipo_juego == 2)
                        console.log('juegos',datos)
                        me.juegosRecursosExternos = datos
                        return;
                    }
                    if(me.getPermisoPonchado == '1' && me.getPermisoSopaLetras == '0' && me.getPermisoAdivinanza == '1'){
                        var datos = me.juegos.filter(p => p.id_tipo_juego == 1 || p.id_tipo_juego == 3)
                        console.log('juegos',datos)
                        me.juegosRecursosExternos = datos
                        return;
                    }
                    if(me.getPermisoPonchado == '0' && me.getPermisoSopaLetras == '1' && me.getPermisoAdivinanza == '0'){
                        var datos = me.juegos.filter(p => p.id_tipo_juego == 2)
                        console.log('juegos',datos)
                        me.juegosRecursosExternos = datos
                        return;
                    }
                    if(me.getPermisoPonchado == '0' && me.getPermisoSopaLetras == '1' && me.getPermisoAdivinanza == '1'){
                        var datos = me.juegos.filter(p => p.id_tipo_juego == 2 || p.id_tipo_juego == 3)
                        console.log('juegos',datos)
                        me.juegosRecursosExternos = datos
                        return;
                    }
                    if(me.getPermisoPonchado == '0' && me.getPermisoSopaLetras == '0' && me.getPermisoAdivinanza == '1'){
                        var datos = me.juegos.filter(p => p.id_tipo_juego == 3)
                        console.log('juegos',datos)
                        me.juegosRecursosExternos = datos
                        return;
                    }else{
                        var datos = me.juegos
                        console.log('juegos',datos)
                        me.juegosRecursosExternos = datos
                        return;
                    }
                })
                .catch(function (error) {
                    me.cargando = false
                    me.$vs.loading.close()
                })
        },
        crearJuego(item) {
            localStorage.id_tipo_juego = item.id_tipo_juego
            localStorage.nombre_tipo_juego = item.nombre_tipo_juego
            if (localStorage.getItem("tipo_asignatura") == "docente") {
                if (this.grupo_usuario == 10) {
                    this.$router.push('/director/institucion/docentes/contenidos/libro/zonadiversion/juegoDocente');
                }
                else {
                    this.$router.push('/docente/a_contenido_juego_docente');
                }
            }
            if (localStorage.getItem("tipo_asignatura") == "prolipa") {
                if (this.grupo_usuario == 10) {
                    this.$router.push('/director/institucion/docentes/contenidos/libro/zonadiversion/juegoDocente');
                }
                if (this.grupo_usuario == 16) {
                    this.$router.push('/colegios/docente/contenido_juego_docente');
                }
                 else {
                    this.$router.push('/docente/contenido_juego_docente');

                }
            }
        }
    },
}
</script>

<style scoped>
/* Solo acomodo (flex/grid/espaciado); el aspecto lo ponen los componentes Vuexy */
.zt { max-width: 1100px; padding-bottom: 72px; }
.zt-desc { margin: 2px 0 0; font-size: 0.875rem; opacity: 0.7; }
.zt-aviso { padding: 24px; text-align: center; font-size: 0.875rem; opacity: 0.7; }
.zt-vacio { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 16px; text-align: center; }
.zt-vacio-titulo { margin: 0; font-weight: 600; }
.zt-grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr; gap: 16px; }
.zt-item { display: flex; }
.zt-card { width: 100%; margin-bottom: 0; cursor: pointer; transition: transform 0.2s ease, box-shadow 0.2s ease; }
.zt-card:hover { transform: translateY(-2px); box-shadow: 0 8px 22px rgba(15, 23, 42, 0.14); }
.zt-card:focus-visible { outline: 2px solid rgba(var(--vs-primary), 1); outline-offset: 2px; }
.zt-card >>> .vx-card__collapsible-content { display: flex; flex-direction: column; height: 100%; border-radius: inherit; overflow: hidden; }
.zt-portada-caja { display: block; height: 170px; background: #f1f5f9; }
.zt-portada { display: block; width: 100%; height: 100%; object-fit: cover; }
.zt-cuerpo { display: flex; flex: 1; flex-direction: column; gap: 4px; padding: 14px 16px 16px; }
.zt-nombre { font-size: 1rem; font-weight: 600; }
.zt-texto { font-size: 0.85rem; line-height: 1.4; opacity: 0.7; }
.zt-entrar { align-self: stretch; margin-top: auto; }
.zt-texto { margin-bottom: 12px; }
@media (min-width: 640px) { .zt-grid { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1024px) { .zt-grid { grid-template-columns: repeat(3, 1fr); } }
@media (prefers-reduced-motion: reduce) { .zt-card { transition: none; } .zt-card:hover { transform: none; } }
/* ==== modo oscuro (solo lo propio: fondo de la portada) ==== */
body.theme-dark .zt-portada-caja { background: #222a5c; }
/* ==== fin modo oscuro ==== */
</style>
