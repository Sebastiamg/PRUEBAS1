<template>
<div class="dlb">
    <!-- Encabezado: portada, nombre y aviso de libro Plus -->
    <button type="button" class="dlb-volver" title="Regresar a la pantalla anterior" aria-label="Regresar a la pantalla anterior" @click="volver">
        <feather-icon icon="ArrowLeftIcon" svgClasses="w-5 h-5" /> Regresar
    </button>
    <div class="dlb-cab">
        <div class="dlb-portada-caja">
            <img v-if="libros[0]" class="dlb-portada" :src="portadaLibro(libros[0])" :alt="'Portada de ' + libros[0].nombrelibro" @error="$event.target.style.visibility = 'hidden'">
            <div v-else class="dlb-esqueleto dlb-portada"></div>
        </div>
        <div class="dlb-cab-texto">
            <h1 v-if="libros[0]" class="dlb-titulo">{{ libros[0].nombrelibro }}</h1>
            <div v-else class="dlb-esqueleto" style="height:1.6rem;width:60%;"></div>
            <p v-if="id_folleto > 0" class="dlb-plus">
                <feather-icon icon="FileTextIcon" svgClasses="w-3 h-3" /> Este libro viene con su folleto
            </p>
            <p class="dlb-sub">Elige una unidad para ver sus actividades, videos y recursos.</p>
        </div>
        <!-- Abrir el libro: con o sin respuestas (y las otras versiones que tenga) -->
        <div v-if="versiones.length" class="dlb-abrir" @click.stop>
            <button type="button" class="dlb-btn-abrir" aria-haspopup="true" :aria-expanded="String(menuAbierto)" @click="menuAbierto = !menuAbierto">
                <feather-icon icon="BookOpenIcon" svgClasses="w-4 h-4" /> Abrir libro
                <feather-icon icon="ChevronDownIcon" svgClasses="w-4 h-4" />
            </button>
            <ul v-if="menuAbierto" class="dlb-menu" role="menu">
                <li v-for="v in versiones" :key="v.id" role="none">
                    <button type="button" role="menuitem" class="dlb-menu-item" @click="abrirVersion(v)">
                        <feather-icon :icon="v.icono" svgClasses="w-4 h-4" /> {{ v.label }}
                    </button>
                </li>
            </ul>
        </div>
    </div>

    <!-- Pestañas -->
    <div class="dlb-tabs" role="tablist">
        <button v-for="t in pestanas" :key="t.id" type="button" role="tab" class="dlb-tab"
            :class="{ 'dlb-tab-activa': tab === t.id }" :aria-selected="String(tab === t.id)" @click="cambiarTab(t.id)">
            <feather-icon :icon="t.icono" svgClasses="w-4 h-4" /> {{ t.nombre }}
        </button>
    </div>

    <!-- UNIDADES -->
    <div v-show="tab === 'unidades'" class="dlb-panel" role="tabpanel">
        <!-- Libro Plus: elegir si ver las unidades del libro o las del folleto -->
        <div v-if="id_folleto > 0" class="dlb-selector" role="group" aria-label="Ver unidades de">
            <button type="button" class="dlb-sel" :class="{ 'dlb-sel-activo': vista === 'libro' }" @click="vista = 'libro'">
                <feather-icon icon="BookOpenIcon" svgClasses="w-4 h-4" /> Libro <small>· {{ unidadesLibro.length }}</small>
            </button>
            <button type="button" class="dlb-sel" :class="{ 'dlb-sel-activo': vista === 'folleto' }" @click="vista = 'folleto'">
                <feather-icon icon="FileTextIcon" svgClasses="w-4 h-4" /> Folleto <small v-if="arrayFolleto.length">· {{ arrayUnidadesFolleto.length }}</small>
            </button>
        </div>
        <div v-if="libros.length > 0" v-show="vista === 'libro'">
            <DesgloseLibroDetalleVue ref="detalleLibro" :libros="libros" :unidadesLibro="unidadesLibro" />
        </div>
        <div v-if="id_folleto > 0 && arrayFolleto.length > 0" v-show="vista === 'folleto'">
            <DesgloseLibroDetalleVue ref="detalleFolleto" :libros="arrayFolleto" :unidadesLibro="arrayUnidadesFolleto" />
        </div>
        <p v-if="id_folleto > 0 && vista === 'folleto' && !arrayFolleto.length" class="dlb-vacio">Cargando el folleto…</p>
    </div>

    <!-- CURSOS -->
    <div v-show="tab === 'cursos'" class="dlb-panel" role="tabpanel">
        <cursosLibroDocente :libros="libros" />
    </div>

    <!-- Visor de planificaciones: el documento se abre aquí mismo -->
    <vs-popup class="dlb-popup-visor" :title="visorTitulo" :active.sync="visorAbierto" @close="cerrarVisor">
        <div class="dlb-visor">
            <!-- Word (.docx): se dibuja aquí mismo, sin depender de Office -->
            <div v-show="visorModo === 'docx' && !visorCargando" ref="visorDocx" class="dlb-visor-docx"></div>
            <p v-if="visorCargando" class="dlb-visor-aviso" role="status">Cargando el documento…</p>
            <iframe v-else-if="visorAbierto && visorUrl" :src="visorUrl" class="dlb-visor-marco" title="Documento de la planificación" allowfullscreen></iframe>
        </div>
    </vs-popup>

    <!-- PLANIFICACIONES -->
    <div v-show="tab === 'planificaciones'" class="dlb-panel" role="tabpanel">
        <p v-if="!planificaciones.length" class="dlb-vacio">Este libro todavía no tiene planificaciones. Cuando Prolipa las publique aparecerán aquí.</p>
        <ul v-else class="dlb-lista">
            <li v-for="(item, $index) in planificaciones" :key="$index" class="dlb-plan">
                <span class="dlb-plan-icono"><feather-icon icon="FileTextIcon" svgClasses="w-5 h-5" /></span>
                <span class="dlb-plan-texto">
                    <span class="dlb-plan-nombre" :title="item.nombreplanificacion">{{ item.nombreplanificacion }}</span>
                    <span v-if="item.descripcionplanificacion" class="dlb-plan-desc">{{ item.descripcionplanificacion }}</span>
                </span>
                <span class="dlb-plan-acciones">
                    <button v-if="puedeVerPlanificacion" type="button" class="dlb-btn-mini" @click="verPlanificacion(item)">
                        <feather-icon icon="EyeIcon" svgClasses="w-4 h-4" /> Visualizar
                    </button>
                    <button v-if="puedeDescargarPlanificacion" type="button" class="dlb-btn-mini dlb-btn-mini-pri" @click="descargarPlanificacion(item)">
                        <feather-icon icon="DownloadIcon" svgClasses="w-4 h-4" /> Descargar
                    </button>
                </span>
            </li>
        </ul>
    </div>

    <!-- RECURSOS -->
    <div v-show="tab === 'recursos'" class="dlb-panel" role="tabpanel">
        <p class="dlb-sub dlb-sub-recursos">Juegos, material de apoyo, fichas y más para este libro.</p>
        <ul class="dlb-recursos">
            <li v-for="r in recursos" :key="r.titulo">
                <div v-if="r.cargando" class="dlb-recurso dlb-recurso-cargando" role="status" :aria-label="'Cargando ' + r.titulo">
                    <span class="dlb-recurso-fantasma-img"></span>
                    <span class="dlb-recurso-fantasma-txt"></span>
                </div>
                <a v-else href="#" class="dlb-recurso" @click.prevent="irRecurso(r)">
                    <img class="dlb-recurso-img" :src="r.img" :alt="r.titulo">
                    <span class="dlb-recurso-nombre">{{ r.titulo }}</span>
                </a>
            </li>
        </ul>
    </div>
