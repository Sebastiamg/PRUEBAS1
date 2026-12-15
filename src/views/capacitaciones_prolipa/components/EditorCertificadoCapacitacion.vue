<template>
  <div class="ecc">
    <!-- Fondo -->
    <div class="ecc-drop" :class="{ 'ecc-drop--ok': fondo, 'ecc-drop--over': arrastrando }"
      @click="!subiendoFondo && $refs.inputFondo.click()"
      @dragover.prevent="arrastrando = true" @dragleave.prevent="arrastrando = false"
      @drop.prevent="soltarFondo">
      <input ref="inputFondo" type="file" class="ecc-oculto" accept="image/jpeg,image/png,image/webp" @change="elegirFondo">
      <Icon :name="subiendoFondo ? 'hourglass' : 'image'" size="1.8rem" :color="fondo ? '#16a34a' : '#3b82f6'" />
      <div>
        <b v-if="subiendoFondo">Subiendo fondo... {{ porcentaje }}%</b>
        <b v-else>{{ fondo ? 'Fondo del certificado' : '1. Sube el fondo del certificado' }}</b>
        <div class="ecc-hint">
          {{ fondo ? fondo.ancho + ' × ' + fondo.alto + ' px · clic para cambiarlo'
            : 'Imagen JPG o PNG de la plantilla en blanco (sin nombre, tema ni fecha)' }}
        </div>
      </div>
    </div>

    <!-- Editor -->
    <div class="ecc-editor">
      <div ref="lienzoWrap" class="ecc-lienzo-wrap">
        <div v-if="!fondo" class="ecc-lienzo-vacio">Sube el fondo para ubicar los datos del colaborador.</div>
        <canvas v-show="fondo" ref="lienzo" class="ecc-lienzo" tabindex="0" :style="{ cursor: cursor }"
          @mousedown="mouseDown" @mousemove="mouseHover" @keydown="tecla" />
        <div v-if="fondo" class="ecc-lienzo-pie">
          Arrastra un campo para moverlo · arrastra su borde para cambiar el ancho máximo · flechas para ajustar fino (Shift = más).
          Se muestra con datos de ejemplo.
        </div>
      </div>

      <div class="ecc-panel">
        <div class="ecc-panel-top">
          <b>Datos en el certificado</b>
          <button type="button" class="ecc-mini" @click="agregarCampo"><Icon name="plus" color="#334155" /> Agregar</button>
        </div>
        <div class="ecc-chips">
          <button v-for="c in campos" :key="c.uid" type="button" class="ecc-chip"
            :class="{ 'ecc-chip--sel': c.uid === seleccionado }" @click="seleccionado = c.uid">
            {{ c.etiqueta || 'Sin nombre' }}
          </button>
        </div>

        <div v-if="campoSel" class="ecc-props">
          <label class="ecc-label">Dato que se imprime</label>
          <select v-model="campoSel.fuente" class="ecc-ctrl" @change="nombrarPorFuente(campoSel)">
            <option v-for="f in fuentes" :key="f.id" :value="f.id">{{ f.titulo }}</option>
          </select>

          <template v-if="campoSel.fuente === 'fijo'">
            <label class="ecc-label">Texto fijo</label>
            <input v-model="campoSel.fijo" class="ecc-ctrl" placeholder="Ej. Quito,">
          </template>

          <label class="ecc-label">Nombre del campo</label>
          <input v-model="campoSel.etiqueta" class="ecc-ctrl">

          <div class="ecc-grid2">
            <div>
              <label class="ecc-label">Tamaño (pt)</label>
              <input v-model.number="campoSel.tamano" type="number" min="4" max="200" step="0.5" class="ecc-ctrl">
            </div>
            <div>
              <label class="ecc-label">Mínimo (pt)</label>
              <input v-model.number="campoSel.minimo" type="number" min="4" max="200" step="0.5" class="ecc-ctrl"
                title="Si el texto no cabe, la letra se reduce hasta este tamaño">
            </div>
            <div>
              <label class="ecc-label">Ancho máx. (%)</label>
              <input :value="Math.round(campoSel.ancho * 1000) / 10" type="number" min="1" max="100" step="0.5" class="ecc-ctrl"
                @input="campoSel.ancho = limitar(($event.target.value || 0) / 100, 0.01, 1)">
            </div>
            <div>
              <label class="ecc-label">Color</label>
              <input v-model="campoSel.color" type="color" class="ecc-ctrl ecc-color">
            </div>
          </div>

          <label class="ecc-label">Alineación</label>
          <div class="ecc-alinear">
            <button v-for="a in ['izquierda', 'centro', 'derecha']" :key="a" type="button" class="ecc-mini"
              :class="{ 'ecc-mini--sel': campoSel.alineacion === a }" @click="cambiarAlineacion(a)">{{ a }}</button>
            <button type="button" class="ecc-mini" @click="centrarCampo">centrar en hoja</button>
          </div>

          <label class="ecc-check"><input v-model="campoSel.comillas" type="checkbox"> Entre comillas “ ”</label>

          <button type="button" class="ecc-quitar" @click="quitarCampo"><Icon name="trash" color="#dc2626" /> Quitar campo</button>
        </div>

        <div class="ecc-panel-pie">
          <button type="button" class="ecc-link" @click="restablecer">Restablecer campos</button>
        </div>
      </div>
    </div>

    <p class="ecc-nota">
      La letra del certificado personalizado es Savoye (manuscrita). No lleva código QR: si lo necesitas, agrega el campo
      "Código de verificación" y la gente puede validarlo en la página de verificación.
    </p>

    <div class="ecc-acciones">
      <button type="button" class="ecc-guardar" :disabled="guardando || subiendoFondo || !fondo || !campos.length" @click="guardar">
        <Icon :name="guardando ? 'hourglass' : 'save'" color="#fff" />
        {{ guardando ? 'Guardando...' : 'Guardar y usar certificado personalizado' }}
      </button>
    </div>
  </div>
