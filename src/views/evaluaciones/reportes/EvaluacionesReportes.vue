<template>
  <div class="er">
    <!-- Datos de la institución -->
    <div class="er-datos">
      <vx-card class="er-dato-card">
        <div class="er-dato">
          <vs-avatar color="primary" icon-pack="feather" icon="icon-home" />
          <span class="er-dato-texto"><span class="er-dato-label">Institución</span><span class="er-dato-valor">{{ nombreInstitucion || (cargando ? 'Cargando…' : '—') }}</span></span>
        </div>
      </vx-card>
      <vx-card class="er-dato-card">
        <div class="er-dato">
          <vs-avatar color="primary" icon-pack="feather" icon="icon-calendar" />
          <span class="er-dato-texto"><span class="er-dato-label">Período</span><span class="er-dato-valor">{{ periodoNombre || (cargando ? 'Cargando…' : '—') }}</span></span>
        </div>
      </vx-card>
    </div>

    <!-- Filtros -->
    <vx-card class="er-tarjeta">
      <div class="er-filtros">
        <div v-if="usuario.id_group == 1" class="er-campo er-campo-ancho">
          <label class="er-label">Período</label>
          <v-select @input="getEvaluaciones()" :options="arrayPeriodos" :reduce="arrayPeriodos => arrayPeriodos.idperiodoescolar" label="periodoescolar" placeholder="--Seleccione--" class="w-full" v-model="periodoSelected" />
        </div>
        <div class="er-campo">
          <label class="er-label">Ver</label>
          <fila-desplazable class="er-chips" aria-label="Tipo de filtro">
            <vs-button color="primary" :type="tipoFiltro == 0 ? 'filled' : 'border'" :aria-pressed="String(tipoFiltro == 0)" @click="elegirTipo(0)">Todos</vs-button>
            <vs-button color="primary" :type="tipoFiltro == 2 ? 'filled' : 'border'" :aria-pressed="String(tipoFiltro == 2)" @click="elegirTipo(2)">Por asignatura</vs-button>
          </fila-desplazable>
        </div>
        <!--nivel-->
        <div v-if="tipoFiltro == 1" class="er-campo er-campo-ancho">
          <label class="er-label">Filtrar por nivel</label>
          <v-select @input="getEvaluaciones();" :options="arrayNiveles" :reduce="arrayNiveles => arrayNiveles.idnivel" label="nombrenivel" placeholder="--Seleccione--" class="w-full" v-model="nivel_id" />
        </div>
        <!--asignatura-->
        <div v-if="tipoFiltro == 2" class="er-campo er-campo-ancho">
          <label class="er-label">Asignatura</label>
          <v-select @input="getEvaluaciones();" :options="arrayAsignaturas" :reduce="arrayAsignaturas => arrayAsignaturas.id_asignatura" label="nombreasignatura" placeholder="--Seleccione--" class="w-full" v-model="id_asignatura" />
        </div>
        <div class="er-acciones">
          <vs-button color="primary" icon-pack="feather" icon="icon-search" @click="getEvaluaciones();">Filtrar</vs-button>
          <vs-button v-if="arrayEstudiantes.length > 0" color="primary" type="border" icon-pack="feather" icon="icon-download" @click="ExportToExcel();">Exportar</vs-button>
        </div>
      </div>

      <!--Filtro por nivel-->
      <div v-if="arrayEstudiantes.length > 0" class="er-niveles">
        <span class="er-label">Nivel</span>
        <fila-desplazable class="er-chips" aria-label="Filtrar por nivel">
          <vs-button color="primary" :type="!nivelFiltroTabla ? 'filled' : 'border'" :aria-pressed="String(!nivelFiltroTabla)" @click="elegirNivelTabla(null)">Todos ({{ arrayEstudiantes.length }})</vs-button>
          <vs-button v-for="nivel in nivelesDisponibles" :key="nivel.nombre" color="primary" :type="nivelFiltroTabla === nivel.nombre ? 'filled' : 'border'" :aria-pressed="String(nivelFiltroTabla === nivel.nombre)" @click="elegirNivelTabla(nivel.nombre)">{{ nivel.nombre }} ({{ nivel.cantidad }})</vs-button>
        </fila-desplazable>
      </div>
    </vx-card>

    <!-- Resultados -->
    <vx-card v-if="cargando && !arrayEstudiantes.length" aria-busy="true">
      <div class="er-vacio" role="status">
        <vs-progress indeterminate color="primary" class="er-progreso" />
        <p class="er-vacio-titulo">Cargando el reporte…</p>
        <p class="er-vacio-detalle">Estamos reuniendo las notas de tus estudiantes.</p>
      </div>
    </vx-card>
    <vx-card v-else-if="!arrayEstudiantes.length">
      <div class="er-vacio">
        <feather-icon icon="BarChart2Icon" svgClasses="w-8 h-8" class="er-vacio-icono" />
        <p class="er-vacio-titulo">Sin resultados para mostrar</p>
        <p class="er-vacio-detalle">Cuando tus estudiantes tengan evaluaciones en este período, las notas aparecerán aquí. Prueba con otra asignatura.</p>
      </div>
    </vx-card>
    <vx-card v-else class="er-tabla">
      <vs-table max-items="10" search pagination :data="estudiantesFiltrados" id="miTabla" stripe>
        <template slot="header">
          <vs-chip color="primary">Cantidad: <b>{{ estudiantesFiltrados.length }}</b></vs-chip>
        </template>

        <template slot="thead">
          <vs-th width="250">Estudiante</vs-th>
          <vs-th>Cédula</vs-th>
          <vs-th>Email</vs-th>
          <vs-th v-for="nombre in nombresEvaluacionesFiltradas" :key="nombre">{{ nombre }}</vs-th>
        </template>

        <template slot-scope="{ data }">
          <vs-tr v-for="(est, index) in data" :key="index">
            <vs-td>{{ est.estudiante }}</vs-td>
            <vs-td>{{ est.cedulaEstudiante }}</vs-td>
            <vs-td>{{ est.emailEstudiante }}</vs-td>
            <vs-td v-for="nombre in nombresEvaluacionesFiltradas" :key="nombre">
              {{ obtenerNota(est, nombre) }}
            </vs-td>
          </vs-tr>
        </template>
      </vs-table>
    </vx-card>
  </div>
