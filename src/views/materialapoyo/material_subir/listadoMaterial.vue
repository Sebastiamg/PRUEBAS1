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
                    <vs-button  v-else color="success" style="" icon="reply"  type="filled" @click="CreateMaterial = false;cleanGarbage();">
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
            <div v-else-if="!arregloMaterial.length" class="mf-vacio">
                <span class="mf-vacio-icono"><feather-icon icon="FileTextIcon" svgClasses="w-6 h-6" /></span>
                <p class="mf-vacio-titulo">Todavía no hay archivos para este libro</p>
                <p class="mf-desc">Cuando se agreguen podrás descargarlos o asignarlos a tus cursos.</p>
            </div>
            <template v-else>
                <div v-if="arregloMaterial.length > 4" class="mf-buscador">
                    <feather-icon icon="SearchIcon" svgClasses="w-4 h-4" class="mf-lupa" />
                    <input v-model="busqueda" class="mf-input" type="text" placeholder="Buscar archivo" aria-label="Buscar archivo" autocomplete="off">
                </div>
                <div v-if="!archivosFiltrados.length" class="mf-vacio">
                    <span class="mf-vacio-icono"><feather-icon icon="SearchIcon" svgClasses="w-6 h-6" /></span>
                    <p class="mf-vacio-titulo">No encontramos archivos con «{{ busqueda }}»</p>
                    <p class="mf-desc">Prueba con otra palabra.</p>
                </div>
                <ul v-else class="mf-grid">
                    <li v-for="(tr, indextr) in archivosFiltrados" :key="(tr.id || '') + '-' + indextr">
                        <article class="mf-card">
                            <div class="mf-card-cab">
                                <span class="mf-card-icono"><feather-icon icon="FileTextIcon" svgClasses="w-5 h-5" /></span>
                                <div class="mf-card-textos">
                                    <h3 class="mf-nombre">{{ tr.nombre_material }}</h3>
                                    <p class="mf-libro">{{ tr.nombrelibro }}</p>
                                </div>
                            </div>
                            <p v-if="tr.descripcion" class="mf-detalle">{{ tr.descripcion }}</p>
                            <button type="button" class="mf-temas" @click="verTemas(tr)">
                                <feather-icon icon="ListIcon" svgClasses="w-4 h-4" /> Ver temas
                            </button>
                            <div class="mf-acciones">
                                <button type="button" class="mf-btn" @click="descargaArchivo(tr)">
                                    <feather-icon icon="DownloadIcon" svgClasses="w-4 h-4" /> Descargar
                                </button>
                                <button type="button" class="mf-btn-sec" @click="verTipoModal = true; archivos=true; data_material = tr; getCursosDocente();nombrematerial=tr.nombre_archivo">
                                    <feather-icon icon="FolderIcon" svgClasses="w-4 h-4" /> Asignar a un curso
                                </button>
                            </div>
                        </article>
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
            <div v-if="!unidadesConTemas.length" class="mf-pop-vacio">Este archivo no tiene temas asignados.</div>
            <div v-for="g in unidadesConTemas" :key="g.unidad" class="mf-unidad">
                <h4 class="mf-unidad-t">Unidad {{ g.unidad }}</h4>
                <ul class="mf-unidad-lista">
                    <li v-for="(t, i) in g.temas" :key="i">{{ t.nombre_tema }}</li>
                </ul>
            </div>
        </template>
        </vs-popup>
        <!--FIN MODAL PARA VER LOS TEMAS-->  
        <!--MODAL PARA ASIGNAR A UN CURSO-->
        <vs-popup title="Asignar archivo a un curso" :active.sync="modalCursosArchivos">
            <p v-if="nombrematerial" class="mf-pop-guia">Elige el curso al que quieres asignar «{{ nombrematerial }}».</p>
            <div v-if="!cursosDocente.length" class="mf-pop-vacio">No tienes cursos creados para este libro.</div>
            <ul v-else class="mf-cursos">
                <li v-for="(item,$index) in cursosDocente" :key="$index" class="mf-curso">
                    <span class="mf-curso-icono"><feather-icon icon="FolderIcon" svgClasses="w-5 h-5" /></span>
                    <span class="mf-curso-txt"><b>{{ item.nombre }}</b><small>{{ item.codigo }}</small></span>
                    <button v-if="verTipoModal===true" type="button" class="mf-btn mf-btn-mini" @click="asignarCursoArchivo(item)">Asignar</button>
                </li>
            </ul>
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
                text: 'Estas seguro de eliminar este material de apoyo?',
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
.mf{ max-width: 1100px; }
.mf-desc{ margin: 2px 0 0; font-size: 0.875rem; color: #64748b; }
.mf-tabs{ display: flex; gap: 4px; margin-bottom: 20px; overflow-x: auto; border-bottom: 1px solid #e2e8f0; scrollbar-width: none; }
.mf-tabs::-webkit-scrollbar{ display: none; }
.mf-tab{ display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; margin-bottom: -1px; padding: 10px 16px; font-size: 0.9rem; font-weight: 500; color: #64748b; background: none; border: 0; border-bottom: 2px solid transparent; cursor: pointer; transition: color 0.15s ease, border-color 0.15s ease; }
.mf-tab:hover{ color: #0f172a; }
.mf-tab-activa{ color: #0369a1; border-bottom-color: #0284c7; font-weight: 600; }
.mf-cuenta{ padding: 0 7px; font-size: 0.72rem; font-weight: 600; line-height: 1.4rem; color: #475569; background: #f1f5f9; border-radius: 999px; }
.mf-tab-activa .mf-cuenta{ color: #0369a1; background: #e0f2fe; }
.mf-aviso{ padding: 24px; text-align: center; font-size: 0.875rem; color: #64748b; }
.mf-vacio{ display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 32px 16px; text-align: center; border: 1px dashed #cbd5e1; border-radius: 16px; background: #fff; }
.mf-vacio-icono{ display: grid; place-items: center; width: 48px; height: 48px; border-radius: 999px; background: #f1f5f9; color: #94a3b8; }
.mf-vacio-titulo{ margin: 0; font-weight: 600; color: #334155; }
.mf-buscador{ position: relative; max-width: 360px; margin-bottom: 16px; }
.mf-buscador .mf-lupa{ position: absolute !important; left: 12px; top: 50%; transform: translateY(-50%); display: flex; color: #94a3b8; pointer-events: none; }
.mf-input{ width: 100%; height: 40px; padding: 9px 12px 9px 34px; font-family: inherit; font-size: 0.9rem; color: #0f172a; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; outline: none; }
.mf-input:focus{ border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.mf-grid{ list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr; gap: 16px; }
.mf-card{ display: flex; flex-direction: column; gap: 12px; height: 100%; padding: 16px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease; }
.mf-card:hover{ transform: translateY(-2px); border-color: #7dd3fc; box-shadow: 0 6px 18px rgba(15, 23, 42, 0.1); }
.mf-card-cab{ display: flex; align-items: flex-start; gap: 12px; }
.mf-card-icono{ flex-shrink: 0; display: grid; place-items: center; width: 42px; height: 42px; border-radius: 12px; color: #047857; background: #ecfdf5; }
.mf-card-textos{ flex: 1; min-width: 0; }
.mf-nombre{ margin: 0; font-size: 0.98rem; font-weight: 600; line-height: 1.3; color: #0f172a; }
.mf-libro{ margin: 2px 0 0; font-size: 0.8rem; color: #64748b; }
.mf-detalle{ margin: 0; font-size: 0.85rem; line-height: 1.4; color: #475569; }
.mf-temas{ display: inline-flex; align-items: center; gap: 6px; align-self: flex-start; padding: 4px 10px; font-size: 0.8rem; font-weight: 500; color: #0369a1; background: #f0f9ff; border: 0; border-radius: 999px; cursor: pointer; }
.mf-temas:hover{ background: #e0f2fe; }
.mf-acciones{ display: flex; flex-wrap: wrap; gap: 8px; margin-top: auto; }
.mf-btn, .mf-btn-sec{ display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 8px 14px; font-family: inherit; font-size: 0.85rem; font-weight: 600; border-radius: 10px; cursor: pointer; transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease; }
.mf-btn{ flex: 1; color: #fff; background: #0284c7; border: 1px solid #0284c7; }
.mf-btn:hover{ background: #0369a1; border-color: #0369a1; }
.mf-btn-sec{ color: #475569; background: #fff; border: 1px solid #cbd5e1; }
.mf-btn-sec:hover{ color: #0369a1; background: #f0f9ff; border-color: #bae6fd; }
.mf-btn-mini{ flex: 0 0 auto; padding: 6px 12px; }
.mf-pop-guia{ margin: 0 0 12px; font-size: 0.9rem; color: #475569; }
.mf-pop-vacio{ padding: 20px; text-align: center; font-size: 0.9rem; color: #64748b; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 12px; }
.mf-cursos{ list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.mf-curso{ display: flex; align-items: center; gap: 12px; padding: 10px 12px; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; }
.mf-curso-icono{ flex-shrink: 0; display: grid; place-items: center; width: 36px; height: 36px; border-radius: 10px; color: #0369a1; background: #f0f9ff; }
.mf-curso-txt{ flex: 1; min-width: 0; display: flex; flex-direction: column; font-size: 0.9rem; color: #0f172a; }
.mf-curso-txt small{ color: #64748b; }
.mf-unidad{ margin-bottom: 14px; padding: 12px 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; }
.mf-unidad-t{ margin: 0 0 6px; font-size: 0.75rem; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: #0369a1; }
.mf-unidad-lista{ margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 4px; font-size: 0.9rem; color: #334155; }
@media (min-width: 640px){ .mf-grid{ grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1024px){ .mf-grid{ grid-template-columns: repeat(3, 1fr); } }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .mf-desc { color: #c2c6dc; }
body.theme-dark .mf-tabs { border-bottom: 1px solid #414561; }
body.theme-dark .mf-tab { color: #c2c6dc; }
body.theme-dark .mf-tab:hover { color: #ebeefd; }
body.theme-dark .mf-tab-activa { color: hsl(201,75%,74%); }
body.theme-dark .mf-cuenta { color: #c2c6dc; background: #222a5c; }
body.theme-dark .mf-tab-activa .mf-cuenta { color: hsl(201,75%,74%); background: hsla(204,94%,60%,.16); }
body.theme-dark .mf-aviso { color: #c2c6dc; }
body.theme-dark .mf-vacio { border: 1px dashed #414561; background: #171e49; }
body.theme-dark .mf-vacio-icono { background: #222a5c; color: #9aa3c7; }
body.theme-dark .mf-vacio-titulo { color: #ebeefd; }
body.theme-dark .mf-buscador .mf-lupa { color: #9aa3c7; }
body.theme-dark .mf-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .mf-card { background: #171e49; border: 1px solid #414561; }
body.theme-dark .mf-card:hover { border-color: hsla(199,70%,60%,.45); }
body.theme-dark .mf-card-icono { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); }
body.theme-dark .mf-nombre { color: #ebeefd; }
body.theme-dark .mf-libro { color: #c2c6dc; }
body.theme-dark .mf-detalle { color: #c2c6dc; }
body.theme-dark .mf-temas { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); }
body.theme-dark .mf-temas:hover { background: hsla(204,94%,60%,.16); }
body.theme-dark .mf-btn-sec { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .mf-btn-sec:hover { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); border-color: hsla(201,70%,60%,.45); }
body.theme-dark .mf-pop-guia { color: #c2c6dc; }
body.theme-dark .mf-pop-vacio { color: #c2c6dc; background: #1b2252; border: 1px dashed #414561; }
body.theme-dark .mf-curso { background: #171e49; border: 1px solid #414561; }
body.theme-dark .mf-curso-icono { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); }
body.theme-dark .mf-curso-txt { color: #ebeefd; }
body.theme-dark .mf-curso-txt small { color: #c2c6dc; }
body.theme-dark .mf-unidad { background: #1b2252; border: 1px solid #414561; }
body.theme-dark .mf-unidad-t { color: hsl(201,75%,74%); }
body.theme-dark .mf-unidad-lista { color: #ebeefd; }
/* ==== fin modo oscuro ==== */
</style>