</template>

<script>
import axios from 'axios';
import Icon from './Icon.vue';
import urlFuente from '@/assets/fonts/certificados/SavoyePlain.otf';
import metricas from '@/assets/fonts/certificados/SavoyePlain.metrics.json';

// Debe coincidir con CertificadoPlantillaLibreService::ANCHO_PAGINA (pt)
const ANCHO_PAGINA = 842;
const FUENTE_CSS = 'SavoyeCertificado';
const MAX_LADO_FONDO = 2600;
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

// Deben coincidir con CertificadoCapacitacionPersonalizadoService::FUENTES
const FUENTES = [
  { id: 'nombre', titulo: 'Nombre del colaborador', etiqueta: 'Nombre' },
  { id: 'cedula', titulo: 'Cédula', etiqueta: 'Cédula' },
  { id: 'departamento', titulo: 'Departamento', etiqueta: 'Departamento' },
  { id: 'tema', titulo: 'Tema de la capacitación', etiqueta: 'Tema' },
  { id: 'fecha', titulo: 'Fecha de aprobación (13 de noviembre de 2026)', etiqueta: 'Fecha' },
  { id: 'fecha_dm', titulo: 'Fecha: solo día y mes', etiqueta: 'Día y mes' },
  { id: 'fecha_anio', titulo: 'Fecha: solo año', etiqueta: 'Año' },
  { id: 'puntaje', titulo: 'Puntaje obtenido (95%)', etiqueta: 'Puntaje' },
  { id: 'horas', titulo: 'Duración en horas', etiqueta: 'Horas' },
  { id: 'codigo', titulo: 'Código de verificación', etiqueta: 'Código' },
  { id: 'fijo', titulo: 'Texto fijo (igual para todos)', etiqueta: 'Texto' }
];
let uidSeq = 0;

function nuevoCampo(datos) {
  return Object.assign({
    uid: ++uidSeq, etiqueta: 'Campo', fuente: 'fijo', fijo: '',
    x: 0.5, y: 0.5, ancho: 0.5, tamano: 24, minimo: 10,
    alineacion: 'centro', color: '#231f20', comillas: false
  }, datos);
}

function camposPorDefecto() {
  return [
    nuevoCampo({ etiqueta: 'Nombre', fuente: 'nombre', y: 0.48, ancho: 0.62, tamano: 40, minimo: 18 }),
    nuevoCampo({ etiqueta: 'Tema', fuente: 'tema', y: 0.66, ancho: 0.75, tamano: 26, minimo: 12, comillas: true }),
    nuevoCampo({ etiqueta: 'Fecha', fuente: 'fecha', y: 0.78, ancho: 0.35, tamano: 22, minimo: 12 })
  ];
}

