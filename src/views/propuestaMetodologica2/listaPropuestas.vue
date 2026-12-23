<template>
<div>
<div v-if="grupo_usuario == 1" class="vx-col md:w-full w-full mb-base">
    <vx-card>
        <!-- <vs-button v-if="grupo_usuario==6" @click="$router.go(-1);" color="dark" type="border">Volver</vs-button> &nbsp; -->
        <vs-button v-if="grupo_usuario==1" class="m-1" @click="crearAdaptacion()" color="primary" type="filled">Agregar</vs-button>
        <vs-table max-items="10" search pagination :data="adaptaciones" style="margin-top:-20px" class="stripe">
            <template slot="header">
                <p>Total de propuestas metodológicas registradas: <b>{{adaptaciones.length}}</b> </p>
            </template>
            <template slot="thead">
                <vs-th>Nombre</vs-th>
                <vs-th>Asignatura</vs-th>
                <vs-th>Estado</vs-th>
                <vs-th>Acciones</vs-th>
            </template>
            <template slot-scope="{data}">
                <vs-tr :key="indextr" v-for="(tr, indextr) in data">
                    <vs-td width="40%">
                        {{data[indextr].nombre}} <br>
                        <small>{{data[indextr].descripcion}}</small>
                    </vs-td>
                    <vs-td>
                        {{tr.nombreasignatura}} <br>
                        <label v-if="grupo_usuario == 1">
                            <p class="text-danger" v-if="data[indextr].unidad1[0] == undefined"> Sin Unidad 1</p>
                            <p class="text-danger" v-if="data[indextr].unidad2[0] == undefined"> Sin Unidad 2</p>
                            <p class="text-danger" v-if="data[indextr].unidad3[0] == undefined"> Sin Unidad 3</p>
                            <p class="text-danger" v-if="data[indextr].unidad4[0] == undefined"> Sin Unidad 4</p>
                            <p class="text-danger" v-if="data[indextr].unidad5[0] == undefined"> Sin Unidad 5</p>
                            <p class="text-danger" v-if="data[indextr].unidad6[0] == undefined"> Sin Unidad 6</p>
                        </label>
                    </vs-td>
                    <vs-td>
                        <small v-if="data[indextr].estado" class="text-success"> Publicado</small>
                        <small v-else class="text-danger">Inactivo</small><br>
                        <small> Actualizada: {{data[indextr].updated_at | fecha}} </small>
                    </vs-td>
                    <vs-td>
                        <vx-tooltip v-if="grupo_usuario == 1" style="display: inline-block;" text="editar contenido" position="top" color="primary">
                            <vs-button @click="editarAdaptacion(data[indextr])" size="small" radius icon-pack="feather" icon="icon-edit" color="primary" type="filled"></vs-button>
                        </vx-tooltip>
                        <div v-if="usuario.id_group == 16">
                            <vx-tooltip v-if="propuesta.ver == '1'" style="display: inline-block;" text="ver contenido" position="top" color="primary">
                                <vs-button @click="verAdaptacion(data[indextr])" size="small" radius icon-pack="feather" icon="icon-eye" color="primary" type="filled"></vs-button>
                            </vx-tooltip>   
                        </div>
                        <div v-else>
                            <vx-tooltip style="display: inline-block;" text="ver contenido" position="top" color="primary">
                                <vs-button @click="verAdaptacion(data[indextr])" size="small" radius icon-pack="feather" icon="icon-eye" color="primary" type="filled"></vs-button>
                            </vx-tooltip>        
                        </div>
                        <vx-tooltip v-if="grupo_usuario == 1" style="display: inline-block;" text="eliminar contenido" position="top" color="danger">
                            <vs-button @click="openConfirmEliminar(data[indextr])" size="small" radius icon-pack="feather" icon="icon-trash" color="danger" type="filled"></vs-button>
                        </vx-tooltip>
                    </vs-td>
                </vs-tr>
            </template>
        </vs-table>
    </vx-card>
