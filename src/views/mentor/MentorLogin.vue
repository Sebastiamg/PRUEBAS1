<template>
  <div class="ml-root">
    <form class="ml-caja" @submit.prevent="entrar">
      <img class="ml-logo" :src="logo" alt="Prolipa">
      <h1 class="ml-titulo">Mentoría educativa</h1>
      <p class="ml-sub">Ingresa con tu cédula y la contraseña de la Plataforma Prolipa.</p>

      <label class="ml-campo">Cédula
        <input v-model.trim="cedula" type="text" inputmode="numeric" maxlength="10" autocomplete="username" autofocus>
      </label>
      <label class="ml-campo">Contraseña
        <input v-model="password" type="password" autocomplete="current-password">
      </label>

      <p v-if="error" class="ml-error">{{ error }}</p>

      <button class="ml-btn" :disabled="cargando || !cedula || !password">
        {{ cargando ? 'Ingresando...' : 'Ingresar' }}
      </button>
    </form>
  </div>
</template>

<script>
import imgAsset1 from '@/assets/images/capacitaciones/logo prolipa.png'
import api, { sesion, guardarSesion } from '@/services/mentor/mentorApi'

export default {
  name: 'MentorLogin',

  data () {
    return { logo: imgAsset1, cedula: '', password: '', cargando: false, error: null }
  },

  created () {
    if (sesion.token) this.$router.replace({ name: 'mentor' }).catch(() => {})
  },

  methods: {
    async entrar () {
      this.error = null
      if (!/^\d{10}$/.test(this.cedula)) {
        this.error = 'La cédula debe tener 10 números.'
        return
      }
      this.cargando = true
      try {
        const r = await api.post('auth/login', { cedula: this.cedula, password: this.password })
        guardarSesion(r.token, r.usuario)
        this.$router.replace({ name: 'mentor' }).catch(() => {})
      } catch (e) {
        this.error = e.message
      } finally {
        this.cargando = false
      }
    }
  }
}
</script>

<style scoped>
.ml-root { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #0b2a5b; padding: 20px; font-family: 'Montserrat', system-ui, sans-serif; }
.ml-caja { width: 100%; max-width: 400px; background: #fff; border-radius: 14px; padding: 30px; }
.ml-logo { width: 170px; display: block; margin: 0 auto 6px; }
.ml-titulo { font-size: 22px; font-weight: 700; margin: 0 0 4px; color: #0b2a5b; text-align: center; }
.ml-sub { color: #64748b; margin-bottom: 22px; font-size: 13px; text-align: center; }
.ml-campo { display: flex; flex-direction: column; gap: 6px; font-size: 12px; font-weight: 600; color: #64748b; margin-bottom: 14px; }
.ml-campo input { font: inherit; font-size: 14px; height: 42px; border: 1px solid #cbd5e1; padding: 0 12px; border-radius: 8px; background: #fff; color: #1e293b; }
.ml-campo input:focus { outline: 0; border-color: #046AE7; box-shadow: 0 0 0 3px #e8f0fd; }
.ml-error { background: #fde8e8; color: #b42318; padding: 10px; border-radius: 8px; margin-bottom: 14px; font-size: 13px; }
.ml-btn { width: 100%; height: 44px; border: 0; border-radius: 8px; background: #046AE7; color: #fff; font: inherit; font-weight: 600; cursor: pointer; }
.ml-btn:hover:not(:disabled) { background: #0356bd; }
.ml-btn:disabled { opacity: .55; cursor: default; }
</style>
