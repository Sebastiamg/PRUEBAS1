<template>
  <div>
    <vx-card>
      <div class="carga-grid">
        <div class="carga-campo">
          <label class="carga-label">Serie</label>
          <v-select :options="seriesDisponibles" :reduce="x => x.id_serie" label="nombre_serie"
            placeholder="--Seleccione una serie--" v-model="serieSelected" @input="filtrarAsignaturas()" />
        </div>
        <div class="carga-campo">
          <label class="carga-label">Área</label>
          <v-select :options="areasDisponibles" :reduce="x => x.idarea" label="nombrearea"
            placeholder="--Seleccione un área--" v-model="areaSelected" @input="filtrarAsignaturas()" />
        </div>
        <div class="carga-campo carga-accion">
          <vs-button color="warning" type="border" icon-pack="feather" icon="icon-x"
            @click="limpiarFiltros()">Limpiar filtros</vs-button>
        </div>
        <div class="carga-campo">
          <label class="carga-label">Asignatura</label>
          <v-select :options="asignaturas" label="label" placeholder="--Seleccione--" v-model="asignaturaSelected"
            @input="cargarTemas()" />
        </div>
        <div class="carga-campo">
          <label class="carga-label">Unidad</label>
          <v-select :options="unidades" label="label" placeholder="--Seleccione--" v-model="unidadSelected"
            @input="cargarTemas()" />
        </div>
        <div class="carga-campo">
          <label class="carga-label">Tema</label>
          <v-select :options="temas" label="label" placeholder="--Seleccione--" v-model="temaSelected" />
        </div>
      </div>

      <div class="mb-4">
        <vs-button type="border" icon-pack="feather" icon="icon-download"
          @click="descargarPlantilla()">Descargar plantilla Excel</vs-button>
      </div>

      <input type="file" ref="archivo" accept=".xlsx,.xls" style="display: none;" @change="leerArchivo">
      <div class="carga-drop" :class="{ 'carga-drop-activo': arrastrando, 'carga-drop-bloqueado': !temaSelected }"
        @click="abrirSelector()" @dragover.prevent="arrastrando = !!temaSelected" @dragenter.prevent
        @dragleave.prevent="arrastrando = false" @drop.prevent="soltarArchivo($event)">
        <i class="feather icon-upload-cloud carga-drop-icono"></i>
        <div class="carga-drop-titulo">Arrastre aquí el Excel lleno o haga clic para buscarlo</div>
        <div class="carga-drop-sub" v-if="temaSelected">Formato .xlsx · las preguntas se guardan en el tema "{{ temaSelected.label }}"</div>
        <div class="carga-drop-sub" v-else>Primero elija asignatura, unidad y tema</div>
      </div>

      <div v-if="filas.length > 0">
        <vs-divider />
        <div class="flex items-center justify-between mb-3">
          <div>
            <strong>{{ filas.length }}</strong> preguntas leídas ·
            <span style="color: #28c76f;">{{ totalOk }} correctas</span> ·
            <span :style="{ color: totalError > 0 ? '#ea5455' : '#6b7280' }">{{ totalError }} con error</span>
          </div>
          <div>
            <vs-button color="danger" type="flat" class="mr-2" @click="limpiar()">Descartar</vs-button>
            <vs-button color="success" :disabled="totalError > 0 || guardando" @click="guardar()">
              Guardar {{ totalOk }} preguntas
            </vs-button>
          </div>
        </div>
        <p v-if="totalError > 0" class="text-sm mb-3" style="color: #ea5455;">
          Corrija el Excel y vuelva a subirlo: no se guarda nada mientras haya filas con error.
        </p>

        <vs-table :data="filas" max-items="20" pagination>
          <template slot="thead">
            <vs-th>Fila</vs-th>
            <vs-th>Tipo</vs-th>
            <vs-th>Pregunta</vs-th>
            <vs-th>Opciones</vs-th>
            <vs-th>Estado</vs-th>
          </template>
          <template slot-scope="{ data }">
            <vs-tr v-for="(f, i) in data" :key="i">
              <vs-td>{{ f.fila }}</vs-td>
              <vs-td>{{ f.tipoNombre }}</vs-td>
              <vs-td style="max-width: 320px; white-space: normal;">{{ f.descripcion }}</vs-td>
              <vs-td style="white-space: normal;">
                <div v-if="f.tipo === 2">Palabras clave: {{ f.palabrasClave }} (coinciden {{ f.coincidencias }})</div>
                <div v-else-if="f.tipo === 6" style="color: #6b7280;">Se califica manualmente</div>
                <div v-for="(o, j) in f.opciones" :key="j"
                  :style="{ color: o.correcta ? '#28c76f' : 'inherit', fontWeight: o.correcta ? 'bold' : 'normal' }">
                  {{ o.correcta ? '✔' : '•' }} {{ o.opcion }}
                </div>
              </vs-td>
              <vs-td>
                <span v-if="f.error" style="color: #ea5455;">{{ f.error }}</span>
                <span v-else style="color: #28c76f;">Correcta</span>
              </vs-td>
            </vs-tr>
          </template>
        </vs-table>
      </div>
    </vx-card>
  </div>
