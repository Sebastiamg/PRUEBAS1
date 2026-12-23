<template>
  <div class="mt-3">
    <div v-if="arregloAsignados.length > 0">
      <!--FILTROS: nivel y solucionario-->
      <vx-card class="nd-filtros">
        <div class="nd-fila">
          <span class="nd-etiqueta">Nivel</span>
          <fila-desplazable class="nd-botones">
            <vs-button v-for="n in niveles" :key="n.id" color="primary" :type="subnivel == n.id ? 'filled' : 'border'"
              @click="subnivel = n.id;fSolucionario=100;filtroDocumentos()">{{ n.nombre }} ({{ n.cantidad }})</vs-button>
          </fila-desplazable>
        </div>
        <div class="nd-fila">
          <span class="nd-etiqueta">Solucionario</span>
          <fila-desplazable class="nd-botones">
            <vs-button color="primary" :type="fSolucionario == 100 ? 'filled' : 'border'" @click="fSolucionario = 100;filtroDocumentos()">Todos ({{ sumaTotalSolucionario }})</vs-button>
            <vs-button color="primary" :type="fSolucionario == 0 ? 'filled' : 'border'" @click="fSolucionario = 0;filtroDocumentos()">Sin solucionario ({{ SumaSinSolucionario }})</vs-button>
            <vs-button color="primary" :type="fSolucionario == 1 ? 'filled' : 'border'" @click="fSolucionario = 1;filtroDocumentos()">Con solucionario ({{ SumaConSolucionario }})</vs-button>
          </fila-desplazable>
        </div>
      </vx-card>
      <listadoDocumentosVue
      :modoTarjetas="true"
      :arregloTemas="arregloTemas"
      :listaDatos="tmparregloAsignados"
      :desdeLibro="desdeLibro"
      :desdeCurso="desdeCurso"
      :setidasignatura="setidasignatura"
      :setnombreasignatura="setnombreasignatura"
      :codigoCurso="codigoCurso"
      />
    </div>
  </div>
</template>
<script>
import listadoDocumentosVue from '@/views/nee_documentos/components/listadoDocumentos'
export default{
  components:{
    listadoDocumentosVue,
  },
  data(){
    return{
      colorx:"#56979B",
      tmparregloAsignados:[],
      arregloTempSolucionario:[],
      subnivel:0,
      fSolucionario:100,
      activeListado:0,
    }
  },
  props:{
    arregloTemas:{
      type:Array,
      default:[]
    },
    arregloAsignados:{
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
  computed:{
    // posición de la pestaña activa (vs-tabs trabaja por índice)
    tabActiva(){
      const i = this.niveles.findIndex(n => n.id == this.subnivel)
      return i < 0 ? 0 : i
    },
    // Pestañas de nivel: solo las que tienen documentos (Todos siempre)
    niveles(){
      const lista = [
        { id: 0, nombre: 'Todos', cantidad: this.sumaTotal },
        { id: 1, nombre: 'Elemental', cantidad: this.SumaElemental },
        { id: 2, nombre: 'Media', cantidad: this.SumaMedia },
        { id: 3, nombre: 'Superior', cantidad: this.SumaSuperior },
        { id: 4, nombre: 'Bachillerato', cantidad: this.SumaBachillerato },
        { id: 5, nombre: 'Documentos generales', cantidad: this.SumaDocumentoGeneral },
      ]
      return lista.filter(n => n.id === 0 || n.cantidad > 0)
    },
    sumaTotal(){
      let me = this;
      let total = me.arregloAsignados.length
      return total
    },
    SumaElemental(){
      let me = this;
      let datos       = me.arregloAsignados.filter(p => (p.nee_subnivel == '1'));
      let resultado   = datos.length
      return resultado
    },
    SumaMedia(){
      let me = this;
      if(me.arregloAsignados.length > 0){
        let datos       = me.arregloAsignados.filter(p => (p.nee_subnivel == '2'));
        let resultado   = datos.length
        return resultado
      }
    },
    SumaSuperior(){
      let me = this;
      let datos       = me.arregloAsignados.filter(p => (p.nee_subnivel == '3'));
      let resultado   = datos.length
      return resultado
    },
    SumaBachillerato(){
      let me = this;
      let datos       = me.arregloAsignados.filter(p => (p.nee_subnivel == '4'));
      let resultado   = datos.length
      return resultado
    },
    SumaDocumentoGeneral(){
      let me = this;
      let datos       = me.arregloAsignados.filter(p => (p.nee_subnivel == '5'));
      let resultado   = datos.length
      return resultado
    },
    //SOLUCIONARIO
    sumaTotalSolucionario(){
      let me = this;
      let total = me.arregloTempSolucionario.length
      return total
    },
    SumaSinSolucionario(){
      let me = this;
      let datos       = me.arregloTempSolucionario.filter(p => (p.solucionario == '0'));
      let resultado   = datos.length
      return resultado
    },
    SumaConSolucionario(){
      let me = this;
      let datos       = me.arregloTempSolucionario.filter(p => (p.solucionario == '1'));
      let resultado   = datos.length
      return resultado
    },
  },
  mounted() {
    let me = this;
    me.filtroDocumentos()
  },
  methods: {
    filtroDocumentos(){
      let me = this
      me.tmparregloAsignados      = []
      me.arregloTempSolucionario  = []
      if(me.subnivel == '0') {
        let datos                     = me.arregloAsignados
        me.arregloTempSolucionario    = datos
        //todos en los radios de solucionario
        //100 significa que es todos con solucionario
        if(me.fSolucionario == '100')   me.tmparregloAsignados = datos
        else                            me.tmparregloAsignados = datos.filter(p => p.solucionario == me.fSolucionario)
        return
      }
      else{
        let datos                     = me.arregloAsignados.filter(p => p.nee_subnivel == me.subnivel)
        me.arregloTempSolucionario    = datos
        //todos en los radios de solucionario
        //100 significa que es todos con solucionario
        if(me.fSolucionario == '100')   me.tmparregloAsignados = datos
        else                            me.tmparregloAsignados = datos.filter(p => p.solucionario == me.fSolucionario)
        return
      }
    },
  },
}
</script>

<style scoped>
/* Solo acomodo: la tarjeta y los botones son de Vuexy */
.nd-filtros { margin-bottom: 16px; }
.nd-filtros >>> .vx-card__body { display: flex; flex-direction: column; gap: 12px; padding: 14px 18px; }
.nd-fila { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; }
.nd-etiqueta { flex: 0 0 96px; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.6; }
.nd-botones { flex: 1; min-width: 0; }
@media (max-width: 600px) { .nd-etiqueta { flex-basis: 100%; } }
</style>
