<template>
    <div>
        <!-- MODO TARJETAS (docente) -->
        <section v-if="modoTarjetas" class="lf">
            <vs-tabs v-model="tabIdx" color="primary" class="lf-tabs" alignment="left">
                <vs-tab v-for="t in pestanas" :key="t.id" :label="t.nombre + ' (' + t.cantidad + ')'"></vs-tab>
            </vs-tabs>
            <div class="lf-barra">
                <span class="lf-cantidad">{{ filtradas.length }} {{ filtradas.length === 1 ? 'ficha' : 'fichas' }}</span>
                <vs-input v-model="busqueda" class="lf-buscar" icon-pack="feather" icon="icon-search" placeholder="Buscar ficha por título…" aria-label="Buscar ficha" autocomplete="off" />
            </div>

            <vx-card v-if="!filtradas.length">
                <div class="lf-vacio">
                    <feather-icon icon="ClipboardIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="{ background: 'rgba(var(--vs-primary),.15)' }" />
                    <p class="lf-vacio-titulo">{{ listaDatos.length ? 'No hay fichas que coincidan' : 'Aún no hay fichas' }}</p>
                    <p class="lf-vacio-texto">{{ listaDatos.length ? 'Prueba con otra palabra o cambia de pestaña.' : 'Cuando haya fichas disponibles para esta asignatura, las verás aquí.' }}</p>
                </div>
            </vx-card>

            <ul v-else class="lf-lista">
                <li v-for="tr in filtradas" :key="tr.id" class="lf-item">
                    <vx-card class="lf-tarjeta">
                        <div class="lf-cab">
                            <vs-avatar color="primary" icon-pack="feather" icon="icon-clipboard" />
                            <div class="lf-cab-texto">
                                <p class="lf-unidad">Unidad {{ tr.id_unidad }}</p>
                                <h3 class="lf-titulo">{{ tr.titulo }}</h3>
                            </div>
                        </div>
                        <div class="lf-chips">
                            <vs-chip :color="tr.tipo == 1 ? 'primary' : 'warning'">{{ tr.tipo == 1 ? 'Con guía' : 'Sin guía' }}</vs-chip>
                            <vs-chip v-if="tr.estado == 0" color="danger">Inactiva</vs-chip>
                        </div>
                        <p class="lf-fecha">Publicada: {{ tr.created_at | fecha }}</p>

                        <div class="lf-bloque">
                            <span class="lf-etiqueta">Archivos</span>
                            <div v-if="tr.files && tr.files.length" class="lf-enlaces">
                                <vs-button v-for="(item, key2) in tr.files" :key="key2" color="primary" type="border" :icon-pack="'feather'" :icon="esImagen(item) ? 'icon-image' : 'icon-file-text'" class="lf-enlace" @click="documento = item.url; openDocument(item)">{{ item.archivo }}</vs-button>
                            </div>
                            <span v-else class="lf-sin">Esta ficha no tiene archivos</span>
                        </div>

                        <div v-if="userDocente && tr.tipo == 0" class="lf-acciones">
                            <vs-button color="primary" type="filled" icon-pack="feather" icon="icon-folder" title="Asignar cursos" @click="ficha = tr; getCursosDocente();">Asignar a cursos</vs-button>
                        </div>
                    </vx-card>
                </li>
            </ul>
        </section>
        <section v-else>
            <vs-table max-items="20" search pagination :data="listaDatos">
                <template slot="header">
                    <span>Cantidad: {{ listaDatos.length}} </span>
                </template>
                <template slot="thead">
                    <vs-th>#</vs-th>
                    <vs-th>Asignatura</vs-th>
                    <vs-th>Titulo</vs-th>
                    <vs-th>Archivos</vs-th>
                    <vs-th v-if="!userEstudiante">Acciones</vs-th>
                </template>
                <template slot-scope="{data}">
                    <vs-tr :key="indextr" v-for="(tr, indextr) in data">
                        <vs-td>
                            {{ tr.id }}<br>
                        </vs-td>
                        <vs-td>
                            <b>Asignatura:</b>
                            <p>{{ tr.nombreasignatura }}</p>
                            <span><b>Unidad: </b>{{ tr.id_unidad }}</span>
                            <p></p>
                            <vs-chip color="primary" v-if="tr.estado == 1">Activo</vs-chip>
                            <vs-chip color="warning" v-if="tr.estado == 0">Inactivo</vs-chip>
                        </vs-td>
                        <vs-td>
                            <b>Título:</b>
                            <p>{{ tr.titulo }}</p>
                            <b>Fecha:</b>
                            <p>{{ tr.created_at | fecha }}</p>
                            <vs-chip color="primary" v-if="tr.tipo == 1">Con guía</vs-chip>
                            <vs-chip color="warning" v-if="tr.tipo == 0">Sin guía</vs-chip>
                        </vs-td>
                        <vs-td>
                            <div v-if="tr.files.length > 0" v-for="(item,key2) in tr.files" :key="key2">
                                <p class="imagen" @click="documento=item.url;openDocument(item)">
                                    <b> {{ item.archivo }}
                                        <!--IMAGE-->
                                        <feather-icon v-if="item.url.substr(-3) == 'png' || item.url.substr(-3) == 'jpg' || item.url.substr(-3) == 'PNG'" icon="CameraIcon" svgClasses="w-5 h-5" class="text-success inline-block align-middle" />
                                        <!--PDF-->
                                        <feather-icon v-else icon="FileTextIcon" svgClasses="w-5 h-5" class="text-success inline-block align-middle" />
                                    </b>
                                </p>
                            </div>
                        </vs-td>
                        <vs-td v-if="!userEstudiante">
                            <div v-if="userDocente">
                                <vx-tooltip v-if="tr.tipo == 0" style="display: inline-block;" text="Asignar cursos" position="top" color="warning">
                                    <vs-button size="large" radius icon-pack="feather" icon="icon-folder" @click="ficha = tr;getCursosDocente();" color="warning" type="line"></vs-button>
                                </vx-tooltip>
                            </div>
                            <div v-if="userAdmin">
                                <vs-button class="inline m-2" type="line" radius color="primary" icon="edit" @click="feditar(tr)" />
                                <vs-button class="inline m-2" type="line" radius color="danger" icon="delete" @click="ficha = tr;f_confirmarDelete(tr)" />
                            </div>
                        </vs-td>
                    </vs-tr>
                </template>
            </vs-table>
        </section>
        <!--MODAL PARA MOSTRAR DOCUMENTO-->
        <vs-popup class="holamundo" :title="'Ver archivo'" fullscreen :active.sync="popupDocumento">
            <div class="flex" style="justify-content: center;">
                <image-zoom 
                    :regular="$data_url+'archivos/fichas'+'/'+documento"
                    :zoom-amount="3"
                    :click-zoom="true"
                    click-message="De click para aumentar"
                    img-class="img-fluid"
                    >				
                </image-zoom>
            </div>
        </vs-popup>
        <!--MODAL PARA ASIGNAR CURSO LA FICHA-->
        <vs-popup title="Asignar ficha a un curso" :active.sync="modalAsignarCurso">
            <div v-if="modalAsignarCurso">
                <p class="lf-modal-guia">Elige los cursos en los que tus estudiantes verán la ficha{{ ficha.titulo ? ' «' + ficha.titulo + '»' : '' }}.</p>
                <vs-alert v-if="!cursosDocente.length" active="true" color="warning" icon-pack="feather" icon="icon-alert-triangle">No tienes cursos disponibles para esta asignatura.</vs-alert>
                <vs-list v-else>
                    <vs-list-item v-for="(item,$index) in cursosDocente" :key="$index" :title="item.nombre" :subtitle="'Código ' + item.codigo">
                        <template slot="avatar"><vs-avatar color="primary" icon-pack="feather" icon="icon-folder" /></template>
                        <vs-chip v-if="item.getCurso.length > 0" color="success" class="mr-2">Ya asignada</vs-chip>
                        <vs-button v-if="item.getCurso.length > 0" color="primary" type="border" @click="eliminarAsignacion(item)">Quitar asignación</vs-button>
                        <vs-button v-else color="primary" type="filled" @click="asignarCurso(item)">Asignar</vs-button>
                    </vs-list-item>
                </vs-list>
            </div>
        </vs-popup>
    </div>
