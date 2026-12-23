<template>
<div class="du">
    <vs-popup title="Ver video" :active.sync="popupVideoActive" class="custom-popup" @close="youtube = ''">
        <div class="modal-body">
            <div class="youtube-wrapper">
                <youtube v-if="popupVideoActive && youtube" :video-id="youtube" class="youtube-video"></youtube>
            </div>
        </div>
    </vs-popup>

    <vs-button class="du-volver" color="primary" type="border" icon-pack="feather" icon="icon-arrow-left" title="Regresar a la pantalla anterior" aria-label="Regresar a la pantalla anterior" @click="volver">Regresar</vs-button>

    <!-- Encabezado: unidad y libro; a la derecha, abrir el libro de la unidad -->
    <vx-card class="du-cab-card">
        <div class="du-cab">
            <div class="du-cab-texto">
                <p class="du-eyebrow text-primary">{{ etiquetaUnidad }} · {{ nombrelibroSelec }}</p>
                <h1 class="du-titulo">{{ tituloUnidad }}</h1>
                <p class="du-sub">Toca un recurso para abrirlo. Los temas tienen sus propios recursos.</p>
            </div>
            <vs-dropdown vs-trigger-click class="du-abrir">
                <vs-button color="primary" type="filled" icon-pack="feather" icon="icon-book-open" aria-haspopup="true">
                    Abrir libro <feather-icon icon="ChevronDownIcon" svgClasses="w-4 h-4" class="ml-1" />
                </vs-button>
                <vs-dropdown-menu class="du-menu">
                    <vs-dropdown-item @click="libroWebUnidad()">
                        <feather-icon icon="BookOpenIcon" svgClasses="w-4 h-4" class="mr-2 align-middle" /> Libro web · sin respuestas
                    </vs-dropdown-item>
                    <vs-dropdown-item v-if="mostrarBotonGuia" @click="libroWebUnidadGuia()">
                        <feather-icon icon="CheckSquareIcon" svgClasses="w-4 h-4" class="mr-2 align-middle" /> Libro web · con respuestas
                    </vs-dropdown-item>
                </vs-dropdown-menu>
            </vs-dropdown>
        </div>
    </vx-card>

    <!-- Secciones con su cantidad -->
    <vs-tabs v-model="tabIdx" color="primary" class="du-tabs" alignment="left">
        <vs-tab v-for="s in secciones" :key="s.id" :label="s.nombre + (s.cantidad !== null ? ' (' + s.cantidad + ')' : '')" icon-pack="feather" :icon="s.icono"></vs-tab>
    </vs-tabs>

    <!-- TEMAS -->
    <div v-if="tabMostrar === 0">
        <vs-alert v-if="!temas.length" active="true" color="primary" icon-pack="feather" icon="icon-info">Esta unidad no tiene temas cargados.</vs-alert>
        <vx-card v-else>
            <vs-list>
                <vs-list-item v-for="(item, $index) in temas" :key="$index" :title="item.nombre_tema" class="du-fila-click" @click.native="irdesgloseTema(item)">
                    <template slot="avatar">
                        <vs-avatar :color="item.tipo_tema === 1 ? 'dark' : 'primary'" icon-pack="feather" icon="icon-list" />
                    </template>
                    <vs-button color="primary" type="border" icon-pack="feather" icon="icon-eye" @click.stop="irdesgloseTema(item)">Visualizar</vs-button>
                </vs-list-item>
            </vs-list>
        </vx-card>
    </div>

    <!-- ACTIVIDADES -->
    <vx-card v-if="tabMostrar === 1">
        <vs-list>
            <vs-list-item v-for="(item, $index) in librosunidades" :key="$index" :title="item.nombre_tema" :subtitle="'pág. ' + item.page">
                <template slot="avatar"><vs-avatar color="primary" icon-pack="feather" icon="icon-file-text" /></template>
                <vs-button color="primary" type="filled" @click="verActividad(item, 'actividades')">Ver</vs-button>
            </vs-list-item>
        </vs-list>
    </vx-card>

    <!-- ANIMACIONES -->
    <vx-card v-if="tabMostrar === 2">
        <vs-list>
            <vs-list-item v-for="(item, $index) in librosunidades_anim" :key="$index" :title="item.nombre_tema" :subtitle="'pág. ' + item.page">
                <template slot="avatar"><vs-avatar color="primary" icon-pack="feather" icon="icon-play-circle" /></template>
                <vs-button color="primary" type="filled" @click="verActividad(item, 'animaciones')">Ver</vs-button>
            </vs-list-item>
        </vs-list>
    </vx-card>

    <!-- TELETAREAS -->
    <vx-card v-if="tabMostrar === 4">
        <vs-list>
            <vs-list-item v-for="(item, $index) in teletareasunidades" :key="$index" :title="item.nombre">
                <template slot="avatar"><vs-avatar color="primary" icon-pack="feather" icon="icon-file" /></template>
                <div class="du-acciones">
                    <vs-button color="primary" type="filled" @click="verTeletarea(item)">Ver</vs-button>
                    <vs-button color="primary" type="border" icon-pack="feather" icon="icon-download" @click="descargarTeletarea(item)">Descargar</vs-button>
                </div>
            </vs-list-item>
        </vs-list>
    </vx-card>

    <!-- JUEGOS -->
    <div v-if="tabMostrar === 5">
        <vx-card v-if="juegos.length">
            <vs-list>
                <vs-list-item v-for="(item, $index) in juegos" :key="$index" :title="item.nombre">
                    <template slot="avatar"><vs-avatar color="primary" icon-pack="feather" icon="icon-award" /></template>
                    <vs-button color="primary" type="filled" @click="verJuego(item)">Ver</vs-button>
                </vs-list-item>
            </vs-list>
        </vx-card>
        <!--JUEGOS PROLIPA-->
        <div class="du-juegos-prolipa">
            <vs-list v-if="arregloJuegosProlipa.length > 0">
                <JuegosProlipaVue :arregloJuegosProlipa="arregloJuegosProlipa"/>
            </vs-list>
        </div>
        <!--FIN JUEGOS DE PROLIPA-->
    </div>

    <!-- MATERIAL DE APOYO -->
    <vx-card v-if="tabMostrar === 6">
        <vs-list>
            <vs-list-item v-for="(item, $index) in materialapoyo" :key="$index" :title="item.nombrematerial">
                <template slot="avatar"><vs-avatar color="primary" icon-pack="feather" icon="icon-folder" /></template>
                <vs-button color="primary" type="filled" @click="verMaterial(item)">Ver</vs-button>
            </vs-list-item>
        </vs-list>
    </vx-card>

    <!-- VIDEOS -->
    <vx-card v-if="tabMostrar === 7">
        <vs-list>
            <vs-list-item v-for="(item, $index) in videos" :key="$index" :title="item.nombrevideo">
                <template slot="avatar"><vs-avatar color="primary" icon-pack="feather" icon="icon-video" /></template>
                <vs-button color="primary" type="filled" @click="verVideo(item)">Ver</vs-button>
            </vs-list-item>
        </vs-list>
    </vx-card>

    <!-- SIMULADORES -->
    <vx-card v-if="tabMostrar === 8">
        <vs-list>
            <vs-list-item v-for="(item, $index) in arraySimuladores" :key="$index" :title="item.nombre" :subtitle="item.descripcion || ''">
                <template slot="avatar"><vs-avatar color="primary" icon-pack="feather" icon="icon-monitor" /></template>
                <div class="du-acciones">
                    <vs-button v-if="item.tipo_ruta == 2" color="primary" type="filled" @click="abrirSimuladorEmbebido(item)">Ver</vs-button>
                    <vs-button v-else color="primary" type="filled" @click="abrirSimuladorExterno(item)">Ver</vs-button>
                    <vs-button v-if="item.link_tutorial && item.link_tutorial !== 'null' && item.link_tutorial !== ''" color="primary" type="border" @click="abrirTutorial(item.link_tutorial)">Tutorial</vs-button>
                </div>
            </vs-list-item>
        </vs-list>
    </vx-card>
