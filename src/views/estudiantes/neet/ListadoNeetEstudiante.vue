<template>
  <div>
    <!--LISTADO-->
    <!-- Tarjetas (docente y estudiante) -->
    <div v-if="menu == 0" class="ln">
      <div class="ln-barra">
        <span class="ln-cantidad">{{ tareasFiltradas.length }} {{ tareasFiltradas.length === 1 ? 'tarea' : 'tareas' }}</span>
        <vs-input v-if="arregloTareas.length > 0" v-model="busqueda" icon-pack="feather" icon="icon-search" placeholder="Buscar por nombre…" aria-label="Buscar tarea" class="ln-buscar" />
        <ToggleVista v-if="!userDocente && tareasFiltradas.length > 1" v-model="vista" clave="neet-estudiante" class="ln-toggle" />
      </div>

      <vx-card v-if="!tareasFiltradas.length" class="ln-vacio">
        <vs-avatar color="primary" icon-pack="feather" icon="icon-send" size="48px" />
        <h5 class="ln-vacio-titulo">{{ arregloTareas.length ? 'No hay tareas que coincidan' : (userDocente ? 'Aún no has enviado nada a este curso' : 'No hay tareas en esta lista') }}</h5>
        <p class="ln-vacio-texto">{{ arregloTareas.length ? 'Prueba con otra palabra.' : (userDocente ? 'En «Material disponible» elige un documento y usa «Asignar al curso».' : 'Cuando tu docente te asigne actividades de necesidades educativas aparecerán aquí.') }}</p>
      </vx-card>

      <div v-else class="ln-lista" :class="{ 'ln-en-lista': !userDocente && vista === 'lista' }">
        <vx-card v-for="tr in tareasFiltradas" :key="tr.id" class="ln-tarjeta">
          <div class="ln-tarjeta-in">
            <div class="ln-cab">
              <h5 class="ln-nombre">{{ tr.nombre_documento }}</h5>
              <vs-chip v-if="tr.subnivel" color="primary" class="ln-chip">{{ tr.subnivel }}</vs-chip>
            </div>
            <vs-chip v-if="!userDocente" :color="tr.estadoTarea == 1 ? 'success' : 'warning'" class="ln-estado">
              <feather-icon :icon="tr.estadoTarea == 1 ? 'CheckCircleIcon' : 'ClockIcon'" svgClasses="w-4 h-4" class="mr-1" /> {{ tr.estadoTarea == 1 ? 'Finalizada' : 'Pendiente' }}
            </vs-chip>
            <dl class="ln-datos">
              <div><dt>Inicio</dt><dd>{{ tr.fecha_inicio }}</dd></div>
              <div><dt>Entrega</dt><dd>{{ tr.fecha_fin }}</dd></div>
              <div v-if="userDocente"><dt>Enviadas</dt><dd>{{ tr.tarea.length }}</dd></div>
            </dl>
            <p v-if="tr.observacion" class="ln-obs">{{ tr.observacion }}</p>
            <div class="ln-acciones">
              <vs-button v-if="userDocente" color="danger" type="border" radius icon-pack="feather" icon="icon-trash" title="Quitar tarea del curso" aria-label="Quitar tarea del curso" @click="tarea = tr; f_confirmarDelete();"></vs-button>
              <span class="ln-espacio"></span>
              <vs-button v-if="userDocente" color="primary" type="border" icon-pack="feather" icon="icon-edit" @click="tarea = tr; popupEditarTarea = true;">Editar</vs-button>
              <vs-button color="primary" icon-pack="feather" :icon="userDocente ? 'icon-eye' : 'icon-arrow-right'" @click="tarea = tr; menu = 1; id = tr.id">{{ userDocente ? 'Revisar entregas' : (tr.estadoTarea == 1 ? 'Ver tarea' : 'Abrir y entregar') }}</vs-button>
            </div>
          </div>
        </vx-card>
      </div>
    </div>
    <!--DETALLE-->
    <div v-if="menu == 1">
      <vs-button class="ln-volver" color="primary" type="border" icon-pack="feather" icon="icon-arrow-left" @click="menu = 0;">Volver al listado</vs-button>
      <DetalleTareaVue :tarea="tarea" :codigoCurso="codigoCurso"/>
    </div>
    <!--MODALES-->
    <vs-popup classContent="popup-example" :title="'Editar tarea'" :active.sync="popupEditarTarea">
      <InformacionTareaVue
      :usuario="usuario"
      v-if="popupEditarTarea"
      :tarea="tarea"
      :codigoCurso="codigoCurso"
      @changeRecharge="changeRecharge
      "/>
    </vs-popup>
  </div>
