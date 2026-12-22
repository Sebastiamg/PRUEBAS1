<template>
<div class="le">
    <encabezado-curso titulo="Evaluaciones" subtitulo="Elige un libro o una asignatura para crear y revisar tus evaluaciones." icono="CheckSquareIcon" color="verde" :con-regresar="false" />

    <!-- Pestañas -->
    <div class="le-tabs" role="tablist">
        <button type="button" role="tab" class="le-tab" :class="{ 'le-tab-activa': tab === 'libros' }" :aria-selected="String(tab === 'libros')" @click="tab = 'libros'">
            <feather-icon icon="BookOpenIcon" svgClasses="w-4 h-4" /> Libros Prolipa
        </button>
        <button type="button" role="tab" class="le-tab" :class="{ 'le-tab-activa': tab === 'asignaturas' }" :aria-selected="String(tab === 'asignaturas')" @click="tab = 'asignaturas'">
            <feather-icon icon="FolderPlusIcon" svgClasses="w-4 h-4" /> Mis asignaturas
            <span v-if="asignaturas_docente.length" class="le-cuenta">{{ asignaturas_docente.length }}</span>
        </button>
        <button type="button" role="tab" class="le-tab" :class="{ 'le-tab-activa': tab === 'reporte' }" :aria-selected="String(tab === 'reporte')" @click="tab = 'reporte'">
            <feather-icon icon="BarChart2Icon" svgClasses="w-4 h-4" /> Reporte de evaluaciones
        </button>
    </div>

    <!-- LIBROS PROLIPA -->
    <section v-show="tab === 'libros'" role="tabpanel">
        <!-- Filtros: serie y área, en una fila cada uno (como en Mis libros) -->
        <div class="le-filtro">
            <span class="le-filtro-nombre">Serie</span>
            <p v-if="!series.length" class="le-vacio-mini">No hay series disponibles para ti.</p>
            <div v-else class="le-chips" role="group" aria-label="Series de Prolipa">
                <button v-for="item in series" :key="item.id_serie" type="button" class="le-chip le-capital" :class="{ 'le-chip-activo': serie_id == item.id_serie }" @click="elegirSerie(item)">{{ String(item.nombre_serie).toLowerCase() }}</button>
            </div>
        </div>
        <div v-if="serie_id && areas_activo == 1 && areas.length" class="le-filtro">
            <span class="le-filtro-nombre">Área</span>
            <div class="le-chips" role="group" aria-label="Áreas de la serie">
                <button v-for="(item, index) in areas" :key="index" type="button" class="le-chip le-capital" :class="{ 'le-chip-activo': area_ini == item.iniciales }" @click="elegirArea(item)">{{ areaNombre(item) }}</button>
            </div>
        </div>

        <div class="le-bloque">
            <h2 v-if="libros_area.length" class="le-grupo-titulo">{{ libros_area.length }} {{ libros_area.length === 1 ? 'libro' : 'libros' }}<span v-if="area_selected" class="le-capital"> · {{ area_selected.toLowerCase() }}</span></h2>
            <p v-if="cargandoLibros" class="le-vacio-mini">Cargando libros…</p>
            <div v-else-if="!libros_area.length" class="le-vacio">
                <span class="le-vacio-icono"><feather-icon icon="BookOpenIcon" svgClasses="w-6 h-6" /></span>
                <p class="le-vacio-titulo">{{ serie_id ? 'No hay libros para mostrar' : 'Aún no elegiste una serie' }}</p>
                <p class="le-desc">{{ serie_id ? 'Prueba con otra área o serie.' : 'Los libros aparecerán aquí cuando elijas una serie.' }}</p>
            </div>
            <ul v-else class="le-grid">
                <li v-for="(item, $index) in libros_area" :key="item.idlibro || $index">
                    <a href="#" class="le-libro" @click.prevent="ir_cursos_libro_eval(item)">
                        <span class="le-portada-caja">
                            <img v-if="item.weblibro != null" class="le-portada" :src="$data_url+'archivos/upload/libro/'+item.weblibro+'/'+item.portada" :alt="item.nombrelibro" loading="lazy" @error="$event.target.style.visibility = 'hidden'">
                            <img v-else class="le-portada" :src="$data_url+'tareas/img/'+item.portada" :alt="item.nombrelibro" loading="lazy" @error="$event.target.style.visibility = 'hidden'">
                        </span>
                        <span class="le-libro-cuerpo">
                            <span class="le-libro-nombre">{{ item.nombrelibro }}</span>
                            <span v-if="item.descripcionlibro" class="le-libro-desc">{{ item.descripcionlibro }}</span>
                        </span>
                    </a>
                </li>
            </ul>
        </div>
    </section>

    <!-- MIS ASIGNATURAS -->
    <section v-show="tab === 'asignaturas'" role="tabpanel">
        <p class="le-guia">Asignaturas que creaste tú. Entra a una para ver sus cursos y evaluaciones.</p>
        <div v-if="!asignaturas_docente.length" class="le-vacio">
            <span class="le-vacio-icono"><feather-icon icon="FolderPlusIcon" svgClasses="w-6 h-6" /></span>
            <p class="le-vacio-titulo">Todavía no creaste asignaturas</p>
            <p class="le-desc">Puedes crearlas desde «Mis libros › Mis asignaturas».</p>
        </div>
        <ul v-else class="le-propias">
            <li v-for="(item, $index) in asignaturas_docente" :key="item.idasignatura || $index" class="le-propia">
                <a href="#" class="le-propia-enlace" @click.prevent="irCursosAsigDocEval(item)">
                    <span class="le-propia-icono"><feather-icon icon="FolderIcon" svgClasses="w-5 h-5" /></span>
                    <span class="le-propia-texto">
                        <span class="le-propia-nombre">{{ item.nombreasignatura }}</span>
                        <span class="le-propia-sub">Asignatura creada por ti</span>
                    </span>
                </a>
                <button type="button" class="le-eliminar" title="Eliminar asignatura" aria-label="Eliminar asignatura" @click="idasignatura_doc = item.idasignatura; eliminarAsignatura()">
                    <feather-icon icon="Trash2Icon" svgClasses="w-4 h-4" />
                </button>
            </li>
        </ul>
    </section>

    <!-- REPORTE -->
    <section v-if="tab === 'reporte'" role="tabpanel">
        <EvaluacionesReportesVue :docente="usuario"/>
    </section>