</template>

<script>
import vSelect from 'vue-select'
import XLSX from 'xlsx'

// La lista se abre colgada del body: dentro de las pestañas quedaba recortada por el contenedor.
const vSelectBody = {
  extends: vSelect,
  props: { appendToBody: { type: Boolean, default: true } },
}

const MAX_OPCIONES = 6
const LETRAS = ['A', 'B', 'C', 'D', 'E', 'F']
const TIPOS = { 5: 'Selección simple', 1: 'Opción múltiple', 3: 'Verdadero/Falso', 2: 'Respuesta cerrada', 6: 'Respuesta abierta' }

// Quita tildes, pasa a minúsculas y deja solo letras/números para comparar textos del Excel.
const norm = (t) => String(t === undefined || t === null ? '' : t)
  .normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')

export default {
  components: { 'v-select': vSelectBody },
  data() {
    return {
      usuario: JSON.parse(localStorage.getItem('usuario')),
      asignaturasOriginal: [],
      asignaturas: [],
      arraySeries: [],
      arrayAreas: [],
      serieSelected: '',
      areaSelected: '',
      asignaturaSelected: null,
      unidades: [1, 2, 3, 4, 5, 6, 7, 8].map(n => ({ id: String(n), label: 'Unidad ' + n })),
      unidadSelected: null,
      temas: [],
      temaSelected: null,
      filas: [],
      guardando: false,
      arrastrando: false,
    }
  },
  computed: {
    // Solo series que tengan asignaturas en el área elegida (y viceversa), para no ofrecer combinaciones vacías
    seriesDisponibles() {
      const base = this.areaSelected
        ? this.asignaturasOriginal.filter(a => a.area_idarea == this.areaSelected)
        : this.asignaturasOriginal
      const ids = new Set(base.map(a => String(a.id_serie)))
      return this.arraySeries.filter(x => ids.has(String(x.id_serie)))
    },
    areasDisponibles() {
      const base = this.serieSelected
        ? this.asignaturasOriginal.filter(a => a.id_serie == this.serieSelected)
        : this.asignaturasOriginal
      const ids = new Set(base.map(a => String(a.area_idarea)))
      return this.arrayAreas.filter(x => ids.has(String(x.idarea)))
    },
    totalOk() { return this.filas.filter(f => !f.error).length },
    totalError() { return this.filas.filter(f => f.error).length },
  },
  created() {
    this.$http.get(this.$server_url + 'asignaturasDoc/0').then(res => {
      this.asignaturasOriginal = res.data
      this.asignaturas = [...res.data]
    })
    this.$http.get(this.$server_url + 'series').then(res => {
      this.arraySeries = res.data.filter(p => p.id_serie != '19' && p.ser_estado == '1')
    })
    this.$http.get(this.$server_url + 'areas').then(res => {
      this.arrayAreas = res.data.area.filter(a => a.estado == '1' && !a.nombrearea.includes('Combo'))
    })
  },
  methods: {
    filtrarAsignaturas() {
      let lista = [...this.asignaturasOriginal]
      if (this.serieSelected) lista = lista.filter(a => a.id_serie == this.serieSelected)
      if (this.areaSelected) lista = lista.filter(a => a.area_idarea == this.areaSelected)
      this.asignaturas = lista
      this.asignaturaSelected = null
      this.cargarTemas()
    },
    limpiarFiltros() {
      this.serieSelected = ''
      this.areaSelected = ''
      this.filtrarAsignaturas()
    },
    cargarTemas() {
      this.temas = []
      this.temaSelected = null
      this.limpiar()
      if (!this.asignaturaSelected || !this.unidadSelected) return
      this.$vs.loading()
      const formData = new FormData()
      formData.append('asignatura', this.asignaturaSelected.id)
      formData.append('unidad', this.unidadSelected.id)
      this.$http.post(this.$server_url + 'temasignunidad', formData)
        .then(res => { this.temas = res.data })
        .catch(() => { this.notificar('No se pudieron cargar los temas', 'danger') })
        .then(() => { this.$vs.loading.close() })
    },
    notificar(text, color) {
      this.$vs.notify({ text, color: color || 'warning', iconPack: 'feather', icon: 'icon-check' })
    },
    limpiar() {
      this.filas = []
      if (this.$refs.archivo) this.$refs.archivo.value = ''
    },
    descargarPlantilla() {
      const cab = ['Tipo', 'Pregunta', 'Puntaje (opcional)', 'Opción A', 'Opción B', 'Opción C', 'Opción D', 'Opción E', 'Opción F', 'Correcta', 'Palabras clave', 'Coincidencias']
      const filas = [
        cab,
        ['Selección simple', '¿Cuál es la capital de Ecuador?', '', 'Quito', 'Guayaquil', 'Cuenca', 'Loja', '', '', 'A', '', ''],
        ['Opción múltiple', '¿Cuáles son números pares?', '', '2', '3', '4', '5', '', '', 'A,C', '', ''],
        ['Verdadero/Falso', 'El agua hierve a 100 °C al nivel del mar.', '', '', '', '', '', '', '', 'Verdadero', '', ''],
        ['Respuesta cerrada', '¿En qué fecha se dio la Batalla de Pichincha?', '', '', '', '', '', '', '', '', '24, mayo, 1822', '2'],
        ['Respuesta abierta', 'Explique con sus palabras qué es la fotosíntesis.', '', '', '', '', '', '', '', '', '', ''],
      ]
      const ayuda = [
        ['Cómo llenar la plantilla'],
        ['Tipo: Selección simple, Opción múltiple, Verdadero/Falso, Respuesta cerrada o Respuesta abierta.'],
        ['Pregunta: texto del enunciado (obligatorio).'],
        ['Puntaje: opcional. Si se deja vacío: selección simple 1, opción múltiple 1, verdadero/falso 0.5.'],
        ['Opciones A a F: llene solo las que use (mínimo 2). En Verdadero/Falso déjelas vacías.'],
        ['Correcta: la letra de la opción correcta (A). En opción múltiple varias separadas por coma (A,C). En Verdadero/Falso escriba Verdadero o Falso.'],
        ['Respuesta cerrada: escriba las palabras clave separadas por coma en "Palabras clave" y cuántas deben coincidir en "Coincidencias" (si lo deja vacío, 1). Respuesta abierta: solo Tipo y Pregunta.'],
        ['No borre ni cambie el orden de la fila de títulos. Máximo 300 preguntas por carga.'],
        ['Esta carga no admite imágenes ni fórmulas: esas preguntas se crean desde el Banco de preguntas.'],
      ]
      const wb = XLSX.utils.book_new()
      const ws = XLSX.utils.aoa_to_sheet(filas)
      ws['!cols'] = [{ wch: 18 }, { wch: 50 }, { wch: 18 }, { wch: 22 }, { wch: 22 }, { wch: 22 }, { wch: 22 }, { wch: 22 }, { wch: 22 }, { wch: 14 }, { wch: 30 }, { wch: 14 }]
      XLSX.utils.book_append_sheet(wb, ws, 'Preguntas')
      const wa = XLSX.utils.aoa_to_sheet(ayuda)
      wa['!cols'] = [{ wch: 120 }]
      XLSX.utils.book_append_sheet(wb, wa, 'Instrucciones')
      XLSX.writeFile(wb, 'plantilla_carga_masiva_preguntas.xlsx')
    },
    abrirSelector() {
      if (!this.temaSelected) { this.notificar('Primero elija asignatura, unidad y tema'); return }
      this.$refs.archivo.click()
    },
    soltarArchivo(e) {
      this.arrastrando = false
      if (!this.temaSelected) { this.notificar('Primero elija asignatura, unidad y tema'); return }
      const file = e.dataTransfer.files[0]
      if (!file) return
      if (!/\.xlsx?$/i.test(file.name)) { this.notificar('El archivo debe ser Excel (.xlsx)', 'danger'); return }
      this.procesarArchivo(file)
    },
    leerArchivo(e) {
      this.procesarArchivo(e.target.files[0])
    },
    procesarArchivo(file) {
      if (!file) return
      const reader = new FileReader()
      reader.onload = (ev) => {
        try {
          const wb = XLSX.read(new Uint8Array(ev.target.result), { type: 'array' })
          const hoja = wb.Sheets[wb.SheetNames[0]]
          const datos = XLSX.utils.sheet_to_json(hoja, { header: 1, defval: '', raw: false })
          this.procesar(datos)
        } catch (err) {
          this.limpiar()
          this.notificar('No se pudo leer el archivo. Use la plantilla en formato .xlsx', 'danger')
        }
      }
      reader.readAsArrayBuffer(file)
    },
    procesar(datos) {
      // datos[0] es la fila de títulos
      const filas = []
      for (let i = 1; i < datos.length; i++) {
        const r = datos[i]
        if (!r || r.every(c => String(c).trim() === '')) continue
        filas.push(this.validarFila(r, i + 1))
      }
      if (filas.length === 0) {
        this.limpiar()
        this.notificar('El archivo no tiene preguntas debajo de la fila de títulos')
        return
      }
      if (filas.length > 300) {
        this.limpiar()
        this.notificar('Máximo 300 preguntas por carga', 'danger')
        return
      }
      this.filas = filas
    },
    tipoDeTexto(t) {
      const n = norm(t)
      if (['seleccionsimple', 'ss', 'simple'].includes(n)) return 5
      if (['opcionmultiple', 'om', 'multiple'].includes(n)) return 1
      if (['verdaderofalso', 'vf', 'verdaderoofalso'].includes(n)) return 3
      if (['respuestacerrada', 'cerrada', 'rc'].includes(n)) return 2
      if (['respuestaabierta', 'abierta', 'ra'].includes(n)) return 6
      return 0
    },
    validarFila(r, fila) {
      const tipo = this.tipoDeTexto(r[0])
      const descripcion = String(r[1] || '').trim()
      const puntajeTxt = String(r[2] || '').trim().replace(',', '.')
      const textos = []
      for (let k = 0; k < MAX_OPCIONES; k++) textos.push(String(r[3 + k] || '').trim())
      const correctaTxt = String(r[9] || '').trim()
      const palabrasTxt = String(r[10] || '').trim()
      const coincTxt = String(r[11] || '').trim()
      const out = { fila, tipo, tipoNombre: TIPOS[tipo] || String(r[0] || '—'), descripcion, puntaje: null, opciones: [], palabrasClave: '', coincidencias: 0, error: '' }

      if (!tipo) { out.error = 'Tipo no válido'; return out }
      if (!descripcion) { out.error = 'Pregunta vacía'; return out }
      if (puntajeTxt !== '') {
        const p = parseFloat(puntajeTxt)
        if (isNaN(p) || p <= 0) { out.error = 'Puntaje no válido'; return out }
        out.puntaje = p
      }

      if (tipo === 6) return out

      if (tipo === 2) {
        const palabras = palabrasTxt.split(',').map(x => x.trim()).filter(x => x)
        if (palabras.length === 0) { out.error = 'Faltan las palabras clave'; return out }
        const coinc = coincTxt === '' ? 1 : parseInt(coincTxt, 10)
        if (isNaN(coinc) || coinc < 1 || coinc > palabras.length) { out.error = 'Coincidencias debe estar entre 1 y ' + palabras.length; return out }
        if (palabras.join(',').replace(/ /g, '').length > 350) { out.error = 'Palabras clave superan 350 caracteres'; return out }
        out.palabrasClave = palabras.join(', ')
        out.coincidencias = coinc
        return out
      }

      if (tipo === 3) {
        const c = norm(correctaTxt)
        const verdadero = ['verdadero', 'v'].includes(c)
        const falso = ['falso', 'f'].includes(c)
        if (!verdadero && !falso) { out.error = 'En Correcta escriba Verdadero o Falso'; return out }
        out.opciones = [{ opcion: 'Verdadero', correcta: verdadero }, { opcion: 'Falso', correcta: falso }]
        return out
      }

      // Selección simple / múltiple: la letra indica la posición en la plantilla (A = columna D).
      const letras = correctaTxt.toUpperCase().split(/[,;\s]+/).filter(x => x)
      if (letras.length === 0) { out.error = 'Falta la opción correcta'; return out }
      for (const l of letras) {
        const idx = LETRAS.indexOf(l)
        if (idx < 0) { out.error = 'Correcta "' + l + '" no válida (use A a F)'; return out }
        if (textos[idx] === '') { out.error = 'La correcta ' + l + ' apunta a una opción vacía'; return out }
      }
      const llenas = textos.filter(t => t !== '')
      if (llenas.length < 2) { out.error = 'Necesita al menos 2 opciones'; return out }
      if (textos.some(t => t.length > 350)) { out.error = 'Una opción supera 350 caracteres'; return out }
      const unicas = [...new Set(letras)]
      if (tipo === 5 && unicas.length !== 1) { out.error = 'Selección simple admite una sola correcta'; return out }
      if (unicas.length === llenas.length) { out.error = 'Todas las opciones son correctas'; return out }
      textos.forEach((t, idx) => {
        if (t !== '') out.opciones.push({ opcion: t, correcta: unicas.includes(LETRAS[idx]) })
      })
      return out
    },
    guardar() {
      if (!this.temaSelected) { this.notificar('Seleccione un tema'); return }
      if (this.totalError > 0 || this.guardando) return
      this.guardando = true
      this.$vs.loading()
      const payload = {
        id_tema: this.temaSelected.id,
        idusuario: this.usuario.idusuario,
        grupo_user: this.usuario.id_group,
        preguntas: this.filas.map(f => ({
          id_tipo_pregunta: f.tipo,
          descripcion: f.descripcion,
          puntaje_pregunta: f.puntaje,
          palabras_clave: f.palabrasClave,
          cant_coincidencias: f.coincidencias,
          opciones: f.opciones,
        })),
      }
      this.$http.post(this.$server_url + 'cargaMasivaPreguntas', payload)
        .then(res => {
          this.notificar(res.data.guardadas + ' preguntas creadas en el tema "' + this.temaSelected.label + '"', 'success')
          this.limpiar()
        })
        .catch(err => {
          const errores = err.response && err.response.data && err.response.data.errores
          this.notificar(errores ? errores.slice(0, 3).join(' · ') : 'No se pudo guardar. No se creó ninguna pregunta.', 'danger')
        })
        .then(() => {
          this.guardando = false
          this.$vs.loading.close()
        })
    },
  },
}
</script>