</template>
  <script>
  import DetalleTareaVue from './DetalleTarea.vue'
  import flatPickr from 'vue-flatpickr-component';
  import InformacionTareaVue from './components/InformacionTarea.vue';
  import 'flatpickr/dist/flatpickr.css';
  import axios from 'axios'
  import ToggleVista from '@/views/estudiantes/componentes/ToggleVista.vue'
  export default {
    data() {
      return {
        vista: 'cuadricula',
        id: 0,
        menu: 0,
        usuario: [],
        tarea: {},
        userDocente:false,
        popupEditarTarea:false,
        busqueda:'',
      }
    },
    components: {
      ToggleVista,
      flatPickr,
      DetalleTareaVue,
      InformacionTareaVue,
    },
    props:{
      codigoCurso:{
        type:String,
        default:'',
      },
      arregloTareas:{
        type:Array,
        default:[]
      },
      filtro:{
        type:Number,
        default:0
      },
      desdeCurso:{
        type:Number,
        default:0,
      }
    },
    computed:{
      tareasFiltradas(){
        const norm = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
        const q = norm(this.busqueda).trim()
        if (!q) return this.arregloTareas
        return this.arregloTareas.filter(t => norm([t.nombre_documento, t.subnivel, t.observacion].join(' ')).includes(q))
      },
    },
    watch:{
      filtro(results){
        let me = this;
        me.menu = 0
      },
      arregloTareas(results){
        let me = this;
        me.arregloTareas = results
      },
    },
    created() {
      let me = this;
      me.usuario          = JSON.parse(localStorage.getItem("usuario"))
      if(me.usuario.id_group == 6) me.userDocente = true
    },
    mounted() {
      let me = this;
      if(me.usuario.id_group == 6) me.userDocente = true
    },
    methods: {
      changeRecharge(e){
        let me = this;
        if(e == 1) {
          me.popupEditarTarea = false
          return
        }
        me.popupEditarTarea = false
        me.$emit('changeRecharge',true)
      },
      f_confirmarDelete(){
        this.$vs.dialog({
          type:'confirm',
          color: 'danger',
          acceptText:'Sí, quitar',
          cancelText:'Cancelar',
          title: `Confirmar`,
          text: '¿Seguro que quieres quitar la tarea?',
          accept:this.eliminarAsignacion
        })
      },
      eliminarAsignacion(){
        let me = this;
        let formData = new FormData();
        formData.append('eliminarAsignacionCurso','yes')
        formData.append('id',                      me.tarea.id)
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
              text: "Se quito la tarea correctamente correctamente",
              color: 'primary',
              iconPack: 'feather',
              icon: 'icon-alert-triangle'
            })
            me.$emit('changeRecharge',true)
          })
          .catch(function (error) { me.$vs.loading.close() })
      },
    }
  }
  </script>

  <style scoped>
  /* solo acomodo (los controles son Vuexy) */
  .ln-barra { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
  .ln-cantidad { font-size: 0.85rem; font-weight: 600; opacity: 0.7; }
  .ln-buscar { width: 280px; max-width: 100%; }
  .ln-toggle { margin-left: auto; }
  .ln-vacio >>> .vx-card__body { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 32px 16px; text-align: center; }
  .ln-vacio-titulo { margin: 0; }
  .ln-vacio-texto { margin: 0; max-width: 420px; font-size: 0.875rem; opacity: 0.7; }
  .ln-lista { display: grid; grid-template-columns: 1fr; gap: 14px; }
  .ln-tarjeta-in { display: flex; flex-direction: column; gap: 10px; height: 100%; }
  .ln-cab { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
  .ln-nombre { margin: 0; line-height: 1.3; }
  .ln-chip, .ln-estado { margin: 0; width: fit-content; flex-shrink: 0; }
  .ln-estado >>> .vs-chip--text, .ln-chip >>> .vs-chip--text { display: inline-flex; align-items: center; }
  .ln-datos { display: flex; flex-wrap: wrap; gap: 8px 20px; margin: 0; }
  .ln-datos dt { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.6; }
  .ln-datos dd { margin: 0; font-size: 0.875rem; }
  .ln-obs { margin: 0; max-height: 4.5em; overflow-y: auto; font-size: 0.85rem; line-height: 1.45; opacity: 0.8; }
  .ln-acciones { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: auto; padding-top: 12px; }
  .ln-espacio { flex: 1; }
  .ln-volver { margin-bottom: 12px; }
  /* Vista en lista (solo estudiante): fila compacta */
  .ln-en-lista { grid-template-columns: minmax(0, 1fr); gap: 10px; }
  .ln-en-lista .ln-tarjeta-in { flex-direction: row; flex-wrap: wrap; align-items: center; gap: 8px 18px; }
  .ln-en-lista .ln-cab { flex: 1 1 260px; min-width: 0; }
  .ln-en-lista .ln-obs { order: 5; flex: 1 1 100%; max-height: none; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; font-size: 0.8rem; }
  .ln-en-lista .ln-acciones { flex: 0 0 auto; margin-top: 0; padding-top: 0; }
  .ln-en-lista .ln-espacio { display: none; }
  @media (max-width: 639px) { .ln-en-lista .ln-acciones { flex: 1 1 100%; } .ln-en-lista .ln-acciones > * { flex: 1; } }
  @media (min-width: 700px) { .ln-lista:not(.ln-en-lista) { grid-template-columns: repeat(2, 1fr); } }
  @media (min-width: 1100px) { .ln-lista:not(.ln-en-lista) { grid-template-columns: repeat(3, 1fr); } }
  </style>
