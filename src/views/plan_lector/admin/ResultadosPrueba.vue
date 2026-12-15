<template>
  <div class="pla plres">
    <!-- Contenido en su propio contenedor: vs-popup se muda al body y Vue no inserta nodos nuevos antes de él -->
    <div class="plres-contenido">
    <div class="pla-cabecera">
      <div class="plres-filtro">
        <span class="pla-label">Ver resultados de</span>
        <v-select v-model="filtro" :options="opcionesFiltro" label="nombre" :reduce="o => o.id" :clearable="false" :searchable="opcionesFiltro.length > 8" />
      </div>
      <div class="pla-acciones">
        <vs-button type="border" color="primary" icon-pack="feather" icon="icon-refresh-cw" @click="cargar">Actualizar</vs-button>
        <vs-button color="primary" icon-pack="feather" icon="icon-download" :disabled="!finalizados.length" @click="exportar">Exportar Excel</vs-button>
      </div>
    </div>

    <div v-if="cargando && !datos" class="pla-vacio">Cargando resultados...</div>

    <template v-else-if="datos">
      <div v-if="!intentos.length" class="pla-vacio">
        <h4>Aún no hay respuestas</h4>
        <p>Cuando los estudiantes envíen la prueba, aquí verá sus notas, las gráficas y el análisis de cada pregunta.</p>
      </div>

      <template v-else>
        <!-- Indicadores -->
        <div class="pla-kpis">
          <div class="pla-kpi">
            <span class="pla-kpi-etiqueta">Estudiantes evaluados</span>
            <span class="pla-kpi-valor">{{ finalizados.length }}</span>
            <span v-if="enCurso.length" class="pla-kpi-nota">{{ enCurso.length }} resolviendo ahora</span>
          </div>
          <div class="pla-kpi">
            <span class="pla-kpi-etiqueta">Promedio</span>
            <span class="pla-kpi-valor">{{ numero(promedio) }}</span>
            <span class="pla-kpi-nota">sobre {{ notaMaxima }}</span>
          </div>
          <div class="pla-kpi">
            <span class="pla-kpi-etiqueta">Aprobados</span>
            <span class="pla-kpi-valor">{{ porcentajeAprobados }}%</span>
            <span class="pla-kpi-nota">{{ aprobados }} de {{ finalizados.length }} (nota ≥ {{ notaAprobacion }})</span>
          </div>
          <div class="pla-kpi">
            <span class="pla-kpi-etiqueta">Nota más alta / más baja</span>
            <span class="pla-kpi-valor">{{ numero(maxima) }} <span class="plres-sep">/</span> {{ numero(minima) }}</span>
          </div>
          <div class="pla-kpi">
            <span class="pla-kpi-etiqueta">Tiempo promedio</span>
            <span class="pla-kpi-valor plres-kpi-texto">{{ tiempoPromedio ? duracion(tiempoPromedio) : '—' }}</span>
          </div>
          <div class="pla-kpi" :class="{ 'plres-kpi-alerta': porRevisar.length }">
            <span class="pla-kpi-etiqueta">Por calificar</span>
            <span class="pla-kpi-valor">{{ porRevisar.length }}</span>
            <span class="pla-kpi-nota">exámenes con respuestas abiertas</span>
            <a v-if="porRevisar.length" class="pla-link pla-pequeno plres-kpi-link" @click="$emit('ir-examenes', 'por_calificar')">Calificar ahora →</a>
          </div>
        </div>

        <!-- Gráficas -->
        <div v-if="finalizados.length" class="plres-graficas">
          <div class="pla-tarjeta plres-grafica-ancha">
            <h4 class="pla-seccion">Distribución de notas</h4>
            <vue-apex-charts type="bar" height="260" :options="graficaDistribucion.opciones" :series="graficaDistribucion.series" />
          </div>
          <div class="pla-tarjeta">
            <h4 class="pla-seccion">Aprobados</h4>
            <vue-apex-charts type="donut" height="260" :options="graficaAprobados.opciones" :series="graficaAprobados.series" />
          </div>
        </div>

        <div v-if="finalizados.length && graficaPreguntas.series[0].data.length" class="pla-tarjeta plres-bloque">
          <h4 class="pla-seccion">Acierto por pregunta</h4>
          <p class="pla-gris pla-pequeno">Porcentaje del puntaje obtenido en cada pregunta. En rojo las que más cuestan (menos de 50%).</p>
          <vue-apex-charts type="bar" :height="260" :options="graficaPreguntas.opciones" :series="graficaPreguntas.series" />
        </div>

        <!-- Por destreza y por lectura: qué tipo de comprensión cuesta más -->
        <div v-if="finalizados.length && (porDestreza.length || porLectura.length > 1)" class="plres-graficas plres-dos">
          <div v-if="porDestreza.length" class="pla-tarjeta">
            <h4 class="pla-seccion">Acierto por destreza</h4>
            <p class="pla-gris pla-pequeno">Promedio del puntaje obtenido en las preguntas de cada destreza.</p>
            <div v-for="d in porDestreza" :key="d.nombre" class="plres-fila-barra">
              <div class="plres-fila-cab"><strong>{{ d.nombre }}</strong><span class="pla-gris pla-pequeno">{{ d.detalle }}</span></div>
              <div class="plres-fila-medida">
                <div class="plres-barra"><span :class="clasePorcentaje(d.porcentaje)" :style="{ width: (d.porcentaje || 0) + '%' }"></span></div>
                <span class="plres-porcentaje" :class="clasePorcentaje(d.porcentaje)">{{ d.porcentaje === null ? '—' : d.porcentaje + '%' }}</span>
              </div>
            </div>
          </div>
          <div v-if="porLectura.length > 1" class="pla-tarjeta">
            <h4 class="pla-seccion">Acierto por lectura</h4>
            <p class="pla-gris pla-pequeno">Promedio del puntaje obtenido en las preguntas de cada lectura.</p>
            <div v-for="l in porLectura" :key="l.nombre" class="plres-fila-barra">
              <div class="plres-fila-cab"><strong>{{ l.nombre }}</strong><span class="pla-gris pla-pequeno">{{ l.detalle }}</span></div>
              <div class="plres-fila-medida">
                <div class="plres-barra"><span :class="clasePorcentaje(l.porcentaje)" :style="{ width: (l.porcentaje || 0) + '%' }"></span></div>
                <span class="plres-porcentaje" :class="clasePorcentaje(l.porcentaje)">{{ l.porcentaje === null ? '—' : l.porcentaje + '%' }}</span>
              </div>
            </div>
          </div>
        </div>

        <div v-if="graficaInstituciones" class="pla-tarjeta plres-bloque">
          <h4 class="pla-seccion">Promedio por institución</h4>
          <vue-apex-charts type="bar" :height="graficaInstituciones.alto" :options="graficaInstituciones.opciones" :series="graficaInstituciones.series" />
        </div>

        <!-- Análisis por pregunta -->
        <div v-if="finalizados.length" class="plres-bloque">
          <h4 class="pla-seccion">Análisis por pregunta</h4>
          <div v-for="p in datos.preguntas" :key="p.id" class="plres-pregunta">
            <button type="button" class="plres-pregunta-cab" @click="alternar(p.id)">
              <span class="plres-num">{{ p.numero }}</span>
              <span class="plres-enunciado">{{ p.enunciado }}</span>
              <span class="pla-badge">{{ nombreTipo(p.tipo) }}</span>
              <span class="plres-porcentaje" :class="clasePorcentaje(p.porcentaje)">
                {{ p.porcentaje === null ? (p.puntaje > 0 ? 'Por calificar' : 'Opinión') : p.porcentaje + '%' }}
              </span>
              <i class="feather" :class="abiertas[p.id] ? 'icon-chevron-up' : 'icon-chevron-down'"></i>
            </button>
            <div v-if="p.porcentaje !== null" class="plres-barra"><span :class="clasePorcentaje(p.porcentaje)" :style="{ width: p.porcentaje + '%' }"></span></div>

            <div v-if="abiertas[p.id]" class="plres-detalle">
              <div class="plres-conteos">
                <span><strong>{{ p.correctas }}</strong> correctas</span>
                <span v-if="p.parciales"><strong>{{ p.parciales }}</strong> parciales</span>
                <span><strong>{{ p.incorrectas }}</strong> incorrectas</span>
                <span><strong>{{ p.sin_responder }}</strong> sin responder</span>
                <span v-if="p.pendientes" class="plres-pend"><strong>{{ p.pendientes }}</strong> por calificar</span>
              </div>

              <template v-if="['opcion_unica', 'opcion_multiple', 'verdadero_falso'].includes(p.tipo)">
                <div v-for="(o, j) in p.opciones" :key="o.id" class="plres-opcion" :class="{ correcta: o.es_correcta }">
                  <span class="plres-opcion-texto">
                    <i class="feather" :class="o.es_correcta ? 'icon-check-circle' : 'icon-circle'"></i>
                    <template v-if="p.tipo !== 'verdadero_falso'">{{ letras[j] }}. </template>
                    <img v-if="o.imagen" :src="$data_url + o.imagen" class="plres-opcion-img" alt="">{{ o.texto }}
                  </span>
                  <span class="plres-opcion-barra"><span :style="{ width: porc(o.elegidas, p.total) + '%' }"></span></span>
                  <span class="plres-opcion-valor">{{ porc(o.elegidas, p.total) }}% · {{ o.elegidas }}</span>
                </div>
                <p class="pla-ayuda">Porcentaje de estudiantes que marcó cada opción.</p>
              </template>

              <template v-else-if="p.tipo === 'emparejar' || p.tipo === 'ordenar'">
                <div v-for="o in p.opciones.filter(x => x.texto)" :key="o.id" class="plres-opcion correcta">
                  <span class="plres-opcion-texto">
                    <template v-if="p.tipo === 'emparejar'">{{ o.texto }} → {{ o.pareja }}</template>
                    <template v-else>{{ o.orden }}. {{ o.texto }}</template>
                  </span>
                  <span class="plres-opcion-barra"><span :style="{ width: porc(o.elegidas, p.total) + '%' }"></span></span>
                  <span class="plres-opcion-valor">{{ porc(o.elegidas, p.total) }}% · {{ o.elegidas }}</span>
                </div>
                <p class="pla-ayuda">{{ p.tipo === 'emparejar' ? 'Porcentaje de estudiantes que acertó cada pareja.' : 'Porcentaje de estudiantes que dejó cada elemento en su lugar.' }}</p>
              </template>

              <template v-else-if="p.tipo === 'respuesta_corta'">
                <p class="pla-pequeno"><span class="pla-gris">Aceptadas:</span> {{ p.opciones.map(o => o.texto).join(' · ') }}</p>
                <div v-for="(f, k) in p.frecuentes" :key="k" class="plres-opcion" :class="{ correcta: f.correcta }">
                  <span class="plres-opcion-texto"><i class="feather" :class="f.correcta ? 'icon-check-circle' : 'icon-x-circle'"></i>{{ f.texto }}</span>
                  <span class="plres-opcion-barra"><span :style="{ width: porc(f.total, p.total) + '%' }"></span></span>
                  <span class="plres-opcion-valor">{{ f.total }}</span>
                </div>
                <p v-if="!p.frecuentes.length" class="pla-gris">Nadie respondió esta pregunta.</p>
              </template>

              <template v-else-if="p.tipo === 'abierta'">
                <p v-if="p.respuesta_guia" class="pla-pequeno"><span class="pla-gris">Respuesta esperada:</span> {{ p.respuesta_guia }}</p>
                <div class="plres-textos">
                  <div v-for="t in p.textos" :key="t.respuesta_id" class="plres-texto">
                    <div class="plres-texto-cab">
                      <strong>{{ nombreDe(t.intento_id) }}</strong>
                      <span v-if="p.puntaje > 0" class="pla-badge" :class="t.puntaje === null ? 'pla-badge-ambar' : 'pla-badge-verde'">
                        {{ t.puntaje === null ? 'Por calificar' : numero(t.puntaje) + ' de ' + p.puntaje }}
                      </span>
                      <a v-if="p.puntaje > 0" class="pla-link pla-pequeno ml-auto" @click="revisar(t.intento_id, p.id)">{{ t.puntaje === null ? 'Calificar' : 'Cambiar' }}</a>
                    </div>
                    <p>{{ t.texto }}</p>
                  </div>
                  <p v-if="!p.textos.length" class="pla-gris">Nadie respondió esta pregunta.</p>
                </div>
              </template>
            </div>
          </div>
        </div>
      </template>
    </template>
    </div>

    <vs-popup class="pla-popup-ancho" title="Respuestas del estudiante" :active.sync="popupRevision">
      <revision-intento v-if="popupRevision && revisionId" :key="revisionId + '-' + revisionPregunta" :intento-id="revisionId" :pregunta-foco="revisionPregunta" @cambio="hubieronCambios = true" />
    </vs-popup>
  </div>
