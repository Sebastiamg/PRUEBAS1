<template>
  <div class="ne-menu">
    <encabezado-curso titulo="Necesidades educativas" :subtitulo="subtitulo" icono="HeartIcon" color="rosa" regresar-a="/estudiante/cursos" />

    <!-- Filtro de tareas -->
    <vs-tabs :value="filtro" class="ne-tabs" @input="alCambiarPestana">
      <vs-tab v-for="t in pestanas" :key="t.valor" :label="t.texto" icon-pack="feather" :icon="t.icono"></vs-tab>
    </vs-tabs>

    <ListadoNeetEstudianteVue :filtro="filtro" :codigoCurso="codigoCurso" :arregloTareas="arregloTareas"/>
  </div>
</template>
<script>
import ListadoNeetEstudianteVue from './ListadoNeetEstudiante.vue';
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
export default{
  data(){
      return{
        filtro:0,
        usuario:[],
        arregloTareas:[],
        codigoCurso:'',
        setnombreasignatura:'',
        pestanas: [
          { valor: 0, texto: 'Pendientes', icono: 'icon-clock' },
          { valor: 1, texto: 'Finalizadas', icono: 'icon-check-circle' },
          { valor: 2, texto: 'Todas', icono: 'icon-list' },
        ],
      }
  },
  components:{
    ListadoNeetEstudianteVue,
    EncabezadoCurso,
  },
  computed: {
    subtitulo() {
      return [this.setnombreasignatura, this.codigoCurso ? 'Código ' + this.codigoCurso : ''].filter(Boolean).join(' · ')
    },
  },
  created() {
    let me                  = this
    me.usuario              = JSON.parse(localStorage.getItem("usuario"))
    me.codigoCurso          = localStorage.codigo_curso
    me.setnombreasignatura  = localStorage.nombreasignatura
  },
  mounted() {
    let me = this;
    me.getRecurso()
  },
  methods: {
    // las pestañas (vs-tabs) devuelven su posición, que coincide con el valor del filtro
    alCambiarPestana(valor){
      if (valor !== this.filtro) this.cambiarFiltro(valor)
    },
    cambiarFiltro(valor){
      let me = this;
      me.filtro = valor
      localStorage.setItem('menuSelect',me.filtro)
      me.getRecurso()
    },
    getRecurso() {
      let me = this;
      me.$vs.loading()
      var url = ""
      url = this.$server_url + 'neetTema?tareaNeetEstudiante=yes&codigoCurso='+me.codigoCurso+'&idusuario='+me.usuario.idusuario
      this.$http.get(url)
        .then(res => {
          me.$vs.loading.close()
          let datos = res.data
          if(me.filtro == 0 || me.filtro == 1){
            me.arregloTareas = datos.filter(p => p.estadoTarea == me.filtro)
            return
          }else{
            me.arregloTareas = datos
          }
        })
        .catch(error => {
            console.log(error)
            me.$vs.loading.close()
        })
    },
  },
}
</script>

<style scoped>
.ne-tabs { margin-bottom: 16px; }
</style>
