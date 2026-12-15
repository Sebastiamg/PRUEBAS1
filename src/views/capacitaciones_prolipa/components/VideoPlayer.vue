<template>
  <div class="video-player">
    <!-- YouTube -->
    <div v-if="videoType === 'youtube'" class="video-container">
      <div v-if="loading" class="video-loader">
        <div class="spinner"></div>
        <p>Cargando video...</p>
      </div>
      <iframe
        :src="`https://www.youtube.com/embed/${videoId}`"
        frameborder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowfullscreen
        class="video-iframe"
        @load="iframeCargado"
      ></iframe>
    </div>

    <!-- Vimeo -->
    <div v-else-if="videoType === 'vimeo'" class="video-container">
      <div v-if="loading" class="video-loader">
        <div class="spinner"></div>
        <p>Cargando video...</p>
      </div>
      <iframe
        :src="`https://player.vimeo.com/video/${videoId}`"
        frameborder="0"
        allow="autoplay; fullscreen; picture-in-picture"
        allowfullscreen
        class="video-iframe"
        @load="iframeCargado"
      ></iframe>
    </div>

    <!-- Video HTML5 (MP4, etc.) -->
    <div v-else-if="videoType === 'direct'" class="video-container">
      <div v-if="loading" class="video-loader">
        <div class="spinner"></div>
        <p>Cargando video...</p>
      </div>
      <video
        :key="srcVideo"
        :src="srcVideo"
        controls
        class="video-element"
        playsinline
        preload="metadata"
        :controlslist="controlarAvance ? 'nodownload noplaybackrate' : null"
        :disablepictureinpicture="controlarAvance"
        @loadeddata="onVideoLoad"
        @loadedmetadata="videoCargado"
        @timeupdate="videoAvanza"
        @seeking="videoBusca"
        @seeked="videoBusca"
        @play="videoPlay"
        @pause="ultimoTick = 0"
        @ratechange="videoVelocidad"
        @ended="videoTermino"
        @error="videoFallo"
      >
        Tu navegador no soporta el tag de video.
      </video>
    </div>

    <!-- Enlace externo (fallback) -->
    <div v-else class="enlace-externo">
      <Icon name="video" size="3rem" />
      <p>Este video se abrirá en una nueva pestaña</p>
      <a :href="urlCompleta" target="_blank" class="btn-abrir" @click="$emit('visto')">
        <Icon name="external-link" /> Abrir Video
      </a>
    </div>
  </div>
</template>

<script>
import { urlVideo, urlVideoDirecta } from './urlVideo';
import Icon from './Icon.vue';

