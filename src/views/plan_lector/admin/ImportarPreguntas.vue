<template>
  <div class="pla pli">
    <template v-if="!preguntas">
      <ol class="pli-pasos">
        <li>
          <strong>Descargue el formato</strong> y escriba una pregunta por fila; los textos para leer van en la hoja «Lecturas» (la hoja «Instrucciones» explica todo).
          <a class="pla-link ml-1" @click="descargarFormato"><i class="feather icon-download mr-1"></i>Descargar formato</a>
        </li>
        <li><strong>Cargue el archivo.</strong> Antes de importar verá cada fila y los errores que tenga.</li>
      </ol>
      <div class="pli-zona" :class="{ encima: arrastrando }" @click="$refs.archivo.click()"
           @dragover.prevent="arrastrando = true" @dragleave.prevent="arrastrando = false" @drop.prevent="soltar">
        <i class="feather icon-upload-cloud"></i>
        <p><strong>Arrastre aquí el Excel</strong> o haga clic para buscarlo</p>
        <span class="pla-gris pla-pequeno">Archivo .xlsx o .xls con el formato descargado</span>
      </div>
      <input ref="archivo" type="file" accept=".xlsx,.xls" class="hidden" @change="elegir">
      <p v-if="errorArchivo" class="pli-error"><i class="feather icon-alert-circle mr-1"></i>{{ errorArchivo }}</p>
    </template>

    <template v-else>
      <div class="pli-resumen">
        <span class="pli-archivo"><i class="feather icon-file-text"></i>{{ nombreArchivo }}</span>
        <span class="pla-badge pla-badge-verde">{{ validas.length }} listas</span>
        <span v-if="conError.length" class="pla-badge pla-badge-rojo">{{ conError.length }} con error</span>
        <span v-if="lecturasValidas.length" class="pla-badge pla-badge-azul">{{ lecturasValidas.length }} {{ lecturasValidas.length === 1 ? 'lectura' : 'lecturas' }}</span>
        <span v-if="ignoradas" class="pla-badge">{{ ignoradas }} de ejemplo, no se importan</span>
        <a class="pla-link pla-pequeno pli-otro" @click="reiniciar">Cargar otro archivo</a>
      </div>

      <div v-if="lecturas.length" class="pli-lecturas">
        <span class="pla-label">Lecturas del archivo</span>
        <div v-for="l in lecturas" :key="l.fila" class="pli-lectura" :class="{ 'pli-fila-error': l.error }">
          <i class="feather" :class="l.error ? 'icon-x-circle pli-mal' : 'icon-book-open'"></i>
          <strong>{{ l.titulo || 'Sin título' }}</strong>
          <span class="pla-gris pla-pequeno">{{ l.error ? 'Fila ' + l.fila + ': ' + l.error : palabras(l.texto) + ' palabras · ' + usos(l) }}</span>
        </div>
      </div>

      <div v-if="!preguntas.length" class="pla-vacio">
        <h4>No hay preguntas para importar</h4>
        <p>El archivo solo tiene filas de ejemplo o está vacío. Escriba sus preguntas con un número en la columna N°.</p>
      </div>

      <div v-else class="pli-tabla">
        <vs-table :data="filas" max-items="500">
          <template slot="thead">
            <vs-th>Fila</vs-th>
            <vs-th>Tipo</vs-th>
            <vs-th>Pregunta</vs-th>
            <vs-th v-if="hayLecturas">Lectura</vs-th>
            <vs-th>Respuesta</vs-th>
            <vs-th>Puntaje</vs-th>
            <vs-th>Estado</vs-th>
          </template>
          <template slot-scope="{ data }">
            <vs-tr v-for="p in data" :key="p.fila" :class="{ 'pli-fila-error': p.error }">
              <vs-td><span class="pla-gris">{{ p.fila }}</span></vs-td>
              <vs-td>{{ p.tipo ? nombreTipo(p.tipo) : p.tipoTexto || '—' }}</vs-td>
              <vs-td><div class="pli-enunciado">{{ p.enunciado || '—' }}</div></vs-td>
              <vs-td v-if="hayLecturas"><span class="pla-pequeno">{{ p.lectura || '—' }}</span></vs-td>
              <vs-td><div class="pli-detalle">{{ p.error ? '' : resumen(p) }}</div></vs-td>
              <vs-td>{{ p.error ? '' : p.puntaje }}</vs-td>
              <vs-td>
                <span v-if="p.error" class="pli-mal"><i class="feather icon-x-circle"></i>{{ p.error }}</span>
                <span v-else class="pli-bien"><i class="feather icon-check-circle"></i>Lista</span>
              </vs-td>
            </vs-tr>
          </template>
        </vs-table>
      </div>

      <div v-if="validas.length && totalPreguntas" class="pli-modo">
        <span class="pla-label">La prueba ya tiene {{ totalPreguntas }} {{ totalPreguntas === 1 ? 'pregunta' : 'preguntas' }}</span>
        <vs-radio v-model="modo" vs-value="agregar" vs-name="pli-modo">Agregar las nuevas al final</vs-radio>
        <vs-radio v-model="modo" vs-value="reemplazar" vs-name="pli-modo" :disabled="totalIntentos > 0">Reemplazar las preguntas actuales</vs-radio>
        <p v-if="totalIntentos > 0" class="pla-ayuda">No se pueden reemplazar porque ya hay estudiantes que rindieron la prueba.</p>
      </div>

      <p v-if="conError.length && validas.length" class="pla-ayuda">
        Las filas con error no se importan. Puede corregirlas en el Excel y cargarlo otra vez.
      </p>
    </template>

    <div class="pla-pie">
      <vs-button type="flat" color="dark" @click="$emit('cancelar')">Cancelar</vs-button>
      <vs-button v-if="preguntas" color="primary" icon-pack="feather" icon="icon-upload" :disabled="!validas.length || importando" @click="importar">
        {{ importando ? 'Importando...' : textoBoton }}
      </vs-button>
    </div>
  </div>
