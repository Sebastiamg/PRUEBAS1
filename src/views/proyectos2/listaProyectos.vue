<template>
<div class="pr">
    <encabezado-curso titulo="Proyectos integradores" :subtitulo="nombre_curso" icono="LayersIcon" color="violeta" :regresar-a="$route.path === '/docente/a_proyectos' ? '/docente/libro/desglose_asig_docente' : '/docente/desglose_curso'">
        <button v-if="grupo_usuario == 6" type="button" class="pr-btn pr-btn-pri" @click="crearProyecto()">
            <feather-icon icon="PlusIcon" svgClasses="w-4 h-4" /> Nuevo proyecto
        </button>
    </encabezado-curso>

    <!-- Pestañas -->
    <div class="pr-tabs" role="tablist">
        <button v-for="t in pestanas" :key="t.id" type="button" role="tab" class="pr-tab" :class="{ 'pr-tab-activa': tab === t.id }" :aria-selected="String(tab === t.id)" @click="tab = t.id">
            <feather-icon :icon="t.icono" svgClasses="w-4 h-4" /> {{ t.nombre }}
            <span class="pr-tab-n">{{ t.cantidad }}</span>
        </button>
    </div>

    <!-- Buscador y orden -->
    <div class="pr-barra">
        <span class="pr-cantidad">{{ listaActual.length }} {{ listaActual.length === 1 ? 'proyecto' : 'proyectos' }}</span>
        <div class="pr-barra-der">
            <select v-model="orden" class="pr-select" aria-label="Ordenar proyectos">
                <option value="reciente">Más recientes</option>
                <option value="nombre">Nombre (A-Z)</option>
            </select>
            <div class="pr-buscar">
                <feather-icon icon="SearchIcon" svgClasses="w-4 h-4" class="pr-buscar-icono" />
                <input v-model="busqueda" type="search" class="pr-buscar-input" placeholder="Buscar proyecto…" aria-label="Buscar proyecto">
            </div>
        </div>
    </div>

    <!-- MIS PROYECTOS -->
    <section v-if="tab === 'docente'" role="tabpanel">
        <p v-if="!proyectos_docente.length" class="pr-vacio">Aún no tienes proyectos creados para esta asignatura.</p>
        <p v-else-if="!listaActual.length" class="pr-vacio">No hay proyectos que coincidan con la búsqueda.</p>
        <ul v-else class="pr-lista">
            <li v-for="item in visibles" :key="item.id" class="pr-tarjeta">
                <div class="pr-cab">
                    <span class="pr-icono pr-icono-azul"><feather-icon icon="LayersIcon" svgClasses="w-5 h-5" /></span>
                    <div class="pr-texto">
                        <h3 class="pr-nombre">{{ item.nombre }}</h3>
                        <p v-if="item.descripcion" class="pr-desc">{{ item.descripcion }}</p>
                    </div>
                </div>
                <div class="pr-chips">
                    <template v-if="item.asignaturas && item.asignaturas.length > 0">
                        <span v-for="(pr, indexpr) in item.asignaturas" :key="indexpr" class="pr-chip pr-chip-verde">{{ pr.nombreasignatura }}</span>
                    </template>
                    <span v-else class="pr-chip pr-chip-rojo">Sin asignaturas</span>
                </div>
                <p class="pr-fechas">
                    <span>Creado: {{ item.created_at | fecha }}</span>
                    <span>Actualizado: {{ item.updated_at | fecha }}</span>
                </p>
                <div class="pr-acciones">
                    <button type="button" class="pr-btn pr-btn-sec" title="Visualizar proyecto" @click="verWebQ(item)"><feather-icon icon="EyeIcon" svgClasses="w-4 h-4" /> Ver</button>
                    <button type="button" class="pr-btn pr-btn-sec" title="Editar proyecto" @click="editaWebQ(item)"><feather-icon icon="EditIcon" svgClasses="w-4 h-4" /> Editar</button>
                    <span v-if="!asignadosListos" class="pr-asignado pr-verificando">Verificando…</span>
                    <span v-else-if="yaAsignado(item)" class="pr-asignado"><feather-icon icon="CheckCircleIcon" svgClasses="w-4 h-4" /> Ya asignado</span>
                    <button v-else type="button" class="pr-btn pr-btn-pri" title="Asignar proyecto a este curso" @click="confirmarAsignar(item)"><feather-icon icon="LinkIcon" svgClasses="w-4 h-4" /> Asignar al curso</button>
                    <span class="pr-espacio"></span>
                    <button v-if="item.idusuario == miusuario.idusuario" type="button" class="pr-icono-btn pr-icono-btn-peligro" title="Eliminar proyecto" aria-label="Eliminar proyecto" @click="openConfirmEliminar(item)"><feather-icon icon="Trash2Icon" svgClasses="w-4 h-4" /></button>
                </div>
            </li>
        </ul>
    </section>

    <!-- PROYECTOS PROLIPA -->
    <section v-if="tab === 'prolipa' && tipo_asignatura == 'prolipa'" role="tabpanel">
        <p v-if="!proyectos_prolipa.length" class="pr-vacio">Prolipa todavía no tiene proyectos para esta asignatura.</p>
        <p v-else-if="!listaActual.length" class="pr-vacio">No hay proyectos que coincidan con la búsqueda.</p>
        <ul v-else class="pr-lista">
            <li v-for="item in visibles" :key="item.id" class="pr-tarjeta">
                <div class="pr-cab">
                    <span class="pr-icono pr-icono-violeta"><feather-icon icon="AwardIcon" svgClasses="w-5 h-5" /></span>
                    <div class="pr-texto">
                        <h3 class="pr-nombre">{{ item.nombre }}</h3>
                        <p v-if="item.descripcion" class="pr-desc">{{ item.descripcion }}</p>
                    </div>
                </div>
                <p class="pr-fechas">
                    <span v-if="grupo_usuario == '1' || grupo_usuario == 10">Responsable: {{ item.asignatura && item.asignatura.user_nombre }} {{ item.asignatura && item.asignatura.user_apellido }}</span>
                    <span>Creado: {{ item.created_at | fecha }}</span>
                    <span>Actualizado: {{ item.updated_at | fecha }}</span>
                </p>
                <div class="pr-acciones">
                    <button type="button" class="pr-btn pr-btn-sec" title="Visualizar proyecto" @click="verWebQ(item)"><feather-icon icon="EyeIcon" svgClasses="w-4 h-4" /> Ver</button>
                    <span v-if="!asignadosListos" class="pr-asignado pr-verificando">Verificando…</span>
                    <span v-else-if="yaAsignado(item)" class="pr-asignado"><feather-icon icon="CheckCircleIcon" svgClasses="w-4 h-4" /> Ya asignado</span>
                    <button v-else type="button" class="pr-btn pr-btn-pri" title="Asignar proyecto a este curso" @click="confirmarAsignar(item)"><feather-icon icon="LinkIcon" svgClasses="w-4 h-4" /> Asignar al curso</button>
                    <template v-if="grupo_usuario == 1 && item.idusuario == miusuario.idusuario">
                        <button type="button" class="pr-btn pr-btn-sec" title="Editar proyecto" @click="editaWebQ(item)"><feather-icon icon="EditIcon" svgClasses="w-4 h-4" /> Editar</button>
                        <span class="pr-espacio"></span>
                        <button type="button" class="pr-icono-btn pr-icono-btn-peligro" title="Eliminar proyecto" aria-label="Eliminar proyecto" @click="openConfirmEliminar(item)"><feather-icon icon="Trash2Icon" svgClasses="w-4 h-4" /></button>
                    </template>
                </div>
            </li>
        </ul>
    </section>

    <!-- ASIGNADOS A ESTE CURSO -->
    <section v-if="tab === 'asignados'" role="tabpanel">
        <p v-if="!proyectos_asignados.length" class="pr-vacio">No tiene proyectos asignados a este curso.</p>
        <p v-else-if="!listaActual.length" class="pr-vacio">No hay proyectos que coincidan con la búsqueda.</p>
        <ul v-else class="pr-lista">
            <li v-for="item in visibles" :key="item.id" class="pr-tarjeta">
                <div class="pr-cab">
                    <span class="pr-icono pr-icono-verde"><feather-icon icon="CheckCircleIcon" svgClasses="w-5 h-5" /></span>
                    <div class="pr-texto">
                        <h3 class="pr-nombre">{{ item.nombre }}</h3>
                        <p v-if="item.descripcion" class="pr-desc">{{ item.descripcion }}</p>
                    </div>
                </div>
                <p class="pr-fechas">
                    <span><b>Asignado:</b> {{ fechaLarga(item.created_at) }}</span>
                    <span><b>Actualizado:</b> {{ fechaLarga(item.updated_at) }}</span>
                </p>
                <div class="pr-estado">
                    <vs-switch class="pr-switch" vs-icon-on="check" color="success" v-model="item.estado" @click="cambiarEstado(item)">
                        <span slot="on">Activo</span>
                        <span slot="off">Inactivo </span>
                    </vs-switch>
                    <small v-if="item.estado == 0" class="pr-aviso">Los estudiantes no podrán visualizar este proyecto</small>
                </div>
                <div class="pr-acciones">
                    <button type="button" class="pr-btn pr-btn-pri" @click="verRespuestas(item)"><feather-icon icon="EyeIcon" svgClasses="w-4 h-4" /> Respuestas</button>
                    <span class="pr-espacio"></span>
                    <button type="button" class="pr-btn pr-btn-peligro" @click="confirmarQuitarAsignacion(item)"><feather-icon icon="Trash2Icon" svgClasses="w-4 h-4" /> Quitar</button>
                </div>
            </li>
        </ul>
    </section>

    <!-- Paginación -->
    <div v-if="totalPaginas > 1" class="pr-paginas">
        <button type="button" class="pr-pag" :disabled="pagina === 1" aria-label="Página anterior" @click="pagina--"><feather-icon icon="ChevronLeftIcon" svgClasses="w-4 h-4" /></button>
        <button v-for="p in totalPaginas" :key="p" type="button" class="pr-pag" :class="{ 'pr-pag-activa': p === pagina }" @click="pagina = p">{{ p }}</button>
        <button type="button" class="pr-pag" :disabled="pagina === totalPaginas" aria-label="Página siguiente" @click="pagina++"><feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" /></button>
    </div>

    <!-- Crear / editar proyecto sin salir del listado -->
    <vs-popup class="pr-popup" :title="editandoProyecto ? 'Editar proyecto' : 'Nuevo proyecto'" :active.sync="modalProyecto">
        <docente-crea-proyecto v-if="modalProyecto" :en-modal="true" @cerrar="cerrarProyecto" />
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
Vue.filter('fecha', function (value) {
    if (value) {
        return moment(String(value)).format('YYYY-MM-DD HH:mm')
    }
});
export default {
    components: {
        'v-select': vSelect,
        EncabezadoCurso,
        DocenteCreaProyecto: () => import('./docenteCreaProyecto.vue'),
    },
    mixins: [historicoMixin],
    data() {
        return {
            lista_proyectos: '',
            eliminaWQ: '',
            usuario: '',
            grupo_usuario: '',
            proyectos_prolipa: [],
            proyectos_todo_docentes: [],
            proyectos_docente: [],
            asignaturaDocente: '',
            tipoProy: '',
            codigocurso: '',
            idcurso: '',
            itemAsignarProyecto: '',
            tmp_asignar: {},
            datos: {},
            proyectos_asignados: [],
            asignadosListos: false,
            modalProyecto: false,
            editandoProyecto: false,
            datos: {},
            nombre_curso: '',
            tipo_asignatura: '',
            miusuario: '',
            conRespuestas: false,
            respuestasEliminar: [],
            datoU: '',
            idusuario: '',
            grupo_usuario: '',
            filesEstudiantes:[],
            // Diseño: pestaña activa, búsqueda, orden y paginación de las tarjetas
            tab: 'docente',
            busqueda: '',
            orden: 'reciente',
            pagina: 1,
            porPagina: 12,
        }
    },
    computed: {
        pestanas() {
            const l = [{ id: 'docente', nombre: 'Mis proyectos', icono: 'FolderIcon', cantidad: this.proyectos_docente.length }]
            if (this.tipo_asignatura == 'prolipa') l.push({ id: 'prolipa', nombre: 'Proyectos Prolipa', icono: 'AwardIcon', cantidad: this.proyectos_prolipa.length })
            l.push({ id: 'asignados', nombre: 'Asignados a este curso', icono: 'CheckCircleIcon', cantidad: this.proyectos_asignados.length })
            return l
        },
        listaActual() {
            const fuente = this.tab === 'prolipa' ? this.proyectos_prolipa : (this.tab === 'asignados' ? this.proyectos_asignados : this.proyectos_docente)
            const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
            const q = norm(this.busqueda).trim()
            let l = fuente.filter(p => !q || norm(p.nombre + ' ' + p.descripcion + ' ' + (p.asignaturas || []).map(a => a.nombreasignatura).join(' ')).indexOf(q) >= 0)
            l = l.slice()
            if (this.orden === 'nombre') l.sort((a, b) => String(a.nombre || '').localeCompare(String(b.nombre || '')))
            else l.sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')))
            return l
        },
        totalPaginas() {
            return Math.max(1, Math.ceil(this.listaActual.length / this.porPagina))
        },
        visibles() {
            return this.listaActual.slice((this.pagina - 1) * this.porPagina, this.pagina * this.porPagina)
        },
    },
    watch: {
        busqueda() { this.pagina = 1 },
        orden() { this.pagina = 1 },
        tab() { this.pagina = 1; this.busqueda = '' },
    },
    mounted() {
        localStorage.removeItem('webq')
        localStorage.removeItem('edita')
        localStorage.removeItem('proyecto')
        this.tipo_asignatura = localStorage.getItem('tipo_asignatura');
        this.codigocurso = localStorage.getItem('codigo');
        this.idcurso = localStorage.getItem('idcurso');
        this.nombre_curso = localStorage.nombre_curso
        this.tmp_asignar.curso = this.codigocurso;
        // console.log('curso actual-> ' + this.tmp_asignar.curso)
        this.nombreasignaturaDocente = localStorage.getItem('nombreasignatura')
        this.asignaturaDocente = localStorage.getItem('idasignatura')
        this.usuario = JSON.parse(localStorage.getItem('usuario'))
        this.miusuario = this.usuario
        this.grupo_usuario = this.usuario.id_group;
        this.idusuario = this.usuario.idusuario;
        if (this.grupo_usuario == 10) { //director
            this.datoU = JSON.parse(localStorage.getItem('datoUser'))
            this.miusuario = this.datoU
            // console.log(this.datoU)
            // this.idusuario = this.datoU.idusuario;
        }
        this.getProyectos();
        this.proyectosAsignados();
    },
    methods: {
        getProyectos() {
            let me = this;
            me.$vs.loading()
            this.$http.get(this.$server_url+'proyectos?docente=yes')
                .then(res => {
                    me.$vs.loading.close()
                    me.lista_proyectos = res.data;
                    me.proyectos_docente = [];
                    me.proyectos_prolipa = [];
                    for (let index = 0; index < me.lista_proyectos.length; index++) {
                        // // filtrar los proyectos del docente, de la asignatura  que se encuentre seleccionado
                        for (let j = 0; j < me.lista_proyectos[index].asignaturas.length; j++) {
                            if (me.lista_proyectos[index].grupo_usuario == 6 &&
                                me.lista_proyectos[index].idusuario == me.miusuario.idusuario &&
                                me.lista_proyectos[index].asignaturas[j].asignatura_id == me.asignaturaDocente
                            ) {
                                me.proyectos_docente.push(me.lista_proyectos[index]);
                            }
                            if (me.lista_proyectos[index].grupo_usuario == 1 &&
                                me.lista_proyectos[index].asignaturas[j].asignatura_id == me.asignaturaDocente
                            ) {
                                me.proyectos_prolipa.push(me.lista_proyectos[index]);
                            }
                        }
                    }
                })
                .catch(error => {
                    console.log(' no hay conexion con la base de datos ' + error)
                    me.$vs.loading.close()
                })
        },
        crearProyecto() {
            let me = this
            if (me.grupo_usuario == 10) {
                me.$vs.notify({
                    text: 'Este contenido pertenece a otro docente',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-check'
                })
                return
            }

            localStorage.removeItem('edita')
            localStorage.removeItem('webq')
            this.editandoProyecto = false
            this.modalProyecto = true
        },
        editaWebQ(item) {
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
            localStorage.edita = true;
            localStorage.webq = JSON.stringify(item);
            this.editandoProyecto = true
            this.modalProyecto = true
        },
        // Cierra la ventana; si se guardó, se vuelve a cargar el listado
        cerrarProyecto(guardado) {
            this.modalProyecto = false
            if (guardado) {
                this.getProyectos()
                this.proyectosAsignados()
            }
        },
        yaAsignado(item) {
            return this.proyectos_asignados.some(a => a.proyecto_id == item.id)
        },
          openConfirmEliminar(item) {
            let me = this;
            me.eliminaWQ = item
            // console.log(item, me.eliminaWQ)
            // return
            me.$vs.dialog({
                type: 'confirm',
                color: 'danger',
                title: `Confirmar`,
                text: '¿Está seguro en eliminar este proyecto?',
                acceptText: 'Aceptar',
                cancelText: 'Cancelar',
                accept: me.f_eliminarWebQ
            })
        },
        f_eliminarWebQ() {
            let me = this;
            let cantidad = me.eliminaWQ.asignaturas.length;
            let conteo = 0;
            //eliminar archivo

            let h_idinstitucion = me.miusuario.institucion_idInstitucion;
            let h_idusuario = me.miusuario.idusuario;
            let h_idgrupo = me.miusuario.id_group;
            let h_idasignatura = me.eliminaWQ.asignaturas[0].asignatura_id
            let h_nombreasignatura = me.eliminaWQ.asignaturas[0].nombreasignatura
            let h_recursotipo = 5; //5 = proyecto
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'eliminar',
                'recurso_tipo':'proyecto',
                'recurso_nombre': me.eliminaWQ.nombre,
                'recurso_detalle': '',
            }
            // console.log(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo,datoHistorico)
            me.historicoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico);
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
            this.$http.post(this.$server_url+'proyectos/eliminar?id='+ me.eliminaWQ.id+'&eproyecto=yes')
                // axios.delete('https://foro.prolipadigital.com.ec/proyectos/' + me.eliminaWQ.id)
                    .then(res => {
                        me.$vs.notify({
                            text: 'Proyecto eliminado correctamente',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-check'
                        })
                        me.getProyectos()
                    })
                    .catch(error => {
                        console.log(error)
                        me.$vs.notify({
                            text: 'No se eliminó el proyecto',
                            color: 'warning',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        })
                    })
                        //}
                   // })
                    //.catch(error => {
                     //   console.log('no se eliminaron las asignaturas asociadas a este proyecto ' + error)
                    //})

            //}
            //eliminar proyecto
        },
        verWebQ(item) {
            let me = this;
            // console.log(item);
            me.datos.user_nombres = me.miusuario.nombres
            me.datos.user_apellidos = me.miusuario.apellidos
            me.datos.user_email = me.miusuario.email
            me.datos.user_name_usuario = me.miusuario.name_usuario
            me.datos.user_telefono = me.miusuario.telefono
            me.datos.user_institucion = me.miusuario.institucion_idInstitucion
            me.datos.nombre_proyecto = item.nombre
            me.datos.descripcion_proyecto = item.descripcion
            me.datos.asignatura = me.nombreasignaturaDocente
            me.datos.idasignatura = me.asignaturaDocente
            me.datos.idproyecto = item.idproyecto
            // axios.post('https://foro.prolipadigital.com.ec/historico-proyectos/', {
            //         'idusuario': me.miusuario.idusuario,
            //         'idgrupo': me.miusuario.id_group,
            //         'datos': me.datos
            //     })
            //     .then(function (response) {})
            let h_idinstitucion = me.miusuario.institucion_idInstitucion;
            let h_idusuario = me.miusuario.idusuario;
            let h_idgrupo = me.miusuario.id_group;
            let h_idasignatura = localStorage.idasignatura
            let h_nombreasignatura = localStorage.nombreasignatura
            let h_recursotipo = 5; //5 = proyecto
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'ver',
                'recurso_tipo':'proyecto',
                'recurso_nombre': item.nombre,
                'recurso_detalle': '',
            }
            // console.log(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo,datoHistorico)
            me.historicoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico);
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
            localStorage.edita = true;
            localStorage.webq = JSON.stringify(item);
            if (me.grupo_usuario == 10) {
                this.$router.push('/director/institucion/docentes/contenidos/libro/curso/proyectos/verproyecto2');
            } else {

                this.$router.push('/ver_quest2');
            }
        },
        confirmarAsignar(item) {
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
            // localStorage.proyecto = JSON.stringify(item);
            // me.$router.push('/docente/asignarProyecto');
            // console.log(item)
            me.tmp_asignar.idasignatura = me.asignaturaDocente
            me.tmp_asignar.idusuario = me.miusuario.idusuario
            me.tmp_asignar.idcurso = me.idcurso
            me.tmp_asignar.idproyecto = item.id
            me.tmp_asignar.proyecto = item
            me.datos.asignatura = me.nombreasignaturaDocente
            me.datos.nombre_proyecto = item.nombre
            me.datos.descripcion_proyecto = item.descripcion
            // console.log(me.tmp_asignar, me.datos)
            for (let index = 0; index < me.proyectos_asignados.length; index++) {
                // console.log(me.proyectos_asignados[index].curso)
                if (me.tmp_asignar.idproyecto == me.proyectos_asignados[index].proyecto_id) {
                    me.$vs.notify({
                        text: 'El proyecto ya se encuentra asignado a este curso.',
                        time: 7000,
                        color: 'warning',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    })
                    return
                }
            }
            me.$vs.dialog({
                type: 'confirm',
                color: 'danger',
                title: `Confirmar`,
                text: '¿Desea agregar este proyecto al curso?',
                acceptText: 'Aceptar',
                cancelText: 'Cancelar',
                accept: me.asignarProyectoSeleccionado
            })
        },
        asignarProyectoSeleccionado() {
           let me = this;
           //guardar
           let formaData = new FormData()
           formaData.append('guardarCurso','yes')
           formaData.append('curso',me.tmp_asignar.curso)
           formaData.append('proyecto_id',me.tmp_asignar.idproyecto)
           formaData.append('asignatura_id',me.tmp_asignar.idasignatura)
           formaData.append('idusuario',me.tmp_asignar.idusuario)
            this.$http.post(this.$server_url + 'proyectos',formaData)          
            // axios.post('https://foro.prolipadigital.com.ec/cursos-proyectos', {
            //         curso: me.tmp_asignar.curso,
            //         datos: me.datos,
            //         idasignatura: me.tmp_asignar.idasignatura,
            //         idusuario: me.tmp_asignar.idusuario,
            //         idcurso: me.tmp_asignar.idcurso,
            //         idproyecto: me.tmp_asignar.idproyecto,
            //         estado: true,
            //         proyectos: [],
            //     })
                .then(function (response) {
                    me.$vs.notify({
                        text: 'Proyecto asignado correctamente',
                        color: 'success',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    })
                    me.proyectosAsignados()
                    // console.log(response.data);
                })
                .catch(function (error) {
                    console.log(error + ' no se agrego el curso proyecto')
                })
        },
        proyectosAsignados() {
            let me = this;
            // console.log(me.tmp_asignar.curso)
            me.$vs.loading()
            this.$http.get(this.$server_url + 'proyectos?curso='+me.tmp_asignar.curso)
            // axios.get('https://foro.prolipadigital.com.ec/cursos-proyectos?curso=' + me.tmp_asignar.curso)
                .then(function (response) {
                    me.proyectos_asignados = Array.isArray(response.data) ? response.data : []
                    me.asignadosListos = true
                    // console.log(me.proyectos_asignados);
                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    console.log(error + ' no se enlazo a la base a buscar proyectos asignados')
                    me.asignadosListos = true
                    me.$vs.loading.close()
                })
        },
        confirmarQuitarAsignacion(item) {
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
            me.id_eliminar = item
            // console.log(item, me.conRespuestas)
            me.respuestasEliminar = [];
            this.$http.get(this.$server_url+'proyectos?archivosEstudiante=yes&proyecto_id=' + item.proyecto_id+'&curso_id='+ item.curso)
            .then(function(res){
                me.filesEstudiantes = res.data
            })
            this.$http.get(this.$server_url+'proyectos?respuestas=yes&proyecto_id=' + item.proyecto_id+'&curso_id='+ item.curso)
            // axios.get('https://foro.prolipadigital.com.ec/respuestas-proyectos?idproyecto=' + item.idproyecto + '&curso=' + item.curso)
                .then(function (res) {
                    if (res.data.length > 0) {
                        me.conRespuestas = true;
                        me.respuestasEliminar = (res.data)
                        console.log(me.respuestasEliminar)
                        me.$vs.dialog({
                            type: 'confirm',
                            color: 'danger',
                            title: `Confirmar`,
                            text: 'Este proyecto ya tiene ' + res.data.length + ' respuestas. Si lo elimina, NO PODRÁ RECUPERAR DICHA INFORMACIÓN. ¿Esta seguro que desea eliminar? ',
                            acceptText: 'Aceptar',
                            cancelText: 'Cancelar',
                            accept: me.eliminarAsignacion
                        })
                    } else {
                        me.$vs.dialog({
                            type: 'confirm',
                            color: 'danger',
                            title: `Confirmar`,
                            text: '¿Está seguro en eliminar esta asignación?',
                            acceptText: 'Aceptar',
                            cancelText: 'Cancelar',
                            accept: me.eliminarAsignacion
                        })
                    }
                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    // console.log(error + ' no se enlazo a la base a buscar proyectos asignados')
                    me.$vs.loading.close()
                })
            // return

        },
        eliminarAsignacion() {
            let me = this;
            let res_eliminadas = me.respuestasEliminar.length;
            let conteo = 0;
            //eliminar proyecto
            // console.log(me.conRespuestas)

            if (me.conRespuestas) {
                for (let index = 0; index < me.filesEstudiantes.length; index++) {
                axios.get(this.$data_url+'api/proyectos/file/eliminar?id='+me.filesEstudiantes[index].id)
                    // axios.delete('https://foro.prolipadigital.com.ec/respuestas-proyectos/' + me.respuestasEliminar.files[index].id)
                    //     .then(res => {
                    //         // conteo++;
                    //     this.$http.get(this.$server_url+'proyectos?respuestas=yes&proyecto_id=' + me.itemProyecto.proyecto_id+'&curso_id='+ me.itemProyecto.curso)
                            // console.log(conteo, res_eliminadas)
                            // if (me.respuestasEliminar[index].fileintroduccion != '' && me.respuestasEliminar[index].fileintroduccion !== null && me.respuestasEliminar[index].fileintroduccion !== undefined) {
                            //     axios.delete("https://foro.prolipadigital.com.ec/upload/files/" + me.respuestasEliminar[index].fileintroduccion[0].id)
                            //         .then(res => {
                            //             // console.log( 'fileintroduccion borrado' )
                            //         })
                            //         .catch(err => {
                            //             // console.log( 'fileintroduccion NEGADOOOOOOOOOOOO' )
                            //         })
                            // }
                            // if (me.respuestasEliminar[index].filetareas != '' && me.respuestasEliminar[index].filetareas !== null && me.respuestasEliminar[index].filetareas !== undefined) {
                            //     axios.delete("https://foro.prolipadigital.com.ec/upload/files/" + me.respuestasEliminar[index].filetareas[0].id)
                            //         .then(res => {
                            //             // console.log( 'filetareas borrado' )
                            //         })
                            //         .catch(err => {
                            //             // console.log( 'filetareas NEGADOOOOOOOOOOOO' )
                            //         })
                            // }
                            // if (me.respuestasEliminar[index].fileproceso != '' && me.respuestasEliminar[index].fileproceso !== null && me.respuestasEliminar[index].fileproceso !== undefined) {
                            //     axios.delete("https://foro.prolipadigital.com.ec/upload/files/" + me.respuestasEliminar[index].fileproceso[0].id)
                            //         .then(res => {
                            //             // console.log( 'fileproceso borrado' )
                            //         })
                            //         .catch(err => {
                            //             // console.log( 'fileproceso NEGADOOOOOOOOOOOO' )
                            //         })
                            // }
                            // if (me.respuestasEliminar[index].filerecursos != '' && me.respuestasEliminar[index].filerecursos !== null && me.respuestasEliminar[index].filerecursos !== undefined) {
                            //     axios.delete("https://foro.prolipadigital.com.ec/upload/files/" + me.respuestasEliminar[index].filerecursos[0].id)
                            //         .then(res => {
                            //             // console.log( 'filerecursos borrado' )
                            //         })
                            //         .catch(err => {
                            //             // console.log( 'filerecursos NEGADOOOOOOOOOOOO' )
                            //         })
                            // }
                            // if (me.respuestasEliminar[index].filevaluacion != '' && me.respuestasEliminar[index].filevaluacion !== null && me.respuestasEliminar[index].filevaluacion !== undefined) {
                            //     axios.delete("https://foro.prolipadigital.com.ec/upload/files/" + me.respuestasEliminar[index].filevaluacion[0].id)
                            //         .then(res => {
                            //             // console.log( 'filevaluacion borrado' )
                            //         })
                            //         .catch(err => {
                            //             // console.log( 'filevaluacion NEGADOOOOOOOOOOOO' )
                            //         })
                            // }
                            // if (me.respuestasEliminar[index].fileconclusiones != '' && me.respuestasEliminar[index].fileconclusiones !== null && me.respuestasEliminar[index].fileconclusiones !== undefined) {
                            //     axios.delete("https://foro.prolipadigital.com.ec/upload/files/" + me.respuestasEliminar[index].fileconclusiones[0].id)
                            //         .then(res => {
                            //             // console.log( 'fileconclusiones borrado' )
                            //         })
                            //         .catch(err => {
                            //             // console.log( 'fileconclusiones NEGADOOOOOOOOOOOO' )
                            //         })
                            // }
                            // if (conteo == res_eliminadas) {
                              
                                // eliminar la asignacion, despues de eliminar sus respuestas
                               
                           // }
                        // })
                        // .catch(error => {
                        //     console.log(error)
                        //     me.$vs.notify({
                        //         text: 'Las respuestas no se lograron eliminar.',
                        //         color: 'warning',
                        //         iconPack: 'feather',
                        //         icon: 'icon-alert-triangle'
                        //     })
                        // })
                }
                me.$vs.notify({
                    text: 'Todas las respuestas han sido eliminadas',
                    color: 'success',
                    iconPack: 'feather',
                    icon: 'icon-check'
                })
                axios.get(this.$data_url+'api/proyectos/file/eliminar?eliminarEstudiantesAsignacion=yes&proyecto_id='+me.id_eliminar.proyecto_id+'&curso_id='+me.id_eliminar.curso)
                // axios.delete('https://foro.prolipadigital.com.ec/cursos-proyectos/' + me.id_eliminar.id)
                    .then(res => {
                        me.$vs.notify({
                            text: 'Respuestas de los estudiantes fue eliminada correctamente',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-check'
                        })
                        me.proyectosAsignados()
                    })
                    .catch(error => {
                        console.log(error)
                        me.$vs.notify({
                            text: 'No se pudo eliminar la asignacion de los estudiantes',
                            color: 'warning',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        })
                    })
                 axios.get(this.$data_url+'api/proyectos/file/eliminar?eliminarAsignacionCurso=yes&id='+me.id_eliminar.id)
                // axios.delete('https://foro.prolipadigital.com.ec/cursos-proyectos/' + me.id_eliminar.id)
                    .then(res => {
                        me.$vs.notify({
                            text: 'Asignación eliminada correctamente',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-check'
                        })
                        me.proyectosAsignados()
                    })
                    .catch(error => {
                        console.log(error)
                        me.$vs.notify({
                            text: 'No se eliminó la asignación',
                            color: 'warning',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        })
                    })

            } else {
                // eliminar la asignacion, cuando aun no tiene respuestas
                 axios.get(this.$data_url+'api/proyectos/file/eliminar?eliminarAsignacionCurso=yes&id='+me.id_eliminar.id)
                // axios.delete('https://foro.prolipadigital.com.ec/cursos-proyectos/' + me.id_eliminar.id)
                    .then(res => {
                        me.$vs.notify({
                            text: 'Asignacion eliminada correctamente',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-check'
                        })
                        me.proyectosAsignados()
                    })
                    .catch(error => {
                        console.log(error)
                        me.$vs.notify({
                            text: 'No se eliminó la asignación',
                            color: 'warning',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        })
                    })
            }

        },
        cambiarEstado(item) {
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
            // console.log(item.id, item.estado)
            me.$vs.loading()
            let formData = new FormData();
            formData.append('id',item.id)
            formData.append('cambiarEstado','yes')
            if(item.estado == 1){
               formData.append('estado','0')
            }else{
               formData.append('estado','1')  
            }
             this.$http.post(this.$server_url + 'proyectos',formData)
            // axios.put('https://foro.prolipadigital.com.ec/cursos-proyectos/' + item.id, {
            //         estado: !item.estado
            //     })
                .then(function (response) {
                    me.$vs.notify({
                        text: 'Estado actualizado correctamente',
                        color: 'success',
                        iconPack: 'feather',
                        icon: 'icon-check'
                    })
                    me.proyectosAsignados();
                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    console.log(error + ' no se cambio de estado')
                    me.$vs.loading.close()
                })
        },
        verRespuestas(item) {
            let me = this;
            // console.log(item)
            localStorage.proyecto_curso = JSON.stringify(item)
            if (me.grupo_usuario == 10) {
                me.$router.push('/director/institucion/docentes/contenidos/libro/curso/proyectos/respuestas');

            } else {
                me.$router.push('/docente/proyectos/respuestas2');
            }
        },
        volver() {
            let me = this;
            this.$router.go(-1);
        },
    }
}
</script>

