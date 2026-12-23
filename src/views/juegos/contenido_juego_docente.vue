<template>
<div class="zd">
    <vs-prompt @cancel="activePromptEliminar=false;" @accept="eliminarJuego()" @close="activePromptEliminar=false;" :active.sync="activePromptEliminar" color="danger" title="Eliminar juego" accept-text="Eliminar" cancel-text="Cancelar">
        <div class="con-exemple-prompt">
            ¿Seguro que quieres eliminar este juego? Esta acción no se puede deshacer.
        </div>
    </vs-prompt>

    <!-- Elegir curso: para asignar el juego o para ver las notas -->
    <vs-popup :title="verTipoModal ? 'Asignar a un curso' : 'Ver notas de un curso'" :active.sync="modalCursosEnvioLink">
        <p class="zd-guia">
            <template v-if="verTipoModal">Elige el curso al que quieres asignar <b>{{ data_juego.nombre_juego }}</b>.</template>
            <template v-else>Elige el curso para ver las notas de <b>{{ data_juego.nombre_juego }}</b>.</template>
        </p>
        <vx-card v-if="!cursosDocente || !cursosDocente.length" card-border no-shadow class="zd-vacio">
            <vs-avatar color="primary" icon-pack="feather" icon="icon-folder" size="44px" />
            <h6 class="zd-vacio-titulo">No tienes cursos para esta asignatura</h6>
        </vx-card>
        <vs-list v-else class="zd-cursos">
            <vs-list-item v-for="(item, $index) in cursosDocente" :key="$index" icon-pack="feather" icon="icon-folder" :title="item.nombre" :subtitle="'Código ' + item.codigo">
                <template v-if="verTipoModal === true">
                    <vs-chip v-if="item.asignado" color="success"><feather-icon icon="CheckCircleIcon" svgClasses="w-4 h-4" class="mr-1" /> Ya asignado</vs-chip>
                    <vs-chip v-else-if="item.asignado === null">Verificando…</vs-chip>
                    <vs-button v-else size="small" color="primary" @click="asignarCurso(item)">Asignar</vs-button>
                </template>
                <vs-button v-else size="small" color="primary" @click="modalCursosEnvioLink=false; verCalificaciones(item)">Ver notas</vs-button>
            </vs-list-item>
        </vs-list>
    </vs-popup>

    <!-- Crear / editar juego sin salir de la lista -->
    <vs-popup :title="(esEdicion ? 'Editar juego' : 'Crear juego') + (nombre_tipo_juego ? ' · ' + nombre_tipo_juego : '')" :active.sync="modalCrear" class="zd-popup-crear">
        <component :is="componenteCrear" v-if="modalCrear && componenteCrear" :en-modal="true" @cerrar="cerrarCrear" />
    </vs-popup>

    <encabezado-curso :titulo="nombre_tipo_juego || 'Zona de diversión'" subtitulo="Crea juegos, asígnalos a tus cursos y revisa las notas de tus estudiantes." icono="SmileIcon" color="rosa" :regresar-a="regresarA">
        <vs-button v-if="pestana === 'mis' && puedeCrear" color="primary" icon-pack="feather" icon="icon-plus" @click="irCrearjuego('')">Crear juego</vs-button>
    </encabezado-curso>

    <!-- Pestañas y buscador -->
    <div class="zd-barra">
        <vs-tabs :value="pestana === 'prolipa' ? 1 : 0" class="zd-tabs" @input="pestana = $event === 1 ? 'prolipa' : 'mis'">
            <vs-tab :label="'Mis juegos (' + cant_juegos + ')'"></vs-tab>
            <!-- se ocultan los juegos de prolipa, al abrir una asignatura creada por el docente -->
            <vs-tab v-if="tipo_asignatura == 'prolipa'" :label="'Juegos Prolipa (' + cant_juegosprolipa + ')'"></vs-tab>
        </vs-tabs>
        <vs-input v-model="busqueda" icon-pack="feather" icon="icon-search" placeholder="Buscar por nombre o tema" aria-label="Buscar juegos" autocomplete="off" class="zd-campo" />
    </div>

    <div v-if="pestana === 'mis' ? cargandoMis : cargandoProlipa" class="zd-aviso">
        <vs-progress indeterminate color="primary"></vs-progress>
        <p>Cargando juegos…</p>
    </div>
    <vx-card v-else-if="!listaActual.length" class="zd-vacio">
        <vs-avatar color="primary" icon-pack="feather" :icon="busqueda.trim() ? 'icon-search' : 'icon-play-circle'" size="52px" />
        <template v-if="busqueda.trim()">
            <h5 class="zd-vacio-titulo">No encontramos juegos con «{{ busqueda.trim() }}»</h5>
            <p class="zd-desc">Prueba con otro nombre o tema.</p>
        </template>
        <template v-else-if="pestana === 'mis'">
            <h5 class="zd-vacio-titulo">Todavía no has creado juegos de este tipo</h5>
            <p class="zd-desc">Crea tu primer juego y luego asígnalo a tus cursos.</p>
            <vs-button v-if="puedeCrear" class="zd-mt" color="primary" icon-pack="feather" icon="icon-plus" @click="irCrearjuego('')">Crear juego</vs-button>
        </template>
        <template v-else>
            <h5 class="zd-vacio-titulo">No hay juegos de Prolipa de este tipo</h5>
            <p class="zd-desc">Cuando haya juegos disponibles para esta asignatura aparecerán aquí.</p>
        </template>
    </vx-card>
    <template v-else>
        <div class="zd-grid">
            <vx-card v-for="j in visibles" :key="j.id_juego" class="zd-card">
                <div class="zd-card-in">
                    <div class="zd-card-cab">
                        <vs-chip color="primary" class="zd-asig">{{ asignaturaDe(j) }}</vs-chip>
                        <vs-chip :color="j.estado_juego === 1 ? 'success' : 'danger'" class="zd-estado">{{ j.estado_juego === 1 ? 'Activo' : 'Inactivo' }}</vs-chip>
                    </div>
                    <h5 class="zd-nombre">{{ j.nombre_juego }}</h5>
                    <div class="zd-datos">
                        <span class="zd-dato"><feather-icon icon="ClockIcon" svgClasses="w-4 h-4" class="mr-1" /> {{ j.duracion }} min</span>
                        <span class="zd-dato"><feather-icon icon="AwardIcon" svgClasses="w-4 h-4" class="mr-1" /> {{ j.puntos }} puntos</span>
                    </div>
                    <ul v-if="j.temas && j.temas.length" class="zd-temas">
                        <li v-for="(t, i) in j.temas" :key="i" class="zd-tema"><b>Unidad {{ t.unidad }}</b> · {{ t.nombre_tema }}</li>
                    </ul>

                    <!-- Acciones: una principal, el resto discretas -->
                    <div v-if="pestana === 'mis'" class="zd-acciones">
                        <vs-button color="primary" icon-pack="feather" icon="icon-folder" @click="abrirCursos(j, true)">Asignar a cursos</vs-button>
                        <vs-button color="primary" type="border" icon-pack="feather" icon="icon-play" @click="previsualizarJuego(j)">Probar</vs-button>
                        <vs-button color="primary" type="border" icon-pack="feather" icon="icon-eye" @click="abrirCursos(j, false)">Ver notas</vs-button>
                    </div>
                    <div v-else class="zd-acciones">
                        <vs-button v-if="permisoProlipa('asignar')" color="primary" icon-pack="feather" icon="icon-folder" @click="abrirCursos(j, true)">Asignar a cursos</vs-button>
                        <vs-button v-if="permisoProlipa('previsualizar')" color="primary" type="border" icon-pack="feather" icon="icon-play" @click="previsualizarJuego(j)">Probar juego</vs-button>
                        <vs-button v-if="permisoProlipa('ver')" color="primary" type="border" icon-pack="feather" icon="icon-eye" @click="abrirCursos(j, false)">Ver notas</vs-button>
                    </div>
                    <div v-if="pestana === 'mis'" class="zd-pie">
                        <vs-button type="flat" color="primary" icon-pack="feather" icon="icon-edit" @click="irCrearjuego(j)">Editar</vs-button>
                        <vs-button type="flat" color="danger" icon-pack="feather" icon="icon-trash-2" @click="juegoElimin = j.id_juego; openConfirmEliminar();">Eliminar</vs-button>
                    </div>
                </div>
            </vx-card>
        </div>
        <div v-if="listaActual.length > visibles.length" class="zd-mas">
            <vs-button color="primary" type="border" @click="limite += 24">Mostrar más juegos ({{ listaActual.length - visibles.length }})</vs-button>
        </div>
    </template>