</template>

<script>
import XLSX from 'xlsx'
import { construirFormato, leerFormato, claveLectura, TIPOS } from '../planLector'
import './planLectorAdmin.css'

export default {
  name: 'ImportarPreguntas',
  props: {
    pruebaId: { type: [Number, String], required: true },
    totalPreguntas: { type: Number, default: 0 },
    totalIntentos: { type: Number, default: 0 },
    lecturasExistentes: { type: Array, default: () => [] }
  },
  data () {
    return {
      preguntas: null,
      lecturas: [],
      ignoradas: 0,
      nombreArchivo: '',
      errorArchivo: '',
      arrastrando: false,
      modo: 'agregar',
      importando: false
    }
  },
  computed: {
    lecturasValidas () { return this.lecturas.filter(l => !l.error) },
    // Títulos de lectura que se pueden usar: los del archivo y, si se agregan al final, los que ya tiene la prueba
    titulosLectura () {
      const t = {}
      this.lecturasValidas.forEach(l => { t[claveLectura(l.titulo)] = true })
      if (this.modo !== 'reemplazar') this.lecturasExistentes.forEach(l => { t[claveLectura(l.titulo)] = true })
      return t
    },
    hayLecturas () { return this.lecturas.length > 0 || (this.preguntas || []).some(p => p.lectura) },
    filas () {
      return (this.preguntas || []).map(p => {
        if (p.error || !p.lectura || this.titulosLectura[claveLectura(p.lectura)]) return p
        return Object.assign({}, p, { error: `La lectura «${p.lectura}» no está en la hoja Lecturas` })
      })
    },
    validas () { return this.filas.filter(p => !p.error) },
    conError () { return this.filas.filter(p => p.error) },
    textoBoton () {
      const n = this.validas.length
      const base = `Importar ${n} ${n === 1 ? 'pregunta' : 'preguntas'}`
      return this.conError.length ? `${base} (se omiten ${this.conError.length})` : base
    }
  },
  methods: {
    nombreTipo (tipo) { return (TIPOS[tipo] || {}).nombre || tipo },
    palabras (texto) { const t = String(texto || '').trim(); return t ? t.split(/\s+/).length : 0 },
    usos (l) {
      const n = (this.preguntas || []).filter(p => p.lectura && claveLectura(p.lectura) === claveLectura(l.titulo)).length
      return n ? n + (n === 1 ? ' pregunta' : ' preguntas') : 'ninguna pregunta la usa'
    },
    resumen (p) {
      switch (p.tipo) {
        case 'opcion_unica':
        case 'opcion_multiple': {
          const correctas = p.opciones.filter(o => o.es_correcta).map(o => o.texto)
          return `${p.opciones.length} opciones · correcta: ${correctas.join(', ')}`
        }
        case 'verdadero_falso': return p.opciones[0].es_correcta ? 'Verdadero' : 'Falso'
        case 'respuesta_corta': return p.opciones.map(o => o.texto).join(' · ')
        case 'abierta': return p.puntaje === 0 ? 'Opinión (no se califica)' : (p.respuesta_guia ? 'Guía: ' + p.respuesta_guia : 'Se califica a mano')
        case 'emparejar': return p.opciones.filter(o => o.texto).map(o => o.texto + ' → ' + o.pareja).join(' · ')
        case 'ordenar': return p.opciones.map((o, i) => (i + 1) + '. ' + o.texto).join('  ')
        default: return ''
      }
    },
    descargarFormato () {
      XLSX.writeFile(construirFormato(XLSX), 'Formato preguntas.xlsx')
    },
    elegir (e) {
      const archivo = e.target.files && e.target.files[0]
      if (archivo) this.leer(archivo)
      e.target.value = ''
    },
    soltar (e) {
      this.arrastrando = false
      const archivo = e.dataTransfer.files && e.dataTransfer.files[0]
      if (archivo) this.leer(archivo)
    },
    leer (archivo) {
      this.errorArchivo = ''
      if (!/\.xlsx?$/i.test(archivo.name)) {
        this.errorArchivo = 'El archivo debe ser un Excel (.xlsx o .xls)'
        return
      }
      const lector = new FileReader()
      lector.onload = ev => {
        try {
          const resultado = leerFormato(XLSX, new Uint8Array(ev.target.result))
          this.preguntas = resultado.preguntas
          this.lecturas = resultado.lecturas || []
          this.ignoradas = resultado.ignoradas
          this.nombreArchivo = archivo.name
        } catch (err) {
          this.errorArchivo = err.message || 'No se pudo leer el archivo'
        }
      }
      lector.onerror = () => { this.errorArchivo = 'No se pudo leer el archivo' }
      lector.readAsArrayBuffer(archivo)
    },
    reiniciar () {
      this.preguntas = null
      this.lecturas = []
      this.ignoradas = 0
      this.nombreArchivo = ''
      this.modo = 'agregar'
    },
    async importar () {
      this.importando = true
      try {
        const preguntas = this.validas.map(p => ({
          fila: p.fila,
          tipo: p.tipo,
          enunciado: p.enunciado,
          lectura: p.lectura || '',
          texto_apoyo: p.texto_apoyo,
          destreza: p.destreza || '',
          puntaje: p.puntaje,
          respuesta_guia: p.respuesta_guia,
          opciones: p.opciones
        }))
        const { data } = await this.$http.post(this.$server_url + 'plan-lector/pruebas/' + this.pruebaId + '/preguntas/importar', {
          preguntas,
          lecturas: this.lecturasValidas.map(l => ({ fila: l.fila, titulo: l.titulo, texto: l.texto })),
          reemplazar: this.modo === 'reemplazar'
        })
        if (data.status !== 1) {
          const detalle = data.errores && data.errores.length ? ' ' + data.errores.slice(0, 3).join(' | ') : ''
          return this.$vs.notify({ color: 'danger', title: 'No se importó', text: data.message + detalle, time: 7000 })
        }
        this.$vs.notify({ color: 'success', title: 'Importación lista', text: data.message })
        this.$emit('importadas')
      } catch (e) {
        this.$vs.notify({ color: 'danger', title: 'Error', text: 'No hay conexión con el servidor' })
      } finally {
        this.importando = false
      }
    }
  }
}
</script>