</div>
</template>



<script>
import imgAsset1 from '@/assets/images/glosario/simulacion.png'
import imgAsset2 from '@/assets/images/ministerio.png'
import imgAsset3 from '@/assets/images/libro/ficha.png'
import imgAsset4 from '@/assets/images/home/docenteHome/neet.png'
import historicoMixin from "@/mixins/historicomix";
import Vue from 'vue'
import axios from 'axios'
import vSelect from 'vue-select'
import 'vue-select/dist/vue-select.css'
import cursosLibroDocente from '../docentes/cursos.vue'
const DesgloseLibroDetalleVue = () => import('./components/DesgloseLibroDetalle.vue')
Vue.use(axios)
// Lo último que se cargó de cada libro: al volver desde una unidad o un curso se muestra al instante y se actualiza por detrás
const cacheLibro = {}

export default {
    components: {
        'v-select': vSelect,
        cursosLibroDocente,
        DesgloseLibroDetalleVue
    },
    mixins: [historicoMixin],
    data() {
        return {
            visorAbierto: false,
            visorUrl: '',
            visorTitulo: '',
            visorModo: '',
            visorCargando: false,
            visorTurno: 0,
            activePrompt: false,
            activePrompt2: false,
            val: '',
            idlibro: '',
            valMultipe: {
                value1: '',
                value2: ''
            },
            select: [],
            libros: [],
            usuario: [],
            unidadesLibro: [],
            planificaciones: [],
            type: 'margin',
            tab: 'unidades',
            desdeCache: false,
            menuAbierto: false,
            vista: 'libro',

            val_cuaderno: '',
            idcuaderno: '',
            valMultipe_cuaderno: {
                value1: '',
                value2: ''
            },
            select_cuaderno: [],
            cuadernos: [],
            usuario_cuaderno: [],
            datoU: '',
            idusuario: '',
            grupo_usuario: '',
            miusuario: '',
            simulador: 0,
            documentos: [],
            numDocumentos: 0,
            curso: {
                ver: '1',
                agregar: '1',
                editar: '1',
                eliminar: '1',
            },
            cuaderno: {
                guia: '1',
                didactica: '1',
                web: '1',
            },
            planificacion: {
                descargar: '1',
                visualizar: '1',
            },
            //variables para recursos adicionales
            mijuego: {
                agregar: '1',
                editar: '1',
                eliminar: '1',
                ver: '1',
                asignar: '1',
            },
            juegoProlipa: {
                asignar: '1',
                ver: '1',
                previsualizar: '1',
            },
            materialDigital: {
                ver: '1',
                previsualizar: '1',
                asignar: '1',
            },
            materialpdf: {
                subir: '1',
                ver: '1',
                descargar: '1',
                asignar: '1',
            },
            propuesta: {
                ver: '1',
            },
            adaptacion: {
                ver: '1',
            },
            articulo: {
                lengua: '1',
                matematica: '1',
                naturales: '1',
                sociales: '1',
                ensenanza: '1',
            },
            documentom: {
                ver: '1',
            },
            permisosExternos: '',
            link: '',
            //fin de variables para recursos adicionales
            //FIN DE VARIABLES PARA RECURSOS EXTERNOS
            //variables necesidades educativas
            ifHaveNecesidad: false,
            // Tarjetas que dependen de una consulta al servidor: mientras llega la respuesta se muestra un espacio "cargando"
            extrasPend: { simulador: true, documentos: true, necesidad: true },
            //fin variables necesidades educativas
            //variables para folleto
            id_folleto: 0,
            arrayFolleto: [],
            arrayUnidadesFolleto: [],
            //fin variables para folleto
        }
    },
    computed: {
        validName() {
            return (this.valMultipe.value1.length > 0 && this.valMultipe.value2.length > 0)
        },
        // Libro (o folleto, si se está viendo) con el que trabaja el botón «Abrir libro»
        libroActivo() {
            return this.vista === 'folleto' ? this.arrayFolleto[0] : this.libros[0]
        },
        // Versiones para abrir: las mismas que antes mostraban las tarjetas de «Libro»
        versiones() {
            const l = this.libroActivo
            if (!l) return []
            const vacio = (v) => v === null || v === undefined || v === '' || v === 'null'
            const lista = []
            lista.push({ id: 'web', label: 'Libro web · sin respuestas', icono: 'BookOpenIcon', metodo: 'datolibro' })
            if (!vacio(l.weblibro_guia)) lista.push({ id: 'guia', label: 'Libro web · con respuestas', icono: 'CheckSquareIcon', metodo: 'datolibro_guia' })
            // PDF con guía: solo si NO existe libro web con guía
            if (vacio(l.weblibro_guia) && !vacio(l.pdfconguia)) lista.push({ id: 'pdf', label: 'Libro en PDF con guía', icono: 'FileTextIcon', metodo: 'datopdfconguia' })
            if (l.id_serie !== 6 && !vacio(l.guiadidactica)) lista.push({ id: 'didactica', label: 'Guía didáctica (PDF)', icono: 'FileIcon', metodo: 'datopdfguiadidactica' })
            return lista
        },
        pestanas() {
            return [
                { id: 'unidades', nombre: 'Unidades', icono: 'BookOpenIcon' },
                { id: 'cursos', nombre: 'Cursos', icono: 'UsersIcon' },
                { id: 'planificaciones', nombre: 'Planificaciones', icono: 'FileTextIcon' },
                { id: 'recursos', nombre: 'Recursos', icono: 'FolderIcon' },
            ]
        },
        // Mismos permisos de siempre para las planificaciones
        puedeVerPlanificacion() {
            return this.usuario.id_group == 16 ? this.planificacion.visualizar == '1' : true
        },
        puedeDescargarPlanificacion() {
            if (this.grupo_usuario == 9) return false
            return this.usuario.id_group == 16 ? this.planificacion.descargar == '1' : true
        },
        // Recursos adicionales del libro (las mismas tarjetas y rutas de antes; el director tiene sus propias rutas)
        recursos() {
            const d = this.$data_url
            const dir = this.grupo_usuario == 10
            const base = '/director/institucion/docentes/contenidos/libro/'
            const lista = [
                { titulo: 'Zona de diversión', img: d + 'archivos/upload/desglose_libros/img_juego.png', ruta: dir ? base + 'zonadiversion' : '/docente/tipos_juegos_docente' },
                { titulo: 'Material de apoyo', img: d + 'archivos/upload/desglose_libros/img_material.png', ruta: dir ? base + 'materialapoyo' : null, accion: dir ? null : this.irMaterial },
                { titulo: 'Propuestas metodológicas', img: d + 'archivos/upload/iconos/docente-curso/propuesta.png', ruta: dir ? base + 'propuestas2' : '/propuestas2' },
                { titulo: 'Adaptaciones curriculares', img: d + 'archivos/upload/iconos/docente-curso/adaptacion.png', ruta: dir ? base + 'adaptaciones2' : '/adaptaciones2' },
                { titulo: 'Artículos pedagógicos', img: d + 'archivos/upload/desglose_libros/img_articulo.png', ruta: dir ? base + 'ver_aticulos' : '/docente/ver_articulos' },
            ]
            if (this.grupo_usuario == 6) {
                if (this.extrasPend.simulador) lista.push({ titulo: 'Simuladores', cargando: true })
                else if (this.simulador > 0) lista.push({ titulo: 'Simuladores', img: imgAsset1, ruta: '/simulador/docente' })
                if (this.extrasPend.documentos) lista.push({ titulo: 'Documentos Ministeriales', cargando: true })
                else if (this.numDocumentos > 0) lista.push({ titulo: 'Documentos Ministeriales', img: imgAsset2, ruta: '/ministerio/docente' })
                lista.push({ titulo: 'Fichas', img: imgAsset3, ruta: '/lista/fichas' })
                if (this.extrasPend.necesidad) lista.push({ titulo: 'Necesidades Educativas', cargando: true })
                else if (this.ifHaveNecesidad) lista.push({ titulo: 'Necesidades Educativas', img: imgAsset4, ruta: '/lista/necesidades-educativas' })
            }
            return lista
        }
    },
    created() {
        let me = this
        this.usuario = JSON.parse(localStorage.getItem('usuario'));
        this.miusuario = this.usuario;
        this.grupo_usuario = this.miusuario.id_group;
        this.idusuario = this.miusuario.idusuario;
        if (this.grupo_usuario == 10) { //director
            this.datoU = JSON.parse(localStorage.getItem('datoUser'))
            // console.log(this.datoU)
            this.idusuario = this.datoU.idusuario;
        }
        this.idlibro = localStorage.getItem('idlibro')
        // Lo último que se supo de Simuladores, Documentos y Necesidades: las tarjetas salen al instante y luego se confirma con el servidor
        const extras = this.leerExtras()
        if (extras) {
            this.simulador = extras.simulador || 0; this.numDocumentos = extras.documentos || 0; this.ifHaveNecesidad = !!extras.necesidad
            // lo que ya se sabe de una visita anterior no necesita espacio "cargando"
            this.extrasPend = { simulador: extras.simulador === undefined, documentos: extras.documentos === undefined, necesidad: extras.necesidad === undefined }
        }
        const c = cacheLibro[this.claveCache()]
        if (c) {
            this.desdeCache = true
            this.libros = c.libros
            this.unidadesLibro = c.unidadesLibro
            this.planificaciones = c.planificaciones
            this.id_folleto = c.id_folleto
            this.arrayFolleto = c.arrayFolleto
            this.arrayUnidadesFolleto = c.arrayUnidadesFolleto
            // lo que la pantalla deja guardado para el libro y sus unidades
            if (c.libros[0]) { localStorage.nombrelibroSelec = c.libros[0].nombrelibro; localStorage.carpetaLibroSelec = c.libros[0].weblibro }
            localStorage.pag_inicio_guia = c.pagInicioGuia
            localStorage.pag_fin_guia = c.pagFinGuia
        } else {
            this.$vs.loading()
        }
        const tabUrl = this.$route && this.$route.query && this.$route.query.tab
        if (['unidades', 'cursos', 'planificaciones', 'recursos'].includes(tabUrl)) this.tab = tabUrl
        localStorage.vistalibro = 'todo'
    },
    mounted() {
        let me = this
        localStorage.removeItem('url');
        localStorage.removeItem('url_guiaweb');
        localStorage.removeItem('indexUnidad');
        localStorage.removeItem('valUnidad');
        localStorage.removeItem('idUnidad');
        localStorage.removeItem('pag_inicio');
        localStorage.removeItem('pag_fin');
        localStorage.removeItem('pag_inicio_guia');
        localStorage.removeItem('pag_fin_guia');
        document.addEventListener('click', this.cerrarMenu)
        // El servidor atiende las consultas en el orden en que llegan: se piden primero las de la pestaña que se está viendo
        const extras = () => { this.getIfNecesidadEducativa(); this.getSimuladores(); this.getDocumentos() }
        const principal = () => { this.getLibros(); this.getCuadernos() }
        if (this.tab === 'recursos') { extras(); principal() } else { principal(); extras() }
    },
    watch: {
        // Escape cierra el visor de planificaciones
        visorAbierto(abierto) {
            if (abierto) document.addEventListener('keydown', this.teclaVisor)
            else document.removeEventListener('keydown', this.teclaVisor)
        },
    },
    beforeDestroy() {
        document.removeEventListener('click', this.cerrarMenu)
        document.removeEventListener('keydown', this.teclaVisor)
    },
    methods: {
        teclaVisor(e) {
            if (e.key === 'Escape') {
                this.visorAbierto = false
                this.cerrarVisor()
            }
        },
        claveExtras() {
            return 'desglose_extras_' + [this.usuario && this.usuario.idusuario, localStorage.getItem('periodo_id'), localStorage.getItem('idasignatura')].join('_')
        },
        leerExtras() {
            try { return JSON.parse(localStorage.getItem(this.claveExtras()) || 'null') } catch (e) { return null }
        },
        guardarExtras(parcial) {
            try { localStorage.setItem(this.claveExtras(), JSON.stringify(Object.assign({}, this.leerExtras() || {}, parcial))) } catch (e) { /* sin espacio */ }
        },
        claveCache() {
            return [localStorage.getItem('idlibro'), localStorage.getItem('periodo_id'), localStorage.region].join('|')
        },
        guardarCache() {
            cacheLibro[this.claveCache()] = {
                libros: this.libros,
                unidadesLibro: this.unidadesLibro,
                planificaciones: this.planificaciones,
                id_folleto: this.id_folleto,
                arrayFolleto: this.arrayFolleto,
                arrayUnidadesFolleto: this.arrayUnidadesFolleto,
                pagInicioGuia: localStorage.pag_inicio_guia,
                pagFinGuia: localStorage.pag_fin_guia,
            }
        },
        datosStorage(url) {
            let me = this
            localStorage.nombrelibroSelec = url.nombrelibro
            localStorage.carpetaLibroSelec = url.weblibro
        },
        // Flecha: vuelve a la pantalla en la que estaba
        volver() {
            if (window.history.length > 1) this.$router.back()
            else this.$router.push('/docente/libros2')
        },
        abrirVersion(v) {
            this.menuAbierto = false
            const hijo = this.vista === 'folleto' ? this.$refs.detalleFolleto : this.$refs.detalleLibro
            const l = this.libroActivo
            if (!hijo || !l) return
            hijo.datosStorage(l)
            hijo[v.metodo](l)
        },
        cerrarMenu() {
            this.menuAbierto = false
        },
        portadaLibro(l) {
            return l.weblibro != null
                ? this.$data_url + 'archivos/upload/libro/' + l.weblibro + '/' + l.portada
                : this.$data_url + 'tareas/img/' + l.portada
        },
        // La pestaña queda en la URL (?tab=) para que "atrás" vuelva a la misma
        cambiarTab(id) {
            this.tab = id
            const query = Object.assign({}, this.$route.query, { tab: id })
            this.$router.replace({ query }).catch(() => {})
        },
        irRecurso(r) {
            this.datosStorage(this.libros[0])
            if (r.accion) r.accion()
            else this.$router.push(r.ruta)
        },
        irMaterial() {
            let me = this
            if (me.usuario.id_group == 16) {
                me.$router.push('/colegios/lista/materialapoyo')
            } else {
                me.$router.push('/lista/materialapoyo')
            }
        },
        getDocumentos() {
            let me = this;
            this.$http.get(this.$server_url + 'getDocumentosDocente?idasignatura=' + localStorage.getItem("idasignatura"))
                .then(res => {
                    me.documentos = res.data
                    me.numDocumentos = Array.isArray(res.data) ? res.data.length : 0
                    me.guardarExtras({ documentos: me.numDocumentos })
                })
                .catch(error => {
                    console.log('no se conecto a los documentos ministeriales ' + error)
                })
                .then(() => { me.extrasPend.documentos = false })
        },
        //para obtener el listado de los simuladores para el docente
        getSimuladores() {
            let me = this;
            this.$http.get(this.$server_url + 'simulador?asignatura=yes&idasignatura=' + localStorage.getItem("idasignatura"))
                .then(function (res) {
                    me.simulador = res.data.length;
                    me.guardarExtras({ simulador: me.simulador })
                })
                .catch(function (error) {
                    console.log(error + ' error');
                })
                .then(() => { me.extrasPend.simulador = false })
        },
        async getLibros() {
            let me = this;
            if (!me.desdeCache) me.id_folleto = 0
            let idlibro = localStorage.getItem('idlibro')
            let periodo_id = localStorage.getItem('periodo_id')
            let region = localStorage.region;
            // Obtener idusuario desde localStorage
            let usuario = JSON.parse(localStorage.getItem('usuario'));
            let idusuario = usuario ? usuario.idusuario : null;
            this.$http.get(this.$server_url + 'desgloselibrousuario/' + idlibro + '/' + region)
                .then(function (response) {
                    me.libros = response.data
                    if (me.libros.length > 0) {
                        localStorage.nombrelibroSelec = me.libros[0].nombrelibro
                        localStorage.carpetaLibroSelec = response.data[0].weblibro
                        me.id_folleto = me.libros[0].id_folleto
                        if (me.id_folleto && me.id_folleto > 0) {
                            me.getFolleto()
                        }
                    }
                    me.guardarCache()
                })
                .catch(function (error) {}),
                this.$http.get(this.$server_url + 'menu_unidades_libros_new/' + idlibro + '/' + region + '/' + idusuario + '/' + periodo_id)
                .then(function (response) {
                    me.unidadesLibro = response.data

                    // Calcular rangos de páginas para libro con guía
                    let minPagInicioGuia = null
                    let maxPagFinGuia = null
                    let hasGuiaPages = false

                    for (let i = 0; i < me.unidadesLibro.length; i++) {
                        const unidad = me.unidadesLibro[i]

                        // Verificar si tiene valores válidos para guía
                        if (unidad.pag_inicio_guia !== null && unidad.pag_inicio_guia !== 'null' &&
                            unidad.pag_fin_guia !== null && unidad.pag_fin_guia !== 'null') {
                            hasGuiaPages = true

                            // Calcular mínimo pag_inicio_guia
                            if (minPagInicioGuia === null || unidad.pag_inicio_guia < minPagInicioGuia) {
                                minPagInicioGuia = unidad.pag_inicio_guia
                            }

                            // Calcular máximo pag_fin_guia
                            if (maxPagFinGuia === null || unidad.pag_fin_guia > maxPagFinGuia) {
                                maxPagFinGuia = unidad.pag_fin_guia
                            }
                        }
                    }

                    // Si no hay páginas de guía válidas, usar las páginas normales
                    if (!hasGuiaPages && me.unidadesLibro.length > 0) {
                        minPagInicioGuia = me.unidadesLibro[0].pag_inicio
                        for (let i = 0; i < me.unidadesLibro.length; i++) {
                            maxPagFinGuia = me.unidadesLibro[i].pag_fin
                            // Asignar valores por defecto a cada unidad para que aparezcan en desgloseunidad
                            me.unidadesLibro[i].pag_inicio_guia = me.unidadesLibro[i].pag_inicio
                            me.unidadesLibro[i].pag_fin_guia = me.unidadesLibro[i].pag_fin
                        }
                    }

                    // Guardar en localStorage para uso posterior
                    localStorage.pag_inicio_guia = minPagInicioGuia
                    localStorage.pag_fin_guia = maxPagFinGuia
                    me.guardarCache()
                })
                .catch(function (error) {}),

                this.$http.get(this.$server_url + 'planificacion_asignatura/' + idlibro)
                .then(function (response) {
                    me.planificaciones = response.data
                    me.guardarCache()
                    me.$vs.loading.close()
                })
                .catch(function (error) {})
        },
        async getFolleto() {
            let me = this;
            if (!me.desdeCache) {
                me.arrayFolleto = []
                me.arrayUnidadesFolleto = []
            }
            let region = localStorage.region
            this.$http.get(this.$server_url + 'desgloselibrousuario/' + me.id_folleto + '/' + region)
                .then(function (response) {
                    me.arrayFolleto = response.data
                    me.guardarCache()
                })
                .catch(function (error) {}),
                this.$http.get(this.$server_url + 'menu_unidades_libros/' + me.id_folleto + '/' + region)
                .then(function (response) {
                    me.arrayUnidadesFolleto = response.data
                    me.guardarCache()
                })
                .catch(function (error) {})
        },
        getCuadernos() {
            let me = this;
            let formData = new FormData();
            if (me.usuario.id_group == 16) {
                formData.append('institucion_id', me.usuario.institucion_idInstitucion);
                formData.append('asignatura_id', localStorage.idasignatura);
                this.$http.post(this.$server_url + 'colegios_cuadernos_usuario_libro', formData)
                    .then(function (response) {
                        me.cuadernos = response.data
                    })
                    .catch(function (error) {})
            } else {
                formData.append('id_usuario', me.idusuario);
                formData.append('id_asignatura', localStorage.idasignatura);
                this.$http.post(this.$server_url + 'cuadernos_usuario_libro', formData)
                    .then(function (response) {
                        me.cuadernos = response.data
                    })
                    .catch(function (error) {})
            }
        },

        abrirLibroLink() {
            let me = this
            window.open(me.link, '_blank');
        },
        datopdfsinguia(url) {
            if (this.grupo_usuario == 9) {
                this.$vs.notify({
                    text: 'El archivo no esta disponible en la version DEMO',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return
            }
            localStorage.url = url;
            window.open('/docente/libro/pdfsinguia', '_blank');
        },

        datocuaderno_cuaderno(url) {
            let me = this;
            let h_idinstitucion = me.miusuario.institucion_idInstitucion;
            let h_idusuario = me.miusuario.idusuario;
            let h_idgrupo = me.miusuario.id_group;
            let h_idasignatura = url.asignatura_idasignatura
            let h_nombreasignatura = url.descripcioncuaderno
            let h_recursotipo = 3; //3 = cuaderno
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'ver',
                'recurso_tipo': 'cuaderno',
                'recurso_nombre': url.nombrecuaderno,
                'recurso_detalle': 'cuaderno completo',
            }
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico)

            localStorage.url = url.webcuaderno;
            window.open('/docente/cuaderno/digital', '_blank');
            // this.$router.push('/docente/cuaderno/digital');
        },
        datopdfsinguia_cuaderno(url) {
            localStorage.url = url;
            window.open('/docente/cuaderno/pdfsinguia', '_blank');
        },
        datopdfconguia_cuaderno(url) {
            // console.log( url )
            // return
            let me = this
            if (this.grupo_usuario == 9) {
                this.$vs.notify({
                    text: 'El archivo no esta disponible en la version DEMO',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return
            }
            localStorage.url = url.pdfconguia;
            let h_idinstitucion = me.miusuario.institucion_idInstitucion;
            let h_idusuario = me.miusuario.idusuario;
            let h_idgrupo = me.miusuario.id_group;
            let h_idasignatura = url.asignatura_idasignatura
            let h_nombreasignatura = url.nombrecuaderno
            let h_recursotipo = 12; //12 = pdf con guia
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'ver',
                'recurso_tipo': 'pdf con guia',
                'recurso_nombre': url.pdfconguia,
                'recurso_detalle': 'cuaderno pdf con guia',
            }
            // console.log(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo,datoHistorico)
            me.historicoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico);
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico)
            window.open('/docente/cuaderno/pdfconguia', '_blank');
        },
        datopdfguiadidactica_cuaderno(url) {
            let me = this
            if (this.grupo_usuario == 9) {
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
            let h_idasignatura = url.asignatura_idasignatura
            let h_nombreasignatura = url.nombrecuaderno
            let h_recursotipo = 14; //14 = guia didactica
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'ver',
                'recurso_tipo': 'guia didactica',
                'recurso_nombre': url.guiadidactica,
                'recurso_detalle': 'cuaderno guia didactica',
            }
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico)

            localStorage.url = url.guiadidactica;
            window.open('/docente/cuaderno/pdfguiadidactica', '_blank');
        },

        irCursosLibro() {
            if (this.grupo_usuario == 16) {
                this.$router.push('/colegios/docente/cursos');
            } else {
                this.$router.push('/docente/cursos')
            }
        },
        setAltImg(event) {
            event.target.src = this.$data_url + '/archivos/upload/icono_unidades.png';
        },
        volver() {
            let me = this;
            me.$router.push('/docente/libros2');

        },
        verPlanificacion(item) {
            let me = this
            let h_idinstitucion = me.miusuario.institucion_idInstitucion;
            let h_idusuario = me.miusuario.idusuario;
            let h_idgrupo = me.miusuario.id_group;
            let h_idasignatura = localStorage.idasignatura
            let h_nombreasignatura = localStorage.nombreasignatura
            let h_recursotipo = 16; //16 = planificacion
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'ver',
                'recurso_tipo': 'planificacion',
                'recurso_nombre': item.nombreplanificacion,
                'recurso_detalle': item.descripcionplanificacion,
            }
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico)
            // El documento se abre en una ventana: .docx se dibuja en la página; PDF e imágenes directo;
            // lo demás (.doc antiguo) con el visor de Office
            const archivo = this.$data_url + 'archivos/upload/planificacion/' + item.webplanificacion
            const ext = String(item.webplanificacion || '').split('.').pop().toLowerCase()
            const propios = ['pdf', 'jpg', 'jpeg', 'png', 'gif', 'webp']
            const enOffice = () => 'https://view.officeapps.live.com/op/embed.aspx?src=' + encodeURIComponent(archivo)
            me.visorTitulo = item.nombreplanificacion || 'Planificación'
            me.visorUrl = ''
            me.visorModo = ''
            me.visorAbierto = true
            if (ext === 'docx') {
                me.dibujarDocx(item, enOffice)
            } else {
                me.visorModo = 'iframe'
                me.visorUrl = propios.includes(ext) ? archivo : enOffice()
            }
        },
        // Descarga el .docx por el servidor propio (el servidor de archivos no permite leerlo desde el navegador) y lo dibuja
        async dibujarDocx(item, enOffice) {
            const turno = ++this.visorTurno
            this.visorCargando = true
            try {
                const [res, docx] = await Promise.all([
                    this.$http.get(this.$server_url + 'descargar-planificacion/' + item.idplanificacion, { responseType: 'arraybuffer' }),
                    this.cargarLectorDocx(),
                ])
                if (turno !== this.visorTurno) return
                const caja = this.$refs.visorDocx
                caja.innerHTML = ''
                await docx.renderAsync(res.data, caja, null, { className: 'docx', inWrapper: true, breakPages: true, ignoreLastRenderedPageBreak: true, useBase64URL: true })
                this.visorModo = 'docx'
            } catch (e) {
                if (turno !== this.visorTurno) return
                // si no se pudo leer aquí, se usa el visor de Office
                this.visorModo = 'iframe'
                this.visorUrl = enOffice()
            } finally {
                if (turno === this.visorTurno) {
                    this.visorCargando = false
                    // con el contenedor ya visible, el documento nuevo arranca desde arriba
                    this.$nextTick(() => {
                        const caja = this.$refs.visorDocx
                        if (caja) { caja.scrollTop = 0; caja.scrollLeft = 0 }
                    })
                }
            }
        },
        // Lector de .docx (docx-preview + jszip, en public/libs): se carga solo la primera vez que se abre un Word
        cargarLectorDocx() {
            const script = (src) => new Promise((ok, mal) => {
                const s = document.createElement('script')
                s.src = src
                s.onload = ok
                s.onerror = () => mal(new Error('No se pudo cargar ' + src))
                document.head.appendChild(s)
            })
            if (window.docx && window.docx.renderAsync) return Promise.resolve(window.docx)
            if (!window.__lectorDocx) {
                window.__lectorDocx = (window.JSZip ? Promise.resolve() : script('/libs/docx-preview/jszip.min.js'))
                    .then(() => script('/libs/docx-preview/docx-preview.min.js'))
                    .then(() => window.docx)
                    .catch((e) => { window.__lectorDocx = null; throw e })
            }
            return window.__lectorDocx
        },
        cerrarVisor() {
            this.visorTurno++
            this.visorUrl = ''
            this.visorModo = ''
            this.visorCargando = false
            if (this.$refs.visorDocx) this.$refs.visorDocx.innerHTML = ''
        },
        descargarPlanificacion(item) {
            let me = this
            let h_idinstitucion = me.miusuario.institucion_idInstitucion;
            let h_idusuario = me.miusuario.idusuario;
            let h_idgrupo = me.miusuario.id_group;
            let h_idasignatura = localStorage.idasignatura
            let h_nombreasignatura = localStorage.nombreasignatura
            let h_recursotipo = 16; //16 = planificacion
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'descargar',
                'recurso_tipo': 'planificacion',
                'recurso_nombre': item.nombreplanificacion,
                'recurso_detalle': item.descripcionplanificacion,
            }
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico)
            // let ruta = me.$data_url+'archivos/upload/planificacion/'+item.webplanificacion
            // window.open(ruta,'_blank')
            const ruta = this.$server_url + 'descargar-planificacion/' + item.idplanificacion
            window.open(ruta, '_blank')
            //:href="$data_url+'archivos/upload/planificacion/'+item.webplanificacion
        },
        //*********NECESIDADES EDUCATIVAS****
        getIfNecesidadEducativa() {
            let me = this
            this.$http.get(this.$server_url + 'ifAsignadoUsuario/' + me.usuario.idusuario + '/' + localStorage.periodo_id)
                .then(function (res) {
                    me.ifHaveNecesidad = res.data.length > 0
                    me.guardarExtras({ necesidad: me.ifHaveNecesidad })
                })
                .catch(function (error) {
                    console.log(error + ' error');
                })
                .then(() => { me.extrasPend.necesidad = false })
        },
    },
}
</script>


