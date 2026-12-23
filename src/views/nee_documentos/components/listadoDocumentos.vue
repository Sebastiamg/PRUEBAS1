<template>
  <div>
    <!--FILTRO-->
    <div v-if="!userDocente">
      <p class="mt-5">Filtrar por temas:</p>
      <v-select class="mb-4 w-full" @input="setearListado()" v-model="temaSelect" :options="arregloTemas" label="nombre" :reduce="arregloTemas => arregloTemas.id" />
    </div>
    <section v-if="!modoTarjetas">
      <vs-table max-items="20" stripe search pagination no-data-text="No hay documentos para mostrar" :data="tmpArregloDocumentos">
          <template slot="header">
              <span>Cantidad: {{ tmpArregloDocumentos.length}} </span>
          </template>
          <template slot="thead">
              <vs-th>#</vs-th>
              <vs-th width="20%">Tema</vs-th>
              <vs-th>Documento</vs-th>
              <vs-th>Archivos</vs-th>
              <vs-th>Actividades</vs-th>
              <vs-th v-if="!userEstudiante">Acciones</vs-th>
          </template>
          <template slot-scope="{data}">
            <vs-tr :key="indextr" v-for="(tr, indextr) in data">
              <vs-td>
                {{ tr.id }}<br>
              </vs-td>
              <vs-td>
                <b>Tema: </b>
                <br>
                <p class="mt-2">{{ tr.tema }}</p><br>
                <b>Nivel: </b>
                <br>
                <p style="margin-left: -3px;"> <vs-chip><b>{{ tr.subnivel }}</b></vs-chip></p><br><br>
                <b>Estado: </b>
                <p v-if="tr.estado == 1">Activo</p>
                <p v-else>Inactivo</p>
                <div v-if="tr.solucionario == '1'">
                  <vs-chip transparent color="rgb(11, 189, 135)" type="flat">Solucionario</vs-chip>
                </div>
              </vs-td>
              <vs-td>
                <b>Nombre:</b>
                <p>{{ tr.nombre_documento }}</p>
                <b>Descripción:</b>
                <p>{{ tr.desc_documento }}</p>
                <b>Fecha:</b>
                <p>{{ tr.created_at | fecha }}</p>
              </vs-td>
              <vs-td>
                <div v-if="tr.files.length > 0" v-for="(item,key2) in tr.files" :key="key2">
                  <p class="imagen" @click="documento=item.url;openDocument(item)">
                    <b> {{ item.archivo }}
                      <!--IMAGE-->
                      <feather-icon v-if="item.url.substr(-3) == 'png' || item.url.substr(-3) == 'jpg' || item.url.substr(-3) == 'PNG'" icon="ImageIcon" svgClasses="w-5 h-5" class="text-success inline-block align-middle" />
                      <!--PDF-->
                      <feather-icon v-else icon="FileTextIcon" svgClasses="w-5 h-5" class="text-success inline-block align-middle" />
                    </b>
                  </p>
                </div>
              </vs-td>
              <vs-td>
                <div v-if="tr.actividad1 || tr.actividad2 || tr.actividad3 || tr.actividad4 || tr.actividad">
                  <div v-if="tr.actividad1">
                    <b>Actividad 1:</b>
                    <p class="enlace" @click="verActividad(tr.actividad1)">{{ tr.actividad1 }}</p>
                    <br>
                  </div>
                  <div v-if="tr.actividad2">
                    <b>Actividad 2:</b>
                    <p class="enlace" @click="verActividad(tr.actividad2)">{{ tr.actividad2 }}</p>
                    <br>
                  </div>
                  <div v-if="tr.actividad3">
                    <b>Actividad 3:</b>
                    <p class="enlace" @click="verActividad(tr.actividad3)">{{ tr.actividad3 }}</p>
                    <br>
                  </div>
                  <div v-if="tr.actividad4">
                    <b>Actividad 4:</b>
                    <p class="enlace" @click="verActividad(tr.actividad4)">{{ tr.actividad4 }}</p>
                    <br>
                  </div>
                  <div v-if="tr.actividad5">
                    <b>Actividad 5:</b>
                    <p class="enlace" @click="verActividad(tr.actividad5)">{{ tr.actividad5 }}</p>
                  </div>
                </div>
                <div v-else>
                  <p>No hay actividades registradas</p>
                </div>
              </vs-td>
              <vs-td>
                <div>
                  <vx-tooltip style="display: inline-block;" text="Asignar" position="top" color="primary">
                    <vs-button class="inline m-2" type="line" v-if="btnAsignar == '1' && tr.nee_subnivel != '5'" color="success" @click="$emit('changeAsignar',tr)" >ASIGNAR</vs-button>
                  </vx-tooltip>
                  <vx-tooltip style="display: inline-block;" text="Editar" position="top" color="primary">
                    <vs-button class="inline m-2" type="line" v-if="btnEditar == '1' && !userDocente" radius color="primary" icon="edit" @click="feditar(tr)" />
                  </vx-tooltip>
                  <!--Eliminar-->
                  <vx-tooltip style="display: inline-block;" text="Eliminar" position="top" color="primary">
                    <vs-button class="inline m-2" type="line"  v-if="btnEliminar == '1' && !userDocente" radius color="danger" icon="delete" @click="ficha = tr;f_confirmarDelete(tr)" />
                  </vx-tooltip>
                  <!--asignar a curso-->
                  <div v-for="(item,key) in tr.cursosAsignados">
                    <small class="font-bold text-warning" v-if="item.codigo_curso == codigoCurso"><feather-icon icon="BookIcon" svgClasses="w-4 h-4" class="inline-block align-middle" /> Tarea asignada</small>
                  </div>
                  <vx-tooltip style="display: inline-block;" text="Asignar necesidad educativa a un curso" position="top" color="primary">
                    <vs-button v-if="userDocente" class="m-1" style="padding: 7px 5px 7px 5px; font-size: 12px;" size="small" icon-pack="feather" icon="icon-check" type="filled" target="_blank" color="success" @click="neetSelect = tr;getSeleccionadas()">Asignar</vs-button>
                  </vx-tooltip>
                </div>
              </vs-td>
            </vs-tr>
          </template>
      </vs-table>
    </section>
    <!-- MODO TARJETAS (docente) -->
    <section v-else class="ld">
      <div class="ld-barra">
        <vs-chip color="primary" class="ld-cantidad">{{ filtradas.length }} {{ filtradas.length === 1 ? 'documento' : 'documentos' }}</vs-chip>
        <vs-input v-model="busqueda" icon-pack="feather" icon="icon-search" placeholder="Buscar por tema o documento…" aria-label="Buscar documento" class="ld-buscar" />
      </div>

      <vx-card v-if="!filtradas.length" class="ld-vacio">
        <feather-icon icon="SearchIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="{ background: 'rgba(var(--vs-primary),.15)' }" />
        <p class="ld-vacio-texto">No hay documentos que coincidan.</p>
      </vx-card>

      <div v-else class="ld-lista">
        <vx-card v-for="tr in visibles" :key="tr.id" class="ld-tarjeta">
          <div class="ld-tarjeta-in">
            <div class="ld-cab">
              <div class="ld-cab-texto">
                <p class="ld-tema">{{ tr.tema }}</p>
                <h5 class="ld-nombre">{{ tr.nombre_documento }}</h5>
              </div>
              <div class="ld-chips">
                <vs-chip color="primary">{{ tr.subnivel }}</vs-chip>
                <vs-chip v-if="tr.solucionario == '1'" color="success">Solucionario</vs-chip>
                <vs-chip :color="tr.estado == 1 ? 'success' : 'warning'">{{ tr.estado == 1 ? 'Activo' : 'Inactivo' }}</vs-chip>
              </div>
            </div>

            <p v-if="tr.desc_documento" class="ld-desc">{{ tr.desc_documento }}</p>
            <p class="ld-fecha">Publicado: {{ tr.created_at | fecha }}</p>

            <div v-if="tr.files && tr.files.length" class="ld-bloque">
              <span class="ld-etiqueta">Archivos</span>
              <div class="ld-enlaces">
                <vs-button v-for="(item, key2) in tr.files" :key="key2" class="ld-enlace" color="primary" type="border" icon-pack="feather" :icon="esImagen(item) ? 'icon-image' : 'icon-file-text'" @click="documento = item.url; openDocument(item)">{{ item.archivo }}</vs-button>
              </div>
            </div>

            <div class="ld-bloque">
              <span class="ld-etiqueta">Actividades</span>
              <div v-if="actividadesDe(tr).length" class="ld-enlaces">
                <vs-button v-for="(a, k) in actividadesDe(tr)" :key="k" class="ld-enlace" color="primary" type="border" icon-pack="feather" icon="icon-play-circle" :title="a.url" @click="verActividad(a.url)">Actividad {{ a.n }}</vs-button>
              </div>
              <span v-else class="ld-sin">No hay actividades registradas</span>
            </div>

            <div class="ld-acciones">
              <template v-for="(item, key) in tr.cursosAsignados">
                <vs-chip v-if="item.codigo_curso == codigoCurso" :key="key" color="success" class="ld-asignada">
                  <feather-icon icon="CheckCircleIcon" svgClasses="w-4 h-4" class="mr-1" /> Tarea asignada a este curso
                </vs-chip>
              </template>
              <span class="ld-espacio"></span>
              <vs-button v-if="btnAsignar == '1' && tr.nee_subnivel != '5'" color="primary" type="border" @click="$emit('changeAsignar',tr)">Asignar</vs-button>
              <vs-button v-if="btnEditar == '1' && !userDocente" color="primary" type="border" radius icon-pack="feather" icon="icon-edit" title="Editar" aria-label="Editar" @click="feditar(tr)"></vs-button>
              <vs-button v-if="btnEliminar == '1' && !userDocente" color="danger" type="border" radius icon-pack="feather" icon="icon-trash" title="Eliminar" aria-label="Eliminar" @click="ficha = tr;f_confirmarDelete(tr)"></vs-button>
              <vs-button v-if="userDocente" class="ld-asignar" color="primary" type="filled" icon-pack="feather" icon="icon-check" title="Asignar necesidad educativa a un curso" @click="neetSelect = tr;getSeleccionadas()">Asignar al curso</vs-button>
            </div>
          </div>
        </vx-card>
      </div>

      <vs-pagination v-if="totalPaginas > 1" :total="totalPaginas" v-model="pagina" class="ld-paginas"></vs-pagination>
    </section>
    <!-- HTML !-->
    <!--MODAL PARA MOSTRAR DOCUMENTO-->
    <vs-popup class="holamundo" :title="'Ver archivo'" fullscreen :active.sync="popupDocumento">
      <div class="flex" style="justify-content: center;">
        <image-zoom
          :regular="$data_url+'archivos/neetFiles'+'/'+documento"
          :zoom-amount="3"
          :click-zoom="true"
          click-message="De click para aumentar"
          img-class="img-fluid"
          >
        </image-zoom>
      </div>
    </vs-popup>
    <!--MODAL PARA ASIGNAR A UN CURSO DESDE EL DOCENTE-->
    <vs-popup class="ld-popup-asignar" :title="'Asignar: ' + neetSelect.documento" :active.sync="popupAsignarCurso">
      <AsignarDocumentoCursoVue
      v-if="popupAsignarCurso"
      :usuario="usuario"
      :arregloAsignaturas="arregloAsignaturas"
      :neetSelect="neetSelect"
      :desdeLibro="desdeLibro"
      :desdeCurso="desdeCurso"
      :codigoCurso="codigoCurso"
      :setidasignatura="setidasignatura"
      :setnombreasignatura="setnombreasignatura"
      />
  </vs-popup>
  </div>
