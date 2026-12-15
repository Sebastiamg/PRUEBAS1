<template>
  <div>
    <div v-if="vista === 'resumen'" class="gema-toolbar">
      <div class="gema-spacer"></div>
      <input v-model="desde" class="gema-input gema-act-fecha" type="date" @change="cargar" />
      <span class="gema-faint">a</span>
      <input v-model="hasta" class="gema-input gema-act-fecha" type="date" @change="cargar" />

      <div class="gema-btn-group">
        <button class="gema-btn is-sm" type="button" @click="rango('semana')">Esta semana</button>
        <button class="gema-btn is-sm" type="button" @click="rango('mes')">Este mes</button>
      </div>
    </div>

    <!-- ===================== RESUMEN: solo para ver, nada se registra aqui ===================== -->
    <template v-if="vista === 'resumen'">
      <div class="gema-tiles">
        <div class="gema-tile">
          <div class="gema-tile-label">Actividades</div>
          <div class="gema-tile-value">{{ resumen.total || 0 }}</div>
          <div class="gema-tile-note">del rango seleccionado</div>
        </div>
        <div class="gema-tile">
          <div class="gema-tile-label">Cantidad producida</div>
          <div class="gema-tile-value">{{ formatear(resumen.cantidad) }}</div>
        </div>
        <div class="gema-tile">
          <div class="gema-tile-label">Horas hombre</div>
          <div class="gema-tile-value">{{ formatear(resumen.horas) }}</div>
          <div class="gema-tile-note">alimentan los KPIs de productividad</div>
        </div>
        <div class="gema-tile">
          <div class="gema-tile-label">Validadas</div>
          <div class="gema-tile-value">{{ resumen.validadas || 0 }}</div>
          <div class="gema-tile-note">de {{ resumen.total || 0 }}</div>
        </div>
      </div>

      <!-- Graficas del rango: las devueltas no cuentan (igual que en los KPIs) -->
      <div v-if="horasPorDia.etiquetas.length" class="gema-act-graficas">
        <section class="gema-card">
          <div class="gema-card-head">
            <span class="gema-h2">Horas por día</span>
            <span class="gema-faint gema-act-nota">Jornada completa: 8 h</span>
          </div>
          <div class="gema-act-grafica">
            <gema-barras-meta
              :labels="horasPorDia.etiquetas"
              :valores="horasPorDia.valores"
              :metas="8"
              operador=">="
              nombre-valor="Horas"
              nombre-meta="Jornada (8 h)"
              unidad="h"
              :altura="200"
              :tabla="false"
              texto-vacio="Sin horas registradas en este rango."
            />
          </div>
        </section>

        <section class="gema-card">
          <div class="gema-card-head"><span class="gema-h2">Horas por categoría</span></div>
          <div class="gema-act-grafica">
            <gema-barras-meta
              :labels="horasPorCategoria.etiquetas"
              :valores="horasPorCategoria.valores"
              nombre-valor="Horas"
              unidad="h"
              :altura="200"
              :leyenda="false"
              :tabla="false"
              texto-vacio="Sin horas registradas en este rango."
            />
          </div>
        </section>
      </div>
    </template>

    <!-- ===================== REGISTRO: aqui se registra, nada mas ===================== -->
    <template v-else>
      <div class="gema-toolbar gema-act-subtoolbar">
        <select v-model="categoriaFiltro" class="gema-select gema-act-filtro">
          <option :value="null">Todas las categorias</option>
          <option v-for="c in categorias" :key="c.categoria_id" :value="c.categoria_id">{{ c.nombre }}</option>
        </select>

        <select v-model="estadoFiltro" class="gema-select gema-act-filtro">
          <option value="">Todos los estados</option>
          <option value="pendiente">Pendientes</option>
          <option value="validada">Validadas</option>
          <option value="rechazada">Devueltas</option>
        </select>

        <input v-model="desde" class="gema-input gema-act-fecha" type="date" title="Desde" @change="cargar" />
        <span class="gema-faint">a</span>
        <input v-model="hasta" class="gema-input gema-act-fecha" type="date" title="Hasta" @change="cargar" />

        <div class="gema-spacer"></div>


        <button class="gema-btn is-primary" type="button" :disabled="!categorias.length" @click="nueva">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14" /></svg>
          Registrar actividad
        </button>
      </div>

      <p v-if="!categorias.length && !cargando" class="gema-alert is-warn">
        No hay categorias habilitadas para su unidad. Pida al administrador que las
        configure antes de registrar actividades.
      </p>

      <gema-tabla
        :columnas="columnas"
        :filas="visibles"
        :cargando="cargando"
        orden-inicial="fecha"
        texto-vacio="No hay actividades en este rango"
      >
        <template #vacio>
          <span>Pulse «Registrar actividad» para añadir la primera, o cambie las fechas.</span>
        </template>
        <template #default="{ filas }">
          <tr v-for="a in filas" :key="a.actividad_id">
            <td class="gema-num gema-faint">
              {{ formatoFecha(a.fecha) }}
              <span
                v-if="registradaTarde(a)"
                class="gema-chip is-sm is-ambar gema-act-tarde"
                :title="'Registrada el ' + formatoFecha(fechaDeMarca(a.created_at))"
              >tarde</span>
            </td>
            <td>
              <span class="gema-chip" :style="a.categoria ? { color: a.categoria.color } : null">
                {{ a.categoria ? a.categoria.nombre : '—' }}
              </span>
            </td>
            <td class="is-wrap">
              {{ a.titulo }}
              <span v-if="a.referencia_libro" class="gema-faint gema-act-ref">
                {{ a.referencia_libro }}<template v-if="a.referencia_pagina"> · pag. {{ a.referencia_pagina }}</template>
              </span>
              <button v-if="a.detalles_count" class="gema-btn is-sm is-quiet gema-act-detalle" type="button" @click="detalleDe = a">
                {{ a.detalles_count }} {{ a.detalles_count === 1 ? 'actividad' : 'actividades' }} · ver
              </button>
            </td>
            <td class="is-num">{{ formatear(a.cantidad) }}</td>
            <td class="is-num">
              {{ a.horas === null ? '—' : formatear(a.horas) }}
              <span v-if="a.hora_inicio && a.hora_fin" class="gema-faint gema-act-ref">
                {{ String(a.hora_inicio).slice(0, 5) }}–{{ String(a.hora_fin).slice(0, 5) }}
              </span>
            </td>
            <td>
              <span class="gema-chip" :class="claseEstado(a.estado)">{{ etiquetaEstado(a.estado) }}</span>
            </td>
            <td class="is-actions">
              <div class="gema-row gema-row-actions">
                <button
                  v-if="a.estado !== 'validada'"
                  class="gema-btn is-sm is-icon"
                  type="button"
                  title="Editar"
                  @click="editar(a)"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <path d="M4 20h4L20 8l-4-4L4 16v4z" />
                  </svg>
                </button>
                <button
                  v-if="a.estado !== 'validada'"
                  class="gema-btn is-sm is-icon is-danger"
                  type="button"
                  title="Eliminar"
                  @click="eliminar(a)"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
                  </svg>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </gema-tabla>
    </template>

    <!-- ========================= PANEL ========================= -->
    <gema-panel
      :abierto="panel"
      :titulo="form.actividad_id ? 'Editar actividad' : 'Registrar actividad'"
      @cerrar="panel = false"
    >
      <div class="gema-grid-2">
        <div class="gema-field">
          <label class="gema-label">Fecha *</label>
          <input v-model="form.fecha" class="gema-input" type="date" :max="hoy" />
          <span v-if="errores.fecha" class="gema-error-text">{{ errores.fecha }}</span>
        </div>

        <div class="gema-field">
          <label class="gema-label">Categoria *</label>
          <select v-model.number="form.categoria_id" class="gema-select">
            <option :value="null" disabled>Seleccione...</option>
            <option v-for="c in categorias" :key="c.categoria_id" :value="c.categoria_id">{{ c.nombre }}</option>
          </select>
          <span v-if="errores.categoria_id" class="gema-error-text">{{ errores.categoria_id }}</span>
        </div>
      </div>

      <!-- Renders y Actividades: se pueden registrar muchas paginas de una vez desde la hoja -->
      <div v-if="categoriaImportable" class="gema-alert gema-act-importar">
        <span>¿Tiene muchas paginas en su hoja de registro? Importelas de una vez en lugar de una por una.</span>
        <button class="gema-btn is-sm" type="button" @click="abrirImportar">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>
          Importar de la hoja
        </button>
      </div>

      <div class="gema-field">
        <label class="gema-label">Titulo *</label>
        <input v-model.trim="form.titulo" class="gema-input" :class="{ 'is-error': errores.titulo }" type="text" />
        <span v-if="errores.titulo" class="gema-error-text">{{ errores.titulo }}</span>
      </div>

      <div class="gema-field">
        <label class="gema-label">Descripcion</label>
        <textarea v-model.trim="form.descripcion" class="gema-textarea" rows="3"></textarea>
      </div>

      <!-- Referencia: solo en categorias que la piden (redaccion, diseño) -->
      <template v-if="categoriaActual && categoriaActual.pide_referencia">
        <p v-if="categoriaActual.es_extra" class="gema-alert gema-act-extra">
          <b>Extra de produccion:</b> no suma paginas. Sus horas bajan la meta de paginas
          de este dia y quedan en su registro diario. Escriba abajo a que libro corresponde.
        </p>

        <div v-else-if="misTareasPlan.length || tareasApoyo.length" class="gema-field">
          <label class="gema-label">Vincular a una tarea de mi plan (opcional)</label>
          <select v-model.number="form.plan_tarea_id" class="gema-select" @change="alVincularTarea">
            <option :value="null">Sin vincular — solo texto libre abajo</option>
            <optgroup v-if="misTareasPlan.length" label="Mis tareas">
              <option v-for="t in misTareasPlan" :key="t.plan_tarea_id" :value="t.plan_tarea_id">
                {{ t.libro }} · {{ t.etapa }}
              </option>
            </optgroup>
            <optgroup v-if="tareasApoyo.length" label="Apoyar en otro libro (fuera de mi equipo)">
              <option v-for="t in tareasApoyo" :key="'apoyo-' + t.plan_tarea_id" :value="t.plan_tarea_id">
                {{ t.libro }} · {{ t.etapa }}
              </option>
            </optgroup>
          </select>
          <span class="gema-faint gema-act-pista">
            Si la vincula, esta cantidad y horas suman directo al avance de esa tarea
            en el plan de produccion — no hace falta registrarlo dos veces en "Mi avance".
            <template v-if="esApoyo"> Como no es de su equipo, cuente en el titulo por que (cubrio a alguien, etc.) — queda visible para el jefe en Seguimiento.</template>
          </span>
        </div>

        <div class="gema-grid-2">
          <div class="gema-field">
            <label class="gema-label">Libro / proyecto</label>
            <input v-model.trim="form.referencia_libro" class="gema-input" type="text" :disabled="!!form.plan_tarea_id" />
          </div>
          <div class="gema-field">
            <label class="gema-label">Pagina(s)</label>
            <input v-model.trim="form.referencia_pagina" class="gema-input" type="text" placeholder="Ej: 12-18" />
          </div>
        </div>
      </template>

      <!-- Con rango de horas, "Cantidad" se achica para que las dos horas quepan completas -->
      <div
        class="gema-grid-2"
        :style="categoriaActual && categoriaActual.pide_rango_horas ? { gridTemplateColumns: '96px minmax(0, 1fr)' } : null"
      >
        <div class="gema-field">
          <label class="gema-label">Cantidad *</label>
          <input v-model.number="form.cantidad" class="gema-input" type="number" step="any" min="0" />
          <span v-if="!(categoriaActual && categoriaActual.pide_rango_horas)" class="gema-faint gema-act-pista">Paginas, renders, tramites... segun la categoria.</span>
        </div>

        <!-- Categorias que paran la produccion: hora inicio y fin; las horas salen solas -->
        <div v-if="categoriaActual && categoriaActual.pide_rango_horas" class="gema-field">
          <label class="gema-label">Hora de inicio y de fin *</label>
          <div class="gema-grid-2">
            <input v-model="form.hora_inicio" class="gema-input" :class="{ 'is-error': errores.hora_inicio }" type="time" />
            <input v-model="form.hora_fin" class="gema-input" :class="{ 'is-error': errores.hora_fin }" type="time" />
          </div>
          <span v-if="errores.hora_inicio || errores.hora_fin" class="gema-error-text">
            {{ errores.hora_inicio || errores.hora_fin }}
          </span>
          <span class="gema-faint gema-act-pista">
            Tiempo que tomo, sin producir paginas ni renders:
            <b>{{ horasRango === null ? '—' : formatear(horasRango) + ' h' }}</b> (se calcula solo).
          </span>
        </div>

        <div v-else-if="categoriaActual && categoriaActual.horas_auto" class="gema-field">
          <label class="gema-label">Horas hombre</label>
          <span class="gema-faint gema-act-pista">
            Se calculan solas: la jornada es de 8 h y se descuenta lo que registre ese dia en
            otras categorias (soporte, desarrollo...). El resto se reparte entre sus paginas.
          </span>
        </div>

        <div v-else-if="!categoriaActual || categoriaActual.pide_horas" class="gema-field">
          <label class="gema-label">Horas hombre</label>
          <input v-model.number="form.horas" class="gema-input" type="number" step="0.25" min="0" max="24" />
          <span class="gema-faint gema-act-pista">
            Alimenta los KPIs de productividad. Se sugieren 8 (la jornada completa) — ajuste si trabajo menos.
          </span>
        </div>
      </div>

      <template #pie>
        <button class="gema-btn" type="button" @click="panel = false">Cancelar</button>
        <button class="gema-btn is-primary" type="button" :disabled="guardando" @click="guardar">
          {{ guardando ? 'Guardando...' : 'Guardar' }}
        </button>
      </template>
    </gema-panel>

    <gema-detalle-pagina :actividad="detalleDe" @cerrar="detalleDe = null" />

    <!-- ===================== IMPORTAR DE LA HOJA ===================== -->
    <gema-panel :abierto="panelImportar" titulo="Importar de la hoja de registro" @cerrar="panelImportar = false">
      <p class="gema-faint gema-act-pista">
        En su hoja seleccione las filas (columnas <b>Tipo, Fecha, Libro, Unidad, Tema, Pagina, Actividad, Descripcion</b>),
        copie con Ctrl+C y pegue aqui. Se registra <b>una pagina por dia</b> en «Renders y Actividades» (cantidad 1);
        el guion es un rango: «255-256» son dos paginas y «12-18» son siete;
        cada actividad de la hoja queda como detalle de su pagina (su jefe abre la pagina y ve cuantas tuvo).
        Soporte, desarrollo y mantenimiento se registran a mano.
      </p>

      <div class="gema-field">
        <label class="gema-label">Filas copiadas de la hoja</label>
        <textarea
          v-model="importar.texto"
          class="gema-textarea gema-act-pegar"
          rows="7"
          placeholder="Pegue aqui (Ctrl+V)"
          @input="importar.previa = null"
        ></textarea>
      </div>

      <template v-if="importar.previa">
        <div class="gema-tiles">
          <div class="gema-tile"><div class="gema-tile-label">Paginas nuevas</div><div class="gema-tile-value">{{ importar.previa.resumen.paginas_nuevas }}</div></div>
          <div class="gema-tile"><div class="gema-tile-label">Ya registradas</div><div class="gema-tile-value">{{ importar.previa.resumen.paginas_existentes }}</div></div>
          <div class="gema-tile"><div class="gema-tile-label">Actividades en detalle</div><div class="gema-tile-value">{{ importar.previa.resumen.detalle_nuevo }}</div></div>
          <div class="gema-tile"><div class="gema-tile-label">Dias</div><div class="gema-tile-value">{{ importar.previa.resumen.dias }}</div></div>
          <div class="gema-tile"><div class="gema-tile-label">Con error / omitidas</div><div class="gema-tile-value">{{ importar.previa.resumen.con_error }} / {{ importar.previa.resumen.omitidas }}</div></div>
        </div>

        <p v-if="importar.previa.resumen.libros.length" class="gema-act-pista">
          <b>Libros encontrados</b> (si ve uno escrito distinto, corrijalo en la hoja y vuelva a pegar; lo ya importado no se duplica):
          <span v-for="l in importar.previa.resumen.libros" :key="l.libro" class="gema-chip gema-act-libro">{{ l.libro }} · {{ l.paginas }}</span>
        </p>

        <div v-if="importar.previa.errores.length" class="gema-alert is-warn gema-act-errores">
          <b>Filas con error (no se importan):</b>
          <ul>
            <li v-for="e in importar.previa.errores" :key="'e' + e.fila">Fila {{ e.fila }}: {{ e.motivo }}</li>
          </ul>
        </div>

        <div v-if="importar.previa.advertencias && importar.previa.advertencias.length" class="gema-alert gema-act-errores">
          <b>Revise (se importan igual):</b>
          <ul>
            <li v-for="a in importar.previa.advertencias" :key="'a' + a.fila">Fila {{ a.fila }}: {{ a.motivo }}</li>
          </ul>
        </div>

        <p v-if="importar.previa.resumen.fechas_heredadas" class="gema-faint gema-act-pista">
          {{ importar.previa.resumen.fechas_heredadas }} fila(s) venian sin fecha (celdas combinadas): se tomo la fecha de la fila de arriba.
        </p>

        <p v-if="importar.previa.resumen.omitidas" class="gema-faint gema-act-pista">
          {{ importar.previa.resumen.omitidas }} fila(s) de otros tipos (soporte, etc.) se omiten: se registran a mano.
        </p>

        <ul v-if="importar.previa.muestra.length" class="gema-act-muestra">
          <li v-for="(g, i) in importar.previa.muestra" :key="i">
            <span class="gema-num">{{ formatoFecha(g.fecha) }}</span>
            <b>{{ g.libro }}</b>
            <span class="gema-faint">{{ g.unidad ? "U" + g.unidad : "" }}{{ g.tema ? " · " + g.tema : "" }} · pag. {{ g.pagina }}</span>
            <span class="gema-faint">— {{ g.actividades }} {{ g.actividades === 1 ? 'actividad' : 'actividades' }} ({{ resumenConteo(g.conteo) }})</span>
            <span v-if="g.estado === 'existente'" class="gema-chip is-sm">ya registrada</span>
          </li>
        </ul>
        <p v-if="importar.previa.resumen.paginas_nuevas + importar.previa.resumen.paginas_existentes > importar.previa.muestra.length" class="gema-faint gema-act-pista">
          Se muestran las primeras {{ importar.previa.muestra.length }}.
        </p>
      </template>

      <template #pie>
        <button class="gema-btn" type="button" @click="panelImportar = false">Cerrar</button>
        <button class="gema-btn" type="button" :disabled="importar.cargando || !importar.texto.trim()" @click="revisarImportar">
          {{ importar.cargando ? 'Revisando...' : 'Revisar' }}
        </button>
        <button
          class="gema-btn is-primary"
          type="button"
          :disabled="importar.cargando || !importar.previa || !(importar.previa.resumen.paginas_nuevas || importar.previa.resumen.detalle_nuevo)"
          @click="confirmarImportar"
        >
          {{ textoImportar }}
        </button>
      </template>
    </gema-panel>
  </div>