<style>
/* Visor de planificaciones */
.dlb-popup-visor .vs-popup { width: 1100px !important; max-width: 96vw; }
.dlb-popup-visor .vs-popup--content { padding: 0; margin: 0; width: 100%; }
.dlb-visor { height: 78vh; background: #f1f5f9; }
.dlb-visor-marco { display: block; width: 100%; height: 100%; border: 0; }
.dlb-visor-docx { height: 100%; overflow: auto; background: #e2e8f0; }
.dlb-visor-docx .docx-wrapper { padding: 16px 0; background: #e2e8f0; }
.dlb-visor-aviso { display: grid; place-items: center; height: 100%; margin: 0; font-size: 0.9rem; color: #64748b; }
.letrascard {
    padding: 10px 0px 10px 0px;
    color: white;
    font-size: 17px;
    position: relative;
    -webkit-box-shadow: inset 0px 0px 29px 200px rgba(0, 0, 0, 0.52);
    -moz-box-shadow: inset 0px 0px 29px 200px rgba(0, 0, 0, 0.52);
    box-shadow: inset 0px 0px 29px 200px rgba(0, 0, 0, 0.52);
}

.letrac {
    font-size: 14px;
}

.btn_ver {
    font-size: 14px;
    padding: 5px 15px 5px 15px !important;
}

.imagencard {
    border-radius: 6px;
}

.padre {
    position: relative;
    box-sizing: border-box;
    background-color: #fafafa;
    margin: 20px;
}

.imagen {
    width: 100%;
    height: 100%;
    object-fit: cover;
    /* Para ajustar la imagen al tamaño del contenedor */
    display: block;
    /* Para eliminar espacios en línea si es un contenedor en línea */
    border-radius: 6px;
}

.hijo {
    position: absolute;
    bottom: 0;
    left: 0;
    width: 100%;
    background-color: rgba(173, 216, 230, 0.7);
    /* Color de fondo semitransparente */
    padding: 10px;
    box-sizing: border-box;
    color: white;
    /* Color del texto */
    text-align: center;
    font-size: 15px;
    -webkit-box-shadow: inset 0px 0px 29px 200px rgba(0, 0, 0, 0.60);
    -moz-box-shadow: inset 0px 0px 29px 200px rgba(0, 0, 0, 0.60);
    box-shadow: inset 0px 0px 29px 200px rgba(0, 0, 0, 0.60);
}
/* ==== modo oscuro (generado) ==== */
body.theme-dark .dlb-visor { background: #222a5c; }
body.theme-dark .dlb-visor-docx { background: #222a5c; }
body.theme-dark .dlb-visor-docx .docx-wrapper { background: #222a5c; }
body.theme-dark .dlb-visor-aviso { color: #c2c6dc; }
body.theme-dark .padre { background-color: #1b2252; }
/* ==== fin modo oscuro ==== */
</style>

<style scoped>
.dlb-volver { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; margin-bottom: 12px; padding: 7px 14px 7px 10px; font-size: 0.875rem; font-weight: 500; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 999px; cursor: pointer; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06); transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease; }
.dlb-volver:hover { color: #0369a1; background: #f0f9ff; border-color: #bae6fd; }
.dlb-abrir { position: relative; flex-shrink: 0; align-self: center; }
.dlb-btn-abrir { display: inline-flex; align-items: center; gap: 8px; padding: 9px 16px; font-size: 0.875rem; font-weight: 600; color: #fff; background: #0284c7; border: 0; border-radius: 10px; cursor: pointer; transition: background 0.15s ease; }
.dlb-btn-abrir:hover { background: #0369a1; }
.dlb-menu { position: absolute; right: 0; z-index: 50; min-width: 240px; margin: 6px 0 0; padding: 6px; list-style: none; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; box-shadow: 0 10px 30px rgba(15, 23, 42, 0.15); }
.dlb-menu-item { display: flex; align-items: center; gap: 10px; width: 100%; padding: 9px 12px; font-size: 0.875rem; text-align: left; color: #1e293b; background: none; border: 0; border-radius: 8px; cursor: pointer; }
.dlb-menu-item:hover { background: #f0f9ff; color: #0369a1; }
@media (max-width: 640px) { .dlb-cab { flex-wrap: wrap; } .dlb-abrir { width: 100%; } .dlb-btn-abrir { width: 100%; justify-content: center; } .dlb-menu { left: 0; right: 0; } }
.dlb-cab { display: flex; align-items: flex-start; gap: 16px; margin-bottom: 20px; }
.dlb-portada-caja { width: 88px; flex-shrink: 0; }
.dlb-portada { display: block; width: 100%; aspect-ratio: 1 / 1; object-fit: cover; background: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 10px; box-shadow: 0 1px 3px rgba(15, 23, 42, 0.1); }
.dlb-cab-texto { flex: 1; min-width: 0; }
.dlb-titulo { margin: 0; font-size: 1.4rem; font-weight: 600; letter-spacing: -0.01em; color: #0f172a; }
.dlb-plus { display: inline-flex; align-items: center; gap: 4px; margin: 6px 0 0; padding: 2px 10px; font-size: 0.75rem; font-weight: 600; color: #92400e; background: #fffbeb; border-radius: 999px; }
.dlb-sub { margin: 6px 0 0; font-size: 0.875rem; color: #64748b; }
.dlb-sub-recursos { margin: 0 0 14px; }
.dlb-esqueleto { background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 37%, #f1f5f9 63%); background-size: 400% 100%; animation: dlb-brillo 1.4s ease infinite; border-radius: 8px; }
@keyframes dlb-brillo { 0% { background-position: 100% 50%; } 100% { background-position: 0 50%; } }

/* Pestañas */
.dlb-tabs { display: flex; gap: 4px; margin-bottom: 20px; overflow-x: auto; overflow-y: hidden; border-bottom: 1px solid #e2e8f0; }
/* sin barra de desplazamiento visible (se sigue pudiendo deslizar) */
.dlb-tabs { scrollbar-width: none; -ms-overflow-style: none; }
.dlb-tabs::-webkit-scrollbar { display: none; }
.dlb-tab { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; margin-bottom: -1px; padding: 10px 16px; font-size: 0.9rem; font-weight: 500; color: #64748b; background: none; border: 0; border-bottom: 2px solid transparent; cursor: pointer; transition: color 0.15s ease, border-color 0.15s ease; }
.dlb-tab:hover { color: #0f172a; }
.dlb-tab-activa { color: #0369a1; border-bottom-color: #0284c7; font-weight: 600; }

/* Selector libro | folleto */
.dlb-selector { display: inline-flex; margin-bottom: 16px; padding: 4px; background: #f1f5f9; border-radius: 12px; }
.dlb-sel { display: inline-flex; align-items: center; gap: 6px; padding: 7px 16px; font-size: 0.875rem; font-weight: 500; color: #475569; background: none; border: 0; border-radius: 8px; cursor: pointer; }
.dlb-sel small { opacity: 0.7; }
.dlb-sel-activo { color: #0f172a; background: #fff; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.12); }
.dlb-vacio { margin: 0; padding: 28px 16px; text-align: center; font-size: 0.875rem; color: #64748b; border: 1px dashed #cbd5e1; border-radius: 12px; }

/* Planificaciones */
.dlb-lista { margin: 0; padding: 0; list-style: none; overflow: hidden; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; }
.dlb-plan { display: flex; align-items: center; gap: 12px; padding: 12px 16px; }
.dlb-plan + .dlb-plan { border-top: 1px solid #f1f5f9; }
.dlb-plan:hover { background: #f8fafc; }
.dlb-plan-icono { flex-shrink: 0; display: grid; place-items: center; width: 36px; height: 36px; color: #64748b; background: #f1f5f9; border-radius: 8px; }
.dlb-plan-texto { flex: 1; min-width: 0; }
.dlb-plan-nombre { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.875rem; font-weight: 500; color: #0f172a; }
.dlb-plan-desc { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; color: #64748b; }
.dlb-plan-acciones { display: flex; flex-shrink: 0; gap: 8px; }
.dlb-btn-mini { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; font-size: 0.8rem; font-weight: 500; color: #334155; background: #fff; border: 1px solid #cbd5e1; border-radius: 8px; cursor: pointer; }
.dlb-btn-mini:hover { background: #f8fafc; }
.dlb-btn-mini-pri { color: #fff; background: #0284c7; border-color: #0284c7; }
.dlb-btn-mini-pri:hover { background: #0369a1; }

/* Recursos */
.dlb-recursos { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin: 0; padding: 0; list-style: none; }
.dlb-recurso { display: flex; flex-direction: column; align-items: center; gap: 10px; height: 100%; padding: 18px 12px; color: inherit; text-align: center; text-decoration: none; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease; }
.dlb-recurso:hover { transform: translateY(-2px); border-color: #7dd3fc; box-shadow: 0 6px 18px rgba(15, 23, 42, 0.1); }
.dlb-recurso-img { width: 100%; max-width: 120px; height: 90px; object-fit: contain; border-radius: 6px; }
.dlb-recurso-nombre { font-size: 0.875rem; font-weight: 600; color: #0f172a; }
.dlb-recurso-cargando { pointer-events: none; }
.dlb-recurso-fantasma-img { width: 90px; height: 90px; border-radius: 10px; background: #e2e8f0; animation: dlb-pulso 1.2s ease-in-out infinite; }
.dlb-recurso-fantasma-txt { width: 70%; height: 12px; border-radius: 6px; background: #e2e8f0; animation: dlb-pulso 1.2s ease-in-out infinite; }
@keyframes dlb-pulso { 0%, 100% { opacity: 1; } 50% { opacity: 0.45; } }

@media (min-width: 640px) {
  .dlb-recursos { grid-template-columns: repeat(3, 1fr); }
  .dlb-portada-caja { width: 112px; }
}
@media (min-width: 1024px) { .dlb-recursos { grid-template-columns: repeat(4, 1fr); } }
@media (min-width: 1280px) { .dlb-recursos { grid-template-columns: repeat(5, 1fr); } }
@media (max-width: 640px) {
  .dlb-plan { flex-wrap: wrap; }
  .dlb-plan-acciones { width: 100%; }
}
/* ==== modo oscuro (generado) ==== */
body.theme-dark .dlb-volver { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .dlb-volver:hover { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); border-color: hsla(201,70%,60%,.45); }
body.theme-dark .dlb-menu { background: #171e49; border: 1px solid #414561; }
body.theme-dark .dlb-menu-item { color: #ebeefd; }
body.theme-dark .dlb-menu-item:hover { background: hsla(204,100%,60%,.16); color: hsl(201,75%,74%); }
body.theme-dark .dlb-portada { background: #222a5c; border: 1px solid #414561; }
body.theme-dark .dlb-titulo { color: #ebeefd; }
body.theme-dark .dlb-plus { color: hsl(23,75%,74%); background: hsla(48,100%,60%,.16); }
body.theme-dark .dlb-sub { color: #c2c6dc; }
body.theme-dark .dlb-tabs { border-bottom: 1px solid #414561; }
body.theme-dark .dlb-tab { color: #c2c6dc; }
body.theme-dark .dlb-tab:hover { color: #ebeefd; }
body.theme-dark .dlb-tab-activa { color: hsl(201,75%,74%); }
body.theme-dark .dlb-selector { background: #222a5c; }
body.theme-dark .dlb-sel { color: #c2c6dc; }
body.theme-dark .dlb-sel-activo { color: #ebeefd; background: #171e49; }
body.theme-dark .dlb-vacio { color: #c2c6dc; border: 1px dashed #414561; }
body.theme-dark .dlb-lista { background: #171e49; border: 1px solid #414561; }
body.theme-dark .dlb-plan + .dlb-plan { border-top: 1px solid #414561; }
body.theme-dark .dlb-plan:hover { background: #1b2252; }
body.theme-dark .dlb-plan-icono { color: #c2c6dc; background: #222a5c; }
body.theme-dark .dlb-plan-nombre { color: #ebeefd; }
body.theme-dark .dlb-plan-desc { color: #c2c6dc; }
body.theme-dark .dlb-btn-mini { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .dlb-btn-mini:hover { background: #1b2252; }
body.theme-dark .dlb-recurso { background: #171e49; border: 1px solid #414561; }
body.theme-dark .dlb-recurso:hover { border-color: hsla(199,70%,60%,.45); }
body.theme-dark .dlb-recurso-nombre { color: #ebeefd; }
body.theme-dark .dlb-recurso-fantasma-img, body.theme-dark .dlb-recurso-fantasma-txt { background: #2c3160; }
/* ==== fin modo oscuro ==== */
</style>
