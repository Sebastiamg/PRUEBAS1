<template>
<div class="ce-material">
    <encabezado-curso titulo="Material de apoyo" :subtitulo="subtituloCurso" icono="FolderIcon" color="ambar" regresar-a="/estudiante/cursos" />

    <!-- Pestañas -->
    <vs-tabs v-model="tab" class="ce-tabs" alignment="left">
        <vs-tab :label="'Material digital (' + materiales.length + ')'" icon-pack="feather" icon="icon-monitor"></vs-tab>
        <vs-tab :label="'PDF y archivos (' + archivos.length + ')'" icon-pack="feather" icon="icon-paperclip"></vs-tab>
    </vs-tabs>

    <div v-if="(pestana === 'digital' ? materiales.length : archivos.length) > 1" class="ce-barra">
        <vs-input v-if="(pestana === 'digital' ? materiales.length : archivos.length) > 6" v-model="busqueda" class="ce-buscar" icon-pack="feather" icon="icon-search" placeholder="Buscar material…" aria-label="Buscar material" />
        <ToggleVista v-model="vista" clave="material" class="ce-toggle" />
    </div>

    <!-- Cargando -->
    <ul v-if="cargando" class="ce-grid" :class="{ 'ce-lista-mat': vista === 'lista' }" aria-busy="true" aria-label="Cargando material">
        <li v-for="n in 3" :key="'sk' + n"><vx-card class="ce-tarjeta ce-esqueleto"><span class="ce-sk ce-sk-icono"></span><span class="ce-sk ce-sk-linea"></span><span class="ce-sk ce-sk-linea ce-sk-corta"></span></vx-card></li>
    </ul>

    <!-- Material digital -->
    <template v-else-if="pestana === 'digital'">
        <vx-card v-if="!materiales.length" class="ce-vacio">
            <feather-icon icon="MonitorIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="estiloIcono('primary')" />
            <p class="ce-vacio-titulo">Tu docente aún no ha enviado material digital</p>
            <p class="ce-vacio-texto">Cuando comparta recursos con este curso los verás aquí.</p>
        </vx-card>
        <vx-card v-else-if="!digitalFiltrado.length" class="ce-vacio">
            <feather-icon icon="SearchIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="estiloIcono('primary')" />
            <p class="ce-vacio-titulo">No encontramos ese material</p>
        </vx-card>
        <ul v-else class="ce-grid" :class="{ 'ce-lista-mat': vista === 'lista' }" aria-label="Material digital">
            <li v-for="(m, i) in digitalFiltrado" :key="i">
                <vx-card class="ce-tarjeta ce-mat">
                    <div class="ce-mat-portada">
                        <img v-if="m.imagenmaterial" :src="$data_url+'tareas/img/'+m.imagenmaterial" :alt="m.nombrematerial" loading="lazy" @error="$event.target.style.display='none'">
                        <feather-icon icon="MonitorIcon" svgClasses="w-8 h-8" class="ce-mat-portada-icono text-warning" />
                    </div>
                    <h3 class="ce-mat-titulo">{{ m.nombrematerial }}</h3>
                    <p v-if="m.descripcionmaterial" class="ce-mat-desc">{{ m.descripcionmaterial }}</p>
                    <p class="ce-mat-fecha"><feather-icon icon="CalendarIcon" svgClasses="w-4 h-4" /> Asignado: {{ m.updated_at }}</p>
                    <vs-button class="ce-mat-btn" color="primary" icon-pack="feather" icon="icon-play" @click="abrirMaterial(m)">Abrir material</vs-button>
                </vx-card>
            </li>
        </ul>
    </template>

    <!-- Archivos -->
    <template v-else>
        <vx-card v-if="!archivos.length" class="ce-vacio">
            <feather-icon icon="PaperclipIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="estiloIcono('primary')" />
            <p class="ce-vacio-titulo">Tu docente aún no ha enviado archivos</p>
            <p class="ce-vacio-texto">Los PDF y documentos de este curso aparecerán aquí.</p>
        </vx-card>
        <vx-card v-else-if="!archivosFiltrados.length" class="ce-vacio">
            <feather-icon icon="SearchIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="estiloIcono('primary')" />
            <p class="ce-vacio-titulo">No encontramos ese archivo</p>
        </vx-card>
        <ul v-else class="ce-items" :class="{ 'ce-arch-grid': vista === 'cuadricula' }" aria-label="Archivos del curso">
            <li v-for="(a, i) in archivosFiltrados" :key="i">
                <vx-card class="ce-archivo">
                    <feather-icon :icon="iconoArchivo(a)" svgClasses="w-5 h-5" class="ce-icono p-3 inline-flex rounded-full" :class="'text-' + colorArchivo(a)" :style="estiloIcono(colorArchivo(a))" />
                    <div class="ce-archivo-texto">
                        <span class="ce-archivo-nombre">{{ a.nombre_material }}</span>
                        <span class="ce-archivo-fecha">Asignado: {{ a.updated_at }}</span>
                    </div>
                    <vs-button class="ce-archivo-btn" color="primary" type="border" icon-pack="feather" icon="icon-external-link" @click="descargar(a)">Ver archivo</vs-button>
                </vx-card>
            </li>
        </ul>
    </template>

    <!-- Visor del material -->
    <vs-popup class="ce-visor" fullscreen :title="tituloVisor" :active.sync="modalMaterial">
        <iframe id="t0_iframe" class="ce-visor-marco" frameborder="0" allowfullscreen="true" webkitallowfullscreen="true" mozallowfullscreen="true" :title="tituloVisor" v-bind:src="linkMaterial"></iframe>
    </vs-popup>
