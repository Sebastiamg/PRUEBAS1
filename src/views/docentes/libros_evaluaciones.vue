<template>
<div class="le">
    <encabezado-curso titulo="Evaluaciones" subtitulo="Elige un libro o una asignatura para crear y revisar tus evaluaciones." icono="CheckSquareIcon" color="verde" :con-regresar="false" />

    <!-- Pestañas -->
    <vs-tabs v-model="tabIdx" color="primary" class="le-tabs" alignment="left">
        <vs-tab label="Libros Prolipa" icon-pack="feather" icon="icon-book-open"></vs-tab>
        <vs-tab :label="'Mis asignaturas' + (asignaturas_docente.length ? ' (' + asignaturas_docente.length + ')' : '')" icon-pack="feather" icon="icon-folder-plus"></vs-tab>
        <vs-tab label="Reporte de evaluaciones" icon-pack="feather" icon="icon-bar-chart-2"></vs-tab>
    </vs-tabs>

    <!-- LIBROS PROLIPA -->
    <section v-show="tab === 'libros'">
        <!-- Filtros: serie y área, en una fila cada uno (como en Mis libros) -->
        <div class="le-filtro">
            <span class="le-filtro-nombre">Serie</span>
            <p v-if="!series.length" class="le-vacio-mini">No hay series disponibles para ti.</p>
            <fila-desplazable v-else class="le-chips" aria-label="Series de Prolipa">
                <vs-button v-for="item in series" :key="item.id_serie" color="primary" class="le-capital" :type="serie_id == item.id_serie ? 'filled' : 'border'" :aria-pressed="String(serie_id == item.id_serie)" @click="elegirSerie(item)">{{ nombreSerie(item.nombre_serie) }}</vs-button>
            </fila-desplazable>
        </div>
        <div v-if="serie_id && areas_activo == 1 && areas.length" class="le-filtro">
            <span class="le-filtro-nombre">Área</span>
            <fila-desplazable class="le-chips" aria-label="Áreas de la serie">
                <vs-button v-for="(item, index) in areas" :key="index" color="primary" class="le-capital" :type="area_ini == item.iniciales ? 'filled' : 'border'" :aria-pressed="String(area_ini == item.iniciales)" @click="elegirArea(item)">{{ areaNombre(item) }}</vs-button>
            </fila-desplazable>
        </div>

        <div class="le-bloque">
            <h2 v-if="libros_area.length" class="le-grupo-titulo">{{ libros_area.length }} {{ libros_area.length === 1 ? 'libro' : 'libros' }}<span v-if="area_selected" class="le-capital"> · {{ area_selected.toLowerCase() }}</span></h2>
            <p v-if="cargandoLibros" class="le-vacio-mini">Cargando libros…</p>
            <vx-card v-else-if="!libros_area.length">
                <div class="le-vacio">
                    <feather-icon icon="BookOpenIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="{ background: 'rgba(var(--vs-primary),.15)' }" />
                    <p class="le-vacio-titulo">{{ serie_id ? 'No hay libros para mostrar' : 'Aún no elegiste una serie' }}</p>
                    <p class="le-desc">{{ serie_id ? 'Prueba con otra área o serie.' : 'Los libros aparecerán aquí cuando elijas una serie.' }}</p>
                </div>
            </vx-card>
            <ul v-else class="le-grid">
                <li v-for="(item, $index) in libros_area" :key="item.idlibro || $index" class="le-item">
                    <vx-card class="le-libro" role="button" tabindex="0" :aria-label="'Abrir ' + item.nombrelibro" @click="ir_cursos_libro_eval(item)" @keyup.enter.self="ir_cursos_libro_eval(item)">
                        <template slot="no-body">
                            <div class="le-portada-caja">
                                <img v-if="item.weblibro != null" class="le-portada" :src="$data_url+'archivos/upload/libro/'+item.weblibro+'/'+item.portada" :alt="item.nombrelibro" loading="lazy" @error="$event.target.style.visibility = 'hidden'">
                                <img v-else class="le-portada" :src="$data_url+'tareas/img/'+item.portada" :alt="item.nombrelibro" loading="lazy" @error="$event.target.style.visibility = 'hidden'">
                            </div>
                            <div class="le-libro-cuerpo">
                                <span class="le-libro-nombre">{{ item.nombrelibro }}</span>
                                <span v-if="item.descripcionlibro" class="le-libro-desc">{{ item.descripcionlibro }}</span>
                            </div>
                        </template>
                    </vx-card>
                </li>
            </ul>
        </div>
    </section>

    <!-- MIS ASIGNATURAS -->
    <section v-show="tab === 'asignaturas'">
        <p class="le-guia">Asignaturas que creaste tú. Entra a una para ver sus cursos y evaluaciones.</p>
        <vx-card v-if="!asignaturas_docente.length">
            <div class="le-vacio">
                <feather-icon icon="FolderPlusIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="{ background: 'rgba(var(--vs-primary),.15)' }" />
                <p class="le-vacio-titulo">Todavía no creaste asignaturas</p>
                <p class="le-desc">Puedes crearlas desde «Mis libros › Mis asignaturas».</p>
            </div>
        </vx-card>
        <ul v-else class="le-propias">
            <li v-for="(item, $index) in asignaturas_docente" :key="item.idasignatura || $index">
                <vx-card class="le-propia">
                    <feather-icon icon="FolderIcon" svgClasses="w-5 h-5" class="le-propia-icono p-3 inline-flex rounded-full text-success" :style="{ background: 'rgba(var(--vs-success),.15)' }" />
                    <div class="le-propia-texto" role="button" tabindex="0" @click="irCursosAsigDocEval(item)" @keyup.enter.self="irCursosAsigDocEval(item)">
                        <span class="le-propia-nombre">{{ item.nombreasignatura }}</span>
                        <span class="le-propia-sub">Asignatura creada por ti</span>
                    </div>
                    <vs-button color="danger" type="border" icon-pack="feather" icon="icon-trash-2" title="Eliminar asignatura" aria-label="Eliminar asignatura" @click="idasignatura_doc = item.idasignatura; eliminarAsignatura()" />
                </vx-card>
            </li>
        </ul>
    </section>

    <!-- REPORTE -->
    <section v-if="tab === 'reporte'">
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
        // pestaña activa (0 libros, 1 asignaturas, 2 reporte) para vs-tabs
        tabIdx: {
            get() { return ['libros', 'asignaturas', 'reporte'].indexOf(this.tab) },
            set(i) { this.tab = ['libros', 'asignaturas', 'reporte'][i] || 'libros' },
        },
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
        // el nombre viene en minúscula y pegado (planlector): se muestra separado
        nombreSerie(n) {
            return String(n || '').toLowerCase().replace(/\bplanlector\b/g, 'plan lector')
        },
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
                acceptText: 'Eliminar',
                cancelText: 'Cancelar',
                text: '¿Seguro que quieres eliminar esta asignatura?',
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
/* Solo acomodo (flex/grid/espaciado); el aspecto lo ponen los componentes Vuexy */
.le { max-width: 1200px; }
.le-capital { text-transform: capitalize; }
.le-desc { margin: 2px 0 0; font-size: 0.875rem; opacity: 0.7; }
.le-tabs { margin-bottom: 18px; }
.le-filtro { display: flex; align-items: center; gap: 12px; margin-bottom: 10px; }
.le-filtro-nombre { flex-shrink: 0; width: 44px; font-size: 0.8rem; font-weight: 600; opacity: 0.7; }
.le-chips { flex: 1; min-width: 0; }
.le-bloque { margin: 18px 0 22px; }
.le-grupo-titulo { margin: 0 0 12px; font-size: 0.875rem; font-weight: 600; opacity: 0.7; }
.le-guia { margin: 0 0 16px; font-size: 0.9rem; opacity: 0.7; }
.le-vacio-mini { margin: 0; font-size: 0.875rem; opacity: 0.6; }
.le-vacio { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 16px; text-align: center; }
.le-vacio-titulo { margin: 0; font-weight: 600; }
.le-grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }
.le-item { display: flex; }
.le-libro { width: 100%; margin-bottom: 0; cursor: pointer; transition: box-shadow 0.2s ease, transform 0.2s ease; }
.le-libro:hover { transform: translateY(-2px); box-shadow: 0 8px 22px rgba(15, 23, 42, 0.14); }
.le-libro:focus-visible { outline: 2px solid rgba(var(--vs-primary), 1); outline-offset: 2px; }
.le-libro >>> .vx-card__body { display: flex; flex-direction: column; height: 100%; padding: 0; border-radius: inherit; overflow: hidden; }
.le-portada-caja { display: block; aspect-ratio: 3 / 4; background: #f1f5f9; }
.le-portada { display: block; width: 100%; height: 100%; object-fit: contain; }
.le-libro-cuerpo { display: flex; flex-direction: column; gap: 4px; padding: 12px 14px 14px; }
.le-libro-nombre { font-size: 0.92rem; font-weight: 600; line-height: 1.3; }
.le-libro-desc { font-size: 0.78rem; line-height: 1.35; opacity: 0.7; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.le-propias { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr; gap: 12px; }
.le-propia { margin: 0; }
.le-propia >>> .vx-card__body { display: flex; align-items: center; gap: 12px; padding: 12px 14px; }
.le-propia-icono { flex-shrink: 0; }
.le-propia-texto { flex: 1; min-width: 0; display: flex; flex-direction: column; cursor: pointer; }
.le-propia-nombre { font-size: 0.95rem; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.le-propia-sub { font-size: 0.78rem; opacity: 0.6; }
@media (min-width: 640px) { .le-grid { grid-template-columns: repeat(3, 1fr); } .le-propias { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1024px) { .le-grid { grid-template-columns: repeat(5, 1fr); } .le-propias { grid-template-columns: repeat(3, 1fr); } }
@media (prefers-reduced-motion: reduce) { .le-libro { transition: none; } .le-libro:hover { transform: none; } }

/* ==== modo oscuro (solo lo propio: fondo de la portada) ==== */
body.theme-dark .le-portada-caja { background: #222a5c; }
/* ==== fin modo oscuro ==== */
</style>
