<template>
    <div class="tm">
        <encabezado-curso titulo="Temas" subtitulo="Organiza las preguntas de tus evaluaciones por tema, unidad y destreza." icono="TagIcon" color="violeta" regresar-a="/bancopreguntas">
            <button v-if="Filtroasignatura" type="button" class="tm-btn tm-btn-pri" @click="abrirModalCrear()">
                <feather-icon icon="PlusIcon" svgClasses="w-4 h-4" /> Crear tema
            </button>
        </encabezado-curso>

        <!-- Asignatura -->
        <div class="tm-tarjeta tm-filtro">
            <label class="tm-label" for="tm-asignatura">Asignatura</label>
            <v-select
                input-id="tm-asignatura"
                v-model="Filtroasignatura"
                :options="asignaturas"
                placeholder="Elige una asignatura para ver sus temas…"
                :dir="$vs.rtl ? 'rtl' : 'ltr'"
                @input="onAsignaturaChange()"
            />
        </div>

        <!-- Sin asignatura -->
        <div v-if="!Filtroasignatura" class="tm-estado">
            <span class="tm-estado-icono"><feather-icon icon="TagIcon" svgClasses="w-6 h-6" /></span>
            <p class="tm-estado-titulo">Elige una asignatura para comenzar</p>
            <p class="tm-desc">Aquí verás y gestionarás los temas de esa asignatura.</p>
        </div>

        <template v-else>
            <!-- Barra de herramientas -->
            <div class="tm-barra">
                <p class="tm-total">{{ temas.length }} {{ temas.length === 1 ? 'tema' : 'temas' }} · <span class="tm-asig">{{ Filtroasignatura.label }}</span></p>
                <div class="tm-barra-acciones">
                    <div v-if="temas.length > 6" class="tm-buscar">
                        <feather-icon icon="SearchIcon" svgClasses="w-4 h-4" class="tm-buscar-icono" />
                        <input v-model="texto" type="search" class="tm-buscar-input" placeholder="Buscar tema…" aria-label="Buscar tema">
                    </div>
                    <button type="button" class="tm-btn tm-btn-sec" @click="$router.push('/bancopreguntas')"><feather-icon icon="EditIcon" svgClasses="w-4 h-4" /> Crear preguntas</button>
                    <button type="button" class="tm-btn tm-btn-sec" title="Volver a cargar los temas" @click="filtroTemas()"><feather-icon icon="RefreshCwIcon" svgClasses="w-4 h-4" /> Refrescar</button>
                    <button v-if="temas.length > 0" type="button" class="tm-btn tm-btn-sec" @click="exportarTemas"><feather-icon icon="DownloadIcon" svgClasses="w-4 h-4" /> Exportar Excel</button>
                </div>
            </div>

            <div v-if="!temas.length" class="tm-estado">
                <span class="tm-estado-icono"><feather-icon icon="TagIcon" svgClasses="w-6 h-6" /></span>
                <p class="tm-estado-titulo">Esta asignatura aún no tiene temas</p>
                <p class="tm-desc">Pulsa «Crear tema» para agregar el primero.</p>
            </div>
            <div v-else-if="!filtrados.length" class="tm-estado">
                <p class="tm-estado-titulo">No hay temas que coincidan con la búsqueda</p>
            </div>
            <template v-else>
                <ul class="tm-lista">
                    <li v-for="tr in visibles" :key="tr.id" class="tm-item">
                        <span class="tm-item-icono"><feather-icon icon="TagIcon" svgClasses="w-5 h-5" /></span>
                        <div class="tm-item-texto">
                            <h3 class="tm-item-nombre">{{ tr.label }}</h3>
                            <p class="tm-chips">
                                <span class="tm-chip tm-chip-azul">Unidad {{ tr.unidad }}</span>
                                <span v-if="tr.clasificacion && tr.clasificacion != 'null'" class="tm-chip tm-chip-verde" :title="tr.clasificacion">{{ tr.clasificacion }}</span>
                                <span class="tm-chip">#{{ tr.id }}</span>
                            </p>
                        </div>
                        <div class="tm-item-acciones">
                            <button type="button" class="tm-btn tm-btn-sec" title="Editar tema" @click="editarFormulario(tr); popupEditTema=true"><feather-icon icon="EditIcon" svgClasses="w-4 h-4" /> Editar</button>
                            <button type="button" class="tm-icono-btn" title="Eliminar tema" aria-label="Eliminar tema" @click="id_tema=tr.id; itemTemas=tr; openConfirm();"><feather-icon icon="Trash2Icon" svgClasses="w-4 h-4" /></button>
                        </div>
                    </li>
                </ul>
                <div v-if="totalPaginas > 1" class="tm-pag" role="navigation" aria-label="Paginación">
                    <button type="button" class="tm-pag-btn" :disabled="pagina === 1" aria-label="Página anterior" @click="pagina--"><feather-icon icon="ChevronLeftIcon" svgClasses="w-4 h-4" /></button>
                    <span class="tm-pag-texto">Página {{ pagina }} de {{ totalPaginas }}</span>
                    <button type="button" class="tm-pag-btn" :disabled="pagina === totalPaginas" aria-label="Página siguiente" @click="pagina++"><feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" /></button>
                </div>
            </template>
        </template>

        <!-- Modal agregar -->
        <vs-popup class="tm-popup" title="Agregar tema" :active.sync="popupAddTema">
            <div class="tm-form">
                <div class="tm-campo">
                    <label class="tm-label" for="tm-nombre">Nombre del tema *</label>
                    <input id="tm-nombre" v-model="tema.nombre" type="text" class="tm-input" placeholder="Nombre del tema" autocomplete="off">
                </div>
                <div class="tm-campo">
                    <label class="tm-label">Asignatura</label>
                    <v-select v-model="tema.asignatura" :options="asignaturas" :dir="$vs.rtl ? 'rtl' : 'ltr'" @input="getUnidadesAsignatura()" disabled />
                    <span class="tm-ayuda">La asignatura se elige en el filtro de la pantalla.</span>
                </div>
                <div class="tm-campo">
                    <label class="tm-label">Unidad *</label>
                    <v-select v-model="tema.unidad" :options="unidades_asignatura" placeholder="Elige la unidad" :dir="$vs.rtl ? 'rtl' : 'ltr'" />
                </div>
                <div class="tm-campo">
                    <label class="tm-label" for="tm-destreza">Destreza / indicador (opcional)</label>
                    <input id="tm-destreza" v-model="tema.clasificacion" type="text" class="tm-input" placeholder="Ej.: LL.3.1.1" autocomplete="off">
                </div>
                <div class="tm-form-pie">
                    <button type="button" class="tm-btn tm-btn-sec" @click="popupAddTema = false">Cancelar</button>
                    <button type="button" class="tm-btn tm-btn-pri" @click="agregar()"><feather-icon icon="SaveIcon" svgClasses="w-4 h-4" /> Guardar</button>
                </div>
            </div>
        </vs-popup>

        <!-- Modal editar -->
        <vs-popup class="tm-popup" title="Editar tema" :active.sync="popupEditTema">
            <div class="tm-form">
                <div class="tm-campo">
                    <label class="tm-label" for="tm-nombre-ed">Nombre del tema *</label>
                    <input id="tm-nombre-ed" v-model="tema.nombre" type="text" class="tm-input" placeholder="Nombre del tema" autocomplete="off">
                </div>
                <div class="tm-campo">
                    <label class="tm-label">Asignatura</label>
                    <v-select v-model="tema.asignatura" :options="asignaturas" :dir="$vs.rtl ? 'rtl' : 'ltr'" @input="getUnidadesAsignatura()" disabled />
                </div>
                <div class="tm-campo">
                    <label class="tm-label">Unidad *</label>
                    <v-select v-model="tema.unidad" :options="unidades_asignatura" :dir="$vs.rtl ? 'rtl' : 'ltr'" />
                </div>
                <div class="tm-campo">
                    <label class="tm-label" for="tm-destreza-ed">Destreza / indicador (opcional)</label>
                    <input id="tm-destreza-ed" v-model="tema.clasificacion" type="text" class="tm-input" placeholder="Ej.: LL.3.1.1" autocomplete="off">
                </div>
                <div class="tm-form-pie">
                    <button type="button" class="tm-btn tm-btn-sec" @click="popupEditTema = false">Cancelar</button>
                    <button type="button" class="tm-btn tm-btn-pri" @click="editarTema(tema)"><feather-icon icon="SaveIcon" svgClasses="w-4 h-4" /> Guardar cambios</button>
                </div>
            </div>
        </vs-popup>
    </div>