</div>
</template>

<script>
import historicoMixin from "@/mixins/historicomix";
import flatPickr from 'vue-flatpickr-component';
import 'flatpickr/dist/flatpickr.css';
import Vue from 'vue'
import axios from 'axios'
import vSelect from 'vue-select'
import moment from 'moment'
import $ from 'jquery'
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
export default {
    data() {
        return {
            juegos: [],
            juegosprolipa: [],
            usuario: [],
            miusuario:[],
            tabActivo: 1,
            pestana: 'mis',
            busqueda: '',
            limite: 24,
            cargandoMis: true,
            cargandoProlipa: true,
            nombre_juego: '',
            id_juego: '',
            id_tipo_juego: '',
            nombre_tipo_juego: '',
            juegoElimin: [],
            activePromptEliminar: false,
            url_juego: '',
            modalCursosCalificacions: false,
            cursos: [],
            data_juego: [],
            modalCursosEnvioLink: false,
            modalCrear: false,
            componenteCrear: null,
            esEdicion: false,
            cursosDocente: [],
            verTipoModal: false,
            tipo_asignatura: '',
            cant_juegosprolipa: 0,
            cant_juegos: 0,
            grupo_usuario: '',
             //====VARIABLES PARA RECURSOS EXTERNOS
            libro:{
                libroweb:'1',
                libro_con_guia:'1',
                guia_didactica:'1',
                unidades:'1',
            },
            curso:{
                ver:'1',
                agregar:'1',
                editar:'1',
                eliminar:'1',
            },
            cuaderno:{
                guia:'1',
                didactica:'1',
                web:'1',
            },
            planificacion:{
                descargar:'1',
                visualizar:'1',
            },
            //variables para recursos adicionales
            mijuego:{
                agregar:'1',
                editar:'1',
                eliminar:'1',
                ver:'1',
                asignar:'1',
            },
            juegoProlipa:{
                asignar:'1',
                ver:'1',
                previsualizar:'1',
            },
            materialDigital:{
                ver:'1',
                previsualizar:'1',
                asignar:'1',
            },
            materialpdf:{
                subir:'1',
                ver:'1',
                descargar:'1',
                asignar:'1',
            },
            propuesta:{
                ver:'1',
            },
            adaptacion:{
                ver:'1',
            },
            articulo:{
                lengua:'1',
                matematica:'1',
                naturales:'1',
                sociales:'1',
                ensenanza:'1',
            },
            documentom:{
                ver:'1',
            },
            permisosExternos:'',
          //fin de variables para recursos adicionales
          //FIN DE VARIABLES PARA RECURSOS EXTERNOS
        }
    },
    mixins: [historicoMixin],
    components: {
        'v-select': vSelect,
        flatPickr,
        EncabezadoCurso,
    },
    computed: {
        // A dónde ir si no hay historial
        regresarA() {
            if (this.grupo_usuario == 10) return '/director/institucion/docentes/contenidos/libro/zonadiversion'
            if (this.tipo_asignatura == 'docente') return '/docente/a_tipos_juegos_docente'
            if (this.grupo_usuario == 16) return '/colegios/docente/tipos_juegos_docente'
            return '/docente/tipos_juegos_docente'
        },
        puedeCrear() {
            // sin listado cargado, el colegio solo crea si tiene el permiso
            return !!this.juegos || this.usuario.id_group != 16 || this.mijuego.agregar == '1'
        },
        listaActual() {
            const base = this.pestana === 'prolipa' ? this.juegosprolipa : this.juegos
            const q = (this.busqueda || '').trim().toLowerCase()
            const lista = Array.isArray(base) ? base : []
            if (!q) return lista
            return lista.filter(j => (j.nombre_juego || '').toLowerCase().includes(q) || (j.temas || []).some(t => (t.nombre_tema || '').toLowerCase().includes(q)))
        },
        visibles() {
            return this.listaActual.slice(0, this.limite)
        },
    },
    watch: {
        pestana() { this.limite = 24 },
        busqueda() { this.limite = 24 },
    },
    created() {
        let me = this
        me.usuario = JSON.parse(localStorage.getItem('usuario'))
        me.miusuario = me.usuario
        me.miusuario = me.usuario
        me.grupo_usuario = me.usuario.id_group;
        me.idusuario = me.usuario.idusuario;
        if (me.grupo_usuario == 10) { //director
            me.datoU = JSON.parse(localStorage.getItem('datoUser'))
            me.miusuario = me.datoU
        }

        me.id_tipo_juego = localStorage.getItem('id_tipo_juego')
        me.nombre_tipo_juego = localStorage.getItem('nombre_tipo_juego')
        me.tipo_asignatura = localStorage.getItem("tipo_asignatura")
    },
    mounted() {
        let me = this
        me.getJuegos()
        me.getJuegosProlipa()
         //PERMISOS EXTERNOS
        if(localStorage.status_permisos == "yes"){
            me.permisosExternos = JSON.parse(localStorage.permisosExternos)
            me.libro                    = me.permisosExternos.permisos_libros
            me.curso                    = me.permisosExternos.permisos_cursos
            me.cuaderno                 = me.permisosExternos.permisos_cuadernos
            me.planificacion            = me.permisosExternos.permisos_planificaciones
            //data de los recursos adicionales
            me.mijuego                  = me.permisosExternos.zona_diversion_mi_juego
            me.juegoProlipa             = me.permisosExternos.zona_diversion_juego_prolipa
            me.materialDigital          = me.permisosExternos.material_apoyo_digital
            me.materialpdf              = me.permisosExternos.material_apoyo_pdf
            me.propuesta                = me.permisosExternos.propuestas_metodologicas
            me.adaptacion               = me.permisosExternos.adaptaciones
            me.articulo                 = me.permisosExternos.articulos
            me.documentom               = me.permisosExternos.documentos_ministeriales
        }
        //FIN DE PERMISOS EXTERNOS
    },
    methods: {

        getJuegos() {
            let me = this
            me.$vs.loading()
            const formData = new FormData();
            formData.append('id_tipo_juego', me.id_tipo_juego);
            formData.append('id_docente', me.miusuario.idusuario);
            formData.append('id_asignatura', localStorage.idasignatura);
            this.$http.post(this.$server_url + 'j_juegos_tipo', formData)
                .then(res => {
                    me.juegos = res.data.items;
                    me.cargandoMis = false
                    if (res.data.items) {
                        me.cant_juegos = me.juegos.length
                    }

                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    console.log(error);
                    me.cargandoMis = false
                    me.$vs.loading.close()
                })
        },
        getJuegosProlipa() {
            let me = this
            me.$vs.loading()
            const formData = new FormData();
            formData.append('id_tipo_juego', me.id_tipo_juego);
            formData.append('id_asignatura', localStorage.idasignatura);
            this.$http.post(this.$server_url + 'j_juegos_tipo_prolipa', formData)
                .then(res => {
                    me.juegosprolipa = res.data.items;
                    me.cargandoProlipa = false
                    if (res.data.items) {
                        me.cant_juegosprolipa = me.juegosprolipa.length
                    }

                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    console.log(error);
                    me.cargandoProlipa = false
                    me.$vs.loading.close()
                })
        },
        asignaturaDe(j) {
            return (j.temas && j.temas[0] && j.temas[0].nombreasignatura) || ''
        },
        permisoProlipa(accion) {
            return this.usuario.id_group != 16 || this.juegoProlipa[accion] == '1'
        },
        abrirCursos(j, asignar) {
            this.verTipoModal = asignar
            this.data_juego = j
            if (asignar) this.nombre_juego = j.nombre_juego
            this.getCursosDocente()
        },
        irCrearjuego(item) {
            let me = this
            console.log(item)
            if (me.grupo_usuario == 10) {
                me.$vs.notify({
                    text: 'Este contenido pertenece a otro docente',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-check'
                })
                return;
            }
            localStorage.setItem('data_juego', JSON.stringify(item));

            // Solo los juegos Prolipa se crean/editan aquí (igual que antes)
            if (me.tipo_asignatura != "prolipa") return
            const pantallas = {
                '1': () => import('@/views/juegos/crearJuego_ponchado.vue'),
                '2': () => import('@/views/juegos/crearJuego_sopa.vue'),
                '3': () => import('@/views/juegos/crearSeleccionSimple.vue'),
                '4': () => import('@/views/juegos/crearSeleccionSimple.vue'), // Millonario usa la misma pantalla
                '5': () => import('@/views/juegos/crearMemoria.vue'),
                '6': () => import('@/views/juegos/crearRompecabezas_docente.vue'),
            }
            const cargar = pantallas[me.id_tipo_juego]
            if (!cargar) return
            me.esEdicion = !!item
            cargar().then(m => {
                me.componenteCrear = m.default
                me.modalCrear = true
            })
        },
        cerrarCrear() {
            this.modalCrear = false
            this.componenteCrear = null
            this.getJuegos()
            this.getJuegosProlipa()
        },
        openConfirmEliminar() {
            let me = this
            if (me.grupo_usuario == 10) {
                me.$vs.notify({
                    text: 'Este contenido pertenece a otro docente',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-check'
                })
                return;
            }
            me.activePromptEliminar = true;
        },
        eliminarJuego() {
            let me = this;
            this.$http.get(this.$server_url + `j_juegos_eliminar/${me.juegoElimin}`).then(res => {
                    me.getJuegos()
                    me.$vs.notify({
                        text: 'Juego eliminado',
                        color: 'warning',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    })
                })
                .catch(function (error) {

                })
        },
        getCursosDocente() {
            let me = this
            let formData = new FormData();
            formData.append('id_usuario', me.miusuario.idusuario);
            formData.append('id_asignatura', localStorage.idasignatura);
            formData.append('periodo_id', localStorage.periodo_id);
            this.$http.post(this.$server_url + 'curso_libro_docente', formData)
                .then(function (res) {
                    // Si la ventana ya está abierta (recarga tras asignar) se conserva lo que ya se sabía
                    const previos = {}
                    if (me.modalCursosEnvioLink) me.cursosDocente.forEach(c => { previos[c.codigo] = c.asignado })
                    me.cursosDocente = (res.data || []).map(c => Object.assign({}, c, { asignado: c.codigo in previos ? previos[c.codigo] : null }))
                    if (me.verTipoModal === true) {
                        // Se abre la ventana cuando ya se sabe qué cursos tienen el juego, para no mostrar «Asignar» un instante
                        me.marcarAsignados().then(() => { me.modalCursosEnvioLink = true })
                    } else {
                        me.modalCursosEnvioLink = true
                    }
                })
                .catch(function (error) {})
        },
        verCalificaciones(item) {
            let me = this
            localStorage.codigo_calif = item.codigo
            localStorage.nombre_curso_calif = item.nombre
            localStorage.id_curso_calif = me.data_juego.id_juego
            localStorage.nombre_juego_calif = me.data_juego.nombre_juego
            localStorage.tipo_juego_calif = me.nombre_tipo_juego
            // me.$router.push('/docente/juegos_curso')
            window.open('/docente/juegos_curso', '_blank');
        },
        copiarLink(codigo) {
            let me = this
            let date = new Date()
            let fecha_actual = moment(date, 'DD/MM/YYYY HH:mm:ss').format('YYYY-MM-DD HH:mm:ss')

            if (fecha_actual < me.data_juego.fecha_inicio || fecha_actual > me.data_juego.fecha_fin) {
                me.$vs.notify({
                    text: 'Este juego aún no está disponible. Verifique las fechas de inicio y fin.',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return
            }

            switch (me.id_tipo_juego) {
                case '1':
                    me.url_juego = 'ponchado'
                    break;
                case '2':
                    me.url_juego = 'sopa_letras'
                    break;
                case '3':
                    me.url_juego = 'jugarSeleccionSimple'
                    break;
                case '4':
                    me.url_juego = 'jugarMillonario'
                    break;
                case '6':
                    me.url_juego = 'rompecabezas'
                    break;
            }

            let link = window.location.host + '/' + me.url_juego + '/' + me.data_juego.id_juego + '/' + codigo
            var aux = document.createElement("input");
            aux.setAttribute("value", link);
            document.body.appendChild(aux);
            aux.select();

            try {
                var status = document.execCommand('copy');
                if (!status) {
                    me.$vs.notify({
                        text: 'No se pudo copiar el enlace',
                        color: 'warning',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    })
                } else {
                    me.$vs.notify({
                        title: 'Enlace copiado',
                        text: 'Puede enviar este link a sus estudiantes.',
                        color: 'success',
                        iconPack: 'feather',
                        icon: 'icon-check'
                    })
                }
            } catch (err) {
                console.log('No se pudo copiar');
            }

            document.body.removeChild(aux);
        },
        previsualizarJuegos(item) {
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
                'recurso_nombre': me.nombre_juego,
                'recurso_detalle': 'curso donde es visto el juego '+item.codigo,
                'tipo juego':localStorage.nombre_tipo_juego
            }
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)

            switch (me.id_tipo_juego) {
                case '1':
                    me.url_juego = 'ponchado'
                    break;
                case '2':
                    me.url_juego = 'sopa_letras'
                    break;
                case '3':
                    me.url_juego = 'jugarSeleccionSimple'
                    break;
                case '4':
                    me.url_juego = 'jugarMillonario'
                    break;
                case '6':
                    me.url_juego = 'rompecabezas'
                    break;
            }

            window.open('/' + me.url_juego + '/' + me.data_juego.id_juego + '/' + item.codigo, "_blank");

        },
        previsualizarJuego(item) {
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
                'recurso_nombre': item.nombre_juego,
                'recurso_detalle': 'curso donde es visto el juego '+localStorage.codigo,
                'tipo juego':localStorage.nombre_tipo_juego
            }
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
            let url_juego = ''
            let id_tipo = parseInt(item.id_tipo_juego)
            console.log(item)
            // return
            switch (id_tipo) {
                case 1:
                    url_juego = 'ponchado'
                    break;
                case 2:
                    url_juego = 'sopa_letras'
                    break;
                case 3:
                    url_juego = 'jugarSeleccionSimple'
                    break;
                case 4:
                    url_juego = 'jugarMillonario'
                    break;
                case 6:
                    url_juego = 'rompecabezas'
                    break;
            }

            window.open('/' + url_juego + '/' + item.id_juego + '/previsualizar', "_blank");

        },
        // Marca los cursos a los que este juego ya está asignado
        marcarAsignados() {
            const me = this
            const id = me.data_juego && me.data_juego.id_juego
            const sinDato = () => me.cursosDocente.forEach(c => { if (c.asignado === null) me.$set(c, 'asignado', false) })
            if (!id) { sinDato(); return Promise.resolve() }
            return me.$http.get(me.$server_url + 'juego_cursos_asignados/' + id)
                .then(res => {
                    const codigos = Array.isArray(res.data) ? res.data : []
                    me.cursosDocente.forEach(c => me.$set(c, 'asignado', codigos.includes(c.codigo)))
                })
                .catch(sinDato)
        },
        asignarCurso(item) {
            let me = this;
            if (me.grupo_usuario == 10) {
                me.$vs.notify({
                    text: 'Este contenido pertenece a otro docente',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-check'
                })
                return;
            }
            let formData = new FormData();
            formData.append('codigo_curso', item.codigo);
            formData.append('id_juego', me.data_juego.id_juego);
            this.$http.post(this.$server_url + 'asignar_cursos_juego', formData)
                .then(function (res) {
                    console.log('pp',res.data)
                    me.$vs.notify({
                        text: res.data.message,
                        color: 'primary',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    })
                    me.$set(item, 'asignado', true)
                    if(res.data.status == 1){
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
                            'recurso_accion': 'asignar',
                            'recurso_tipo': 'juego',
                            'recurso_nombre': me.nombre_juego,
                            'recurso_detalle': 'asignado al curso '+item.codigo,
                            'tipo juego':localStorage.nombre_tipo_juego
                        }
                        me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
                    }
                      me.getCursosDocente()
                })
                .catch(function (error) {})
        }
    },
}
</script>