</div>

    <!-- Docente / director / colegio -->
    <div v-else class="pm">
        <encabezado-curso titulo="Propuestas metodológicas" subtitulo="Documentos de apoyo por unidad para planificar tus clases." icono="FileTextIcon" color="azul" :regresar-a="regresarA" />

        <div v-if="cargando" class="pm-aviso">Cargando…</div>
        <vx-card v-else-if="!adaptaciones.length">
            <div class="pm-vacio">
                <feather-icon icon="FileTextIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="{ background: 'rgba(var(--vs-primary),.15)' }" />
                <p class="pm-vacio-titulo">Aún no hay propuestas para esta asignatura</p>
                <p class="pm-desc">Cuando se publique una propuesta metodológica la verás aquí.</p>
            </div>
        </vx-card>
        <template v-else>
            <div class="pm-barra">
                <p class="pm-total"><b>{{ filtradas.length }}</b> {{ filtradas.length == 1 ? 'propuesta' : 'propuestas' }}</p>
                <vs-input v-if="adaptaciones.length > 3" v-model="filtro" class="pm-campo" icon-pack="feather" icon="icon-search" placeholder="Buscar propuesta" aria-label="Buscar propuesta" autocomplete="off" />
            </div>

            <vx-card v-if="!filtradas.length">
                <div class="pm-vacio">
                    <feather-icon icon="SearchIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="{ background: 'rgba(var(--vs-primary),.15)' }" />
                    <p class="pm-vacio-titulo">No encontramos propuestas con «{{ filtro }}»</p>
                    <p class="pm-desc">Prueba con otra palabra.</p>
                </div>
            </vx-card>
            <div v-else class="pm-grid">
                <vx-card v-for="tr in filtradas" :key="tr.id" class="pm-card">
                    <div class="pm-card-cab">
                        <vs-avatar color="primary" icon-pack="feather" icon="icon-file-text" />
                        <div class="pm-card-titulos">
                            <h3 class="pm-card-titulo">{{ tr.nombre }}</h3>
                            <vs-chip v-if="tr.nombreasignatura" color="primary">{{ tr.nombreasignatura }}</vs-chip>
                        </div>
                    </div>
                    <p v-if="tr.descripcion" class="pm-card-desc">{{ tr.descripcion }}</p>
                    <div class="pm-meta">
                        <vs-chip :color="unidadesDisponibles(tr) > 0 ? 'primary' : 'warning'">{{ unidadesDisponibles(tr) }} de 6 unidades</vs-chip>
                        <span v-if="tr.updated_at" class="pm-fecha">Actualizada: {{ tr.updated_at | fecha }}</span>
                    </div>
                    <div class="pm-card-pie">
                        <vs-button v-if="usuario.id_group != 16 || propuesta.ver == '1'" color="primary" type="filled" icon-pack="feather" icon="icon-eye" @click="verAdaptacion(tr)">Ver propuesta</vs-button>
                        <span v-else class="pm-fecha">Consulta no disponible en tu plan</span>
                    </div>
                </vx-card>
            </div>
        </template>
    </div>
</div>
</template>

