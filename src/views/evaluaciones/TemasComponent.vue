<template>
    <div class="tm">
        <encabezado-curso titulo="Temas" subtitulo="Organiza las preguntas de tus evaluaciones por tema, unidad y destreza." icono="TagIcon" color="violeta" regresar-a="/bancopreguntas">
            <vs-button v-if="Filtroasignatura" color="primary" icon-pack="feather" icon="icon-plus" @click="abrirModalCrear()">Crear tema</vs-button>
        </encabezado-curso>

        <!-- Asignatura -->
        <vx-card class="tm-filtro">
            <label class="tm-label" for="tm-asignatura">Asignatura</label>
            <v-select
                input-id="tm-asignatura"
                v-model="Filtroasignatura"
                :options="asignaturas"
                placeholder="Elige una asignatura para ver sus temas…"
                :dir="$vs.rtl ? 'rtl' : 'ltr'"
                @input="onAsignaturaChange()"
            />
        </vx-card>

        <!-- Sin asignatura -->
        <vx-card v-if="!Filtroasignatura">
            <div class="tm-estado">
                <feather-icon icon="TagIcon" svgClasses="w-8 h-8" class="tm-estado-icono" />
                <p class="tm-estado-titulo">Elige una asignatura para comenzar</p>
                <p class="tm-desc">Aquí verás y gestionarás los temas de esa asignatura.</p>
            </div>
        </vx-card>

        <template v-else>
            <!-- Barra de herramientas -->
            <div class="tm-barra">
                <p class="tm-total">{{ temas.length }} {{ temas.length === 1 ? 'tema' : 'temas' }} · <span class="tm-asig">{{ Filtroasignatura.label }}</span></p>
                <div class="tm-barra-acciones">
                    <vs-input v-if="temas.length > 6" v-model="texto" icon-pack="feather" icon="icon-search" class="tm-buscar" placeholder="Buscar tema…" aria-label="Buscar tema" />
                    <vs-button type="border" color="primary" icon-pack="feather" icon="icon-edit" @click="$router.push('/bancopreguntas')">Crear preguntas</vs-button>
                    <vs-button type="border" color="primary" icon-pack="feather" icon="icon-refresh-cw" title="Volver a cargar los temas" @click="filtroTemas()">Refrescar</vs-button>
                    <vs-button v-if="temas.length > 0" type="border" color="primary" icon-pack="feather" icon="icon-download" @click="exportarTemas">Exportar Excel</vs-button>
                </div>
            </div>

            <vx-card v-if="!temas.length">
                <div class="tm-estado">
                    <feather-icon icon="TagIcon" svgClasses="w-8 h-8" class="tm-estado-icono" />
                    <p class="tm-estado-titulo">Esta asignatura aún no tiene temas</p>
                    <p class="tm-desc">Pulsa «Crear tema» para agregar el primero.</p>
                </div>
            </vx-card>
            <vx-card v-else-if="!filtrados.length">
                <div class="tm-estado">
                    <feather-icon icon="SearchIcon" svgClasses="w-8 h-8" class="tm-estado-icono" />
                    <p class="tm-estado-titulo">No hay temas que coincidan con la búsqueda</p>
                </div>
            </vx-card>
            <template v-else>
                <ul class="tm-lista">
                    <li v-for="tr in visibles" :key="tr.id" class="tm-li">
                        <vx-card class="tm-item">
                            <div class="tm-item-int">
                                <vs-avatar color="primary" icon-pack="feather" icon="icon-tag" class="tm-item-icono" />
                                <div class="tm-item-texto">
                                    <h3 class="tm-item-nombre">{{ tr.label }}</h3>
                                    <div class="tm-chips">
                                        <vs-chip color="primary">Unidad {{ tr.unidad }}</vs-chip>
                                        <vs-chip v-if="tr.clasificacion && tr.clasificacion != 'null'" color="success" :title="tr.clasificacion">{{ tr.clasificacion }}</vs-chip>
                                        <vs-chip>#{{ tr.id }}</vs-chip>
                                    </div>
                                </div>
                                <div class="tm-item-acciones">
                                    <vs-button type="border" color="primary" icon-pack="feather" icon="icon-edit" title="Editar tema" @click="editarFormulario(tr); popupEditTema=true">Editar</vs-button>
                                    <vs-button type="flat" color="danger" icon-pack="feather" icon="icon-trash-2" title="Eliminar tema" aria-label="Eliminar tema" @click="id_tema=tr.id; itemTemas=tr; openConfirm();" />
                                </div>
                            </div>
                        </vx-card>
                    </li>
                </ul>
                <vs-pagination v-if="totalPaginas > 1" :total="totalPaginas" v-model="pagina" class="tm-pag" />
            </template>
        </template>

        <!-- Modal agregar -->
        <vs-popup class="tm-popup" title="Agregar tema" :active.sync="popupAddTema">
            <div v-if="popupAddTema" class="tm-form">
                <vs-input v-model="tema.nombre" class="w-full" label="Nombre del tema *" placeholder="Nombre del tema" autocomplete="off" />
                <div class="tm-campo">
                    <label class="tm-label">Asignatura</label>
                    <v-select v-model="tema.asignatura" :options="asignaturas" :dir="$vs.rtl ? 'rtl' : 'ltr'" @input="getUnidadesAsignatura()" disabled />
                    <span class="tm-ayuda">La asignatura se elige en el filtro de la pantalla.</span>
                </div>
                <div class="tm-campo">
                    <label class="tm-label">Unidad *</label>
                    <v-select v-model="tema.unidad" :options="unidades_asignatura" placeholder="Elige la unidad" :dir="$vs.rtl ? 'rtl' : 'ltr'" />
                </div>
                <vs-input v-model="tema.clasificacion" class="w-full" label="Destreza / indicador (opcional)" placeholder="Ej.: LL.3.1.1" autocomplete="off" />
                <div class="tm-form-pie">
                    <vs-button type="border" color="primary" @click="popupAddTema = false">Cancelar</vs-button>
                    <vs-button color="primary" icon-pack="feather" icon="icon-save" @click="agregar()">Guardar</vs-button>
                </div>
            </div>
        </vs-popup>

        <!-- Modal editar -->
        <vs-popup class="tm-popup" title="Editar tema" :active.sync="popupEditTema">
            <div v-if="popupEditTema" class="tm-form">
                <vs-input v-model="tema.nombre" class="w-full" label="Nombre del tema *" placeholder="Nombre del tema" autocomplete="off" />
                <div class="tm-campo">
                    <label class="tm-label">Asignatura</label>
                    <v-select v-model="tema.asignatura" :options="asignaturas" :dir="$vs.rtl ? 'rtl' : 'ltr'" @input="getUnidadesAsignatura()" disabled />
                </div>
                <div class="tm-campo">
                    <label class="tm-label">Unidad *</label>
                    <v-select v-model="tema.unidad" :options="unidades_asignatura" :dir="$vs.rtl ? 'rtl' : 'ltr'" />
                </div>
                <vs-input v-model="tema.clasificacion" class="w-full" label="Destreza / indicador (opcional)" placeholder="Ej.: LL.3.1.1" autocomplete="off" />
                <div class="tm-form-pie">
                    <vs-button type="border" color="primary" @click="popupEditTema = false">Cancelar</vs-button>
                    <vs-button color="primary" icon-pack="feather" icon="icon-save" @click="editarTema(tema)">Guardar cambios</vs-button>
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
        beforeDestroy(){
            // vs-popup se mueve al body: se quita para que no quede abierto al navegar
            this.$children.forEach(c => { if (c.$options.name === 'VsPopup' && c.$el && c.$el.parentNode) c.$el.parentNode.removeChild(c.$el) })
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
                    text: '¿Seguro que quieres eliminar este tema y todas las preguntas que contenga?',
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
/* Ventanas de crear y editar tema: solo ancho y que la lista del selector no se recorte */
.tm-popup .vs-popup { width: 520px; max-width: 96vw; }
.tm-popup .vs-popup--content { overflow: visible; }
.tm-popup .vs__dropdown-menu, .tm .vs__dropdown-menu { z-index: 9999; max-height: 300px; }
/* selector deshabilitado: sin cuadros blancos en modo oscuro */
.tm-popup .vs--disabled .vs__search, .tm-popup .vs--disabled .vs__clear, .tm-popup .vs--disabled .vs__open-indicator, .tm-popup .vs--disabled .vs__dropdown-toggle { background: transparent; }
</style>

<style scoped>
/* Solo acomodo: tarjetas, botones, chips, campos y paginación son de Vuexy */
.tm-label { display: block; margin-bottom: 6px; padding-left: 5px; font-size: 0.85rem; opacity: 0.7; }
.tm-desc { margin: 2px 0 0; font-size: 0.875rem; opacity: 0.7; }
.tm-filtro { max-width: 520px; margin-bottom: 16px; }
.tm-barra { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 14px; }
.tm-total { margin: 0; font-size: 0.875rem; font-weight: 600; opacity: 0.8; }
.tm-asig { color: rgba(var(--vs-primary), 1); }
.tm-barra-acciones { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.tm-buscar { width: 200px; }
.tm-estado { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 24px 0; text-align: center; }
.tm-estado-icono { opacity: 0.5; }
.tm-estado-titulo { margin: 0; font-weight: 600; }
.tm-lista { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
.tm-li { display: flex; }
.tm-item { width: 100%; margin-bottom: 0; }
.tm-item-int { display: flex; align-items: center; gap: 14px; }
.tm-item-icono { flex-shrink: 0; }
.tm-item-texto { flex: 1; min-width: 0; }
.tm-item-nombre { margin: 0; font-size: 0.95rem; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tm-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
.tm-item-acciones { flex-shrink: 0; display: flex; align-items: center; gap: 6px; }
.tm-pag { margin-top: 18px; }
.tm-form { display: flex; flex-direction: column; gap: 14px; }
.tm-campo { display: flex; flex-direction: column; }
.tm-ayuda { margin-top: 4px; font-size: 0.75rem; opacity: 0.7; }
.tm-form-pie { display: flex; justify-content: flex-end; gap: 8px; margin-top: 6px; }
@media (max-width: 640px) {
  .tm-item-int { flex-wrap: wrap; }
  .tm-item-acciones { width: 100%; justify-content: flex-end; }
  .tm-buscar { width: 100%; flex: 1 1 100%; }
}
</style>