</template>

<script>
import XLSX from 'xlsx'
import VueApexCharts from 'vue-apexcharts'
import vSelect from 'vue-select'
import 'vue-select/dist/vue-select.css'
import RevisionIntento from './RevisionIntento.vue'
import { TIPOS, LETRAS, numero, fecha, duracion } from '../planLector'
import './planLectorAdmin.css'

const vSelectPl = { extends: vSelect, props: { appendToBody: { type: Boolean, default: true } } }
const COLORES = { primario: '#046AE7', exito: '#28C76F', peligro: '#EA5455', aviso: '#FF9F43', gris: '#94A3B8' }

export default {
  name: 'ResultadosPrueba',
  components: { VueApexCharts, 'v-select': vSelectPl, RevisionIntento },
  props: {
    pruebaId: { type: [Number, String], required: true },
    aplicacionInicial: { type: [Number, String], default: null },
    version: { type: Number, default: 0 }
  },
  data () {
    return {
      datos: null,
      cargando: false,
      filtro: this.aplicacionInicial ? Number(this.aplicacionInicial) : null,
      abiertas: {},
      popupRevision: false,
      revisionId: null,
      revisionPregunta: null,
      hubieronCambios: false,
      letras: LETRAS.map(l => l.toUpperCase())
    }
  },
  computed: {
    opcionesFiltro () {
      const aps = (this.datos && this.datos.aplicaciones) || []
      return [{ id: null, nombre: 'Todas las instituciones' }].concat(aps.map(a => ({
        id: Number(a.id),
        nombre: (a.institucion || 'Institución #' + a.institucion_id) + (a.curso ? ' · ' + a.curso : '')
      })))
    },
    intentos () { return (this.datos && this.datos.intentos) || [] },
    finalizados () { return this.intentos.filter(i => i.estado === 'finalizado') },
    enCurso () { return this.intentos.filter(i => i.estado !== 'finalizado') },
    porRevisar () { return this.finalizados.filter(i => Number(i.pendientes_revision) > 0) },
    notaMaxima () { return this.datos ? Number(this.datos.prueba.nota_maxima) : 10 },
    notaAprobacion () { return this.datos ? Number(this.datos.prueba.nota_aprobacion) : 7 },
    notas () { return this.finalizados.map(i => Number(i.nota) || 0) },
    promedio () { return this.notas.length ? this.notas.reduce((a, b) => a + b, 0) / this.notas.length : null },
    maxima () { return this.notas.length ? Math.max(...this.notas) : null },
    minima () { return this.notas.length ? Math.min(...this.notas) : null },
    aprobados () { return this.notas.filter(n => n >= this.notaAprobacion).length },
    porcentajeAprobados () { return this.notas.length ? Math.round(this.aprobados / this.notas.length * 100) : 0 },
    tiempoPromedio () {
      const t = this.finalizados.map(i => Number(i.duracion_segundos) || 0).filter(Boolean)
      return t.length ? t.reduce((a, b) => a + b, 0) / t.length : 0
    },
    preguntasCalificables () { return ((this.datos && this.datos.preguntas) || []).filter(p => p.puntaje > 0) },
    totalCalificables () { return this.preguntasCalificables.length },
    nombres () {
      const mapa = {}
      this.intentos.forEach(i => { mapa[i.id] = i.apellidos + ' ' + i.nombres })
      return mapa
    },
    graficaDistribucion () {
      const tramos = 10
      const ancho = this.notaMaxima / tramos
      const conteo = new Array(tramos).fill(0)
      this.notas.forEach(n => {
        conteo[Math.min(tramos - 1, Math.max(0, Math.floor(n / ancho)))]++
      })
      const etiqueta = v => (Number.isInteger(v) ? v : v.toFixed(1))
      const categorias = conteo.map((_, k) => etiqueta(k * ancho) + '–' + etiqueta((k + 1) * ancho))
      const limite = this.notaAprobacion
      return {
        series: [{ name: 'Estudiantes', data: conteo }],
        opciones: {
          chart: { toolbar: { show: false }, fontFamily: 'Montserrat, sans-serif' },
          plotOptions: { bar: { columnWidth: '62%', borderRadius: 3, distributed: true } },
          colors: categorias.map((_, k) => ((k + 1) * ancho <= limite ? COLORES.peligro : COLORES.exito)),
          fill: { type: 'solid', opacity: 0.9 },
          legend: { show: false },
          dataLabels: { enabled: true, style: { fontSize: '11px', colors: ['#fff'] } },
          xaxis: { categories: categorias, title: { text: 'Nota' } },
          yaxis: { title: { text: 'Estudiantes' }, labels: { formatter: v => Math.round(v) }, forceNiceScale: true },
          tooltip: { y: { formatter: v => v + (v === 1 ? ' estudiante' : ' estudiantes') } },
          grid: { borderColor: '#eef2f6' }
        }
      }
    },
    graficaAprobados () {
      const noAprobados = this.notas.length - this.aprobados
      return {
        series: [this.aprobados, noAprobados],
        opciones: {
          chart: { fontFamily: 'Montserrat, sans-serif' },
          labels: ['Aprobados', 'No aprobados'],
          colors: [COLORES.exito, COLORES.peligro],
          fill: { type: 'solid' },
          legend: { position: 'bottom' },
          dataLabels: { enabled: true, formatter: v => Math.round(v) + '%' },
          stroke: { width: 2 },
          plotOptions: {
            pie: {
              donut: {
                size: '62%',
                labels: { show: true, total: { show: true, label: 'Evaluados', formatter: () => String(this.notas.length) } }
              }
            }
          }
        }
      }
    },
    graficaPreguntas () {
      // Solo las que ya tienen calificación (las abiertas por calificar no tienen porcentaje todavía)
      const ps = this.preguntasCalificables.filter(p => p.porcentaje !== null)
      const valores = ps.map(p => p.porcentaje)
      return {
        series: [{ name: 'Acierto', data: valores }],
        opciones: {
          chart: { toolbar: { show: false }, fontFamily: 'Montserrat, sans-serif' },
          plotOptions: { bar: { columnWidth: ps.length > 25 ? '80%' : '55%', borderRadius: 3, distributed: true } },
          colors: valores.map(v => (v < 50 ? COLORES.peligro : v < 75 ? COLORES.aviso : COLORES.exito)),
          fill: { type: 'solid', opacity: 0.9 },
          legend: { show: false },
          dataLabels: { enabled: ps.length <= 20, formatter: v => Math.round(v) + '%', style: { fontSize: '10px', colors: ['#fff'] } },
          xaxis: { categories: ps.map(p => 'P' + p.numero) },
          yaxis: { max: 100, min: 0, tickAmount: 5, labels: { formatter: v => Math.round(v) + '%' } },
          tooltip: {
            custom: ({ dataPointIndex }) => {
              const p = ps[dataPointIndex]
              const texto = String(p.enunciado).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
              return `<div class="plres-tooltip"><strong>Pregunta ${p.numero} · ${p.porcentaje === null ? 'por calificar' : p.porcentaje + '%'}</strong><span>${texto.length > 120 ? texto.slice(0, 120) + '…' : texto}</span></div>`
            }
          },
          grid: { borderColor: '#eef2f6' }
        }
      }
    },
    porDestreza () {
      const lista = (this.datos && this.datos.destrezas) || []
      return lista.map(d => ({
        nombre: d.destreza,
        porcentaje: d.porcentaje,
        detalle: (d.preguntas.length === 1 ? 'Pregunta ' : 'Preguntas ') + d.preguntas.join(', ')
      }))
    },
    porLectura () {
      // Ponderado por el puntaje de cada pregunta (las abiertas por calificar no cuentan todavía)
      const lecturas = (this.datos && this.datos.lecturas) || []
      const grupos = {}
      this.preguntasCalificables.forEach(p => {
        const lectura = lecturas.find(l => Number(l.id) === Number(p.lectura_id))
        const clave = lectura ? lectura.id : 0
        if (!grupos[clave]) grupos[clave] = { nombre: lectura ? lectura.titulo : 'Preguntas sin lectura', suma: 0, peso: 0, numeros: [], orden: lectura ? Number(lectura.orden) : 9999 }
        grupos[clave].numeros.push(p.numero)
        if (p.porcentaje !== null) {
          grupos[clave].suma += p.porcentaje * p.puntaje
          grupos[clave].peso += p.puntaje
        }
      })
      return Object.values(grupos).sort((a, b) => a.orden - b.orden).map(g => ({
        nombre: g.nombre,
        porcentaje: g.peso ? Math.round(g.suma / g.peso * 10) / 10 : null,
        detalle: (g.numeros.length === 1 ? 'Pregunta ' : 'Preguntas ') + g.numeros.join(', ')
      }))
    },
    graficaInstituciones () {
      if (this.filtro) return null
      const grupos = {}
      this.finalizados.forEach(i => {
        const clave = i.aplicacion_id
        if (!grupos[clave]) grupos[clave] = { nombre: this.corto(i.institucion) + (i.curso ? ' · ' + i.curso : ''), suma: 0, total: 0 }
        grupos[clave].suma += Number(i.nota) || 0
        grupos[clave].total++
      })
      const lista = Object.values(grupos).map(g => ({ nombre: g.nombre, promedio: Math.round(g.suma / g.total * 100) / 100, total: g.total }))
        .sort((a, b) => b.promedio - a.promedio)
      if (lista.length < 2) return null
      return {
        alto: Math.max(180, lista.length * 38 + 60),
        series: [{ name: 'Promedio', data: lista.map(g => g.promedio) }],
        opciones: {
          chart: { toolbar: { show: false }, fontFamily: 'Montserrat, sans-serif' },
          plotOptions: { bar: { horizontal: true, barHeight: '60%', borderRadius: 3 } },
          colors: [COLORES.primario],
          fill: { type: 'solid' },
          dataLabels: { enabled: true, formatter: v => Number(v).toFixed(2), style: { fontSize: '11px' } },
          xaxis: { categories: lista.map(g => g.nombre.length > 48 ? g.nombre.slice(0, 48) + '…' : g.nombre), max: this.notaMaxima, min: 0 },
          yaxis: { labels: { maxWidth: 320, style: { fontSize: '12px' } } },
          tooltip: { y: { formatter: (v, { dataPointIndex }) => Number(v).toFixed(2) + ' · ' + lista[dataPointIndex].total + ' estudiantes' } },
          annotations: { xaxis: [{ x: this.notaAprobacion, borderColor: COLORES.peligro, strokeDashArray: 4, label: { text: 'Mínimo ' + this.notaAprobacion, orientation: 'horizontal', position: 'top', style: { color: '#fff', background: COLORES.peligro } } }] },
          grid: { borderColor: '#eef2f6' }
        }
      }
    }
  },
  watch: {
    filtro () { this.cargar() },
    version () { this.cargar() },
    popupRevision (abierto) {
      if (!abierto && this.hubieronCambios) {
        this.hubieronCambios = false
        this.cargar()
        this.$emit('cambio')
      }
    }
  },
  mounted () {
    this.cargar()
  },
  methods: {
    numero,
    fecha,
    duracion,
    nombreTipo (t) { return (TIPOS[t] || {}).nombre || t },
    corto (t) { return String(t || 'Institución').replace(/^unidad educativa\s+/i, 'U. E. ') },
    porc (parte, total) { return total ? Math.round(parte / total * 100) : 0 },
    nombreDe (id) { return this.nombres[id] || 'Estudiante' },
    clasePorcentaje (v) {
      if (v === null || v === undefined) return 'gris'
      return v < 50 ? 'bajo' : v < 75 ? 'medio' : 'alto'
    },
    alternar (id) { this.$set(this.abiertas, id, !this.abiertas[id]) },
    async cargar () {
      this.cargando = true
      try {
        const { data } = await this.$http.get(this.$server_url + 'plan-lector/pruebas/' + this.pruebaId + '/resultados', {
          params: { aplicacion_id: this.filtro || undefined }
        })
        if (data.status !== 1) throw new Error(data.message)
        this.datos = data
      } catch (e) {
        this.$vs.notify({ color: 'danger', title: 'Error', text: 'No se pudieron cargar los resultados' })
      } finally {
        this.cargando = false
      }
    },
    revisar (intentoId, preguntaId) {
      this.revisionId = intentoId
      this.revisionPregunta = preguntaId || null
      this.popupRevision = true
    },
    exportar () {
      const preguntas = this.datos.preguntas
      const puntajes = this.datos.puntajes || {}
      const encabezado = ['Institución', 'Curso', 'Apellidos', 'Nombres', 'Estado', 'Nota', 'Nota sobre', 'Puntaje', 'Puntaje máximo', 'Correctas', 'Por calificar', 'Tiempo (min)', 'Inicio', 'Envío']
        .concat(preguntas.map(p => 'P' + p.numero))
      const filas = this.intentos.map(i => {
        const fin = i.estado === 'finalizado'
        const porPregunta = puntajes[i.id] || {}
        return [
          i.institucion || '', i.curso || '', i.apellidos, i.nombres,
          fin ? (Number(i.pendientes_revision) ? 'Por calificar' : (Number(i.nota) >= this.notaAprobacion ? 'Aprobado' : 'No aprobado')) : 'Resolviendo',
          fin ? Number(i.nota) : '', this.notaMaxima,
          fin ? Number(i.puntaje) : '', fin ? Number(i.puntaje_maximo) : '',
          fin ? Number(i.correctas) : '', fin ? Number(i.pendientes_revision) : '',
          i.duracion_segundos ? Math.round(i.duracion_segundos / 6) / 10 : '',
          fecha(i.iniciado_at), fin ? fecha(i.finalizado_at) : ''
        ].concat(preguntas.map(p => {
          const v = porPregunta[p.id]
          return v === undefined || v === null ? '' : Number(v)
        }))
      })
      const libro = XLSX.utils.book_new()
      const hoja = XLSX.utils.aoa_to_sheet([encabezado].concat(filas))
      hoja['!cols'] = encabezado.map((h, k) => ({ wch: k < 4 ? 26 : (k < 14 ? 13 : 6) }))
      XLSX.utils.book_append_sheet(libro, hoja, 'Estudiantes')

      const hojaPreguntas = XLSX.utils.aoa_to_sheet([
        ['N°', 'Tipo', 'Pregunta', 'Puntaje', '% de acierto', 'Correctas', 'Parciales', 'Incorrectas', 'Sin responder', 'Por calificar']
      ].concat(preguntas.map(p => [
        p.numero, this.nombreTipo(p.tipo), p.enunciado, p.puntaje,
        p.porcentaje === null ? '' : p.porcentaje, p.correctas, p.parciales, p.incorrectas, p.sin_responder, p.pendientes
      ])))
      hojaPreguntas['!cols'] = [{ wch: 5 }, { wch: 18 }, { wch: 70 }, { wch: 9 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 11 }, { wch: 13 }, { wch: 12 }]
      XLSX.utils.book_append_sheet(libro, hojaPreguntas, 'Por pregunta')

      const sufijo = this.filtro ? ' - ' + (this.opcionesFiltro.find(o => o.id === this.filtro) || {}).nombre : ''
      const nombre = ('Resultados ' + this.datos.prueba.titulo + sufijo).replace(/[\\/:*?"<>|]+/g, '').slice(0, 120)
      XLSX.writeFile(libro, nombre + '.xlsx')
    }
  }
}
</script>

<style>
.plres-filtro { min-width: 320px; flex: 1; max-width: 520px; }
.plres-sep { color: #94a3b8; font-weight: 400; }
.plres-kpi-texto { font-size: 18px; }
.plres-kpi-alerta { border-color: #f7dfa4; background: #fffbf0; }
.plres-kpi-link { display: block; margin-top: 4px; }
.plres-graficas { display: grid; grid-template-columns: 2fr 1fr; gap: 14px; margin-bottom: 14px; }
.plres-graficas.plres-dos { grid-template-columns: 1fr 1fr; }
.plres-fila-barra { padding: 10px 0; border-bottom: 1px solid #f1f5f9; }
.plres-fila-barra:last-child { border-bottom: none; }
.plres-fila-cab { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; margin-bottom: 6px; font-size: 13px; color: #1e293b; }
.plres-fila-medida { display: flex; align-items: center; gap: 10px; }
.plres-fila-medida .plres-barra { flex: 1; height: 8px; border-radius: 4px; overflow: hidden; }
.plres-opcion-img { max-width: 64px; max-height: 40px; object-fit: contain; vertical-align: middle; margin-right: 6px; border: 1px solid #e2e8f0; border-radius: 3px; }
.plres-bloque { margin-bottom: 18px; }
.plres-pregunta { border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 8px; background: #fff; overflow: hidden; }
.plres-pregunta-cab { display: flex; align-items: center; gap: 10px; width: 100%; padding: 10px 12px; background: none; border: none; cursor: pointer; text-align: left; font-family: inherit; color: #1e293b; }
.plres-pregunta-cab:hover { background: #fafcff; }
.plres-num { width: 26px; height: 26px; border-radius: 50%; background: #f1f5f9; font-weight: 700; font-size: 12px; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
.plres-enunciado { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-weight: 600; font-size: 13px; }
.plres-porcentaje { font-weight: 700; font-size: 13px; min-width: 70px; text-align: right; }
.plres-porcentaje.bajo { color: #c62828; }
.plres-porcentaje.medio { color: #b45309; }
.plres-porcentaje.alto { color: #1f7a4a; }
.plres-porcentaje.gris { color: #64748b; font-weight: 600; }
.plres-barra { height: 4px; background: #f1f5f9; }
.plres-barra span { display: block; height: 100%; }
.plres-barra span.bajo { background: #ea5455; }
.plres-barra span.medio { background: #ff9f43; }
.plres-barra span.alto { background: #28c76f; }
.plres-detalle { padding: 12px 14px 14px; border-top: 1px solid #edf1f5; }
.plres-conteos { display: flex; flex-wrap: wrap; gap: 14px; font-size: 13px; color: #475569; margin-bottom: 12px; }
.plres-pend { color: #b45309; }
.plres-opcion { display: grid; grid-template-columns: minmax(0, 1fr) 160px 90px; align-items: center; gap: 10px; padding: 5px 0; font-size: 13px; color: #334155; }
.plres-opcion-texto { display: flex; align-items: center; gap: 6px; min-width: 0; }
.plres-opcion.correcta .plres-opcion-texto { color: #1f7a4a; font-weight: 600; }
.plres-opcion-barra { height: 8px; background: #f1f5f9; border-radius: 4px; overflow: hidden; }
.plres-opcion-barra span { display: block; height: 100%; background: #94a3b8; border-radius: 4px; }
.plres-opcion.correcta .plres-opcion-barra span { background: #28c76f; }
.plres-opcion-valor { text-align: right; font-variant-numeric: tabular-nums; color: #475569; }
.plres-textos { display: flex; flex-direction: column; gap: 8px; max-height: 420px; overflow: auto; }
.plres-texto { border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 10px; }
.plres-texto-cab { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; font-size: 13px; }
.plres-texto p { margin: 0; white-space: pre-line; font-size: 13px; color: #334155; }
.plres-tooltip { padding: 8px 10px; max-width: 280px; font-size: 12px; display: flex; flex-direction: column; gap: 4px; white-space: normal; }
@media (max-width: 900px) {
  .plres-graficas, .plres-graficas.plres-dos { grid-template-columns: 1fr; }
  .plres-opcion { grid-template-columns: 1fr 90px; }
  .plres-opcion-barra { display: none; }
}
</style>
