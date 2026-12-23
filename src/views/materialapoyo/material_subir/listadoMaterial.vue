<template>
    <div>
        <template v-if="tipoAsignatura == 0">
        <vs-card>
            <small  v-if="usuario.id_group == 1" align="left">Ruta: /a_material_cargar</small>
            <div class="flex mb-4" v-if="tipoAsignatura == 0">
                <div class="w-1/5 p-2 bg-gray-400 text-center" >
                    <vs-button  v-if="CreateMaterial == false" color="primary" style="" icon="add"  type="filled" @click="CreateMaterial = true;title='Crear Material';tipo=0;MaterialSend=[];">
                        Crear Material
                    </vs-button>
                    <vs-button  v-else color="primary" style="" icon="reply"  type="filled" @click="CreateMaterial = false;cleanGarbage();">
                        Regresar
                    </vs-button>
                </div>
                <div class="w-4/5 p-2 bg-gray-500 text-center">
                    <vs-alert style="display:flex;justify-content:center;">
                        <p class="font-bold">{{ title }}</p>
                    </vs-alert>
                </div>
            </div>
        </vs-card>
        <vs-card v-if="CreateMaterial == false">
            <vs-table max-items="10" stripe search pagination :data="arregloMaterial">
                <template>
                    <div slot="header">
                        <vs-chip color="primary">Cantidad: {{ arregloMaterial.length }}</vs-chip>
                    </div>
                </template>
                <template slot="thead">
                    <vs-th>Libro</vs-th>
                    <vs-th>Material</vs-th>
                    <vs-th>Temas</vs-th>
                    <vs-th>Acciones</vs-th>
                </template>
                <template slot-scope="{data}">
                    <vs-tr :key="indextr" v-for="(tr, indextr) in data">
                        <vs-td>
                            <!-- {{tr}} -->
                            {{data[indextr].nombrelibro}}<br>       
                        </vs-td>
                        <vs-td>
                            <vs-chip color="primary" :href="{url: 'https://lusaxweb.github.io/vuesax/'}">{{data[indextr].nombre_material}}</vs-chip>
                            <!-- {{data[indextr].nombre_material}}--> <br> <br>
                            <small style="margin-left: 15px;">{{ tr.descripcion }}</small>
                        </vs-td>
                        <vs-td>
                            <vs-button color="success" type="line" @click="verTemas(tr)" icon="book" size="small">Ver temas</vs-button>
                        </vs-td>
                        <vs-td>
                            <div style="display: flex;">
                                <vx-tooltip text="Descargar" position="bottom" style="display: inline-block" color="success">
                                    <vs-button style="display: inline" class="m-1" @click="descargaArchivo(tr)" size="small" icon-pack="feather" icon="icon-arrow-down" color="success" type="border"></vs-button>
                                </vx-tooltip>
                                <vx-tooltip style="display: inline-block;"  text="Editar" position="top" color="primary">
                                    <vs-button  v-if="tipoAsignatura == '0'" radius color="primary" @click="openEdit(tr);" type="line" icon="edit">
                                    </vs-button>
                                </vx-tooltip> &nbsp;
                                <vx-tooltip style="display: inline-block;"  text="Eliminar" position="top" color="primary">
                                    <vs-button  v-if="tipoAsignatura == '0'" radius color="danger" @click="openConfirm(tr)" type="line" icon="close">
                                    </vs-button>
                                </vx-tooltip> &nbsp;
                                <vx-tooltip style="display: inline-block;" text="Asignar cursos" position="top" color="warning">
                                    <vs-button  v-if="tipoAsignatura != '0'" size="large" radius icon-pack="feather" icon="icon-folder" @click="verTipoModal = true; archivos=true; data_material = tr; getCursosDocente();nombrematerial=tr.nombre_archivo" color="warning" type="line"></vs-button>
                                </vx-tooltip>   
                            </div>
                        </vs-td> 
                    </vs-tr>
                </template>
            </vs-table>
        </vs-card>
        <vs-card v-if="CreateMaterial == true">
            <crearMaterialVue :tipo="tipo" @listado="changeListado" :MaterialSend="MaterialSend"/>
        </vs-card>
        </template>
        <!--DOCENTE: archivos para descargar-->
        <div v-else class="mf">
            <div v-if="cargando" class="mf-aviso">Cargando archivos…</div>
            <vx-card v-else-if="!arregloMaterial.length">
                <div class="mf-vacio">
                    <feather-icon icon="FileTextIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="{ background: 'rgba(var(--vs-primary),.15)' }" />
                    <p class="mf-vacio-titulo">Todavía no hay archivos para este libro</p>
                    <p class="mf-desc">Cuando se agreguen podrás descargarlos o asignarlos a tus cursos.</p>
                </div>
            </vx-card>
            <template v-else>
                <div v-if="arregloMaterial.length > 4" class="mf-buscador">
                    <vs-input v-model="busqueda" class="w-full" icon-pack="feather" icon="icon-search" placeholder="Buscar archivo" aria-label="Buscar archivo" autocomplete="off" />
                </div>
                <vx-card v-if="!archivosFiltrados.length">
                    <div class="mf-vacio">
                        <feather-icon icon="SearchIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="{ background: 'rgba(var(--vs-primary),.15)' }" />
                        <p class="mf-vacio-titulo">No encontramos archivos con «{{ busqueda }}»</p>
                        <p class="mf-desc">Prueba con otra palabra.</p>
                    </div>
                </vx-card>
                <ul v-else class="mf-grid">
                    <li v-for="(tr, indextr) in archivosFiltrados" :key="(tr.id || '') + '-' + indextr" class="mf-item">
                        <vx-card class="mf-card">
                            <div class="mf-card-cab">
                                <vs-avatar color="primary" icon-pack="feather" icon="icon-file-text" />
                                <div class="mf-card-textos">
                                    <h3 class="mf-nombre">{{ tr.nombre_material }}</h3>
                                    <p class="mf-libro">{{ tr.nombrelibro }}</p>
                                </div>
                            </div>
                            <p v-if="tr.descripcion" class="mf-detalle">{{ tr.descripcion }}</p>
                            <div class="mf-temas">
                                <vs-button size="small" color="primary" type="flat" icon-pack="feather" icon="icon-list" @click="verTemas(tr)">Ver temas</vs-button>
                            </div>
                            <div class="mf-acciones">
                                <vs-button color="primary" type="filled" icon-pack="feather" icon="icon-download" @click="descargaArchivo(tr)">Descargar</vs-button>
                                <vs-button color="primary" type="border" icon-pack="feather" icon="icon-folder" @click="verTipoModal = true; archivos=true; data_material = tr; getCursosDocente();nombrematerial=tr.nombre_archivo">Asignar a un curso</vs-button>
                            </div>
                        </vx-card>
                    </li>
                </ul>
            </template>
        </div>
        <!--MODALES-->
        <!--MODAL PARA VER LOS TEMAS-->
        <vs-popup class="holamundo"  title="Temas" :active.sync="popupTemas">
        <template v-if="tipoAsignatura == 0">
        <!--Unidad 1-->
            <div class="bg-gray-200 p-4" v-for="(item,index) in unidades.unidad1Temas" :key="index">
                <vs-divider>Unidad 1</vs-divider>
                <div style="display:flex;flex-wrap:wrap">
                    <div style="width:49%;" class="p-1" v-for="(tr,i) in item.temas" :key="i">
                        <vs-chip>{{ tr.nombre_tema }}</vs-chip>
                    </div>
                </div>
            </div>
        <!--Unidad 2-->
            <div class="bg-gray-200 p-4" v-for="(item,index) in unidades.unidad2Temas" :key="index">
                <vs-divider>Unidad 2</vs-divider>
                <div style="display:flex;flex-wrap:wrap">
                    <div style="width:49%;" class="p-1" v-for="(tr,i) in item.temas" :key="i">
                        <vs-chip>{{ tr.nombre_tema }}</vs-chip>
                    </div>
                </div>
            </div>
         <!--Unidad 3-->
            <div class="bg-gray-200 p-4" v-for="(item,index) in unidades.unidad3Temas" :key="index">
                <vs-divider>Unidad 3</vs-divider>
                <div style="display:flex;flex-wrap:wrap">
                    <div style="width:49%;" class="p-1" v-for="(tr,i) in item.temas" :key="i">
                        <vs-chip>{{ tr.nombre_tema }}</vs-chip>
                    </div>
                </div>
            </div>
        <!--Unidad 4-->
            <div class="bg-gray-200 p-4" v-for="(item,index) in unidades.unidad4Temas" :key="index">
                <vs-divider>Unidad 4</vs-divider>
                <div style="display:flex;flex-wrap:wrap">
                    <div style="width:49%;" class="p-1" v-for="(tr,i) in item.temas" :key="i">
                        <vs-chip>{{ tr.nombre_tema }}</vs-chip>
                    </div>
                </div>
            </div>
        <!--Unidad 5-->
            <div class="bg-gray-200 p-4" v-for="(item,index) in unidades.unidad5Temas" :key="index">
                <vs-divider>Unidad 5</vs-divider>
                <div style="display:flex;flex-wrap:wrap">
                    <div style="width:49%;" class="p-1" v-for="(tr,i) in item.temas" :key="i">
                        <vs-chip>{{ tr.nombre_tema }}</vs-chip>
                    </div>
                </div>
            </div>
        <!--Unidad 6-->
            <div class="bg-gray-200 p-4" v-for="(item,index) in unidades.unidad6Temas" :key="index">
                <vs-divider>Unidad 6</vs-divider>
                <div style="display:flex;flex-wrap:wrap">
                    <div style="width:49%;" class="p-1" v-for="(tr,i) in item.temas" :key="i">
                        <vs-chip>{{ tr.nombre_tema }}</vs-chip>
                    </div>
                </div>
            </div>
        </template>
        <template v-else>
            <div v-if="popupTemas">
                <vs-alert v-if="!unidadesConTemas.length" active="true" color="primary" icon-pack="feather" icon="icon-info">Este archivo no tiene temas asignados.</vs-alert>
                <vs-list v-for="g in unidadesConTemas" :key="g.unidad">
                    <vs-list-header :title="'Unidad ' + g.unidad" color="primary"></vs-list-header>
                    <vs-list-item v-for="(t, i) in g.temas" :key="i" :title="t.nombre_tema"></vs-list-item>
                </vs-list>
            </div>
        </template>
        </vs-popup>
        <!--FIN MODAL PARA VER LOS TEMAS-->  
        <!--MODAL PARA ASIGNAR A UN CURSO-->
        <vs-popup title="Asignar archivo a un curso" :active.sync="modalCursosArchivos">
            <div v-if="modalCursosArchivos">
                <p v-if="nombrematerial" class="mf-pop-guia">Elige el curso al que quieres asignar «{{ nombrematerial }}».</p>
                <vs-alert v-if="!cursosDocente.length" active="true" color="warning" icon-pack="feather" icon="icon-alert-triangle">No tienes cursos creados para este libro.</vs-alert>
                <vs-list v-else>
                    <vs-list-item v-for="(item,$index) in cursosDocente" :key="$index" :title="item.nombre" :subtitle="item.codigo">
                        <template slot="avatar"><vs-avatar color="primary" icon-pack="feather" icon="icon-folder" /></template>
                        <vs-button v-if="verTipoModal===true" size="small" color="primary" type="filled" @click="asignarCursoArchivo(item)">Asignar</vs-button>
                    </vs-list-item>
                </vs-list>
            </div>
        </vs-popup>
    </div>