</template>

<script>
import vSelect from 'vue-select'
import Generalmix from '../../../mixins/Generalmix';
import PeriodoRepository from '@/repositories/PeriodoRepository';
import * as XLSX from 'xlsx';
// Lo ya consultado se recuerda mientras dure la sesión: al volver a la pantalla sale al instante
// y se actualiza por detrás
const MEMORIA = { usuario: null, periodoInfo: null, niveles: null, periodos: null, reporte: null }
export default {
  mixins: [Generalmix],
  components: {
    vSelect
  },
  data() {
    return {
      arrayEstudiantes: [],
      nombresEvaluaciones: [], // columnas dinámicas
      arrayNiveles:[],
      arrayAsignaturas:[],
      arrayPeriodos:[],
      id_asignatura: null,
      nivel_id: null,
      periodoSelected:null,
      periodoNombre:null,
      nombreInstitucion:null,
      tipoFiltro:0,
      usuario:[],
      nivelFiltroTabla: null, // Filtro de nivel para la tabla
      estudiantesFiltrados: [], // Estudiantes filtrados por nivel
      letraBachillerato:'BG', // Letra para identificar bachillerato en el nombre del nivel
      cargando: true
    };
  },
  created() {
    this.usuario = JSON.parse(localStorage.getItem('usuario'));
    if (MEMORIA.usuario !== this.usuario.idusuario) {
      Object.assign(MEMORIA, { usuario: this.usuario.idusuario, periodoInfo: null, niveles: null, periodos: null, reporte: null })
    }
    if (MEMORIA.periodos) this.arrayPeriodos = MEMORIA.periodos
    if (MEMORIA.niveles) this.arrayNiveles = MEMORIA.niveles
    if (MEMORIA.periodoInfo) Object.assign(this, MEMORIA.periodoInfo)
    if (MEMORIA.reporte) {
      this.arrayAsignaturas = MEMORIA.reporte.arrayAsignaturas
      this.cargarReporte(MEMORIA.reporte.arrayReporte)
      this.cargando = false
    }
  },
  async mounted() {
    // las tres consultas son independientes: se piden a la vez
    await Promise.all([this.obtenerPeriodos(), this.getPeriodoInstitucion(), this.getNiveles()]);
    await this.getEvaluaciones(true);
  },
  computed: {
    nivelesDisponibles() {
      // Obtener niveles únicos con su cantidad de estudiantes
      const nivelesMap = {};

      this.arrayEstudiantes.forEach(est => {
        est.evaluaciones.forEach(ev => {
          const nivel = ev.nombrenivel;
          if (!nivelesMap[nivel]) {
            nivelesMap[nivel] = new Set();
          }
          nivelesMap[nivel].add(est.id_estudiante);
        });
      });

      // Convertir a array y ordenar (Bachillerato al final)
      const niveles = Object.keys(nivelesMap).map(nombre => ({
        nombre: nombre,
        cantidad: nivelesMap[nombre].size
      })).sort((a, b) => {
        const esBGU_a = a.nombre.includes(this.letraBachillerato);
        const esBGU_b = b.nombre.includes(this.letraBachillerato);

        // Si ambos son Bachillerato o ambos no son Bachillerato, ordenar alfabéticamente
        if (esBGU_a === esBGU_b) {
          // Ordenamiento natural para manejar números correctamente
          return a.nombre.localeCompare(b.nombre, undefined, { numeric: true, sensitivity: 'base' });
        }

        // Los que NO son Bachillerato van primero
        return esBGU_a ? 1 : -1;
      });

      return niveles;
    },
    nombresEvaluacionesFiltradas() {
      if (!this.nivelFiltroTabla) {
        return this.nombresEvaluaciones;
      }

      // Obtener solo las evaluaciones del nivel seleccionado
      const nombres = new Set();
      this.estudiantesFiltrados.forEach(est => {
        est.evaluaciones.forEach(ev => {
          if (ev.nombrenivel === this.nivelFiltroTabla) {
            nombres.add(ev.curso_nombre_evaluacion);
          }
        });
      });

      return Array.from(nombres);
    }
  },
  props:{
    docente:{
      type: Object,
      default: function(){
        return {}
      }
    }
  },
  methods: {
    // Equivale a los botones de opción de antes: Todos / Por asignatura
    elegirTipo(tipo) {
      if (tipo == 0) {
        this.tipoFiltro = 0
        this.nivel_id = null
        this.id_asignatura = null
        this.arrayEstudiantes = []
        this.getEvaluaciones()
      } else {
        this.tipoFiltro = tipo
        this.nivel_id = null
        this.arrayEstudiantes = []
      }
    },
    elegirNivelTabla(nombre) {
      this.nivelFiltroTabla = nombre
      this.filtrarTablaPorNivel()
    },
    async getPeriodoInstitucion() {
      if (!MEMORIA.periodoInfo) {
        this.periodoSelected = null;
        this.periodoNombre = null;
        this.nombreInstitucion = null;
      }

      try {
        const res = await this.$http.get(
          this.$server_url + 'getPeriodoInstitucion/' + this.docente.institucion_idInstitucion
        );
        if (res.data.length == 0) {
          this.m_message("No existe periodo para la institución seleccionada", "warning");
        } else {
          this.periodoSelected = res.data[0].periodo;
          this.periodoNombre = res.data[0].descripcion;
          this.nombreInstitucion = res.data[0].nombreInstitucion;
          MEMORIA.periodoInfo = { periodoSelected: this.periodoSelected, periodoNombre: this.periodoNombre, nombreInstitucion: this.nombreInstitucion }
        }
      } catch (error) {
        console.log(error + ' error');
      }
    },
    async obtenerPeriodos() {
      try {
        const p = await PeriodoRepository.getPeriodos();
        this.arrayPeriodos = p.data;
        MEMORIA.periodos = p.data;
      } catch (error) {
        this.m_message("Error al cargar los períodos", "error");
        console.error(error);
      }
    },
    async getNiveles() {
      try {
        const res = await this.$http.get(this.$server_url + 'getNiveles');
        this.arrayNiveles = res.data;
        MEMORIA.niveles = res.data;
      } catch (error) {
        console.log(error + ' error');
      }
    },
    // silencioso: al entrar, si ya hay datos recordados, se actualizan sin vaciar lo que se ve
    async getEvaluaciones(silencioso) {
      const alEntrar = silencioso === true && !!MEMORIA.reporte
      if (!alEntrar) this.arrayEstudiantes = [];

      if (!this.periodoSelected) {
        this.cargando = false;
        this.m_message("Debe seleccionar un período", "warning");
        return;
      }

      if (this.tipoFiltro == 1 && !this.nivel_id) {
        this.cargando = false;
        this.m_message("Debe seleccionar un nivel", "warning");
        return;
      }

      if (this.tipoFiltro == 2 && !this.id_asignatura) {
        this.cargando = false;
        this.m_message("Debe seleccionar una asignatura", "warning");
        return;
      }

      if (!alEntrar) this.cargando = true;

      try {
        const res = await this.$http.get(this.$server_url + "metodoGetEvaluacion", {
          params: {
            action: 'Get_Reporte_General',
            id_docente: this.docente.idusuario,
            institucion_idInstitucion: this.docente.institucion_idInstitucion,
            id_asignatura: this.id_asignatura,
            id_nivel: this.nivel_id,
            periodoSelected: this.periodoSelected,
          }
        });

        this.cargando = false;

        // lo que se recuerda es el reporte de "Todos"; con otros filtros no se guarda
        const esGeneral = this.tipoFiltro == 0
        if (esGeneral) MEMORIA.reporte = { arrayReporte: res.data.arrayReporte, arrayAsignaturas: res.data.arrayAsignaturasDocentes }
        // si ya eligió otro filtro mientras tanto, la respuesta de la carga inicial no pisa lo que ve
        if (alEntrar && !esGeneral) return;

        this.arrayAsignaturas = res.data.arrayAsignaturasDocentes;
        this.cargarReporte(res.data.arrayReporte);

        if (this.arrayEstudiantes.length === 0) {
          this.m_message("No hay estudiantes con estos criterios", "warning");
          return;
        }
      } catch (error) {
        this.cargando = false;
        if (error.response && error.response.data && error.response.data.error) {
          this.m_message(error.response.data.error, "warning");
        } else {
          this.m_message("Error al cargar los datos", "danger");
          console.error("Error no controlado:", error);
        }
      }
    },
    // arma la tabla a partir del reporte recibido
    cargarReporte(reporte) {
      this.arrayEstudiantes = reporte || [];
      const nombres = new Set();
      this.arrayEstudiantes.forEach(est => {
        est.evaluaciones.forEach(ev => {
          nombres.add(ev.curso_nombre_evaluacion);
        });
      });
      this.nombresEvaluaciones = Array.from(nombres);
      this.nivelFiltroTabla = null;
      this.estudiantesFiltrados = this.arrayEstudiantes;
    },
    obtenerNota(est, nombreEval) {
      const evalEncontrada = est.evaluaciones.find(ev => ev.curso_nombre_evaluacion === nombreEval);
      return evalEncontrada ? evalEncontrada.calificacion : 0;
    },
    filtrarTablaPorNivel() {
      if (!this.nivelFiltroTabla) {
        // Mostrar todos
        this.estudiantesFiltrados = this.arrayEstudiantes;
      } else {
        // Filtrar estudiantes que tengan evaluaciones del nivel seleccionado
        this.estudiantesFiltrados = this.arrayEstudiantes.filter(est => {
          return est.evaluaciones.some(ev => ev.nombrenivel === this.nivelFiltroTabla);
        });
      }
    },
    ExportToExcel() {
      let nombreDocente = this.docente.nombres + ' ' + this.docente.apellidos;
      let nombreArchivo = '';

      if (this.tipoFiltro == 0) {
        nombreArchivo = 'Reporte_General_' + nombreDocente;
      } else if (this.tipoFiltro == 1) {
        const nivelSeleccionado = this.arrayNiveles.find(niv => niv.idnivel == this.nivel_id);
        const nombreNivel = nivelSeleccionado ? nivelSeleccionado.nombrenivel.replace(/\s+/g, '_') : 'Nivel_Desconocido';
        nombreArchivo = 'Reporte_Nivel_' + nombreDocente + '_' + nombreNivel;
      } else if (this.tipoFiltro == 2) {
        const asignaturaSeleccionada = this.arrayAsignaturas.find(asig => asig.id_asignatura == this.id_asignatura);
        const nombreAsignatura = asignaturaSeleccionada ? asignaturaSeleccionada.nombreasignatura.replace(/\s+/g, '_') : 'Asignatura_Desconocida';
        nombreArchivo = 'Reporte_Asignatura_' + nombreDocente + '_' + nombreAsignatura;
      }

      // Crear libro de Excel
      const wb = XLSX.utils.book_new();

      // Agrupar estudiantes por nivel
      const estudiantesPorNivel = {};

      this.arrayEstudiantes.forEach(est => {
        est.evaluaciones.forEach(ev => {
          const nivel = ev.nombrenivel;
          if (!estudiantesPorNivel[nivel]) {
            estudiantesPorNivel[nivel] = [];
          }
          // Verificar si el estudiante ya está agregado en este nivel
          let estudianteExistente = estudiantesPorNivel[nivel].find(e => e.id_estudiante === est.id_estudiante);
          if (!estudianteExistente) {
            estudiantesPorNivel[nivel].push({
              id_estudiante: est.id_estudiante,
              estudiante: est.estudiante,
              cedulaEstudiante: est.cedulaEstudiante,
              emailEstudiante: est.emailEstudiante,
              evaluaciones: []
            });
            estudianteExistente = estudiantesPorNivel[nivel][estudiantesPorNivel[nivel].length - 1];
          }
          // Agregar evaluaciones del mismo nivel
          estudianteExistente.evaluaciones.push(ev);
        });
      });

      // Ordenar niveles: Bachillerato al final
      const nivelesOrdenados = Object.keys(estudiantesPorNivel).sort((a, b) => {
        const esBGU_a = a.includes(this.letraBachillerato);
        const esBGU_b = b.includes(this.letraBachillerato);

        // Si ambos son Bachillerato o ambos no son Bachillerato, ordenar alfabéticamente
        if (esBGU_a === esBGU_b) {
          return a.localeCompare(b);
        }

        // Los que NO son Bachillerato van primero
        return esBGU_a ? 1 : -1;
      });

      // Crear una pestaña por cada nivel
      nivelesOrdenados.forEach(nombreNivel => {
        const estudiantesDelNivel = estudiantesPorNivel[nombreNivel];

        // Obtener nombres de evaluaciones únicas para este nivel
        const nombresEvaluacionesNivel = new Set();
        estudiantesDelNivel.forEach(est => {
          est.evaluaciones.forEach(ev => {
            nombresEvaluacionesNivel.add(ev.curso_nombre_evaluacion);
          });
        });

        const evaluacionesOrdenadas = Array.from(nombresEvaluacionesNivel);

        // Armar datos para este nivel
        const datosParaExcel = estudiantesDelNivel.map(est => {
          let fila = {
            'Estudiante': est.estudiante,
            'Cédula': est.cedulaEstudiante,
            'Email': est.emailEstudiante
          };

          evaluacionesOrdenadas.forEach(nombreEval => {
            const evalu = est.evaluaciones.find(ev => ev.curso_nombre_evaluacion === nombreEval);
            fila[nombreEval] = evalu ? evalu.calificacion : 0;
          });

          return fila;
        });

        // Crear hoja para este nivel
        const ws = XLSX.utils.json_to_sheet(datosParaExcel);

        // Sanitizar nombre de la pestaña (Excel tiene límite de 31 caracteres y no permite ciertos caracteres)
        let nombrePestana = nombreNivel.replace(/[:\\\/\?\*\[\]]/g, '').substring(0, 31);

        XLSX.utils.book_append_sheet(wb, ws, nombrePestana);
      });

      // Guardar archivo
      XLSX.writeFile(wb, nombreArchivo + '.xlsx');
    },
  }
};
</script>