</div>
</template>


<script>
import historicoMixin from "@/mixins/historicomix";
import Vue from 'vue'
import axios from 'axios'
import vSelect from 'vue-select'
import 'vue-select/dist/vue-select.css';
import JuegosProlipaVue from "./components/Juegos/JuegosProlipa.vue";
import {
    getIdFromUrl
} from 'vue-youtube'
import VueYoutube from 'vue-youtube'
Vue.use(VueYoutube)
Vue.use(axios)
// Lo último que se cargó de cada unidad (y la sección que se estaba viendo): al volver de un tema se muestra al instante
const cacheUnidad = {}

export default {
    mixins: [historicoMixin],
    components: {
        'v-select': vSelect,
        JuegosProlipaVue,
    },
    data() {
        return {
            activePrompt: false,
            activePrompt2: false,
            val: '',
            idlibro: '',
            indexUnidad: '',
            valUnidad: '',
            valMultipe: {
                value1: '',
                value2: ''
            },
            select: [],
            libros: [],
            usuario: [],
            miusuario:[],
            librosunidades: [],
            librosunidades_anim: [],
            planificacionesunidades: [],
            teletareasunidades: [],
            cantactividades: 0,
            cantanimaciones: 0,
            cantplanificaciones: 0,
            canteletareas: 0,
            tabMostrar: 0,
            desdeCache: false,
            nombreUnidad: '',
            txtNombreUnidad: '',
            nombrelibroSelec: '',
            idUnidad: '',
            dataLibroSelec: [],
            carpeta: '',
            juegos: [],
            materialapoyo: [],
            temas: [],
            videos: [],
            arraySimuladores:[],
            popupVideoActive: false,
            youtube: '',
            //variavbles para juegos de prolipa
            arregloJuegosProlipa:[],
            cant_juegosprolipa:0,
            //fin variables par juegos de prolipa
        }
    },
    computed: {
        // sección activa para vs-tabs (tabMostrar guarda el id de la sección)
        tabIdx: {
            get() { return Math.max(0, this.secciones.findIndex(x => x.id === this.tabMostrar)) },
            set(i) { const x = this.secciones[i]; if (x) this.tabMostrar = x.id },
        },
        validName() {
            return (this.valMultipe.value1.length > 0 && this.valMultipe.value2.length > 0)
        },
        etiquetaUnidad() {
            const t = this.txtNombreUnidad
            const base = (!t || t === 'null' || t === 'undefined') ? 'Unidad' : t
            return base + ' ' + this.valUnidad
        },
        tituloUnidad() {
            const n = this.nombreUnidad
            return (n && n !== 'null' && n !== 'undefined') ? n : this.nombrelibroSelec
        },
        // Secciones de la unidad: solo las que tienen contenido (Temas siempre)
        secciones() {
            const juegos = this.juegos.length + this.arregloJuegosProlipa.length
            return [
                { id: 0, nombre: 'Temas', icono: 'icon-list', cantidad: this.temas.length, ver: true },
                { id: 1, nombre: 'Actividades', icono: 'icon-file-text', cantidad: this.cantactividades, ver: this.cantactividades > 0 },
                { id: 2, nombre: 'Animaciones', icono: 'icon-play-circle', cantidad: this.cantanimaciones, ver: this.cantanimaciones > 0 },
                { id: 4, nombre: 'Teletareas', icono: 'icon-file', cantidad: this.canteletareas, ver: this.canteletareas > 0 },
                { id: 5, nombre: 'Juegos', icono: 'icon-award', cantidad: juegos, ver: juegos > 0 },
                { id: 6, nombre: 'Material de apoyo', icono: 'icon-folder', cantidad: this.materialapoyo.length, ver: this.materialapoyo.length > 0 },
                { id: 7, nombre: 'Videos', icono: 'icon-video', cantidad: this.videos.length, ver: this.videos.length > 0 },
                { id: 8, nombre: 'Simulador', icono: 'icon-monitor', cantidad: this.arraySimuladores.length, ver: this.arraySimuladores.length > 0 },
            ].filter(x => x.ver)
        },
        mostrarBotonGuia() {
            // Verificar primero si existe la URL de la guía
            let urlGuia = localStorage.url_guiaweb
            if (!urlGuia || urlGuia === 'null' || urlGuia === 'undefined' || urlGuia === '') {
                return false
            }
            // Verificar si las páginas de guía de la unidad actual son válidas
            let pagInicioGuia = localStorage.pag_inicio_guia
            let pagFinGuia = localStorage.pag_fin_guia
            return pagInicioGuia !== null && pagInicioGuia !== 'null' && pagInicioGuia !== 'undefined' &&
                   pagFinGuia !== null && pagFinGuia !== 'null' && pagFinGuia !== 'undefined'
        }
    },
    created() {
        this.usuario = JSON.parse(localStorage.getItem('usuario'))
        this.miusuario = this.usuario
        this.idlibro = localStorage.getItem('idlibro')
        this.indexUnidad = localStorage.getItem('indexUnidad')
        this.valUnidad = localStorage.getItem('valUnidad')
        this.nombrelibroSelec = localStorage.getItem('nombrelibroSelec')
        this.idUnidad = localStorage.getItem('idUnidad')
        this.carpeta = localStorage.getItem('carpetaLibroSelec')
        this.nombreUnidad = localStorage.getItem('nombreUnidad') || ''
        this.txtNombreUnidad = localStorage.getItem('txtNombreUnidad') || ''
        const c = cacheUnidad[this.idUnidad]
        if (c) {
            this.desdeCache = true
            Object.keys(c.datos).forEach(k => { this[k] = c.datos[k] })
            this.tabMostrar = c.tab
        }
    },
    watch: {
        tabMostrar(t) {
            if (cacheUnidad[this.idUnidad]) cacheUnidad[this.idUnidad].tab = t
        },
    },
    mounted() {
      let me = this
      me.getTodosJuegosProlipa()
      this.getLibros()
    },
    // vs-popup se mueve a <body>: al salir de la pantalla se quita para que no quede abierto sobre la siguiente
    beforeDestroy() {
        this.$children.forEach(c => { if (c.$options.name === 'VsPopup' && c.$el && c.$el.parentNode) c.$el.parentNode.removeChild(c.$el) })
    },
    methods: {
        guardarCache() {
            const campos = ['temas', 'librosunidades', 'cantactividades', 'librosunidades_anim', 'cantanimaciones', 'teletareasunidades', 'canteletareas', 'juegos', 'materialapoyo', 'videos', 'arraySimuladores', 'arregloJuegosProlipa']
            const datos = {}
            campos.forEach(k => { datos[k] = this[k] })
            const previo = cacheUnidad[this.idUnidad]
            cacheUnidad[this.idUnidad] = { datos, tab: previo ? previo.tab : this.tabMostrar }
        },
        // Flecha: vuelve a la pantalla en la que estaba
        volver() {
            if (window.history.length > 1) this.$router.back()
            else this.$router.push('/docente/libro/desgloselibro')
        },
        async getLibros() {
            let me = this
            if (!me.desdeCache) me.$vs.loading()

            this.$http.get(this.$server_url+'temasUnidad_id/' + me.idUnidad)
                .then(function (response) {
                    me.temas = response.data
                })
                .catch(function (error) {}),

                this.$http.get(this.$server_url+'actividades_libros_unidad/' + me.idUnidad)
                .then(function (response) {
                    me.librosunidades = response.data
                    me.cantactividades = response.data.length
                })
                .catch(function (error) {}),

                this.$http.get(this.$server_url+'animaciones_libros_unidad/' + me.idUnidad)
                .then(function (response) {
                    me.librosunidades_anim = response.data
                    me.cantanimaciones = response.data.length
                })
                .catch(function (error) {})

            this.$http.get(this.$server_url+'teletareasunidades/' + me.idUnidad)
                .then(function (response) {
                    me.teletareasunidades = response.data
                    me.canteletareas = response.data.length
                })
                .catch(function (error) {}),

                this.$http.get(this.$server_url+'juegos_unidad/' + me.idUnidad)
                .then(function (response) {
                    me.juegos = response.data
                })
                .catch(function (error) {}),

                this.$http.get(this.$server_url+'materialapoyo_unidad/' + me.idUnidad)
                .then(function (response) {
                    me.materialapoyo = response.data
                })
                .catch(function (error) {}),

                this.$http.get(this.$server_url+'videos_libro_unidad/' + me.idUnidad)
                .then(function (response) {
                    me.videos = response.data
                })
                .catch(function (error) {}),

                this.$http.get(this.$server_url+'simuladoresPorUnidad?id_unidad=' + me.idUnidad)
                .then(function (response) {
                    me.arraySimuladores = response.data
                    me.guardarCache()
                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    console.log(error + ' error');
                    me.$vs.loading.close()
                })

                
        },
        getTodosJuegosProlipa(){
          let me = this
          me.cant_juegosprolipa = 0
          const formData = new FormData();
          formData.append('unidad',localStorage.valUnidad)
          formData.append('id_asignatura', localStorage.idasignatura);
          this.$http.post(this.$server_url + 'j_juegos_tipo_prolipaTodos', formData)
              .then(res => {
                if(res.data.items && res.data.items.length > 0){
                  me.arregloJuegosProlipa = res.data.items;
                  me.cant_juegosprolipa = me.arregloJuegosProlipa.length
                  me.guardarCache()
                }
              })
              .catch(function (error) {
                  console.log(error);
              })
        },
        verActividad(item,folder) {
            let me = this;
            let link = item.link
            //guardar en historico las activas
            if(folder == "actividades"){
                let h_idinstitucion = me.miusuario.institucion_idInstitucion;
                let h_idusuario = me.miusuario.idusuario;
                let h_idgrupo = me.miusuario.id_group;
                let h_idasignatura = localStorage.idasignatura
                let h_nombreasignatura = localStorage.nombreasignatura
                let h_recursotipo = 19; //19 = actividades
                let datoHistorico = {
                    'user_nombre': me.miusuario.nombres,
                    'user_apellido': me.miusuario.apellidos,
                    'user_email': me.miusuario.email,
                    'user_cedula': me.miusuario.cedula,
                    'recurso_accion': 'ver',
                    'recurso_tipo': 'actividades',
                    'recurso_nombre': item.nombre_tema,
                    'recurso_detalle': 'clasificacion '+item.clasificacion,
                    'recurso_detalle2': 'abierto desde la unidad '+localStorage.valUnidad,
                }
                 me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
                 me.saveHistoricoActividades(item.nombre_tema,folder,1,item.page)
            }
            //guardar en historico las animaciones
            else{
                let h_idinstitucion = me.miusuario.institucion_idInstitucion;
                let h_idusuario = me.miusuario.idusuario;
                let h_idgrupo = me.miusuario.id_group;
                let h_idasignatura = localStorage.idasignatura
                let h_nombreasignatura = localStorage.nombreasignatura
                let h_recursotipo = 20; //20 = animaciones
                let datoHistorico = {
                    'user_nombre': me.miusuario.nombres,
                    'user_apellido': me.miusuario.apellidos,
                    'user_email': me.miusuario.email,
                    'user_cedula': me.miusuario.cedula,
                    'recurso_accion': 'ver',
                    'recurso_tipo': 'animaciones',
                    'recurso_nombre': item.nombre_tema,
                    'recurso_detalle': 'clasificacion '+item.clasificacion,
                    'recurso_detalle2': 'abierto desde la unidad '+localStorage.valUnidad,
                }
                me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
                me.saveHistoricoActividades(item.nombre_tema,folder,3,item.page)
            }
            localStorage.vistalibro = 'todo'
            localStorage.url_actividad = this.carpeta + '/' + folder + '/' + link + '.html';
            this.$router.push('/docente/libro/digital');
        },
        saveHistoricoActividades(activity,folder,tipo,page){
            let me = this;
            let asignatura_id = localStorage.idasignatura
            let idusuario     = me.usuario.idusuario
            let url           = folder
            let actividad     = activity
            let periodo_id    = localStorage.periodo_id
            this.$http.get(this.$server_url+'conteoActividad?asignatura_id='+asignatura_id+'&idusuario='+idusuario+'&url='+url+'&actividad='+actividad+'&periodo_id='+periodo_id+'&pagina='+page+'&tipo='+tipo)
                .then(function (res) {
                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    console.log(error + ' error');
                    me.$vs.loading.close()
                })
        },
        verPlanificacion(web) {
            window.open(this.$data_url+'tareas/upload/planificacion/' + web, '_blank');
        },
        verTeletarea(item) {
            let me = this
            if (this.usuario.id_group == 9 && item.nombre.substr(-3) == "pdf") {
                this.$vs.notify({
                    text: 'El archivo no esta disponible en la version DEMO',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return
            }
            let h_idinstitucion = me.miusuario.institucion_idInstitucion;
            let h_idusuario = me.miusuario.idusuario;
            let h_idgrupo = me.miusuario.id_group;
            let h_idasignatura = localStorage.idasignatura
            let h_nombreasignatura = localStorage.nombreasignatura
            let h_recursotipo = 4; //4 = teletarea
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'ver',
                'recurso_tipo': 'teletarea',
                'recurso_nombre': item.nombre,
                'recurso_detalle': 'nombre del tema '+item.nombre_tema,
                'recurso_detalle2': 'abierto desde la unidad '+localStorage.valUnidad,
            }
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
            me.saveHistoricoActividades(item.nombre,item.url,4,0)
            if (item.nombre.substr(-3) == "pdf") {
                window.open(this.$data_url+'tareas/' + item.url, '_blank');
            } else if (item.mime = "application/pdf") {
                window.open('https://view.officeapps.live.com/op/embed.aspx?src='+this.$data_url+'tareas/' + item.url, '_blank');
            }
        },
        descargarTeletarea(item) {
            let me = this;
            if (this.usuario.id_group == 9 && item.nombre.substr(-3) == "pdf") {
                this.$vs.notify({
                    text: 'El archivo no esta disponible en la version DEMO',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return
            }
            let h_idinstitucion = me.miusuario.institucion_idInstitucion;
            let h_idusuario = me.miusuario.idusuario;
            let h_idgrupo = me.miusuario.id_group;
            let h_idasignatura = localStorage.idasignatura
            let h_nombreasignatura = localStorage.nombreasignatura
            let h_recursotipo = 4; //4 = teletarea
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'descargar',
                'recurso_tipo': 'teletarea',
                'recurso_nombre': item.nombre,
                'recurso_detalle': 'nombre del tema '+item.nombre_tema,
                'recurso_detalle2': 'abierto desde la unidad '+localStorage.valUnidad,
            }
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
            me.saveHistoricoActividades(item.nombre,item.url,4,0)
            window.open(this.$data_url+'tareas/' + item.url, '_blank');
        },
        verJuego(item) {
            let me = this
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
                'recurso_accion': 'ver',
                'recurso_tipo': 'juego',
                'recurso_nombre': item.nombre,
                'recurso_detalle': '',
                'recurso_detalle2': 'abierto desde la unidad '+localStorage.valUnidad,
            }
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
            me.saveHistoricoActividades(item.nombre,item.carpeta,5,0)
            localStorage.url_juego = item.carpeta;
            this.$router.push('/docente/juego/digital');
            // window.open('/docente/juego/digital', '_blank');
        },
        verMaterial(item) {
            let me = this
            let h_idinstitucion = me.miusuario.institucion_idInstitucion;
            let h_idusuario = me.miusuario.idusuario;
            let h_idgrupo = me.miusuario.id_group;
            let h_idasignatura = localStorage.idasignatura
            let h_nombreasignatura = localStorage.nombreasignatura
            let h_recursotipo = 9; //9 = material
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'ver',
                'recurso_tipo': 'material',
                'recurso_nombre': item.nombrematerial,
                'recurso_detalle': '',
                'recurso_detalle2': 'abierto desde la unidad '+localStorage.valUnidad,
            }
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
            me.saveHistoricoActividades(item.nombrematerial,item.webmaterial,2,0)
            localStorage.url_material = item.webmaterial
            this.$router.push('/docente/material/digital');
            // window.open('/docente/material/digital', '_blank');
        },
        irdesgloseTema(item) {
            localStorage.idtemaSelec = item.id
            localStorage.nombre_tema = item.nombre_tema
            this.$router.push('/docente/libro/desglosetema');
        },
        verVideo(item) {
            let me = this
            let url = item.webvideo
            //guardar historico
            let h_idinstitucion     = me.miusuario.institucion_idInstitucion;
            let h_idusuario         = me.miusuario.idusuario;
            let h_idgrupo           = me.miusuario.id_group;
            let h_idasignatura      = localStorage.idasignatura
            let h_nombreasignatura  = localStorage.nombreasignatura
            let h_recursotipo = 18; //18 = videos tema
            let datoHistorico = {
                'user_nombre':      me.miusuario.nombres,
                'user_apellido':    me.miusuario.apellidos,
                'user_email':       me.miusuario.email,
                'user_cedula':      me.miusuario.cedula,
                'recurso_accion':   'abrir',
                'recurso_tipo':     'videos tema',
                'recurso_nombre':   item.nombrevideo,
                'recurso_detalle':  '',
                'recurso_detalle2': 'abierto desde la unidad '+localStorage.valUnidad,
            }
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
            me.saveHistoricoActividades(item.nombrevideo,item.webvideo,6,0)
            //proceso
            me.popupVideoActive = true
            const youtubeId = getIdFromUrl(url)
            me.youtube = youtubeId;
            console.log('url ' + url, 'id yout '+ youtubeId)
        },
        libroWebUnidad() {
            localStorage.vistalibro = 'por_unidad'
            let route = this.$router.resolve({
                path: '/docente/libro/digital'
            });
            //Esta ruta es para abrir en la misma página.
            // this.$router.resolve('/docente/libro/digital');
            window.open(route.href, '_blank');
        },
        libroWebUnidadGuia() {
            localStorage.vistalibro = 'por_unidad_guia'
            let route = this.$router.resolve({
                path: '/docente/libro/digital'
            });
            window.open(route.href, '_blank');
        },
        abrirSimuladorEmbebido(item) {
            let me = this;
            // Guardar historico
            let h_idinstitucion = me.miusuario.institucion_idInstitucion;
            let h_idusuario = me.miusuario.idusuario;
            let h_idgrupo = me.miusuario.id_group;
            let h_idasignatura = localStorage.idasignatura;
            let h_nombreasignatura = localStorage.nombreasignatura;
            let h_recursotipo = 21; // 21 = simulador
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'ver',
                'recurso_tipo': 'simulador embebido',
                'recurso_nombre': item.nombre,
                'recurso_detalle': item.descripcion,
                'recurso_detalle2': 'abierto desde la unidad ' + localStorage.valUnidad,
            };
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico);
            
            // Guardar la URL en localStorage y abrir
            localStorage.setItem('simulador_url', item.link);
            localStorage.setItem('simulador_nombre', item.nombre || '');
            localStorage.setItem('simulador_asignatura', item.nombreasignatura || '');
            localStorage.setItem('simulador_tutorial', item.link_tutorial && item.link_tutorial !== 'null' ? item.link_tutorial : '');
            window.open('/admin/simulador/ruta', '_blank');
        },
        abrirSimuladorExterno(item) {
            let me = this;
            // Guardar historico
            let h_idinstitucion = me.miusuario.institucion_idInstitucion;
            let h_idusuario = me.miusuario.idusuario;
            let h_idgrupo = me.miusuario.id_group;
            let h_idasignatura = localStorage.idasignatura;
            let h_nombreasignatura = localStorage.nombreasignatura;
            let h_recursotipo = 21; // 21 = simulador
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'ver',
                'recurso_tipo': 'simulador externo',
                'recurso_nombre': item.nombre,
                'recurso_detalle': item.descripcion,
                'recurso_detalle2': 'abierto desde la unidad ' + localStorage.valUnidad,
            };
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico);
            
            // Abrir link externo
            window.open(item.link, '_blank');
        },
        abrirTutorial(link) {
            window.open(link, '_blank');
        },
    },
}
</script>

