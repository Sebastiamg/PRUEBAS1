<template>
  <div class="vx-col w-full">
    <!-- Información del usuario -->
    <vs-list>
      <vs-list-item title="Institución" :subtitle="usuarioSelect.nombreInstitucion"></vs-list-item>
      <vs-list-item v-if="periodo.periodo_id > 0" title="Período" :subtitle="periodo.descripcion">
        <vs-chip v-if="periodo.estado == 1" color="success">Activo</vs-chip>
        <vs-chip v-else color="danger">Desactivado</vs-chip>
      </vs-list-item>
      <vs-list-item title="Nombre" :subtitle="usuarioSelect.nombres + ' ' + usuarioSelect.apellidos"></vs-list-item>
      <vs-list-item title="Email" :subtitle="usuarioSelect.name_usuario"></vs-list-item>
      <vs-list-item title="Cédula" :subtitle="usuarioSelect.cedula"></vs-list-item>
    </vs-list>

    <!-- Asignaturas seleccionadas -->
    <vs-divider color="success">
      <h3 class="aa-titulo">Asignaturas seleccionadas <vs-chip color="success">{{ seleccionadas.length }}</vs-chip></h3>
    </vs-divider>

    <vx-card class="aa-bloque">
      <vs-button class="aa-cab" type="flat" color="primary" icon-pack="feather" :icon="toggleAsignaturas ? 'icon-chevron-down' : 'icon-chevron-right'"
        :aria-expanded="String(toggleAsignaturas)" @click="toggleAsignaturas = !toggleAsignaturas">
        Lista de asignaturas asignadas
      </vs-button>

      <div v-show="toggleAsignaturas" class="aa-cuerpo">
        <!-- Acciones globales -->
        <div class="aa-acciones" v-if="seleccionadas.length > 1">
          <vs-button type="flat" color="danger" icon-pack="feather" icon="icon-trash-2"
            @click="opConfirmarQuitar = true; opConfirmarMover = false">
            Quitar todas
          </vs-button>
          <vs-button type="flat" color="primary" icon-pack="feather" icon="icon-refresh-cw"
            @click="opConfirmarMover = true; opConfirmarQuitar = false">
            Mover a período actual
          </vs-button>
        </div>

        <!-- Confirmaciones -->
        <transition name="slide-fade">
          <div v-if="opConfirmarQuitar" class="aa-confirmar">
            <vs-alert active="true" color="danger" icon-pack="feather" icon="icon-alert-triangle">
              <h4 class="aa-alerta-titulo">¿Seguro desea QUITAR todas las asignaturas?</h4>
              <p>Esta acción eliminará todas las asignaturas asignadas a {{ usuarioSelect.nombres }} {{ usuarioSelect.apellidos }}</p>
            </vs-alert>
            <div class="aa-acciones mt-4">
              <vs-button color="danger" icon-pack="feather" icon="icon-trash" @click="f_quitarTodo()">
                Sí, quitar todas
              </vs-button>
              <vs-button color="primary" type="flat" @click="opConfirmarQuitar = false">
                Cancelar
              </vs-button>
            </div>
          </div>
        </transition>

        <transition name="slide-fade">
          <div v-if="opConfirmarMover" class="aa-confirmar">
            <vs-alert active="true" color="primary" icon-pack="feather" icon="icon-refresh-cw">
              <h4 class="aa-alerta-titulo">¿Desea MOVER todas las asignaturas?</h4>
              <p>Moverá todas las asignaturas de {{ usuarioSelect.nombres }} {{ usuarioSelect.apellidos }} al período {{ periodo.descripcion }}</p>
            </vs-alert>
            <div class="aa-acciones mt-4">
              <vs-button color="primary" icon-pack="feather" icon="icon-check" @click="moverPeriodoActual()">
                Sí, mover a {{ periodo.descripcion }}
              </vs-button>
              <vs-button color="primary" type="flat" @click="opConfirmarMover = false">
                Cancelar
              </vs-button>
            </div>
          </div>
        </transition>

        <!-- Grid de asignaturas -->
        <div v-if="seleccionadas.length > 0" class="aa-grid mt-6">
          <vx-card v-for="(item, index) in seleccionadas" :key="index" class="aa-asig">
            <!-- Encabezado del card -->
            <div class="aa-asig-cab">
              <vs-chip color="primary" transparent>#{{ index + 1 }}</vs-chip>
              <vs-button @click="eliminaAsignacion(item)" size="small" color="danger" type="border"
                icon-pack="feather" icon="icon-trash" circle title="Quitar asignatura" aria-label="Quitar asignatura"></vs-button>
            </div>

            <!-- Contenido principal -->
            <h4 class="aa-asig-titulo">{{ item.nombreasignatura }}</h4>
            <div class="aa-asig-meta">
              <span class="aa-meta"><feather-icon icon="CalendarIcon" svgClasses="w-4 h-4" /> {{ item.periodoescolar }}</span>
              <span class="aa-meta"><feather-icon icon="ClockIcon" svgClasses="w-4 h-4" /> {{ formatDate(item.updated_at) }}</span>
            </div>

            <!-- Unidades asignadas -->
            <div v-if="item.tiene_unidades_asignadas && item.detalles_unidades_guardadas && item.detalles_unidades_guardadas.length > 0"
              class="aa-unidades">
              <p class="aa-unidades-titulo text-success"><feather-icon icon="CheckCircleIcon" svgClasses="w-4 h-4" /> {{ item.total_unidades_asignadas }} unidad(es) asignada(s)</p>
              <ul class="aa-unidades-lista">
                <li v-for="(unidad, idx) in item.detalles_unidades_guardadas" :key="idx">
                  <feather-icon icon="CheckIcon" svgClasses="w-3 h-3" /> {{ unidad.label_unidad }}
                </li>
              </ul>
            </div>

            <!-- Botón para gestionar unidades -->
            <vs-button :color="item.mostrandoUnidades ? 'dark' : 'primary'"
              :icon="item.mostrandoUnidades ? 'icon-eye-off' : 'icon-activity'"
              icon-pack="feather" type="border" class="w-full mt-3" size="small"
              @click="toggleUnidades(item, index)">
              {{ item.mostrandoUnidades ? 'Ocultar unidades' : 'Gestionar unidades' }}
            </vs-button>

            <!-- Sección de gestión de unidades -->
            <div v-if="item.mostrandoUnidades" class="aa-gestion">
              <!-- Estados de carga -->
              <div v-if="item.cargandoUnidades">
                <vs-progress indeterminate color="primary"></vs-progress>
                <p class="aa-carga">Cargando unidades...</p>
              </div>

              <div v-else-if="item.errorCargaUnidades" class="aa-error">
                <vs-alert active="true" color="danger" icon-pack="feather" icon="icon-alert-octagon">Error al cargar las unidades</vs-alert>
                <vs-button size="small" type="flat" color="primary" @click="toggleUnidades(item, index)">
                  Reintentar
                </vs-button>
              </div>

              <!-- Selector de unidades -->
              <div v-else-if="item.unidadesDisponibles">
                <v-select :options="item.unidadesDisponibles" :reduce="unidad => unidad.id"
                  label="label_unidad" v-model="item.unidadesSeleccionadas"
                  class="w-full mb-4" placeholder="Seleccionar unidades..." multiple :dir="$vs.rtl ? 'rtl' : 'ltr'">
                  <template #header>
                    <div class="aa-select-cab">
                      <feather-icon icon="LayersIcon" svgClasses="w-4 h-4" />
                      <span>Total unidades disponibles: {{ item.unidadesDisponibles.length }}</span>
                    </div>
                  </template>
                </v-select>

                <!-- Botón de guardar -->
                <vs-button v-if="mostrarBotonGuardar(item)" @click="guardarUnidades(item)"
                  :color="getColorBoton(item)" size="small" class="mt-2 w-full"
                  :disabled="estaDeshabilitadoGuardar(item)" :icon="getIconoBoton(item)" icon-pack="feather">
                  {{ getTextoBoton(item) }}
                </vs-button>
              </div>
            </div>
          </vx-card>
        </div>

        <!-- Estado vacío -->
        <div v-else class="aa-vacio">
          <feather-icon icon="BookOpenIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="{ background: 'rgba(var(--vs-primary),.15)' }" />
          <h4 class="aa-vacio-titulo">No hay asignaturas asignadas</h4>
          <p class="aa-vacio-texto">Selecciona asignaturas de las áreas o series disponibles</p>
        </div>
      </div>
    </vx-card>

    <!-- Botones para ordenar -->
    <vs-divider>Ordenar por</vs-divider>
    <div class="aa-orden">
      <vs-button :type="xSeries ? 'gradient' : 'border'" :color="xSeries ? 'success' : 'dark'"
        icon-pack="feather" :icon="xSeries ? 'icon-check' : 'icon-grid'"
        @click="activar('series')">
        Series
      </vs-button>
      <vs-button :type="xAreas ? 'gradient' : 'border'" :color="xAreas ? 'success' : 'dark'"
        icon-pack="feather" :icon="xAreas ? 'icon-check' : 'icon-layers'"
        @click="activar('areas')">
        Áreas
      </vs-button>
    </div>

    <div class="vx-col sm:w-full text-right mb-4">
      <vs-button type="border" color="primary" size="medium" @click="reloadAreas()"
      icon-pack="feather" icon="icon-refresh-cw">
      Recargar libros
    </vs-button>
  </div>
  <!-- VERSIÓN 1 - AGRUPADO POR ÁREAS -->
    <div v-if="xAreas" class="m-2">
      <vs-divider color="primary">Áreas ( {{ area.length }} )</vs-divider>

      <!-- Lista de áreas con toggles -->
      <div class="aa-lista mt-3">
        <vx-card class="aa-nivel" v-for="(listItem, areaIndex) in area" :key="listItem.id || areaIndex">
          <!-- Cabecera del área -->
          <vs-button class="aa-cab" type="flat" color="primary" icon-pack="feather" :icon="openAreas[areaIndex] ? 'icon-chevron-down' : 'icon-chevron-right'"
            :aria-expanded="String(!!openAreas[areaIndex])" @click="toggleArea(areaIndex)">
            {{ listItem.name }} · {{ countChildren(listItem) }} libros
          </vs-button>

          <!-- Contenido del área -->
          <div class="aa-cuerpo" v-show="openAreas[areaIndex]">
            <template v-if="Object.keys(groupBySerie(listItem.children)).length > 1">
              <div v-for="(itemsSerie, serieName) in groupBySerie(listItem.children)"
                :key="serieName || '__sin_serie__'" class="aa-subnivel">
                <vs-button class="aa-cab" type="flat" color="primary" icon-pack="feather" :icon="getSerieOpenState(areaIndex, serieName) ? 'icon-chevron-down' : 'icon-chevron-right'"
                  :aria-expanded="String(getSerieOpenState(areaIndex, serieName))" @click="toggleSerieEnArea(areaIndex, serieName)">
                  {{ serieName || 'Sin serie' }} ({{ itemsSerie.length }})
                </vs-button>
                <transition name="slide-fade">
                  <div v-show="getSerieOpenState(areaIndex, serieName)" class="aa-cuerpo">
                    <div class="aa-libros">
                      <vs-button v-for="(asig, i) in itemsSerie" :key="asig.id || i" type="border" color="primary"
                        class="aa-libro" @click="agregaAsignacion(asig)" icon-pack="feather" icon="icon-plus">
                        {{ asig.name }}
                      </vs-button>
                    </div>
                  </div>
                </transition>
              </div>
            </template>
            <template v-else>
              <div class="aa-libros">
                <vs-button v-for="(asig, i) in listItem.children" :key="asig.id || i" type="border" color="primary"
                  class="aa-libro" @click="agregaAsignacion(asig)" icon-pack="feather" icon="icon-plus">
                  {{ asig.name }}
                </vs-button>
              </div>
            </template>
          </div>
        </vx-card>
      </div>
    </div>

    <!-- VERSIÓN 2 - AGRUPADO POR SERIES -->
    <div v-if="xSeries" class="m-2">
      <vs-divider color="primary">Series</vs-divider>

      <vx-card v-for="(areasPorSerie, serieName) in groupBySerieArea(area)" :key="serieName" class="aa-nivel">
        <!-- Cabecera de serie -->
        <vs-button class="aa-cab" type="flat" color="primary" icon-pack="feather" :icon="openSeriesGlobal[serieName] ? 'icon-chevron-down' : 'icon-chevron-right'"
          :aria-expanded="String(!!openSeriesGlobal[serieName])" @click="toggleSerieGlobal(serieName)">
          {{ serieName }} · {{ countItemsInSerie(areasPorSerie) }} libros
        </vs-button>

        <!-- Contenido de la serie -->
        <div class="aa-cuerpo" v-show="openSeriesGlobal[serieName]">
          <!-- Áreas dentro de la serie -->
          <div v-for="(libros, areaName) in areasPorSerie" :key="areaName" class="aa-subnivel">
            <!-- Cabecera de área dentro de serie -->
            <vs-button class="aa-cab" type="flat" color="primary" icon-pack="feather" :icon="getAreaInSerieOpenState(serieName, areaName) ? 'icon-chevron-down' : 'icon-chevron-right'"
              :aria-expanded="String(getAreaInSerieOpenState(serieName, areaName))" @click="toggleAreaEnSerie(serieName, areaName)">
              {{ areaName }} · {{ libros.length }} libros
            </vs-button>

            <!-- Lista de libros -->
            <div class="aa-cuerpo" v-show="getAreaInSerieOpenState(serieName, areaName)">
              <div class="aa-libros">
                <vs-button v-for="(libro, i) in libros" :key="libro.id || i" type="border" color="primary" class="aa-libro"
                  @click="agregaAsignacion(libro)" icon-pack="feather" icon="icon-plus">
                  {{ libro.name }}
                </vs-button>
              </div>
            </div>
          </div>
        </div>
      </vx-card>
    </div>
  </div>
