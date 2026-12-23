<template>
<div class="pr">
    <encabezado-curso titulo="Proyectos integradores" :subtitulo="nombre_curso" icono="LayersIcon" color="violeta" :regresar-a="$route.path === '/docente/a_proyectos' ? '/docente/libro/desglose_asig_docente' : '/docente/desglose_curso'">
        <vs-button v-if="grupo_usuario == 6" color="primary" type="filled" icon-pack="feather" icon="icon-plus" @click="crearProyecto()">Nuevo proyecto</vs-button>
    </encabezado-curso>

    <!-- Pestañas -->
    <vs-tabs v-model="tabIdx" color="primary" class="pr-tabs" alignment="left">
        <vs-tab v-for="t in pestanas" :key="t.id" :label="t.nombre + ' (' + t.cantidad + ')'" icon-pack="feather" :icon="t.icono"></vs-tab>
    </vs-tabs>

    <!-- Buscador y orden -->
    <div class="pr-barra">
        <span class="pr-cantidad">{{ listaActual.length }} {{ listaActual.length === 1 ? 'proyecto' : 'proyectos' }}</span>
        <div class="pr-barra-der">
            <vs-select v-model="orden" class="pr-orden" placeholder="Ordenar proyectos">
                <vs-select-item value="reciente" text="Más recientes" />
                <vs-select-item value="nombre" text="Nombre (A-Z)" />
            </vs-select>
            <vs-input v-model="busqueda" class="pr-buscar" icon-pack="feather" icon="icon-search" placeholder="Buscar proyecto…" />
        </div>
    </div>

    <!-- MIS PROYECTOS -->
    <section v-if="tab === 'docente'">
        <vx-card v-if="!proyectos_docente.length">
            <p class="pr-vacio">Aún no tienes proyectos creados para esta asignatura.</p>
        </vx-card>
        <vx-card v-else-if="!listaActual.length">
            <p class="pr-vacio">No hay proyectos que coincidan con la búsqueda.</p>
        </vx-card>
        <div v-else class="pr-lista">
            <vx-card v-for="item in visibles" :key="item.id" class="pr-tarjeta">
                <div class="pr-tarjeta-in">
                    <div class="pr-cab">
                        <vs-avatar color="primary" icon-pack="feather" icon="icon-layers" size="44px" class="flex-shrink-0" />
                        <div class="pr-texto">
                            <h5 class="pr-nombre">{{ item.nombre }}</h5>
                            <p v-if="item.descripcion" class="pr-desc">{{ item.descripcion }}</p>
                        </div>
                    </div>
                    <div class="pr-chips">
                        <template v-if="item.asignaturas && item.asignaturas.length > 0">
                            <vs-chip v-for="(pr, indexpr) in item.asignaturas" :key="indexpr" color="success">{{ pr.nombreasignatura }}</vs-chip>
                        </template>
                        <vs-chip v-else color="danger">Sin asignaturas</vs-chip>
                    </div>
                    <p class="pr-fechas">
                        <span>Creado: {{ item.created_at | fecha }}</span>
                        <span>Actualizado: {{ item.updated_at | fecha }}</span>
                    </p>
                    <div class="pr-acciones">
                        <vs-button color="primary" type="border" icon-pack="feather" icon="icon-eye" title="Visualizar proyecto" @click="verWebQ(item)">Ver</vs-button>
                        <vs-button color="primary" type="border" icon-pack="feather" icon="icon-edit" title="Editar proyecto" @click="editaWebQ(item)">Editar</vs-button>
                        <vs-chip v-if="!asignadosListos">Verificando…</vs-chip>
                        <vs-chip v-else-if="yaAsignado(item)" color="success"><feather-icon icon="CheckCircleIcon" svgClasses="w-4 h-4" class="mr-1" /> Ya asignado</vs-chip>
                        <vs-button v-else color="primary" type="filled" icon-pack="feather" icon="icon-link" title="Asignar proyecto a este curso" @click="confirmarAsignar(item)">Asignar al curso</vs-button>
                        <span class="pr-espacio"></span>
                        <vs-button v-if="item.idusuario == miusuario.idusuario" color="danger" type="border" icon-pack="feather" icon="icon-trash-2" title="Eliminar proyecto" aria-label="Eliminar proyecto" @click="openConfirmEliminar(item)" />
                    </div>
                </div>
            </vx-card>
        </div>
    </section>

    <!-- PROYECTOS PROLIPA -->
    <section v-if="tab === 'prolipa' && tipo_asignatura == 'prolipa'">
        <vx-card v-if="!proyectos_prolipa.length">
            <p class="pr-vacio">Prolipa todavía no tiene proyectos para esta asignatura.</p>
        </vx-card>
        <vx-card v-else-if="!listaActual.length">
            <p class="pr-vacio">No hay proyectos que coincidan con la búsqueda.</p>
        </vx-card>
        <div v-else class="pr-lista">
            <vx-card v-for="item in visibles" :key="item.id" class="pr-tarjeta">
                <div class="pr-tarjeta-in">
                    <div class="pr-cab">
                        <vs-avatar color="primary" icon-pack="feather" icon="icon-award" size="44px" class="flex-shrink-0" />
                        <div class="pr-texto">
                            <h5 class="pr-nombre">{{ item.nombre }}</h5>
                            <p v-if="item.descripcion" class="pr-desc">{{ item.descripcion }}</p>
                        </div>
                    </div>
                    <p class="pr-fechas">
                        <span v-if="grupo_usuario == '1' || grupo_usuario == 10">Responsable: {{ item.asignatura && item.asignatura.user_nombre }} {{ item.asignatura && item.asignatura.user_apellido }}</span>
                        <span>Creado: {{ item.created_at | fecha }}</span>
                        <span>Actualizado: {{ item.updated_at | fecha }}</span>
                    </p>
                    <div class="pr-acciones">
                        <vs-button color="primary" type="border" icon-pack="feather" icon="icon-eye" title="Visualizar proyecto" @click="verWebQ(item)">Ver</vs-button>
                        <vs-chip v-if="!asignadosListos">Verificando…</vs-chip>
                        <vs-chip v-else-if="yaAsignado(item)" color="success"><feather-icon icon="CheckCircleIcon" svgClasses="w-4 h-4" class="mr-1" /> Ya asignado</vs-chip>
                        <vs-button v-else color="primary" type="filled" icon-pack="feather" icon="icon-link" title="Asignar proyecto a este curso" @click="confirmarAsignar(item)">Asignar al curso</vs-button>
                        <template v-if="grupo_usuario == 1 && item.idusuario == miusuario.idusuario">
                            <vs-button color="primary" type="border" icon-pack="feather" icon="icon-edit" title="Editar proyecto" @click="editaWebQ(item)">Editar</vs-button>
                            <span class="pr-espacio"></span>
                            <vs-button color="danger" type="border" icon-pack="feather" icon="icon-trash-2" title="Eliminar proyecto" aria-label="Eliminar proyecto" @click="openConfirmEliminar(item)" />
                        </template>
                    </div>
                </div>
            </vx-card>
        </div>
    </section>

    <!-- ASIGNADOS A ESTE CURSO -->
    <section v-if="tab === 'asignados'">
        <vx-card v-if="!proyectos_asignados.length">
            <p class="pr-vacio">No tiene proyectos asignados a este curso.</p>
        </vx-card>
        <vx-card v-else-if="!listaActual.length">
            <p class="pr-vacio">No hay proyectos que coincidan con la búsqueda.</p>
        </vx-card>
        <div v-else class="pr-lista">
            <vx-card v-for="item in visibles" :key="item.id" class="pr-tarjeta">
                <div class="pr-tarjeta-in">
                    <div class="pr-cab">
                        <vs-avatar color="success" icon-pack="feather" icon="icon-check-circle" size="44px" class="flex-shrink-0" />
                        <div class="pr-texto">
                            <h5 class="pr-nombre">{{ item.nombre }}</h5>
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
                        <vs-chip v-if="item.estado == 0" color="danger">Los estudiantes no podrán visualizar este proyecto</vs-chip>
                    </div>
                    <div class="pr-acciones">
                        <vs-button color="primary" type="filled" icon-pack="feather" icon="icon-eye" @click="verRespuestas(item)">Respuestas</vs-button>
                        <span class="pr-espacio"></span>
                        <vs-button color="danger" type="border" icon-pack="feather" icon="icon-trash-2" @click="confirmarQuitarAsignacion(item)">Quitar</vs-button>
                    </div>
                </div>
            </vx-card>
        </div>
    </section>

    <!-- Paginación -->
    <vs-pagination v-if="totalPaginas > 1" class="pr-paginas" :total="totalPaginas" v-model="pagina" />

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
import moment from "moment";
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
Vue.filter('fecha', function (value) {
    if (value) {
        return moment(String(value)).format('YYYY-MM-DD HH:mm')
    }
});
export default {
    components: {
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
            tipo_asignatura: localStorage.getItem('tipo_asignatura'),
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
        // pestaña activa como número para vs-tabs
        tabIdx: {
            get() { return Math.max(0, this.pestanas.findIndex(t => t.id === this.tab)) },
            set(i) { if (this.pestanas[i]) this.tab = this.pestanas[i].id },
        },
        pestanas() {
            const l = [{ id: 'docente', nombre: 'Mis proyectos', icono: 'icon-folder', cantidad: this.proyectos_docente.length }]
            if (this.tipo_asignatura == 'prolipa') l.push({ id: 'prolipa', nombre: 'Proyectos Prolipa', icono: 'icon-award', cantidad: this.proyectos_prolipa.length })
            l.push({ id: 'asignados', nombre: 'Asignados a este curso', icono: 'icon-check-circle', cantidad: this.proyectos_asignados.length })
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
    // vs-popup se mueve a <body>: al salir de la pantalla se quita para que no quede abierto sobre la siguiente
    beforeDestroy() {
        this.$children.forEach(c => { if (c.$options.name === 'VsPopup' && c.$el && c.$el.parentNode) c.$el.parentNode.removeChild(c.$el) })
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
                text: '¿Seguro que quieres eliminar este proyecto?',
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
                color: 'primary',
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
                            text: 'Este proyecto ya tiene ' + res.data.length + ' respuestas. Si lo elimina, NO PODRÁ RECUPERAR DICHA INFORMACIÓN. ¿Está seguro de que desea eliminar?',
                            acceptText: 'Aceptar',
                            cancelText: 'Cancelar',
                            accept: me.eliminarAsignacion
                        })
                    } else {
                        me.$vs.dialog({
                            type: 'confirm',
                            color: 'danger',
                            title: `Confirmar`,
                            text: '¿Seguro que quieres eliminar esta asignación?',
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

<style scoped>
/* Solo acomodo; los controles son Vuexy */
.pr-tabs { margin-bottom: 16px; }
.pr { padding-bottom: 72px; }
.pr-barra { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.pr-barra-der { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.pr-cantidad { font-size: 0.85rem; font-weight: 600; opacity: 0.7; }
.pr-orden { width: 190px; }
.pr-buscar { width: 260px; max-width: 100%; }
.pr-vacio { margin: 0; padding: 20px 8px; text-align: center; font-size: 0.875rem; opacity: 0.7; }
.pr-lista { display: grid; grid-template-columns: 1fr; gap: 14px; }
.pr-tarjeta { margin-bottom: 0; }
.pr-tarjeta-in { display: flex; flex-direction: column; gap: 10px; height: 100%; padding: 4px; }
.pr-cab { display: flex; align-items: flex-start; gap: 12px; }
.pr-texto { flex: 1; min-width: 0; }
.pr-nombre { margin: 0; line-height: 1.3; word-break: break-word; }
.pr-desc { display: -webkit-box; margin: 4px 0 0; overflow: hidden; font-size: 0.85rem; line-height: 1.45; opacity: 0.75; -webkit-line-clamp: 3; -webkit-box-orient: vertical; word-break: break-word; }
.pr-chips, .pr-estado { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; }
.pr-fechas { display: flex; flex-wrap: wrap; gap: 2px 14px; margin: 0; font-size: 0.75rem; opacity: 0.7; }
.pr-switch { width: 100px; }
.pr-acciones { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: auto; padding-top: 10px; }
.pr-acciones .vs-button { white-space: nowrap; }
.pr-espacio { display: none; }
.pr-acciones > .pr-espacio + .vs-button { margin-left: auto; }
.pr-paginas { margin-top: 18px; }
.pr-popup >>> .vs-popup { width: 980px; max-width: calc(100vw - 16px); }
.pr-popup >>> .vs-popup--content { max-height: 80vh; overflow-y: auto; }
@media (min-width: 768px) { .pr-lista { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1536px) { .pr-lista { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 640px) { .pr-buscar, .pr-orden, .pr-barra-der { width: 100%; } }
</style>
