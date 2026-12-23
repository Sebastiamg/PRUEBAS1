<template>
    <div>
        <!--DATOS DE LAS RESPUESTAS Y FILES-->
        <vx-card v-for="(tr,key) in arregloRespuestas" :key="key" card-border no-shadow class="ne-resp">
            <div class="ne-resp-cab">
                <vs-avatar color="primary" icon-pack="feather" icon="icon-user" size="34px" class="flex-shrink-0" />
                <div class="ne-resp-quien">
                    <p class="ne-resp-nombre">{{ tr.mensajero.toUpperCase() }}</p>
                    <small class="ne-resp-hora">{{ elapsedTime(tr.created_at) }}</small>
                </div>
                <vs-button v-if="usuario.id_group == 4" color="danger" type="border" size="small" icon-pack="feather" icon="icon-trash" @click="ObjectSelected=tr;f_confirmarDelete();">Eliminar respuesta</vs-button>
            </div>
            <div class="ne-resp-bloque">
                <span class="ne-resp-et">Mensaje</span>
                <div class="ne-resp-texto" v-html="tr.mensaje"></div>
            </div>
            <div v-if="tr.files.length > 0" class="ne-resp-bloque">
                <span class="ne-resp-et">Archivos adjuntos</span>
                <div class="ne-archivos">
                    <vs-button v-for="(item,key) in tr.files" :key="key" type="border" color="primary" size="small" icon-pack="feather" icon="icon-download" :title="'Descargar ' + item.nombre" @click="descargar_archivo(item)">{{ item.nombre.substring(0,28) }}</vs-button>
                </div>
            </div>
        </vx-card>
        <!--CALIFICAR-->
        <div v-if="userDocente" class="ne-calificar">
            <span class="ne-resp-et"><feather-icon icon="FileIcon" svgClasses="h-4 w-4" class="mr-1" /> Calificación</span>
            <vs-input-number color="success" v-model="calificacion"/>
            <vs-button color="primary" icon-pack="feather" icon="icon-check" @click="guardarCalificacion()">Calificar</vs-button>
        </div>
    </div>
