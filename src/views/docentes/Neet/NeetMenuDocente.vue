<template>
  <div class="nm">
    <encabezado-curso titulo="Necesidades educativas" :subtitulo="'Asignatura: ' + setnombreasignatura" icono="HeartIcon" color="violeta" regresar-a="/docente/libro/desgloselibro" />

    <div v-if="menu == '0'">
      <div v-if="cargando" class="nm-aviso">Cargando…</div>
      <NeetDocenteVue
        v-else-if="arregloAsignados.length > 0"
        :arregloAsignados="arregloAsignados"
        :arregloTemas="arregloTemas"
        :desdeLibro="1"
        :setidasignatura="setidasignatura"
        :setnombreasignatura="setnombreasignatura"
      />
      <div v-else class="nm-vacio">
        <span class="nm-vacio-icono"><feather-icon icon="HeartIcon" svgClasses="w-6 h-6" /></span>
        <p class="nm-vacio-titulo">Aún no tienes material asignado</p>
        <p class="nm-vacio-texto">Cuando se te asignen documentos de necesidades educativas, los verás aquí para compartirlos con tus cursos.</p>
      </div>
    </div>
  </div>
</template>
<script>
import NeetDocenteVue from '@/views/home/neet/NeetDocente'
import NeetRepository from '@/repositories/NeetRepository'
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
export default {
  components:{
    NeetDocenteVue,
    EncabezadoCurso,
  },
  data(){
    return{
      menu:0,
      usuario:[],
      arregloAsignados:[],
      arregloTemas:[],
      setidasignatura:'',
      setnombreasignatura:'',
      cargando:true,
    }
  },
  created(){
    let me = this
    me.usuario = JSON.parse(localStorage.getItem("usuario"))
  },
  mounted() {
    let me = this
    me.getNecesidadesEducativas()
    me.setidasignatura      = localStorage.idasignatura
    me.setnombreasignatura  = localStorage.nombreasignatura
  },
  methods: {
    getNecesidadesEducativas(){
      let me = this
      const { idusuario,institucion_idInstitucion } = me.usuario
      NeetRepository.getNecesidadesEducativasxUsuario(idusuario,institucion_idInstitucion)
        .then( r => { me.arregloAsignados = r.data || []; me.cargando = false })
        .catch( () => { me.cargando = false })
    },
  },
}
</script>

<style scoped>
.nm { max-width: 1100px; }
.nm-aviso { padding: 24px; text-align: center; font-size: 0.875rem; color: #64748b; }
.nm-vacio { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 32px 16px; text-align: center; border: 1px dashed #cbd5e1; border-radius: 16px; background: #fff; }
.nm-vacio-icono { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 999px; background: #f5f3ff; color: #7c3aed; }
.nm-vacio-titulo { margin: 0; font-weight: 600; color: #334155; }
.nm-vacio-texto { margin: 0; max-width: 420px; font-size: 0.875rem; color: #64748b; }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .nm-aviso { color: #c2c6dc; }
body.theme-dark .nm-vacio { border: 1px dashed #414561; background: #171e49; }
body.theme-dark .nm-vacio-icono { background: hsla(250,100%,60%,.16); color: hsl(262,75%,74%); }
body.theme-dark .nm-vacio-titulo { color: #ebeefd; }
body.theme-dark .nm-vacio-texto { color: #c2c6dc; }
/* ==== fin modo oscuro ==== */
</style>