</template>
<script>
    import flatPickr from 'vue-flatpickr-component';
    import 'flatpickr/dist/flatpickr.css';
    import Vue from 'vue'
    import axios from 'axios'
    import vSelect from 'vue-select'
    import moment from 'moment'
    import Codigosmix from "@/mixins/Codigosmix";
    import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
    export default {
        mixins: [Codigosmix],
        data(){
            return {
                temas: [],
                tema: {nombre: '', asignatura: '', unidad: '', clasificacion: ''},
                temaBuscar: null,
                asignaturas: [],
                asignatura: {id: '', label: ''},
                editarActivo: false,
                temaSelected: [],
                asignaturaSelected: {id: '', label: ''},
                popupAddTema: false,
                popupEditTema: false,
                usuario: [],
                docente: null,
                unidades: [
                    {
                    id: "1", label: "Unidad 1", }, { id: "2", label: "Unidad 2", }, { id: "3", label: "Unidad 3", }, { id: "4", label: "Unidad 4", }, { id: "5", label: "Unidad 5", }, { id: "6", label: "Unidad 6", }, { id: "7", label: "Unidad 7", }, { id: "8", label: "Unidad 8", }, { id: "9", label: "Unidad 9", }, { id: "10", label: "Unidad 10",
                    },
                ],
                unidades_asignatura: [],
                id_tema: '',
                itemTemas: [],
                Filtroasignatura:'',
                texto: '',
                pagina: 1,
                porPagina: 25,
            }
        },
        components: {
            'v-select': vSelect,
            flatPickr,
            EncabezadoCurso,
        },
        computed: {
            // búsqueda y paginación del listado (solo presentación)
            filtrados(){
                const t = this.texto.trim().toLowerCase()
                if (!t) return this.temas
                return this.temas.filter(x => [x.label, x.unidad, x.clasificacion, x.id].some(v => String(v == null ? '' : v).toLowerCase().includes(t)))
            },
            totalPaginas(){ return Math.max(1, Math.ceil(this.filtrados.length / this.porPagina)) },
            visibles(){ return this.filtrados.slice((this.pagina - 1) * this.porPagina, this.pagina * this.porPagina) },
        },
        watch: {
            texto(){ this.pagina = 1 },
            temas(){ if (this.pagina > this.totalPaginas) this.pagina = this.totalPaginas },
        },
        async created(){
            this.usuario = JSON.parse(localStorage.getItem('usuario'));
            this.docente = this.usuario.idusuario
            this.verTemas();
        },
        methods: {
            onResize() {
            if (window.innerWidth < 769)
                this.isMobile = true;
            else
                this.isMobile = false;
            },
            limpiar(){
                this.tema.nombre = '';
                // Mantener la asignatura seleccionada del filtro
                this.tema.asignatura = this.Filtroasignatura;
                this.tema.unidad = '';
                this.tema.clasificacion = '';
            },
            verTemas(){
                let me = this
                if( localStorage.idasignatura ){
                    this.tema.asignatura = {id: localStorage.idasignatura, label: localStorage.nombreasignatura}
                }
                // me.$vs.loading()
                switch (this.usuario.id_group) {
                    case 1 || 5:
                        // this.$http.get(this.$server_url+'tema').then(res => {
                        //     this.temas = res.data;
                        // }).then(res => {
                        //     this.$vs.loading.close()
                        // }),
                        this.$http.get(this.$server_url+'asignaturasDoc/0').then(res => {
                            this.asignaturas = res.data;
                        })
                        break;
                    default:
                        this.$http.get(this.$server_url+'tema/'+this.usuario.idusuario).then(res => {
                            this.temas = res.data;
                        }).then(res => {
                            this.$vs.loading.close()
                        }),
                        this.$http.get(this.$server_url+'asignaturasCreaDoc/'+this.usuario.idusuario).then(res => {
                            this.asignaturas = res.data;
                        })
                        break;
                }

            },
            filtroTemas(){
                let me = this;
                me.temas = []
                if(me.Filtroasignatura == null || me.Filtroasignatura == undefined || me.Filtroasignatura == ""){
                    return;
                }
                me.$vs.loading();
                this.$http.get(this.$server_url+'tema?byAsignatura=yes&asignatura='+me.Filtroasignatura.idasignatura).then(res => {
                    me.$vs.loading.close();
                    this.temas = res.data;
                }).then(res => {
                    this.$vs.loading.close()
                });
            },
            onAsignaturaChange(){
                // Filtrar temas y pre-seleccionar asignatura para crear
                this.filtroTemas();
                this.tema.asignatura = this.Filtroasignatura;
                this.getUnidadesAsignatura();
            },
            abrirModalCrear(){
                this.limpiar();
                // La asignatura ya está pre-seleccionada desde onAsignaturaChange
                this.popupAddTema = true;
            },
            agregar(){//datos que se obtienen de los inputs
                if(this.tema.nombre.trim() === '' || this.tema.unidad === ''){
                    this.$vs.notify({
                        text:'Debe completar todos los campos antes de guardar',
                        color:'warning',
                        iconPack: 'feather',
                        icon:'icon-check'})
                    return;
                }
                
                let id_unidad = '';
                let num_unidad = '';
                
                // Si la unidad tiene la propiedad 'unidad' (viene de la BD)
                if(this.tema.unidad.unidad !== undefined && this.tema.unidad.unidad !== null){
                    num_unidad = this.tema.unidad.unidad;
                    id_unidad = this.tema.unidad.id || '';
                } else {
                    // Si la unidad NO tiene la propiedad 'unidad' (es una unidad genérica 1-10)
                    num_unidad = this.tema.unidad.id;
                    id_unidad = '';
                }
                
                let formData = new FormData();
                    formData.append('nombre', this.tema.nombre);
                    formData.append('asignatura', this.tema.asignatura.id);
                    formData.append('unidad', num_unidad);
                    formData.append('id_unidad', id_unidad);
                    formData.append('clasificacion', this.tema.clasificacion);
                    formData.append('idusuario', this.docente);
                    formData.append('estado', 1);
                this.$vs.loading()
                this.$http.post(this.$server_url+'tema', formData)
                .then(res => {
                    this.filtroTemas() // Actualizar lista filtrada por asignatura
                    this.popupAddTema = false
                    this.$vs.loading.close()
                    this.$vs.notify({
                    text:'Tema guardado exitosamente',
                    color:'success',
                    iconPack: 'feather',
                    icon:'icon-check'})
                })
            },
            openConfirm() {
                this.$vs.dialog({
                    type: 'confirm',
                    color: 'danger',
                    title: `Confirmar`,
                    text: '¿Está seguro de eliminar este tema y todas las preguntas que contenga?',
                    accept: this.eliminarTema
                })
            },
            getUnidadesAsignatura(){
                let me = this;
                me.unidades_asignatura = []
                return this.$http.get(this.$server_url+'unidades_asignatura/' + me.tema.asignatura.id)
                .then(res => {
                    if( res.data.length > 0 ){
                        me.unidades_asignatura = res.data
                    }else{
                        me.unidades_asignatura = me.unidades
                    }
                    return res;
                })
                .catch(function (error) {
                    console.log(error);
                })
            },
            eliminarTema(){
                let me = this;
                let formData = new FormData();
                    formData.append('id_tema', me.id_tema);
                    formData.append('idusuario', me.usuario.idusuario);
                this.$http.post(this.$server_url+'eliminar_tema', formData).then(() => {
                    me.removeItemFromArr(me.temas, me.itemTemas)
                })
                .catch(function (error) {
                    console.log(error);
                })
            },
            removeItemFromArr (arr, item) {
                const i = arr.indexOf(item)
                arr.splice(i, 1)
            },
            editarFormulario(item){
                this.asignaturaSelected = {id: item.id_asignatura, label: item.nombreasignatura};
                this.tema.nombre = item.label;//nombre_tema=label
                this.tema.asignatura = {id: item.id_asignatura, label: item.nombreasignatura};
                this.tema.id = item.id;
                this.tema.clasificacion = item.clasificacion;
                this.editarActivo = true;//activa el form editar
                
                // Cargar unidades y luego asignar la unidad correcta
                this.getUnidadesAsignatura().then(() => {
                    // Buscar la unidad en el array de unidades cargadas
                    const unidadEncontrada = this.unidades_asignatura.find(u => {
                        // Si la unidad tiene id (viene de BD), comparar por id
                        if(u.id && item.id_unidad) {
                            return u.id == item.id_unidad;
                        }
                        // Si no tiene id (son las genéricas 1-10), comparar por número de unidad
                        return u.id == item.unidad || u.unidad == item.unidad;
                    });
                    
                    // Si se encuentra la unidad, asignarla; si no, crear objeto genérico
                    if(unidadEncontrada) {
                        this.tema.unidad = unidadEncontrada;
                    } else {
                        this.tema.unidad = {id: item.id_unidad, label: 'Unidad '+item.unidad, unidad: item.unidad};
                    }
                });
            },
            editarTema(item){
                let id_unidad = '';
                let num_unidad = '';
                
                // Si la unidad tiene la propiedad 'unidad' (viene de la BD)
                if(this.tema.unidad.unidad !== undefined && this.tema.unidad.unidad !== null){
                    num_unidad = this.tema.unidad.unidad;
                    id_unidad = this.tema.unidad.id || '';
                } else {
                    // Si la unidad NO tiene la propiedad 'unidad' (es una unidad genérica 1-10)
                    num_unidad = this.tema.unidad.id;
                    id_unidad = '';
                }
                
                let formData = new FormData();
                    formData.append('id', item.id);
                    formData.append('nombre', this.tema.nombre);
                    formData.append('asignatura', this.tema.asignatura.id);
                    formData.append('unidad', num_unidad);
                    formData.append('id_unidad', id_unidad);
                    formData.append('clasificacion', this.tema.clasificacion);
                    formData.append('idusuario', this.docente);
                    formData.append('estado', 1);
                this.$vs.loading()
                this.$http.post(this.$server_url+`tema`, formData).then(res => {
                    const index = this.temas.findIndex(
                        temaBuscar => temaBuscar.id === res.data.id)
                    this.tema[index] = res.data;
                    this.filtroTemas() // Actualizar lista filtrada por asignatura
                    this.editarActivo = false;
                    this.popupEditTema = false
                    this.$vs.loading.close()
                    this.$vs.notify({
                    text:'Tema editado exitosamente',
                    color:'success',
                    iconPack: 'feather',
                    icon:'icon-check'})

                });
            },
            // exportarTemas(){
            //     let me = this;
            //     let headers = ['nombre_tema','id_asignatura','unidad','destreza']
            //     let fieldKeys = ['label','id_asignatura','unidad','clasificacion']
            //     let nombrearchivo = 'Temas_'+this.Filtroasignatura.label
            //     me.m_exportTodo(headers,fieldKeys,me.temas,nombrearchivo)
            // },

            exportarTemas() {
              let me = this;
              let headers = ['nombre_tema', 'id_asignatura', 'unidad', 'destreza'];
              let fieldKeys = ['label', 'id_asignatura', 'unidad', 'clasificacion'];
              let nombrearchivo = 'Temas_' + this.Filtroasignatura.label;

              // Hacer copia del array y limpiar campos null/undefined
              let temasProcesados = [...me.temas].map(tema => {
                  return {
                      ...tema,
                      clasificacion: (tema.clasificacion == 'null' || tema.clasificacion === undefined) ? '' : tema.clasificacion
                  };
              });

              me.m_exportTodo(headers, fieldKeys, temasProcesados, nombrearchivo);
            }


        },
    }