<style>
.du-menu .vs-dropdown--item-link { white-space: nowrap; }
/* Popup del video */
.custom-popup .vs-popup{
  /* video 16:9 que cabe en la ventana: ancho limitado por el alto disponible */
  width: min(1100px, 95vw, calc((100vh - 170px) * 1.7778)) !important;
  max-width: 95vw;
}

.youtube-video {
  width: 100% !important;
  height: auto; /* Ajustar la altura automáticamente */
}

.modal-body {
  padding: 0;
}

.youtube-wrapper {
  position: relative;
  width: 100%;
  height: 0;
  padding-top: 56.25%; /* proporción 16:9 */
  overflow: hidden;
}

.youtube-wrapper iframe {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  border: none;
}
</style>

<style scoped>
/* Solo acomodo (flex/grid/espaciado); el aspecto lo ponen los componentes Vuexy */
.du-volver { margin-bottom: 12px; }
.du-cab-card { margin-bottom: 20px; }
.du-cab { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.du-cab-texto { flex: 1; min-width: 0; }
.du-eyebrow { margin: 0; font-size: 0.75rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; }
.du-titulo { margin: 4px 0 0; font-size: 1.4rem; font-weight: 600; letter-spacing: -0.01em; }
.du-sub { margin: 6px 0 0; font-size: 0.875rem; opacity: 0.7; }
.du-abrir { flex-shrink: 0; }
.du-tabs { margin-bottom: 20px; }
.du-fila-click { cursor: pointer; }
.du-acciones { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
.du-juegos-prolipa { margin-top: 12px; }

@media (max-width: 640px) {
  .du-cab { flex-wrap: wrap; }
  .du-abrir { width: 100%; }
}
</style>
