<template>
  <div>
    <!-- Una pestaña para cada cosa, como las hojas del Excel -->
    <div class="gema-toolbar gema-seg-pestanas">
      <div class="gema-btn-group">
        <button
          v-for="p in PESTANAS"
          :key="p.clave"
          class="gema-btn is-sm"
          :class="{ 'is-active': vista === p.clave }"
          type="button"
          @click="cambiarVista(p.clave)"
        >{{ p.nombre }}</button>
      </div>
      <span class="gema-faint gema-seg-vista-nota">{{ pestanaActual.nota }}</span>
    </div>

    <gema-control-finalizadas v-if="vista === 'finalizadas'" :opciones="opcionesControl" />

    <gema-control-colaboradores v-else-if="vista === 'colaboradores'" :opciones="opcionesControl" @ver-registro="verRegistro" />

    <gema-registro-diario
      v-else-if="vista === 'registro'"
      :personas="opcionesControl.personas"
      :idusuario-inicial="registroDe"
    />

    <template v-else-if="vista === 'atrasos'">
    <div class="gema-toolbar">
      <select v-model.number="planId" class="gema-select gema-seg-plan" @change="cargar">
        <option :value="null" disabled>Elija un plan...</option>
        <option v-for="p in planes" :key="p.plan_id" :value="p.plan_id">
          {{ p.nombre }} ({{ etiquetaEstado(p.estado_visual) }})
        </option>
      </select>

      <input v-model="fecha" class="gema-input gema-seg-fecha" type="date" @change="cargar" />

      <select v-model="filtroAreaColaborador" class="gema-select gema-seg-filtro">
        <option value="">Toda area</option>
        <option v-for="a in areasDisponibles" :key="a" :value="a">{{ a }}</option>
      </select>

      <div class="gema-toolbar-sep"></div>

      <div class="gema-search">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" />
        </svg>
        <input v-model="filtro" class="gema-input" type="text" placeholder="Buscar colaborador..." />
      </div>

      <label class="gema-row gema-seg-check">
        <input v-model="soloRojos" type="checkbox" />
        <span class="gema-muted">Solo con retraso</span>
      </label>

      <div class="gema-spacer"></div>
      <button class="gema-btn is-sm" type="button" :disabled="!planId" @click="cargar">Actualizar</button>
    </div>

    <div v-if="!planId" class="gema-card gema-empty">
      <div class="gema-empty-title">Elija un plan</div>
      Aqui se ve, colaborador por colaborador, cuanto deberia llevar y cuanto lleva.
    </div>

    <div v-else-if="cargando" class="gema-card gema-empty">Cargando el seguimiento...</div>

    <template v-else>
      <div v-if="resumen" class="gema-tiles">
        <div class="gema-tile">
          <div class="gema-tile-label">Colaboradores</div>
          <div class="gema-tile-value">{{ personas.length }}</div>
        </div>
        <div class="gema-tile">
          <div class="gema-tile-label">Deberian llevar</div>
          <div class="gema-tile-value">{{ num(resumen.paginas_plan_dtd) }}</div>
          <div class="gema-tile-note">paginas al {{ fmt(resumen.fecha) }}</div>
        </div>
        <div class="gema-tile">
          <div class="gema-tile-label">Llevan</div>
          <div class="gema-tile-value">{{ num(resumen.paginas_real) }}</div>
        </div>
        <div class="gema-tile" :class="{ 'is-alerta': totalRojos > 0 }">
          <div class="gema-tile-label">Tareas en rojo</div>
          <div class="gema-tile-value">{{ totalRojos }}</div>
          <div class="gema-tile-note">{{ totalJustificadas }} ya justificadas</div>
        </div>
      </div>

      <p class="gema-alert gema-seg-ayuda">
        Un rojo no siempre es bajo rendimiento. Abra el colaborador: se listan las
        <strong>otras actividades</strong> que registro en el periodo. Si eso explica
        el retraso, justifiquelo y deja de contar como incumplimiento.
      </p>

      <div v-if="!visibles.length" class="gema-card gema-empty">
        <div class="gema-empty-title">Sin colaboradores que mostrar</div>
        Revise los filtros, o asigne responsables a las tareas del plan.
      </div>

      <!-- Una tarjeta por colaborador -->
      <section v-for="p in visibles" :key="p.idusuario" class="gema-card gema-seg-persona">
        <header class="gema-card-head">
          <div class="gema-row">
            <span class="gema-h2">{{ p.nombre }}</span>
            <span v-if="p.en_rojo" class="gema-chip is-rojo">{{ p.en_rojo }} en rojo</span>
            <span v-if="p.justificadas" class="gema-chip is-ambar">{{ p.justificadas }} justificadas</span>
            <button class="gema-btn is-sm is-quiet" type="button" @click="verHistorial(p)">Historial</button>
          </div>

          <div class="gema-row gema-seg-cifras">
            <span class="gema-faint">Deberia: <b class="gema-num">{{ num(p.paginas_plan_dtd) }}</b></span>
            <span class="gema-faint">Lleva: <b class="gema-num">{{ num(p.paginas_real) }}</b></span>
            <span
              class="gema-chip"
              :class="p.cumplimiento_dtd === null ? 'is-gris' : (p.cumplimiento_dtd >= 100 ? 'is-verde' : (p.cumplimiento_dtd >= 90 ? 'is-ambar' : 'is-rojo'))"
            >
              {{ p.cumplimiento_dtd === null ? 'sin plan' : p.cumplimiento_dtd + '%' }}
            </span>
          </div>
        </header>

        <!-- Otras actividades: la explicacion mas frecuente de un rojo -->
        <div v-if="p.otras_actividades.length" class="gema-seg-otras">
          <span class="gema-eyebrow">Otras actividades que registro en el periodo</span>
          <div class="gema-seg-chips">
            <span v-for="(a, i) in p.otras_actividades" :key="i" class="gema-chip">
              {{ a.categoria }} · {{ num(a.horas) }} h · {{ a.registros }} reg.
            </span>
          </div>
        </div>

        <div class="gema-table-scroll">
          <table class="gema-table">
            <thead>
              <tr>
                <th>Libro · Unidad</th>
                <th style="width: 60px">Etapa</th>
                <th style="width: 168px">Ventana</th>
                <th class="is-num" style="width: 74px">Plan</th>
                <th class="is-num" style="width: 74px">A hoy</th>
                <th class="is-num" style="width: 74px">Real</th>
                <th style="width: 120px">Estado</th>
                <th class="is-actions">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="t in tareasVisibles(p)" :key="t.plan_tarea_id + (t.apoyo ? '-apoyo' : '')">
                <td class="is-wrap">
                  {{ t.libro }}<span v-if="t.tramo_actual" class="gema-faint"> · va en {{ t.tramo_actual }}</span>
                  <span
                    v-if="t.apoyo"
                    class="gema-chip is-sm is-ambar gema-seg-apoyo"
                    :title="t.nota_apoyo ? ('Apoyo: ' + t.nota_apoyo) : 'Apoyo en un libro que no es su equipo'"
                  >apoyo</span>
                </td>
                <td><span class="gema-chip">{{ t.etapa }}</span></td>
                <td class="gema-faint gema-num">{{ fmt(t.fecha_inicio) }} — {{ fmt(t.fecha_fin) }}</td>
                <td class="is-num">{{ num(t.paginas_plan) }}</td>
                <td class="is-num gema-faint">{{ num(t.paginas_plan_dtd) }}</td>
                <td class="is-num" :class="'gema-sem-' + t.semaforo"><b>{{ num(t.paginas_real) }}</b></td>
                <td>
                  <span class="gema-row">
                    <span class="gema-dot" :class="'is-' + t.semaforo"></span>
                    <span v-if="t.justificada" class="gema-chip is-ambar" :title="t.justificacion ? t.justificacion.comentario : ''">
                      {{ t.justificacion && t.justificacion.motivo ? t.justificacion.motivo : 'justificada' }}
                    </span>
                    <span v-else class="gema-faint gema-seg-estado">{{ t.estado }}</span>
                  </span>
                </td>
                <td class="is-actions">
                  <div class="gema-row gema-row-actions">
                    <button
                      v-if="puedeJustificar && t.semaforo === 'rojo' && !t.justificada"
                      class="gema-btn is-sm"
                      type="button"
                      @click="abrirJustificar(p, t)"
                    >
                      Justificar
                    </button>
                    <button class="gema-btn is-sm is-quiet" type="button" @click="verAvances(t)">Detalle</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
    </template>

    <!-- ===================== HOY (control diario) ===================== -->
    <template v-else-if="vista === 'diario'">
      <div class="gema-toolbar">
        <input v-model="fechaDiario" class="gema-input gema-seg-fecha" type="date" @change="cargarDiario" />

        <select v-model="filtroArea" class="gema-select gema-seg-filtro" @change="cargarDiario">
          <option value="">Toda area</option>
          <option v-for="a in areasDisponibles" :key="a" :value="a">{{ a }}</option>
        </select>

        <select v-model.number="filtroLibro" class="gema-select gema-seg-filtro" @change="cargarDiario">
          <option :value="null">Todo libro</option>
          <option v-for="l in opciones.libros" :key="l.libro_id" :value="l.libro_id">{{ l.nombre }}</option>
        </select>

        <select v-model.number="filtroColaborador" class="gema-select gema-seg-filtro" @change="cargarDiario">
          <option :value="null">Todo colaborador</option>
          <option v-for="p in opciones.personas" :key="p.idusuario" :value="p.idusuario">{{ p.nombre_completo }}</option>
        </select>

        <div class="gema-spacer"></div>
        <button class="gema-btn is-sm" type="button" @click="cargarDiario">Actualizar</button>
      </div>

      <div v-if="cargandoDiario" class="gema-card gema-empty">Calculando el dia...</div>

      <template v-else>
        <!-- Tiles del dia -->
        <div class="gema-tiles">
          <div class="gema-tile">
            <div class="gema-tile-label">Paginas plan hoy</div>
            <div class="gema-tile-value">{{ num(diario.resumen.paginas_plan) }}</div>
          </div>
          <div class="gema-tile">
            <div class="gema-tile-label">Paginas real hoy</div>
            <div class="gema-tile-value">{{ num(diario.resumen.paginas_real) }}</div>
          </div>
          <div class="gema-tile">
            <div class="gema-tile-label">Productividad real</div>
            <div class="gema-tile-value">{{ num(diario.resumen.productividad_real) }}</div>
            <div class="gema-tile-note">paginas / colaborador, {{ diario.resumen.colaboradores }} reportaron</div>
          </div>
          <div class="gema-tile">
            <div class="gema-tile-label">Horas promedio hoy</div>
            <div class="gema-tile-value">{{ num(diario.horas.promedio) }}</div>
            <div class="gema-tile-note">de {{ diario.horas.colaboradores.length }} colaborador(es)</div>
          </div>
        </div>

        <!-- Plan de produccion de hoy -->
        <section class="gema-card gema-seg-diario-tabla">
          <div class="gema-card-head"><span class="gema-h2">Plan de produccion — hoy</span></div>
          <div v-if="!diario.filas_plan.length" class="gema-faint gema-seg-diario-vacio">Nadie tiene tarea activa hoy con estos filtros.</div>
          <div v-else class="gema-table-scroll">
            <table class="gema-table">
              <thead>
                <tr>
                  <th>Area</th><th>Grado</th><th class="is-wrap">Libro</th><th style="width: 50px">Etapa</th>
                  <th class="is-num" style="width: 110px">Pag. inicial-final</th>
                  <th class="is-num" style="width: 80px"># paginas</th>
                  <th>Unidad(es)</th>
                  <th class="is-num" style="width: 90px">Meta ajustada</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="f in diario.filas_plan" :key="'p' + f.plan_tarea_id">
                  <td class="gema-faint">{{ f.area || '—' }}</td>
                  <td class="gema-faint">{{ f.grado || '—' }}</td>
                  <td class="is-wrap">{{ f.libro }}</td>
                  <td><span class="gema-chip">{{ f.etapa }}</span></td>
                  <td class="is-num gema-num">{{ f.desde }}–{{ f.hasta }}</td>
                  <td class="is-num">{{ num(f.paginas) }}</td>
                  <td class="gema-faint">{{ f.unidades.join(', ') || '—' }}</td>
                  <td class="is-num gema-faint" :title="'Sin ajuste: ' + num(f.paginas)">{{ num(f.meta_ajustada) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- Real de produccion de hoy -->
        <section class="gema-card gema-seg-diario-tabla">
          <div class="gema-card-head"><span class="gema-h2">Real de produccion — hoy</span></div>
          <div v-if="!diario.filas_real.length" class="gema-faint gema-seg-diario-vacio">Todavia nadie registro avance hoy con estos filtros.</div>
          <div v-else class="gema-table-scroll">
            <table class="gema-table">
              <thead>
                <tr>
                  <th>Area</th><th>Grado</th><th class="is-wrap">Libro</th><th style="width: 50px">Etapa</th>
                  <th class="is-num" style="width: 110px">Pag. inicial-final</th>
                  <th class="is-num" style="width: 80px"># paginas</th>
                  <th>Unidad(es)</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="f in diario.filas_real" :key="'r' + f.plan_tarea_id">
                  <td class="gema-faint">{{ f.area || '—' }}</td>
                  <td class="gema-faint">{{ f.grado || '—' }}</td>
                  <td class="is-wrap">{{ f.libro }}</td>
                  <td><span class="gema-chip">{{ f.etapa }}</span></td>
                  <td class="is-num gema-num">{{ f.desde }}–{{ f.hasta }}</td>
                  <td class="is-num"><b>{{ num(f.paginas) }}</b></td>
                  <td class="gema-faint">{{ f.unidades.join(', ') || '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- Horas trabajadas hoy -->
        <section v-if="diario.horas.colaboradores.length" class="gema-card gema-seg-diario-tabla">
          <div class="gema-card-head"><span class="gema-h2">Horas trabajadas — hoy</span></div>
          <div class="gema-table-scroll">
            <table class="gema-table">
              <thead><tr><th>Colaborador</th><th class="is-num" style="width: 80px">Horas</th></tr></thead>
              <tbody>
                <tr v-for="h in diario.horas.colaboradores" :key="h.idusuario">
                  <td>{{ h.nombre }}</td>
                  <td class="is-num">{{ num(h.horas) }}</td>
                </tr>
                <tr>
                  <td><b>Promedio</b></td>
                  <td class="is-num"><b>{{ num(diario.horas.promedio) }}</b></td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- Paginas finalizadas: cola de confirmacion -->
        <section class="gema-card gema-seg-diario-tabla">
          <div class="gema-card-head">
            <span class="gema-h2">Libros por confirmar como terminados</span>
            <span class="gema-faint">Ya llegaron a su meta en la ultima etapa — confirme si de verdad ya se dan por terminadas</span>
          </div>
          <div v-if="!finalizadas.length" class="gema-faint gema-seg-diario-vacio">No hay nada pendiente de confirmar.</div>
          <div v-else class="gema-table-scroll">
            <table class="gema-table">
              <thead>
                <tr>
                  <th>Area</th><th>Grado</th><th class="is-wrap">Libro</th><th style="width: 50px">Etapa</th>
                  <th class="is-num" style="width: 90px">Plan</th><th class="is-num" style="width: 90px">Real</th>
                  <th style="width: 130px"></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="f in finalizadas" :key="f.plan_tarea_id">
                  <td class="gema-faint">{{ f.area || '—' }}</td>
                  <td class="gema-faint">{{ f.grado || '—' }}</td>
                  <td class="is-wrap">{{ f.libro }}</td>
                  <td><span class="gema-chip">{{ f.etapa }}</span></td>
                  <td class="is-num">{{ num(f.paginas_plan) }}</td>
                  <td class="is-num">{{ num(f.paginas_real) }}</td>
                  <td>
                    <button class="gema-btn is-sm is-primary" type="button" :disabled="guardando" @click="confirmarFinalizado(f)">
                      Confirmar
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <p class="gema-faint gema-seg-diario-vacio">
          La curva acumulada, el dia a dia por ciclo y el avance por libro estan en la pestaña <b>Finalizadas</b>.
        </p>
      </template>
    </template>

    <!-- ===================== PANEL: JUSTIFICAR ===================== -->
    <gema-panel
      :abierto="!!justificando"
      titulo="Justificar el retraso"
      :subtitulo="justificando ? justificando.persona.nombre : ''"
      @cerrar="justificando = null"
    >
      <template v-if="justificando">
        <dl class="gema-kv">
          <dt>Tarea</dt><dd>{{ justificando.tarea.libro }} · {{ justificando.tarea.etapa }}</dd>
          <dt>Deberia llevar</dt><dd class="gema-num">{{ num(justificando.tarea.paginas_plan_dtd) }} paginas</dd>
          <dt>Lleva</dt><dd class="gema-num">{{ num(justificando.tarea.paginas_real) }} paginas</dd>
          <dt>Faltan</dt>
          <dd class="gema-num gema-sem-rojo">
            {{ num(justificando.tarea.paginas_plan_dtd - justificando.tarea.paginas_real) }} paginas
          </dd>
        </dl>

        <div v-if="justificando.persona.otras_actividades.length" class="gema-alert">
          <div>
            <strong>En ese periodo tambien registro:</strong>
            <ul class="gema-seg-lista">
              <li v-for="(a, i) in justificando.persona.otras_actividades" :key="i">
                {{ a.categoria }} — {{ num(a.horas) }} horas en {{ a.registros }} registro(s)
              </li>
            </ul>
          </div>
        </div>

        <div v-else class="gema-alert is-warn">
          No registro otras actividades en el periodo. Si el retraso tiene otra causa,
          dejela por escrito abajo.
        </div>

        <div class="gema-field">
          <label class="gema-label">Motivo</label>
          <select v-model.number="formJust.motivo_id" class="gema-select">
            <option :value="null">Sin clasificar</option>
            <option v-for="m in motivos" :key="m.motivo_id" :value="m.motivo_id">
              {{ m.nombre }}<template v-if="m.imputable"> (si cuenta contra el colaborador)</template>
            </option>
          </select>
          <span v-if="motivoElegido && motivoElegido.descripcion" class="gema-faint gema-seg-pista">
            {{ motivoElegido.descripcion }}
          </span>
        </div>

        <div class="gema-field">
          <label class="gema-label">Explicacion *</label>
          <textarea
            v-model.trim="formJust.comentario"
            class="gema-textarea"
            rows="4"
            placeholder="Que paso y por que el retraso no es atribuible al ritmo de trabajo"
          ></textarea>
        </div>

        <div class="gema-field">
          <label class="gema-label">Paginas que se dejan de exigir</label>
          <input v-model.number="formJust.paginas_desvio" class="gema-input" type="number" step="0.5" min="0" />
          <span class="gema-faint gema-seg-pista">Opcional, para dejar constancia del tamano del desvio.</span>
        </div>

        <p class="gema-alert">
          Queda registrado con su nombre y la fecha. La tarea pasa de rojo a ambar.
        </p>
      </template>

      <template #pie>
        <button class="gema-btn" type="button" @click="justificando = null">Cancelar</button>
        <button class="gema-btn is-primary" type="button" :disabled="!formJust.comentario || guardando" @click="justificar">
          {{ guardando ? 'Guardando...' : 'Justificar' }}
        </button>
      </template>
    </gema-panel>

    <!-- ===================== PANEL: DETALLE ===================== -->
    <gema-panel :abierto="!!detalleTarea" titulo="Avance dia por dia" @cerrar="detalleTarea = null">
      <template v-if="detalleTarea">
        <dl class="gema-kv">
          <dt>Tarea</dt><dd>{{ detalleTarea.libro }} · {{ detalleTarea.etapa }}</dd>
          <dt>Ventana</dt><dd class="gema-num">{{ fmt(detalleTarea.fecha_inicio) }} — {{ fmt(detalleTarea.fecha_fin) }}</dd>
        </dl>

        <div v-if="avances.length" class="gema-table-wrap">
          <table class="gema-table">
            <thead>
              <tr><th>Fecha</th><th class="is-num" style="width: 80px">Paginas</th><th class="is-num" style="width: 70px">Horas</th><th>Observacion</th></tr>
            </thead>
            <tbody>
              <tr v-for="a in avances" :key="a.plan_avance_id">
                <td class="gema-num">{{ fmt(a.fecha) }}</td>
                <td class="is-num">{{ num(a.paginas) }}</td>
                <td class="is-num">{{ a.horas === null ? '—' : num(a.horas) }}</td>
                <td class="is-wrap gema-faint">{{ a.observacion || '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p v-else class="gema-faint">No hay avance registrado en esta tarea.</p>
      </template>

      <template #pie>
        <button class="gema-btn" type="button" @click="detalleTarea = null">Cerrar</button>
      </template>
    </gema-panel>

    <!-- ===================== PANEL: HISTORIAL DE ACTIVIDADES ===================== -->
    <gema-panel :abierto="!!historialPersona" :titulo="historialPersona ? ('Historial · ' + historialPersona.nombre) : ''" ancho @cerrar="historialPersona = null">
      <template v-if="historialPersona">
        <div class="gema-toolbar gema-seg-hist-toolbar">
          <input v-model="historialDesde" class="gema-input gema-seg-fecha" type="date" @change="cargarHistorial" />
          <span class="gema-faint">a</span>
          <input v-model="historialHasta" class="gema-input gema-seg-fecha" type="date" @change="cargarHistorial" />
        </div>

        <p class="gema-alert gema-seg-ayuda">
          Todo lo que este colaborador registro en el rango, con la fecha del trabajo y la
          fecha en que de verdad lo escribio en el sistema — para ver de un vistazo lo que
          esta poniendose al dia de semanas anteriores.
        </p>

        <div v-if="cargandoHistorial" class="gema-faint">Cargando...</div>
        <div v-else-if="historial.length" class="gema-table-wrap">
          <table class="gema-table">
            <thead>
              <tr>
                <th style="width: 90px">Trabajo</th>
                <th style="width: 130px">Registrado</th>
                <th style="width: 150px">Categoria</th>
                <th>Actividad</th>
                <th class="is-num" style="width: 74px">Cantidad</th>
                <th class="is-num" style="width: 64px">Horas</th>
                <th style="width: 96px">Estado</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="a in historial" :key="a.actividad_id">
                <td class="gema-num">{{ fmt(a.fecha) }}</td>
                <td class="gema-num">
                  {{ fmtHora(a.created_at) }}
                  <span v-if="registradaTarde(a)" class="gema-chip is-sm is-ambar" title="Se registro en el sistema despues de la fecha del trabajo">tarde</span>
                </td>
                <td>
                  <span class="gema-chip" :style="a.categoria ? { color: a.categoria.color } : null">
                    {{ a.categoria ? a.categoria.nombre : '—' }}
                  </span>
                </td>
                <td class="is-wrap">
                  {{ a.titulo }}
                  <button v-if="a.detalles_count" class="gema-btn is-sm is-quiet" type="button" @click="detalleDe = a">
                    {{ a.detalles_count }} {{ a.detalles_count === 1 ? 'actividad' : 'actividades' }} · ver
                  </button>
                </td>
                <td class="is-num">{{ num(a.cantidad) }}</td>
                <td class="is-num">{{ a.horas === null ? '—' : num(a.horas) }}</td>
                <td><span class="gema-chip" :class="claseEstadoActividad(a.estado)">{{ etiquetaEstadoActividad(a.estado) }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else class="gema-faint">No hay actividades registradas en ese rango.</p>
      </template>

      <template #pie>
        <button class="gema-btn" type="button" @click="historialPersona = null">Cerrar</button>
      </template>
    </gema-panel>

    <gema-detalle-pagina :actividad="detalleDe" @cerrar="detalleDe = null" />

    <!-- Continuidad del proceso: en que paso va y cual sigue -->
    <gema-siguiente seccion="plan_seguimiento" />
  </div>
</template>

<script>
import api from '@/services/gema/gemaApi'
import sesion from '@/services/gema/gemaSesion'
import GemaPanel from './componentes/GemaPanel.vue'
import GemaSiguiente from './componentes/GemaSiguiente.vue'
import GemaControlFinalizadas from './componentes/GemaControlFinalizadas.vue'
import GemaControlColaboradores from './componentes/GemaControlColaboradores.vue'
import GemaRegistroDiario from './componentes/GemaRegistroDiario.vue'
import GemaDetallePagina from './componentes/GemaDetallePagina.vue'
import { hoyISO, sumarDias, fechaDeMarca } from '@/services/gema/fechas'

// Una pestaña por hoja del Excel de control: FINALIZADAS, GRAF, RED/DIS.
const PESTANAS = [
  { clave: 'finalizadas', nombre: 'Finalizadas', nota: 'Cuantas paginas deberian estar terminadas y cuantas lo estan, dia a dia.' },
  { clave: 'colaboradores', nombre: 'Por colaborador', nota: 'Una grafica por persona: lo que lleva contra lo que deberia llevar.' },
  { clave: 'registro', nombre: 'Registro diario', nota: 'El dia a dia de una persona, como su hoja del Excel.' },
  { clave: 'diario', nombre: 'Hoy', nota: 'Lo que toca hoy y lo que ya se registro, en todos los planes a la vez.' },
  { clave: 'atrasos', nombre: 'Atrasos', nota: 'Tareas en rojo por colaborador, para justificarlas.' }
]

const ETIQUETAS_ESTADO = {
  creado:     'Creado',
  en_marcha:  'En marcha',
  finalizado: 'Finalizado'
}

export default {
  name: 'GemaSeguimientoEquipo',

  components: { GemaPanel, GemaSiguiente, GemaControlFinalizadas, GemaControlColaboradores, GemaRegistroDiario, GemaDetallePagina },

  data () {
    return {
      PESTANAS,
      vista: 'finalizadas',
      opcionesControl: { departamentos: [], areas: [], personas: [] },
      registroDe: null,
      cargando: false,
      guardando: false,
      planes: [],
      planId: null,
      fecha: hoyISO(),
      filtro: '',
      filtroAreaColaborador: '',
      soloRojos: false,
      personas: [],
      resumen: null,
      motivos: [],
      justificando: null,
      formJust: { motivo_id: null, comentario: '', paginas_desvio: null },
      detalleTarea: null,
      avances: [],
      historialPersona: null,
      detalleDe: null,
      historial: [],
      cargandoHistorial: false,
      // 60 dias atras por defecto: suficiente para cubrir el atraso del
      // arranque real del plan (ver GEMA: pin fecha_inicio 2026-09-14).
      historialDesde: sumarDias(hoyISO(), -60),
      historialHasta: hoyISO(),

      // ---- Control diario ----
      opciones: { libros: [], personas: [] },
      cargandoDiario: false,
      fechaDiario: hoyISO(),
      filtroArea: '',
      filtroLibro: null,
      filtroColaborador: null,
      diario: {
        resumen: { paginas_plan: 0, paginas_real: 0, productividad_real: 0, colaboradores: 0 },
        horas: { colaboradores: [], promedio: 0 },
        filas_plan: [],
        filas_real: []
      },
      finalizadas: []
    }
  },

  computed: {
    puedeJustificar () {
      return sesion.puede('plan_seguimiento', 'crear')
    },

    /** Areas de libro que hay en el catalogo, para el filtro del control diario. */
    areasDisponibles () {
      const vistos = new Set()

      this.opciones.libros.forEach((l) => { if (l.area) vistos.add(l.area) })

      return Array.from(vistos).sort()
    },

    visibles () {
      const texto = this.filtro.trim().toLowerCase()

      return this.personas.filter((p) => {
        if (this.filtroAreaColaborador && !p.tareas.some((t) => t.area === this.filtroAreaColaborador)) return false
        if (this.soloRojos && !p.en_rojo) return false
        if (!texto) return true

        return p.nombre.toLowerCase().includes(texto)
      })
    },

    totalRojos () {
      return this.personas.reduce((t, p) => t + p.en_rojo, 0)
    },

    totalJustificadas () {
      return this.personas.reduce((t, p) => t + p.justificadas, 0)
    },

    motivoElegido () {
      return this.motivos.find((m) => m.motivo_id === this.formJust.motivo_id)
    },

    pestanaActual () {
      return PESTANAS.find((p) => p.clave === this.vista) || PESTANAS[0]
    }
  },

  created () {
    this.cargarPlanes()
    this.cargarOpciones()
    this.cargarOpcionesControl()
  },

  methods: {
    num (v) {
      return (Number(v) || 0).toLocaleString('es-EC', { maximumFractionDigits: 2 })
    },

    etiquetaEstado (estado) {
      return ETIQUETAS_ESTADO[estado] || estado
    },

    fmt (v) {
      if (!v) return '—'

      return String(v).slice(0, 10).split('-').reverse().join('/')
    },

    tareasVisibles (p) {
      let tareas = this.filtroAreaColaborador
        ? p.tareas.filter((t) => t.area === this.filtroAreaColaborador)
        : p.tareas

      if (this.soloRojos) tareas = tareas.filter((t) => t.semaforo === 'rojo')

      return tareas
    },

    async cargarPlanes () {
      try {
        const r = await api.get('planes')
        // Solo tiene sentido seguir planes que ya tienen equipo trabajando o
        // ya terminaron — uno recien creado, sin nada asignado, no tiene que
        // seguir. Ya no se gana nada esperando a que alguien lo "publique".
        this.planes = r.data.filter((p) => p.estado_visual !== 'creado')

        if (this.planes.length) {
          this.planId = this.planes[0].plan_id
          this.cargar()
        }
      } catch (e) {
        this.$vs.notify({ title: 'Error', text: e.message, color: 'danger' })
      }
    },

    // ------------------------------------------------------------ control diario
    async cambiarVista (v) {
      this.vista = v

      if (v !== 'diario') return

      if (!this.opciones.libros.length) {
        await this.cargarOpciones()
      }

      this.cargarDiario()
    },

    async cargarOpcionesControl () {
      try {
        const r = await api.get('planes/control/opciones')
        this.opcionesControl = r.data
      } catch (e) {
        this.$vs.notify({ title: 'Error', text: e.message, color: 'danger' })
      }
    },

    /** Desde la grafica de una persona, abre su registro diario. */
    verRegistro (idusuario) {
      this.registroDe = idusuario
      this.vista = 'registro'
    },

    async cargarOpciones () {
      try {
        const r = await api.get('planes/opciones')
        this.opciones = r.data
      } catch (e) {
        this.$vs.notify({ title: 'Error', text: e.message, color: 'danger' })
      }
    },

    /** Trae de una vez lo de "Hoy": plan y real del dia, y la cola de paginas finalizadas por confirmar. */
    async cargarDiario () {
      this.cargandoDiario = true

      const filtros = {
        fecha: this.fechaDiario,
        area: this.filtroArea || undefined,
        libro_id: this.filtroLibro || undefined,
        idusuario: this.filtroColaborador || undefined
      }

      try {
        const [diario, finalizadas] = await Promise.all([
          api.get('planes/control-diario', filtros),
          api.get('planes/control-diario/finalizadas', filtros)
        ])

        this.diario = diario.data
        this.finalizadas = finalizadas.data
      } catch (e) {
        this.$vs.notify({ title: 'Error', text: e.message, color: 'danger' })
      } finally {
        this.cargandoDiario = false
      }
    },

    async confirmarFinalizado (fila) {
      this.guardando = true

      try {
        const r = await api.post(`planes/tareas/${fila.plan_tarea_id}/confirmar-finalizado`)
        this.$vs.notify({ title: 'Listo', text: r.message, color: 'success' })
        this.finalizadas = this.finalizadas.filter((f) => f.plan_tarea_id !== fila.plan_tarea_id)
        this.cargarDiario()
      } catch (e) {
        this.$vs.notify({ title: 'No se pudo confirmar', text: e.message, color: 'danger' })
      } finally {
        this.guardando = false
      }
    },

    async cargar () {
      if (!this.planId) return

      this.cargando = true

      try {
        const r = await api.get(`planes/${this.planId}/seguimiento`, { fecha: this.fecha })
        this.personas = r.data
        this.resumen = r.resumen
        this.motivos = r.motivos || []
      } catch (e) {
        this.$vs.notify({ title: 'Error', text: e.message, color: 'danger' })
      } finally {
        this.cargando = false
      }
    },

    abrirJustificar (persona, tarea) {
      this.justificando = { persona, tarea }
      this.formJust = {
        motivo_id: this.motivos.length ? this.motivos[0].motivo_id : null,
        comentario: '',
        // Se propone el desvio exacto a la fecha.
        paginas_desvio: Math.max(0, Math.round((tarea.paginas_plan_dtd - tarea.paginas_real) * 100) / 100)
      }
    },

    async justificar () {
      this.guardando = true

      try {
        const r = await api.post(
          `planes/tareas/${this.justificando.tarea.plan_tarea_id}/justificar`,
          this.formJust
        )

        this.justificando = null
        this.$vs.notify({ title: 'Justificado', text: r.message, color: 'success', time: 6000 })
        this.cargar()
      } catch (e) {
        this.$vs.notify({ title: 'No se pudo justificar', text: e.message, color: 'danger' })
      } finally {
        this.guardando = false
      }
    },

    async verAvances (t) {
      this.detalleTarea = t
      this.avances = []

      try {
        const r = await api.get(`planes/tareas/${t.plan_tarea_id}/avances`)
        this.avances = r.data
      } catch (e) {
        this.$vs.notify({ title: 'Error', text: e.message, color: 'danger' })
      }
    },

    verHistorial (p) {
      this.historialPersona = p
      this.cargarHistorial()
    },

    async cargarHistorial () {
      if (!this.historialPersona) return

      this.cargandoHistorial = true

      try {
        const r = await api.get('actividades/equipo', {
          idusuario: this.historialPersona.idusuario,
          desde: this.historialDesde,
          hasta: this.historialHasta
        })
        this.historial = r.data
      } catch (e) {
        this.$vs.notify({ title: 'Error', text: e.message, color: 'danger' })
      } finally {
        this.cargandoHistorial = false
      }
    },

    /** true si de verdad se escribio en el sistema un dia distinto al del trabajo. */
    registradaTarde (a) {
      if (!a.created_at) return false

      return fechaDeMarca(a.created_at) !== String(a.fecha).slice(0, 10)
    },

    fmtHora (v) {
      if (!v) return '—'

      return new Date(v).toLocaleString('es-EC', {
        day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
      })
    },

    etiquetaEstadoActividad (estado) {
      return { pendiente: 'Pendiente', en_revision: 'En revision', validada: 'Validada', rechazada: 'Devuelta' }[estado] || estado
    },

    claseEstadoActividad (estado) {
      return { en_revision: 'is-accent', validada: 'is-verde', rechazada: 'is-rojo' }[estado] || ''
    }
  }
}
</script>

<style lang="scss" scoped>
.gema-seg-plan { width: 260px; }
.gema-seg-fecha { width: 132px; }
.gema-seg-check { font-size: var(--gema-fs-sm); cursor: pointer; }
.gema-seg-ayuda { margin: 0 0 var(--gema-u3); }
.gema-seg-persona { margin-bottom: var(--gema-u3); }
.gema-seg-cifras { font-size: var(--gema-fs-sm); gap: var(--gema-u3); }
.gema-seg-estado { font-size: var(--gema-fs-xs); }
.gema-seg-pista { font-size: var(--gema-fs-xs); line-height: 1.4; }
.gema-seg-apoyo { margin-left: var(--gema-u2); cursor: help; }
.gema-seg-hist-toolbar { margin-bottom: var(--gema-u2); }

.gema-seg-otras {
  padding: var(--gema-u2) var(--gema-u3);
  border-bottom: 1px solid var(--gema-border);
  background: var(--gema-surface-2);
}

.gema-seg-chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--gema-u);
  margin-top: 3px;
}

.gema-seg-lista {
  margin: 3px 0 0;
  padding-left: var(--gema-u4);

  li { margin-bottom: 2px; }
}

.gema-seg-vista-nota { font-size: var(--gema-fs-xs); }
.gema-seg-pestanas { flex-wrap: wrap; gap: var(--gema-u2); }
.gema-seg-filtro { width: 180px; }
.gema-seg-diario-tabla { margin-bottom: var(--gema-u3); }
.gema-seg-diario-vacio { padding: var(--gema-u3); }
</style>
