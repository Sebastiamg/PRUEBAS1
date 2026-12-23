<template>
  <div class="le">
    <EncabezadoCurso titulo="Otras plataformas" subtitulo="Entra a las plataformas de tu colegio con un solo clic." icono="GridIcon" color="violeta" regresar-a="/home" :con-regresar="false" />

    <!-- Buscador -->
    <div v-if="arrayPlataformas.length > 1" class="le-barra">
      <vs-input v-if="arrayPlataformas.length > 6" v-model="texto" icon-pack="feather" icon="icon-search" placeholder="Buscar plataforma…" aria-label="Buscar plataforma" class="le-buscar" />
      <ToggleVista v-model="vista" clave="plataformas" class="le-toggle" />
    </div>

    <!-- Cargando -->
    <div v-if="cargando" class="platforms-grid" :class="{ 'pl-lista': vista === 'lista' }" aria-busy="true">
      <div v-for="i in 6" :key="i" class="le-esqueleto"></div>
    </div>

    <!-- Con plataformas -->
    <template v-else-if="arrayPlataformas.length > 0">
      <div v-if="filtradas.length" class="platforms-grid" :class="{ 'pl-lista': vista === 'lista' }">
        <vx-card class="platform-card" v-for="(item,key) in filtradas" :key="item.id || key" role="link" tabindex="0"
             :aria-label="'Ingresar a ' + item.nombre" @click="openLink(item)" @keyup.enter.self="openLink(item)">
          <div class="pl-int">
            <div class="logo-box">
              <img :src="$data_url+'archivos/configuracion/plataforma/'+item.url" :alt="item.nombre" @error="$event.target.style.visibility = 'hidden'">
            </div>
            <h3 class="platform-name">{{item.nombre}}</h3>
            <vs-button class="platform-btn" type="border" color="primary" @click.stop="openLink(item)">Ingresar</vs-button>
          </div>
        </vx-card>
      </div>
      <vx-card v-else>
        <div class="le-estado">
          <feather-icon icon="SearchIcon" svgClasses="w-8 h-8" class="le-estado-icono" />
          <p class="le-estado-titulo">No encontramos esa plataforma</p>
          <vs-button type="border" color="primary" @click="texto = ''">Ver todas</vs-button>
        </div>
      </vx-card>
    </template>

    <!-- Error -->
    <vx-card v-else-if="error">
      <div class="le-estado">
        <feather-icon icon="WifiOffIcon" svgClasses="w-8 h-8" class="le-estado-icono" />
        <p class="le-estado-titulo">No pudimos cargar las plataformas</p>
        <p class="le-estado-detalle">Revisa tu internet e inténtalo otra vez.</p>
        <vs-button type="filled" color="primary" icon-pack="feather" icon="icon-refresh-cw" @click="getPlattforms()">Reintentar</vs-button>
      </div>
    </vx-card>

    <!-- Sin plataformas -->
    <vx-card v-else>
      <div class="le-estado">
        <feather-icon icon="GridIcon" svgClasses="w-8 h-8" class="le-estado-icono" />
        <p class="le-estado-titulo">Aún no hay otras plataformas</p>
        <p class="le-estado-detalle">Cuando tu colegio active una plataforma aparecerá aquí.</p>
      </div>
    </vx-card>
  </div>
</template>
<script>
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
import ToggleVista from '@/views/estudiantes/componentes/ToggleVista.vue'
export default {
  components: { EncabezadoCurso, ToggleVista },
  data() {
    return{
      vista: 'cuadricula',
      arrayPlataformas:[],
      texto: '',
      cargando: true,
      error: false,
    }
  },
  computed: {
    // Plataformas que coinciden con la búsqueda (sin importar tildes ni mayúsculas)
    filtradas() {
      const q = this.normalizar(this.texto)
      if (!q) return this.arrayPlataformas
      return this.arrayPlataformas.filter(p => this.normalizar(p.nombre).includes(q))
    },
  },
  mounted(){
    let me = this
    me.getPlattforms()
  },
  methods:{
    normalizar(t) {
      return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
    },
    getPlattforms(){
      let me = this;
      me.cargando = true
      me.error = false
      this.$http.get(this.$server_url+'plataformas/plataformas')
      .then(function (res) {
        let datos = res.data
        me.arrayPlataformas = datos.filter(p => p.estado == 1)
        me.cargando = false
      })
      .catch(function (error) {
        me.cargando = false
        me.error = true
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
/* Solo acomodo: tarjetas, botones y buscador son componentes de Vuexy */
.platforms-grid{ display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 20px; padding: 4px 0; }
.platform-card{ margin-bottom: 0; cursor: pointer; text-align: center; transition: transform .25s ease, box-shadow .25s ease; }
.platform-card:hover{ transform: translateY(-4px); box-shadow: 0 12px 26px rgba(var(--vs-primary),0.22); }
.platform-card:focus-visible{ outline: 2px solid rgba(var(--vs-primary), 1); outline-offset: 2px; }
.pl-int{ display: flex; flex-direction: column; align-items: center; gap: 12px; }
.logo-box{ width: 130px; height: 130px; display: flex; align-items: center; justify-content: center; border-radius: 16px; background: #f7f9fc; }
.logo-box img{ max-width: 100px; max-height: 100px; object-fit: contain; }
.platform-name{ margin: 0; font-size: 17px; font-weight: 700; text-align: center; color: rgba(var(--vs-primary),1); }

/* Vista en lista: una tarjeta por fila */
.pl-lista{ display: flex; flex-direction: column; gap: 10px; }
.pl-lista .pl-int{ flex-direction: row; gap: 14px; text-align: left; }
.pl-lista .platform-card:hover{ transform: none; }
.pl-lista .logo-box{ flex-shrink: 0; width: 56px; height: 56px; border-radius: 12px; }
.pl-lista .logo-box img{ max-width: 40px; max-height: 40px; }
.pl-lista .platform-name{ flex: 1; min-width: 0; font-size: 15px; text-align: left; }
.pl-lista .le-esqueleto{ height: 76px; }

/* Buscador, esqueletos y estados vacíos */
.le-barra{ display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 18px; }
.le-buscar{ flex: 1; max-width: 360px; }
.le-toggle{ margin-left: auto; }
.le-estado{ display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 24px 0; text-align: center; }
.le-estado-icono{ opacity: 0.5; }
.le-estado-titulo{ margin: 0; font-size: 1.05rem; font-weight: 600; }
.le-estado-detalle{ margin: 0; max-width: 440px; font-size: 0.9rem; line-height: 1.5; opacity: 0.7; }
.le-estado .vs-button{ margin-top: 8px; }
.le-esqueleto{ height: 230px; background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 37%, #f1f5f9 63%); background-size: 400% 100%; animation: le-brillo 1.4s ease infinite; border-radius: 6px; }
@keyframes le-brillo{ 0%{ background-position: 100% 50%; } 100%{ background-position: 0 50%; } }
@media (prefers-reduced-motion: reduce){ .le-esqueleto{ animation: none; } .platform-card{ transition: none; } }

/* ==== modo oscuro (solo lo propio: esqueleto y fondo del logo) ==== */
body.theme-dark .logo-box{ background: #f1f5f9; }
body.theme-dark .le-esqueleto{ background: linear-gradient(90deg, #171e49 25%, #222a5c 37%, #171e49 63%); background-size: 400% 100%; }
/* ==== fin modo oscuro ==== */
</style>
