<template>
  <div class="ad">
    <div v-if="menu == '0'">
      <!--ASIGNAR DOCUMENTO-->
      <p class="ad-guia">Elige el curso, las fechas de la tarea y, si quieres, una indicación para tus estudiantes.</p>
      <div class="ad-form">
        <div class="ad-campo">
            <p class="ad-etiqueta">Libro</p>
            <v-select @input="getCursosDocente()" :disabled="desdeLibro == 1 ? true : false" :options="arregloAsignaturas" :reduce="arregloAsignaturas => arregloAsignaturas" label="nombreasignatura" class="w-full" v-model="asignaturaSelect" />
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
          <button type="button" class="ad-btn ad-btn-pri" @click="asignarDocumento()">
            <feather-icon icon="SendIcon" svgClasses="w-4 h-4" /> Asignar al curso
          </button>
        </div>
      </div>

      <!--CURSOS ASIGNADOS-->
      <h4 class="ad-subtitulo">Cursos donde ya está asignado <span class="ad-cuenta">{{ arregloAsignados.length }}</span></h4>
      <p v-if="!arregloAsignados.length" class="ad-sin">Aún no lo has asignado a ningún curso.</p>
      <ul v-else class="ad-lista">
        <li v-for="(tr, indextr) in arregloAsignados" :key="indextr" class="ad-item">
          <div class="ad-item-texto">
            <p class="ad-item-titulo">{{ tr.nombreasignatura }} <span class="ad-chip">Código {{ tr.codigo_curso }}</span></p>
            <p class="ad-item-fechas">Del {{ tr.fecha_inicio }} al {{ tr.fecha_fin }}</p>
            <p v-if="tr.observacion" class="ad-item-obs">{{ tr.observacion }}</p>
          </div>
          <button type="button" class="ad-btn ad-btn-peligro" @click="asignadoSelect = tr; menu = 1;">
            <feather-icon icon="TrashIcon" svgClasses="w-4 h-4" /> Quitar
          </button>
        </li>
      </ul>
    </div>
    <div v-else class="ad-confirmar">
      <span class="ad-confirmar-icono"><feather-icon icon="AlertTriangleIcon" svgClasses="w-6 h-6" /></span>
      <p class="ad-confirmar-titulo">¿Quitar la asignación de este curso?</p>
      <p class="ad-sin">Tus estudiantes dejarán de ver este documento en el curso.</p>
      <div class="ad-confirmar-botones">
        <button type="button" class="ad-btn ad-btn-sec" @click="menu = 0;">Cancelar</button>
        <button type="button" class="ad-btn ad-btn-peligro-lleno" @click="eliminarAsignacion()">Sí, quitar</button>
      </div>
    </div>
  </div>
