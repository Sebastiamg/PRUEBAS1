<template>
<div>
<div v-if="grupo_usuario == 1" class="vx-col md:w-full w-full mb-base">
    <vx-card>
        <!-- <vs-button v-if="grupo_usuario==6" @click="$router.go(-1);" color="dark" type="border">Volver</vs-button> &nbsp; -->
        <vs-button v-if="grupo_usuario==1" class="m-1" @click="crearAdaptacion()" color="success">Agregar</vs-button>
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
                        <vx-tooltip v-if="grupo_usuario == 1" style="display: inline-block;" text="editar contenido" position="top" color="success">
                            <vs-button @click="editarAdaptacion(data[indextr])" size="small" radius icon-pack="feather" icon="icon-edit" color="success" type="gradient"></vs-button>
                        </vx-tooltip>
                        <div v-if="usuario.id_group == 16">
                            <vx-tooltip v-if="propuesta.ver == '1'" style="display: inline-block;" text="ver contenido" position="top" color="primary">
                                <vs-button @click="verAdaptacion(data[indextr])" size="small" radius icon-pack="feather" icon="icon-eye" color="primary" type="gradient"></vs-button>
                            </vx-tooltip>   
                        </div>
                        <div v-else>
                            <vx-tooltip style="display: inline-block;" text="ver contenido" position="top" color="primary">
                                <vs-button @click="verAdaptacion(data[indextr])" size="small" radius icon-pack="feather" icon="icon-eye" color="primary" type="gradient"></vs-button>
                            </vx-tooltip>        
                        </div>
                        <vx-tooltip v-if="grupo_usuario == 1" style="display: inline-block;" text="eliminar contenido" position="top" color="danger">
                            <vs-button @click="openConfirmEliminar(data[indextr])" size="small" radius icon-pack="feather" icon="icon-trash" color="danger" type="gradient"></vs-button>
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
        <div v-else-if="!adaptaciones.length" class="pm-vacio">
            <span class="pm-vacio-icono"><feather-icon icon="FileTextIcon" svgClasses="w-6 h-6" /></span>
            <p class="pm-vacio-titulo">Aún no hay propuestas para esta asignatura</p>
            <p class="pm-desc">Cuando se publique una propuesta metodológica la verás aquí.</p>
        </div>
        <template v-else>
            <div class="pm-barra">
                <p class="pm-total"><b>{{ filtradas.length }}</b> {{ filtradas.length == 1 ? 'propuesta' : 'propuestas' }}</p>
                <div v-if="adaptaciones.length > 3" class="pm-campo">
                    <feather-icon icon="SearchIcon" svgClasses="w-4 h-4" class="pm-lupa" />
                    <input v-model="filtro" class="pm-input" type="text" placeholder="Buscar propuesta" aria-label="Buscar propuesta" autocomplete="off">
                </div>
            </div>

            <div v-if="!filtradas.length" class="pm-vacio">
                <span class="pm-vacio-icono"><feather-icon icon="SearchIcon" svgClasses="w-6 h-6" /></span>
                <p class="pm-vacio-titulo">No encontramos propuestas con «{{ filtro }}»</p>
                <p class="pm-desc">Prueba con otra palabra.</p>
            </div>
            <div v-else class="pm-grid">
                <article v-for="tr in filtradas" :key="tr.id" class="pm-card">
                    <div class="pm-card-cab">
                        <span class="pm-card-icono"><feather-icon icon="FileTextIcon" svgClasses="w-5 h-5" /></span>
                        <div class="pm-card-titulos">
                            <h3 class="pm-card-titulo">{{ tr.nombre }}</h3>
                            <span v-if="tr.nombreasignatura" class="pm-asig">{{ tr.nombreasignatura }}</span>
                        </div>
                    </div>
                    <p v-if="tr.descripcion" class="pm-card-desc">{{ tr.descripcion }}</p>
                    <div class="pm-meta">
                        <span class="pm-chip" :class="{ 'pm-chip-ok': unidadesDisponibles(tr) > 0 }">{{ unidadesDisponibles(tr) }} de 6 unidades</span>
                        <span v-if="tr.updated_at" class="pm-fecha">Actualizada: {{ tr.updated_at | fecha }}</span>
                    </div>
                    <div class="pm-card-pie">
                        <button v-if="usuario.id_group != 16 || propuesta.ver == '1'" type="button" class="pm-boton" @click="verAdaptacion(tr)">
                            <feather-icon icon="EyeIcon" svgClasses="w-4 h-4" /> Ver propuesta
                        </button>
                        <span v-else class="pm-fecha">Consulta no disponible en tu plan</span>
                    </div>
                </article>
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

<style lang="css">
.text-danger {
    font-size: 11px;
}
</style>