</div>
</template>

<script>
import historicoMixin from "@/mixins/historicomix";
import Vue from 'vue'
import axios from 'axios'
import vSelect from 'vue-select'
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
import ToggleVista from '@/views/estudiantes/componentes/ToggleVista.vue'
export default {
    mixins: [historicoMixin],
    components: {
        'v-select': vSelect,
        EncabezadoCurso,
        ToggleVista,
    },
    data() {
        return {
            vista: 'cuadricula',
            materiales: [],
            archivos:[],
            usuario: [],
            miusuario:[],
            curso: '',
            linkMaterial: '',
            modalMaterial: false,
            tab: 0,
            busqueda: '',
            cargando: true,
            pendientesCarga: 2,
            tituloVisor: 'Material de apoyo',
        }
    },
    computed: {
        // pestaña activa: 0 = digital, 1 = archivos
        pestana() { return this.tab === 1 ? 'archivos' : 'digital' },
        subtituloCurso() {
            const c = this.curso || {}
            return [c.nombre, c.seccion, c.aula].filter(Boolean).join(' · ')
        },
        digitalFiltrado() {
            return this.filtrar(this.materiales, ['nombrematerial', 'descripcionmaterial'])
        },
        archivosFiltrados() {
            return this.filtrar(this.archivos, ['nombre_material'])
        },
    },
    watch: {
        tab() { this.busqueda = '' },
    },
    // vs-popup se mueve a <body>: al salir de la pantalla se quita para que no quede abierto sobre la siguiente
    beforeDestroy() {
        this.$children.forEach(c => { if (c.$options.name === 'VsPopup' && c.$el && c.$el.parentNode) c.$el.parentNode.removeChild(c.$el) })
    },
    mounted() {
        let me = this;
        me.usuario = JSON.parse(localStorage.getItem('usuario'));
        me.miusuario = me.usuario
        me.curso = JSON.parse(localStorage.getItem('curso_material'));
        if (!me.curso) { this.$router.replace('/estudiante/cursos'); return } // sin curso elegido (recarga directa): vuelve a Mis cursos
        me.getMaterialCursos();
        me.getArchivosCursos();
    },
    methods: {
        // fondo suave del ícono, como las tarjetas de estadísticas de Vuexy
        estiloIcono(color) {
            return { background: 'rgba(var(--vs-' + color + '),.15)' }
        },
        // busca sin tildes en los campos indicados
        filtrar(lista, campos) {
            const norm = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
            const q = norm(this.busqueda).trim()
            if (!q) return lista
            return lista.filter(x => norm(campos.map(c => x[c]).join(' ')).includes(q))
        },
        // cuando terminan las dos cargas se quita el esqueleto
        finCarga() {
            this.pendientesCarga--
            if (this.pendientesCarga <= 0) this.cargando = false
        },
        extension(a) {
            const m = String(a.url || a.nombre_archivo || '').toLowerCase().match(/\.([a-z0-9]+)$/)
            return m ? m[1] : ''
        },
        iconoArchivo(a) {
            const e = this.extension(a)
            if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(e)) return 'ImageIcon'
            if (['mp4', 'mov', 'avi', 'webm'].includes(e)) return 'VideoIcon'
            return 'FileTextIcon'
        },
        colorArchivo(a) {
            const e = this.extension(a)
            if (e === 'pdf') return 'danger'
            if (['doc', 'docx'].includes(e)) return 'primary'
            if (['xls', 'xlsx', 'csv'].includes(e)) return 'success'
            if (['ppt', 'pptx'].includes(e)) return 'warning'
            return 'dark'
        },
        getMaterialCursos() {
            let me = this;
            let formData = new FormData();
            formData.append('codigo_curso', me.curso.codigo);
            formData.append('id_usuario', me.usuario.idusuario);
            this.$http.post(this.$server_url+'material_curso', formData)
                .then(function (res) {
                    me.materiales = res.data || []
                    me.finCarga()
                })
                .catch(function (error) {
                    console.log(error + ' error');
                    me.finCarga()
                })
        },

         getArchivosCursos() {
            let me = this;
            let formData = new FormData();
            formData.append('codigo_curso', me.curso.codigo);
        
            this.$http.post(this.$server_url+'archivo_curso', formData)
                .then(function (res) {
                    me.archivos = res.data || []
                    me.finCarga()
                })
                .catch(function (error) {
                    console.log(error + ' error');
                    me.finCarga()
                })
        },
        abrirMaterial(item) {

            let me = this;
            let h_idinstitucion = me.miusuario.institucion_idInstitucion;
            let h_idusuario = me.miusuario.idusuario;
            let h_idgrupo = me.miusuario.id_group;
            let h_idasignatura = localStorage.idasignatura
            let h_nombreasignatura = localStorage.nombreasignatura
            let h_recursotipo = 9; //9 = material
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'abrir',
                'recurso_tipo': 'material',
                'recurso_nombre': item.nombrematerial,
                'recurso_detalle': 'curso '+item.codigo_curso,
            }
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
            if(me.usuario.id_group == 4 ){
                me.saveMaterialApoyo(item)
            }
            me.linkMaterial = item.webmaterial
            me.tituloVisor = item.nombrematerial || 'Material de apoyo'
            console.log(me.linkMaterial)
            me.modalMaterial = true;
        },
        saveMaterialApoyo(item){
            let me = this;
            let asignatura_id = localStorage.idasignatura
            let idusuario     = me.usuario.idusuario
            let url           = item.webmaterial
            let actividad     = item.nombrematerial
            let periodo_id    = localStorage.periodo_id
            this.$http.get(this.$server_url+'conteoActividad?asignatura_id='+asignatura_id+'&idusuario='+idusuario+'&url='+url+'&actividad='+actividad+'&periodo_id='+periodo_id+'&pagina=0&tipo=2')
                .then(function (res) {
                    me.tipos = res.data.tipoArea
                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    console.log(error + ' error');
                    me.$vs.loading.close()
                })
        },
        descargar(item){
            let me = this
            let h_idinstitucion = me.miusuario.institucion_idInstitucion;
            let h_idusuario = me.miusuario.idusuario;
            let h_idgrupo = me.miusuario.id_group;
            let h_idasignatura = localStorage.idasignatura
            let h_nombreasignatura = localStorage.nombreasignatura
            let h_recursotipo = 9; //9 = material
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'abrir',
                'recurso_tipo': 'material',
                'recurso_nombre': item.nombre_archivo,
                'recurso_detalle': 'abir archivo del curso'+item.codigo_curso,
            }
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
              //HISTORICO
            if(me.usuario.id_group == 4 ){
                let asignatura_id = localStorage.idasignatura
                let idusuario     = me.miusuario.idusuario
                let url           = "material_subir"
                let actividad     = item.nombre_material
                let periodo_id    = localStorage.periodo_id
                this.$http.get(this.$server_url+'conteoActividad?asignatura_id='+asignatura_id+'&idusuario='+idusuario+'&url='+url+'&actividad='+actividad+'&periodo_id='+periodo_id+'&pagina=0&tipo=2')
                    .then(function (res) {
                    })
                    .catch(function (error) {
                        console.log(error + ' error');
                    })
                //FIN HISTORICO
            }
         
            let ruta = me.$data_url+'archivos/'+'material_subir/'+ item.url
            window.open(ruta,'_blank')
           // :href="$server_url+'archivos/'+'material_cargar/'+ data[indextr].url" target="_blank"
        }
    }
}
</script>

