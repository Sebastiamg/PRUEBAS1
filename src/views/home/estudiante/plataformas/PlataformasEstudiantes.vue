<template>
  <div>
    <vx-card title="Otras Plataformas" v-if="arrayPlataformas.length > 0">
      <div class="platforms-grid">
        <div class="platform-card" v-for="(item,key) in arrayPlataformas" :key="key"
             :style="{animationDelay: (key * 0.08) + 's'}" @click="openLink(item)">
          <div class="logo-box">
            <img :src="$data_url+'archivos/configuracion/plataforma/'+item.url" :alt="item.nombre">
          </div>
          <h3 class="platform-name">{{item.nombre}}</h3>
          <span class="platform-btn">Ingresar</span>
        </div>
      </div>
    </vx-card>
  </div>
</template>
<script>
export default {
  data() {
    return{
      arrayPlataformas:[],
    }
  },
  mounted(){
    let me = this
    me.getPlattforms()
  },
  methods:{
    getPlattforms(){
      let me = this;
      this.$http.get(this.$server_url+'plataformas/plataformas')
      .then(function (res) {
        let datos = res.data
        me.arrayPlataformas = datos.filter(p => p.estado == 1)
      })
      .catch(function (error) {
        console.log(error + ' error');
      })
    },
    openLink(tr){
      let ruta = tr.link
      window.open(ruta,'_blank')
    },
  }
}
</script>
<style scoped>
.platforms-grid{
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 24px;
  padding: 8px 0 8px;
}
.platform-card{
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  padding: 26px 20px 22px;
  background: #fff;
  border: 1px solid rgba(0,0,0,0.06);
  border-radius: 18px;
  box-shadow: 0 4px 14px rgba(15,23,42,0.08);
  cursor: pointer;
  overflow: hidden;
  opacity: 0;
  animation: cardIn 0.5s ease forwards;
  transition: transform .25s ease, box-shadow .25s ease, border-color .25s ease;
}
.platform-card::before{
  content: "";
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 4px;
  background: rgba(var(--vs-primary),1);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform .3s ease;
}
.platform-card:hover{
  transform: translateY(-6px);
  box-shadow: 0 16px 32px rgba(var(--vs-primary),0.22);
  border-color: rgba(var(--vs-primary),0.35);
}
.platform-card:hover::before{
  transform: scaleX(1);
}
.logo-box{
  width: 130px;
  height: 130px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 16px;
  background: #f7f9fc;
  transition: transform .25s ease;
}
.platform-card:hover .logo-box{
  transform: scale(1.06);
}
.logo-box img{
  max-width: 100px;
  max-height: 100px;
  object-fit: contain;
}
.platform-name{
  margin: 0;
  font-size: 17px;
  font-weight: 700;
  text-align: center;
  color: rgba(var(--vs-primary),1);
}
.platform-btn{
  margin-top: auto;
  padding: 7px 18px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  color: rgba(var(--vs-primary),1);
  background: rgba(var(--vs-primary),0.1);
  transition: background .25s, color .25s;
}
.platform-card:hover .platform-btn{
  background: rgba(var(--vs-primary),1);
  color: #fff;
}
@keyframes cardIn{
  from{ opacity: 0; transform: translateY(16px); }
  to{ opacity: 1; transform: translateY(0); }
}
</style>


