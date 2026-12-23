<template>
  <div class="nt" id="knowledge-base-category-page">
    <encabezado-curso titulo="Necesidades educativas" icono="HeartIcon" color="violeta" regresar-a="/docente/desglose_curso">
      <template slot="subtitulo">
        <span v-if="setnombreasignatura">Asignatura: <b>{{ setnombreasignatura }}</b></span>
        <span v-if="codigoCurso" class="nt-codigo">Código <b>{{ codigoCurso }}</b></span>
      </template>
    </encabezado-curso>

    <!-- Secciones -->
    <vs-tabs :value="submenu" class="nt-tabs" @input="alCambiarPestana">
      <vs-tab :label="'Material disponible (' + arregloAsignados.length + ')'" icon-pack="feather" icon="icon-list"></vs-tab>
      <vs-tab label="Enviado a este curso" icon-pack="feather" icon="icon-send"></vs-tab>
    </vs-tabs>

    <!-- Listado de necesidades educativas -->
    <div v-if="submenu == 0">
      <div v-if="!materialCargado" class="nt-esqueletos" aria-busy="true" aria-label="Cargando material">
        <div class="nt-esq nt-esq-filtros"></div>
        <div class="nt-esq-grid"><div v-for="n in 4" :key="n" class="nt-esq nt-esq-tarjeta"></div></div>
      </div>
      <NeetDocenteVue
        v-else-if="arregloAsignados.length > 0"
        :arregloAsignados="arregloAsignados"
        :arregloTemas="arregloTemas"
        :desdeLibro="1"
        :setidasignatura="setidasignatura"
        :setnombreasignatura="setnombreasignatura"
        :desdeCurso="1"
        :codigoCurso="codigoCurso"
      />
      <vx-card v-else class="nt-vacio">
        <feather-icon icon="HeartIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="{ background: 'rgba(var(--vs-primary),.15)' }" />
        <p class="nt-vacio-titulo">Aún no tienes material asignado</p>
        <p class="nt-vacio-texto">Cuando se te asignen documentos de necesidades educativas, los verás aquí para enviarlos a este curso.</p>
      </vx-card>
    </div>

    <!-- Tareas enviadas -->
    <div v-if="submenu == 1">
      <ListadoNeetEstudianteVue
        :codigoCurso="codigoCurso"
        :arregloTareas="arregloTareas"
        @changeRecharge="changeRecharge"
      />
    </div>
  </div>
</template>

  <script>
  import Vue from 'vue'
  import axios from 'axios'
  import vSelect from 'vue-select'
  Vue.use(axios)
  import NeetDocenteVue from '@/views/home/neet/NeetDocente'
  import ListadoNeetEstudianteVue from '../../estudiantes/neet/ListadoNeetEstudiante.vue'
  import NeetRepository from '@/repositories/NeetRepository'
  import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
  export default {
    components: {
      'v-select': vSelect,
      NeetDocenteVue,
      ListadoNeetEstudianteVue,
      EncabezadoCurso,
    },
    data() {
      return {
        id: 0,
        usuario: [],
        codigoCurso:'',
        submenu:0,
        filtro:0,
        arregloTareas:[],
        arregloAsignados:[],
        materialCargado:false,
        arregloTemas:[],
        setidasignatura:'',
        setnombreasignatura:'',
      }
    },
    created() {
      let me = this;
      this.usuario = JSON.parse(localStorage.getItem('usuario'));
      me.codigoCurso          = localStorage.codigo
    },
    mounted(){
      let me = this;
      me.getNecesidadesEducativas()
      me.setidasignatura      = localStorage.idasignatura
      me.setnombreasignatura  = localStorage.nombreasignatura
    },
    methods: {
      // Flecha: vuelve a la pantalla en la que estaba
      volver(){
        if(window.history.length > 1) this.$router.back()
        else this.$router.push('/docente/desglose_curso')
      },
      // las pestañas (vs-tabs) devuelven su posición, que coincide con la sección
      alCambiarPestana(n){
        if (n !== this.submenu) this.irSubmenu(n)
      },
      irSubmenu(n){
        let me = this;
        me.filtro = n
        localStorage.setItem('menuSelect',me.filtro)
        me.submenu = n
        if(n == 0) me.getNecesidadesEducativas()
        else me.getRecurso()
      },
      changeRecharge(){
        let me = this;
        me.getRecurso()
      },
      getRecurso() {
        let me = this;
        me.$vs.loading()
        var url = ""
        url = this.$server_url + 'neetTema?tareaNeetEstudiante=yes&codigoCurso='+me.codigoCurso+'&id_group='+me.usuario.id_group
        this.$http.get(url)
          .then(res => {
            me.$vs.loading.close()
            let datos = res.data
            me.arregloTareas = datos
          })
          .catch(error => {
            console.log(error)
            me.$vs.loading.close()
          })
      },
      getNecesidadesEducativas(){
        let me = this
        const { idusuario,institucion_idInstitucion } = me.usuario
        NeetRepository.getNecesidadesEducativasxUsuario(idusuario,institucion_idInstitucion).then( r => { me.arregloAsignados = r.data; me.materialCargado = true }).catch(() => { me.materialCargado = true })
      },
    },
  }
  </script>

<style scoped>
/* Solo acomodo: pestañas y tarjeta vacía son de Vuexy */
.nt { max-width: 1100px; }
.nt-codigo { margin-left: 16px; }
.nt-codigo b { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; letter-spacing: 0.04em; }
.nt-tabs { margin-bottom: 16px; }
/* las pestañas no llevan contenido propio: se quita el hueco que dejan debajo */
.nt-tabs >>> .con-slot-tabs { display: none; }
.nt-esqueletos { display: flex; flex-direction: column; gap: 14px; }
.nt-esq { border-radius: 6px; background: rgba(128, 128, 128, 0.15); animation: nt-pulso 1.2s ease-in-out infinite; }
.nt-esq-filtros { height: 104px; }
.nt-esq-grid { display: grid; grid-template-columns: 1fr; gap: 14px; }
.nt-esq-tarjeta { height: 210px; }
@keyframes nt-pulso { 50% { opacity: 0.5; } }
@media (min-width: 1100px) { .nt-esq-grid { grid-template-columns: repeat(2, 1fr); } }
.nt-vacio { text-align: center; }
.nt-vacio >>> .vx-card__body { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 32px 16px; }
.nt-vacio-titulo { margin: 0; font-weight: 600; }
.nt-vacio-texto { margin: 0; max-width: 420px; font-size: 0.875rem; opacity: 0.75; }
</style>