</template>

<script>
import vSelect from 'vue-select'

export default {
  props: {
    usuarioSelect: {
      type: Object,
      default: () => ({})
    }
  },
  data() {
    return {
      seleccionadas: [],
      user_seleccionado: '',
      periodo: {},
      area: [],
      opConfirmarQuitar: false,
      opConfirmarMover: false,
      areasTemp: [],

      // Estados para toggles
      toggleAsignaturas: true,
      openAreas: {},           // { [areaIndex]: boolean }
      openSeriesInArea: {},    // { [areaIndex]: { [serieName]: boolean } }
      openSeriesGlobal: {},    // { [serieName]: boolean }
      openAreasInSeries: {},   // { [serieName]: { [areaName]: boolean } }

      xAreas: false,
      xSeries: true,
      listUnidadesLibro: [],
      unidadSelected: {}
    }
  },
  components: {
    'v-select': vSelect
  },
  mounted() {
    let me = this
    me.user_seleccionado = me.usuarioSelect.idusuario
    me.getPeriodo()
    me.getAreaSelect()
  },
  methods: {
    // ========== MÉTODOS DE ORDENAMIENTO ==========
    activar(tipo) {
      this.xAreas = tipo === 'areas'
      this.xSeries = tipo === 'series'
    },

    // ========== MÉTODOS DE TOGGLE UNIFICADOS ==========
    toggleArea(areaIndex) {
      this.$set(this.openAreas, areaIndex, !this.openAreas[areaIndex])
    },

    toggleSerieEnArea(areaIndex, serieName) {
      if (!this.openSeriesInArea[areaIndex]) {
        this.$set(this.openSeriesInArea, areaIndex, {})
      }
      this.$set(this.openSeriesInArea[areaIndex], serieName,
        !this.openSeriesInArea[areaIndex][serieName])
    },

    getSerieOpenState(areaIndex, serieName) {
      return !!(this.openSeriesInArea[areaIndex] &&
        this.openSeriesInArea[areaIndex][serieName])
    },

    toggleSerieGlobal(serieName) {
      this.$set(this.openSeriesGlobal, serieName, !this.openSeriesGlobal[serieName])
    },

    toggleAreaEnSerie(serieName, areaName) {
      if (!this.openAreasInSeries[serieName]) {
        this.$set(this.openAreasInSeries, serieName, {})
      }
      this.$set(this.openAreasInSeries[serieName], areaName,
        !this.openAreasInSeries[serieName][areaName])
    },

    getAreaInSerieOpenState(serieName, areaName) {
      return !!(this.openAreasInSeries[serieName] &&
        this.openAreasInSeries[serieName][areaName])
    },

    // ========== MÉTODOS DE AGRUPACIÓN ==========
    groupBySerie(children = []) {
      const grupos = {}
        ; (children || []).forEach(item => {
          const serie = item.nombre_serie || 'Sin serie'
          if (!grupos[serie]) grupos[serie] = []
          grupos[serie].push(item)
        })
      return grupos
    },

    groupBySerieArea(areas = []) {
      const salida = {}
      areas.forEach(area => {
        ; (area.children || []).forEach(item => {
          const serie = item.nombre_serie || 'Sin serie'
          if (!salida[serie]) salida[serie] = {}
          if (!salida[serie][area.name]) salida[serie][area.name] = []
          salida[serie][area.name].push(item)
        })
      })
      return salida
    },

    // ========== HELPERS ==========
    countChildren(areaItem) {
      return (areaItem.children && areaItem.children.length) || 0
    },

    countItemsInSerie(areasPorSerie) {
      return Object.values(areasPorSerie).reduce((total, libros) => total + libros.length, 0)
    },

    formatDate(dateString) {
      if (!dateString) return ''
      const date = new Date(dateString)
      return date.toLocaleDateString('es-ES', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
    },
    getIconoBoton(item) {
      if (item.unidadesSeleccionadas && item.unidadesSeleccionadas.length > 0) {
        return 'icon-save'
      } else if (item.unidadesGuardadas && item.unidadesGuardadas.length > 0) {
        return 'icon-trash-2'
      }
      return 'icon-save'
    },

    // ========== MÉTODOS DE DATOS ==========
    getPeriodo() {
      let me = this
      me.$vs && me.$vs.loading && me.$vs.loading()

      this.$http.get(this.$server_url + "institucionTraerPeriodo?institucion_id=" + me.usuarioSelect.institucion_idInstitucion)
        .then(function (res) {
          if (!res.data || res.data.length == 0) {
            me.periodo = { periodo_id: 0, estado: 0, descripcion: "" }
          } else {
            let datos = res.data[0]
            me.periodo = { periodo_id: datos.periodo, estado: datos.estado, descripcion: datos.descripcion }
          }
          me.getSeleccionadas()
        })
        .catch(function (error) {
          console.log(error)
        })
        .finally(() => {
          me.$vs && me.$vs.loading && me.$vs.loading.close && me.$vs.loading.close()
        })
    },

    getAreaSelect() {
      let me = this
      me.areasTemp = JSON.parse(localStorage.getItem('areasAsignaciones'))

      if (me.areasTemp && Array.isArray(me.areasTemp) && me.areasTemp.length) {
        me.area = me.areasTemp
        return
      }

      me.$vs && me.$vs.loading && me.$vs.loading()

      this.$http.get(this.$server_url + "AreaDisponibles_Asignacion")
        .then(function (response) {
          me.area = response.data.items || []
          localStorage.setItem("areasAsignaciones", JSON.stringify(me.area))
          me.openAreas = {}
          me.openSeriesInArea = {}
        })
        .catch(function (err) {
          console.error(err)
        })
        .finally(() => {
          me.$vs && me.$vs.loading && me.$vs.loading.close && me.$vs.loading.close()
        })
    },

    getSeleccionadas() {
      let me = this
      let data = new FormData()

      me.$vs && me.$vs.loading && me.$vs.loading()
      data.append('idusuario', me.user_seleccionado)

      this.$http.post(this.$server_url + "asignaturasDocent", data)
        .then(res => {
          me.seleccionadas = (res.data || []).map(item => {
            let detallesUnidades = []
            if (item.detalles_unidades_guardadas && item.detalles_unidades_guardadas.length > 0) {
              detallesUnidades = item.detalles_unidades_guardadas.map(unidad => ({
                id: unidad.id || unidad.id_unidad_libro,
                id_unidad_libro: unidad.id_unidad_libro,
                unidad: unidad.unidad,
                nombre_unidad: unidad.nombre_unidad,
                label_unidad: unidad.label_unidad || `${unidad.unidad} - ${unidad.nombre_unidad}`
              }))
            }

            return {
              ...item,
              mostrandoUnidades: false,
              cargandoUnidades: false,
              errorCargaUnidades: false,
              unidadesDisponibles: null,
              unidadesGuardadas: detallesUnidades,
              unidadesSeleccionadas: item.ids_unidades_guardadas || [],
              seleccionoTodas: false
            }
          })
        })
        .catch(function (error) {
          console.error('Error:', error)
          me.f_notificaciones('No se obtuvieron datos del usuario seleccionado', 'danger', 'alert-triangle')
        })
        .finally(() => {
          me.$vs && me.$vs.loading && me.$vs.loading.close && me.$vs.loading.close()
        })
    },

    // ========== MÉTODOS DE ASIGNACIÓN/ELIMINACIÓN ==========
    agregaAsignacion(item) {
      let me = this
      let data = new FormData()

      if (me.periodo.periodo_id == 0) {
        me.f_notificaciones('La institución no tiene período', 'danger', 'icon-alert-triangle')
        return
      }

      if (me.periodo.estado == 0) {
        me.f_notificaciones('La institución tiene período inactivo', 'danger', 'icon-alert-triangle')
        return
      }

      data.append('usuario_idusuario', me.user_seleccionado)
      data.append('asignatura_idasignatura', item.id)

      me.$vs && me.$vs.loading && me.$vs.loading()

      this.$http.post(this.$server_url + "asignar_asignatura_docentes_xarea_disponible", data)
        .then(function (res) {
          if (res.data.status == 0) {
            me.f_notificaciones(res.data.mensaje, 'danger', 'icon-x', 6000)
          } else if (res.data.status == 1) {
            me.f_notificaciones(res.data.mensaje)
            me.getSeleccionadas()
          } else if (res.data.status == 2) {
            me.f_notificaciones(res.data.mensaje, 'warning', 'icon-alert-triangle')
          }
        })
        .finally(() => {
          me.$vs && me.$vs.loading && me.$vs.loading.close && me.$vs.loading.close()
        })
    },

    eliminaAsignacion(item) {
      let me = this
      me.$vs.dialog({
        type: 'confirm',
        color: 'danger',
        title: 'Quitar asignatura',
        text: '¿Seguro que quieres quitar «' + (item.nombreasignatura || 'esta asignatura') + '»? Esta acción no se puede deshacer.',
        acceptText: 'Quitar',
        cancelText: 'Cancelar',
        accept: () => me.confirmarEliminaAsignacion(item)
      })
    },

    confirmarEliminaAsignacion(item) {
      let me = this
      me.$vs && me.$vs.loading && me.$vs.loading()

      this.$http.get(this.$server_url + "eliminaAsignacion/" + item.idasignado)
        .then(function (res) {
          me.f_notificaciones(item.nombreasignatura + ' eliminada')
          me.getSeleccionadas()
        })
        .finally(() => {
          me.$vs && me.$vs.loading && me.$vs.loading.close && me.$vs.loading.close()
        })
    },

    f_quitarTodo() {
      let me = this
      let idSelects = me.seleccionadas.map(s => s.idasignado)

      me.$vs && me.$vs.loading && me.$vs.loading()
      let data = new FormData()
      data.append('idasiguser', idSelects)

      this.$http.post(this.$server_url + "quitaTodasAsignaturas", data)
        .then(function (res) {
          me.opConfirmarQuitar = false
          me.f_notificaciones('Asignaturas quitadas correctamente.')
          me.getSeleccionadas()
        })
        .finally(() => {
          me.$vs && me.$vs.loading && me.$vs.loading.close && me.$vs.loading.close()
        })
    },

    moverPeriodoActual() {
      let me = this
      me.$vs && me.$vs.loading && me.$vs.loading()

      this.$http.get(this.$server_url + 'moverAsignaturasPeriodo/' + me.user_seleccionado + '/' + me.periodo.periodo_id)
        .then(function (res) {
          me.f_notificaciones('Asignaturas movidas correctamente.')
          me.opConfirmarMover = false
          me.getSeleccionadas()
        })
        .catch(function (error) {
          console.log(error + ' error')
        })
        .finally(() => {
          me.$vs && me.$vs.loading && me.$vs.loading.close && me.$vs.loading.close()
        })
    },

    // ========== MÉTODOS DE UNIDADES ==========
    toggleUnidades(item, index) {
      let me = this

      // Alternar visibilidad
      item.mostrandoUnidades = !item.mostrandoUnidades

      if (!item.mostrandoUnidades) return

      // Cargar unidades si no están cargadas
      if (item.unidadesDisponibles) return

      item.cargandoUnidades = true
      item.errorCargaUnidades = false

      this.$http.get(this.$server_url + "get_unidades_x_libro_asignado/" + item.asignatura_idasignatura)
        .then(function (res) {
          me.$set(me.seleccionadas[index], 'unidadesDisponibles', res.data)
          me.$set(me.seleccionadas[index], 'cargandoUnidades', false)

          // Sincronizar selección con unidades guardadas
          if (item.unidadesSeleccionadas && item.unidadesSeleccionadas.length > 0) {
            const idsDisponibles = res.data.map(u => u.id)
            const idsValidos = item.unidadesSeleccionadas.filter(id => idsDisponibles.includes(id))
            me.$set(me.seleccionadas[index], 'unidadesSeleccionadas', idsValidos)
          }
        })
        .catch(error => {
          console.error('Error cargando unidades:', error)
          me.$set(me.seleccionadas[index], 'errorCargaUnidades', true)
          me.$set(me.seleccionadas[index], 'cargandoUnidades', false)
        })
    },

    validarSeleccion(item) {
      if (!item.unidadesSeleccionadas || !item.unidadesDisponibles) return

      const todasLasUnidades = item.unidadesDisponibles.map(u => u.id)
      const seleccionadas = item.unidadesSeleccionadas || []

      const todasOrdenadas = [...todasLasUnidades].sort()
      const seleccionadasOrdenadas = [...seleccionadas].sort()

      const seleccionoTodas = todasOrdenadas.length === seleccionadasOrdenadas.length &&
        todasOrdenadas.every((value, index) => value === seleccionadasOrdenadas[index])

      item.seleccionoTodas = seleccionoTodas

      if (seleccionoTodas) {
        setTimeout(() => {
          item.unidadesSeleccionadas = []
          this.f_notificaciones('Si deseas todas las unidades, deja el campo vacío', 'warning')
        }, 100)
      }
    },

    mostrarBotonGuardar(item) {
      if (!item.unidadesDisponibles) return false

      const tieneSeleccionadas = item.unidadesSeleccionadas && item.unidadesSeleccionadas.length > 0
      const tieneGuardadas = item.unidadesGuardadas && item.unidadesGuardadas.length > 0

      return (tieneSeleccionadas && !item.seleccionoTodas) || tieneGuardadas
    },

    getColorBoton(item) {
      if (item.unidadesSeleccionadas && item.unidadesSeleccionadas.length > 0) {
        return 'success'
      } else if (item.unidadesGuardadas && item.unidadesGuardadas.length > 0) {
        return 'warning'
      }
      return 'primary'
    },

    getTextoBoton(item) {
      if (item.unidadesSeleccionadas && item.unidadesSeleccionadas.length > 0) {
        return `Guardar ${item.unidadesSeleccionadas.length} unidad(es)`
      } else if (item.unidadesGuardadas && item.unidadesGuardadas.length > 0) {
        return 'Eliminar todas las unidades'
      }
      return 'Guardar'
    },

    estaDeshabilitadoGuardar(item) {
      return item.seleccionoTodas
    },

    guardarUnidades(item) {
      let me = this

      if (item.seleccionoTodas) {
        me.f_notificaciones('Si deseas todas las unidades, deja el campo vacío', 'warning')
        return
      }

      me.$vs.loading()

      this.$http.post(this.$server_url + 'guardar_unidades_libro', {
        idasignado: item.idasignado,
        id_unidades: item.unidadesSeleccionadas || []
      })
        .then(response => {
          if (response.data.success) {
            if (item.unidadesSeleccionadas.length === 0) {
              me.f_notificaciones('Todas las unidades han sido eliminadas. Se mostrarán todas por defecto.', 'success')
              item.tiene_unidades_asignadas = false
              item.total_unidades_asignadas = 0
              item.detalles_unidades_guardadas = []
              item.unidadesGuardadas = []
              item.ids_unidades_guardadas = []
            } else {
              me.f_notificaciones(`${item.unidadesSeleccionadas.length} unidad(es) guardada(s) correctamente`, 'success')
              item.tiene_unidades_asignadas = true
              item.total_unidades_asignadas = item.unidadesSeleccionadas.length
              item.ids_unidades_guardadas = item.unidadesSeleccionadas

              if (item.unidadesDisponibles) {
                const nuevasGuardadas = item.unidadesDisponibles.filter(
                  unidad => item.unidadesSeleccionadas.includes(unidad.id)
                ).map(unidad => ({
                  id: unidad.id,
                  id_unidad_libro: unidad.id_unidad_libro,
                  unidad: unidad.unidad,
                  nombre_unidad: unidad.nombre_unidad,
                  label_unidad: unidad.label_unidad
                }))

                item.detalles_unidades_guardadas = nuevasGuardadas
                item.unidadesGuardadas = nuevasGuardadas
              }
            }
          } else {
            me.f_notificaciones(response.data.message || 'Error al guardar', 'danger')
          }
        })
        .catch(error => {
          console.error('Error:', error)
          me.f_notificaciones('No se pudieron guardar las unidades', 'danger')
        })
        .finally(() => {
          me.$vs.loading.close()
        })
    },

    // ========== MÉTODOS AUXILIARES ==========
    reloadAreas() {
      localStorage.removeItem('areasAsignaciones')
      this.getAreaSelect()
    },

    f_notificaciones(msj = "Sin mensaje", color = "success", icono = "icon-check", time = 4000) {
      this.$vs.notify({
        text: msj,
        color: color,
        iconPack: 'feather',
        icon: icono,
        time: time
      })
    }
  }
}
</script>

<style scoped>
/* Solo acomodo (flex/grid/espaciado); el aspecto lo ponen los componentes Vuexy */
.aa-titulo { display: flex; align-items: center; gap: 8px; margin: 0; font-size: 1.25rem; font-weight: 600; }
.aa-bloque { margin-top: 12px; }
.aa-nivel { margin-bottom: 12px; }
.aa-cab { display: flex; justify-content: flex-start; width: 100%; text-align: left; }
.aa-cab >>> .vs-button-text { white-space: normal; font-weight: 600; }
.aa-cuerpo { padding-top: 12px; }
.aa-subnivel { margin: 8px 0 8px 12px; }
.aa-lista { display: flex; flex-direction: column; }
.aa-acciones { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
.aa-confirmar { margin: 12px 0; }
.aa-alerta-titulo { margin: 0 0 4px; font-size: 1rem; font-weight: 600; }

/* Asignaturas ya asignadas */
.aa-grid { display: grid; grid-template-columns: 1fr; gap: 16px; }
.aa-asig { margin: 0; }
.aa-asig-cab { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.aa-asig-titulo { margin: 0 0 6px; font-size: 1rem; font-weight: 600; }
.aa-asig-meta { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 0.8rem; opacity: 0.8; }
.aa-meta { display: inline-flex; align-items: center; gap: 4px; }
.aa-unidades { margin-top: 12px; }
.aa-unidades-titulo { display: flex; align-items: center; gap: 6px; margin: 0 0 6px; font-size: 0.85rem; font-weight: 600; }
.aa-unidades-lista { display: flex; flex-direction: column; gap: 4px; max-height: 160px; margin: 0; padding: 0; overflow-y: auto; list-style: none; font-size: 0.8rem; }
.aa-unidades-lista li { display: flex; align-items: center; gap: 6px; }
.aa-gestion { margin-top: 12px; }
.aa-carga { margin: 8px 0 0; font-size: 0.85rem; text-align: center; opacity: 0.7; }
.aa-error { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
.aa-select-cab { display: flex; align-items: center; gap: 6px; padding: 8px 12px; font-size: 0.8rem; font-weight: 600; }
.aa-vacio { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 24px 12px; text-align: center; }
.aa-vacio-titulo { margin: 0; font-weight: 600; }
.aa-vacio-texto { margin: 0; font-size: 0.875rem; opacity: 0.7; }

/* Ordenar y libros disponibles */
.aa-orden { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-bottom: 16px; }
.aa-libros { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 0.75rem; padding: 0.5rem 0; }
.aa-libro { display: flex; align-items: center; justify-content: space-between; height: auto; min-height: 44px; text-align: left; white-space: normal; }

.slide-fade-enter-active { transition: all 0.25s ease; }
.slide-fade-leave-active { transition: all 0.2s ease; }
.slide-fade-enter, .slide-fade-leave-to { opacity: 0; transform: translateY(-8px); }

@media (min-width: 768px) { .aa-grid { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1280px) { .aa-grid { grid-template-columns: repeat(3, 1fr); } }
</style>