<style>
.pr-popup .vs-popup { width: 980px; max-width: 96vw; border-radius: 16px; overflow: visible; background: #fff; }
.pr-popup .vs-popup--header { border-radius: 16px 16px 0 0; }
.pr-popup .vs-popup--content { border-radius: 0 0 16px 16px; }
.pr-popup .vs-popup--header { background: #fff; border-bottom: 1px solid #e2e8f0; }
.pr-popup .vs-popup--title h3 { font-size: 1.05rem; font-weight: 600; color: #0f172a; }
.pr-popup .vs-popup--content { max-height: 80vh; overflow-y: auto; margin: 0; padding: 18px 24px 0; width: auto; }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .pr-popup .vs-popup { background: #171e49; }
body.theme-dark .pr-popup .vs-popup--header { background: #171e49; border-bottom: 1px solid #414561; }
body.theme-dark .pr-popup .vs-popup--title h3 { color: #ebeefd; }
/* ==== fin modo oscuro ==== */
</style>

<style scoped>
.pr-asignado { display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 14px; font-size: 0.82rem; font-weight: 600; color: #047857; background: #ecfdf5; border-radius: 10px; }
.pr-verificando { color: #64748b; background: #f1f5f9; }
.pr { color: #0f172a; }
/* Pestañas */
.pr-tabs { display: flex; gap: 4px; margin-bottom: 18px; overflow-x: auto; overflow-y: hidden; border-bottom: 1px solid #e2e8f0; }
/* sin barra de desplazamiento visible (se sigue pudiendo deslizar) */
.pr-tabs { scrollbar-width: none; -ms-overflow-style: none; }
.pr-tabs::-webkit-scrollbar { display: none; }
.pr-tab { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; margin-bottom: -1px; padding: 10px 16px; font-size: 0.9rem; font-weight: 500; color: #64748b; background: none; border: 0; border-bottom: 2px solid transparent; cursor: pointer; transition: color 0.15s ease, border-color 0.15s ease; }
.pr-tab:hover { color: #0f172a; }
.pr-tab-activa { color: #0369a1; border-bottom-color: #0284c7; font-weight: 600; }
.pr-tab-n { padding: 1px 8px; font-size: 0.72rem; font-weight: 600; color: #475569; background: #f1f5f9; border-radius: 999px; }
.pr-tab-activa .pr-tab-n { color: #0369a1; background: #e0f2fe; }
/* Barra */
.pr-barra { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.pr-barra-der { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.pr-cantidad { font-size: 0.85rem; font-weight: 600; color: #64748b; }
.pr-select { height: 36px; padding: 0 28px 0 12px; font-family: inherit; font-size: 0.875rem; color: #334155; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; outline: none; cursor: pointer; }
.pr-select:focus { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.pr-buscar { position: relative; }
.pr-buscar .pr-buscar-icono { position: absolute !important; left: 12px; top: 50%; display: flex; color: #94a3b8; pointer-events: none; transform: translateY(-50%); }
.pr-buscar-input { width: 260px; max-width: 100%; height: 36px; padding: 6px 12px 6px 34px; font-family: inherit; font-size: 0.875rem; color: #0f172a; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; outline: none; }
.pr-buscar-input:focus { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.pr-vacio { margin: 0; padding: 28px 16px; text-align: center; font-size: 0.875rem; color: #64748b; border: 1px dashed #cbd5e1; border-radius: 12px; }
/* Tarjetas */
.pr-lista { display: grid; grid-template-columns: 1fr; gap: 14px; margin: 0; padding: 0; list-style: none; }
.pr-tarjeta { display: flex; flex-direction: column; gap: 10px; padding: 16px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.pr-cab { display: flex; align-items: flex-start; gap: 12px; }
.pr-icono { flex-shrink: 0; display: grid; place-items: center; width: 40px; height: 40px; border-radius: 10px; }
.pr-icono-azul { color: #0369a1; background: #f0f9ff; }
.pr-icono-violeta { color: #6d28d9; background: #f5f3ff; }
.pr-icono-verde { color: #047857; background: #ecfdf5; }
.pr-texto { flex: 1; min-width: 0; }
.pr-nombre { margin: 0; font-size: 1rem; font-weight: 600; color: #0f172a; word-break: break-word; }
.pr-desc { display: -webkit-box; margin: 4px 0 0; overflow: hidden; font-size: 0.85rem; line-height: 1.45; color: #64748b; -webkit-line-clamp: 3; -webkit-box-orient: vertical; word-break: break-word; }
.pr-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.pr-chip { padding: 2px 10px; font-size: 0.72rem; font-weight: 600; border-radius: 999px; }
.pr-chip-verde { color: #047857; background: #ecfdf5; }
.pr-chip-rojo { color: #dc2626; background: #fef2f2; }
.pr-fechas { display: flex; flex-wrap: wrap; gap: 2px 14px; margin: 0; font-size: 0.75rem; color: #94a3b8; }
.pr-fechas b { color: #64748b; font-weight: 600; }
.pr-estado { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
.pr-switch { width: 100px; }
.pr-aviso { font-size: 0.72rem; color: #dc2626; }
.pr-acciones { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: auto; padding-top: 12px; border-top: 1px solid #f1f5f9; }
.pr-espacio { flex: 1; }
/* Botones */
.pr-btn { display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px; font-family: inherit; font-size: 0.82rem; font-weight: 500; border: 1px solid transparent; border-radius: 10px; cursor: pointer; transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease; }
.pr-btn-pri { color: #fff; background: #0284c7; }
.pr-btn-pri:hover { background: #0369a1; }
.pr-btn-sec { color: #334155; background: #fff; border-color: #cbd5e1; }
.pr-btn-sec:hover { color: #0369a1; border-color: #7dd3fc; background: #f0f9ff; }
.pr-btn-peligro { color: #dc2626; background: #fff; border-color: #fecaca; }
.pr-btn-peligro:hover { background: #fef2f2; border-color: #fca5a5; }
.pr-icono-btn { display: grid; place-items: center; width: 34px; height: 34px; color: #475569; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; cursor: pointer; }
.pr-icono-btn-peligro:hover { color: #dc2626; border-color: #fecaca; background: #fef2f2; }
/* Paginación */
.pr-paginas { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-top: 18px; }
.pr-pag { display: grid; place-items: center; min-width: 34px; height: 34px; padding: 0 8px; font-size: 0.85rem; font-weight: 500; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; cursor: pointer; }
.pr-pag:hover:not(:disabled) { border-color: #7dd3fc; color: #0369a1; }
.pr-pag:disabled { opacity: 0.4; cursor: not-allowed; }
.pr-pag-activa, .pr-pag-activa:hover { color: #fff !important; background: #0284c7; border-color: #0284c7 !important; }
@media (min-width: 768px) { .pr-lista { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1536px) { .pr-lista { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 640px) { .pr-buscar, .pr-buscar-input, .pr-barra-der { width: 100%; } .pr-select { flex: 0 0 auto; } }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .pr-asignado { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); }
body.theme-dark .pr-verificando { color: #c2c6dc; background: #222a5c; }
body.theme-dark .pr { color: #ebeefd; }
body.theme-dark .pr-tabs { border-bottom: 1px solid #414561; }
body.theme-dark .pr-tab { color: #c2c6dc; }
body.theme-dark .pr-tab:hover { color: #ebeefd; }
body.theme-dark .pr-tab-activa { color: hsl(201,75%,74%); }
body.theme-dark .pr-tab-n { color: #c2c6dc; background: #222a5c; }
body.theme-dark .pr-tab-activa .pr-tab-n { color: hsl(201,75%,74%); background: hsla(204,94%,60%,.16); }
body.theme-dark .pr-cantidad { color: #c2c6dc; }
body.theme-dark .pr-select { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .pr-buscar .pr-buscar-icono { color: #9aa3c7; }
body.theme-dark .pr-buscar-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .pr-vacio { color: #c2c6dc; border: 1px dashed #414561; }
body.theme-dark .pr-tarjeta { background: #171e49; border: 1px solid #414561; }
body.theme-dark .pr-icono-azul { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); }
body.theme-dark .pr-icono-violeta { color: hsl(263,75%,74%); background: hsla(250,100%,60%,.16); }
body.theme-dark .pr-icono-verde { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); }
body.theme-dark .pr-nombre { color: #ebeefd; }
body.theme-dark .pr-desc { color: #c2c6dc; }
body.theme-dark .pr-chip-verde { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); }
body.theme-dark .pr-chip-rojo { color: hsl(0,75%,74%); background: hsla(0,86%,60%,.16); }
body.theme-dark .pr-fechas { color: #9aa3c7; }
body.theme-dark .pr-fechas b { color: #c2c6dc; }
body.theme-dark .pr-aviso { color: hsl(0,75%,74%); }
body.theme-dark .pr-acciones { border-top: 1px solid #414561; }
body.theme-dark .pr-btn-sec { color: #ebeefd; background: #171e49; border-color: #414561; }
body.theme-dark .pr-btn-sec:hover { color: hsl(201,75%,74%); border-color: hsla(199,70%,60%,.45); background: hsla(204,100%,60%,.16); }
body.theme-dark .pr-btn-peligro { color: hsl(0,75%,74%); background: #171e49; border-color: hsla(0,70%,60%,.45); }
body.theme-dark .pr-btn-peligro:hover { background: hsla(0,86%,60%,.16); border-color: hsla(0,70%,60%,.45); }
body.theme-dark .pr-icono-btn { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .pr-icono-btn-peligro:hover { color: hsl(0,75%,74%); border-color: hsla(0,70%,60%,.45); background: hsla(0,86%,60%,.16); }
body.theme-dark .pr-pag { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .pr-pag:hover:not(:disabled) { border-color: hsla(199,70%,60%,.45); color: hsl(201,75%,74%); }
/* ==== fin modo oscuro ==== */
</style>
