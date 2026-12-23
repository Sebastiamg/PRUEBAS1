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
      <vx-card v-else class="nm-vacio">
        <feather-icon icon="HeartIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="{ background: 'rgba(var(--vs-primary),.15)' }" />
        <p class="nm-vacio-titulo">Aún no tienes material asignado</p>
        <p class="nm-vacio-texto">Cuando se te asignen documentos de necesidades educativas, los verás aquí para compartirlos con tus cursos.</p>
      </vx-card>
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
/* Solo acomodo: la tarjeta vacía es de Vuexy */
.nm { max-width: 1100px; }
.nm-aviso { padding: 24px; text-align: center; font-size: 0.875rem; opacity: 0.7; }
.nm-vacio { text-align: center; }
.nm-vacio >>> .vx-card__body { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 32px 16px; }
.nm-vacio-titulo { margin: 0; font-weight: 600; }
.nm-vacio-texto { margin: 0; max-width: 420px; font-size: 0.875rem; opacity: 0.75; }
</style>
