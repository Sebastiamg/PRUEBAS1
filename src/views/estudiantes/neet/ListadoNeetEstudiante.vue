<template>
  <div
  >
    <!--LISTADO-->
    <!-- DOCENTE: tarjetas -->
    <div v-if="menu == 0 && userDocente" class="ln">
      <div class="ln-barra">
        <span class="ln-cantidad">{{ tareasFiltradas.length }} {{ tareasFiltradas.length === 1 ? 'tarea' : 'tareas' }}</span>
        <div v-if="arregloTareas.length > 0" class="ln-buscar">
          <feather-icon icon="SearchIcon" svgClasses="w-4 h-4" class="ln-buscar-icono" />
          <input v-model="busqueda" type="search" class="ln-buscar-input" placeholder="Buscar por nombre…" aria-label="Buscar tarea">
        </div>
      </div>

      <div v-if="!tareasFiltradas.length" class="ln-vacio">
        <span class="ln-vacio-icono"><feather-icon icon="SendIcon" svgClasses="w-6 h-6" /></span>
        <p class="ln-vacio-titulo">{{ arregloTareas.length ? 'No hay tareas que coincidan' : 'Aún no has enviado nada a este curso' }}</p>
        <p class="ln-vacio-texto">{{ arregloTareas.length ? 'Prueba con otra palabra.' : 'En «Material disponible» elige un documento y usa «Asignar al curso».' }}</p>
      </div>

      <ul v-else class="ln-lista">
        <li v-for="tr in tareasFiltradas" :key="tr.id" class="ln-tarjeta">
          <div class="ln-cab">
            <h3 class="ln-nombre">{{ tr.nombre_documento }}</h3>
            <span class="ln-chip">{{ tr.subnivel }}</span>
          </div>
          <dl class="ln-datos">
            <div><dt>Inicio</dt><dd>{{ tr.fecha_inicio }}</dd></div>
            <div><dt>Entrega</dt><dd>{{ tr.fecha_fin }}</dd></div>
            <div><dt>Enviadas</dt><dd>{{ tr.tarea.length }}</dd></div>
          </dl>
          <p v-if="tr.observacion" class="ln-obs">{{ tr.observacion }}</p>
          <div class="ln-acciones">
            <button type="button" class="ln-icono ln-icono-peligro" title="Quitar tarea del curso" aria-label="Quitar tarea del curso" @click="tarea = tr; f_confirmarDelete();"><feather-icon icon="TrashIcon" svgClasses="w-4 h-4" /></button>
            <span class="ln-espacio"></span>
            <button type="button" class="ln-btn ln-btn-sec" @click="tarea = tr; popupEditarTarea = true;"><feather-icon icon="EditIcon" svgClasses="w-4 h-4" /> Editar</button>
            <button type="button" class="ln-btn ln-btn-pri" @click="tarea = tr; menu = 1; id = tr.id"><feather-icon icon="EyeIcon" svgClasses="w-4 h-4" /> Revisar entregas</button>
          </div>
        </li>
      </ul>
    </div>
    <!--LISTADO-->
    <div v-if="menu == 0 && !userDocente">
      <vs-table max-items="10" search pagination :data="arregloTareas">
        <template slot="header">
            <vs-chip color="primary">Cantidad: <b> {{ arregloTareas.length }}</b></vs-chip>
        </template>
        <template slot="thead">
            <vs-th>Tarea</vs-th>
            <vs-th>Fechas</vs-th>
            <vs-th>Observación</vs-th>
            <vs-th v-if="userDocente">Tareas enviadas</vs-th>
            <vs-th colspan="2" style="width:100px;">Acciones</vs-th>
        </template>
        <template slot-scope="{data}">
          <vs-tr :key="indextr" v-for="(tr, indextr) in data">
            <vs-td>
              <b>Nombre:</b>
              <p>{{ tr.nombre_documento }}</p>
              <b>Nivel: </b>
              <br>
              <p style="margin-left: -3px;"> <vs-chip><b>{{ tr.subnivel }}</b></vs-chip></p><br><br>
            </vs-td>
            <vs-td>
              <b>Fecha inicio:</b>
              <p>{{ tr.fecha_inicio }}</p>
              <b>Fecha fin:</b>
              <p>{{ tr.fecha_fin }}</p>
            </vs-td>
            <vs-td height="30%" width="30%">
              <div class="overflow-y-auto h-24">
                {{ tr.observacion }}
              </div>
            </vs-td>
            <vs-td v-if="userDocente">
              {{ tr.tarea.length }}
            </vs-td>
            <vs-td align="center">
              <button class="btnV m-2" @click="tarea = tr; menu = 1; id = tr.id">
                <feather-icon icon="AirplayIcon" svgClasses="h-4 w-4" class="ml-2" style="position: inherit;top:3px" />
                <span class="ml-2">Revisar</span>
              </button>
              <button class="btnV ml-2 m-2" v-if="userDocente" @click="tarea = tr; popupEditarTarea = true;">
                <feather-icon icon="EditIcon" svgClasses="h-4 w-4" class="ml-2" style="position: inherit;top:3px" />
                <span class="ml-2">Editar</span>
              </button>
              <button class="btnV ml-2 m-2" v-if="userDocente" @click="tarea = tr; f_confirmarDelete();">
                <feather-icon icon="TrashIcon" svgClasses="h-4 w-4" class="ml-2" style="position: inherit;top:3px" />
                <span class="ml-2">Quitar tarea</span>
              </button>
            </vs-td>
          </vs-tr>
        </template>
      </vs-table>
    </div>
    <!--DETALLE-->
    <div v-if="menu == 1">
      <button v-if="userDocente" type="button" class="ln-volver" @click="menu = 0;"><feather-icon icon="ArrowLeftIcon" svgClasses="w-4 h-4" /> Volver al listado</button>
      <vs-button v-else @click="menu = 0;" class="mt-3"><span class="text">← Regresar</span></vs-button>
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
  export default {
    data() {
      return {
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
          acceptText:'Si, deseo quitar',
          cancelText:'Cancelar',
          title: `Confirmar`,
          text: 'Estas seguro de quitar la tarea?',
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
  .ln-barra { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
  .ln-cantidad { font-size: 0.85rem; font-weight: 600; color: #64748b; }
  .ln-buscar { position: relative; }
  .ln-buscar .ln-buscar-icono { position: absolute !important; left: 12px; top: 50%; display: flex; color: #94a3b8; pointer-events: none; transform: translateY(-50%); }
  .ln-buscar-input { width: 280px; max-width: 100%; height: 38px; padding: 6px 12px 6px 34px; font-family: inherit; font-size: 0.875rem; color: #0f172a; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; outline: none; }
  .ln-buscar-input:focus { border-color: #a78bfa; box-shadow: 0 0 0 3px rgba(167, 139, 250, 0.2); }
  .ln-vacio { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 32px 16px; text-align: center; border: 1px dashed #cbd5e1; border-radius: 16px; background: #fff; }
  .ln-vacio-icono { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 999px; background: #f5f3ff; color: #7c3aed; }
  .ln-vacio-titulo { margin: 0; font-weight: 600; color: #334155; }
  .ln-vacio-texto { margin: 0; max-width: 420px; font-size: 0.875rem; color: #64748b; }
  .ln-lista { display: grid; grid-template-columns: 1fr; gap: 14px; margin: 0; padding: 0; list-style: none; }
  .ln-tarjeta { display: flex; flex-direction: column; gap: 10px; padding: 16px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); transition: transform 0.15s ease, box-shadow 0.15s ease; }
  .ln-tarjeta:hover { transform: translateY(-2px); box-shadow: 0 6px 16px rgba(15, 23, 42, 0.08); }
  .ln-cab { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
  .ln-nombre { margin: 0; font-size: 1rem; font-weight: 600; line-height: 1.3; color: #0f172a; }
  .ln-chip { flex-shrink: 0; padding: 2px 10px; font-size: 0.72rem; font-weight: 600; color: #6d28d9; background: #f5f3ff; border-radius: 999px; }
  .ln-datos { display: flex; flex-wrap: wrap; gap: 8px 20px; margin: 0; }
  .ln-datos dt { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #94a3b8; }
  .ln-datos dd { margin: 0; font-size: 0.875rem; color: #334155; }
  .ln-obs { margin: 0; max-height: 4.5em; overflow-y: auto; font-size: 0.85rem; line-height: 1.45; color: #475569; }
  .ln-acciones { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: auto; padding-top: 12px; border-top: 1px solid #f1f5f9; }
  .ln-espacio { flex: 1; }
  .ln-btn { display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px; font-size: 0.82rem; font-weight: 500; border: 1px solid transparent; border-radius: 10px; cursor: pointer; }
  .ln-btn-pri { color: #fff; background: #7c3aed; }
  .ln-btn-pri:hover { background: #6d28d9; }
  .ln-btn-sec { color: #334155; background: #fff; border-color: #cbd5e1; }
  .ln-btn-sec:hover { background: #f8fafc; }
  .ln-icono { display: grid; place-items: center; width: 34px; height: 34px; color: #64748b; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; cursor: pointer; }
  .ln-icono-peligro:hover { color: #dc2626; border-color: #fecaca; background: #fef2f2; }
  .ln-volver { display: inline-flex; align-items: center; gap: 6px; margin-bottom: 12px; padding: 7px 14px 7px 10px; font-size: 0.875rem; font-weight: 500; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 999px; cursor: pointer; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06); }
  .ln-volver:hover { color: #6d28d9; background: #f5f3ff; border-color: #ddd6fe; }
  @media (min-width: 700px) { .ln-lista { grid-template-columns: repeat(2, 1fr); } }
  @media (min-width: 1100px) { .ln-lista { grid-template-columns: repeat(3, 1fr); } }
  .button-38 {
      background-color: #FFFFFF;
      border: 0;
      border-radius: 25px;
      box-sizing: border-box;
      color: #111827;
      font-family: "Inter var", ui-sans-serif, system-ui, -apple-system, system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji";
      font-size: .875rem;
      font-weight: 600;
      line-height: 1.25rem;
      padding: .75rem 1rem;
      text-align: center;
      text-decoration: none #D1D5DB solid;
      text-decoration-thickness: auto;
      box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
      cursor: pointer;
      user-select: none;
      -webkit-user-select: none;
      touch-action: manipulation;
  }

  .button-38:hover {
      background-color: rgb(249, 250, 251);
  }

  .button-38:focus {
      outline: 2px solid transparent;
      outline-offset: 2px;
  }

  .button-38:focus-visible {
      box-shadow: none;
  }

  /**Btn regresar */
  .button-48 {
      appearance: none;
      background-color: #FFFFFF;
      border-width: 0;
      box-sizing: border-box;
      color: #000000;
      cursor: pointer;
      display: inline-block;
      font-family: Clarkson, Helvetica, sans-serif;
      font-size: 14px;
      font-weight: 500;
      letter-spacing: 0;
      line-height: 1em;
      margin: 0;
      opacity: 1;
      outline: 0;
      padding: 1em 2.2em;
      position: relative;
      text-align: center;
      text-decoration: none;
      text-rendering: geometricprecision;
      text-transform: uppercase;
      transition: opacity 300ms cubic-bezier(.694, 0, 0.335, 1), background-color 100ms cubic-bezier(.694, 0, 0.335, 1), color 100ms cubic-bezier(.694, 0, 0.335, 1);
      user-select: none;
      -webkit-user-select: none;
      touch-action: manipulation;
      vertical-align: baseline;
      white-space: nowrap;
  }

  .button-48:before {
      animation: opacityFallbackOut .5s step-end forwards;
      backface-visibility: hidden;
      background-color: #EBEBEB;
      clip-path: polygon(-1% 0, 0 0, -25% 100%, -1% 100%);
      content: "";
      height: 100%;
      left: 0;
      position: absolute;
      top: 0;
      transform: translateZ(0);
      transition: clip-path .5s cubic-bezier(.165, 0.84, 0.44, 1), -webkit-clip-path .5s cubic-bezier(.165, 0.84, 0.44, 1);
      width: 100%;
  }

  .button-48:hover:before {
      animation: opacityFallbackIn 0s step-start forwards;
      clip-path: polygon(0 0, 101% 0, 101% 101%, 0 101%);
  }

  .button-48:after {
      background-color: #FFFFFF;
  }

  .button-48 span {
      z-index: 1;
      position: relative;
  }
  .link{
      font-weight: 700;
      text-decoration: underline;
      cursor: pointer;
      transition: 1s ease;
  }
  .link:hover{
      color: cornflowerblue;
  }
  /**ESTILOS BOTONES */
  .btnV{
      color:#3E4448;
      background-color:#EBF3F8;
      border: none;
      padding: 5px 10px;
      border-radius: 5px;
      font-weight: 100;
      font-size: 11px;
      transition: 0.5s ease;
      cursor: pointer;
  }
  .btnV:hover{
      color: #3EA0EA;
  }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .ln-cantidad { color: #c2c6dc; }
body.theme-dark .ln-buscar .ln-buscar-icono { color: #9aa3c7; }
body.theme-dark .ln-buscar-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .ln-buscar-input:focus { border-color: hsla(255,70%,60%,.45); }
body.theme-dark .ln-vacio { border: 1px dashed #414561; background: #171e49; }
body.theme-dark .ln-vacio-icono { background: hsla(250,100%,60%,.16); color: hsl(262,75%,74%); }
body.theme-dark .ln-vacio-titulo { color: #ebeefd; }
body.theme-dark .ln-vacio-texto { color: #c2c6dc; }
body.theme-dark .ln-tarjeta { background: #171e49; border: 1px solid #414561; }
body.theme-dark .ln-nombre { color: #ebeefd; }
body.theme-dark .ln-chip { color: hsl(263,75%,74%); background: hsla(250,100%,60%,.16); }
body.theme-dark .ln-datos dt { color: #9aa3c7; }
body.theme-dark .ln-datos dd { color: #ebeefd; }
body.theme-dark .ln-obs { color: #c2c6dc; }
body.theme-dark .ln-acciones { border-top: 1px solid #414561; }
body.theme-dark .ln-btn-sec { color: #ebeefd; background: #171e49; border-color: #414561; }
body.theme-dark .ln-btn-sec:hover { background: #1b2252; }
body.theme-dark .ln-icono { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .ln-icono-peligro:hover { color: hsl(0,75%,74%); border-color: hsla(0,70%,60%,.45); background: hsla(0,86%,60%,.16); }
body.theme-dark .ln-volver { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .ln-volver:hover { color: hsl(263,75%,74%); background: hsla(250,100%,60%,.16); border-color: hsla(251,70%,60%,.45); }
body.theme-dark .button-38 { background-color: #171e49; color: #ebeefd; }
body.theme-dark .button-48 { background-color: #171e49; color: #ebeefd; }
body.theme-dark .button-48:before { background-color: #222a5c; }
body.theme-dark .button-48:after { background-color: #171e49; }
body.theme-dark .btnV { color: #ebeefd; background-color: #222a5c; }
body.theme-dark .btnV:hover { color: hsl(206,75%,74%); }
/* ==== fin modo oscuro ==== */
</style>
