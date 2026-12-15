<template>
  <div>
    <!-- ===================== LISTA DE PLANES ===================== -->
    <template v-if="!planActivo">
      <div class="gema-toolbar">
        <span class="gema-muted">
          El plan lo arman a la par el jefe de Redaccion y el de Diseno: cada uno
          asigna las etapas de su area.
        </span>
        <div class="gema-spacer"></div>
        <button v-if="puedeCrear" class="gema-btn is-primary" type="button" @click="nuevoPlan">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14" /></svg>
          Nuevo plan
        </button>
      </div>

      <gema-tabla
        :columnas="columnasPlanes"
        :filas="planes"
        :cargando="cargando"
        texto-vacio="No hay planes de produccion"
      >
        <template #vacio>Cree un plan y configurelo para generar el Gantt.</template>

        <template #default="{ filas }">
          <tr v-for="p in filas" :key="p.plan_id" @click="abrirPlan(p)">
            <td class="is-wrap">{{ p.nombre }}</td>
            <td class="gema-num gema-faint">{{ fecha(p.fecha_inicio) }}</td>
            <td class="gema-num gema-faint">{{ fecha(p.fecha_fin) }}</td>
            <td class="is-num">{{ p.tareas_count }}</td>
            <td>
              <span class="gema-chip" :class="claseEstado(p.estado_visual)">{{ etiquetaEstado(p.estado_visual) }}</span>
            </td>
            <td class="is-actions">
              <div class="gema-row gema-row-actions">
                <button class="gema-btn is-sm" type="button" @click.stop="abrirPlan(p)">Abrir</button>
                <button
                  v-if="puedeEliminar"
                  class="gema-btn is-sm is-icon is-danger"
                  type="button"
                  title="Eliminar"
                  @click.stop="eliminarPlan(p)"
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

    <!-- ===================== DETALLE / GANTT ===================== -->
    <template v-else>
      <div class="gema-toolbar">
        <button class="gema-btn is-sm" type="button" @click="cerrarPlan">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 6l-6 6 6 6" /></svg>
          Planes
        </button>

        <span class="gema-h2 gema-plan-titulo">{{ planActivo.nombre }}</span>
        <span class="gema-chip" :class="claseEstado(planActivo.estado_visual)">{{ etiquetaEstado(planActivo.estado_visual) }}</span>

        <div class="gema-toolbar-sep"></div>

        <div
          v-if="!esColaboradorPlano"
          class="gema-btn-group"
          title="El plan motivador tiene fechas mas exigentes (con margen), para que el equipo avance mas rapido que el plan real"
        >
          <button class="gema-btn is-sm" :class="{ 'is-active': vistaPlan === 'real' }" type="button" @click="cambiarVista('real')">
            Plan real
          </button>
          <button class="gema-btn is-sm" :class="{ 'is-active': vistaPlan === 'colaborador' }" type="button" @click="cambiarVista('colaborador')">
            Plan motivador
          </button>
        </div>

        <input v-model="fechaCorte" class="gema-input gema-plan-fecha" type="date" @change="cargarGantt" />

        <div class="gema-spacer"></div>

        <button
          v-if="puedeEditar && planActivo.estado === 'borrador' && tareas.length"
          class="gema-btn is-sm is-quiet"
          type="button"
          @click="panelGenerar = true"
        >
          Configurar el plan
        </button>
        <button v-if="puedeEditar && tareas.length" class="gema-btn" type="button" @click="abrirEquipoArea">
          Equipo por area
        </button>
        <button v-if="puedeEditar && planActivo.estado !== 'cerrado' && tareas.length" class="gema-btn" type="button" @click="cambiarEstado('cerrado')">
          Cerrar
        </button>
        <button v-if="puedeEditar && planActivo.estado === 'cerrado'" class="gema-btn is-quiet is-sm" type="button" @click="cambiarEstado('borrador')">
          Reabrir
        </button>
      </div>

      <p class="gema-faint gema-plan-vista-nota">
        {{ esColaboradorPlano
          ? 'Estas son las fechas de su plan de trabajo.'
          : (vistaPlan === 'colaborador'
            ? 'Viendo el plan motivador: fechas mas exigentes (con margen), asi el equipo trabaja mas rapido que el plan real.'
            : 'Viendo el plan real: las fechas verdaderas del proyecto.') }}
      </p>

      <!-- Tiles del plan -->
      <div v-if="resumen && tareas.length" class="gema-tiles">
        <div class="gema-tile">
          <div class="gema-tile-label">Paginas del plan</div>
          <div class="gema-tile-value">{{ num(resumen.paginas_plan) }}</div>
          <div class="gema-tile-note">{{ resumen.tareas }} tareas en {{ librosDelPlan }} libro(s)</div>
        </div>
        <div class="gema-tile">
          <div class="gema-tile-label">Deberia llevar hoy</div>
          <div class="gema-tile-value">{{ num(resumen.paginas_plan_dtd) }}</div>
          <div class="gema-tile-note">plan dia tras dia al {{ fecha(resumen.fecha) }}</div>
        </div>
        <div class="gema-tile">
          <div class="gema-tile-label">Real</div>
          <div class="gema-tile-value">{{ num(resumen.paginas_real) }}</div>
          <div class="gema-tile-note">{{ num(resumen.horas_real) }} horas hombre</div>
        </div>
        <div class="gema-tile" :class="{ 'is-alerta': resumen.cumplimiento_dtd !== null && resumen.cumplimiento_dtd < 90 }">
          <div class="gema-tile-label">Cumplimiento</div>
          <div class="gema-tile-value">
            {{ resumen.cumplimiento_dtd === null ? '—' : resumen.cumplimiento_dtd + '%' }}
          </div>
          <div class="gema-tile-note">contra el plan a la fecha</div>
        </div>
        <div class="gema-tile" :class="{ 'is-alerta': resumen.equipos_sin_asignar > 0 }">
          <div class="gema-tile-label">Equipos sin responsable</div>
          <div class="gema-tile-value">{{ resumen.equipos_sin_asignar || 0 }}</div>
          <div class="gema-tile-note">de {{ resumen.equipos_total || 0 }} equipos</div>
        </div>
        <div v-if="planActivo.meta_fecha_fin" class="gema-tile" :class="{ 'is-alerta': metaPlanIncumplida }">
          <div class="gema-tile-label">Fin vs meta</div>
          <div class="gema-tile-value is-texto">{{ fecha(planActivo.fecha_fin) }}</div>
          <div class="gema-tile-note">meta {{ fecha(planActivo.meta_fecha_fin) }} — {{ metaPlanIncumplida ? 'no alcanza' : 'a tiempo' }}</div>
        </div>
      </div>

      <div v-if="cargandoGantt" class="gema-card gema-empty">Cargando el plan...</div>

      <div v-else-if="!tareas.length && planActivo.estado === 'borrador'" class="gema-card gema-empty gema-plan-cta">
        <p class="gema-h2">Este plan todavia no tiene tareas</p>
        <p class="gema-faint">Defina calendario, productividad y libros, y arme el plan de una vez.</p>
        <button v-if="puedeEditar" class="gema-btn is-primary gema-plan-cta-btn" type="button" @click="panelGenerar = true">
          Configurar el plan
        </button>
      </div>

      <template v-else>
        <div class="gema-row gema-plan-matriz-selector">
          <span class="gema-faint">{{ librosDelPlanOpciones.length }} libro(s) en el plan — el primero ya esta abierto; clic en el nombre de cualquier libro (▸) para ver, debajo, el reparto de paginas dia a dia de cada responsable</span>
        </div>

        <div class="gema-row gema-plan-gantt-filtro">
          <label class="gema-label" for="gema-plan-filtro-area">Area</label>
          <select id="gema-plan-filtro-area" v-model="filtroAreaGantt" class="gema-input">
            <option value="">Todas las areas</option>
            <option v-for="a in areasGantt" :key="a" :value="a">{{ a }}</option>
          </select>
        </div>

        <!-- Calendario dia a dia, igual al Excel de referencia: una columna
             por dia. La fila del libro (resumen, coloreada por ciclo) se
             puede abrir para ver debajo, EN LA MISMA tabla, una fila por cada
             linea/responsable con su rango de paginas de cada dia — como
             "Red L1/L2/L3" en el Excel, no tarjetas sueltas aparte. -->
        <div class="gema-table-wrap gema-table-scroll gema-plan-gantt">
          <table class="gema-table gema-plan-gantt-tabla">
            <thead>
              <tr>
                <th class="gema-plan-gantt-col-libro">Libro</th>
                <th v-for="d in diasDelPlan" :key="d" class="is-num gema-plan-gantt-col-dia">{{ fechaCorta(d) }}</th>
              </tr>
            </thead>
            <tbody>
              <template v-for="grupo in librosPorAreaFiltrado">
                <tr :key="'area-' + (grupo.area || 'sin-area')" class="gema-plan-gantt-area-fila">
                  <td :colspan="1 + diasDelPlan.length">{{ grupo.area || 'Sin area' }}</td>
                </tr>

                <template v-for="l in grupo.libros">
                  <tr
                    :key="l.libro_id"
                    class="gema-plan-gantt-libro-fila"
                    :class="{ 'is-abierto': libroSeleccionado === l.libro_id }"
                    @click="seleccionarLibro(l.libro_id)"
                  >
                    <td
                      class="is-wrap gema-plan-gantt-col-libro"
                      :title="l.avance_pct + '% · ' + (l.responsables.length ? l.responsables.join(', ') : 'Sin asignar')"
                    >
                      <svg
                        class="gema-plan-gantt-flecha"
                        :class="{ 'is-abierto': libroSeleccionado === l.libro_id }"
                        viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                      >
                        <path d="M9 6l6 6-6 6" />
                      </svg>
                      {{ l.nombre }}
                    </td>
                    <td
                      v-for="d in diasDelPlan"
                      :key="d"
                      class="gema-plan-gantt-celda"
                      :style="{ background: colorCicloDelDia(l, d) }"
                      :title="tituloCeldaGantt(l, d)"
                    ></td>
                  </tr>

                  <template v-if="libroSeleccionado === l.libro_id">
                    <tr :key="l.libro_id + '-cargando'" v-if="cargandoMatriz">
                      <td :colspan="1 + diasDelPlan.length" class="gema-faint gema-plan-gantt-cargando">Calculando el reparto...</td>
                    </tr>
                    <template v-else>
                      <tr
                        v-for="fila in filasDetalleLibro"
                        :key="l.libro_id + '-' + fila.clave"
                        class="gema-plan-gantt-linea-fila"
                        @click.stop="abrirTarea(fila.tarea)"
                      >
                        <td class="is-wrap gema-plan-gantt-col-libro gema-plan-gantt-col-linea">
                          <span class="gema-chip is-sm" :class="fila.area === 'redaccion' ? 'is-accent' : ''">{{ fila.etapa }}</span>
                          {{ fila.nombre }}
                        </td>
                        <td
                          v-for="d in diasDelPlan"
                          :key="d"
                          class="is-num gema-plan-gantt-celda-detalle"
                          :style="{ background: colorCicloSuave(fila.ciclo) }"
                          :title="fila.porDia[d] ? fila.porDia[d].unidad : ''"
                        >
                          <template v-if="fila.porDia[d]">
                            {{ fila.porDia[d].rango }}
                            <span v-if="fila.porDia[d].unidad" class="gema-plan-gantt-celda-unidad">{{ abreviarUnidad(fila.porDia[d].unidad) }}</span>
                          </template>
                        </td>
                      </tr>
                      <tr v-if="!filasDetalleLibro.length" :key="l.libro_id + '-vacio'">
                        <td :colspan="1 + diasDelPlan.length" class="gema-faint gema-plan-gantt-cargando">Este libro todavia no tiene etapas generadas.</td>
                      </tr>
                    </template>
                  </template>
                </template>
              </template>
            </tbody>
          </table>
        </div>

        <p v-if="!librosPorAreaFiltrado.length" class="gema-faint">{{ filtroAreaGantt ? 'Esta area no tiene libros en este plan.' : 'Este plan todavia no tiene libros.' }}</p>
      </template>

      <!-- Carga por persona -->
      <section v-if="carga.length" class="gema-card gema-plan-carga">
        <div class="gema-card-head">
          <span class="gema-h2">Carga por colaborador</span>
          <span class="gema-faint">Cuanto tiene que sacar cada equipo en total, y cuanto le toca a cada uno</span>
        </div>
        <div class="gema-table-scroll">
          <table class="gema-table">
            <thead>
              <tr>
                <th>Colaborador</th>
                <th class="is-num" style="width: 70px" title="Cuantas personas comparten estos mismos libros (el tamaño de su equipo)">Equipo</th>
                <th class="is-num" style="width: 80px" title="Cuantas tareas (libro x etapa) tiene el equipo completo en esta area/departamento">Tareas equipo</th>
                <th class="is-num" style="width: 90px" title="Dias de plan sumados de todas las tareas del equipo">Dias plan</th>
                <th class="is-num" style="width: 110px" title="Total de paginas que debe sacar el equipo completo">Pag. plan equipo</th>
                <th class="is-num" style="width: 100px" title="La parte de esas paginas que le toca a esta persona (total del equipo / cuantos son)">Pag. plan c/u</th>
                <th class="is-num" style="width: 100px" title="Lo que esta persona ya registro de avance">Pag. real c/u</th>
                <th style="width: 200px">Ventana</th>
              </tr>
            </thead>
            <tbody>
              <template v-for="grupo in cargaPorArea">
                <tr :key="'carga-area-' + grupo.area" class="gema-plan-gantt-area-fila">
                  <td colspan="8">{{ grupo.area }}</td>
                </tr>
                <tr v-for="c in grupo.filas" :key="c.idusuario">
                  <td>
                    <span class="gema-chip is-sm" :class="c.area_responsable === 'redaccion' ? 'is-accent' : ''">{{ c.departamento_etiqueta }}</span>
                    {{ c.nombre_completo }}
                  </td>
                  <td class="is-num gema-faint">{{ c.tamano_equipo }}</td>
                  <td class="is-num">{{ c.tareas }}</td>
                  <td class="is-num">{{ num(c.dias_plan) }}</td>
                  <td class="is-num gema-faint">{{ num(c.paginas_plan_equipo) }}</td>
                  <td class="is-num"><b>{{ num(c.paginas_plan_propia) }}</b></td>
                  <td class="is-num"><b>{{ num(c.paginas_real_propia) }}</b></td>
                  <td class="gema-faint gema-num">{{ fecha(c.desde) }} — {{ fecha(c.hasta) }}</td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
        <p class="gema-faint gema-plan-carga-pista">
          "Equipo" son cuantas personas comparten el dia a dia de esos libros —
          "c/u" es la parte que de verdad le toca a esta persona (el total del
          equipo dividido entre todos), que es lo que sirve para detectar
          sobreasignacion de un colaborador puntual.
        </p>
      </section>
    </template>

    <!-- ===================== PANEL: NUEVO PLAN ===================== -->
    <gema-panel :abierto="panelPlan" titulo="Nuevo plan de produccion" @cerrar="panelPlan = false">
      <div class="gema-field">
        <label class="gema-label">Nombre *</label>
        <input v-model.trim="formPlan.nombre" class="gema-input" type="text" placeholder="Ej: Produccion serie Sinapsis 2027" />
        <span v-if="errores.nombre" class="gema-error-text">{{ errores.nombre }}</span>
      </div>

      <div class="gema-grid-2">
        <div class="gema-field">
          <label class="gema-label">Inicio *</label>
          <input v-model="formPlan.fecha_inicio" class="gema-input" type="date" />
        </div>

        <div class="gema-field">
          <label class="gema-label">Meta fecha fin</label>
          <input v-model="formPlan.meta_fecha_fin" class="gema-input" type="date" />
          <span class="gema-faint gema-plan-pista">
            Fecha objetivo, para comparar contra lo que de verdad calcule el plan.
          </span>
        </div>
      </div>

      <p class="gema-faint gema-plan-pista">
        El resto — cuantos ciclos, la productividad (plan real y plan
        motivador), si los libros arrancan en paralelo, y cuales libros
        entran — se termina de definir despues, en "Configurar el plan".
      </p>

      <label class="gema-row">
        <input v-model="formPlan.incluye_fines_semana" type="checkbox" />
        <span>Contar sabados y domingos como dias de trabajo</span>
      </label>

      <div class="gema-field">
        <label class="gema-label">Observaciones</label>
        <textarea v-model.trim="formPlan.observaciones" class="gema-textarea" rows="2"></textarea>
      </div>

      <template #pie>
        <button class="gema-btn" type="button" @click="panelPlan = false">Cancelar</button>
        <button class="gema-btn is-primary" type="button" :disabled="guardando" @click="guardarPlan">
          {{ guardando ? 'Creando...' : 'Crear plan' }}
        </button>
      </template>
    </gema-panel>

    <!-- ===================== PANEL: CONFIGURAR EL PLAN ===================== -->
    <gema-configurar-plan
      :abierto="panelGenerar"
      :plan-id="planActivo ? planActivo.plan_id : null"
      :plan="planActivo"
      :proceso="procesoDelPlan"
      :libros="opciones.libros"
      :tareas-actuales="tareas"
      :tareas-existentes="tareas.length"
      @cerrar="panelGenerar = false"
      @configurado="alConfigurar"
    />

    <!-- ===================== PANEL: EQUIPO POR AREA ===================== -->
    <gema-panel :abierto="panelAsignar" titulo="Equipo por area" modo="modal" tamano="lg" @cerrar="panelAsignar = false">
      <p class="gema-alert">
        El equipo se asigna una vez por area — aplica automaticamente a todos
        los libros de esa area, en el orden en que el plan los procesa. Con 2
        responsables, el sistema reparte las paginas de cada dia entre los 2
        (el primero es R1/D1, el segundo R2/D2, y asi con un 3ro o mas). Si el
        area ya tiene paginas registradas, su equipo queda bloqueado para no
        perder ese registro.
      </p>

      <p v-if="!areasParaEquipos.length" class="gema-faint">Este plan todavia no tiene libros.</p>

      <div v-for="grupo in areasParaEquipos" :key="grupo.area" class="gema-plan-equipo-area">
        <div class="gema-plan-equipo-area-titulo">{{ grupo.area }}</div>

        <div v-for="depto in grupo.deptos" :key="depto.area_responsable" class="gema-plan-equipo-depto">
          <div class="gema-plan-equipo-depto-head">
            <span class="gema-chip" :class="depto.area_responsable === 'redaccion' ? 'is-accent' : ''">
              {{ depto.area_etiqueta }}
            </span>
            <span
              v-if="depto.bloqueado"
              class="gema-faint"
              title="Ya hay paginas registradas con este equipo: no se puede cambiar sin perder ese registro."
            >
              Bloqueado — ya hay registro
            </span>
          </div>

          <ol class="gema-plan-equipo-lista">
            <li v-for="(r, i) in depto.responsables" :key="r.idusuario" class="gema-plan-equipo-integrante">
              <span class="gema-plan-equipo-orden">{{ prefijoLinea(depto) + (i + 1) }}</span>
              <span class="gema-plan-equipo-nombre">{{ r.nombre_completo }}</span>
              <div class="gema-row gema-plan-equipo-acciones">
                <button
                  class="gema-btn is-sm is-icon is-quiet"
                  type="button"
                  title="Subir"
                  :disabled="depto.bloqueado || i === 0 || guardandoEquipo === claveEquipo(depto)"
                  @click="moverEnEquipo(depto, r.idusuario, -1)"
                >↑</button>
                <button
                  class="gema-btn is-sm is-icon is-quiet"
                  type="button"
                  title="Bajar"
                  :disabled="depto.bloqueado || i === depto.responsables.length - 1 || guardandoEquipo === claveEquipo(depto)"
                  @click="moverEnEquipo(depto, r.idusuario, 1)"
                >↓</button>
                <button
                  class="gema-btn is-sm is-icon is-danger"
                  type="button"
                  title="Quitar del equipo"
                  :disabled="depto.bloqueado || guardandoEquipo === claveEquipo(depto)"
                  @click="quitarDelEquipo(depto, r.idusuario)"
                >✕</button>
              </div>
            </li>
            <li v-if="!depto.responsables.length" class="gema-faint">Sin nadie asignado todavia.</li>
          </ol>

          <div v-if="!depto.bloqueado" class="gema-plan-equipo-agregar">
            <button
              v-if="agregarAbierto !== claveEquipo(depto)"
              class="gema-btn is-sm is-quiet"
              type="button"
              :disabled="guardandoEquipo === claveEquipo(depto)"
              @click="abrirAgregarEquipo(depto)"
            >+ Agregar al equipo...</button>

            <div v-else class="gema-plan-equipo-buscar">
              <div class="gema-search">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" />
                </svg>
                <input v-model="agregarBusqueda" class="gema-input" type="text" placeholder="Buscar por nombre..." />
              </div>

              <div class="gema-plan-equipo-candidatos">
                <button
                  v-for="p in candidatosFiltrados(depto)"
                  :key="p.idusuario"
                  class="gema-plan-equipo-candidato"
                  type="button"
                  @click="agregarAlEquipo(depto, p.idusuario); agregarAbierto = null"
                >{{ p.nombre_completo }}</button>
                <p v-if="!candidatosFiltrados(depto).length" class="gema-faint">Nadie coincide.</p>
              </div>

              <button class="gema-btn is-sm is-quiet" type="button" @click="agregarAbierto = null">Cerrar</button>
            </div>
          </div>
        </div>
      </div>

      <template #pie>
        <button class="gema-btn is-primary" type="button" @click="panelAsignar = false">Listo</button>
      </template>
    </gema-panel>

    <!-- ===================== PANEL: TAREA ===================== -->
    <gema-panel
      :abierto="!!tareaSel"
      :titulo="tareaSel ? tareaSel.etapa + ' — ' + tareaSel.etapa_nombre : ''"
      :subtitulo="tareaSel ? (tareaSel.libro + (tareaSel.tramo_actual ? ' · va en ' + tareaSel.tramo_actual : '')) : ''"
      ancho
      @cerrar="tareaSel = null"
    >
      <template v-if="tareaSel">
        <template v-if="!editandoTarea">
          <dl class="gema-kv">
            <dt>Area</dt><dd>{{ tareaSel.area }} · ciclo {{ tareaSel.ciclo }}</dd>
            <dt>Responsable(s)</dt>
            <dd>
              {{ equipoParaClave(tareaSel.materia, tareaSel.area).length
                ? equipoParaClave(tareaSel.materia, tareaSel.area).map((r) => r.nombre_completo).join(', ')
                : 'Sin asignar' }}
            </dd>
            <dt>Personas</dt><dd class="gema-num">{{ tareaSel.personas_asignadas || '—' }}</dd>
            <dt>Ventana</dt>
            <dd class="gema-num">
              {{ fecha(tareaSel.fecha_inicio) }} — {{ fecha(tareaSel.fecha_fin) }} ({{ tareaSel.dias_plan }} dias)
              <span v-if="tareaSel.fecha_fin_original && tareaSel.fecha_fin_original !== tareaSel.fecha_fin" class="gema-faint gema-plan-original">
                plan original: {{ fecha(tareaSel.fecha_fin_original) }}
              </span>
              <span v-if="tareaSel.fecha_fin_colaborador && tareaSel.fecha_fin_colaborador !== tareaSel.fecha_fin" class="gema-faint gema-plan-original">
                fecha que ve el colaborador: {{ fecha(tareaSel.fecha_fin_colaborador) }}
              </span>
            </dd>
            <dt>Plan</dt><dd class="gema-num">{{ num(tareaSel.paginas_plan) }} paginas</dd>
            <dt>A la fecha</dt><dd class="gema-num">{{ num(tareaSel.paginas_plan_dtd) }} paginas</dd>
            <dt>Real</dt>
            <dd class="gema-num" :class="'gema-sem-' + tareaSel.semaforo">
              {{ num(tareaSel.paginas_real) }} paginas
              <template v-if="tareaSel.cumplimiento_dtd !== null">({{ tareaSel.cumplimiento_dtd }}%)</template>
            </dd>
            <dt>Horas hombre</dt><dd class="gema-num">{{ tareaSel.horas_hombre_plan === null ? '—' : num(tareaSel.horas_hombre_plan) }}</dd>
            <dt>Estado</dt><dd>{{ tareaSel.estado }}</dd>
          </dl>

          <button v-if="puedeEditar" class="gema-btn is-sm" type="button" @click="abrirEdicionTarea">
            Editar fechas / paginas / personas
          </button>
        </template>

        <template v-else>
          <div class="gema-grid-2">
            <div class="gema-field">
              <label class="gema-label">Inicio</label>
              <input v-model="formTarea.fecha_inicio" class="gema-input" type="date" />
            </div>
            <div class="gema-field">
              <label class="gema-label">Fin</label>
              <input v-model="formTarea.fecha_fin" class="gema-input" type="date" />
            </div>
          </div>
          <div class="gema-grid-2">
            <div class="gema-field">
              <label class="gema-label">Paginas</label>
              <input v-model.number="formTarea.paginas_plan" class="gema-input" type="number" min="0" step="1" />
            </div>
            <div class="gema-field">
              <label class="gema-label">Personas</label>
              <input v-model.number="formTarea.personas_asignadas" class="gema-input" type="number" min="1" step="1" />
              <span class="gema-faint gema-plan-pista">
                Cuantos responsables reales trabajan este libro en paralelo —
                el dia se reparte entre ellos (ej. 3 personas a 10 pag/dia c/u
                = 30 pag/dia entre las 3). Cambiar esto aqui no reordena las
                fechas ya generadas; para eso, regenere el plan.
              </span>
            </div>
          </div>
          <div class="gema-row">
            <button class="gema-btn is-sm" type="button" @click="editandoTarea = false">Cancelar</button>
            <button class="gema-btn is-sm is-primary" type="button" :disabled="guardando" @click="guardarTarea">
              {{ guardando ? 'Guardando...' : 'Guardar' }}
            </button>
          </div>
        </template>

        <template v-if="!editandoTarea && desglose.length">
          <span class="gema-eyebrow gema-plan-eyebrow">Avance planificado, dia a dia</span>
          <p class="gema-faint gema-plan-pista">
            Como se reparten las {{ num(tareaSel.paginas_plan) }} paginas del
            libro en los dias de esta etapa, al ritmo configurado.
            <template v-if="desglose.length > 1">
              Con {{ desglose.length }} responsables, cada dia se reparte entre
              los {{ desglose.length }} por igual — cada fila es de una persona.
            </template>
          </p>
          <div class="gema-table-wrap gema-table-scroll gema-plan-desglose">
            <table class="gema-table">
              <thead>
                <tr>
                  <th v-if="desglose.length > 1" style="width: 130px">Responsable</th>
                  <th v-for="d in desglose[0].dias" :key="d.fecha" class="is-num" style="width: 74px">
                    {{ fecha(d.fecha) }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="linea in desglose" :key="linea.idusuario || 'unica'">
                  <td v-if="desglose.length > 1" class="is-wrap">{{ nombrePersona(linea.idusuario) }}</td>
                  <td v-for="d in linea.dias" :key="d.fecha" class="is-num gema-faint">
                    <template v-if="d.paginas">
                      <span class="gema-plan-desglose-rango">{{ d.desde }}–{{ d.hasta }}</span>
                      <span class="gema-plan-desglose-cant">{{ d.paginas }}</span>
                    </template>
                    <span v-else>—</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>

        <p v-if="tareaSel.justificada && tareaSel.justificacion" class="gema-alert is-warn">
          <strong>Retraso justificado</strong> — {{ tareaSel.justificacion.motivo }}:
          {{ tareaSel.justificacion.comentario }}
        </p>

        <span class="gema-eyebrow gema-plan-eyebrow">Dia no trabajado</span>
        <p class="gema-faint gema-plan-pista">
          Si un dia se perdio (enfermedad, otra actividad), regístrelo aqui: el fin de
          ESTA tarea se corre esos dias, sin tocar las demas.
        </p>
        <div class="gema-grid-2">
          <div class="gema-field">
            <label class="gema-label">Fecha</label>
            <input v-model="formDiaPerdido.fecha" class="gema-input" type="date" />
          </div>
          <div class="gema-field">
            <label class="gema-label">Dias que se pierden</label>
            <input v-model.number="formDiaPerdido.dias_extendidos" class="gema-input" type="number" min="0.5" step="0.5" />
          </div>
        </div>
        <div class="gema-field">
          <label class="gema-label">Motivo</label>
          <select v-model.number="formDiaPerdido.motivo_id" class="gema-select">
            <option :value="null">Sin motivo especifico</option>
            <option v-for="m in opciones.motivos" :key="m.motivo_id" :value="m.motivo_id">{{ m.nombre }}</option>
          </select>
        </div>
        <div class="gema-field">
          <label class="gema-label">Comentario</label>
          <input v-model.trim="formDiaPerdido.comentario" class="gema-input" type="text" maxlength="500" />
        </div>
        <div class="gema-row">
          <button class="gema-btn is-sm" type="button" :disabled="guardandoAjuste" @click="registrarDiaPerdido">
            {{ guardandoAjuste ? 'Registrando...' : 'Registrar dia no trabajado' }}
          </button>
        </div>

        <div v-if="ajustes.length">
          <span class="gema-eyebrow gema-plan-eyebrow">Dias perdidos registrados</span>
          <div class="gema-table-wrap gema-plan-avances">
            <table class="gema-table">
              <thead>
                <tr><th>Fecha</th><th>Motivo</th><th class="is-num" style="width: 60px">Dias</th><th>Comentario</th></tr>
              </thead>
              <tbody>
                <tr v-for="a in ajustes" :key="a.ajuste_id">
                  <td class="gema-num">{{ fecha(a.fecha) }}</td>
                  <td class="gema-faint">{{ a.motivo ? a.motivo.nombre : '—' }}</td>
                  <td class="is-num">{{ num(a.dias_extendidos) }}</td>
                  <td class="is-wrap gema-faint">{{ a.comentario || '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div v-if="avances.length">
          <span class="gema-eyebrow gema-plan-eyebrow">Avance dia por dia</span>
          <div class="gema-table-wrap gema-plan-avances">
            <table class="gema-table">
              <thead>
                <tr><th>Fecha</th><th>Quien</th><th class="is-num" style="width: 80px">Paginas</th><th class="is-num" style="width: 70px">Horas</th></tr>
              </thead>
              <tbody>
                <tr v-for="a in avances" :key="a.plan_avance_id">
                  <td class="gema-num">{{ fecha(a.fecha) }}</td>
                  <td class="gema-faint">{{ a.usuario ? a.usuario.nombres : '—' }}</td>
                  <td class="is-num">{{ num(a.paginas) }}</td>
                  <td class="is-num">{{ a.horas === null ? '—' : num(a.horas) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <p v-else class="gema-faint">Todavia no hay avance registrado en esta tarea.</p>
      </template>

      <template #pie>
        <button class="gema-btn" type="button" @click="tareaSel = null">Cerrar</button>
      </template>
    </gema-panel>

    <!-- Continuidad del proceso: en que paso va y cual sigue -->
    <gema-siguiente seccion="plan_produccion" />
  </div>
</template>

<script>
import api from '@/services/gema/gemaApi'
import sesion from '@/services/gema/gemaSesion'
import GemaTabla from './componentes/GemaTabla.vue'
import GemaPanel from './componentes/GemaPanel.vue'
import GemaSiguiente from './componentes/GemaSiguiente.vue'
import GemaConfigurarPlan from './componentes/GemaConfigurarPlan.vue'
import { hoyISO, sumarDias, diaSemana } from '@/services/gema/fechas'

// Estado visual (calculado en el backend, ver GemaPlan::getEstadoVisualAttribute):
// creado = nada asignado todavia, en_marcha = ya hay equipo trabajando,
// finalizado = todas las tareas al 100% o el plan se cerro a mano.
const ESTADOS = {
  creado:     'is-gris',
  en_marcha:  'is-ambar',
  finalizado: 'is-verde'
}

const ETIQUETAS_ESTADO = {
  creado:     'Creado',
  en_marcha:  'En marcha',
  finalizado: 'Finalizado'
}

export default {
  name: 'GemaPlanProduccion',

  components: { GemaTabla, GemaPanel, GemaSiguiente, GemaConfigurarPlan },

  data () {
    return {
      cargando: true,
      cargandoGantt: false,
      guardando: false,
      planes: [],
      planActivo: null,
      tareas: [],
      resumen: null,
      carga: [],
      opciones: { procesos: [], libros: [], personas: [], motivos: [], mi_alcance_tdp: null },
      fechaCorte: hoyISO(),
      libroSeleccionado: null,
      filtroAreaGantt: '',
      matricesDelLibro: [],
      cargandoMatriz: false,
      // Un colaborador raso arranca (y se queda) en el plan motivador — el
      // backend lo fuerza igual aunque se le mande "real" por la URL.
      vistaPlan: (sesion.state.usuario && sesion.state.usuario.perfil && sesion.state.usuario.perfil.codigo === 'colaborador')
        ? 'colaborador'
        : 'real',
      panelPlan: false,
      panelGenerar: false,
      panelAsignar: false,
      equiposArea: [],
      guardandoEquipo: null,
      agregarAbierto: null,
      agregarBusqueda: '',
      tareaSel: null,
      avances: [],
      ajustes: [],
      desglose: [],
      editandoTarea: false,
      formTarea: {},
      formDiaPerdido: this.diaPerdidoVacio(),
      guardandoAjuste: false,
      formPlan: this.planVacio(),
      errores: {},
      columnasPlanes: [
        { clave: 'nombre', titulo: 'Plan' },
        { clave: 'fecha_inicio', titulo: 'Inicio', ancho: '104px' },
        { clave: 'fecha_fin', titulo: 'Fin previsto', ancho: '110px' },
        { clave: 'tareas_count', titulo: 'Tareas', numerica: true, ancho: '76px' },
        { clave: 'estado', titulo: 'Estado', ancho: '100px' },
        { clave: 'acciones', titulo: 'Acciones', acciones: true }
      ]
    }
  },

  computed: {
    puedeCrear () { return sesion.puede('plan_produccion', 'crear') },
    puedeEditar () { return sesion.puede('plan_produccion', 'editar') },
    puedeEliminar () { return sesion.puede('plan_produccion', 'eliminar') },

    /** Un colaborador raso nunca ve el plan real, solo el motivador — el toggle ni se le muestra. */
    esColaboradorPlano () {
      const u = sesion.state.usuario
      return !!(u && u.perfil && u.perfil.codigo === 'colaborador')
    },

    /**
     * Todas las combinaciones area(materia) + departamento (redaccion/diseno)
     * que tiene el plan (segun sus tareas), agrupadas por area, cruzadas con
     * el equipo ya asignado a cada una (si alguien ya lo asigno). Una
     * combinacion sin nadie asignado todavia SI aparece (con responsables
     * vacio) para poder asignarla por primera vez.
     */
    areasParaEquipos () {
      const combos = new Map()

      this.tareas.forEach((t) => {
        const area = t.materia || 'Sin area'
        const depto = t.area
        if (!depto) return

        const clave = area + '|' + depto
        if (!combos.has(clave)) {
          combos.set(clave, { area, area_responsable: depto, area_etiqueta: t.area_etiqueta || depto, responsables: [], bloqueado: false })
        }
      })

      this.equiposArea.forEach((e) => {
        combos.set(e.area + '|' + e.area_responsable, e)
      })

      const porArea = new Map()
      Array.from(combos.values()).forEach((c) => {
        if (!porArea.has(c.area)) porArea.set(c.area, [])
        porArea.get(c.area).push(c)
      })

      return Array.from(porArea.entries())
        .map(([area, deptos]) => ({ area, deptos: deptos.sort((a, b) => a.area_responsable.localeCompare(b.area_responsable)) }))
        .sort((a, b) => a.area.localeCompare(b.area))
    },

    librosDelPlan () {
      return new Set(this.tareas.map((t) => t.libro_id)).size
    },

    /** Libros unicos del plan, para el selector de la matriz dia a dia. */
    librosDelPlanOpciones () {
      const vistos = new Map()

      this.tareas.forEach((t) => {
        if (!vistos.has(t.libro_id)) vistos.set(t.libro_id, { libro_id: t.libro_id, nombre: t.libro })
      })

      return Array.from(vistos.values()).sort((a, b) => a.nombre.localeCompare(b.nombre))
    },

    /**
     * Los libros del plan agrupados por area (Lengua, Matematicas...), cada
     * uno con sus ciclos resumidos (rango de fechas, semaforo, responsables)
     * para pintar la linea de tiempo tipo Gantt del Excel de referencia.
     */
    librosPorArea () {
      const porLibro = new Map()

      this.tareas.forEach((t) => {
        if (!porLibro.has(t.libro_id)) {
          porLibro.set(t.libro_id, {
            libro_id: t.libro_id,
            nombre: t.libro,
            area: t.materia,
            ciclos: new Map(),
            responsables: new Map()
          })
        }

        const libro = porLibro.get(t.libro_id)

        if (!libro.ciclos.has(t.ciclo)) {
          libro.ciclos.set(t.ciclo, {
            ciclo: t.ciclo,
            fecha_inicio: t.fecha_inicio,
            fecha_fin: t.fecha_fin,
            paginas_plan: 0,
            paginas_real: 0,
            semaforo: t.semaforo,
            responsables: new Map()
          })
        }

        const c = libro.ciclos.get(t.ciclo)
        if (t.fecha_inicio < c.fecha_inicio) c.fecha_inicio = t.fecha_inicio
        if (t.fecha_fin > c.fecha_fin) c.fecha_fin = t.fecha_fin
        c.paginas_plan += t.paginas_plan
        c.paginas_real += t.paginas_real
        c.semaforo = this.peorSemaforo(c.semaforo, t.semaforo)

        // El equipo ya no es por tarea: es el equipo de esta area+departamento
        // completo (ver "Equipo por area"), el mismo para todos los ciclos.
        this.equipoParaClave(t.materia, t.area).forEach((r) => {
          c.responsables.set(r.idusuario, r.nombre_completo)
          libro.responsables.set(r.idusuario, r.nombre_completo)
        })
      })

      const grupos = new Map()

      porLibro.forEach((libro) => {
        const ciclos = Array.from(libro.ciclos.values())
          .map((c) => ({ ...c, responsables: Array.from(c.responsables.values()) }))
          .sort((a, b) => a.fecha_inicio.localeCompare(b.fecha_inicio))

        const paginasPlan = ciclos.reduce((s, c) => s + c.paginas_plan, 0)
        const paginasReal = ciclos.reduce((s, c) => s + c.paginas_real, 0)

        const item = {
          libro_id: libro.libro_id,
          nombre: libro.nombre,
          area: libro.area,
          ciclos,
          // El inicio real del libro (su primer ciclo) — para ordenar la
          // lista por cuando arranca cada uno, no por nombre. Con nombre,
          // "Lengua 10mo año" quedaba ANTES que "Lengua 2do año" (por texto,
          // "1" es menor que "2"), y encima no mostraba quien arranca primero.
          fecha_inicio: ciclos.length ? ciclos[0].fecha_inicio : null,
          responsables: Array.from(libro.responsables.values()),
          avance_pct: paginasPlan > 0 ? Math.round((paginasReal / paginasPlan) * 100) : 0
        }

        const clave = libro.area || 'Sin area'
        if (!grupos.has(clave)) grupos.set(clave, [])
        grupos.get(clave).push(item)
      })

      return Array.from(grupos.entries())
        .map(([area, libros]) => ({
          area: area === 'Sin area' ? null : area,
          libros: libros.sort((a, b) => {
            if (a.fecha_inicio && b.fecha_inicio && a.fecha_inicio !== b.fecha_inicio) {
              return a.fecha_inicio.localeCompare(b.fecha_inicio)
            }
            return a.nombre.localeCompare(b.nombre)
          })
        }))
        .sort((a, b) => (a.area || '').localeCompare(b.area || ''))
    },

    /** Areas presentes en el plan, para el filtro de encima del Gantt. */
    areasGantt () {
      return this.librosPorArea.map((g) => g.area || 'Sin area')
    },

    /**
     * "Carga por colaborador" agrupada por area (Lengua, Matematica...) —
     * el backend ya la entrega ordenada por area/departamento/nombre, asi
     * que aqui solo se agrupan filas consecutivas, sin volver a ordenar.
     */
    cargaPorArea () {
      const grupos = []
      let actual = null

      this.carga.forEach((c) => {
        const area = c.area || 'Sin area'
        if (!actual || actual.area !== area) {
          actual = { area, filas: [] }
          grupos.push(actual)
        }
        actual.filas.push(c)
      })

      return grupos
    },

    /** `librosPorArea`, restringido al area elegida en el filtro (todas si no hay ninguna elegida). */
    librosPorAreaFiltrado () {
      if (!this.filtroAreaGantt) return this.librosPorArea
      return this.librosPorArea.filter((g) => (g.area || 'Sin area') === this.filtroAreaGantt)
    },

    /** Fecha minima/maxima de todo el plan, para saber cuantas columnas de dia hacen falta. */
    rangoPlanTotal () {
      if (!this.tareas.length) return null

      let desde = this.tareas[0].fecha_inicio
      let hasta = this.tareas[0].fecha_fin

      this.tareas.forEach((t) => {
        if (t.fecha_inicio < desde) desde = t.fecha_inicio
        if (t.fecha_fin > hasta) hasta = t.fecha_fin
      })

      return { desde, hasta }
    },

    /**
     * Una columna por cada dia laborable del plan completo (salta fin de
     * semana salvo que el plan los cuente) — el calendario del Excel de
     * referencia, dia por dia, no marcas repartidas.
     */
    diasDelPlan () {
      if (!this.rangoPlanTotal) return []

      const incluyeFinDeSemana = !!(this.planActivo && this.planActivo.incluye_fines_semana)
      let cursor = sumarDias(this.rangoPlanTotal.desde, 0)
      const hasta = sumarDias(this.rangoPlanTotal.hasta, 0)
      const dias = []

      while (cursor && cursor <= hasta) {
        const dia = diaSemana(cursor)
        if (incluyeFinDeSemana || (dia !== 0 && dia !== 6)) {
          dias.push(cursor)
        }
        cursor = sumarDias(cursor, 1)
      }

      return dias
    },

    /**
     * Detalle del libro abierto, una fila por cada linea/responsable de cada
     * una de sus etapas — "Red L1/L2/L3" del Excel, pero en la misma tabla de
     * arriba (nada de tarjetas sueltas por etapa: eso era el desperdicio de
     * espacio que se estaba viendo).
     */
    filasDetalleLibro () {
      const filas = []

      this.matricesDelLibro.forEach((m) => {
        m.lineas.forEach((linea, i) => {
          const porDia = {}

          ;(linea.dias || []).forEach((d) => {
            if (d.paginas > 0) porDia[d.fecha] = { rango: `${d.desde}-${d.hasta}`, unidad: d.unidad || '' }
          })

          filas.push({
            clave: m.tarea.plan_tarea_id + '-' + (linea.idusuario != null ? linea.idusuario : i),
            tarea: m.tarea,
            etapa: m.tarea.etapa,
            area: m.tarea.area,
            ciclo: m.tarea.ciclo,
            nombre: linea.idusuario != null ? this.nombrePersona(linea.idusuario) : ('Linea ' + (i + 1)),
            porDia
          })
        })
      })

      return filas
    },

    metaPlanIncumplida () {
      if (!this.planActivo || !this.planActivo.meta_fecha_fin || !this.planActivo.fecha_fin) return false
      return String(this.planActivo.fecha_fin).slice(0, 10) > String(this.planActivo.meta_fecha_fin).slice(0, 10)
    },

    procesoDelPlan () {
      if (!this.planActivo) return null
      return this.opciones.procesos.find((p) => p.proceso_id === this.planActivo.proceso_id) || null
    },

  },

  created () {
    this.cargar()
  },

  methods: {
    planVacio () {
      return {
        nombre: '',
        fecha_inicio: hoyISO(),
        meta_fecha_fin: '',
        incluye_fines_semana: false,
        observaciones: ''
      }
    },

    num (v) {
      return (Number(v) || 0).toLocaleString('es-EC', { maximumFractionDigits: 2 })
    },

    fecha (v) {
      if (!v) return '—'

      return String(v).slice(0, 10).split('-').reverse().join('/')
    },

    nombrePersona (idusuario) {
      const persona = this.opciones.personas.find((p) => p.idusuario === idusuario)

      return persona ? persona.nombre_completo : '—'
    },

    /** Version corta del tramo (Iniciales/Unidad N/Cierre) para que quepa en la celda del dia. */
    abreviarUnidad (texto) {
      return texto
        .split(' → ')
        .map((t) => t.replace('Unidad ', 'U').replace('Iniciales', 'Ini'))
        .join('→')
    },

    claseEstado (estado) {
      return ESTADOS[estado] || ''
    },

    etiquetaEstado (estado) {
      return ETIQUETAS_ESTADO[estado] || estado
    },

    /**
     * Personas candidatas para una etapa. Se filtra por la unidad que ejecuta esa
     * area (Redaccion tdp 6, Diseno tdp 7); si no hay nadie con esa unidad se
     * ofrecen todas, para no bloquear la asignacion.
     */
    personasPara (area) {
      const proceso = this.opciones.procesos.find((p) => this.planActivo && p.proceso_id === this.planActivo.proceso_id)
      const etapa = proceso ? (proceso.etapas || []).find((e) => e.area_responsable === area) : null
      const tdp = etapa ? etapa.tdp_id : null

      if (!tdp) return this.opciones.personas

      const delArea = this.opciones.personas.filter((p) => p.tdp_id === tdp)

      return delArea.length ? delArea : this.opciones.personas
    },

    /** El equipo (de "Equipo por area") de una materia+departamento — para pintar los responsables del libro/ciclo. */
    equipoParaClave (materia, deptoArea) {
      const grupo = this.equiposArea.find((e) => e.area === materia && e.area_responsable === deptoArea)
      return grupo ? grupo.responsables : []
    },

    async cargar () {
      this.cargando = true

      try {
        const [planes, opciones] = await Promise.all([
          api.get('planes'),
          api.get('planes/opciones')
        ])

        this.planes = planes.data
        this.opciones = opciones.data
      } catch (e) {
        this.$vs.notify({ title: 'Error', text: e.message, color: 'danger' })
      } finally {
        this.cargando = false
      }
    },

    // ------------------------------------------------------------------ plan
    nuevoPlan () {
      this.formPlan = this.planVacio()
      this.errores = {}
      this.panelPlan = true
    },

    async guardarPlan () {
      this.guardando = true
      this.errores = {}

      try {
        const r = await api.post('planes', this.formPlan)
        this.panelPlan = false
        this.$vs.notify({ title: 'Listo', text: r.message, color: 'success' })
        await this.cargar()
        this.abrirPlan(r.data)
      } catch (e) {
        if (e.errores) {
          const errores = {}
          Object.keys(e.errores).forEach((c) => { errores[c] = e.errores[c][0] })
          this.errores = errores
        }
        this.$vs.notify({ title: 'No se pudo crear', text: e.message, color: 'danger' })
      } finally {
        this.guardando = false
      }
    },

    eliminarPlan (plan) {
      this.$vs.dialog({
        type: 'confirm',
        color: 'danger',
        title: 'Eliminar plan',
        text: `Se eliminara "${plan.nombre}" con todas sus tareas.`,
        acceptText: 'Eliminar',
        cancelText: 'Cancelar',
        accept: async () => {
          try {
            const r = await api.del(`planes/${plan.plan_id}`)
            this.$vs.notify({ title: 'Listo', text: r.message, color: 'success' })
            this.cargar()
          } catch (e) {
            this.$vs.notify({ title: 'No se elimino', text: e.message, color: 'danger' })
          }
        }
      })
    },

    abrirPlan (plan) {
      this.planActivo = plan
      this.tareaSel = null
      this.cargarGantt()
    },

    cerrarPlan () {
      this.planActivo = null
      this.tareas = []
      this.resumen = null
      this.carga = []
      this.equiposArea = []
      this.cargar()
    },

    async cargarEquiposArea () {
      if (!this.planActivo) { this.equiposArea = []; return }

      try {
        const r = await api.get(`planes/${this.planActivo.plan_id}/equipos-area`)
        this.equiposArea = r.data
      } catch (e) {
        this.$vs.notify({ title: 'Error', text: e.message, color: 'danger' })
      }
    },

    async cargarGantt () {
      if (!this.planActivo) return

      this.cargandoGantt = true

      try {
        const [r] = await Promise.all([
          api.get(`planes/${this.planActivo.plan_id}/gantt`, {
            fecha: this.fechaCorte,
            vista: this.vistaPlan
          }),
          this.cargarEquiposArea()
        ])

        this.tareas = r.data.tareas
        this.resumen = r.data.resumen
        this.carga = r.data.carga
        this.planActivo = r.data.plan

        // Si el libro elegido ya no esta en el plan, se cierra.
        if (this.libroSeleccionado && !this.tareas.some((t) => t.libro_id === this.libroSeleccionado)) {
          this.libroSeleccionado = null
        }

        // El primer libro a producir se abre solo: el reparto de paginas por
        // responsable es justo lo que se quiere ver de entrada, no algo que
        // haya que descubrir haciendo clic.
        if (!this.libroSeleccionado && this.librosPorArea.length && this.librosPorArea[0].libros.length) {
          this.libroSeleccionado = this.librosPorArea[0].libros[0].libro_id
        }

        await this.cargarMatrizLibro()
      } catch (e) {
        this.$vs.notify({ title: 'Error', text: e.message, color: 'danger' })
      } finally {
        this.cargandoGantt = false
      }
    },

    /** Clic en una fila de libro: abre su detalle, o lo cierra si ya estaba abierto. */
    seleccionarLibro (libroId) {
      this.libroSeleccionado = this.libroSeleccionado === libroId ? null : libroId
      this.cargarMatrizLibro()
    },

    fechaCorta (d) {
      const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
      const [, mes, dia] = String(d).split('-')

      return `${dia}-${meses[Number(mes) - 1]}`
    },

    /** El ciclo de este libro que cubre ese dia especifico (o null si ninguno). */
    cicloDelDia (libro, dia) {
      return libro.ciclos.find((c) => dia >= c.fecha_inicio && dia <= c.fecha_fin) || null
    },

    colorCicloDelDia (libro, dia) {
      const c = this.cicloDelDia(libro, dia)
      return c ? this.colorCiclo(c.ciclo) : 'transparent'
    },

    tituloCeldaGantt (libro, dia) {
      const c = this.cicloDelDia(libro, dia)
      if (!c) return ''

      return `Ciclo ${c.ciclo} · ${this.fecha(dia)} · ${c.responsables.length ? c.responsables.join(', ') : 'Sin asignar'}`
    },

    colorCiclo (ciclo) {
      const num = String(ciclo || '').replace(/[^0-9]/g, '')
      return `var(--gema-ciclo-${num === '1' || num === '2' || num === '3' ? num : 'x'})`
    },

    /** Version suave (fondo claro) para las celdas de detalle, donde va texto encima. */
    colorCicloSuave (ciclo) {
      const num = String(ciclo || '').replace(/[^0-9]/g, '')
      return `var(--gema-ciclo-${num === '1' || num === '2' || num === '3' ? num : 'x'}-soft)`
    },

    /** El semaforo mas urgente entre dos: rojo > ambar > verde > gris. */
    peorSemaforo (a, b) {
      const orden = { rojo: 3, ambar: 2, verde: 1, gris: 0 }
      return (orden[b] || 0) > (orden[a] || 0) ? b : a
    },

    /** Reparto dia a dia por linea del libro elegido: una llamada por etapa que tenga. */
    async cargarMatrizLibro () {
      if (!this.libroSeleccionado) {
        this.matricesDelLibro = []
        this.cargandoMatriz = false
        return
      }

      // Primero TODO redaccion, despues TODO diseno (y cualquier paso extra
      // al final) — no por fecha: aunque diseno arranque a mitad de un ciclo
      // de redaccion, mezclar los departamentos por fecha hacia el jefe
      // dificil de leer "el flujo completo de redaccion" de un vistazo.
      // Dentro de cada departamento, por ciclo (C1, C2, C3...).
      const ordenDepto = (area) => (area === 'redaccion' ? 0 : (area === 'diseno' ? 1 : 2))
      const numeroCiclo = (ciclo) => parseInt(String(ciclo).replace(/\D/g, ''), 10) || 0

      const tareasLibro = this.tareas
        .filter((t) => t.libro_id === this.libroSeleccionado)
        .slice()
        .sort((a, b) => {
          const depto = ordenDepto(a.area) - ordenDepto(b.area)
          if (depto !== 0) return depto

          const ciclo = numeroCiclo(a.ciclo) - numeroCiclo(b.ciclo)
          if (ciclo !== 0) return ciclo

          return a.fecha_inicio.localeCompare(b.fecha_inicio)
        })

      this.cargandoMatriz = true

      try {
        const resultados = await Promise.all(
          tareasLibro.map((t) => api.get(`planes/tareas/${t.plan_tarea_id}/desglose`, { vista: this.vistaPlan }).then((r) => ({ tarea: t, lineas: r.data })))
        )
        this.matricesDelLibro = resultados.filter((m) => m.lineas && m.lineas.length)
      } catch (e) {
        this.$vs.notify({ title: 'No se pudo calcular el reparto', text: e.message, color: 'danger' })
      } finally {
        this.cargandoMatriz = false
      }
    },

    cambiarVista (vista) {
      this.vistaPlan = vista
      this.cargarGantt()
    },

    async cambiarEstado (estado) {
      try {
        const r = await api.post(`planes/${this.planActivo.plan_id}/estado`, { estado })
        this.$vs.notify({ title: 'Listo', text: r.message, color: 'success' })
        this.cargarGantt()
      } catch (e) {
        this.$vs.notify({ title: 'No se pudo cambiar', text: e.message, color: 'danger' })
      }
    },

    // -------------------------------------------------------------- generar
    /** El componente de configuracion ya hizo todo (libros, calendario, generar). */
    async alConfigurar () {
      this.panelGenerar = false
      await this.cargarGantt()
    },

    // -------------------------------------------------------------- equipo por area
    abrirEquipoArea () {
      this.agregarAbierto = null
      this.agregarBusqueda = ''
      this.panelAsignar = true
    },

    claveEquipo (grupo) {
      return grupo.area + '|' + grupo.area_responsable
    },

    /** R para redaccion, D para diseno, o la inicial del nombre del paso extra (ej. "Control de Calidad" -> C). */
    prefijoLinea (depto) {
      if (depto.area_responsable === 'redaccion') return 'R'
      if (depto.area_responsable === 'diseno') return 'D'

      const etiqueta = (depto.area_etiqueta || depto.area_responsable || 'L').trim()
      return (etiqueta.charAt(0) || 'L').toUpperCase()
    },

    /** El equipo completo de esa area+departamento, menos quienes ya estan dentro. */
    candidatosParaEquipo (grupo) {
      const yaAsignados = new Set(grupo.responsables.map((r) => r.idusuario))
      return this.personasPara(grupo.area_responsable).filter((p) => !yaAsignados.has(p.idusuario))
    },

    /** Los candidatos de esa area+departamento, filtrados por lo que se escriba en el buscador. */
    candidatosFiltrados (grupo) {
      const texto = this.agregarBusqueda.trim().toLowerCase()
      const candidatos = this.candidatosParaEquipo(grupo)

      if (!texto) return candidatos

      return candidatos.filter((p) => p.nombre_completo.toLowerCase().includes(texto))
    },

    abrirAgregarEquipo (grupo) {
      this.agregarAbierto = this.claveEquipo(grupo)
      this.agregarBusqueda = ''
    },

    /** Reemplaza el equipo completo de una area+departamento y refresca todo lo que depende de el. */
    async guardarEquipoArea (grupo, idusuarios) {
      const clave = this.claveEquipo(grupo)
      this.guardandoEquipo = clave

      try {
        await api.post(`planes/${this.planActivo.plan_id}/equipos-area`, {
          area: grupo.area,
          area_responsable: grupo.area_responsable,
          idusuarios
        })
        await this.cargarGantt()
      } catch (e) {
        this.$vs.notify({ title: 'No se pudo actualizar el equipo', text: e.message, color: 'danger' })
      } finally {
        this.guardandoEquipo = null
      }
    },

    agregarAlEquipo (grupo, idusuario) {
      const idusuarios = [...grupo.responsables.map((r) => r.idusuario), idusuario]
      this.guardarEquipoArea(grupo, idusuarios)
    },

    quitarDelEquipo (grupo, idusuario) {
      if (grupo.bloqueado) return

      const idusuarios = grupo.responsables.map((r) => r.idusuario).filter((id) => id !== idusuario)
      this.guardarEquipoArea(grupo, idusuarios)
    },

    /** Sube o baja a alguien en el orden del equipo (define si es L1/L2/L3...). */
    moverEnEquipo (grupo, idusuario, delta) {
      if (grupo.bloqueado) return

      const ids = grupo.responsables.map((r) => r.idusuario)
      const i = ids.indexOf(idusuario)
      const j = i + delta
      if (i < 0 || j < 0 || j >= ids.length) return

      const tmp = ids[i]
      ids[i] = ids[j]
      ids[j] = tmp
      this.guardarEquipoArea(grupo, ids)
    },

    // ---------------------------------------------------------------- tarea
    diaPerdidoVacio () {
      return {
        fecha: hoyISO(),
        dias_extendidos: 1,
        motivo_id: null,
        comentario: ''
      }
    },

    async abrirTarea (t) {
      this.tareaSel = t
      this.avances = []
      this.ajustes = []
      this.desglose = []
      this.editandoTarea = false
      this.formDiaPerdido = this.diaPerdidoVacio()

      try {
        const [avances, ajustes, desglose] = await Promise.all([
          api.get(`planes/tareas/${t.plan_tarea_id}/avances`),
          api.get(`planes/tareas/${t.plan_tarea_id}/ajustes`),
          api.get(`planes/tareas/${t.plan_tarea_id}/desglose`, { vista: this.vistaPlan })
        ])
        this.avances = avances.data
        this.ajustes = ajustes.data
        this.desglose = desglose.data
      } catch (e) {
        // El detalle es informativo; si falla no se bloquea el panel.
      }
    },

    abrirEdicionTarea () {
      // Los responsables no se tocan aqui, eso es de "Asignar responsables".
      this.formTarea = {
        fecha_inicio: String(this.tareaSel.fecha_inicio).slice(0, 10),
        fecha_fin: String(this.tareaSel.fecha_fin).slice(0, 10),
        paginas_plan: this.tareaSel.paginas_plan,
        personas_asignadas: this.tareaSel.personas_asignadas || 1
      }
      this.editandoTarea = true
    },

    async guardarTarea () {
      this.guardando = true

      try {
        const r = await api.put(`planes/${this.planActivo.plan_id}/tareas/${this.tareaSel.plan_tarea_id}`, this.formTarea)
        this.editandoTarea = false
        this.$vs.notify({ title: 'Listo', text: r.message, color: 'success' })
        await this.cargarGantt()
        this.tareaSel = this.tareas.find((t) => t.plan_tarea_id === this.tareaSel.plan_tarea_id) || null
      } catch (e) {
        this.$vs.notify({ title: 'No se pudo guardar', text: e.message, color: 'danger' })
      } finally {
        this.guardando = false
      }
    },

    async registrarDiaPerdido () {
      this.guardandoAjuste = true

      try {
        const r = await api.post(`planes/tareas/${this.tareaSel.plan_tarea_id}/dia-perdido`, this.formDiaPerdido)
        this.$vs.notify({ title: 'Listo', text: r.message, color: 'success', time: 6000 })
        this.formDiaPerdido = this.diaPerdidoVacio()
        await this.cargarGantt()
        this.tareaSel = this.tareas.find((t) => t.plan_tarea_id === this.tareaSel.plan_tarea_id) || null
        const aj = await api.get(`planes/tareas/${this.tareaSel.plan_tarea_id}/ajustes`)
        this.ajustes = aj.data
      } catch (e) {
        this.$vs.notify({ title: 'No se pudo registrar', text: e.message, color: 'danger' })
      } finally {
        this.guardandoAjuste = false
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.gema-plan-titulo { max-width: 320px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.gema-plan-fecha { width: 132px; }
.gema-plan-pista { font-size: var(--gema-fs-xs); line-height: 1.4; }
.gema-plan-mini { min-height: 46px; width: 100%; }
.gema-plan-carga { margin-top: var(--gema-u3); }
.gema-plan-carga-pista { margin: var(--gema-u2) var(--gema-u3) 0; font-size: var(--gema-fs-xs); line-height: 1.4; }
.gema-plan-vista-nota { margin: 0 0 var(--gema-u2); font-size: var(--gema-fs-xs); }
.gema-plan-equipo-area { padding: var(--gema-u3) 0; border-bottom: 1px solid var(--gema-border); }
.gema-plan-equipo-area:last-child { border-bottom: none; }
.gema-plan-equipo-area-titulo { font-weight: 700; margin-bottom: var(--gema-u2); }

.gema-plan-equipo-depto { margin-bottom: var(--gema-u3); padding-left: var(--gema-u3); }
.gema-plan-equipo-depto:last-child { margin-bottom: 0; }
.gema-plan-equipo-depto-head { display: flex; align-items: center; gap: var(--gema-u2); margin-bottom: var(--gema-u2); }

.gema-plan-equipo-lista { list-style: none; margin: 0 0 var(--gema-u2); padding: 0; display: flex; flex-direction: column; gap: 2px; }
.gema-plan-equipo-integrante { display: flex; align-items: center; gap: var(--gema-u2); padding: 4px 0; }
.gema-plan-equipo-orden { font-weight: 700; font-size: var(--gema-fs-xs); color: var(--gema-accent); min-width: 22px; }
.gema-plan-equipo-nombre { flex: 1; }
.gema-plan-equipo-acciones { gap: 2px; flex: none; }

.gema-plan-equipo-buscar { display: flex; flex-direction: column; gap: var(--gema-u2); align-items: flex-start; }

// Lista de candidatos con su propio scroll interno (max-height fijo) — con 10+
// colaboradores por unidad, esto evita depender del popup nativo de un
// <select>, que dentro de un modal no siempre deja escribir ni hacer scroll.
.gema-plan-equipo-candidatos {
  max-height: 220px;
  overflow-y: auto;
  width: 100%;
  border: 1px solid var(--gema-border);
  border-radius: var(--gema-radius-sm, 4px);
}

.gema-plan-equipo-candidato {
  display: block;
  width: 100%;
  padding: var(--gema-u2);
  border: none;
  border-bottom: 1px solid var(--gema-border);
  background: none;
  font: inherit;
  text-align: left;
  color: var(--gema-text);
  cursor: pointer;
}
.gema-plan-equipo-candidato:last-child { border-bottom: none; }
.gema-plan-equipo-candidato:hover,
.gema-plan-equipo-candidato:focus-visible {
  background: var(--gema-surface-2);
}

.gema-plan-avances { margin-top: 3px; }
.gema-plan-desglose { margin-top: 3px; max-height: 260px; }
.gema-plan-desglose-rango { display: block; font-size: 10px; }
.gema-plan-desglose-cant { display: block; font-weight: 600; color: var(--gema-text); }

.gema-plan-matriz-selector { align-items: center; margin-bottom: var(--gema-u3); }
.gema-plan-matriz-selector select { max-width: 360px; }
.gema-plan-gantt-filtro { margin-bottom: var(--gema-u3); }
.gema-plan-gantt-filtro select { max-width: 260px; }

// --- Calendario de libros, dia a dia (estilo Excel de referencia) -----------
.gema-plan-gantt { margin-bottom: var(--gema-u3); }

.gema-plan-gantt-tabla {
  border-collapse: separate;
  border-spacing: 0;
}

.gema-plan-gantt-col-libro {
  position: sticky;
  left: 0;
  z-index: 1;
  width: 220px;
  min-width: 220px;
  max-width: 220px;
  background: var(--gema-surface);
}

// Las celdas de dia son angostas: con el espaciado general (16px por lado) cada
// dia ocupaba el doble y el Gantt se volvia kilometrico.
.gema-plan-gantt-tabla thead th:not(.gema-plan-gantt-col-libro),
.gema-plan-gantt-tabla tbody td:not(.gema-plan-gantt-col-libro) { padding-left: 4px; padding-right: 4px; }

.gema-plan-gantt-tabla thead .gema-plan-gantt-col-libro { z-index: 2; }

.gema-plan-gantt-col-dia { width: 46px; }

.gema-plan-gantt-flecha {
  width: 14px;
  height: 14px;
  flex: none;
  vertical-align: -2px;
  margin-right: 2px;
  color: var(--gema-text-3);
  transition: transform 0.12s ease;
}
.gema-plan-gantt-flecha.is-abierto { transform: rotate(90deg); color: var(--gema-accent); }

.gema-plan-gantt-area-fila td {
  padding: 3px var(--gema-u3);
  font-size: var(--gema-fs-xs);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--gema-text-3);
  background: var(--gema-surface-2);
}

.gema-plan-gantt-libro-fila {
  cursor: pointer;

  &:hover td { background: var(--gema-surface-3); }

  &.is-abierto td {
    background: var(--gema-accent-soft);
  }

  &.is-abierto .gema-plan-gantt-col-libro { background: var(--gema-accent-soft); }
}

.gema-plan-gantt-celda {
  height: 30px;
  padding: 0;
  border-left: 1px solid var(--gema-surface);
}

// Filas de detalle (una por linea/responsable) del libro abierto — mismas
// columnas de dia que la fila resumen de arriba, pero con el rango de
// paginas escrito, no solo color (igual que "Red L1/L2/L3" en el Excel).
.gema-plan-gantt-linea-fila {
  cursor: pointer;

  td { background: var(--gema-surface-2); }

  &:hover td:first-child { background: var(--gema-surface-3); }
}

.gema-plan-gantt-col-linea {
  padding-left: var(--gema-u4);
  font-size: var(--gema-fs-xs);
}

.gema-plan-gantt-celda-detalle {
  height: 36px;
  padding: 2px;
  font-size: 10px;
  font-weight: 600;
  line-height: 1.2;
  color: var(--gema-text-2);
  border-left: 1px solid var(--gema-border);
  white-space: nowrap;
  overflow: hidden;
}

// La unidad (Iniciales/U1/Cierre) del rango de paginas de ese dia — la
// parametrizacion "por paginas" sola no dice nada del libro real.
.gema-plan-gantt-celda-unidad {
  display: block;
  font-size: 9px;
  font-weight: 400;
  color: var(--gema-text-3);
}

.gema-plan-gantt-cargando { padding: var(--gema-u3) !important; text-align: center; }

.gema-plan-original { display: block; font-size: var(--gema-fs-xs); }
.gema-plan-eyebrow { display: block; margin-top: var(--gema-u3); }

.gema-plan-cta {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--gema-u2);
  padding: var(--gema-u6) var(--gema-u3);
}

.gema-plan-cta-btn { height: 40px; padding: 0 var(--gema-u4); font-size: var(--gema-fs-md); margin-top: var(--gema-u2); }
</style>