</template>
<script>
import axios from 'axios'
import imageZoom from 'vue-image-zoomer';
import _color from '@/assets/utils/color.js';
import vSelect from 'vue-select';
import tableFiltroUsuarioVue from '@/views/usuarios/tipos/components/tableFiltroUsuario'
import AsignarDocumentoCursoVue from '@/views/nee_documentos/components/AsignarDocumentoCurso'
export default{
  data(){
    return{
      usuario:[],
      userAdmin:false,
      userDocente:false,
      userEstudiante:false,
      //variables files
      popupDocumento:false,
      documento:'',
      //fin variables files
      //variables para asignar ficha a curso
      cursosDocente:[],
      modalAsignarCurso:false,
      ficha:{},
      //fin variables para asignar ficha a curso
      tmpArregloDocumentos:[],
      temaSelect:'',
      // modo tarjetas
      busqueda:'',
      pagina:1,
      porPagina:8,
      //variables para asignar a un curso
      popupAsignarCurso:false,
      neetSelect:{},
      arregloAsignaturas:[],
      //fin variables para asignar a un curso
    }
  },
  created() {
    let me = this;
    me.usuario = JSON.parse(localStorage.getItem("usuario"))
    if(me.usuario.id_group == 1) me.userAdmin      = true
    if(me.usuario.id_group == 6) me.userDocente    = true
    if(me.usuario.id_group == 4) me.userEstudiante = true
  },
  computed:{
    filtradas(){
      const norm = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      const q = norm(this.busqueda).trim()
      if (!q) return this.tmpArregloDocumentos
      return this.tmpArregloDocumentos.filter(d => norm([d.tema, d.nombre_documento, d.desc_documento, d.subnivel].join(' ')).includes(q))
    },
    totalPaginas(){
      return Math.max(1, Math.ceil(this.filtradas.length / this.porPagina))
    },
    visibles(){
      return this.filtradas.slice((this.pagina - 1) * this.porPagina, this.pagina * this.porPagina)
    },
  },
  watch:{
    busqueda(){ this.pagina = 1 },
    tmpArregloDocumentos(){ this.pagina = 1 },
    listaDatos(results){
      let me = this
      me.setearListado();
    },
  },
  mounted(){
    let me = this;
  },
  props:{
    // true: lista en tarjetas (docente); false: tabla de siempre (administración)
    modoTarjetas:{
      type:Boolean,
      default:false
    },
    listaDatos:{
      type:Array,
      default:[],
    },
    arregloTemas:{
      type:Array,
      default:[],
    },
    btnEditar:{
      type:Number,
      default:1
    },
    btnEliminar:{
      type:Number,
      default:1
    },
    btnAsignar:{
      type:Number,
      default:0
    },
    desdeLibro:{
      type:Number,
      default:0,
    },
    desdeCurso:{
      type:Number,
      default:0,
    },
    codigoCurso:{
      type:String,
      default:""
    },
    setidasignatura:{
      type:String,
      default:""
    },
    setnombreasignatura:{
      type:String,
      default:""
    },
  },
  components:{
    'v-select': vSelect,
    imageZoom,
    tableFiltroUsuarioVue,
    AsignarDocumentoCursoVue,
  },
  mounted() {
    let me = this;
    me.setearListado()
  },
  // vs-popup se mueve a <body>: al salir de la pantalla se quita para que no quede abierto sobre la siguiente
  beforeDestroy(){
    this.$children.forEach(c => { if (c.$options.name === 'VsPopup' && c.$el && c.$el.parentNode) c.$el.parentNode.removeChild(c.$el) })
  },
  methods:{
    esImagen(item){
      const e = String(item.url || '').slice(-3).toLowerCase()
      return e == 'png' || e == 'jpg'
    },
    actividadesDe(tr){
      return [tr.actividad1, tr.actividad2, tr.actividad3, tr.actividad4, tr.actividad5]
        .map((url, i) => ({ n: i + 1, url }))
        .filter(a => a.url)
    },
    feditar(tr){
      let me = this
      me.$emit('changeEdit',tr)
    },
    setearListado(){
      let me = this;
      me.tmpArregloDocumentos = []
      if(me.temaSelect == null || me.temaSelect == "" || me.temaSelect == undefined){
        me.tmpArregloDocumentos = me.listaDatos
        return
      }
      if(me.listaDatos.length > 0){
        me.tmpArregloDocumentos = me.listaDatos.filter(p => p.tema_id == me.temaSelect)
        let datos = {
          temaSelect: me.temaSelect
        }
        me.$emit('recharge',datos)
        return
      }
    },
    f_confirmarDelete(tr){
      let me = this;
      this.$http.get(this.$server_url+'neetTema/'+tr.id)
        .then(function (res) {
          let info = res.data.asignaciones
          if(info.length > 0){
            me.$vs.notify({
            text:'No se puede eliminar porque existen asignaciones de este documento a algunos usuarios',
            color:'danger',
            iconPack: 'feather',
            icon:'icon-check',
            time:4000
            })
            return
          }else{
           me.preContinuarEliminacion()
          }
        })
        .catch(function (error) {
            console.log(error + ' error');
        })
    },
    preContinuarEliminacion(){
      this.$vs.dialog({
        type:'confirm',
        color: 'danger',
        acceptText:'Sí, eliminar',
        cancelText:'Cancelar',
        title: `Confirmar`,
        text: '¿Seguro que quieres eliminar este documento?',
        accept:this.deleteDocumentos
      })
    },
    deleteDocumentos(){
      let me = this;
      let formData = new FormData();
      formData.append('id',me.ficha.id);
      me.$vs.loading()
      axios.post(this.$data_url + 'api/eliminarNEET', formData)
      .then(res => {
      me.$vs.loading.close()
      me.$emit('recharge',true)
      me.$vs.notify({
        text:'Se elimino correctamente',
        color:'success',
        iconPack: 'feather',
        icon:'icon-check'})
      })
      .catch((e) =>{
          me.$vs.loading.close()
      })
    },
    //metodos files
    openDocument(item){
      let me = this;
      if (item.url.substr(-3) == "pdf") {
          window.open(this.$data_url+'archivos/neetFiles/' + me.documento, '_blank');
          return
      } else if ( item.url.substr(-3) == "doc" || item.url.substr(-3) == "ocx" || item.url.substr(-3) == "xls" || item.url.substr(-3) == "lsx" ) {
          window.open('https://view.officeapps.live.com/op/embed.aspx?src='+this.$data_url+'archivos/proyectos/' + item.url, '_blank');
          return
      }
      me.popupDocumento = true;
    },
    verActividad(url){
      let me = this;
      localStorage.Exteriorurl = url
      let route = this.$router.resolve({path: '/admin_neet_actividad'});
      window.open(route.href, '_blank');
    },
    //********METODOS DE ASIGNAR CURSOS**************************
    getSeleccionadas() {
      let me = this;
      let data = new FormData();
      data.append('idusuario',  me.usuario.idusuario)
      data.append('periodo_id', localStorage.periodo_id)
      me.$vs.loading();
      this.$http.post(this.$server_url + "asignaturas_x_docente_xPeriodo", data)
        .then(res => {
          me.$vs.loading.close();
          me.arregloAsignaturas = res.data;
          me.popupAsignarCurso  = true
        })
        .catch(function(e){
            me.$vs.loading.close();
        })
    },
    //********FIN METODOS PAR ASIGNAR CURSOS*********************
  }
}
</script>
<style scoped>
/* Ventana de asignar: un formulario, no necesita pantalla completa */
.ld-popup-asignar >>> .vs-popup { width: 760px; max-width: calc(100vw - 16px); }
/* Solo acomodo: barra, rejilla de tarjetas y bloques; chips, botones y paginación son de Vuexy */
.ld-barra { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.ld-cantidad { margin: 0; font-weight: 600; }
.ld-buscar { width: 280px; max-width: 100%; }
.ld-vacio >>> .vx-card__body { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 32px 16px; text-align: center; }
.ld-vacio-texto { margin: 0; font-size: 0.875rem; opacity: 0.7; }
.ld-lista { display: grid; grid-template-columns: 1fr; gap: 14px; }
.ld-tarjeta { margin-bottom: 0; }
.ld-tarjeta-in { display: flex; flex-direction: column; gap: 10px; height: 100%; }
.ld-cab { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 8px 12px; }
.ld-cab-texto { flex: 1; min-width: 200px; }
.ld-tema { margin: 0; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: rgba(var(--vs-primary), 1); }
.ld-nombre { margin: 2px 0 0; line-height: 1.3; }
.ld-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.ld-chips .vs-chip, .ld-asignada { margin: 0; }
.ld-desc { margin: 0; font-size: 0.875rem; line-height: 1.45; opacity: 0.85; }
.ld-fecha { margin: 0; font-size: 0.75rem; opacity: 0.6; }
.ld-bloque { display: flex; flex-direction: column; gap: 6px; padding-top: 10px; }
.ld-etiqueta { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.6; }
.ld-enlaces { display: flex; flex-wrap: wrap; gap: 8px; }
.ld-sin { font-size: 0.82rem; opacity: 0.6; }
.ld-acciones { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: auto; padding-top: 14px; border-top: 1px solid rgba(128, 128, 128, 0.2); }
.ld-espacio { flex: 0 0 0; }
.ld-asignar { flex: 1 1 200px; }
.ld-enlace { max-width: 100%; }
.ld-enlace >>> .vs-button-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ld-paginas { margin-top: 18px; }
@media (min-width: 1100px) { .ld-lista { grid-template-columns: repeat(2, 1fr); } }
/* Modo tabla (administración) */
.imagen{
  cursor:pointer;
  opacity:0.8;
  transition: 1s ease all;
}
.imagen:hover{
  text-decoration: underline;
  color:#217bc5;
  text-shadow:2px 4px 2px #ccc;
}
.enlace {
  cursor: pointer;
  border-bottom: 3px solid #ff8cbc;
  transition: all 0.25s linear;
  position: relative;
}

.enlace:before {
  content: "";
  display: block;
  width: 100%;
  height: 3px;
  background-color: #61a3ff;
  position: absolute;
  left: 0;
  bottom: -3px;
  transform-origin: left;
  transform: scale(0);
  transition: 0.25s linear;
}

.enlace:hover:before {
  transform: scale(1);
}
.enlace:hover{
  opacity: 0.8;
  transform: translateY(-1px);
}
</style>