export default {
  name: 'VideoPlayer',
  components: {
    Icon
  },
  props: {
    url: {
      type: String,
      required: true
    },
    // Capacitaciones: no deja adelantar ni acelerar el video hasta verlo completo; avisa con @visto
    controlarAvance: {
      type: Boolean,
      default: false
    },
    yaVisto: {
      type: Boolean,
      default: false
    },
    // localStorage donde se guarda hasta dónde llegó (para retomar)
    claveProgreso: {
      type: String,
      default: ''
    }
  },
  data() {
    return {
      loading: true,
      // Si api/video falla (files sin actualizar) se usa la URL directa
      usarDirecta: false,
      llegado: 0,
      // Hora real del último avance: el video no puede avanzar más rápido que el reloj
      ultimoTick: 0
    };
  },
  computed: {
    // Los videos subidos al files pueden venir como ruta relativa (archivos/capacitaciones_videos/...)
    urlCompleta() {
      return urlVideoDirecta(this.url, this.$data_url);
    },
    // Videos del files por api/video (responde por partes; sin eso no se ven en iPhone)
    srcVideo() {
      return this.usarDirecta ? this.urlCompleta : urlVideo(this.url, this.$data_url);
    },
    videoType() {
      const url = this.url.toLowerCase();
      
      if (url.includes('youtube.com') || url.includes('youtu.be')) {
        return 'youtube';
      }
      if (url.includes('vimeo.com')) {
        return 'vimeo';
      }
      if (url.match(/\.(mp4|webm|ogg)$/)) {
        return 'direct';
      }
      
      return 'external';
    },
    
    videoId() {
      const url = this.url;
      
      if (this.videoType === 'youtube') {
        // Extraer ID de YouTube
        let match = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/);
        return match ? match[1] : null;
      }
      
      if (this.videoType === 'vimeo') {
        // Extraer ID de Vimeo
        let match = url.match(/vimeo\.com\/(\d+)/);
        return match ? match[1] : null;
      }
      
      return null;
    }
  },
  watch: {
    url() {
      this.loading = true;
      this.usarDirecta = false;
      this.quitarLoaderLuego();
    }
  },
  mounted() {
    this.quitarLoaderLuego();
  },
  beforeDestroy() {
    clearTimeout(this.timerLoader);
  },
  methods: {
    onVideoLoad() {
      this.loading = false;
    },
    // iPhone no carga el video hasta que tocan play: el aviso de carga no puede quedarse encima
    quitarLoaderLuego() {
      clearTimeout(this.timerLoader);
      if (this.videoType !== 'direct') return;
      this.timerLoader = setTimeout(() => { this.loading = false; }, 1500);
    },
    videoFallo() {
      if (!this.usarDirecta && this.srcVideo !== this.urlCompleta) {
        this.usarDirecta = true;
        return;
      }
      this.loading = false;
    },
    // Los iframes (YouTube/Vimeo) no dejan medir el avance: cuentan como vistos al cargar
    iframeCargado() {
      this.loading = false;
      if (this.controlarAvance) this.$emit('visto');
    },
    controla() {
      return this.controlarAvance && !this.yaVisto;
    },
    leerProgreso() {
      try { return Number(localStorage.getItem(this.claveProgreso)) || 0; } catch (e) { return 0; }
    },
    guardarProgreso(seg) {
      this.llegado = seg;
      if (!this.claveProgreso) return;
      try { localStorage.setItem(this.claveProgreso, String(Math.floor(seg))); } catch (e) { /* sin localStorage */ }
    },
    videoCargado(e) {
      this.loading = false;
      if (!this.controla()) return;
      this.llegado = this.leerProgreso();
      // Retomar donde se quedó
      if (this.llegado > 0 && this.llegado < e.target.duration - 3) e.target.currentTime = this.llegado;
    },
    videoPlay() {
      this.ultimoTick = Date.now();
    },
    // Regresa el video a lo último que vio. Safari (Mac/iPhone) ignora el cambio si se hace
    // en medio del "seeking", por eso se repite un instante después.
    regresar(v) {
      v.currentTime = this.llegado;
      setTimeout(() => {
        if (this.controla() && v.currentTime > this.llegado + 1) v.currentTime = this.llegado;
      }, 80);
    },
    videoAvanza(e) {
      if (!this.controla()) return;
      const v = e.target;
      const ahora = Date.now();
      const real = this.ultimoTick ? (ahora - this.ultimoTick) / 1000 : 1;
      this.ultimoTick = ahora;
      if (v.seeking) return;
      const actual = v.currentTime;
      if (actual <= this.llegado) return;
      // Avance normal: no más de lo que pasó en el reloj (+ margen). Si es más, fue un salto.
      if (actual - this.llegado <= real + 1.5) this.guardarProgreso(actual);
      else this.regresar(v);
    },
    videoBusca(e) {
      if (!this.controla()) return;
      // Puede retroceder, pero no adelantarse más allá de lo que ya vio
      if (e.target.currentTime > this.llegado + 1) this.regresar(e.target);
    },
    videoVelocidad(e) {
      if (!this.controla()) return;
      const v = e.target;
      if (v.playbackRate > 1) v.playbackRate = 1;
      if (v.defaultPlaybackRate > 1) v.defaultPlaybackRate = 1;
    },
    videoTermino(e) {
      if (!this.controlarAvance) return;
      // Si "terminó" por un salto que no se alcanzó a corregir, no cuenta
      if (!this.yaVisto && e.target.duration && this.llegado < e.target.duration - 3) {
        // play() en un video terminado lo manda al inicio: primero play y luego regresar
        const v = e.target;
        const p = v.play();
        if (p && p.then) p.then(() => this.regresar(v)).catch(() => this.regresar(v));
        else this.regresar(v);
        return;
      }
      this.$emit('visto');
    }
  }
};
</script>

<style scoped>
.video-player {
  width: 100%;
}

.video-container {
  position: relative;
  width: 100%;
  padding-bottom: 56.25%; /* Aspect ratio 16:9 */
  height: 0;
  overflow: hidden;
  background-color: #000;
  border-radius: 12px;
}

.video-loader {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(30, 41, 59, 0.95));
  z-index: 10;
  border-radius: 12px;
  pointer-events: none;
}

.spinner {
  width: 50px;
  height: 50px;
  border: 4px solid rgba(59, 130, 246, 0.2);
  border-top-color: #3b82f6;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.video-loader p {
  margin-top: 16px;
  color: #94a3b8;
  font-size: 0.9rem;
  font-weight: 500;
}

.video-iframe {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  border-radius: 12px;
  z-index: 5;
}

.video-element {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  border-radius: 12px;
  z-index: 5;
}

.enlace-externo {
  text-align: center;
  padding: 40px 20px;
  background-color: rgba(30, 41, 59, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
}

.enlace-externo p {
  color: #94a3b8;
  margin: 12px 0 16px 0;
}

.btn-abrir {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background-color: #3b82f6;
  color: white;
  text-decoration: none;
  border-radius: 8px;
  font-weight: 600;
  transition: all 0.2s;
}

.btn-abrir:hover {
  background-color: #2563eb;
  transform: translateY(-1px);
}
</style>