</div>
</template>

<script>
import Vue from 'vue'
import axios from 'axios'
import vSelect from 'vue-select'
import 'vue-select/dist/vue-select.css';
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
const EvaluacionesReportesVue = () => import('../evaluaciones/reportes/EvaluacionesReportes.vue');
// Lo ya consultado se guarda mientras dure la sesión: al volver atrás la pantalla sale al instante
// y los datos se actualizan en segundo plano, sin la pantalla de carga
const MEMORIA = { usuario: null, series: null, asignaturas: null, areas: {}, libros: {} }
Vue.use(axios)
export default {
    components: {
        'v-select': vSelect,
        EvaluacionesReportesVue,
        EncabezadoCurso,
    },
    data() {
        return {
            tab: 'libros',
            cargandoLibros: false,
            serie_id: '',
            area_ini: '',
            activePrompt: false,
            activePrompt2: false,
            val: '',
            idlibro: '',
            valMultipe: {
                value1: '',
                value2: ''
            },
            select: [],
            libros: [],
            usuario: [],
            asignaturas_docente: [],
            variable_ejemplo: [],
            idasignatura_doc: '',
            series: [],
            areas: [],
            libros_area: [],
            colores: ['#E74C3C', '#8E44AD', '#3498DB', '#16A085', '#F7DC6F', '#E67E22', '#5D6D7E', '#273746'],
            serie_selected: '',
            area_selected: '',
            areas_activo: 1,
        }
    },
    computed: {
        validName() {
            return (this.valMultipe.value1.length > 0 && this.valMultipe.value2.length > 0)
        }
    },
    created() {
        this.usuario = JSON.parse(localStorage.getItem('usuario'));
        if (MEMORIA.usuario !== this.usuario.idusuario) {
            MEMORIA.usuario = this.usuario.idusuario
            MEMORIA.series = null; MEMORIA.asignaturas = null; MEMORIA.areas = {}; MEMORIA.libros = {}
        }
        if (MEMORIA.series) this.series = MEMORIA.series
        if (MEMORIA.asignaturas) this.asignaturas_docente = MEMORIA.asignaturas
    },
    async mounted() {
        localStorage.removeItem("tipo_asignatura");
        this.getAsignaturasDocente()
        // con datos recordados no se espera la respuesta: la pantalla se arma al instante
        if (MEMORIA.series) this.series_libros_doc(); else await this.series_libros_doc()

        // Para llegar a los libros con el menor número de clics:
        // se retoma la última serie y área vistas; si no hay, se abre la primera serie y su primera área
        let guardada = this.series.find(x => x.id_serie == localStorage.serie_selected)
        if (guardada) {
          this.area_ini = localStorage.area_selected || ''
          this.elegirSerie(guardada, true)
        } else if (this.series.length) {
          this.elegirSerie(this.series[0])
        }
    },
    methods: {
        async series_libros_doc(){
          let me = this
          await this.$http.get(this.$server_url+'series_libros_doc/' + me.usuario.idusuario)
          .then(function (response) {
              me.series = response.data
              MEMORIA.series = response.data
          })
          .catch(function (error) {
          })
        },
        elegirSerie(item, recordarArea){
          this.serie_selected = item.nombre_serie
          this.serie_id = item.id_serie
          if (!recordarArea) this.area_ini = ''
          this.area_selected = ''
          this.verAreasSerie(item.id_serie)
        },
        areaNombre(item){
          return String(item.nombre).replace(new RegExp('[0-9]','g'), '').trim().toLowerCase()
        },
        elegirArea(item){
          this.area_selected = (item.nombre.replace(new RegExp('[0-9]','g'), ''))
          this.area_ini = item.iniciales
          this.verLibrosArea(item.iniciales)
        },
        CrearAsignatura(){
            localStorage.setItem('idcurso', '');
            this.$router.push('/docente/curso/nuevo')
        },
        async getLibros() {
            let me = this;
            // me.$vs.loading();
            this.$http.get(this.$server_url+'libros?idusuario=' + me.usuario.idusuario+'&periodo_id='+localStorage.periodo_id)
                .then(function (response) {
                    me.libros = response.data
                    // me.$vs.loading.close();
                })
                .catch(function (error) {
                    // me.$vs.loading.close();
                })
        },
        async getAsignaturasDocente() {
            let me = this;
            const silencioso = !!MEMORIA.asignaturas
            if (!silencioso) me.$vs.loading();
            this.$http.get(this.$server_url+'asignaturas_crea_docente/' + me.usuario.idusuario)
                .then(function (response) {
                    me.asignaturas_docente = response.data
                    MEMORIA.asignaturas = response.data
                    if (!silencioso) me.$vs.loading.close();
                })
                .catch(function (error) {
                    if (!silencioso) me.$vs.loading.close();
                })
        },
        ir_cursos_libro_eval(item){
            let me = this
            localStorage.datoUser = localStorage.getItem("usuario");
            localStorage.idlibro = item.idlibro
            localStorage.nombrelibro = item.nombrelibro
            localStorage.idasignatura = item.idasignatura
            localStorage.nombreasignatura = item.nombreasignatura
            localStorage.tipo_asignatura = "prolipa"; //asignaturas de prolipa
            me.$router.push('/cursos_libro_evaluacion')
        },
        irCursosAsigDocEval(item){
            let me = this
            localStorage.idasignatura = item.idasignatura
            localStorage.nombreasignatura = item.nombreasignatura
            localStorage.tipo_asignatura = "docente";  //asignaturas creadas por el docente
            me.$router.push('/cursos_asig_doc_evaluacion')
        },
        eliminarAsignatura(){
            this.$vs.dialog({
                color: 'danger',
                title: `Eliminar asignatura`,
                text: 'Está seguro de eliminar esta asignatura?',
                accept: this.acceptAlert,
            })
        },
        acceptAlert() {
            let me = this;
            this.$http.get(this.$server_url+"deshabilitarasignatura/" + me.idasignatura_doc)
                .then(function (response) {
                    me.getAsignaturasDocente()
                    me.$vs.notify({
                        color: 'success',
                        title: 'Aceptado',
                        text: 'Asignatura eliminada'
                    })
                    me.getCurso();
                })
                .catch(function (error) {

                })
        },
        async verAreasSerie(id_serie){
          let me = this
          localStorage.serie_selected = id_serie
          if( id_serie == 6 ){
            me.area_selected = 'PLAN LECTOR'
            me.areas_activo = 0
            me.areas = []
            me.verLibrosSerie(id_serie)
            return
          }
          me.areas_activo = 1
          const guardadas = MEMORIA.areas[id_serie]
          // se abre el área recordada o, si no hay, la primera: los libros salen sin otro clic
          const abrirArea = () => {
            const ar = me.areas.find(x => x.iniciales == me.area_ini) || me.areas[0]
            if (ar) me.elegirArea(ar); else me.libros_area = []
          }
          if (guardadas) { me.areas = guardadas; abrirArea() }
          else { me.libros_area = []; me.$vs.loading() }
          await this.$http.get(this.$server_url+"ver_areas_serie/" + id_serie+'/'+me.usuario.idusuario)
          .then(function (res) {
              MEMORIA.areas[id_serie] = res.data
              if (me.serie_id != id_serie) { if (!guardadas) me.$vs.loading.close(); return }
              if (guardadas) { me.areas = res.data; return }
              me.areas = res.data
              me.$vs.loading.close()
              abrirArea()
          })
          .catch(function () { if (!guardadas) me.$vs.loading.close() })
        },
        async verLibrosArea(id_area){
          let me = this;
          localStorage.area_selected = id_area
          const serie = localStorage.serie_selected
          const clave = serie + '_' + id_area
          const guardados = MEMORIA.libros[clave]
          if (guardados) { me.libros_area = guardados; me.cargandoLibros = false }
          else { me.libros_area = []; me.cargandoLibros = true; me.$vs.loading() }
          let region = localStorage.region
          await this.$http.get(this.$server_url+'get_libros_area/' + me.usuario.idusuario+'/'+id_area+'/'+serie+'/'+region+'/'+localStorage.periodo_id)
          .then(function (response) {
              MEMORIA.libros[clave] = response.data
              if (!guardados) me.$vs.loading.close()
              // si mientras tanto eligió otra cosa, no se pisa lo que ve
              if (localStorage.serie_selected == serie && localStorage.area_selected == id_area) {
                me.libros_area = response.data
                me.cargandoLibros = false
              }
          })
          .catch(function () { if (!guardados) me.$vs.loading.close(); me.cargandoLibros = false })
        },
        async verLibrosSerie(id_serie){
          let me = this;
          const clave = 'serie_' + id_serie
          const guardados = MEMORIA.libros[clave]
          if (guardados) { me.libros_area = guardados; me.cargandoLibros = false }
          else { me.libros_area = []; me.cargandoLibros = true; me.$vs.loading() }
          let region = localStorage.region
          await this.$http.get(this.$server_url+'get_libros_serie/' + me.usuario.idusuario+'/'+id_serie+'/'+region+'/'+localStorage.periodo_id)
          .then(function (response) {
              MEMORIA.libros[clave] = response.data
              if (!guardados) me.$vs.loading.close()
              if (me.serie_id == id_serie) {
                me.libros_area = response.data
                me.cargandoLibros = false
              }
          })
          .catch(function () { if (!guardados) me.$vs.loading.close(); me.cargandoLibros = false })
        },
    },
}
</script>