<style scoped>
/* Solo acomodo (grid/flex/espaciado); el aspecto lo ponen los componentes Vuexy */
.ce-tabs { margin-bottom: 16px; }
.ce-barra { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
.ce-buscar { flex: 1; max-width: 360px; }
.ce-toggle { margin-left: auto; }

.ce-vacio { text-align: center; }
.ce-vacio >>> .vx-card__body { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 40px 16px; }
.ce-vacio-titulo { margin: 0; font-size: 1rem; font-weight: 600; }
.ce-vacio-texto { margin: 0; max-width: 420px; font-size: 0.875rem; opacity: 0.75; }

.ce-grid { display: grid; grid-template-columns: 1fr; gap: 20px; margin: 0; padding: 0; list-style: none; }
.ce-grid > li { display: flex; }
.ce-tarjeta { margin: 0; }
.ce-mat >>> .vx-card__body { display: flex; flex-direction: column; gap: 8px; height: 100%; padding: 16px; }
.ce-mat-portada { position: relative; display: grid; place-items: center; height: 130px; overflow: hidden; border-radius: 8px; background: rgba(var(--vs-warning), 0.15); }
.ce-mat-portada img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.ce-mat-titulo { margin: 4px 0 0; font-size: 1rem; font-weight: 600; line-height: 1.3; }
.ce-mat-desc { margin: 0; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; font-size: 0.85rem; line-height: 1.45; opacity: 0.75; }
.ce-mat-fecha { display: flex; align-items: center; gap: 4px; margin: 0; font-size: 0.75rem; opacity: 0.6; }
.ce-mat-btn { margin-top: auto; }

.ce-items { display: flex; flex-direction: column; gap: 12px; margin: 0; padding: 0; list-style: none; }
.ce-archivo { margin: 0; }
.ce-archivo >>> .vx-card__body { display: flex; align-items: center; gap: 14px; height: 100%; padding: 12px 16px; }
.ce-icono { flex-shrink: 0; }
.ce-archivo-texto { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.ce-archivo-nombre { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.95rem; font-weight: 600; }
.ce-archivo-fecha { font-size: 0.78rem; opacity: 0.6; }

/* Vista en lista: material digital como filas */
.ce-lista-mat { grid-template-columns: minmax(0, 1fr) !important; gap: 12px; }
.ce-lista-mat .ce-mat >>> .vx-card__body { display: grid; grid-template-columns: 64px minmax(0, 1fr) auto; grid-template-areas: "por tit btn" "por des btn" "por fec btn"; align-content: center; align-items: center; gap: 2px 14px; padding: 10px 14px; }
.ce-lista-mat .ce-mat-portada { grid-area: por; width: 64px; height: 64px; }
.ce-lista-mat .ce-mat-titulo { grid-area: tit; margin: 0; font-size: 0.95rem; }
.ce-lista-mat .ce-mat-desc { grid-area: des; -webkit-line-clamp: 1; font-size: 0.8rem; }
.ce-lista-mat .ce-mat-fecha { grid-area: fec; }
.ce-lista-mat .ce-mat-btn { grid-area: btn; margin-top: 0; }
.ce-lista-mat .ce-esqueleto >>> .vx-card__body { display: flex; align-items: center; min-height: 72px; }
@media (max-width: 520px) { .ce-lista-mat .ce-mat >>> .vx-card__body { grid-template-columns: 56px minmax(0, 1fr); grid-template-areas: "por tit" "por des" "por fec" "btn btn"; } .ce-lista-mat .ce-mat-portada { width: 56px; height: 56px; } .ce-lista-mat .ce-mat-btn { margin-top: 8px; } }
/* Vista en cuadrícula: archivos como tarjetas */
.ce-arch-grid { display: grid; grid-template-columns: 1fr; gap: 20px; }
.ce-arch-grid > li { display: flex; }
.ce-arch-grid .ce-archivo { flex: 1; }
.ce-arch-grid .ce-archivo >>> .vx-card__body { flex-direction: column; align-items: stretch; gap: 10px; padding: 16px; }
.ce-arch-grid .ce-icono { align-self: flex-start; }
.ce-arch-grid .ce-archivo-texto { flex: 1 1 auto; }
.ce-arch-grid .ce-archivo-nombre { white-space: normal; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.ce-arch-grid .ce-archivo-btn { width: 100%; margin-top: auto; }
@media (min-width: 640px) { .ce-arch-grid { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1024px) { .ce-arch-grid { grid-template-columns: repeat(3, 1fr); } }
.ce-visor-marco { display: block; width: 100%; height: calc(100vh - 110px); border: 0; border-radius: 8px; }
@media (min-width: 640px) { .ce-grid { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1024px) { .ce-grid { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 520px) { .ce-archivo >>> .vx-card__body { flex-wrap: wrap; } .ce-archivo-texto { flex-basis: calc(100% - 60px); } .ce-archivo-btn { width: 100%; } }

/* Esqueletos de carga */
.ce-esqueleto { pointer-events: none; }
.ce-sk { display: block; background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%); background-size: 200% 100%; border-radius: 8px; animation: ce-brillo 1.4s ease-in-out infinite; }
.ce-sk-icono { width: 44px; height: 44px; border-radius: 50%; }
.ce-sk-linea { height: 14px; width: 80%; margin-top: 12px; }
.ce-sk-corta { width: 45%; }
@keyframes ce-brillo { from { background-position: 200% 0; } to { background-position: -200% 0; } }
@media (prefers-reduced-motion: reduce) { .ce-sk { animation: none; } }
body.theme-dark .ce-sk { background: linear-gradient(90deg, #1b2252 25%, #262e63 50%, #1b2252 75%); background-size: 200% 100%; }
</style>