</template>
<script>
import historicoMixin from "@/mixins/historicomix";
import axios from 'axios'
import crearMaterialVue from './components/crearMaterial.vue'
export default {
    mixins: [historicoMixin],
    data() {
        return{
            usuario:[],
            id:0,
            cargando: true,
            busqueda: '',
            CreateMaterial:false,
            title:"Listado de material",
            popupTemas:false,
            arregloMaterial:[],
            unidades:{
                unidad1Temas:[],
                unidad2Temas:[],
                unidad3Temas:[],
                unidad4Temas:[],
                unidad5Temas:[],
                unidad6Temas:[],
            },
            tipo:0,
            MaterialSend:[],
            //VARIABLES PARA ASIGNAR CURSOS
            verTipoModal: false,
            data_material: [],
            archivos:false,
            nombrematerial:'',
            modalCursosArchivos:false,
            modalCursosEnvioLink:false,
            cursosDocente:[],
            //FIN VARIABLES PARA ASIGNAR CURSOS
        }
    },
    components:{
        crearMaterialVue,
    },
    props:{
        tipoAsignatura:{
            type:String,
            default:"0",
        },
        asignatura:{
            type:String,
            default:"0",
        },
        asignaturaName:{
            type:String,
            default:"",
        }
    },
    // vs-popup se mueve a <body>: al salir de la pantalla se quita para que no quede abierto sobre la siguiente
    beforeDestroy(){
        this.$children.forEach(c => { if (c.$options.name === 'VsPopup' && c.$el && c.$el.parentNode) c.$el.parentNode.removeChild(c.$el) })
    },
    computed:{
        archivosFiltrados(){
            const q = this.busqueda.trim().toLowerCase()
            if(!q) return this.arregloMaterial
            return this.arregloMaterial.filter(a => ((a.nombre_material || '') + ' ' + (a.nombrelibro || '') + ' ' + (a.descripcion || '')).toLowerCase().indexOf(q) !== -1)
        },
        // Temas del archivo agrupados por unidad (para la ventana «Ver temas»)
        unidadesConTemas(){
            const grupos = []
            for(let n = 1; n <= 6; n++){
                const temas = []
                ;(this.unidades['unidad' + n + 'Temas'] || []).forEach(u => { (u.temas || []).forEach(x => temas.push(x)) })
                if(temas.length) grupos.push({ unidad: n, temas })
            }
            return grupos
        },
    },
    methods:{
        descargaArchivo(item){
            let me = this;
            if(me.usuario.id_group ==4 || me.usuario.id_group ==6){
                //HISTORICO
                let asignatura_id = item.idasignatura
                let idusuario     = me.usuario.idusuario
                let url           = "material_subir"
                let actividad     = item.nombre_material
                let periodo_id    = localStorage.periodo_id
                this.$http.get(this.$server_url+'conteoActividad?asignatura_id='+asignatura_id+'&idusuario='+idusuario+'&url='+url+'&actividad='+actividad+'&periodo_id='+periodo_id+'&pagina=0&tipo=2')
                    .then(function (res) {
                    })
                    .catch(function (error) {
                        console.log(error + ' error');
                    })
                //FIN HISTORICO
            }
            let url2 = this.$data_url+'archivos/material_subir/'+item.url
            window.open(url2)
        },
        changeListado(e){
           let me = this;
           me.CreateMaterial = e
           me.getMaterial();
        },
        getMaterial(){       
            let me = this;
            me.$vs.loading()
            this.$http.get(this.$server_url+'getMaterialSubir')
            .then(res => {
                me.$vs.loading.close()
                me.cargando = false
                if(me.tipoAsignatura == 0){
                    me.arregloMaterial = res.data
                }else{
                    me.arregloMaterial = res.data.filter(p => p.idasignatura == me.asignatura)
                }
               
            })
            .catch(function(e){
                 me.$vs.loading.close()
                 me.cargando = false
            })
        },
        verTemas(tr){
            let me = this;
            me.limpiar()
            me.$vs.loading()
            this.$http.get(this.$server_url+'material/subir/temas/'+tr.id)
            .then(res => {
                me.$vs.loading.close()
                let datos                = res.data
                //unidad1
                let unidad1Temas         = datos.filter(p => p.unidad == 1)
                for(let i =0; i<unidad1Temas.length; i++){
                    me.unidades.unidad1Temas.push({
                        "id":       unidad1Temas[i].id,
                        "unidad":   unidad1Temas[i].unidad,
                        "temas":    JSON.parse(unidad1Temas[i].temas)
                    })
                }
                //unidad2  
                let unidad2Temas         = datos.filter(p => p.unidad == 2)
                for(let i =0; i<unidad2Temas.length; i++){
                    me.unidades.unidad2Temas.push({
                        "id":       unidad2Temas[i].id,
                        "unidad":   unidad2Temas[i].unidad,
                        "temas":    JSON.parse(unidad2Temas[i].temas)
                    })
                } 
                //unidad3  
                let unidad3Temas         = datos.filter(p => p.unidad == 3)
                for(let i =0; i<unidad3Temas.length; i++){
                    me.unidades.unidad3Temas.push({
                        "id":       unidad3Temas[i].id,
                        "unidad":   unidad3Temas[i].unidad,
                        "temas":    JSON.parse(unidad3Temas[i].temas)
                    })
                } 
                //unidad4  
                let unidad4Temas         = datos.filter(p => p.unidad == 4)
                for(let i =0; i<unidad4Temas.length; i++){
                    me.unidades.unidad4Temas.push({
                        "id":       unidad4Temas[i].id,
                        "unidad":   unidad4Temas[i].unidad,
                        "temas":    JSON.parse(unidad4Temas[i].temas)
                    })
                } 
                //unidad5 
                let unidad5Temas         = datos.filter(p => p.unidad == 5)
                for(let i =0; i<unidad5Temas.length; i++){
                    me.unidades.unidad5Temas.push({
                        "id":       unidad5Temas[i].id,
                        "unidad":   unidad5Temas[i].unidad,
                        "temas":    JSON.parse(unidad5Temas[i].temas)
                    })
                } 
                //unidad6 
                let unidad6Temas         = datos.filter(p => p.unidad == 6)
                for(let i =0; i<unidad6Temas.length; i++){
                    me.unidades.unidad6Temas.push({
                        "id":       unidad6Temas[i].id,
                        "unidad":   unidad6Temas[i].unidad,
                        "temas":    JSON.parse(unidad6Temas[i].temas)
                    })
                } 
                me.popupTemas            = true 
            })
            .catch(function(e){
                 me.$vs.loading.close()
            })
        },
        openEdit(tr){
            let me              = this;
            me.CreateMaterial   = true;
            me.title            ='Editar Material'
            me.tipo             = 1
            me.MaterialSend     = tr
        },
        openConfirm(tr){
            let me = this;
            me.id = tr.id
            this.$vs.dialog({
                type:'confirm',
                color: 'danger',
                title: `Confirmar`,
                text: '¿Seguro que quieres eliminar este material de apoyo?',
                accept:this.eliminarMaterial
            })
        },
        eliminarMaterial(){
            let me = this;
            let formData = new FormData();
            formData.append('id',  me.id)
            me.$vs.loading()
            axios.post(this.$data_url + 'api/eliminar/material/subir', formData)
                .then(function (response) {
                    me.$vs.loading.close()
                    me.$vs.notify({
                        text: 'Se elimino correctamente',
                        color: 'primary',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    })
                    me.id = 0
                    me.getMaterial()
                //    me.$emit('file',response.data)
                })
                .catch(function (error) {
                    me.$vs.loading.close()
                })
         
        },
        getCursosDocente() {
            let me = this
            let formData = new FormData();
            formData.append('id_usuario', me.usuario.idusuario);
            formData.append('id_asignatura', me.asignatura);
            formData.append('periodo_id',localStorage.periodo_id)
            this.$http.post(this.$server_url+'curso_libro_docente', formData)
                .then(function (res) {
                    me.cursosDocente = res.data
                    if(me.archivos){
                        me.modalCursosArchivos = true
                    }else{
                         me.modalCursosEnvioLink = true
                    }   
                  
                })
                .catch(function (error) {})
        },
            //para asignar el curso con el archivo
            asignarCursoArchivo(item){
                let me = this;
                if (me.usuario.id_group == 10) {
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
            formData.append('id_archivo', me.data_material.id);
            this.$http.post(this.$server_url+'asignar_cursos_archivos', formData)
                .then(function (res) {
                    me.getCursosDocente()
                    me.$vs.notify({
                        text: res.data.message,
                        color: 'primary',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    })
                    if(res.data.status == 1){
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
                            'recurso_accion': 'asignar',
                            'recurso_tipo': 'material',
                            'recurso_nombre': 'archivo: '+me.nombrematerial,
                            'recurso_detalle': 'asignar archivo al curso '+item.codigo,
                        }
                        me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
                    }
                })
                .catch(function (error) {})
        },
        limpiar(){
            let me = this;
            me.unidades.unidad1Temas   = []
            me.unidades.unidad1Temas   = []
            me.unidades.unidad2Temas   = []
            me.unidades.unidad3Temas   = []
            me.unidades.unidad4Temas   = []
            me.unidades.unidad5Temas   = []
            me.unidades.unidad6Temas   = []
        },
        cleanGarbage(){
            this.$http.get(this.$server_url+'cargarmaterial?limpiar=yes')
            .then(res => {
                this.getMaterial()
            })
            .catch(function(e){
            })
        }
    },
    created(){
        let me = this;
        me.usuario = JSON.parse(localStorage.getItem("usuario"))
        me.getMaterial();
    },
}
</script>