</template>
<script>
import axios from 'axios'
import imageZoom from 'vue-image-zoomer';
export default{
    data(){
        return{
            usuario:[],
            userAdmin:false,
            userDocente:false,
            userEstudiante:false,
            //variables files
            popupDocumento:false,
            documento:'',
            //fin variables files
            //variables para asignar ficha a curso
            cursosDocente:[],
            modalAsignarCurso:false,
            ficha:{},
            //fin variables para asignar ficha a curso
            // modo tarjetas
            busqueda:'',
            tabIdx:0,
        }
    },
    computed:{
        // vs-tabs trabaja con el índice de la pestaña: 0 = todas, 1 = con guía, 2 = sin guía
        filtroTipo(){
            return [100, 1, 0][this.tabIdx]
        },
        pestanas(){
            const l = this.listaDatos || []
            return [
                { id: 100, nombre: 'Todas', cantidad: l.length },
                { id: 1, nombre: 'Con guía', cantidad: l.filter(f => f.tipo == 1).length },
                { id: 0, nombre: 'Sin guía', cantidad: l.filter(f => f.tipo == 0).length },
            ]
        },
        filtradas(){
            const norm = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
            const q = norm(this.busqueda).trim()
            return (this.listaDatos || []).filter(f => (this.filtroTipo === 100 || f.tipo == this.filtroTipo) && (!q || norm(f.titulo).includes(q)))
        },
    },
    beforeDestroy() {
        // vs-popup se mueve a <body>: al salir de la pantalla se quita para que no quede abierto sobre la siguiente
        this.$children.forEach(c => { if (c.$options.name === 'VsPopup' && c.$el && c.$el.parentNode) c.$el.parentNode.removeChild(c.$el) })
    },
    created() {
        let me = this;
        me.usuario = JSON.parse(localStorage.getItem("usuario"))
    },
    mounted(){
        let me = this;
        if(me.usuario.id_group == 1) me.userAdmin   = true
        if(me.usuario.id_group == 6) me.userDocente = true
        if(me.usuario.id_group == 4) me.userEstudiante = true
    },
    props:{
        // true: lista en tarjetas (docente); false: tabla de siempre (administración y estudiante)
        modoTarjetas:{
            type:Boolean,
            default:false,
        },
        listaDatos:{
            type:Array,
            default:[],
            ficha:{},
        }
    },
    components:{
        imageZoom,
    },
    methods:{
        esImagen(item){
            const e = String(item.url || '').slice(-3).toLowerCase()
            return e == 'png' || e == 'jpg'
        },
        feditar(tr){
            let me = this
            me.$emit('changeEdit',tr)
        },
        f_confirmarDelete(tr){
            this.$vs.dialog({
                type:'confirm',
                color: 'danger',
                acceptText:'Si, deseo eliminar',
                cancelText:'Cancelar',
                title: `Confirmar`,
                text: 'Estas seguro de eliminar la ficha?',
                accept:this.deleteFicha
            })
        },
        deleteFicha(){
            let me = this;
            let formData = new FormData();
            formData.append('id',me.ficha.id);
            me.$vs.loading()
            axios.post(this.$data_url + 'api/eliminarFicha', formData)
            .then(res => {
            me.$vs.loading.close()
            me.$emit('recharge',true)
            me.$vs.notify({
                text:'Ficha eliminada correctamente',
                color:'success',
                iconPack: 'feather',
                icon:'icon-check'})
            })
            .catch((e) =>{
                me.$vs.loading.close()
            })
        },
        //metodos files
        openDocument(item){
            let me = this;
            if (item.url.substr(-3) == "pdf") {
                window.open(this.$data_url+'archivos/fichas/' + me.documento, '_blank');
                return
            } else if ( item.url.substr(-3) == "doc" || item.url.substr(-3) == "ocx" || item.url.substr(-3) == "xls" || item.url.substr(-3) == "lsx" ) {
                window.open('https://view.officeapps.live.com/op/embed.aspx?src='+this.$data_url+'archivos/proyectos/' + item.url, '_blank');
                return
            }
            me.popupDocumento = true;
        },
        //fin metodos files
        //metodos docentes
        getCursosDocente() {
            let me = this
            me.$vs.loading()
            this.$http.get(this.$server_url+'cursoDocentesFicha?id_usuario='+me.usuario.idusuario+'&id_asignatura='+localStorage.idasignatura+'&periodo_id='+localStorage.periodo_id+'&ficha_id='+me.ficha.id)
                .then(function (res) {
                    me.$vs.loading.close()
                    me.cursosDocente        = res.data
                    me.modalAsignarCurso    = true
                })
                .catch(function (error) { me.$vs.loading.close() })
        },
        asignarCurso(item) {
            let me = this;
            if (me.usuario.id_group == 10) {
                me.$vs.notify({
                    text: 'Este contenido pertenece a otro docente',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-check'
                })
                return;
            }
            let formData = new FormData();
            formData.append('codigo_curso', item.codigo);
            formData.append('ficha_id',     me.ficha.id);
            formData.append('periodo_id',   localStorage.periodo_id)
            this.$http.post(this.$server_url+'fichas', formData)
                .then(function (res) {
                    me.$vs.notify({
                        text: res.data.message,
                        color: 'primary',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    })
                    me.getCursosDocente(item)
                })
                .catch(function (error) {})
        },
        eliminarAsignacion(item){
            let me = this;
            let formData = new FormData();
            formData.append('codigo_curso', item.codigo);
            formData.append('ficha_id',     me.ficha.id);
            this.$http.post(this.$server_url+'eliminarAsignacionFicha', formData)
                .then(function (res) {
                    me.$vs.notify({
                        text: 'Se quito la asignación al curso correctamente',
                        color: 'primary',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    })
                    me.getCursosDocente(item)
                })
                .catch(function (error) {})
        },
        //fin metodos docentes
    }
}
</script>
<style scoped>
/* Solo acomodo (flex/grid/espaciado); el aspecto lo ponen los componentes Vuexy */
.lf-tabs { margin-bottom: 16px; }
.lf-barra { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.lf-cantidad { font-size: 0.85rem; font-weight: 600; opacity: 0.7; }
.lf-buscar { width: 280px; max-width: 100%; }
.lf-vacio { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 24px 16px; text-align: center; }
.lf-vacio-titulo { margin: 0; font-weight: 600; }
.lf-vacio-texto { margin: 0; font-size: 0.875rem; opacity: 0.7; }
.lf-lista { display: grid; grid-template-columns: 1fr; gap: 16px; margin: 0; padding: 0; list-style: none; }
.lf-item { display: flex; }
.lf-tarjeta { width: 100%; margin-bottom: 0; }
.lf-tarjeta >>> .vx-card__collapsible-content { display: flex; flex-direction: column; height: 100%; }
.lf-tarjeta >>> .vx-card__body { display: flex; flex: 1; flex-direction: column; gap: 10px; }
.lf-cab { display: flex; align-items: center; gap: 12px; }
.lf-cab > .con-vs-avatar { flex-shrink: 0; }
.lf-cab-texto { min-width: 0; }
.lf-unidad { margin: 0; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.7; }
.lf-titulo { margin: 2px 0 0; font-size: 1rem; font-weight: 600; line-height: 1.3; }
.lf-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.lf-fecha { margin: 0; font-size: 0.75rem; opacity: 0.6; }
.lf-bloque { display: flex; flex-direction: column; gap: 6px; padding-top: 10px; border-top: 1px solid rgba(128, 128, 128, 0.2); }
.lf-etiqueta { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.6; }
.lf-enlaces { display: flex; flex-wrap: wrap; gap: 8px; }
.lf-enlace { max-width: 100%; }
.lf-sin { font-size: 0.82rem; opacity: 0.6; }
.lf-acciones { display: flex; justify-content: flex-end; margin-top: auto; padding-top: 12px; border-top: 1px solid rgba(128, 128, 128, 0.2); }
.lf-modal-guia { margin: 0 0 12px; font-size: 0.875rem; opacity: 0.8; }
@media (min-width: 700px) { .lf-lista { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1100px) { .lf-lista { grid-template-columns: repeat(3, 1fr); } }
.imagen{
    cursor:pointer;
    opacity:0.8;
    transition: 1s ease all;
}
.imagen:hover{
    text-decoration: underline;
    color:#217bc5;
    text-shadow:2px 4px 2px #ccc;
}
body.theme-dark .imagen:hover { color: hsl(207,75%,74%); }
</style>