<style>
/* Ventana de crear/editar juego: ancha, ordenada y con campos más claros */
.zd-popup-crear .vs-popup { width: 960px; max-width: 96vw; border-radius: 16px; overflow: visible; background: #fff; }
.zd-popup-crear .vs-popup--header { border-radius: 16px 16px 0 0; }
.zd-popup-crear .vs-popup--content { border-radius: 0 0 16px 16px; }
.zd-popup-crear .vs-popup--header { background: #fff; border-bottom: 1px solid #e2e8f0; padding: 4px 8px; }
.zd-popup-crear .vs-popup--title h3 { font-size: 1.05rem; font-weight: 600; color: #0f172a; }
.zd-popup-crear .vs-popup--content { max-height: 76vh; overflow-y: auto; margin: 0; padding: 20px 28px 24px; width: auto; }
.zd-popup-crear .vx-card { box-shadow: none !important; border: 0 !important; background: transparent !important; margin-bottom: 0 !important; }
.zd-popup-crear .vx-card .vx-card__body, .zd-popup-crear .vx-card .vx-card__collapsible-content > div { padding: 0 !important; }
/* Pasos: 1 — 2 — 3 */
.zd-popup-crear .cj-pasos { display: flex; flex-wrap: nowrap; margin: 0 0 10px !important; padding: 0; }
.zd-popup-crear .cj-pasos > .vx-col { position: relative; flex: 1 1 0; width: auto !important; max-width: none; padding: 0 8px; display: flex; flex-direction: column; align-items: center; gap: 6px; font-size: 0.8rem; font-weight: 500; color: #64748b; }
.zd-popup-crear .cj-pasos br { display: none; }
.zd-popup-crear .cj-pasos > .vx-col + .vx-col::before { content: ''; position: absolute; top: 20px; right: 50%; width: calc(100% - 44px); height: 2px; background: #e2e8f0; margin-right: 22px; }
/* Campos */
.zd-popup-crear .cj-label, .zd-popup-crear .vs-input--label, .zd-popup-crear .vs-textarea--label { display: block; margin-bottom: 6px; font-size: 0.82rem; font-weight: 600; color: #334155; }
.zd-popup-crear .vx-col.mt-5 { margin-top: 18px !important; }
.zd-popup-crear .vs-con-input { width: 100%; }
.zd-popup-crear .vs-inputx, .zd-popup-crear .vs-input--input { height: 40px; padding: 8px 12px !important; font-size: 0.9rem; color: #0f172a; background: #fff; border: 1px solid #cbd5e1 !important; border-radius: 10px !important; transition: border-color 0.15s ease, box-shadow 0.15s ease; }
.zd-popup-crear .vs-inputx:focus, .zd-popup-crear .vs-input--input:focus { border-color: #38bdf8 !important; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.zd-popup-crear .vs-textarea { border: 1px solid #cbd5e1 !important; border-radius: 10px !important; padding: 10px 12px; font-size: 0.9rem; color: #0f172a; }
.zd-popup-crear .vs-textarea:focus { border-color: #38bdf8 !important; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.zd-popup-crear .vs__dropdown-toggle { min-height: 40px; border: 1px solid #cbd5e1; border-radius: 10px; background: #fff; }
.zd-popup-crear .vs--disabled .vs__dropdown-toggle { background: #f1f5f9; }
.zd-popup-crear .vs__selected { color: #0f172a; font-size: 0.9rem; }
.zd-popup-crear .vs__selected-options .vs__selected { background: #e0f2fe; border: 0; border-radius: 6px; color: #0369a1; }
.zd-popup-crear .vs-switch { width: 104px !important; margin-top: 4px; }
.zd-popup-crear .vx-col > span:only-child { display: block; font-size: 0.85rem; font-weight: 600; color: #334155; padding-top: 10px; }
.zd-popup-crear .vs-divider { margin: 22px 0 14px; }
/* Pasos y botones siempre a la vista; campos alineados */
.zd-popup-crear .vs-popup--content { padding: 0 28px 0; }
.zd-popup-crear .vx-card, .zd-popup-crear .vx-card .vx-card__collapsible-content, .zd-popup-crear .vx-card .vx-card__body { overflow: visible !important; }
.zd-popup-crear .cj-pasos { position: sticky; top: 0; z-index: 250; margin: 0 -28px 12px !important; padding: 10px 28px 8px; background: #fff; border-bottom: 1px solid #f1f5f9; }
.zd-popup-crear .cj-pie { position: sticky; bottom: 0; z-index: 250; padding-top: 10px !important; padding-bottom: 12px !important; background: #fff; border-top: 1px solid #e2e8f0; margin-top: 12px; }
.zd-popup-crear .vx-row.w-full { width: calc(100% + 16px); }
.zd-popup-crear .vx-row > .vx-col.cj-pie { width: 50% !important; max-width: none; }
.zd-popup-crear .vs-divider { display: none; }
.zd-popup-crear .vx-row { margin-left: -8px; margin-right: -8px; }
.zd-popup-crear .vx-col { padding-left: 8px; padding-right: 8px; }
.zd-popup-crear .vx-col.mt-5 { margin-top: 10px !important; }
.zd-popup-crear .vs-input--label, .zd-popup-crear .vs-textarea--label { padding: 0 !important; margin: 0 0 6px !important; }
.zd-popup-crear .vs-component.vs-con-input-label, .zd-popup-crear .vs-con-input-label { width: 100% !important; margin: 0 !important; }
.zd-popup-crear .vs-switch { width: 120px !important; height: 30px; margin-top: 2px; }
.zd-popup-crear .vs-con-textarea { border: 0 !important; background: transparent; }
.zd-popup-crear .vs-component.mb-6 { margin-bottom: 1.25rem !important; }
.zd-popup-crear .vs-component.mb-4 { margin-bottom: 1rem !important; }
.zd-popup-crear .vs-component.mb-2 { margin-bottom: 0.5rem !important; }
/* Modo oscuro: fondo único del popup y botones del selector sin recuadro blanco */
body.theme-dark .zd-popup-crear .vs-popup, body.theme-dark .zd-popup-crear .vs-popup--content { background: #171e49 !important; }
body.theme-dark .zd-popup-crear .vs__actions button, body.theme-dark .zd-popup-crear .vs__clear { background: transparent !important; border: 0 !important; box-shadow: none !important; }
body.theme-dark .zd-popup-crear .vs__clear svg, body.theme-dark .zd-popup-crear .vs__open-indicator { fill: #c2c6dc !important; }
body.theme-dark .zd-popup-crear .vs--disabled .vs__actions *, body.theme-dark .zd-popup-crear .vs--disabled .feather-icon { background: transparent !important; }
body.theme-dark .zd-popup-crear .vs__search, body.theme-dark .zd-popup-crear .vs__search:focus { color: #ebeefd; background: transparent; }
body.theme-dark .zd-popup-crear .vs-switch { background: #2a3270; }
/* Botones */
.zd-popup-crear .vs-button { border-radius: 10px; padding: 0.65rem 1.4rem; font-weight: 600; }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .zd-popup-crear .vs-popup { background: #171e49; }
body.theme-dark .zd-popup-crear .vs-popup--header { background: #171e49; border-bottom: 1px solid #414561; }
body.theme-dark .zd-popup-crear .vs-popup--title h3 { color: #ebeefd; }
body.theme-dark .zd-popup-crear .cj-pasos > .vx-col { color: #c2c6dc; }
body.theme-dark .zd-popup-crear .cj-pasos > .vx-col + .vx-col::before { background: #222a5c; }
body.theme-dark .zd-popup-crear .cj-label,
body.theme-dark .zd-popup-crear .vs-input--label,
body.theme-dark .zd-popup-crear .vs-textarea--label { color: #ebeefd; }
body.theme-dark .zd-popup-crear .vs-inputx,
body.theme-dark .zd-popup-crear .vs-input--input { color: #ebeefd; background: #171e49; border: 1px solid #414561 !important; }
body.theme-dark .zd-popup-crear .vs-textarea { border: 1px solid #414561 !important; color: #ebeefd; }
body.theme-dark .zd-popup-crear .vs__dropdown-toggle { border: 1px solid #414561; background: #171e49; }
body.theme-dark .zd-popup-crear .vs--disabled .vs__dropdown-toggle { background: #222a5c; }
body.theme-dark .zd-popup-crear .vs__selected { color: #ebeefd; }
body.theme-dark .zd-popup-crear .vs__selected-options .vs__selected { background: hsla(204,94%,60%,.16); color: hsl(201,75%,74%); }
body.theme-dark .zd-popup-crear .vx-col > span:only-child { color: #ebeefd; }
body.theme-dark .zd-popup-crear .cj-pasos { background: #171e49; border-bottom: 1px solid #414561; }
body.theme-dark .zd-popup-crear .cj-pie { background: #171e49; border-top: 1px solid #414561; }
/* ==== fin modo oscuro ==== */
</style>

<style scoped>
/* solo acomodo (los controles son Vuexy) */
.zd{ max-width: 1100px; padding-bottom: 72px; }
.zd-desc{ margin: 2px 0 0; font-size: 0.875rem; opacity: 0.7; }
.zd-guia{ margin: 0 0 14px; font-size: 0.9rem; opacity: 0.85; }
.zd-mt{ margin-top: 12px; }
.zd-barra{ display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 12px; margin-bottom: 20px; }
.zd-tabs{ flex: 1 1 18rem; min-width: 0; }
.zd-campo{ flex: 1; min-width: 12rem; max-width: 20rem; }
.zd-aviso{ margin: 24px 0; text-align: center; opacity: 0.8; }
.zd-vacio >>> .vx-card__body{ display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 32px 16px; text-align: center; }
.zd-vacio-titulo{ margin: 0; }
.zd-grid{ display: grid; grid-template-columns: 1fr; gap: 16px; }
.zd-card-in{ display: flex; flex-direction: column; gap: 10px; height: 100%; }
.zd-card-cab{ display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.zd-asig, .zd-estado{ margin: 0; max-width: 100%; }
.zd-nombre{ margin: 0; line-height: 1.3; }
.zd-datos{ display: flex; flex-wrap: wrap; gap: 4px 14px; }
.zd-dato{ display: inline-flex; align-items: center; font-size: 0.82rem; opacity: 0.75; }
.zd-temas{ list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; max-height: 120px; overflow-y: auto; }
.zd-tema{ padding: 5px 10px; font-size: 0.8rem; line-height: 1.3; background: rgba(128, 128, 128, 0.1); border-radius: 6px; }
.zd-acciones{ display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: auto; padding-top: 4px; }
.zd-acciones > :first-child, .zd-acciones > :nth-child(2):last-child{ grid-column: 1 / -1; }
.zd-acciones >>> .vs-button{ padding-left: 0.75rem; padding-right: 0.75rem; white-space: nowrap; }
.zd-pie{ display: flex; gap: 8px; padding-top: 6px; }
.zd-pie > *{ flex: 1; }
.zd-mas{ display: flex; justify-content: center; margin-top: 18px; }
@media (min-width: 640px){ .zd-grid{ grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1024px){ .zd-grid{ grid-template-columns: repeat(3, 1fr); } }
</style>