<style scoped>
.carga-drop {
  border: 2px dashed #a8b3cf;
  border-radius: 8px;
  padding: 36px 20px;
  text-align: center;
  cursor: pointer;
  color: #6b7280;
}

.carga-drop-activo {
  border-color: #1a76fa;
  background: #f1f6ff;
}

.carga-drop-bloqueado {
  cursor: not-allowed;
  opacity: 0.6;
}

.carga-drop-icono {
  display: block;
  font-size: 32px;
  margin-bottom: 8px;
  color: #a8b3cf;
}

.carga-drop-titulo {
  font-weight: 600;
}

.carga-drop-sub {
  margin-top: 4px;
  font-size: 12px;
}

.carga-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  align-items: end;
  margin-bottom: 20px;
}

.carga-campo {
  min-width: 0;
}

.carga-accion {
  display: flex;
  align-items: flex-end;
}

.carga-label {
  display: block;
  margin-bottom: 6px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.4px;
  text-transform: uppercase;
  color: #6b7280;
}

@media (max-width: 900px) {
  .carga-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
/* ==== modo oscuro (generado) ==== */
body.theme-dark .carga-drop { border: 2px dashed #555b82; color: #c2c6dc; }
body.theme-dark .carga-drop-activo { background: hsla(219,100%,60%,.16); }
body.theme-dark .carga-drop-icono { color: #9aa3c7; }
body.theme-dark .carga-label { color: #c2c6dc; }
/* ==== fin modo oscuro ==== */
</style>

<style>
/* Lista de los v-select colgada del body (fuera de .v-select no llegan los colores del tema) */
body > .vs__dropdown-menu {
  z-index: 150000;
}
body > .vs__dropdown-menu .vs__dropdown-option {
  color: #626262;
}
body > .vs__dropdown-menu .vs__dropdown-option--highlight {
  color: #fff !important;
}
body.theme-dark > .vs__dropdown-menu {
  background: #262c49;
}
body.theme-dark > .vs__dropdown-menu .vs__dropdown-option {
  color: #c2c6dc;
}
</style>