<style scoped>
.le { max-width: 1200px; }
.le-capital { text-transform: capitalize; }
.le-desc { margin: 2px 0 0; font-size: 0.875rem; color: #64748b; }
.le-tabs { display: flex; gap: 4px; margin-bottom: 18px; overflow-x: auto; border-bottom: 1px solid #e2e8f0; scrollbar-width: none; }
.le-tabs::-webkit-scrollbar { display: none; }
.le-tab { display: inline-flex; align-items: center; gap: 8px; flex-shrink: 0; margin-bottom: -1px; padding: 10px 16px; font-size: 0.9rem; font-weight: 500; color: #64748b; background: none; border: 0; border-bottom: 2px solid transparent; cursor: pointer; transition: color 0.15s ease, border-color 0.15s ease; }
.le-tab:hover { color: #0f172a; }
.le-tab-activa { color: #0369a1; border-bottom-color: #0284c7; font-weight: 600; }
.le-cuenta { padding: 0 7px; font-size: 0.72rem; font-weight: 600; line-height: 1.4rem; color: #0369a1; background: #e0f2fe; border-radius: 999px; }
.le-filtro { display: flex; align-items: center; gap: 12px; margin-bottom: 10px; }
.le-filtro-nombre { flex-shrink: 0; width: 44px; font-size: 0.8rem; font-weight: 600; color: #64748b; }
.le-chips { display: flex; gap: 8px; padding-bottom: 2px; overflow-x: auto; scrollbar-width: none; -ms-overflow-style: none; }
.le-chips::-webkit-scrollbar { display: none; }
.le-chip { flex-shrink: 0; padding: 6px 12px; font-family: inherit; font-size: 0.875rem; font-weight: 500; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 999px; cursor: pointer; transition: border-color 0.15s ease, background 0.15s ease; }
.le-chip:hover { border-color: #cbd5e1; }
.le-chip-activo, .le-chip-activo:hover { color: #fff; background: #0284c7; border-color: #0284c7; }
.le-bloque { margin: 18px 0 22px; }
.le-grupo-titulo { margin: 0 0 12px; font-size: 0.875rem; font-weight: 600; color: #64748b; }
.le-guia { margin: 0 0 16px; font-size: 0.9rem; color: #64748b; }
.le-vacio-mini { margin: 0; font-size: 0.875rem; color: #94a3b8; }
.le-vacio { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 32px 16px; text-align: center; border: 1px dashed #cbd5e1; border-radius: 16px; background: #fff; }
.le-vacio-icono { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 999px; background: #f1f5f9; color: #94a3b8; }
.le-vacio-titulo { margin: 0; font-weight: 600; color: #334155; }
.le-grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }
.le-libro { display: flex; flex-direction: column; height: 100%; overflow: hidden; color: inherit; text-decoration: none; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease; }
.le-libro:hover { transform: translateY(-2px); border-color: #7dd3fc; box-shadow: 0 6px 18px rgba(15, 23, 42, 0.1); }
.le-portada-caja { display: block; aspect-ratio: 3 / 4; background: #f1f5f9; }
.le-portada { display: block; width: 100%; height: 100%; object-fit: contain; }
.le-libro-cuerpo { display: flex; flex-direction: column; gap: 4px; padding: 12px 14px 14px; }
.le-libro-nombre { font-size: 0.92rem; font-weight: 600; line-height: 1.3; color: #0f172a; }
.le-libro-desc { font-size: 0.78rem; line-height: 1.35; color: #64748b; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.le-propias { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr; gap: 12px; }
.le-propia { display: flex; align-items: center; gap: 8px; padding: 12px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); transition: border-color 0.2s ease, box-shadow 0.2s ease; }
.le-propia:hover { border-color: #7dd3fc; box-shadow: 0 6px 18px rgba(15, 23, 42, 0.08); }
.le-propia-enlace { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; color: inherit; text-decoration: none; }
.le-propia-icono { flex-shrink: 0; display: grid; place-items: center; width: 42px; height: 42px; color: #047857; background: #ecfdf5; border-radius: 12px; }
.le-propia-texto { min-width: 0; display: flex; flex-direction: column; }
.le-propia-nombre { font-size: 0.95rem; font-weight: 600; color: #0f172a; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.le-propia-sub { font-size: 0.78rem; color: #94a3b8; }
.le-eliminar { flex-shrink: 0; display: grid; place-items: center; width: 34px; height: 34px; color: #94a3b8; background: none; border: 1px solid transparent; border-radius: 10px; cursor: pointer; }
.le-eliminar:hover { color: #be123c; background: #fff1f2; border-color: #fecdd3; }
@media (min-width: 640px) { .le-grid { grid-template-columns: repeat(3, 1fr); } .le-propias { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1024px) { .le-grid { grid-template-columns: repeat(5, 1fr); } .le-propias { grid-template-columns: repeat(3, 1fr); } }
body.theme-dark .le-chip.le-chip-activo { color: #fff; background: #0284c7; border-color: #0284c7; }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .le-desc { color: #c2c6dc; }
body.theme-dark .le-tabs { border-bottom: 1px solid #414561; }
body.theme-dark .le-tab { color: #c2c6dc; }
body.theme-dark .le-tab:hover { color: #ebeefd; }
body.theme-dark .le-tab-activa { color: hsl(201,75%,74%); }
body.theme-dark .le-cuenta { color: hsl(201,75%,74%); background: hsla(204,94%,60%,.16); }
body.theme-dark .le-filtro-nombre { color: #c2c6dc; }
body.theme-dark .le-chip { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .le-chip:hover { border-color: #414561; }
body.theme-dark .le-grupo-titulo { color: #c2c6dc; }
body.theme-dark .le-guia { color: #c2c6dc; }
body.theme-dark .le-vacio-mini { color: #9aa3c7; }
body.theme-dark .le-vacio { border: 1px dashed #414561; background: #171e49; }
body.theme-dark .le-vacio-icono { background: #222a5c; color: #9aa3c7; }
body.theme-dark .le-vacio-titulo { color: #ebeefd; }
body.theme-dark .le-libro { background: #171e49; border: 1px solid #414561; }
body.theme-dark .le-libro:hover { border-color: hsla(199,70%,60%,.45); }
body.theme-dark .le-portada-caja { background: #222a5c; }
body.theme-dark .le-libro-nombre { color: #ebeefd; }
body.theme-dark .le-libro-desc { color: #c2c6dc; }
body.theme-dark .le-propia { background: #171e49; border: 1px solid #414561; }
body.theme-dark .le-propia:hover { border-color: hsla(199,70%,60%,.45); }
body.theme-dark .le-propia-icono { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); }
body.theme-dark .le-propia-nombre { color: #ebeefd; }
body.theme-dark .le-propia-sub { color: #9aa3c7; }
body.theme-dark .le-eliminar { color: #9aa3c7; }
body.theme-dark .le-eliminar:hover { color: hsl(345,75%,74%); background: hsla(356,100%,60%,.16); border-color: hsla(353,70%,60%,.45); }
/* ==== fin modo oscuro ==== */
</style>