<script>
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
    },
    data() {
        return {
            adaptaciones: [],
            cargando: true,
            filtro: '',
            tmpAdaptaciones: [],
            edita: '',
            usuario: '',
            grupo_usuario: '',
            idasignatura: '',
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
    mounted() {
        let me = this;
        localStorage.removeItem('editarA');
        localStorage.removeItem('contenidoAD');
        me.idasignatura = localStorage.getItem('idasignatura');
        me.usuario = JSON.parse(localStorage.getItem('usuario'));
        me.grupo_usuario = me.usuario.id_group;
        me.getPropuestas();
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
    computed: {
        regresarA() {
            if (this.grupo_usuario == 16) return '/colegios/docente/libro/desgloselibro'
            if (this.grupo_usuario == 10) return '/director/institucion/docentes/contenidos/libro'
            return '/docente/desglose_curso'
        },
        filtradas() {
            const q = this.filtro.trim().toLowerCase()
            if (!q) return this.adaptaciones
            return this.adaptaciones.filter(a => [a.nombre, a.descripcion, a.nombreasignatura].join(' ').toLowerCase().indexOf(q) !== -1)
        },
    },
    methods: {
        unidadesDisponibles(tr) {
            let n = 0
            for (let i = 1; i <= 6; i++) { if (tr['unidad' + i] && tr['unidad' + i].length) n++ }
            return n
        },
        getPropuestas() {
            let me = this;
            me.$vs.loading()
            if (me.grupo_usuario == 1) { //todas las propuestas metodologicas, para los administradores
                this.$http.get(this.$server_url+'propuestas?admin=yes')
                // axios.get('https://foro.prolipadigital.com.ec/propuesta-metodologicas?_sort=updatedAt:DESC')
                    .then(res => {
                        me.$vs.loading.close()
                        me.cargando = false
                        let datos = res.data
                        for (let i = 0; i < datos.length; i++) {
                            //files
                            let fUnidad1   = []
                            let fUnidad2   = []
                            let fUnidad3   = []
                            let fUnidad4   = []
                            let fUnidad5   = []
                            let fUnidad6   = []
                            fUnidad1       =  datos[i].files.filter(p => p.unidad == 1)
                            fUnidad2       =  datos[i].files.filter(p => p.unidad == 2)
                            fUnidad3       =  datos[i].files.filter(p => p.unidad == 3)
                            fUnidad4       =  datos[i].files.filter(p => p.unidad == 4)
                            fUnidad5       =  datos[i].files.filter(p => p.unidad == 5)
                            fUnidad6       =  datos[i].files.filter(p => p.unidad == 6)
                            //guardar en arreglo    
                            me.adaptaciones.push({
                                "id": datos[i].id,
                                "idusuario": datos[i].idusuario,
                                "responsable": datos[i].responsable,
                                "grupo_usuario": datos[i].grupo_usuario,
                                "nombre": datos[i].nombre,
                                "descripcion": datos[i].descripcion,
                                "nombreasignatura": datos[i].nombreasignatura,
                                "asignatura_id": datos[i].asignatura_id,
                                "estado": datos[i].estado,
                                "created_at": datos[i].created_at,
                                "updated_at": datos[i].updated_at,
                                "unidad1": fUnidad1,
                                "unidad2": fUnidad2,
                                "unidad3": fUnidad3,
                                "unidad4": fUnidad4,
                                "unidad5": fUnidad5,
                                "unidad6": fUnidad6,
                               
                            })
                        }
                        console.log('rr',me.adaptaciones)
                    })
                    .catch(error => {
                        console.log(error)
                        me.$vs.loading.close()
                    })
            }
            if (me.grupo_usuario != 1) { //propuestas metodologicas ACTIVAS para los docentes
                this.$http.get(this.$server_url+'propuestas?docentes=yes')
                // axios.get('https://foro.prolipadigital.com.ec/propuesta-metodologicas?estado=true')
                    .then(res => {
                         let datos = res.data
                        for (let i = 0; i < datos.length; i++) {
                            //files
                            let fUnidad1   = []
                            let fUnidad2   = []
                            let fUnidad3   = []
                            let fUnidad4   = []
                            let fUnidad5   = []
                            let fUnidad6   = []
                            fUnidad1       =  datos[i].files.filter(p => p.unidad == 1)
                            fUnidad2       =  datos[i].files.filter(p => p.unidad == 2)
                            fUnidad3       =  datos[i].files.filter(p => p.unidad == 3)
                            fUnidad4       =  datos[i].files.filter(p => p.unidad == 4)
                            fUnidad5       =  datos[i].files.filter(p => p.unidad == 5)
                            fUnidad6       =  datos[i].files.filter(p => p.unidad == 6)
                            //guardar en arreglo    
                            me.tmpAdaptaciones.push({
                                "id": datos[i].id,
                                "idusuario": datos[i].idusuario,
                                "responsable": datos[i].responsable,
                                "grupo_usuario": datos[i].grupo_usuario,
                                "nombre": datos[i].nombre,
                                "descripcion": datos[i].descripcion,
                                "nombreasignatura": datos[i].nombreasignatura,
                                "asignatura_id": datos[i].asignatura_id,
                                "estado": datos[i].estado,
                                "created_at": datos[i].created_at,
                                "updated_at": datos[i].updated_at,
                                "unidad1": fUnidad1,
                                "unidad2": fUnidad2,
                                "unidad3": fUnidad3,
                                "unidad4": fUnidad4,
                                "unidad5": fUnidad5,
                                "unidad6": fUnidad6,
                               
                            })
                        }
                        // me.tmpAdaptaciones = res.data
                        for (let index = 0; index < me.tmpAdaptaciones.length; index++) {
                            if (me.tmpAdaptaciones[index].asignatura_id == me.idasignatura) {
                                me.adaptaciones.push(me.tmpAdaptaciones[index])
                            }
                        }
                        // console.log(me.tmpAdaptaciones, me.adaptaciones)
                        me.$vs.loading.close()
                        me.cargando = false

                    })
                    .catch(error => {
                        console.log(error)
                        me.$vs.loading.close()
                        me.cargando = false
                    })
            }
        },
        crearAdaptacion() {
            let me = this;
            localStorage.editarA = 1
            me.$router.push('/nuevapropuesta2')
        },
        editarAdaptacion(item) {
            let me = this;
            localStorage.editarA = 2;
            localStorage.contenidoAD = JSON.stringify(item);
            me.$router.push('/nuevapropuesta2')
        },
        verAdaptacion(item) {
            let me = this;
            localStorage.editarA = 2;
            localStorage.contenidoAD = JSON.stringify(item);
            if (me.grupo_usuario == 1) {
                me.$router.push('/verpropuestaAdmin2')
            }
            if (me.grupo_usuario == 6 || me.grupo_usuario == 9){
                me.$router.push('/verpropuesta2')
            }
            if (me.grupo_usuario == 16){
                me.$router.push('/colegios/verpropuesta2')
            }
            if (me.grupo_usuario == 10) {
                me.$router.push('/director/institucion/docentes/contenidos/libro/propuestas/ver2')
            }
        },
        openConfirmEliminar(item) {
            let me = this;
            me.eliminaAdap = item
            console.log('eliminar',item)
            me.$vs.dialog({
                type: 'confirm',
                color: 'danger',
                title: `Confirmar`,
                text: '¿Está seguro en eliminar este archivo?',
                acceptText: 'Aceptar',
                cancelText: 'Cancelar',
                accept: me.eliminarAdaptacion
            })
        },
        eliminarAdaptacion() {
            let me = this;
            //eliminar archivo
            if (me.eliminaAdap.unidad1[0] != undefined) {
                axios.get(this.$data_url+'api/propuesta/file/eliminar?id='+me.eliminaAdap.unidad1[0].id)
                // axios.delete("https://foro.prolipadigital.com.ec/upload/files/" + me.eliminaAdap.unidad1[0].id)
                    .then(function (res) {
                        me.$vs.notify({
                            text: 'Unidad 1, eliminada',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        })
                    })
                    .catch(function (error) {
                        console.log("No se elimina la unidad 1");
                    })
            }
            if (me.eliminaAdap.unidad2[0] != undefined) {
                axios.get(this.$data_url+'api/propuesta/file/eliminar?id='+me.eliminaAdap.unidad2[0].id)
                // axios.delete("https://foro.prolipadigital.com.ec/upload/files/" + me.eliminaAdap.unidad2[0].id)
                    .then(function (res) {
                        me.$vs.notify({
                            text: 'Unidad 2, eliminada',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        })
                    })
                    .catch(function (error) {
                        console.log("No se elimina la unidad 2");
                    })
            }
            if (me.eliminaAdap.unidad3[0] != undefined) {
                axios.get(this.$data_url+'api/propuesta/file/eliminar?id='+me.eliminaAdap.unidad3[0].id)
                // axios.delete("https://foro.prolipadigital.com.ec/upload/files/" + me.eliminaAdap.unidad3[0].id)
                    .then(function (res) {
                        me.$vs.notify({
                            text: 'Unidad 3, eliminada',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        })
                    })
                    .catch(function (error) {
                        console.log("No se elimina la unidad 3");
                    })
            }
            if (me.eliminaAdap.unidad4[0] != undefined) {
                axios.get(this.$data_url+'api/propuesta/file/eliminar?id='+me.eliminaAdap.unidad4[0].id)
                // axios.delete("https://foro.prolipadigital.com.ec/upload/files/" + me.eliminaAdap.unidad4[0].id)
                    .then(function (res) {
                        me.$vs.notify({
                            text: 'Unidad 4, eliminada',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        })
                    })
                    .catch(function (error) {
                        console.log("No se elimina la unidad 4");
                    })
            }
            if (me.eliminaAdap.unidad5[0] != undefined) {
                axios.get(this.$data_url+'api/propuesta/file/eliminar?id='+me.eliminaAdap.unidad5[0].id)
                // axios.delete("https://foro.prolipadigital.com.ec/upload/files/" + me.eliminaAdap.unidad5[0].id)
                    .then(function (res) {
                        me.$vs.notify({
                            text: 'Unidad 5, eliminada',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        })
                    })
                    .catch(function (error) {
                        console.log("No se elimina la unidad 5");
                    })
            }
            if (me.eliminaAdap.unidad6[0] != undefined) {
                axios.get(this.$data_url+'api/propuesta/file/eliminar?id='+me.eliminaAdap.unidad6[0].id)
                // axios.delete("https://foro.prolipadigital.com.ec/upload/files/" + me.eliminaAdap.unidad6[0].id)
                    .then(function (res) {
                        me.$vs.notify({
                            text: 'Unidad 6, eliminada',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        })
                    })
                    .catch(function (error) {
                        console.log("No se elimina la unidad 6");
                    })
            }
            me.adaptaciones =[]
            //eliminar adaptaciopn curricular
            axios.get(this.$data_url+'api/propuesta/file/eliminar?id='+me.eliminaAdap.id+'&eliminaPropuesta=yes')
            // axios.delete('https://foro.prolipadigital.com.ec/propuesta-metodologicas/' + me.eliminaAdap.id)
                .then(res => {
                    me.$vs.notify({
                        text: 'Propuesta metodológica eliminada correctamente',
                        color: 'success',
                        iconPack: 'feather',
                        icon: 'icon-check'
                    })
                    me.getPropuestas()
                })
                .catch(error => {
                    console.log(error)
                    me.$vs.notify({
                        text: 'No se eliminó la propuesta metodológica',
                        color: 'warning',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    })
                })
        },
    }
}
</script>

<style scoped>
/* Solo acomodo (flex/grid/espaciado); el aspecto lo ponen los componentes Vuexy */
.text-danger { font-size: 11px; }
.pm { max-width: 1100px; }
.pm-desc { margin: 2px 0 0; font-size: 0.875rem; opacity: 0.7; }
.pm-aviso { padding: 24px; text-align: center; font-size: 0.875rem; opacity: 0.7; }
.pm-vacio { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 16px; text-align: center; }
.pm-vacio-titulo { margin: 0; font-weight: 600; }
.pm-barra { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 16px; }
.pm-total { margin: 0; font-size: 0.9rem; opacity: 0.8; }
.pm-campo { width: 16rem; max-width: 100%; }
.pm-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
@media (max-width: 1024px) { .pm-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px) { .pm-grid { grid-template-columns: 1fr; } }
.pm-card { margin-bottom: 0; }
.pm-card >>> .vx-card__body { display: flex; flex-direction: column; gap: 10px; height: 100%; }
.pm-card { height: 100%; }
.pm-card-cab { display: flex; gap: 12px; align-items: flex-start; }
.pm-card-cab > .vs-avatar--con-img, .pm-card-cab > .con-vs-avatar { flex-shrink: 0; }
.pm-card-titulos { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; align-items: flex-start; }
.pm-card-titulo { margin: 0; font-size: 1rem; font-weight: 600; line-height: 1.3; word-break: break-word; }
.pm-card-desc { margin: 0; font-size: 0.85rem; line-height: 1.45; opacity: 0.8; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.pm-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; margin-top: auto; }
.pm-fecha { font-size: 0.75rem; opacity: 0.6; }
</style>
