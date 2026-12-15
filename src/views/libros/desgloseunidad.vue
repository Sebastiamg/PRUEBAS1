<template>
<div class="du">
    <vs-popup title="Ver video" :active.sync="popupVideoActive" class="custom-popup">
      <div class="modal-body">
  <div class="youtube-wrapper">
    <youtube :video-id="youtube" class="youtube-video"></youtube>
      </div>
      </div>
    </vs-popup>

    <!-- Volver -->
    <button type="button" class="du-volver" title="Regresar a la pantalla anterior" aria-label="Regresar a la pantalla anterior" @click="volver">
        <feather-icon icon="ArrowLeftIcon" svgClasses="w-5 h-5" /> Regresar
    </button>

    <!-- Encabezado: unidad y libro; a la derecha, abrir el libro de la unidad -->
    <div class="du-cab">
        <div class="du-cab-texto">
            <p class="du-eyebrow">{{ etiquetaUnidad }} · {{ nombrelibroSelec }}</p>
            <h1 class="du-titulo">{{ tituloUnidad }}</h1>
            <p class="du-sub">Toca un recurso para abrirlo. Los temas tienen sus propios recursos.</p>
        </div>
        <div class="du-abrir" @click.stop>
            <button type="button" class="du-btn-abrir" aria-haspopup="true" :aria-expanded="String(menuAbierto)" @click="menuAbierto = !menuAbierto">
                <feather-icon icon="BookOpenIcon" svgClasses="w-4 h-4" /> Abrir libro
                <feather-icon icon="ChevronDownIcon" svgClasses="w-4 h-4" />
            </button>
            <ul v-if="menuAbierto" class="du-menu" role="menu">
                <li role="none">
                    <button type="button" role="menuitem" class="du-menu-item" @click="menuAbierto = false; libroWebUnidad()">
                        <feather-icon icon="BookOpenIcon" svgClasses="w-4 h-4" /> Libro web · sin respuestas
                    </button>
                </li>
                <li v-if="mostrarBotonGuia" role="none">
                    <button type="button" role="menuitem" class="du-menu-item" @click="menuAbierto = false; libroWebUnidadGuia()">
                        <feather-icon icon="CheckSquareIcon" svgClasses="w-4 h-4" /> Libro web · con respuestas
                    </button>
                </li>
            </ul>
        </div>
    </div>

    <!-- Secciones con su cantidad -->
    <div class="du-tabs" role="tablist">
        <button v-for="s in secciones" :key="s.id" type="button" role="tab" class="du-tab"
            :class="{ 'du-tab-activa': tabMostrar === s.id }" :aria-selected="String(tabMostrar === s.id)" @click="tabMostrar = s.id">
            <feather-icon :icon="s.icono" svgClasses="w-4 h-4" /> {{ s.nombre }}
            <span v-if="s.cantidad !== null" class="du-cuenta">{{ s.cantidad }}</span>
        </button>
    </div>

    <!-- TEMAS -->
    <div v-if="tabMostrar === 0">
        <p v-if="!temas.length" class="du-vacio">Esta unidad no tiene temas cargados.</p>
        <ul v-else class="du-lista">
            <li v-for="(item, $index) in temas" :key="$index" class="du-fila du-fila-click" @click="irdesgloseTema(item)">
                <span class="du-punto" :class="item.tipo_tema === 1 ? 'du-punto-gris' : 'du-punto-azul'"></span>
                <span class="du-fila-texto"><span class="du-fila-nombre">{{ item.nombre_tema }}</span></span>
                <button type="button" class="du-btn-mini" @click.stop="irdesgloseTema(item)"><feather-icon icon="EyeIcon" svgClasses="w-4 h-4" /> Visualizar</button>
            </li>
        </ul>
    </div>

    <!-- ACTIVIDADES -->
    <ul v-if="tabMostrar === 1" class="du-lista">
        <li v-for="(item, $index) in librosunidades" :key="$index" class="du-fila">
            <span class="du-fila-icono"><feather-icon icon="FileTextIcon" svgClasses="w-5 h-5" /></span>
            <span class="du-fila-texto"><span class="du-fila-nombre">{{ item.nombre_tema }}</span><span class="du-fila-sub">pág. {{ item.page }}</span></span>
            <button type="button" class="du-btn-mini du-btn-pri" @click="verActividad(item, 'actividades')">Ver</button>
        </li>
    </ul>

    <!-- ANIMACIONES -->
    <ul v-if="tabMostrar === 2" class="du-lista">
        <li v-for="(item, $index) in librosunidades_anim" :key="$index" class="du-fila">
            <span class="du-fila-icono"><feather-icon icon="PlayCircleIcon" svgClasses="w-5 h-5" /></span>
            <span class="du-fila-texto"><span class="du-fila-nombre">{{ item.nombre_tema }}</span><span class="du-fila-sub">pág. {{ item.page }}</span></span>
            <button type="button" class="du-btn-mini du-btn-pri" @click="verActividad(item, 'animaciones')">Ver</button>
        </li>
    </ul>

    <!-- TELETAREAS -->
    <ul v-if="tabMostrar === 4" class="du-lista">
        <li v-for="(item, $index) in teletareasunidades" :key="$index" class="du-fila">
            <span class="du-fila-icono"><feather-icon icon="FileIcon" svgClasses="w-5 h-5" /></span>
            <span class="du-fila-texto"><span class="du-fila-nombre">{{ item.nombre }}</span></span>
            <span class="du-acciones">
                <button type="button" class="du-btn-mini du-btn-pri" @click="verTeletarea(item)">Ver</button>
                <button type="button" class="du-btn-mini" @click="descargarTeletarea(item)"><feather-icon icon="DownloadIcon" svgClasses="w-4 h-4" /> Descargar</button>
            </span>
        </li>
    </ul>

    <!-- JUEGOS -->
    <div v-if="tabMostrar === 5">
        <ul v-if="juegos.length" class="du-lista">
            <li v-for="(item, $index) in juegos" :key="$index" class="du-fila">
                <span class="du-fila-icono"><feather-icon icon="AwardIcon" svgClasses="w-5 h-5" /></span>
                <span class="du-fila-texto"><span class="du-fila-nombre">{{ item.nombre }}</span></span>
                <button type="button" class="du-btn-mini du-btn-pri" @click="verJuego(item)">Ver</button>
            </li>
        </ul>
        <!--JUEGOS PROLIPA-->
        <div class="du-juegos-prolipa">
            <vs-list v-if="arregloJuegosProlipa.length > 0">
                <JuegosProlipaVue :arregloJuegosProlipa="arregloJuegosProlipa"/>
            </vs-list>
        </div>
        <!--FIN JUEGOS DE PROLIPA-->
    </div>

    <!-- MATERIAL DE APOYO -->
    <ul v-if="tabMostrar === 6" class="du-lista">
        <li v-for="(item, $index) in materialapoyo" :key="$index" class="du-fila">
            <span class="du-fila-icono"><feather-icon icon="FolderIcon" svgClasses="w-5 h-5" /></span>
            <span class="du-fila-texto"><span class="du-fila-nombre">{{ item.nombrematerial }}</span></span>
            <button type="button" class="du-btn-mini du-btn-pri" @click="verMaterial(item)">Ver</button>
        </li>
    </ul>

    <!-- VIDEOS -->
    <ul v-if="tabMostrar === 7" class="du-lista">
        <li v-for="(item, $index) in videos" :key="$index" class="du-fila">
            <span class="du-fila-icono"><feather-icon icon="VideoIcon" svgClasses="w-5 h-5" /></span>
            <span class="du-fila-texto"><span class="du-fila-nombre">{{ item.nombrevideo }}</span></span>
            <button type="button" class="du-btn-mini du-btn-pri" @click="verVideo(item)">Ver</button>
        </li>
    </ul>

    <!-- SIMULADORES -->
    <ul v-if="tabMostrar === 8" class="du-lista">
        <li v-for="(item, $index) in arraySimuladores" :key="$index" class="du-fila">
            <span class="du-fila-icono"><feather-icon icon="MonitorIcon" svgClasses="w-5 h-5" /></span>
            <span class="du-fila-texto"><span class="du-fila-nombre">{{ item.nombre }}</span><span v-if="item.descripcion" class="du-fila-sub">{{ item.descripcion }}</span></span>
            <span class="du-acciones">
                <button v-if="item.tipo_ruta == 2" type="button" class="du-btn-mini du-btn-pri" @click="abrirSimuladorEmbebido(item)">Ver</button>
                <button v-else type="button" class="du-btn-mini du-btn-pri" @click="abrirSimuladorExterno(item)">Ver</button>
                <button v-if="item.link_tutorial && item.link_tutorial !== 'null' && item.link_tutorial !== ''" type="button" class="du-btn-mini" @click="abrirTutorial(item.link_tutorial)">Tutorial</button>
            </span>
        </li>
    </ul>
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
            menuAbierto: false,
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
                { id: 0, nombre: 'Temas', icono: 'ListIcon', cantidad: this.temas.length, ver: true },
                { id: 1, nombre: 'Actividades', icono: 'FileTextIcon', cantidad: this.cantactividades, ver: this.cantactividades > 0 },
                { id: 2, nombre: 'Animaciones', icono: 'PlayCircleIcon', cantidad: this.cantanimaciones, ver: this.cantanimaciones > 0 },
                { id: 4, nombre: 'Teletareas', icono: 'FileIcon', cantidad: this.canteletareas, ver: this.canteletareas > 0 },
                { id: 5, nombre: 'Juegos', icono: 'AwardIcon', cantidad: juegos, ver: juegos > 0 },
                { id: 6, nombre: 'Material de apoyo', icono: 'FolderIcon', cantidad: this.materialapoyo.length, ver: this.materialapoyo.length > 0 },
                { id: 7, nombre: 'Videos', icono: 'VideoIcon', cantidad: this.videos.length, ver: this.videos.length > 0 },
                { id: 8, nombre: 'Simulador', icono: 'MonitorIcon', cantidad: this.arraySimuladores.length, ver: this.arraySimuladores.length > 0 },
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
      document.addEventListener('click', this.cerrarMenu)
      me.getTodosJuegosProlipa()
      this.getLibros()
    },
    beforeDestroy() {
        document.removeEventListener('click', this.cerrarMenu)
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
        cerrarMenu() {
            this.menuAbierto = false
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
.tabVertical {
    cursor: pointer;

}

.tabVertical:hover {
    color: #1373FF;
}

.btn_ver {
    font-size: 14px;
    padding: 5px 15px 5px 15px !important;
}

.custom-popup .vs-popup{
  width: 1500px !important;
}
#video {
  width: 100%;
}

.youtube-video {
  width: 100% !important;
  height: auto; /* Ajustar la altura automáticamente */
}

.modal-body {
  height: 70vh; /* controlas el alto del modal */
  padding: 0;   /* opcional: elimina padding para aprovechar el espacio */
}

.youtube-wrapper {
  position: relative;
  width: 100%;
  height: 100%;  /* ocupa toda la altura del modal */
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
.du-volver { display: inline-flex; align-items: center; gap: 6px; margin-bottom: 12px; padding: 7px 14px 7px 10px; font-size: 0.875rem; font-weight: 500; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 999px; cursor: pointer; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06); transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease; }
.du-volver:hover { color: #0369a1; background: #f0f9ff; border-color: #bae6fd; }
.du-cab { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 20px; }
.du-cab-texto { flex: 1; min-width: 0; }
.du-eyebrow { margin: 0; font-size: 0.75rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #0284c7; }
.du-titulo { margin: 4px 0 0; font-size: 1.4rem; font-weight: 600; letter-spacing: -0.01em; color: #0f172a; }
.du-sub { margin: 6px 0 0; font-size: 0.875rem; color: #64748b; }

/* Abrir libro */
.du-abrir { position: relative; flex-shrink: 0; }
.du-btn-abrir { display: inline-flex; align-items: center; gap: 8px; padding: 9px 16px; font-size: 0.875rem; font-weight: 600; color: #fff; background: #0284c7; border: 0; border-radius: 10px; cursor: pointer; transition: background 0.15s ease; }
.du-btn-abrir:hover { background: #0369a1; }
.du-menu { position: absolute; right: 0; z-index: 50; min-width: 240px; margin: 6px 0 0; padding: 6px; list-style: none; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; box-shadow: 0 10px 30px rgba(15, 23, 42, 0.15); }
.du-menu-item { display: flex; align-items: center; gap: 10px; width: 100%; padding: 9px 12px; font-size: 0.875rem; text-align: left; color: #1e293b; background: none; border: 0; border-radius: 8px; cursor: pointer; }
.du-menu-item:hover { background: #f0f9ff; color: #0369a1; }

/* Secciones */
.du-tabs { display: flex; gap: 4px; margin-bottom: 20px; overflow-x: auto; overflow-y: hidden; border-bottom: 1px solid #e2e8f0; }
/* sin barra de desplazamiento visible (se sigue pudiendo deslizar) */
.du-tabs { scrollbar-width: none; -ms-overflow-style: none; }
.du-tabs::-webkit-scrollbar { display: none; }
.du-tab { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; margin-bottom: -1px; padding: 10px 14px; font-size: 0.9rem; font-weight: 500; color: #64748b; background: none; border: 0; border-bottom: 2px solid transparent; cursor: pointer; transition: color 0.15s ease, border-color 0.15s ease; }
.du-tab:hover { color: #0f172a; }
.du-tab-activa { color: #0369a1; border-bottom-color: #0284c7; font-weight: 600; }
.du-cuenta { padding: 0 7px; font-size: 0.72rem; font-weight: 600; line-height: 1.4rem; color: #475569; background: #f1f5f9; border-radius: 999px; }
.du-tab-activa .du-cuenta { color: #0369a1; background: #e0f2fe; }

/* Listas */
.du-vacio { margin: 0; padding: 28px 16px; text-align: center; font-size: 0.875rem; color: #64748b; border: 1px dashed #cbd5e1; border-radius: 12px; }
.du-lista { margin: 0; padding: 0; list-style: none; overflow: hidden; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; }
.du-fila { display: flex; align-items: center; gap: 12px; padding: 12px 16px; }
.du-fila + .du-fila { border-top: 1px solid #f1f5f9; }
.du-fila:hover { background: #f8fafc; }
.du-fila-click { cursor: pointer; }
.du-fila-icono { flex-shrink: 0; display: grid; place-items: center; width: 36px; height: 36px; color: #64748b; background: #f1f5f9; border-radius: 8px; }
.du-punto { flex-shrink: 0; width: 8px; height: 8px; border-radius: 50%; }
.du-punto-gris { background: #94a3b8; }
.du-punto-azul { background: #0ea5e9; }
.du-fila-texto { flex: 1; min-width: 0; }
.du-fila-nombre { display: block; font-size: 0.875rem; font-weight: 500; color: #0f172a; }
.du-fila-sub { display: block; margin-top: 1px; font-size: 0.75rem; color: #64748b; }
.du-acciones { display: flex; flex-shrink: 0; gap: 8px; }
.du-btn-mini { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; padding: 6px 12px; font-size: 0.8rem; font-weight: 500; color: #334155; background: #fff; border: 1px solid #cbd5e1; border-radius: 8px; cursor: pointer; }
.du-btn-mini:hover { background: #f8fafc; }
.du-btn-pri { color: #fff; background: #0284c7; border-color: #0284c7; }
.du-btn-pri:hover { background: #0369a1; }
.du-juegos-prolipa { margin-top: 12px; }

@media (max-width: 640px) {
  .du-cab { flex-wrap: wrap; }
  .du-abrir { width: 100%; }
  .du-btn-abrir { width: 100%; justify-content: center; }
  .du-menu { left: 0; right: 0; }
  .du-fila { flex-wrap: wrap; }
}
</style>