<style scoped>
/* Solo acomodo (flex/grid/espaciado); el aspecto lo ponen los componentes Vuexy */
.mf { max-width: 1100px; }
.mf-desc { margin: 2px 0 0; font-size: 0.875rem; opacity: 0.7; }
.mf-aviso { padding: 24px; text-align: center; font-size: 0.875rem; opacity: 0.7; }
.mf-vacio { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 16px; text-align: center; }
.mf-vacio-titulo { margin: 0; font-weight: 600; }
.mf-buscador { max-width: 360px; margin-bottom: 16px; }
.mf-grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr; gap: 16px; }
.mf-item { display: flex; }
.mf-card { width: 100%; margin-bottom: 0; }
.mf-card >>> .vx-card__body { display: flex; flex-direction: column; gap: 12px; height: 100%; }
.mf-card-cab { display: flex; align-items: flex-start; gap: 12px; }
.mf-card-textos { flex: 1; min-width: 0; }
.mf-nombre { margin: 0; font-size: 0.98rem; font-weight: 600; line-height: 1.3; }
.mf-libro { margin: 2px 0 0; font-size: 0.8rem; opacity: 0.7; }
.mf-detalle { margin: 0; font-size: 0.85rem; line-height: 1.4; opacity: 0.8; }
.mf-temas { align-self: flex-start; }
.mf-acciones { display: flex; flex-wrap: wrap; gap: 8px; margin-top: auto; }
.mf-pop-guia { margin: 0 0 12px; font-size: 0.9rem; opacity: 0.8; }
@media (min-width: 640px) { .mf-grid { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1024px) { .mf-grid { grid-template-columns: repeat(3, 1fr); } }
</style>
