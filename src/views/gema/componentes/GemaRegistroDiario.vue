<template>
  <div>
    <div class="gema-toolbar gema-rd-toolbar">
      <select v-if="!propio" v-model.number="idusuario" class="gema-select gema-rd-persona" @change="cargar">
        <option :value="null" disabled>Elija un colaborador...</option>
        <option v-for="p in personas" :key="p.idusuario" :value="p.idusuario">
          {{ p.nombre }}<template v-if="p.areas && p.areas.length"> — {{ p.areas.join(', ') }}</template>
        </option>
      </select>

      <div class="gema-btn-group">
        <button class="gema-btn is-sm" type="button" title="Mes anterior" @click="moverMes(-1)">‹</button>
        <input v-model="mes" class="gema-input gema-rd-mes" type="month" :max="hoy.slice(0, 7)" @change="cargar" />
        <button class="gema-btn is-sm" type="button" title="Mes siguiente" :disabled="mes >= hoy.slice(0, 7)" @click="moverMes(1)">›</button>
      </div>

      <div class="gema-spacer"></div>
      <button class="gema-btn is-sm" type="button" :disabled="cargando || (!propio && !idusuario)" @click="cargar">Actualizar</button>
    </div>

    <div v-if="!propio && !idusuario" class="gema-card gema-empty">
      <div class="gema-empty-title">Elija un colaborador</div>
      Se ve su dia a dia como en su hoja del Excel: lo que le tocaba, lo que hizo, sus horas, extras y su acumulado.
    </div>

    <div v-else-if="cargando && !datos" class="gema-card gema-empty">Cargando el registro...</div>

    <template v-else-if="datos">
      <div class="gema-tiles">
        <div class="gema-tile">
          <div class="gema-tile-label">Meta del mes</div>
          <div class="gema-tile-value">{{ n(r.meta, 0) }}</div>
          <div class="gema-tile-note">paginas, ya descontados los extras</div>
        </div>
        <div class="gema-tile">
          <div class="gema-tile-label">Hizo en el mes</div>
          <div class="gema-tile-value">{{ n(r.real, 0) }}</div>
          <div class="gema-tile-note">
            <span class="gema-chip" :class="claseCumplimiento(r.cumplimiento)">{{ r.cumplimiento === null ? 'sin meta' : n(r.cumplimiento) + '%' }}</span>
          </div>
        </div>
        <div class="gema-tile">
          <div class="gema-tile-label">Acumulado del plan</div>
          <div class="gema-tile-value">{{ n(r.real_acum, 0) }} <span class="gema-rd-de">/ {{ n(r.meta_acum, 0) }}</span></div>
          <div class="gema-tile-note">
            <span class="gema-chip" :class="claseCumplimiento(r.cumplimiento_acum)">{{ r.cumplimiento_acum === null ? '—' : n(r.cumplimiento_acum) + '%' }}</span>
            desde el inicio
          </div>
        </div>
        <div class="gema-tile">
          <div class="gema-tile-label">Horas</div>
          <div class="gema-tile-value">{{ n(r.horas) }}</div>
          <div class="gema-tile-note">{{ r.horas_extra > 0 ? n(r.horas_extra) + ' h mas en extras' : 'sin extras en el mes' }}</div>
        </div>
        <div class="gema-tile" :class="{ 'is-alerta': r.dias_sin_registro > 0 }">
          <div class="gema-tile-label">Dias sin registrar</div>
          <div class="gema-tile-value">{{ r.dias_sin_registro }}</div>
          <div class="gema-tile-note">de {{ r.dias_con_registro + r.dias_sin_registro }} dias con meta</div>
        </div>
      </div>

      <!-- Dia a dia del mes: barras = lo que hizo, linea = su meta -->
      <section class="gema-card gema-rd-bloque">
        <div class="gema-card-head">
          <span class="gema-h2">{{ propio ? 'Mi dia a dia' : 'Dia a dia de ' + (datos.persona.nombre || '') }}</span>
          <span class="gema-faint">paginas por dia contra la meta del dia</span>
        </div>
        <div class="gema-rd-grafica">
          <gema-barras-meta
            :labels="grafica.labels"
            :valores="grafica.real"
            :metas="grafica.meta"
            :marcas="grafica.marcas"
            :en-curso="grafica.enCurso"
            nombre-valor="Hizo"
            nombre-meta="Meta"
            :decimales="0"
            :altura="230"
            :tabla="false"
          />
        </div>
      </section>

      <!-- La hoja RED / DIS -->
      <section class="gema-card gema-rd-bloque">
        <div class="gema-card-head">
          <span class="gema-h2">Registro</span>
          <span class="gema-faint">el mas reciente arriba</span>
        </div>
        <div class="gema-table-scroll">
          <table class="gema-table gema-rd-tabla">
            <thead>
              <tr>
                <th rowspan="2" style="width: 84px">Fecha</th>
                <th rowspan="2" class="is-wrap">Area · grado · libro</th>
                <th rowspan="2" style="width: 46px">Ciclo</th>
                <th colspan="2" class="is-centro">Plan</th>
                <th colspan="3" class="is-centro gema-rd-sep">Real</th>
                <th rowspan="2" class="is-num" style="width: 52px">Horas</th>
                <th rowspan="2" class="is-wrap gema-rd-sep">Notas · extras</th>
                <th rowspan="2" class="is-wrap" style="width: 200px">Comentario del lider</th>
                <th colspan="3" class="is-centro gema-rd-sep">Acumulado</th>
              </tr>
              <tr>
                <th class="is-num" style="width: 82px">Pag.</th>
                <th class="is-num" style="width: 50px">Meta</th>
                <th class="is-num gema-rd-sep" style="width: 72px">Pag.</th>
                <th class="is-num" style="width: 50px">#</th>
                <th class="is-num" style="width: 64px">%</th>
                <th class="is-num gema-rd-sep" style="width: 56px">Meta</th>
                <th class="is-num" style="width: 56px">Real</th>
                <th class="is-num" style="width: 64px">%</th>
              </tr>
            </thead>
            <tbody>
              <template v-for="d in datos.dias">
                <tr
                  v-for="(f, i) in filasDe(d)"
                  :key="d.fecha + '-' + i"
                  :class="{ 'is-primera': i === 0, 'is-sin-registro': d.sin_registro, 'is-hoy': d.fecha === hoy }"
                >
                  <td v-if="i === 0" :rowspan="filasDe(d).length" class="gema-num gema-rd-fecha">
                    {{ diaConNombre(d.fecha) }}
                    <div v-if="d.sin_registro"><span class="gema-chip is-rojo">sin registro</span></div>
                  </td>

                  <template v-if="f">
                    <td class="is-wrap">
                      <span class="gema-faint">{{ f.area }} · {{ f.grado }}</span><br />{{ f.libro }}
                      <span v-if="f.apoyo" class="gema-chip is-ambar">apoyo</span>
                    </td>
                    <td><span class="gema-chip">{{ f.ciclo }}</span></td>
                    <td class="is-num gema-num gema-faint">{{ f.plan_desde ? f.plan_desde + '–' + f.plan_hasta : '—' }}</td>
                    <td class="is-num">{{ f.meta ? n(f.meta, 0) : '—' }}</td>
                    <td class="is-num gema-num gema-faint gema-rd-sep">{{ f.real_pagina || '—' }}</td>
                    <td class="is-num"><b>{{ f.real ? n(f.real, 0) : (f.meta ? '0' : '—') }}</b></td>
                    <td class="is-num">
                      <span v-if="f.cumplimiento !== null" class="gema-chip" :class="claseCumplimiento(f.cumplimiento)">{{ n(f.cumplimiento, 0) }}%</span>
                    </td>
                    <td class="is-num">{{ f.horas ? n(f.horas) : '' }}</td>
                  </template>
                  <template v-else>
                    <td colspan="8" class="gema-faint">{{ d.meta ? '' : 'sin paginas planificadas este dia' }}</td>
                  </template>

                  <template v-if="i === 0">
                    <td :rowspan="filasDe(d).length" class="is-wrap gema-rd-sep gema-rd-notas">
                      <div v-for="(e, k) in d.extras" :key="'e' + k">
                        <span class="gema-chip is-ambar">{{ e.categoria }} · {{ n(e.horas) }} h</span>
                        <span class="gema-faint">{{ e.titulo }}</span>
                      </div>
                      <div v-if="d.horas_extra > 0 && d.meta > 0" class="gema-faint">meta del dia: {{ n(d.meta, 0) }} → {{ n(d.meta_ajustada) }}</div>
                      <div v-for="(o, k) in d.otras" :key="'o' + k" class="gema-faint">
                        {{ o.categoria }}<template v-if="o.horas"> · {{ n(o.horas) }} h</template>: {{ o.titulo }}
                      </div>
                      <div v-for="(t, k) in d.notas" :key="'t' + k">{{ t }}</div>
                    </td>

                    <td :rowspan="filasDe(d).length" class="is-wrap gema-rd-comentario">
                      <template v-if="editando === d.fecha">
                        <textarea v-model="textoComentario" class="gema-textarea" rows="3" maxlength="1000"></textarea>
                        <div class="gema-row gema-rd-acciones">
                          <button class="gema-btn is-sm is-primary" type="button" :disabled="guardando" @click="guardarComentario(d)">Guardar</button>
                          <button class="gema-btn is-sm is-quiet" type="button" @click="editando = null">Cancelar</button>
                        </div>
                      </template>
                      <template v-else>
                        <div v-if="d.comentario">
                          {{ d.comentario.texto }}
                          <div class="gema-faint gema-rd-autor">{{ d.comentario.autor || '' }}</div>
                        </div>
                        <button v-if="puedeComentar" class="gema-btn is-sm is-quiet" type="button" @click="editar(d)">
                          {{ d.comentario ? 'Editar' : 'Comentar' }}
                        </button>
                      </template>
                    </td>

                    <td :rowspan="filasDe(d).length" class="is-num gema-faint gema-rd-sep">{{ n(d.meta_acum, 0) }}</td>
                    <td :rowspan="filasDe(d).length" class="is-num"><b>{{ n(d.real_acum, 0) }}</b></td>
                    <td :rowspan="filasDe(d).length" class="is-num">
                      <span class="gema-chip" :class="claseCumplimiento(d.cumplimiento_acum)">{{ d.cumplimiento_acum === null ? '—' : n(d.cumplimiento_acum, 0) + '%' }}</span>
                    </td>
                  </template>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
        <div v-if="!datos.dias.length" class="gema-faint gema-rd-vacio">No hay nada en este mes.</div>
      </section>
    </template>
  </div>
