<template>
  <div class="cards-globales-container" v-if="cant_certificados > 0">
    <!-- Certificados: círculo pequeño con el contador -->
    <a href="#" class="hg-circulo hg-oro" title="Mis certificados" @click.prevent="irCertificados()">
      <span class="hg-disco">
        <vs-icon icon="emoji_events" size="30px" color="#fff"></vs-icon>
        <span class="hg-badge">{{ cant_certificados }}</span>
      </span>
      <span class="hg-label">Certificados</span>
    </a>

    <!-- Capacitaciones -->
    <a href="#" class="hg-circulo hg-verde" title="Capacitaciones" v-if="usuario.capacitador == 1" @click.prevent="irCapacitaciones()">
      <span class="hg-disco">
        <vs-icon icon="school" size="30px" color="#fff"></vs-icon>
      </span>
      <span class="hg-label">Capacitaciones</span>
    </a>
  </div>
</template>
<script>
export default {
  name: 'HomeGlobales',
  data() {
    return {
      usuario: [],
      cant_certificados: 0,
    }
  },
  created() {
    this.usuario = JSON.parse(localStorage.getItem('usuario'));
    this.verificarEncuestas();
  },
  methods: {
    // Verificar si el usuario tiene certificados (encuestas respondidas)
    verificarEncuestas(){
      let me = this;
      if (!me.usuario || !me.usuario.idusuario) return;
      me.$http.get(me.$server_url + 'encuesta_prolipa/mis-encuestas/' + me.usuario.idusuario)
        .then(res => {
          const encuestas = res.data.encuestas || [];
          me.cant_certificados = encuestas.length;
        })
        .catch(err => {
          console.log('Error al verificar encuestas:', err);
          me.cant_certificados = 0;
        });
    },
    // Ir a la vista de certificados
    irCertificados(){
      this.$router.push('/certificados/gestion/');
    },
    irCapacitaciones(){
      this.$router.push('/capacitadores/gestion');
    },
  }
}
</script>
<style scoped>
.cards-globales-container {
  display: flex;
  gap: 22px;
  margin: 22px 0 16px;
  padding-left: 14px;
}
.hg-circulo {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  text-decoration: none;
  cursor: pointer;
}
.hg-disco {
  position: relative;
  width: 64px;
  height: 64px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}
.hg-oro .hg-disco {
  background: #f5b324;
}
.hg-verde .hg-disco {
  background: #10b981;
}
.hg-circulo:hover .hg-disco {
  transform: translateY(-3px) scale(1.05);
}
.hg-badge {
  position: absolute;
  top: -4px;
  right: -4px;
  min-width: 24px;
  height: 24px;
  padding: 0 6px;
  border-radius: 12px;
  background: #fff;
  color: #d97706;
  font-weight: 700;
  font-size: 13px;
  line-height: 24px;
  text-align: center;
  border: 1px solid #e5e9f0;
}
.hg-label {
  font-size: 12px;
  font-weight: 600;
  color: #475569;
}
</style>