<style scoped>
/* Solo acomodo: tarjetas, botones, selectores, avatares, progreso y tabla son de Vuexy */
.er-datos { display: grid; grid-template-columns: 1fr; gap: 16px; margin-bottom: 16px; }
.er-datos .er-dato-card { margin-bottom: 0; }
.er-tarjeta { margin-bottom: 16px; }
.er-dato { display: flex; align-items: center; gap: 12px; }
.er-dato-texto { min-width: 0; display: flex; flex-direction: column; }
.er-dato-label { font-size: 0.75rem; opacity: 0.7; }
.er-dato-valor { font-size: 0.95rem; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.er-filtros { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 14px; }
.er-campo { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.er-campo-ancho { flex: 1 1 260px; }
.er-label { padding-left: 5px; font-size: 0.85rem; opacity: 0.7; }
.er-chips { min-width: 0; }
.er-acciones { display: flex; gap: 8px; margin-left: auto; }
.er-niveles { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 14px; padding-top: 14px; border-top: 1px solid rgba(0, 0, 0, 0.1); }
.er-vacio { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 24px 0; text-align: center; }
.er-vacio-icono { opacity: 0.5; }
.er-progreso { width: 160px; margin-bottom: 6px; }
.er-vacio-titulo { margin: 0; font-weight: 600; }
.er-vacio-detalle { margin: 0; max-width: 420px; font-size: 0.875rem; opacity: 0.7; }
.er-tabla { overflow-x: auto; }
@media (min-width: 640px) { .er-datos { grid-template-columns: 1fr 1fr; } }
</style>
