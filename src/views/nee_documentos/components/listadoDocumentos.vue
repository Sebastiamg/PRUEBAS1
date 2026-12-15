<template>
  <div>
    <!--FILTRO-->
    <div v-if="!userDocente">
      <p class="mt-5">Filtrar por temas:</p>
      <v-select class="mb-4 w-full" @input="setearListado()" v-model="temaSelect" :options="arregloTemas" label="nombre" :reduce="arregloTemas => arregloTemas.id" />
    </div>
    <section v-if="!modoTarjetas">
      <vs-table max-items="20" stripe search pagination :data="tmpArregloDocumentos">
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
                      <ion-icon v-if="item.url.substr(-3) == 'png' || item.url.substr(-3) == 'jpg' || item.url.substr(-3) == 'PNG'" style="font-size:20px;color:green;position:relative;top:5px;" name="camera-outline"></ion-icon>
                      <!--PDF-->
                      <ion-icon v-else style="font-size:20px;color:green;position:relative;top:5px;" name="document-outline"></ion-icon>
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
                    <small class="font-bold text-warning" v-if="item.codigo_curso == codigoCurso"><ion-icon name="book-outline"></ion-icon> Tarea asignada</small>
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
        <span class="ld-cantidad">{{ filtradas.length }} {{ filtradas.length === 1 ? 'documento' : 'documentos' }}</span>
        <div class="ld-buscar">
          <feather-icon icon="SearchIcon" svgClasses="w-4 h-4" class="ld-buscar-icono" />
          <input v-model="busqueda" type="search" class="ld-buscar-input" placeholder="Buscar por tema o documento…" aria-label="Buscar documento">
        </div>
      </div>

      <p v-if="!filtradas.length" class="ld-vacio">No hay documentos que coincidan.</p>

      <ul v-else class="ld-lista">
        <li v-for="tr in visibles" :key="tr.id" class="ld-tarjeta">
          <div class="ld-cab">
            <div class="ld-cab-texto">
              <p class="ld-tema">{{ tr.tema }}</p>
              <h3 class="ld-nombre">{{ tr.nombre_documento }}</h3>
            </div>
            <div class="ld-chips">
              <span class="ld-chip">{{ tr.subnivel }}</span>
              <span v-if="tr.solucionario == '1'" class="ld-chip ld-chip-verde">Solucionario</span>
              <span class="ld-chip" :class="tr.estado == 1 ? 'ld-chip-verde' : 'ld-chip-gris'">{{ tr.estado == 1 ? 'Activo' : 'Inactivo' }}</span>
            </div>
          </div>

          <p v-if="tr.desc_documento" class="ld-desc">{{ tr.desc_documento }}</p>
          <p class="ld-fecha">Publicado: {{ tr.created_at | fecha }}</p>

          <div v-if="tr.files && tr.files.length" class="ld-bloque">
            <span class="ld-etiqueta">Archivos</span>
            <div class="ld-enlaces">
              <button v-for="(item, key2) in tr.files" :key="key2" type="button" class="ld-enlace" @click="documento = item.url; openDocument(item)">
                <feather-icon :icon="esImagen(item) ? 'ImageIcon' : 'FileTextIcon'" svgClasses="w-4 h-4" /> {{ item.archivo }}
              </button>
            </div>
          </div>

          <div class="ld-bloque">
            <span class="ld-etiqueta">Actividades</span>
            <div v-if="actividadesDe(tr).length" class="ld-enlaces">
              <button v-for="(a, k) in actividadesDe(tr)" :key="k" type="button" class="ld-enlace ld-enlace-act" @click="verActividad(a.url)">
                <feather-icon icon="PlayCircleIcon" svgClasses="w-4 h-4" /> <span class="ld-enlace-num">Actividad {{ a.n }}</span> {{ a.url }}
              </button>
            </div>
            <span v-else class="ld-sin">No hay actividades registradas</span>
          </div>

          <div class="ld-acciones">
            <span v-for="(item, key) in tr.cursosAsignados" :key="key">
              <span v-if="item.codigo_curso == codigoCurso" class="ld-asignada"><feather-icon icon="CheckCircleIcon" svgClasses="w-4 h-4" /> Tarea asignada a este curso</span>
            </span>
            <span class="ld-espacio"></span>
            <button v-if="btnAsignar == '1' && tr.nee_subnivel != '5'" type="button" class="ld-btn ld-btn-sec" @click="$emit('changeAsignar',tr)">Asignar</button>
            <button v-if="btnEditar == '1' && !userDocente" type="button" class="ld-icono" title="Editar" aria-label="Editar" @click="feditar(tr)"><feather-icon icon="EditIcon" svgClasses="w-4 h-4" /></button>
            <button v-if="btnEliminar == '1' && !userDocente" type="button" class="ld-icono ld-icono-peligro" title="Eliminar" aria-label="Eliminar" @click="ficha = tr;f_confirmarDelete(tr)"><feather-icon icon="TrashIcon" svgClasses="w-4 h-4" /></button>
            <button v-if="userDocente" type="button" class="ld-btn ld-btn-pri" title="Asignar necesidad educativa a un curso" @click="neetSelect = tr;getSeleccionadas()">
              <feather-icon icon="CheckIcon" svgClasses="w-4 h-4" /> Asignar al curso
            </button>
          </div>
        </li>
      </ul>

      <div v-if="totalPaginas > 1" class="ld-paginas">
        <button type="button" class="ld-pag" :disabled="pagina === 1" @click="pagina--" aria-label="Página anterior"><feather-icon icon="ChevronLeftIcon" svgClasses="w-4 h-4" /></button>
        <button v-for="p in totalPaginas" :key="p" type="button" class="ld-pag" :class="{ 'ld-pag-activa': p === pagina }" @click="pagina = p">{{ p }}</button>
        <button type="button" class="ld-pag" :disabled="pagina === totalPaginas" @click="pagina++" aria-label="Página siguiente"><feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" /></button>
      </div>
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
    <vs-popup fullscreen :title="'Asignar: ' + neetSelect.documento" :active.sync="popupAsignarCurso">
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
            text:'No se puede eliminar por que existe asignaciones de este documento en algunos usuarios',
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
        acceptText:'Si, deseo eliminar',
        cancelText:'Cancelar',
        title: `Confirmar`,
        text: 'Estas seguro de eliminar?',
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
.ld-barra { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.ld-cantidad { font-size: 0.85rem; font-weight: 600; color: #64748b; }
.ld-buscar { position: relative; }
.ld-buscar .ld-buscar-icono { position: absolute !important; left: 12px; top: 50%; display: flex; color: #94a3b8; pointer-events: none; transform: translateY(-50%); }
.ld-buscar-input { width: 280px; max-width: 100%; height: 36px; padding: 6px 12px 6px 34px; font-family: inherit; font-size: 0.875rem; color: #0f172a; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; outline: none; }
.ld-buscar-input:focus { border-color: #a78bfa; box-shadow: 0 0 0 3px rgba(167, 139, 250, 0.2); }
.ld-vacio { margin: 0; padding: 28px 16px; text-align: center; font-size: 0.875rem; color: #64748b; border: 1px dashed #cbd5e1; border-radius: 12px; }
.ld-lista { display: grid; grid-template-columns: 1fr; gap: 14px; margin: 0; padding: 0; list-style: none; }
.ld-tarjeta { display: flex; flex-direction: column; gap: 10px; padding: 16px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.ld-cab { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 8px 12px; }
.ld-cab-texto { flex: 1; min-width: 200px; }
.ld-tema { margin: 0; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #7c3aed; }
.ld-nombre { margin: 2px 0 0; font-size: 1rem; font-weight: 600; color: #0f172a; }
.ld-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.ld-chip { padding: 2px 10px; font-size: 0.72rem; font-weight: 600; color: #475569; background: #f1f5f9; border-radius: 999px; }
.ld-chip-verde { color: #047857; background: #ecfdf5; }
.ld-chip-gris { color: #64748b; background: #f1f5f9; }
.ld-desc { margin: 0; font-size: 0.875rem; line-height: 1.45; color: #475569; }
.ld-fecha { margin: 0; font-size: 0.75rem; color: #94a3b8; }
.ld-bloque { display: flex; flex-direction: column; gap: 6px; padding-top: 10px; border-top: 1px solid #f1f5f9; }
.ld-etiqueta { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #94a3b8; }
.ld-enlaces { display: flex; flex-wrap: wrap; gap: 8px; }
.ld-enlace { display: inline-flex; align-items: center; gap: 6px; max-width: 100%; padding: 5px 10px; font-family: inherit; font-size: 0.8rem; font-weight: 500; text-align: left; color: #334155; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; cursor: pointer; transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease; word-break: break-all; }
.ld-enlace:hover { color: #6d28d9; border-color: #c4b5fd; background: #faf5ff; }
.ld-enlace-act { color: #0369a1; }
.ld-enlace-num { font-weight: 700; }
.ld-sin { font-size: 0.82rem; color: #94a3b8; }
.ld-acciones { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 4px; padding-top: 12px; border-top: 1px solid #f1f5f9; }
.ld-espacio { flex: 1; }
.ld-asignada { display: inline-flex; align-items: center; gap: 6px; font-size: 0.8rem; font-weight: 600; color: #b45309; }
.ld-btn { display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px; font-size: 0.82rem; font-weight: 500; border: 1px solid transparent; border-radius: 10px; cursor: pointer; }
.ld-btn-pri { color: #fff; background: #7c3aed; }
.ld-btn-pri:hover { background: #6d28d9; }
.ld-btn-sec { color: #334155; background: #fff; border-color: #cbd5e1; }
.ld-btn-sec:hover { background: #f8fafc; }
.ld-icono { display: grid; place-items: center; width: 34px; height: 34px; color: #475569; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; cursor: pointer; }
.ld-icono:hover { color: #6d28d9; border-color: #c4b5fd; background: #faf5ff; }
.ld-icono-peligro:hover { color: #dc2626; border-color: #fecaca; background: #fef2f2; }
.ld-paginas { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-top: 18px; }
.ld-pag { display: grid; place-items: center; min-width: 34px; height: 34px; padding: 0 8px; font-size: 0.85rem; font-weight: 500; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; cursor: pointer; }
.ld-pag:hover:not(:disabled) { border-color: #c4b5fd; color: #6d28d9; }
.ld-pag:disabled { opacity: 0.4; cursor: not-allowed; }
.ld-pag-activa, .ld-pag-activa:hover { color: #fff !important; background: #7c3aed; border-color: #7c3aed !important; }
@media (min-width: 1100px) { .ld-lista { grid-template-columns: repeat(2, 1fr); } }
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
/*ENLACE*/

@import url("https://fonts.googleapis.com/css?family=Montserrat:400,700");

body {
  font-family: Montserrat, sans-serif;
}

.hover-container {
  text-align: center;
  margin-bottom: 2em;
}

/* --- this is the code you probably want ---- */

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
  bottom: -3px; /* this is to match where the border is */
  transform-origin: left;
  transform: scale(0);
  transition: 0.25s linear;
/*   will-change: transform; */
}

.enlace:hover:before {
  transform: scale(1);
}
.enlace:hover{
  opacity: 0.8;
  transform: translateY(-1px);
}
</style>
