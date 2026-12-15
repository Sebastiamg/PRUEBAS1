<template>
  <div class="nt" id="knowledge-base-category-page">
    <!-- Regresar -->
    <button type="button" class="nt-volver" title="Regresar a la pantalla anterior" aria-label="Regresar a la pantalla anterior" @click="volver">
      <feather-icon icon="ArrowLeftIcon" svgClasses="w-5 h-5" /> Regresar
    </button>

    <!-- Encabezado -->
    <div class="nt-cab">
      <span class="nt-cab-icono"><feather-icon icon="HeartIcon" svgClasses="w-6 h-6" /></span>
      <div class="nt-cab-texto">
        <h1 class="nt-titulo">Necesidades educativas</h1>
        <p class="nt-sub">
          <span v-if="setnombreasignatura">Asignatura: <b>{{ setnombreasignatura }}</b></span>
          <span v-if="codigoCurso" class="nt-codigo">Código <b>{{ codigoCurso }}</b></span>
        </p>
      </div>
    </div>

    <!-- Secciones -->
    <div class="nt-tabs" role="tablist">
      <button type="button" role="tab" class="nt-tab" :class="{ 'nt-tab-activa': submenu == 0 }" :aria-selected="String(submenu == 0)" @click="irSubmenu(0)">
        <feather-icon icon="ListIcon" svgClasses="w-4 h-4" /> Listado de necesidades educativas
        <span class="nt-cuenta">{{ arregloAsignados.length }}</span>
      </button>
      <button type="button" role="tab" class="nt-tab" :class="{ 'nt-tab-activa': submenu == 1 }" :aria-selected="String(submenu == 1)" @click="irSubmenu(1)">
        <feather-icon icon="SendIcon" svgClasses="w-4 h-4" /> Tareas o recursos enviados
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
      <p v-else class="nt-vacio">No tienes material de necesidades educativas asignado.</p>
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
  export default {
    components: {
      'v-select': vSelect,
      NeetDocenteVue,
      ListadoNeetEstudianteVue,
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
.nt-volver { display: inline-flex; align-items: center; gap: 6px; margin-bottom: 12px; padding: 7px 14px 7px 10px; font-size: 0.875rem; font-weight: 500; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 999px; cursor: pointer; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06); transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease; }
.nt-volver:hover { color: #0369a1; background: #f0f9ff; border-color: #bae6fd; }
.nt-cab { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; }
.nt-cab-icono { flex-shrink: 0; display: grid; place-items: center; width: 46px; height: 46px; color: #6d28d9; background: #f5f3ff; border-radius: 12px; }
.nt-cab-texto { min-width: 0; }
.nt-titulo { margin: 0; font-size: 1.4rem; font-weight: 600; letter-spacing: -0.01em; color: #0f172a; }
.nt-sub { display: flex; flex-wrap: wrap; gap: 4px 16px; margin: 2px 0 0; font-size: 0.875rem; color: #64748b; }
.nt-sub b { color: #334155; }
.nt-codigo b { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; letter-spacing: 0.04em; }

.nt-tabs { display: flex; gap: 4px; margin-bottom: 20px; overflow-x: auto; overflow-y: hidden; border-bottom: 1px solid #e2e8f0; }
/* sin barra de desplazamiento visible (se sigue pudiendo deslizar) */
.nt-tabs { scrollbar-width: none; -ms-overflow-style: none; }
.nt-tabs::-webkit-scrollbar { display: none; }
.nt-tab { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; margin-bottom: -1px; padding: 10px 16px; font-size: 0.9rem; font-weight: 500; color: #64748b; background: none; border: 0; border-bottom: 2px solid transparent; cursor: pointer; transition: color 0.15s ease, border-color 0.15s ease; }
.nt-tab:hover { color: #0f172a; }
.nt-tab-activa { color: #0369a1; border-bottom-color: #0284c7; font-weight: 600; }
.nt-cuenta { padding: 0 7px; font-size: 0.72rem; font-weight: 600; line-height: 1.4rem; color: #475569; background: #f1f5f9; border-radius: 999px; }
.nt-tab-activa .nt-cuenta { color: #0369a1; background: #e0f2fe; }
.nt-vacio { margin: 0; padding: 28px 16px; text-align: center; font-size: 0.875rem; color: #64748b; border: 1px dashed #cbd5e1; border-radius: 12px; }
</style>
