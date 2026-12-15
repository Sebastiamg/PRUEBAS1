<template>
  <div class="cvs">
    <input ref="archivo" type="file" accept="video/mp4,video/webm" class="cvs-oculto" @change="elegido">

    <div v-if="value" class="cvs-vista">
      <video :src="urlVideo" controls preload="metadata" class="cvs-video"></video>
      <div class="cvs-acciones">
        <button type="button" class="cvs-boton" :disabled="subiendo" @click="abrir">
          <Icon name="refresh" /> {{ subiendo ? 'Subiendo ' + porcentaje + '%' : 'Cambiar video' }}
        </button>
        <button type="button" class="cvs-boton peligro" :disabled="subiendo" @click="$emit('input', null)">
          <Icon name="trash" /> Quitar video
        </button>
      </div>
    </div>

    <button v-else type="button" class="cvs-agregar" :disabled="subiendo" @click="abrir">
      <Icon :name="subiendo ? 'hourglass' : 'video'" />
      <span>{{ subiendo ? 'Subiendo video... ' + porcentaje + '%' : 'Agregar video (MP4 o WEBM, hasta 300 MB)' }}</span>
    </button>

    <div v-if="subiendo" class="cvs-barra"><div class="cvs-relleno" :style="{ width: porcentaje + '%' }"></div></div>
  </div>
</template>

<script>
import { urlVideo } from './urlVideo';
import axios from 'axios';
import Icon from './Icon.vue';

const TIPOS = ['video/mp4', 'video/webm'];
const MAXIMO = 300 * 1024 * 1024;

export default {
  name: 'CampoVideoSeccion',
  components: { Icon },
  props: {
    value: { type: String, default: null },
    // Carpeta del files: null = encuestas_videos, 'capacitaciones' = capacitaciones_videos
    carpeta: { type: String, default: null },
    // true: el v-model guarda la URL completa (recursos de capacitación); false: la ruta relativa (encuestas)
    urlCompleta: { type: Boolean, default: false }
  },
  data() {
    return { subiendo: false, porcentaje: 0 };
  },
  computed: {
    urlVideo() {
      return urlVideo(this.value, this.$data_url);
    }
  },
  beforeDestroy() {
    // Si quitan la sección mientras sube, liberar el botón Guardar del padre
    if (this.subiendo) this.$emit('subiendo', false);
  },
  methods: {
    abrir() {
      this.$refs.archivo.value = '';
      this.$refs.archivo.click();
    },
    avisar(texto, tipo) {
      this.$vs.notify({ color: tipo, title: 'Video', text: texto, time: 5000 });
    },
    async elegido(e) {
      const archivo = e.target.files && e.target.files[0];
      if (!archivo) return;
      if (!TIPOS.includes(archivo.type)) {
        return this.avisar('El video debe ser MP4 o WEBM', 'warning');
      }
      if (archivo.size > MAXIMO) {
        return this.avisar('El video pesa más de 300 MB; comprímalo antes de subirlo', 'warning');
      }
      const datos = new FormData();
      datos.append('video', archivo);
      if (this.carpeta) datos.append('carpeta', this.carpeta);
      this.subiendo = true;
      this.porcentaje = 0;
      this.$emit('subiendo', true);
      try {
        const { data } = await axios.post(this.$data_url + 'api/encuestas/video', datos, {
          onUploadProgress: (ev) => {
            if (ev.total) this.porcentaje = Math.round((ev.loaded * 100) / ev.total);
          }
        });
        if (data.status !== 1) {
          return this.avisar(data.message || 'No se pudo subir el video', 'danger');
        }
        this.$emit('input', this.urlCompleta ? this.$data_url + data.ruta : data.ruta);
      } catch (err) {
        const status = err.response && err.response.status;
        this.avisar(status === 413
          ? 'El servidor rechazó el video por su tamaño; comprímalo o pida subir el límite'
          : 'No se pudo subir el video', 'danger');
      } finally {
        this.subiendo = false;
        this.$emit('subiendo', false);
      }
    }
  }
};
</script>

<style scoped>
.cvs-oculto { display: none; }
.cvs-agregar { display: inline-flex; align-items: center; gap: 8px; background: none; border: 1px dashed #93c5fd; border-radius: 8px; padding: 10px 14px; color: #3b82f6; font-size: 0.85rem; font-weight: 600; cursor: pointer; }
.cvs-agregar:hover:not(:disabled) { background: #eff6ff; border-color: #3b82f6; }
.cvs-agregar:disabled { opacity: .6; cursor: default; }
.cvs-vista { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 12px; }
.cvs-video { width: 100%; max-width: 420px; max-height: 240px; border-radius: 8px; background: #000; border: 1px solid #e2e8f0; }
.cvs-acciones { display: flex; flex-direction: column; gap: 6px; }
.cvs-boton { display: inline-flex; align-items: center; gap: 6px; background: #fff; border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 12px; color: #334155; font-size: 0.8rem; font-weight: 600; cursor: pointer; }
.cvs-boton:hover:not(:disabled) { border-color: #3b82f6; color: #3b82f6; }
.cvs-boton.peligro:hover:not(:disabled) { border-color: #f43f5e; color: #f43f5e; }
.cvs-boton:disabled { opacity: .6; cursor: default; }
.cvs-barra { margin-top: 8px; height: 6px; max-width: 420px; background: #e2e8f0; border-radius: 4px; overflow: hidden; }
.cvs-relleno { height: 100%; background: #3b82f6; transition: width .2s; }
</style>