</template>
<script>
import vSelect from 'vue-select';
import flatPickr from 'vue-flatpickr-component';
import 'flatpickr/dist/flatpickr.css';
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
        dateFormat: 'Y-m-d'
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
        me.msg = "Seleccione algun documento para asignar"
        me.f_notificaciones(me.msg, 'warning', 'icon-alert-triangle')
        return
      }
      if(me.asignar.fecha_inicio == null || me.asignar.fecha_inicio == "" || me.asignar.fecha_inicio == undefined){
        me.msg = "Seleccione una fecha inicio por favor"
        me.f_notificaciones(me.msg, 'warning', 'icon-alert-triangle')
        return
      }
      if(me.asignar.fecha_fin == null || me.asignar.fecha_fin == "" || me.asignar.fecha_fin == undefined){
        me.msg = "Seleccione una fecha fin por favor"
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
.ad-guia { margin: 0 0 14px; font-size: 0.875rem; color: #64748b; }
.ad-form { padding: 16px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.ad-campo { margin-bottom: 14px; }
.ad-etiqueta { margin: 0 0 4px; font-size: 0.8rem; font-weight: 600; color: #475569; }
.ad-pie { display: flex; justify-content: center; }
.ad-btn { display: inline-flex; align-items: center; gap: 6px; padding: 8px 16px; font-size: 0.85rem; font-weight: 500; border: 1px solid transparent; border-radius: 10px; cursor: pointer; }
.ad-btn-pri { color: #fff; background: #7c3aed; }
.ad-btn-pri:hover { background: #6d28d9; }
.ad-btn-sec { color: #334155; background: #fff; border-color: #cbd5e1; }
.ad-btn-sec:hover { background: #f8fafc; }
.ad-btn-peligro { flex-shrink: 0; color: #dc2626; background: #fff; border-color: #fecaca; }
.ad-btn-peligro:hover { background: #fef2f2; }
.ad-btn-peligro-lleno { color: #fff; background: #dc2626; }
.ad-btn-peligro-lleno:hover { background: #b91c1c; }
.ad-subtitulo { display: flex; align-items: center; gap: 8px; margin: 22px 0 10px; font-size: 0.95rem; font-weight: 600; color: #0f172a; }
.ad-cuenta { padding: 0 7px; font-size: 0.72rem; font-weight: 600; line-height: 1.4rem; color: #6d28d9; background: #ede9fe; border-radius: 999px; }
.ad-sin { margin: 0; font-size: 0.85rem; color: #94a3b8; }
.ad-lista { display: flex; flex-direction: column; gap: 8px; margin: 0; padding: 0; list-style: none; }
.ad-item { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 14px; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; }
.ad-item-texto { flex: 1; min-width: 180px; }
.ad-item-titulo { margin: 0; font-size: 0.9rem; font-weight: 600; color: #0f172a; }
.ad-chip { margin-left: 6px; padding: 2px 10px; font-size: 0.72rem; font-weight: 600; color: #475569; background: #f1f5f9; border-radius: 999px; }
.ad-item-fechas { margin: 2px 0 0; font-size: 0.8rem; color: #64748b; }
.ad-item-obs { margin: 4px 0 0; font-size: 0.82rem; color: #475569; }
.ad-confirmar { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 24px 8px; text-align: center; }
.ad-confirmar-icono { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 999px; background: #fef2f2; color: #dc2626; }
.ad-confirmar-titulo { margin: 0; font-weight: 600; color: #334155; }
.ad-confirmar-botones { display: flex; gap: 8px; margin-top: 10px; }
*{
    font-family: sans-serif;
}
div.scroll {
    margin:4px, 4px;
    padding:4px;
    width: 100%;
    height: 85%;
    overflow-x: hidden;
    overflow-y: auto;
    text-align:justify;
}
.letra{
    font-size: 12px;
}
.alto {
    height: 150px;
    display: inline-block;
}
.boton{
    background-color: #1c84c6;
    color: white;
    padding: 10px;
    border-color: #fff!important;
    width: 200px;
    cursor: pointer;
    transition: 0.5s ease-in;
    border: none;
    border-radius: 5px;
}
.boton:hover{
    background-color: #095280;
}
.farchivo{
    margin-bottom: -10px;
    cursor: pointer; color: gray; width: 100%;
    font-size: 11px;
    line-height: 80%;
    transition: 0.5 ease all;
    padding: 10px 10px;
}
.farchivo:hover{
    background-color: #7C7B89;
    color:white;
    border-radius: 5px;
}
/* ==== modo oscuro (generado) ==== */
body.theme-dark .ad-guia { color: #c2c6dc; }
body.theme-dark .ad-form { background: #171e49; border: 1px solid #414561; }
body.theme-dark .ad-etiqueta { color: #c2c6dc; }
body.theme-dark .ad-btn-sec { color: #ebeefd; background: #171e49; border-color: #414561; }
body.theme-dark .ad-btn-sec:hover { background: #1b2252; }
body.theme-dark .ad-btn-peligro { color: hsl(0,75%,74%); background: #171e49; border-color: hsla(0,70%,60%,.45); }
body.theme-dark .ad-btn-peligro:hover { background: hsla(0,86%,60%,.16); }
body.theme-dark .ad-subtitulo { color: #ebeefd; }
body.theme-dark .ad-cuenta { color: hsl(263,75%,74%); background: hsla(251,91%,60%,.16); }
body.theme-dark .ad-sin { color: #9aa3c7; }
body.theme-dark .ad-item { background: #171e49; border: 1px solid #414561; }
body.theme-dark .ad-item-titulo { color: #ebeefd; }
body.theme-dark .ad-chip { color: #c2c6dc; background: #222a5c; }
body.theme-dark .ad-item-fechas { color: #c2c6dc; }
body.theme-dark .ad-item-obs { color: #c2c6dc; }
body.theme-dark .ad-confirmar-icono { background: hsla(0,86%,60%,.16); color: hsl(0,75%,74%); }
body.theme-dark .ad-confirmar-titulo { color: #ebeefd; }
body.theme-dark .boton { border-color: #414561 !important; }
/* ==== fin modo oscuro ==== */
</style>