export default {
  name: 'EditorCertificadoCapacitacion',
  components: { Icon },
  props: {
    capacitacion: { type: Object, required: true },
    idusuario: { type: [Number, String], default: null }
  },
  data() {
    return {
      fondo: null,        // { ruta, ancho, alto }
      imagenFondo: null,
      subiendoFondo: false,
      porcentaje: 0,
      arrastrando: false,
      campos: [],
      seleccionado: null,
      fuenteLista: false,
      cursor: 'default',
      arrastre: null,
      guardando: false,
      fuentes: FUENTES
    };
  },
  computed: {
    campoSel() {
      return this.campos.find(c => c.uid === this.seleccionado) || null;
    },
    /** Mismos datos de ejemplo que la vista previa en PDF del back */
    ejemplo() {
      const hoy = new Date();
      const horas = Number(this.capacitacion.duracion_estimada);
      return {
        nombre: 'Juan Ejemplo Pérez García',
        cedula: '0000000000',
        departamento: 'Departamento de ejemplo',
        tema: this.capacitacion.tema || 'Tema de la capacitación',
        fecha: hoy.getDate() + ' de ' + MESES[hoy.getMonth()] + ' de ' + hoy.getFullYear(),
        fecha_dm: hoy.getDate() + ' de ' + MESES[hoy.getMonth()],
        fecha_anio: String(hoy.getFullYear()),
        puntaje: '95%',
        horas: horas > 0 ? horas + (horas === 1 ? ' hora' : ' horas') : '',
        codigo: 'PREV-' + hoy.getFullYear() + String(hoy.getMonth() + 1).padStart(2, '0') + String(hoy.getDate()).padStart(2, '0') +
          '-' + String(this.capacitacion.id || 0).padStart(4, '0')
      };
    },
    firmaDibujo() {
      return JSON.stringify([this.campos, this.seleccionado, this.fuenteLista, !!this.imagenFondo, this.ejemplo]);
    }
  },
  watch: {
    firmaDibujo() {
      this.$nextTick(this.dibujar);
    }
  },
  mounted() {
    this.alRedimensionar = () => this.dibujar();
    this.alMover = (e) => this.mouseMove(e);
    this.alSoltar = () => this.mouseUp();
    window.addEventListener('resize', this.alRedimensionar);
    window.addEventListener('mousemove', this.alMover);
    window.addEventListener('mouseup', this.alSoltar);

    this.cargarGuardado();
    this.cargarFuente();
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.alRedimensionar);
    window.removeEventListener('mousemove', this.alMover);
    window.removeEventListener('mouseup', this.alSoltar);
  },
  methods: {
    // ---------- Lo guardado en la capacitación ----------
    cargarGuardado() {
      const guardados = Array.isArray(this.capacitacion.certificado_campos) ? this.capacitacion.certificado_campos : [];
      this.campos = guardados.length
        ? guardados.map(c => nuevoCampo(Object.assign({}, c, { uid: undefined })))
        : camposPorDefecto();
      this.campos.forEach(c => { c.uid = ++uidSeq; });
      this.seleccionado = this.campos.length ? this.campos[0].uid : null;

      const ruta = this.capacitacion.certificado_fondo;
      if (ruta) {
        const img = new Image();
        img.onload = () => {
          this.fondo = { ruta, ancho: img.naturalWidth, alto: img.naturalHeight };
          this.imagenFondo = img;
          this.$nextTick(this.dibujar);
        };
        img.onerror = () => this.avisar('No se pudo cargar el fondo guardado; vuelve a subirlo.', 'warning');
        img.src = this.urlArchivo(ruta);
      }
    },
    urlArchivo(ruta) {
      return /^https?:\/\//i.test(ruta) ? ruta : this.$data_url + ruta;
    },
    cargarFuente() {
      if (typeof FontFace === 'undefined') { this.fuenteLista = true; return; }
      const fuente = new FontFace(FUENTE_CSS, 'url(' + urlFuente + ')');
      fuente.load()
        .then(f => { document.fonts.add(f); })
        .catch(() => {})
        .then(() => { this.fuenteLista = true; });
    },

    // ---------- Fondo: se pasa a JPEG y se sube al files ----------
    elegirFondo(e) {
      const archivo = e.target.files && e.target.files[0];
      e.target.value = '';
      if (archivo) this.prepararFondo(archivo);
    },
    soltarFondo(e) {
      this.arrastrando = false;
      const archivo = e.dataTransfer.files && e.dataTransfer.files[0];
      if (archivo && !this.subiendoFondo) this.prepararFondo(archivo);
    },
    prepararFondo(archivo) {
      if (!/^image\//.test(archivo.type)) {
        this.avisar('El fondo debe ser una imagen JPG o PNG.', 'warning');
        return;
      }
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          const escala = Math.min(1, MAX_LADO_FONDO / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * escala);
          canvas.height = Math.round(img.height * escala);
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          canvas.toBlob(blob => this.subirFondo(blob, canvas), 'image/jpeg', 0.92);
        };
        img.onerror = () => this.avisar('No se pudo leer la imagen.', 'danger');
        img.src = ev.target.result;
      };
      reader.readAsDataURL(archivo);
    },
    async subirFondo(blob, canvas) {
      if (!blob) {
        this.avisar('No se pudo preparar la imagen.', 'danger');
        return;
      }
      const datos = new FormData();
      datos.append('fondo', blob, 'fondo.jpg');
      this.subiendoFondo = true;
      this.porcentaje = 0;
      try {
        const { data } = await axios.post(this.$data_url + 'api/capacitaciones/certificado-fondo', datos, {
          onUploadProgress: (ev) => {
            if (ev.total) this.porcentaje = Math.round((ev.loaded * 100) / ev.total);
          }
        });
        if (data.status !== 1) {
          this.avisar(data.message || 'No se pudo subir el fondo.', 'danger');
          return;
        }
        const img = new Image();
        img.onload = () => {
          this.fondo = { ruta: data.ruta, ancho: canvas.width, alto: canvas.height };
          this.imagenFondo = img;
          this.$nextTick(this.dibujar);
        };
        img.src = canvas.toDataURL('image/jpeg', 0.92);
      } catch (err) {
        const status = err.response && err.response.status;
        this.avisar(status === 413 ? 'La imagen es demasiado pesada para el servidor.' : 'No se pudo subir el fondo.', 'danger');
      } finally {
        this.subiendoFondo = false;
      }
    },

    // ---------- Guardar ----------
    async guardar() {
      if (!this.fondo || !this.campos.length) return;
      const vacio = this.campos.find(c => c.fuente === 'fijo' && !String(c.fijo || '').trim());
      if (vacio) {
        this.seleccionado = vacio.uid;
        this.avisar('Escribe el texto fijo del campo «' + (vacio.etiqueta || 'sin nombre') + '» o quítalo.', 'warning');
        return;
      }
      this.guardando = true;
      try {
        const { data } = await this.$http.put(
          `${this.$server_url}capacitaciones_prolipa/admin/capacitaciones/${this.capacitacion.id}/certificado-diseno`,
          {
            formato: 'personalizado',
            fondo: this.fondo.ruta,
            idusuario: this.idusuario,
            campos: this.campos.map(c => ({
              etiqueta: c.etiqueta,
              fuente: c.fuente,
              fijo: c.fijo,
              x: this.limitar(c.x, 0, 1),
              y: this.limitar(c.y, 0, 1),
              ancho: this.limitar(c.ancho, 0.01, 1),
              tamano: this.limitar(Number(c.tamano) || 24, 4, 200),
              minimo: this.limitar(Number(c.minimo) || 10, 4, 200),
              alineacion: c.alineacion,
              color: c.color,
              comillas: !!c.comillas
            }))
          }
        );
        if (data.success) {
          this.avisar(data.message || 'Certificado personalizado guardado', 'success');
          this.$emit('guardado', data.data);
        } else {
          this.avisar(data.message || 'No se pudo guardar', 'danger');
        }
      } catch (err) {
        const msg = err.response && err.response.data && err.response.data.message;
        this.avisar(msg || 'No se pudo guardar el certificado', 'danger');
      } finally {
        this.guardando = false;
      }
    },

    // ---------- Campos ----------
    agregarCampo() {
      const c = nuevoCampo({ etiqueta: 'Texto', fuente: 'fijo', y: 0.3, tamano: 18, minimo: 10 });
      this.campos.push(c);
      this.seleccionado = c.uid;
    },
    quitarCampo() {
      const i = this.campos.findIndex(c => c.uid === this.seleccionado);
      if (i === -1) return;
      this.campos.splice(i, 1);
      this.seleccionado = this.campos.length ? this.campos[Math.max(0, i - 1)].uid : null;
    },
    restablecer() {
      this.campos = camposPorDefecto();
      this.seleccionado = this.campos[0].uid;
    },
    /** Al cambiar el dato, si el nombre era el de otro dato, se renombra solo. */
    nombrarPorFuente(c) {
      const conocidas = FUENTES.map(f => f.etiqueta).concat(['Campo']);
      if (!c.etiqueta || conocidas.indexOf(c.etiqueta) !== -1) {
        const f = FUENTES.find(x => x.id === c.fuente);
        if (f) c.etiqueta = f.etiqueta;
      }
    },
    cambiarAlineacion(a) {
      const c = this.campoSel;
      const izq = c.alineacion === 'centro' ? c.x - c.ancho / 2 : c.alineacion === 'derecha' ? c.x - c.ancho : c.x;
      c.x = this.redondear(a === 'centro' ? izq + c.ancho / 2 : a === 'derecha' ? izq + c.ancho : izq);
      c.alineacion = a;
    },
    centrarCampo() {
      const c = this.campoSel;
      c.x = c.alineacion === 'centro' ? 0.5 : c.alineacion === 'derecha' ? this.redondear(0.5 + c.ancho / 2) : this.redondear(0.5 - c.ancho / 2);
    },

    // ---------- Medidas (mismas reglas que el PHP) ----------
    valorCampo(c) {
      const t = c.fuente === 'fijo' ? c.fijo : this.ejemplo[c.fuente];
      return String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
    },
    textoFinal(c) {
      const t = this.valorCampo(c) || c.etiqueta || '';
      return c.comillas && t ? '“' + t.replace(/^[\s"“”]+|[\s"“”]+$/g, '') + '”' : t;
    },
    anchoEm(texto) {
      let total = 0;
      for (const ch of texto) total += metricas.widths[ch] != null ? metricas.widths[ch] : metricas.default;
      return total;
    },
    tamanoEfectivo(c, texto) {
      const max = this.limitar(Number(c.tamano) || 24, 4, 200);
      const min = this.limitar(Number(c.minimo) || 10, 4, max);
      const em = this.anchoEm(texto);
      const t = em > 0 ? Math.min(max, c.ancho * ANCHO_PAGINA / em) : max;
      return Math.max(min, t);
    },

    // ---------- Dibujo ----------
    dibujar() {
      const canvas = this.$refs.lienzo;
      const wrap = this.$refs.lienzoWrap;
      if (!canvas || !wrap || !this.imagenFondo || !this.fondo) return;

      const ancho = Math.max(200, wrap.clientWidth);
      const alto = ancho * this.fondo.alto / this.fondo.ancho;
      const dpr = window.devicePixelRatio || 1;
      canvas.style.width = ancho + 'px';
      canvas.style.height = alto + 'px';
      canvas.width = Math.round(ancho * dpr);
      canvas.height = Math.round(alto * dpr);

      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.drawImage(this.imagenFondo, 0, 0, ancho, alto);

      const escala = ancho / ANCHO_PAGINA;
      this.cajas = [];

      this.campos.forEach(c => {
        const caja = this.cajaCampo(c, ancho, alto, escala);
        const texto = this.textoFinal(c);
        const tam = this.tamanoEfectivo(c, texto);
        const anchoTxt = this.anchoEm(texto) * tam * escala;
        let x = c.x * ancho;
        if (c.alineacion === 'centro') x -= anchoTxt / 2;
        else if (c.alineacion === 'derecha') x -= anchoTxt;

        ctx.font = (tam * escala) + 'px "' + FUENTE_CSS + '"';
        ctx.textBaseline = 'alphabetic';
        ctx.textAlign = 'left';
        ctx.fillStyle = c.color;
        ctx.globalAlpha = this.valorCampo(c) ? 1 : 0.4;
        ctx.fillText(texto, x, c.y * alto);
        ctx.globalAlpha = 1;

        const sel = c.uid === this.seleccionado;
        ctx.setLineDash(sel ? [] : [4, 3]);
        ctx.lineWidth = sel ? 1.5 : 1;
        ctx.strokeStyle = sel ? '#046AE7' : 'rgba(4,106,231,.45)';
        ctx.strokeRect(caja.x, caja.y, caja.w, caja.h);
        if (sel) {
          ctx.fillStyle = '#046AE7';
          ctx.fillRect(caja.x - 3, caja.y + caja.h / 2 - 6, 6, 12);
          ctx.fillRect(caja.x + caja.w - 3, caja.y + caja.h / 2 - 6, 6, 12);
          ctx.font = '11px sans-serif';
          ctx.fillText(c.etiqueta, caja.x, Math.max(11, caja.y - 4));
        }
        this.cajas.push(Object.assign({ uid: c.uid }, caja));
      });
      ctx.setLineDash([]);

      if (this.arrastre && this.arrastre.centrado) {
        ctx.strokeStyle = '#e11d48';
        ctx.beginPath(); ctx.moveTo(ancho / 2, 0); ctx.lineTo(ancho / 2, alto); ctx.stroke();
      }
    },
    cajaCampo(c, ancho, alto, escala) {
      const w = c.ancho * ancho;
      let x = c.x * ancho;
      if (c.alineacion === 'centro') x -= w / 2;
      else if (c.alineacion === 'derecha') x -= w;
      const tam = (Number(c.tamano) || 24) * escala;
      return { x, y: c.y * alto - tam * metricas.ascent, w, h: tam * (metricas.ascent - metricas.descent) };
    },

    // ---------- Arrastre ----------
    punto(e) {
      const r = this.$refs.lienzo.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height };
    },
    golpe(p) {
      const cajas = (this.cajas || []).slice().reverse();
      const sel = cajas.find(b => b.uid === this.seleccionado);
      const enBorde = b => p.y >= b.y - 4 && p.y <= b.y + b.h + 4 &&
        (Math.abs(p.x - b.x) <= 6 ? 'izq' : Math.abs(p.x - (b.x + b.w)) <= 6 ? 'der' : null);
      if (sel && enBorde(sel)) return { uid: sel.uid, modo: enBorde(sel) };
      const b = cajas.find(c => p.x >= c.x && p.x <= c.x + c.w && p.y >= c.y && p.y <= c.y + c.h);
      return b ? { uid: b.uid, modo: 'mover' } : null;
    },
    mouseHover(e) {
      if (this.arrastre) return;
      const g = this.golpe(this.punto(e));
      this.cursor = !g ? 'default' : g.modo === 'mover' ? 'move' : 'ew-resize';
    },
    mouseDown(e) {
      const p = this.punto(e);
      const g = this.golpe(p);
      if (!g) return;
      e.preventDefault();
      this.$refs.lienzo.focus();
      this.seleccionado = g.uid;
      const c = this.campoSel;
      this.arrastre = { modo: g.modo, dx: p.x - c.x * p.w, dy: p.y - c.y * p.h, centrado: false };
    },
    mouseMove(e) {
      if (!this.arrastre || !this.campoSel) return;
      const p = this.punto(e);
      const c = this.campoSel;
      if (this.arrastre.modo === 'mover') {
        let x = this.limitar((p.x - this.arrastre.dx) / p.w, 0, 1);
        const centrado = c.alineacion === 'centro' && Math.abs(x - 0.5) * p.w < 6;
        if (centrado) x = 0.5;
        this.arrastre.centrado = centrado;
        c.x = this.redondear(x);
        c.y = this.redondear(this.limitar((p.y - this.arrastre.dy) / p.h, 0, 1));
      } else {
        const ancla = c.x * p.w;
        let w;
        if (c.alineacion === 'centro') w = 2 * Math.abs(p.x - ancla);
        else if (c.alineacion === 'izquierda') w = p.x - ancla;
        else w = ancla - p.x;
        c.ancho = this.redondear(this.limitar(w / p.w, 0.01, 1));
      }
    },
    mouseUp() {
      if (!this.arrastre) return;
      this.arrastre = null;
      this.dibujar();
    },
    tecla(e) {
      const c = this.campoSel;
      const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!c || !dir || !this.fondo) return;
      e.preventDefault();
      const r = this.$refs.lienzo.getBoundingClientRect();
      const paso = e.shiftKey ? 10 : 1;
      c.x = this.redondear(this.limitar(c.x + dir[0] * paso / r.width, 0, 1));
      c.y = this.redondear(this.limitar(c.y + dir[1] * paso / r.height, 0, 1));
    },

    // ---------- Utilidades ----------
    limitar(v, min, max) {
      v = Number(v);
      if (isNaN(v)) v = min;
      return Math.min(max, Math.max(min, v));
    },
    redondear(v) {
      return Math.round(v * 10000) / 10000;
    },
    avisar(texto, color) {
      const tipo = color === 'success' ? 'success' : color === 'warning' ? 'warning' : 'error';
      this.$emit('show-toast', { mensaje: texto, tipo });
    }
  }
};
</script>

