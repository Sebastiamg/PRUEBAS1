<template>
  <div class="er">
    <!-- Datos de la institución -->
    <div class="er-datos">
      <div class="er-dato">
        <span class="er-dato-icono"><feather-icon icon="HomeIcon" svgClasses="w-5 h-5" /></span>
        <span class="er-dato-texto"><span class="er-dato-label">Institución</span><span class="er-dato-valor">{{ nombreInstitucion || (cargando ? 'Cargando…' : '—') }}</span></span>
      </div>
      <div class="er-dato">
        <span class="er-dato-icono"><feather-icon icon="CalendarIcon" svgClasses="w-5 h-5" /></span>
        <span class="er-dato-texto"><span class="er-dato-label">Período</span><span class="er-dato-valor">{{ periodoNombre || (cargando ? 'Cargando…' : '—') }}</span></span>
      </div>
    </div>

    <!-- Filtros -->
    <div class="er-tarjeta">
      <div class="er-filtros">
        <div v-if="usuario.id_group == 1" class="er-campo er-campo-ancho">
          <label class="er-label">Período</label>
          <v-select @input="getEvaluaciones()" :options="arrayPeriodos" :reduce="arrayPeriodos => arrayPeriodos.idperiodoescolar" label="periodoescolar" placeholder="--Seleccione--" class="w-full" v-model="periodoSelected" />
        </div>
        <div class="er-campo">
          <label class="er-label">Ver</label>
          <div class="er-chips" role="group" aria-label="Tipo de filtro">
            <button type="button" class="er-chip" :class="{ 'er-chip-activo': tipoFiltro == 0 }" @click="elegirTipo(0)">Todos</button>
            <button type="button" class="er-chip" :class="{ 'er-chip-activo': tipoFiltro == 2 }" @click="elegirTipo(2)">Por asignatura</button>
          </div>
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
          <button type="button" class="er-btn er-btn-pri" @click="getEvaluaciones();"><feather-icon icon="SearchIcon" svgClasses="w-4 h-4" /> Filtrar</button>
          <button v-if="arrayEstudiantes.length > 0" type="button" class="er-btn er-btn-sec" @click="ExportToExcel();"><feather-icon icon="DownloadIcon" svgClasses="w-4 h-4" /> Exportar</button>
        </div>
      </div>

      <!--Filtro por nivel-->
      <div v-if="arrayEstudiantes.length > 0" class="er-niveles">
        <span class="er-label">Nivel</span>
        <div class="er-chips" role="group" aria-label="Filtrar por nivel">
          <button type="button" class="er-chip" :class="{ 'er-chip-activo': !nivelFiltroTabla }" @click="elegirNivelTabla(null)">Todos <span class="er-cuenta">{{ arrayEstudiantes.length }}</span></button>
          <button v-for="nivel in nivelesDisponibles" :key="nivel.nombre" type="button" class="er-chip" :class="{ 'er-chip-activo': nivelFiltroTabla === nivel.nombre }" @click="elegirNivelTabla(nivel.nombre)">{{ nivel.nombre }} <span class="er-cuenta">{{ nivel.cantidad }}</span></button>
        </div>
      </div>
    </div>

    <!-- Resultados -->
    <div v-if="cargando && !arrayEstudiantes.length" class="er-cargando" role="status">
      <span class="er-cargando-rueda" aria-hidden="true"></span>
      <p class="er-vacio-titulo">Cargando el reporte…</p>
      <p class="er-vacio-detalle">Estamos reuniendo las notas de tus estudiantes.</p>
    </div>
    <div v-else-if="!arrayEstudiantes.length" class="er-vacio">
      <span class="er-vacio-icono"><feather-icon icon="BarChart2Icon" svgClasses="w-6 h-6" /></span>
      <p class="er-vacio-titulo">Sin resultados para mostrar</p>
      <p class="er-vacio-detalle">Cuando tus estudiantes tengan evaluaciones en este período, las notas aparecerán aquí. Prueba con otra asignatura.</p>
    </div>
    <div v-else class="er-tarjeta er-tabla">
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
    </div>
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
.er-cargando { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 40px 16px; text-align: center; background: #fff; border: 1px dashed #cbd5e1; border-radius: 16px; }
.er-cargando-rueda { width: 32px; height: 32px; margin-bottom: 6px; border: 3px solid #e0f2fe; border-top-color: #0284c7; border-radius: 999px; animation: er-giro 0.8s linear infinite; }
@keyframes er-giro { to { transform: rotate(360deg); } }
.er { color: #0f172a; }
.er-datos { display: grid; grid-template-columns: 1fr; gap: 12px; margin-bottom: 16px; }
.er-dato { display: flex; align-items: center; gap: 12px; padding: 12px 14px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.er-dato-icono { flex-shrink: 0; display: grid; place-items: center; width: 40px; height: 40px; color: #0369a1; background: #e0f2fe; border-radius: 12px; }
.er-dato-texto { min-width: 0; display: flex; flex-direction: column; }
.er-dato-label { font-size: 0.75rem; color: #64748b; }
.er-dato-valor { font-size: 0.95rem; font-weight: 600; color: #0f172a; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.er-tarjeta { margin-bottom: 16px; padding: 16px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.er-filtros { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 14px; }
.er-campo { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.er-campo-ancho { flex: 1 1 260px; }
.er-label { font-size: 0.8rem; font-weight: 600; color: #64748b; }
.er-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.er-chip { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; font-family: inherit; font-size: 0.875rem; font-weight: 500; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 999px; cursor: pointer; transition: border-color 0.15s ease, background 0.15s ease; }
.er-chip:hover { border-color: #cbd5e1; }
.er-chip-activo, .er-chip-activo:hover { color: #fff; background: #0284c7; border-color: #0284c7; }
.er-cuenta { padding: 0 7px; font-size: 0.72rem; font-weight: 600; line-height: 1.3rem; color: #0369a1; background: #e0f2fe; border-radius: 999px; }
.er-chip-activo .er-cuenta { color: #0369a1; background: #fff; }
.er-acciones { display: flex; gap: 8px; margin-left: auto; }
.er-btn { display: inline-flex; align-items: center; gap: 6px; height: 38px; padding: 0 16px; font-family: inherit; font-size: 0.875rem; font-weight: 600; border-radius: 10px; cursor: pointer; transition: background 0.15s ease, border-color 0.15s ease; }
.er-btn-pri { color: #fff; background: #0284c7; border: 1px solid #0284c7; }
.er-btn-pri:hover { background: #0369a1; border-color: #0369a1; }
.er-btn-sec { color: #047857; background: #ecfdf5; border: 1px solid #a7f3d0; }
.er-btn-sec:hover { background: #d1fae5; }
.er-niveles { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 14px; padding-top: 14px; border-top: 1px solid #e2e8f0; }
.er-vacio { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 32px 16px; text-align: center; background: #fff; border: 1px dashed #cbd5e1; border-radius: 16px; }
.er-vacio-icono { display: grid; place-items: center; width: 48px; height: 48px; color: #94a3b8; background: #f1f5f9; border-radius: 999px; }
.er-vacio-titulo { margin: 0; font-weight: 600; color: #334155; }
.er-vacio-detalle { margin: 0; max-width: 420px; font-size: 0.875rem; color: #64748b; }
.er-tabla { padding: 8px 8px 12px; overflow-x: auto; }
@media (min-width: 640px) { .er-datos { grid-template-columns: 1fr 1fr; } }
body.theme-dark .er-chip.er-chip-activo { color: #fff; background: #0284c7; border-color: #0284c7; }
body.theme-dark .er-cargando .er-cargando-rueda { border-top-color: #38bdf8; }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .er-cargando { background: #171e49; border: 1px dashed #414561; }
body.theme-dark .er-cargando-rueda { border: 3px solid hsla(204,70%,60%,.45); }
body.theme-dark .er { color: #ebeefd; }
body.theme-dark .er-dato { background: #171e49; border: 1px solid #414561; }
body.theme-dark .er-dato-icono { color: hsl(201,75%,74%); background: hsla(204,94%,60%,.16); }
body.theme-dark .er-dato-label { color: #c2c6dc; }
body.theme-dark .er-dato-valor { color: #ebeefd; }
body.theme-dark .er-tarjeta { background: #171e49; border: 1px solid #414561; }
body.theme-dark .er-label { color: #c2c6dc; }
body.theme-dark .er-chip { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .er-chip:hover { border-color: #414561; }
body.theme-dark .er-cuenta { color: hsl(201,75%,74%); background: hsla(204,94%,60%,.16); }
body.theme-dark .er-chip-activo .er-cuenta { color: hsl(201,75%,74%); background: #171e49; }
body.theme-dark .er-btn-sec { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); border: 1px solid hsla(152,70%,60%,.45); }
body.theme-dark .er-btn-sec:hover { background: hsla(149,80%,60%,.16); }
body.theme-dark .er-niveles { border-top: 1px solid #414561; }
body.theme-dark .er-vacio { background: #171e49; border: 1px dashed #414561; }
body.theme-dark .er-vacio-icono { color: #9aa3c7; background: #222a5c; }
body.theme-dark .er-vacio-titulo { color: #ebeefd; }
body.theme-dark .er-vacio-detalle { color: #c2c6dc; }
/* ==== fin modo oscuro ==== */
</style>
