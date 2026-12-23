<template>
  <div class="ad">
    <div v-if="menu == '0'">
      <!--ASIGNAR DOCUMENTO-->
      <p class="ad-guia">Elige el curso, las fechas de la tarea y, si quieres, una indicación para tus estudiantes.</p>
      <vx-card class="ad-form">
        <div class="ad-campo">
            <p class="ad-etiqueta">Libro</p>
            <v-select @input="getCursosDocente()" :disabled="desdeLibro == 1 ? true : false" :clearable="desdeLibro != 1" :options="arregloAsignaturas" :reduce="arregloAsignaturas => arregloAsignaturas" label="nombreasignatura" class="w-full" v-model="asignaturaSelect" />
        </div>
        <div class="ad-campo">
            <p class="ad-etiqueta">Curso</p>
            <v-select :options="arreglosCurso" :reduce="arreglosCurso => arreglosCurso" label="nombreCurso" class="w-full" v-model="cursoSelect" placeholder="Selecciona un curso" />
        </div>
        <div class="vx-row">
          <div class="vx-col sm:w-1/2 w-full ad-campo">
            <p class="ad-etiqueta">Fecha de inicio</p>
            <flat-pickr :config="configdateTimePicker" v-model="asignar.fecha_inicio"  placeholder="Fecha de inicio" class="w-full" style="display: inline-block;width: 100%;" />
          </div>
          <div class="vx-col sm:w-1/2 w-full ad-campo">
            <p class="ad-etiqueta">Fecha de entrega</p>
            <flat-pickr :config="configdateTimePicker" v-model="asignar.fecha_fin"  placeholder="Fecha de entrega" class="w-full" style="display: inline-block;width: 100%;" />
          </div>
        </div>
        <div class="ad-campo">
          <vs-textarea counter="500" label="Observación (opcional)" :counter-danger.sync="counterDanger" v-model="asignar.observacion" />
        </div>
        <div class="ad-pie">
          <vs-button color="primary" type="filled" icon-pack="feather" icon="icon-send" @click="asignarDocumento()">Asignar al curso</vs-button>
        </div>
      </vx-card>

      <!--CURSOS ASIGNADOS-->
      <h4 class="ad-subtitulo">Cursos donde ya está asignado <vs-chip color="primary" class="ad-cuenta">{{ arregloAsignados.length }}</vs-chip></h4>
      <p v-if="!arregloAsignados.length" class="ad-sin">Aún no lo has asignado a ningún curso.</p>
      <ul v-else class="ad-lista">
        <li v-for="(tr, indextr) in arregloAsignados" :key="indextr">
          <vx-card>
          <div class="ad-item-texto">
            <p class="ad-item-titulo">{{ tr.nombreasignatura }} <vs-chip color="primary" class="ad-chip">Código {{ tr.codigo_curso }}</vs-chip></p>
            <p class="ad-item-fechas">Del {{ tr.fecha_inicio }} al {{ tr.fecha_fin }}</p>
            <p v-if="tr.observacion" class="ad-item-obs">{{ tr.observacion }}</p>
          </div>
          <vs-button color="danger" type="border" icon-pack="feather" icon="icon-trash" @click="asignadoSelect = tr; menu = 1;">Quitar</vs-button>
          </vx-card>
        </li>
      </ul>
    </div>
    <div v-else class="ad-confirmar">
      <vs-alert active="true" color="danger" icon-pack="feather" icon="icon-alert-triangle" title="¿Quitar la asignación de este curso?" class="mb-5">
        Tus estudiantes dejarán de ver este documento en el curso.
      </vs-alert>
      <div class="ad-confirmar-botones">
        <vs-button color="primary" type="border" @click="menu = 0;">Cancelar</vs-button>
        <vs-button color="danger" type="filled" @click="eliminarAsignacion()">Sí, quitar</vs-button>
      </div>
    </div>
  </div>