<style>
.pli-pasos { margin: 0 0 16px; padding-left: 20px; color: #334155; line-height: 1.7; }
.pli-zona { border: 2px dashed #b6c7dc; border-radius: 10px; padding: 34px 16px; text-align: center; cursor: pointer; background: #fafcff; color: #334155; transition: border-color .15s, background .15s; }
.pli-zona i { font-size: 34px; color: #046ae7; }
.pli-zona p { margin: 8px 0 2px; }
.pli-zona:hover, .pli-zona.encima { border-color: #046ae7; background: #f2f7fe; }
.pli-error { color: #b42318; margin-top: 10px; font-size: 13px; }
.pli-resumen { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }
.pli-archivo { display: inline-flex; align-items: center; gap: 6px; font-weight: 600; margin-right: 4px; }
.pli-otro { margin-left: auto; }
.pli-tabla { max-height: 52vh; overflow: auto; border: 1px solid #e2e8f0; border-radius: 8px; font-size: 13px; }
.pli-tabla .vs-con-table .vs-table--header { display: none; }
.pli-lecturas { display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px; }
.pli-lectura { display: flex; align-items: center; gap: 8px; border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 12px; background: #fff; flex-wrap: wrap; }
.pli-lectura i.icon-book-open { color: #046ae7; }
.pli-lectura.pli-fila-error { background: #fffafa; border-color: #f5c2c2; }
.pli-fila-error td { background: #fffafa !important; }
.pli-enunciado { max-width: 300px; }
.pli-detalle { max-width: 280px; color: #475569; }
.pli-bien { color: #1f7a4a; display: inline-flex; gap: 4px; align-items: center; white-space: nowrap; }
.pli-mal { color: #b42318; display: inline-flex; gap: 4px; align-items: flex-start; }
.pli-modo { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; margin-top: 14px; }
</style>