</template>
<script>
import axios from 'axios'
import html2pdf from "html2pdf.js"
export default{
    data(){
        return{
            id:0,
            counterDanger: false,
            attachmentArray:[],
            usuario:[],
            calificacion:'0',
            ObjectSelected:'',
        }
    },
    created(){
        let me = this
        me.usuario = JSON.parse(localStorage.getItem("usuario"))
    },
    // mounted(){
    //     let me = this;
    //     let preCalificacion =  me.estudianteTarea.tarea[0].calificacion
    //     if(preCalificacion == null || preCalificacion == "null"){
    //         me.calificacion = 0
    //     }else{
    //         me.calificacion = preCalificacion
    //     }
    // },
    mounted() {
      let me = this;

      if (
          me.estudianteTarea &&
          Array.isArray(me.estudianteTarea.tarea) &&
          me.estudianteTarea.tarea.length > 0
      ) {
          let preCalificacion = me.estudianteTarea.tarea[0].calificacion;

          if (
              preCalificacion === null ||
              preCalificacion === "null" ||
              preCalificacion === undefined ||
              preCalificacion === "" ||
              (typeof preCalificacion === "object" && Object.keys(preCalificacion).length === 0)
          ) {
              me.calificacion = 0;
          } else {
              me.calificacion = preCalificacion;
          }
      } else {
          // Si no hay tarea o está vacía, también asignamos 0 por seguridad
          me.calificacion = 0;
      }
    },
    props:{
        arregloRespuestas:{
            type:Array,
            default:[]
        },
        userDocente:{
            type:Boolean,
            default:false,
        },
        estudianteTarea:{
            type:Object,
            default:function(){
              return {}
            }
        },
    },
    methods:{
        descargar_archivo(item){
            let me = this
            window.open(this.$data_url+'archivos/neetFiles/tareas/' + item.archivo, '_blank');
        },
        elapsedTime(startTime) {
            const x = new Date(startTime)
            const now = new Date()
            let timeDiff = now - x
            timeDiff /= 1000
            const seconds = Math.round(timeDiff)
            timeDiff = Math.floor(timeDiff / 60)
            const minutes = Math.round(timeDiff % 60)
            timeDiff = Math.floor(timeDiff / 60)
            const hours = Math.round(timeDiff % 24)
            timeDiff = Math.floor(timeDiff / 24)
            const days = Math.round(timeDiff % 365)
            timeDiff = Math.floor(timeDiff / 365)
            const years = timeDiff
            if (years > 0) {
                return `${years + (years > 1 ? ' Años ' : ' Año ')}`
            } else if (days > 0) {
                return `Hace ${days + (days > 1 ? ' Días ' : ' Día ')}`
            } else if (hours > 0) {
                return `Hace ${hours + (hours > 1 ? ' Horas ' : ' Hora ')}`
            } else if (minutes > 0) {
                return `Hace ${minutes + (minutes > 1 ? ' Minutos ' : ' Minuto ')}`
            } else if (seconds > 0) {
                return 'Hace '+ seconds + (seconds > 1 ? ' segundos' : 'justo ahora')
            }
            return ' Justo Ahora '
        },
        guardarCalificacion(){
            let me = this
            let formData = new FormData();
            formData.append('calificarTarea',   'yes')
            formData.append('id',               me.estudianteTarea.tarea[0].id);
            formData.append('calificacion',     me.calificacion);
            me.$vs.loading()
            this.$http.post(this.$server_url+'neetTema', formData)
            .then(res => {
            me.$vs.loading.close()
            me.$vs.notify({
                text:res.data.message,
                color:'success',
                iconPack: 'feather',
                icon:'icon-check'})
            })
            me.$emit('recharge',true)
        },
        f_confirmarDelete(){
          let me = this;
           this.$vs.dialog({
            type: 'confirm',
            color: 'danger',
            title: 'Eliminar respuesta',
            text: '¿Seguro que quieres eliminar tu respuesta? Esta acción no se puede deshacer.',
            accept: this.f_eliminarRespuesta,
            acceptText: 'Eliminar respuesta',
            cancelText: 'Cancelar',
          })
        },
        f_eliminarRespuesta(){
          let me = this;
          let formData = new FormData();
          formData.append('tarea_id', me.ObjectSelected.neet_tareas_id);
          formData.append('id', me.ObjectSelected.id);
          me.$vs.loading();

          axios.post(this.$data_url + 'api/eliminarRespuestaNeet', formData)
            .then(function (res) {
              me.$vs.loading.close();
              if(res.data.status == 0){
                me.$vs.notify({
                  text: res.data.message,
                  color: 'danger',
                  iconPack: 'feather',
                  icon: 'icon-alert-triangle',
                  time:5000
                });
                return;
              }
              me.$vs.notify({
                text: "Se elimino correctamente",
                color: 'success',
                iconPack: 'feather',
                icon: 'icon-check'
              });
              me.$emit('recharge',true)
            })
            .catch(function (error) {
              me.$vs.loading.close();

              // Captura y muestra el mensaje del backend si está disponible
              if (error.response && error.response.data) {
                let msg = error.response.data.message || 'Error inesperado.';
                me.$vs.notify({
                  text: 'Error: ' + msg,
                  color: 'danger',
                  iconPack: 'feather',
                  icon: 'icon-alert-circle'
                });
              } else {
                me.$vs.notify({
                  text: 'Ocurrió un error desconocido al eliminar la respuesta de la tarea.',
                  color: 'danger',
                  iconPack: 'feather',
                  icon: 'icon-alert-circle'
                });
              }
            });
        },
    }
}
</script>
<style scoped>
/* solo acomodo */
.ne-resp { margin-top: 14px; }
.ne-resp-cab { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
.ne-resp-quien { flex: 1; min-width: 0; }
.ne-resp-nombre { margin: 0; font-size: 0.85rem; font-weight: 700; }
.ne-resp-hora { font-size: 0.75rem; opacity: 0.6; }
.ne-resp-bloque { display: flex; flex-direction: column; gap: 6px; margin-top: 10px; }
.ne-resp-et { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.7; }
.ne-resp-texto { font-size: 0.9rem; line-height: 1.55; overflow-wrap: anywhere; }
.ne-archivos { display: flex; flex-wrap: wrap; gap: 8px; }
.ne-calificar { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 12px; margin-top: 14px; }
</style>