</template>
<script>
import vSelect from 'vue-select';
import flatPickr from 'vue-flatpickr-component';
import 'flatpickr/dist/flatpickr.css';
import { Spanish } from 'flatpickr/dist/l10n/es.js';
export default{
  components:{
    vSelect,
    flatPickr,
  },
  data(){
    return{
      menu:0,
      arreglosCurso:[],
      arregloAsignados:[],
      asignaturaSelect:'',
      cursoSelect:'',
      asignadoSelect:'',
      configdateTimePicker: {
        enableTime: true,
        dateFormat: 'Y-m-d',
        locale: Spanish
      },
      counterDanger: false,
      asignar:{
        id:0,
        // estado:true,
        fecha_inicio:null,
        fecha_fin:null,
        observacion:'',
      },
    }
  },
  props:{
    neetSelect:{
      type:Object,
      default:{}
    },
    arregloAsignaturas:{
      type:Array,
      default:[]
    },
    usuario:{
      type:Array,
      default:[]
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
  mounted() {
    let me = this;
    me.getCursosAsignados()
    //si ingresa desde el libro
    if(me.desdeLibro == 1){
      me.asignaturaSelect = { idasignatura:me.setidasignatura,nombreasignatura:me.setnombreasignatura }
      me.getCursosDocente()
    }
  },
  methods: {
    getCursosAsignados(){
      let me = this
      this.$http.get(this.$server_url + 'neetTema?getCursosAsignados=yes&idusuario='+me.usuario.idusuario+'&periodo_id='+localStorage.periodo_id+'&neet_upload_id='+me.neetSelect.neet_upload_id)
      .then(function (res) {
        let datos = res.data
        //si ingresa desde el libro
        if(me.desdeLibro == 1){
          me.arregloAsignados = datos.filter(p => p.id_asignatura == me.setidasignatura)
        }
        //si ingresa desde el curso
        if(me.desdeCurso == 1){

        }
        //si ingresa desde el home
        else{
          me.arregloAsignados = res.data
        }
      })
      .catch(function (error) {})
    },
    getCursosDocente() {
      let me = this
      me.arreglosCurso = []
      me.cursoSelect = ""
      if( me.asignaturaSelect == null || me.asignaturaSelect == "" || me.asignaturaSelect == undefined ){
        me.$vs.notify({
        text:'Seleccione una asignatura por favor',
        color:'warning',
        iconPack: 'feather',
        icon:'icon-check'})
        return
      }
      let formData = new FormData();
      formData.append('id_usuario',     me.usuario.idusuario);
      formData.append('id_asignatura',  me.asignaturaSelect.idasignatura);
      formData.append('periodo_id',     localStorage.periodo_id)
      this.$http.post(this.$server_url+'curso_libro_docente', formData)
      .then(function (res) {
        me.arreglosCurso = res.data
        if(me.arreglosCurso.length == 0){
          me.$vs.notify({
          text:'No tiene cursos asignados a '+me.asignaturaSelect.nombreasignatura,
          color:'warning',
          iconPack: 'feather',
          icon:'icon-check'})
        }
      })
      .catch(function (error) {})
    },
    asignarDocumento(){
      let me = this;
      me.msg = ""
      if(me.neetSelect.neet_upload_id == null || me.neetSelect.neet_upload_id == "" || me.neetSelect.neet_upload_id == undefined){
        me.msg = "Seleccione algún documento para asignar"
        me.f_notificaciones(me.msg, 'warning', 'icon-alert-triangle')
        return
      }
      if(me.asignar.fecha_inicio == null || me.asignar.fecha_inicio == "" || me.asignar.fecha_inicio == undefined){
        me.msg = "Seleccione una fecha de inicio por favor"
        me.f_notificaciones(me.msg, 'warning', 'icon-alert-triangle')
        return
      }
      if(me.asignar.fecha_fin == null || me.asignar.fecha_fin == "" || me.asignar.fecha_fin == undefined){
        me.msg = "Seleccione una fecha de fin por favor"
        me.f_notificaciones(me.msg, 'warning', 'icon-alert-triangle')
        return
      }
      if(me.asignar.fecha_inicio > me.asignar.fecha_fin){
        me.msg = "La fecha inicio no puede mayor a la fecha fin"
        me.f_notificaciones(me.msg, 'warning', 'icon-alert-triangle')
        return
      }
      let formData = new FormData();
      formData.append('save_AsignarDocumentoCurso', "yes");
      formData.append('codigo_curso',               me.cursoSelect.codigo);
      formData.append('neet_upload_id',             me.neetSelect.neet_upload_id);
      formData.append('idusuario',                  me.usuario.idusuario)
      formData.append('periodo_id',                 localStorage.periodo_id)
      formData.append('id',                         me.asignar.id);
      formData.append('fecha_inicio',               me.asignar.fecha_inicio);
      formData.append('fecha_fin',                  me.asignar.fecha_fin);
      formData.append('observacion',                me.asignar.observacion);
      formData.append('estado',                     1);
      me.$vs.loading()
      this.$http.post(this.$server_url+'neetTema', formData)
        .then(function (res) {
          me.$vs.loading.close()
          if(res.data.status == 0){
            me.f_notificaciones(res.data.message, 'danger', 'icon-alert-triangle')
            return
          }
          me.$vs.notify({
            text: res.data.message,
            color: 'success',
            iconPack: 'feather',
            icon: 'icon-alert-triangle'
          })
          me.getCursosAsignados()
          me.limpiar()
          me.cursoSelect = ""
        })
        .catch(function (error) { me.$vs.loading.close() })
    },
    limpiar(){
      let me = this;
      me.cursoSelect          = ""
      me.asignar.id           = 0
      me.asignar.fecha_inicio = null
      me.asignar.fecha_fin    = null
      me.asignar.observacion  = ""
    },
    eliminarAsignacion(){
      let me = this;
      let formData = new FormData();
      formData.append('eliminarAsignacionCurso','yes')
      formData.append('id',                      me.asignadoSelect.id)
      me.$vs.loading()
      this.$http.post(this.$server_url+'neetEliminar', formData)
        .then(function (res) {
          me.$vs.loading.close()
          if(res.data.status == 0){
            me.$vs.notify({
              text: res.data.message,
              color: 'danger',
              iconPack: 'feather',
              icon: 'icon-alert-triangle',
              time:5000
            })
            return
          }
          me.$vs.notify({
            text: "Se elimino correctamente",
            color: 'primary',
            iconPack: 'feather',
            icon: 'icon-alert-triangle'
          })
          me.asignadoSelect = ""
          me.menu           = 0
          me.getCursosAsignados()
        })
        .catch(function (error) { me.$vs.loading.close() })
    },
    f_notificaciones(msj, color, icono) {
      let me = this;
      me.$vs.notify({
        text: msj,
        color: color,
        iconPack: 'feather',
        icon: icono
      })
      return;
    },
  },
}
</script>
</script>
<style scoped>
/* Solo acomodo: tarjeta del formulario, lista de cursos y botones de confirmación */
.ad-guia { margin: 0 0 14px; font-size: 0.875rem; }
.ad-form { margin-bottom: 4px; }
.ad-campo { margin-bottom: 14px; }
/* selector bloqueado (viene del libro): sin recuadros blancos en el modo oscuro */
.ad-form >>> .vs--disabled .vs__actions > * { background: transparent; }
.ad-etiqueta { margin: 0 0 4px; font-size: 0.8rem; font-weight: 600; }
.ad-pie { display: flex; justify-content: center; }
.ad-subtitulo { display: flex; align-items: center; gap: 8px; margin: 22px 0 10px; font-size: 0.95rem; font-weight: 600; }
.ad-sin { margin: 0; font-size: 0.85rem; opacity: 0.7; }
.ad-lista { display: flex; flex-direction: column; gap: 8px; margin: 0; padding: 0; list-style: none; }
.ad-lista >>> .vx-card__body { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }
.ad-item-texto { flex: 1; min-width: 180px; }
.ad-item-titulo { margin: 0; font-size: 0.9rem; font-weight: 600; }
.ad-chip { display: inline-flex; margin: 0 0 0 6px; }
.ad-item-fechas { margin: 2px 0 0; font-size: 0.8rem; opacity: 0.8; }
.ad-item-obs { margin: 4px 0 0; font-size: 0.82rem; opacity: 0.9; }
.ad-confirmar-botones { display: flex; justify-content: center; gap: 8px; }
</style>