<style scoped>
.pm{ max-width: 1100px; }
.pm-desc{ margin: 2px 0 0; font-size: 0.875rem; color: #64748b; }
.pm-aviso{ padding: 24px; text-align: center; font-size: 0.875rem; color: #64748b; }
.pm-vacio{ display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 32px 16px; text-align: center; border: 1px dashed #cbd5e1; border-radius: 16px; background: #fff; }
.pm-vacio-icono{ display: grid; place-items: center; width: 48px; height: 48px; border-radius: 999px; background: #f0f9ff; color: #0284c7; }
.pm-vacio-titulo{ margin: 0; font-weight: 600; color: #334155; }
.pm-barra{ display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 16px; }
.pm-total{ margin: 0; font-size: 0.9rem; color: #64748b; }
.pm-total b{ color: #0f172a; }
.pm-campo{ position: relative; width: 16rem; max-width: 100%; }
.pm-campo .pm-lupa{ position: absolute !important; left: 12px; top: 50%; transform: translateY(-50%); display: flex; color: #94a3b8; pointer-events: none; }
.pm-input{ width: 100%; height: 38px; padding: 8px 12px 8px 34px; font-family: inherit; font-size: 0.9rem; color: #0f172a; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; outline: none; }
.pm-input:focus{ border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.pm-grid{ display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
@media (max-width: 1024px){ .pm-grid{ grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px){ .pm-grid{ grid-template-columns: 1fr; } }
.pm-card{ display: flex; flex-direction: column; gap: 10px; padding: 16px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease; }
.pm-card:hover{ transform: translateY(-2px); border-color: #bae6fd; box-shadow: 0 6px 16px rgba(15, 23, 42, 0.08); }
.pm-card-cab{ display: flex; gap: 12px; align-items: flex-start; }
.pm-card-icono{ flex-shrink: 0; display: grid; place-items: center; width: 40px; height: 40px; border-radius: 10px; color: #0369a1; background: #f0f9ff; }
.pm-card-titulos{ min-width: 0; display: flex; flex-direction: column; gap: 4px; align-items: flex-start; }
.pm-card-titulo{ margin: 0; font-size: 1rem; font-weight: 600; line-height: 1.3; color: #0f172a; word-break: break-word; }
.pm-asig{ padding: 1px 8px; font-size: 0.72rem; font-weight: 600; color: #0369a1; background: #f0f9ff; border-radius: 999px; }
.pm-card-desc{ margin: 0; font-size: 0.85rem; line-height: 1.45; color: #475569; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.pm-meta{ display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; margin-top: auto; }
.pm-chip{ padding: 2px 10px; font-size: 0.75rem; font-weight: 600; color: #64748b; background: #f1f5f9; border-radius: 999px; }
.pm-chip-ok{ color: #047857; background: #ecfdf5; }
.pm-fecha{ font-size: 0.75rem; color: #94a3b8; }
.pm-card-pie{ padding-top: 10px; border-top: 1px solid #eef2f7; }
.pm-boton{ display: inline-flex; align-items: center; justify-content: center; gap: 6px; width: 100%; height: 38px; padding: 0 16px; font-size: 0.875rem; font-weight: 600; color: #fff; background: #0284c7; border: 0; border-radius: 10px; cursor: pointer; transition: background 0.15s ease; }
.pm-boton:hover{ background: #0369a1; }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .pm-desc { color: #c2c6dc; }
body.theme-dark .pm-aviso { color: #c2c6dc; }
body.theme-dark .pm-vacio { border: 1px dashed #414561; background: #171e49; }
body.theme-dark .pm-vacio-icono { background: hsla(204,100%,60%,.16); color: hsl(200,75%,74%); }
body.theme-dark .pm-vacio-titulo { color: #ebeefd; }
body.theme-dark .pm-total { color: #c2c6dc; }
body.theme-dark .pm-total b { color: #ebeefd; }
body.theme-dark .pm-campo .pm-lupa { color: #9aa3c7; }
body.theme-dark .pm-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .pm-card { background: #171e49; border: 1px solid #414561; }
body.theme-dark .pm-card:hover { border-color: hsla(201,70%,60%,.45); }
body.theme-dark .pm-card-icono { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); }
body.theme-dark .pm-card-titulo { color: #ebeefd; }
body.theme-dark .pm-asig { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); }
body.theme-dark .pm-card-desc { color: #c2c6dc; }
body.theme-dark .pm-chip { color: #c2c6dc; background: #222a5c; }
body.theme-dark .pm-chip-ok { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); }
body.theme-dark .pm-fecha { color: #9aa3c7; }
body.theme-dark .pm-card-pie { border-top: 1px solid #414561; }
/* ==== fin modo oscuro ==== */
</style>