</script>
<style>
/* Ventanas de crear y editar tema */
.tm-popup .vs-popup { width: 520px; max-width: 96vw; border-radius: 16px; overflow: visible; background: #fff; }
.tm-popup .vs-popup--header { border-radius: 16px 16px 0 0; background: #fff; border-bottom: 1px solid #e2e8f0; }
.tm-popup .vs-popup--content { overflow: visible; margin: 0; padding: 18px 24px 22px; width: auto; border-radius: 0 0 16px 16px; }
.tm-popup .vs-popup--title h3 { font-size: 1.05rem; font-weight: 600; color: #0f172a; }
.tm-popup .vs__dropdown-menu, .tm .vs__dropdown-menu { z-index: 9999; max-height: 300px; }
body.theme-dark .tm-popup .vs-popup, body.theme-dark .tm-popup .vs-popup--content, body.theme-dark .tm-popup .vs-popup--header { background: #171e49 !important; }
body.theme-dark .tm-popup .vs__actions button, body.theme-dark .tm-popup .vs__clear, body.theme-dark .tm .vs__actions button, body.theme-dark .tm .vs__clear { background: transparent !important; border: 0 !important; box-shadow: none !important; }
body.theme-dark .tm .vs__clear svg, body.theme-dark .tm .vs__open-indicator, body.theme-dark .tm-popup .vs__open-indicator { fill: #c2c6dc !important; }
body.theme-dark .tm .vs--disabled .vs__actions *, body.theme-dark .tm-popup .vs--disabled .vs__actions *, body.theme-dark .tm-popup .vs--disabled .feather-icon { background: transparent !important; }
body.theme-dark .tm .vs__search, body.theme-dark .tm-popup .vs__search { color: #ebeefd; background: transparent; }
body.theme-dark .tm-popup .vs--disabled .vs__dropdown-toggle { opacity: .7; }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .tm-popup .vs-popup { background: #171e49; }
body.theme-dark .tm-popup .vs-popup--header { background: #171e49; border-bottom: 1px solid #414561; }
body.theme-dark .tm-popup .vs-popup--title h3 { color: #ebeefd; }
/* ==== fin modo oscuro ==== */
</style>

<style scoped>
.tm { color: #0f172a; }
.tm-label { display: block; margin-bottom: 6px; font-size: 0.8rem; font-weight: 600; color: #475569; }
.tm-desc { margin: 2px 0 0; font-size: 0.875rem; color: #64748b; }
.tm-tarjeta { padding: 16px 18px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.tm-filtro { margin-bottom: 18px; max-width: 520px; }
.tm-btn { display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 14px; font-family: inherit; font-size: 0.85rem; font-weight: 600; border-radius: 10px; border: 1px solid transparent; cursor: pointer; transition: background 0.15s ease, border-color 0.15s ease; white-space: nowrap; }
.tm-btn-pri { color: #fff; background: #0284c7; }
.tm-btn-pri:hover { background: #0369a1; }
.tm-btn-sec { color: #334155; background: #fff; border-color: #cbd5e1; }
.tm-btn-sec:hover { background: #f1f5f9; }
.tm-barra { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 14px; }
.tm-total { margin: 0; font-size: 0.875rem; font-weight: 600; color: #64748b; }
.tm-asig { color: #0369a1; }
.tm-barra-acciones { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.tm-buscar { position: relative; }
.tm-buscar-icono { position: absolute; left: 10px; top: 50%; transform: translateY(-50%); color: #94a3b8; pointer-events: none; }
.tm-buscar-input { width: 200px; height: 36px; padding: 0 12px 0 32px; font-family: inherit; font-size: 0.85rem; color: #0f172a; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; outline: none; }
.tm-buscar-input:focus { border-color: #0284c7; box-shadow: 0 0 0 3px rgba(2, 132, 199, 0.15); }
.tm-estado { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 36px 16px; text-align: center; background: #fff; border: 1px dashed #cbd5e1; border-radius: 16px; }
.tm-estado-icono { display: grid; place-items: center; width: 48px; height: 48px; color: #94a3b8; background: #f1f5f9; border-radius: 999px; }
.tm-estado-titulo { margin: 0; font-weight: 600; color: #334155; }
.tm-lista { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
.tm-item { display: flex; align-items: center; gap: 14px; padding: 12px 14px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); transition: border-color 0.2s ease, box-shadow 0.2s ease; }
.tm-item:hover { border-color: #7dd3fc; box-shadow: 0 6px 18px rgba(15, 23, 42, 0.08); }
.tm-item-icono { flex-shrink: 0; display: grid; place-items: center; width: 42px; height: 42px; color: #6d28d9; background: #f5f3ff; border-radius: 12px; }
.tm-item-texto { flex: 1; min-width: 0; }
.tm-item-nombre { margin: 0; font-size: 0.95rem; font-weight: 600; color: #0f172a; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tm-chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0 0; }
.tm-chip { max-width: 260px; padding: 2px 10px; font-size: 0.74rem; font-weight: 600; color: #475569; background: #f1f5f9; border-radius: 999px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tm-chip-azul { color: #0369a1; background: #e0f2fe; }
.tm-chip-verde { color: #047857; background: #ecfdf5; }
.tm-item-acciones { flex-shrink: 0; display: flex; align-items: center; gap: 6px; }
.tm-icono-btn { display: grid; place-items: center; width: 36px; height: 36px; color: #94a3b8; background: none; border: 1px solid transparent; border-radius: 10px; cursor: pointer; }
.tm-icono-btn:hover { color: #be123c; background: #fff1f2; border-color: #fecdd3; }
.tm-pag { display: flex; align-items: center; justify-content: center; gap: 12px; margin-top: 18px; }
.tm-pag-texto { font-size: 0.85rem; color: #64748b; }
.tm-pag-btn { display: grid; place-items: center; width: 34px; height: 34px; color: #334155; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; cursor: pointer; }
.tm-pag-btn:disabled { opacity: 0.4; cursor: default; }
.tm-form { display: flex; flex-direction: column; gap: 14px; }
.tm-campo { display: flex; flex-direction: column; }
.tm-ayuda { margin-top: 4px; font-size: 0.75rem; color: #94a3b8; }
.tm-input { width: 100%; height: 40px; padding: 0 12px; font-family: inherit; font-size: 0.9rem; color: #0f172a; background: #fff; border: 1px solid #cbd5e1; border-radius: 8px; outline: none; }
.tm-input:focus { border-color: #0284c7; box-shadow: 0 0 0 3px rgba(2, 132, 199, 0.15); }
.tm-form-pie { display: flex; justify-content: flex-end; gap: 8px; margin-top: 6px; }
@media (max-width: 640px) {
  .tm-item { flex-wrap: wrap; }
  .tm-item-acciones { width: 100%; justify-content: flex-end; }
  .tm-buscar-input { width: 100%; }
  .tm-buscar { flex: 1 1 100%; }
}
/* ==== modo oscuro (generado) ==== */
body.theme-dark .tm { color: #ebeefd; }
body.theme-dark .tm-label { color: #c2c6dc; }
body.theme-dark .tm-desc { color: #c2c6dc; }
body.theme-dark .tm-tarjeta { background: #171e49; border: 1px solid #414561; }
body.theme-dark .tm-btn-sec { color: #ebeefd; background: #171e49; border-color: #414561; }
body.theme-dark .tm-btn-sec:hover { background: #222a5c; }
body.theme-dark .tm-total { color: #c2c6dc; }
body.theme-dark .tm-asig { color: hsl(201,75%,74%); }
body.theme-dark .tm-buscar-icono { color: #9aa3c7; }
body.theme-dark .tm-buscar-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .tm-estado { background: #171e49; border: 1px dashed #414561; }
body.theme-dark .tm-estado-icono { color: #9aa3c7; background: #222a5c; }
body.theme-dark .tm-estado-titulo { color: #ebeefd; }
body.theme-dark .tm-item { background: #171e49; border: 1px solid #414561; }
body.theme-dark .tm-item:hover { border-color: hsla(199,70%,60%,.45); }
body.theme-dark .tm-item-icono { color: hsl(263,75%,74%); background: hsla(250,100%,60%,.16); }
body.theme-dark .tm-item-nombre { color: #ebeefd; }
body.theme-dark .tm-chip { color: #c2c6dc; background: #222a5c; }
body.theme-dark .tm-chip-azul { color: hsl(201,75%,74%); background: hsla(204,94%,60%,.16); }
body.theme-dark .tm-chip-verde { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); }
body.theme-dark .tm-icono-btn { color: #9aa3c7; }
body.theme-dark .tm-icono-btn:hover { color: hsl(345,75%,74%); background: hsla(356,100%,60%,.16); border-color: hsla(353,70%,60%,.45); }
body.theme-dark .tm-pag-texto { color: #c2c6dc; }
body.theme-dark .tm-pag-btn { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .tm-ayuda { color: #9aa3c7; }
body.theme-dark .tm-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
/* ==== fin modo oscuro ==== */
</style>