</template>

<script>
import api from '@/services/gema/gemaApi'
import sesion from '@/services/gema/gemaSesion'
import GemaBarrasMeta from './GemaBarrasMeta.vue'
import { hoyISO, primerDiaMes, ultimoDiaMes, moverMeses } from '@/services/gema/fechas'
import { diaMes, diaConNombre, numero, claseCumplimiento } from '@/services/gema/periodos'

/**
 * Hojas "RED n" / "DIS n" del Excel: el dia a dia de UNA persona — que le
 * tocaba (pagina inicial-final y meta), que hizo, % cumplido, horas, notas,
 * extras, el comentario del lider y el acumulado DTD (meta / real / %).
 *
 * `propio` = la propia persona en "Mi avance" (su meta motivadora, sin
 * selector y sin poder comentar); si no, el lider elige a quien ver.
 */
export default {
  name: 'GemaRegistroDiario',

  components: { GemaBarrasMeta },

  props: {
    propio: { type: Boolean, default: false },
    personas: { type: Array, default: () => [] },
    idusuarioInicial: { type: Number, default: null }
  },

  data () {
    const hoy = hoyISO()

    return {
      hoy,
      idusuario: this.idusuarioInicial,
      mes: hoy.slice(0, 7),
      datos: null,
      cargando: false,
      guardando: false,
      editando: null,
      textoComentario: ''
    }
  },

  computed: {
    r () {
      return this.datos ? this.datos.resumen : {}
    },

    puedeComentar () {
      return !this.propio && sesion.puede('plan_seguimiento', 'crear')
    },

    /** Dias con meta o con algo hecho, del mas viejo al mas nuevo, para la grafica. */
    diasGrafica () {
      return this.datos.dias.filter((d) => d.meta > 0 || d.real > 0).slice().reverse()
    },

    grafica () {
      const dias = this.diasGrafica

      return {
        labels: dias.map((d) => diaMes(d.fecha)),
        real: dias.map((d) => (d.fecha > this.hoy ? null : d.real)),
        meta: dias.map((d) => d.meta_ajustada),
        marcas: dias.map((d) => (d.horas_extra > 0 ? `${numero(d.horas_extra)} h extra` : (d.sin_registro ? 'sin registro' : null))),
        enCurso: dias.findIndex((d) => d.fecha === this.hoy)
      }
    }
  },

  watch: {
    idusuarioInicial (v) {
      if (v && v !== this.idusuario) {
        this.idusuario = v
        this.cargar()
      }
    }
  },

  created () {
    if (this.propio || this.idusuario) this.cargar()
  },

  methods: {
    n: numero,
    diaConNombre,
    claseCumplimiento,

    /** Filas de un dia: una por libro/ciclo; un dia sin ninguna igual ocupa una fila. */
    filasDe (d) {
      return d.filas.length ? d.filas : [null]
    },

    moverMes (n) {
      const nuevo = moverMeses(this.mes + '-01', n).slice(0, 7)
      if (nuevo > this.hoy.slice(0, 7)) return
      this.mes = nuevo
      this.cargar()
    },

    async cargar () {
      if (!this.propio && !this.idusuario) return

      this.cargando = true
      this.editando = null

      const desde = primerDiaMes(this.mes + '-01')
      const fin = ultimoDiaMes(this.mes + '-01')

      try {
        const r = this.propio
          ? await api.get('planes/mi-registro', { desde, hasta: fin < this.hoy ? fin : this.hoy })
          : await api.get('planes/control/registro', { idusuario: this.idusuario, desde, hasta: fin < this.hoy ? fin : this.hoy })
        this.datos = r.data
      } catch (e) {
        this.$vs.notify({ title: 'Error', text: e.message, color: 'danger' })
      } finally {
        this.cargando = false
      }
    },

    editar (d) {
      this.editando = d.fecha
      this.textoComentario = d.comentario ? d.comentario.texto : ''
    },

    async guardarComentario (d) {
      this.guardando = true

      try {
        const r = await api.post('planes/control/comentario', {
          idusuario: this.idusuario,
          fecha: d.fecha,
          comentario: this.textoComentario
        })
        d.comentario = this.textoComentario.trim()
          ? { texto: this.textoComentario.trim(), autor: sesion.state.usuario ? sesion.state.usuario.nombre_completo : null }
          : null
        this.editando = null
        this.$vs.notify({ title: 'Listo', text: r.message, color: 'success' })
      } catch (e) {
        this.$vs.notify({ title: 'No se pudo guardar', text: e.message, color: 'danger' })
      } finally {
        this.guardando = false
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.gema-rd-toolbar { flex-wrap: wrap; gap: var(--gema-u2); }
.gema-rd-persona { width: 320px; }
.gema-rd-mes { width: 150px; }
.gema-rd-bloque { margin-bottom: var(--gema-u3); }
.gema-rd-grafica { padding: var(--gema-u3); }
.gema-rd-de { font-size: var(--gema-fs-md); color: var(--gema-text-3); }
.gema-rd-vacio { padding: var(--gema-u3); }
.gema-rd-acciones { margin-top: var(--gema-u); gap: var(--gema-u); }
.gema-rd-autor { font-size: var(--gema-fs-xs); }

.gema-rd-tabla {
  th.is-centro { text-align: center; }
  .gema-rd-sep { border-left: 1px solid var(--gema-border); }
  tr.is-primera td { border-top: 1px solid var(--gema-border-strong); }
  tr.is-sin-registro .gema-rd-fecha { background: var(--gema-rojo-soft); }
  tr.is-hoy .gema-rd-fecha { font-weight: 600; }
  td { vertical-align: top; }
  .gema-rd-notas { min-width: 180px; font-size: var(--gema-fs-sm); }
  .gema-rd-notas > div + div { margin-top: 3px; }
  .gema-rd-comentario { font-size: var(--gema-fs-sm); }
}
</style>