<style scoped>
.ecc-oculto { display: none; }
.ecc-drop { display: flex; align-items: center; gap: 14px; padding: 16px; border: 2px dashed #cbd5e1; border-radius: 10px; cursor: pointer; background: #f8fafc; margin-bottom: 16px; transition: border-color .15s, background .15s; }
.ecc-drop:hover, .ecc-drop--over { border-color: #3b82f6; background: #eff6ff; }
.ecc-drop--ok { border-style: solid; border-color: #86efac; background: #f0fdf4; }
.ecc-hint { font-size: 12px; color: #64748b; margin-top: 2px; }

.ecc-editor { display: flex; gap: 16px; align-items: flex-start; flex-wrap: wrap; }
.ecc-lienzo-wrap { flex: 1 1 520px; min-width: 0; }
.ecc-lienzo { display: block; border: 1px solid #e2e8f0; border-radius: 6px; outline: none; user-select: none; }
.ecc-lienzo:focus { box-shadow: 0 0 0 2px #bfdbfe; }
.ecc-lienzo-vacio { display: flex; align-items: center; justify-content: center; height: 260px; border: 1px dashed #cbd5e1; border-radius: 6px; color: #94a3b8; font-size: 13px; background: #f8fafc; }
.ecc-lienzo-pie { font-size: 12px; color: #64748b; margin-top: 6px; }

.ecc-panel { flex: 0 0 290px; max-width: 100%; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; background: #fff; }
.ecc-panel-top { display: flex; justify-content: space-between; align-items: center; color: #1e293b; }
.ecc-panel-pie { margin-top: 12px; padding-top: 10px; border-top: 1px solid #e2e8f0; }
.ecc-chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
.ecc-chip { border: 1px solid #cbd5e1; background: #f8fafc; border-radius: 14px; padding: 3px 10px; font-size: 12px; cursor: pointer; color: #334155; font-family: inherit; }
.ecc-chip--sel { border-color: #046AE7; background: #046AE7; color: #fff; }
.ecc-props { border-top: 1px solid #e2e8f0; padding-top: 4px; }
.ecc-label { display: block; font-size: 12px; font-weight: 600; color: #475569; margin: 8px 0 4px; }
.ecc-ctrl { width: 100%; border: 1px solid #cbd5e1; border-radius: 5px; padding: 5px 7px; font-size: 13px; background: #fff; color: #1e293b; font-family: inherit; }
.ecc-color { padding: 1px 3px; height: 30px; }
.ecc-grid2 { display: grid; grid-template-columns: 1fr 1fr; column-gap: 8px; }
.ecc-alinear { display: flex; flex-wrap: wrap; gap: 4px; }
.ecc-mini { display: inline-flex; align-items: center; gap: 4px; border: 1px solid #cbd5e1; background: #fff; border-radius: 4px; padding: 2px 8px; font-size: 12px; cursor: pointer; color: #334155; font-family: inherit; }
.ecc-mini--sel { background: #046AE7; border-color: #046AE7; color: #fff; }
.ecc-check { display: flex; gap: 6px; align-items: center; font-size: 12px; margin-top: 8px; color: #334155; }
.ecc-quitar { display: inline-flex; align-items: center; gap: 6px; margin-top: 10px; background: none; border: none; color: #dc2626; font-size: 12px; font-weight: 600; cursor: pointer; padding: 0; font-family: inherit; }
.ecc-link { background: none; border: 0; color: #64748b; font-size: 12px; text-decoration: underline; cursor: pointer; padding: 0; font-family: inherit; }

.ecc-nota { font-size: 12px; color: #64748b; margin: 14px 0 0; }
.ecc-acciones { display: flex; justify-content: flex-end; margin-top: 14px; }
.ecc-guardar { display: inline-flex; align-items: center; gap: 8px; background: #3b82f6; color: #fff; border: none; border-radius: 8px; padding: 10px 18px; font-weight: 600; font-size: 0.9rem; cursor: pointer; font-family: inherit; }
.ecc-guardar:hover:not(:disabled) { background: #2563eb; }
.ecc-guardar:disabled { opacity: .5; cursor: not-allowed; }
</style>
