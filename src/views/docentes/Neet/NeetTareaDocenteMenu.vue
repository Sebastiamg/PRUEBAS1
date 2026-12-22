<template>
  <div class="nt" id="knowledge-base-category-page">
    <encabezado-curso titulo="Necesidades educativas" icono="HeartIcon" color="violeta" regresar-a="/docente/desglose_curso">
      <template slot="subtitulo">
        <span v-if="setnombreasignatura">Asignatura: <b>{{ setnombreasignatura }}</b></span>
        <span v-if="codigoCurso" class="nt-codigo">Código <b>{{ codigoCurso }}</b></span>
      </template>
    </encabezado-curso>

    <!-- Secciones -->
    <div class="nt-tabs" role="tablist">
      <button type="button" role="tab" class="nt-tab" :class="{ 'nt-tab-activa': submenu == 0 }" :aria-selected="String(submenu == 0)" @click="irSubmenu(0)">
        <feather-icon icon="ListIcon" svgClasses="w-4 h-4" /> Material disponible
        <span class="nt-cuenta">{{ arregloAsignados.length }}</span>
      </button>
      <button type="button" role="tab" class="nt-tab" :class="{ 'nt-tab-activa': submenu == 1 }" :aria-selected="String(submenu == 1)" @click="irSubmenu(1)">
        <feather-icon icon="SendIcon" svgClasses="w-4 h-4" /> Enviado a este curso
      </button>
    </div>

    <!-- Listado de necesidades educativas -->
    <div v-if="submenu == 0">
      <NeetDocenteVue
        v-if="arregloAsignados.length > 0"
        :arregloAsignados="arregloAsignados"
        :arregloTemas="arregloTemas"
        :desdeLibro="1"
        :setidasignatura="setidasignatura"
        :setnombreasignatura="setnombreasignatura"
        :desdeCurso="1"
        :codigoCurso="codigoCurso"
      />
      <div v-else class="nt-vacio">
        <span class="nt-vacio-icono"><feather-icon icon="HeartIcon" svgClasses="w-6 h-6" /></span>
        <p class="nt-vacio-titulo">Aún no tienes material asignado</p>
        <p class="nt-vacio-texto">Cuando se te asignen documentos de necesidades educativas, los verás aquí para enviarlos a este curso.</p>
      </div>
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
        NeetRepository.getNecesidadesEducativasxUsuario(idusuario,institucion_idInstitucion).then( r => { me.arregloAsignados = r.data })
      },
    },
  }
  </script>

<style scoped>
.nt { max-width: 1100px; }
.nt-codigo { margin-left: 16px; }
.nt-codigo b { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; letter-spacing: 0.04em; }
.nt-tabs { display: flex; gap: 4px; margin-bottom: 20px; overflow-x: auto; overflow-y: hidden; border-bottom: 1px solid #e2e8f0; scrollbar-width: none; -ms-overflow-style: none; }
.nt-tabs::-webkit-scrollbar { display: none; }
.nt-tab { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; margin-bottom: -1px; padding: 10px 16px; font-size: 0.9rem; font-weight: 500; color: #64748b; background: none; border: 0; border-bottom: 2px solid transparent; cursor: pointer; transition: color 0.15s ease, border-color 0.15s ease; }
.nt-tab:hover { color: #0f172a; }
.nt-tab-activa { color: #6d28d9; border-bottom-color: #7c3aed; font-weight: 600; }
.nt-cuenta { padding: 0 7px; font-size: 0.72rem; font-weight: 600; line-height: 1.4rem; color: #475569; background: #f1f5f9; border-radius: 999px; }
.nt-tab-activa .nt-cuenta { color: #6d28d9; background: #ede9fe; }
.nt-vacio { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 32px 16px; text-align: center; border: 1px dashed #cbd5e1; border-radius: 16px; background: #fff; }
.nt-vacio-icono { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 999px; background: #f5f3ff; color: #7c3aed; }
.nt-vacio-titulo { margin: 0; font-weight: 600; color: #334155; }
.nt-vacio-texto { margin: 0; max-width: 420px; font-size: 0.875rem; color: #64748b; }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .nt-tabs { border-bottom: 1px solid #414561; }
body.theme-dark .nt-tab { color: #c2c6dc; }
body.theme-dark .nt-tab:hover { color: #ebeefd; }
body.theme-dark .nt-tab-activa { color: hsl(263,75%,74%); }
body.theme-dark .nt-cuenta { color: #c2c6dc; background: #222a5c; }
body.theme-dark .nt-tab-activa .nt-cuenta { color: hsl(263,75%,74%); background: hsla(251,91%,60%,.16); }
body.theme-dark .nt-vacio { border: 1px dashed #414561; background: #171e49; }
body.theme-dark .nt-vacio-icono { background: hsla(250,100%,60%,.16); color: hsl(262,75%,74%); }
body.theme-dark .nt-vacio-titulo { color: #ebeefd; }
body.theme-dark .nt-vacio-texto { color: #c2c6dc; }
/* ==== fin modo oscuro ==== */
</style>
