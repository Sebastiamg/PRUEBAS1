<template>
  <div class="plci" :class="{ compacto }">
    <input ref="archivo" type="file" accept="image/png,image/jpeg,image/gif,image/webp" class="plci-oculto" @change="elegido">

    <div v-if="value" class="plci-vista">
      <a :href="$data_url + value" target="_blank" rel="noopener" title="Ver en tamaño real">
        <img :src="$data_url + value" alt="Imagen">
      </a>
      <div class="plci-acciones">
        <button type="button" class="pla-icono-boton" title="Cambiar imagen" :disabled="subiendo" @click="abrir"><i class="feather icon-refresh-cw"></i></button>
        <button type="button" class="pla-icono-boton peligro" title="Quitar imagen" :disabled="subiendo" @click="$emit('input', null)"><i class="feather icon-trash-2"></i></button>
      </div>
    </div>

    <button v-else type="button" class="plci-agregar" :disabled="subiendo" :title="compacto ? 'Agregar imagen a la opción' : ''" @click="abrir">
      <i class="feather" :class="subiendo ? 'icon-loader' : 'icon-image'"></i>
      <span v-if="!compacto">{{ subiendo ? 'Subiendo...' : texto }}</span>
    </button>
  </div>
</template>

<script>
import axios from 'axios'

const TIPOS = ['image/png', 'image/jpeg', 'image/gif', 'image/webp']
const MAXIMO = 5 * 1024 * 1024

export default {
  name: 'CampoImagen',
  props: {
    value: { type: String, default: null },
    texto: { type: String, default: 'Agregar imagen' },
    compacto: { type: Boolean, default: false }
  },
  data () {
    return { subiendo: false }
  },
  methods: {
    abrir () {
      this.$refs.archivo.value = ''
      this.$refs.archivo.click()
    },
    async elegido (e) {
      const archivo = e.target.files && e.target.files[0]
      if (!archivo) return
      if (!TIPOS.includes(archivo.type)) {
        return this.$vs.notify({ color: 'warning', title: 'Imagen', text: 'Use una imagen PNG, JPG, GIF o WEBP' })
      }
      if (archivo.size > MAXIMO) {
        return this.$vs.notify({ color: 'warning', title: 'Imagen', text: 'La imagen pesa más de 5 MB; redúzcala antes de subirla' })
      }
      const datos = new FormData()
      datos.append('imagen', archivo)
      this.subiendo = true
      try {
        const { data } = await axios.post(this.$data_url + 'api/planLector/imagen', datos)
        if (data.status !== 1) {
          return this.$vs.notify({ color: 'danger', title: 'No se subió', text: data.message, time: 5000 })
        }
        this.$emit('input', data.ruta)
      } catch (err) {
        this.$vs.notify({ color: 'danger', title: 'Error', text: 'No se pudo subir la imagen' })
      } finally {
        this.subiendo = false
      }
    }
  }
}
</script>

<style>
.plci-oculto { display: none; }
.plci-agregar { display: inline-flex; align-items: center; gap: 6px; background: none; border: 1px dashed #b6c7dc; border-radius: 6px; padding: 7px 12px; color: #046ae7; font-size: 13px; cursor: pointer; font-family: inherit; }
.plci-agregar:hover:not(:disabled) { background: #f2f7fe; border-color: #046ae7; }
.plci-agregar:disabled { opacity: .5; cursor: default; }
.plci-vista { display: inline-flex; align-items: flex-start; gap: 8px; }
.plci-vista img { display: block; max-width: 320px; max-height: 180px; border: 1px solid #e2e8f0; border-radius: 6px; background: #fff; object-fit: contain; }
.plci-acciones { display: flex; flex-direction: column; gap: 4px; }
.plci.compacto .plci-agregar { width: 34px; height: 34px; padding: 0; justify-content: center; }
.plci.compacto .plci-vista img { max-width: 88px; max-height: 56px; }
.plci.compacto .plci-acciones { flex-direction: row; }
</style>