</template>

<script>
import api from '@/services/gema/gemaApi'
import GemaTabla from './componentes/GemaTabla.vue'
import GemaPanel from './componentes/GemaPanel.vue'
import GemaBarrasMeta from './componentes/GemaBarrasMeta.vue'
import GemaDetallePagina from './componentes/GemaDetallePagina.vue'
import { hoyISO, primerDiaMes, sumarDias, diaSemana, fechaDeMarca } from '@/services/gema/fechas'

const ESTADOS = {
  pendiente: { texto: 'Pendiente', clase: '' },
  en_revision: { texto: 'En revision', clase: 'is-accent' },
  validada: { texto: 'Validada', clase: 'is-verde' },
  rechazada: { texto: 'Devuelta', clase: 'is-rojo' }
}

export default {
  name: 'GemaMisActividades',

  components: { GemaTabla, GemaPanel, GemaBarrasMeta, GemaDetallePagina },

  props: {
    /** 'resumen' (solo ver) o 'registro' (registrar actividad) — lo decide MiTrabajo.vue. */
    vista: { type: String, default: 'resumen' }
  },

  data () {
    const hoy = hoyISO()

    return {
      cargando: true,
      guardando: false,
      desde: primerDiaMes(hoy),
      hasta: hoy,
      hoy,
      categoriaFiltro: null,
      estadoFiltro: '',
      actividades: [],
      categorias: [],
      misTareasPlan: [],
      tareasApoyo: [],
      resumen: {},
      panel: false,
      panelImportar: false,
      detalleDe: null,
      importar: { texto: '', previa: null, cargando: false },
      form: this.vacia(),
      errores: {},
      columnas: [
        { clave: 'fecha', titulo: 'Fecha', ancho: '96px' },
        { clave: 'categoria', titulo: 'Categoria', ancho: '180px', valor: (a) => (a.categoria ? a.categoria.nombre : '') },
        { clave: 'titulo', titulo: 'Actividad' },
        { clave: 'cantidad', titulo: 'Cantidad', numerica: true, ancho: '86px' },
        { clave: 'horas', titulo: 'Horas', numerica: true, ancho: '74px' },
        { clave: 'estado', titulo: 'Estado', ancho: '96px' },
        { clave: 'acciones', titulo: 'Acciones', acciones: true }
      ]
    }
  },

  computed: {
    /** Texto del boton Importar: paginas nuevas y/o detalle por completar en paginas ya registradas. */
    textoImportar () {
      const r = this.importar.previa && this.importar.previa.resumen

      if (!r) return 'Importar'
      if (r.paginas_nuevas) return `Importar ${r.paginas_nuevas} paginas`
      if (r.detalle_nuevo) return `Completar detalle (${r.detalle_nuevo})`

      return 'Importar'
    },

    visibles () {
      return this.actividades.filter((a) => {
        if (this.categoriaFiltro && a.categoria_id !== this.categoriaFiltro) return false
        if (this.estadoFiltro && a.estado !== this.estadoFiltro) return false

        return true
      })
    },

    /** Actividades que cuentan: las devueltas no suman. */
    contables () {
      return this.actividades.filter((a) => a.estado !== 'rechazada')
    },

    horasPorDia () {
      const mapa = {}

      this.contables.forEach((a) => {
        const dia = String(a.fecha).slice(0, 10)
        mapa[dia] = (mapa[dia] || 0) + (Number(a.horas) || 0)
      })

      const dias = Object.keys(mapa).sort()

      return {
        etiquetas: dias.map((d) => d.slice(8, 10) + '/' + d.slice(5, 7)),
        valores: dias.map((d) => Math.round(mapa[d] * 100) / 100)
      }
    },

    horasPorCategoria () {
      const mapa = {}

      this.contables.forEach((a) => {
        const nombre = a.categoria ? a.categoria.nombre : 'Sin categoría'
        mapa[nombre] = (mapa[nombre] || 0) + (Number(a.horas) || 0)
      })

      const nombres = Object.keys(mapa).sort((x, y) => mapa[y] - mapa[x])

      return {
        etiquetas: nombres,
        valores: nombres.map((n) => Math.round(mapa[n] * 100) / 100)
      }
    },

    categoriaActual () {
      return this.categorias.find((c) => c.categoria_id === this.form.categoria_id)
    },

    /** Importar solo aplica a una actividad NUEVA de "Renders y Actividades". */
    categoriaImportable () {
      return !this.form.actividad_id && !!this.categoriaActual && this.categoriaActual.nombre === 'Renders y Actividades'
    },

    /** Horas entre inicio y fin (mismo dia); null si falta uno o fin <= inicio. */
    horasRango () {
      const { hora_inicio: ini, hora_fin: fin } = this.form
      if (!ini || !fin) return null

      const aMin = (h) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5))
      const min = aMin(fin) - aMin(ini)

      return min > 0 ? Math.round((min / 60) * 100) / 100 : null
    },

    /** La tarea elegida es de "apoyo" (no esta en misTareasPlan, esta en tareasApoyo). */
    esApoyo () {
      if (!this.form.plan_tarea_id) return false

      return this.tareasApoyo.some((t) => t.plan_tarea_id === this.form.plan_tarea_id)
    }
  },

  watch: {
    // Si cambia a una categoria que no pide horas, se limpia — no se manda
    // un dato que ya no aplica (la sugerencia de 8 horas solo se pone una vez,
    // al abrir una actividad nueva, ver vacia()).
    categoriaActual (cat, previa) {
      if (cat && (!cat.pide_horas || cat.pide_rango_horas || cat.horas_auto)) {
        this.form.horas = null
      } else if (cat && previa && previa.pide_rango_horas && this.form.horas === null) {
        // Venia de una categoria con rango (horas calculadas): se vuelve a sugerir la jornada.
        this.form.horas = 8
      }
      // El rango de horas solo aplica a las categorias que paran la produccion.
      if (cat && !cat.pide_rango_horas) {
        this.form.hora_inicio = ''
        this.form.hora_fin = ''
      }
      // Un extra nunca va vinculado a una tarea: no suma paginas.
      if (cat && cat.es_extra) {
        this.form.plan_tarea_id = null
      }
    }
  },

  created () {
    this.cargar()
  },

  methods: {
    fechaDeMarca,

    vacia () {
      return {
        actividad_id: null,
        fecha: hoyISO(),
        categoria_id: null,
        titulo: '',
        descripcion: '',
        referencia_libro: '',
        referencia_pagina: '',
        plan_tarea_id: null,
        cantidad: 1,
        // Sugerencia: la jornada completa (8h); se ajusta si trabajo menos.
        horas: 8,
        // Solo categorias que paran la produccion (soporte, administrativas).
        hora_inicio: '',
        hora_fin: ''
      }
    },

    abrirImportar () {
      this.importar = { texto: '', previa: null, cargando: false }
      this.panel = false
      this.panelImportar = true
    },

    /** Texto pegado desde Google Sheets / Excel (tabulador, celdas entre comillas) -> filas. */
    parsearPegado (texto) {
      const filas = []
      let fila = []
      let celda = ''
      let comillas = false

      for (let i = 0; i < texto.length; i++) {
        const c = texto[i]

        if (comillas) {
          if (c === '"' && texto[i + 1] === '"') { celda += '"'; i++ } else if (c === '"') { comillas = false } else { celda += c }
        } else if (c === '"' && celda === '') {
          comillas = true
        } else if (c === '\t') {
          fila.push(celda); celda = ''
        } else if (c === '\n') {
          fila.push(celda); filas.push(fila); fila = []; celda = ''
        } else if (c !== '\r') {
          celda += c
        }
      }

      if (celda !== '' || fila.length) { fila.push(celda); filas.push(fila) }

      const llaves = ['tipo', 'fecha', 'libro', 'unidad', 'tema', 'pagina', 'actividad', 'descripcion']
      const conEncabezado = filas.length && String(filas[0][0] || '').trim().toLowerCase() === 'tipo'

      const desfase = conEncabezado ? 2 : 1

      return (conEncabezado ? filas.slice(1) : filas).map((f, n) => {
        const o = { fila: n + desfase }
        llaves.forEach((k, i) => { o[k] = (f[i] || '').trim() })
        return o
      })
    },

    async revisarImportar () {
      const filas = this.parsearPegado(this.importar.texto)

      if (!filas.length) {
        this.$vs.notify({ title: 'Nada que revisar', text: 'No se encontraron filas en lo pegado.', color: 'warning' })
        return
      }

      this.importar.cargando = true

      try {
        const r = await api.post('actividades/importar', { filas, confirmar: false })
        this.importar.previa = r.data
      } catch (e) {
        this.$vs.notify({ title: 'No se pudo revisar', text: e.message, color: 'danger' })
      } finally {
        this.importar.cargando = false
      }
    },

    async confirmarImportar () {
      this.importar.cargando = true

      try {
        const r = await api.post('actividades/importar', { filas: this.parsearPegado(this.importar.texto), confirmar: true })
        this.panelImportar = false
        this.$vs.notify({ title: 'Listo', text: r.message, color: 'success' })
        this.cargar()
      } catch (e) {
        this.$vs.notify({ title: 'No se pudo importar', text: e.message, color: 'danger' })
      } finally {
        this.importar.cargando = false
      }
    },

    resumenConteo (conteo) {
      return Object.keys(conteo || {}).map((t) => `${t}: ${conteo[t]}`).join(' · ')
    },

    formatear (valor) {
      const numero = Number(valor) || 0

      return numero.toLocaleString('es-EC', { maximumFractionDigits: 2 })
    },

    formatoFecha (fecha) {
      return String(fecha || '').slice(0, 10).split('-').reverse().join('/')
    },

    /** true si se registro en el sistema un dia distinto al del trabajo (puesta al dia). */
    registradaTarde (a) {
      if (!a.created_at) return false

      return fechaDeMarca(a.created_at) !== String(a.fecha).slice(0, 10)
    },

    etiquetaEstado (estado) { return (ESTADOS[estado] || {}).texto || estado },
    claseEstado (estado) { return (ESTADOS[estado] || {}).clase || '' },

    rango (cual) {
      const hoy = hoyISO()

      if (cual === 'semana') {
        this.desde = sumarDias(hoy, -((diaSemana(hoy) + 6) % 7))
      } else {
        this.desde = primerDiaMes(hoy)
      }

      this.hasta = hoy
      this.cargar()
    },

    async cargar () {
      this.cargando = true

      try {
        const [actividades, categorias, misTareas, tareasApoyo] = await Promise.all([
          api.get('actividades/mias', { desde: this.desde, hasta: this.hasta }),
          api.get('actividades/mis-categorias'),
          api.get('planes/mis-tareas').catch(() => ({ data: [] })),
          api.get('planes/tareas-apoyo').catch(() => ({ data: [] }))
        ])

        this.actividades = actividades.data
        this.resumen = actividades.resumen || {}
        this.categorias = categorias.data
        this.misTareasPlan = misTareas.data
        this.tareasApoyo = tareasApoyo.data
      } catch (e) {
        this.$vs.notify({ title: 'Error', text: e.message, color: 'danger' })
      } finally {
        this.cargando = false
      }
    },

    /** Al elegir una tarea, se sugiere el libro para el texto libre (editable igual). */
    alVincularTarea () {
      const tarea = this.misTareasPlan.find((t) => t.plan_tarea_id === this.form.plan_tarea_id)
        || this.tareasApoyo.find((t) => t.plan_tarea_id === this.form.plan_tarea_id)

      if (tarea) {
        this.form.referencia_libro = tarea.libro
      }
    },

    nueva () {
      this.form = this.vacia()

      if (this.categorias.length === 1) {
        this.form.categoria_id = this.categorias[0].categoria_id
      }

      this.errores = {}
      this.panel = true
    },

    editar (actividad) {
      this.form = {
        actividad_id: actividad.actividad_id,
        fecha: String(actividad.fecha).slice(0, 10),
        categoria_id: actividad.categoria_id,
        titulo: actividad.titulo,
        descripcion: actividad.descripcion || '',
        referencia_libro: actividad.referencia_libro || '',
        referencia_pagina: actividad.referencia_pagina || '',
        plan_tarea_id: actividad.plan_tarea_id || null,
        cantidad: Number(actividad.cantidad),
        horas: actividad.horas === null ? null : Number(actividad.horas),
        hora_inicio: actividad.hora_inicio ? String(actividad.hora_inicio).slice(0, 5) : '',
        hora_fin: actividad.hora_fin ? String(actividad.hora_fin).slice(0, 5) : ''
      }
      this.errores = {}
      this.panel = true
    },

    async guardar () {
      this.guardando = true
      this.errores = {}

      // Categoria que para la produccion: sin rango valido no se envia (el servidor
      // tambien lo valida y calcula las horas).
      if (this.categoriaActual && this.categoriaActual.pide_rango_horas && this.horasRango === null) {
        this.errores = { hora_fin: 'Indique hora de inicio y de fin (el fin debe ser posterior al inicio).' }
        this.guardando = false
        return
      }

      const cuerpo = {
        ...this.form,
        hora_inicio: this.form.hora_inicio || null,
        hora_fin: this.form.hora_fin || null
      }

      try {
        const r = this.form.actividad_id
          ? await api.put(`actividades/${this.form.actividad_id}`, cuerpo)
          : await api.post('actividades', cuerpo)

        this.panel = false
        this.$vs.notify({ title: 'Listo', text: r.message, color: 'success' })
        this.cargar()
      } catch (e) {
        if (e.errores) {
          const errores = {}
          Object.keys(e.errores).forEach((campo) => { errores[campo] = e.errores[campo][0] })
          this.errores = errores
        }
        this.$vs.notify({ title: 'No se pudo guardar', text: e.message, color: 'danger' })
      } finally {
        this.guardando = false
      }
    },

    eliminar (actividad) {
      this.$vs.dialog({
        type: 'confirm',
        color: 'danger',
        title: 'Eliminar actividad',
        text: `Se eliminara "${actividad.titulo}".`,
        acceptText: 'Eliminar',
        cancelText: 'Cancelar',
        accept: async () => {
          try {
            const r = await api.del(`actividades/${actividad.actividad_id}`)
            this.$vs.notify({ title: 'Listo', text: r.message, color: 'success' })
            this.cargar()
          } catch (e) {
            this.$vs.notify({ title: 'Error', text: e.message, color: 'danger' })
          }
        }
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.gema-act-fecha { width: 132px; }

.gema-act-graficas {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--gema-u3);
  margin-bottom: var(--gema-u3);
}

.gema-act-grafica { padding: var(--gema-u3); min-width: 0; }
.gema-act-nota { font-size: var(--gema-fs-sm); }

@media (max-width: 860px) {
  .gema-act-graficas { grid-template-columns: minmax(0, 1fr); }
}
.gema-act-filtro { width: 176px; }
.gema-act-subtoolbar { margin-bottom: var(--gema-u2); }
.gema-act-ref { font-size: var(--gema-fs-xs); margin-left: var(--gema-u); }
.gema-act-detalle { margin-left: var(--gema-u2); }
.gema-act-tarde { margin-left: var(--gema-u); cursor: help; }
.gema-act-pista { font-size: var(--gema-fs-xs); line-height: 1.35; }
.gema-act-extra { margin: 0 0 var(--gema-u3); }
.gema-act-importar { display: flex; align-items: center; justify-content: space-between; gap: var(--gema-u3); margin: 0 0 var(--gema-u3); font-size: var(--gema-fs-xs); }
.gema-act-importar .gema-btn { flex: none; }
.gema-act-pegar { font-family: ui-monospace, Menlo, Consolas, monospace; font-size: var(--gema-fs-xs); white-space: pre; }
.gema-act-libro { margin: 2px 4px 2px 0; }
.gema-act-errores ul { margin: var(--gema-u) 0 0; padding-left: 18px; font-size: var(--gema-fs-xs); }
.gema-act-muestra { list-style: none; margin: 0; padding: 0; font-size: var(--gema-fs-xs); }
.gema-act-muestra li { padding: 6px 0; border-bottom: 1px solid var(--gema-border); line-height: 1.4; }
.gema-act-muestra li > * { margin-right: 6px; }
</style>
