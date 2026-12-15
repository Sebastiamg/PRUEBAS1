<template>
  <div class="mt-3">
    <div v-if="arregloAsignados.length > 0">
      <!--FILTRO SUBNIVEL-->
      <div class="nd-tabs" role="tablist">
        <button v-for="n in niveles" :key="n.id" type="button" role="tab" class="nd-tab" :class="{ 'nd-tab-activa': subnivel == n.id }" :aria-selected="String(subnivel == n.id)"
          @click="subnivel = n.id;fSolucionario=100;filtroDocumentos()">
          {{ n.nombre }} <span class="nd-cuenta">{{ n.cantidad }}</span>
        </button>
      </div>
      <!--FILTRO SOLUCIONARIO-->
      <div class="nd-filtro" role="group" aria-label="Filtrar por solucionario">
        <span class="nd-filtro-etiqueta">Solucionario:</span>
        <button type="button" class="nd-chip" :class="{ 'nd-chip-activo': fSolucionario == 100 }" @click="fSolucionario = 100;filtroDocumentos()">Todos <b>{{ sumaTotalSolucionario }}</b></button>
        <button type="button" class="nd-chip" :class="{ 'nd-chip-activo': fSolucionario == 0 }" @click="fSolucionario = 0;filtroDocumentos()">Sin solucionario <b>{{ SumaSinSolucionario }}</b></button>
        <button type="button" class="nd-chip" :class="{ 'nd-chip-activo': fSolucionario == 1 }" @click="fSolucionario = 1;filtroDocumentos()">Con solucionario <b>{{ SumaConSolucionario }}</b></button>
      </div>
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
.nd-tabs { display: flex; gap: 4px; margin-bottom: 16px; overflow-x: auto; overflow-y: hidden; border-bottom: 1px solid #e2e8f0; }
/* sin barra de desplazamiento visible (se sigue pudiendo deslizar) */
.nd-tabs { scrollbar-width: none; -ms-overflow-style: none; }
.nd-tabs::-webkit-scrollbar { display: none; }
.nd-tab { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; margin-bottom: -1px; padding: 9px 14px; font-size: 0.875rem; font-weight: 500; color: #64748b; background: none; border: 0; border-bottom: 2px solid transparent; cursor: pointer; transition: color 0.15s ease, border-color 0.15s ease; }
.nd-tab:hover { color: #0f172a; }
.nd-tab-activa { color: #6d28d9; border-bottom-color: #7c3aed; font-weight: 600; }
.nd-cuenta { padding: 0 7px; font-size: 0.72rem; font-weight: 600; line-height: 1.4rem; color: #475569; background: #f1f5f9; border-radius: 999px; }
.nd-tab-activa .nd-cuenta { color: #6d28d9; background: #ede9fe; }
.nd-filtro { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 16px; }
.nd-filtro-etiqueta { margin-right: 2px; font-size: 0.8rem; font-weight: 600; color: #64748b; }
.nd-chip { display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; font-size: 0.82rem; font-weight: 500; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 999px; cursor: pointer; transition: border-color 0.15s ease, background 0.15s ease; }
.nd-chip:hover { border-color: #cbd5e1; }
.nd-chip b { font-weight: 700; color: #0f172a; }
.nd-chip-activo, .nd-chip-activo:hover { color: #fff; background: #7c3aed; border-color: #7c3aed; }
.nd-chip-activo b { color: #fff; }
</style>
