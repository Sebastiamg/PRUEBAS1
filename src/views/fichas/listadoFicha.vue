<template>
    <div>
        <!-- MODO TARJETAS (docente) -->
        <section v-if="modoTarjetas" class="lf">
            <div class="lf-tabs" role="tablist">
                <button v-for="t in pestanas" :key="t.id" type="button" role="tab" class="lf-tab" :class="{ 'lf-tab-activa': filtroTipo === t.id }" :aria-selected="String(filtroTipo === t.id)" @click="filtroTipo = t.id">
                    {{ t.nombre }} <span class="lf-cuenta">{{ t.cantidad }}</span>
                </button>
            </div>
            <div class="lf-barra">
                <span class="lf-cantidad">{{ filtradas.length }} {{ filtradas.length === 1 ? 'ficha' : 'fichas' }}</span>
                <div class="lf-buscar">
                    <feather-icon icon="SearchIcon" svgClasses="w-4 h-4" class="lf-buscar-icono" />
                    <input v-model="busqueda" type="search" class="lf-buscar-input" placeholder="Buscar ficha por título…" aria-label="Buscar ficha">
                </div>
            </div>

            <div v-if="!filtradas.length" class="lf-vacio">
                <span class="lf-vacio-icono"><feather-icon icon="ClipboardIcon" svgClasses="w-6 h-6" /></span>
                <p class="lf-vacio-titulo">{{ listaDatos.length ? 'No hay fichas que coincidan' : 'Aún no hay fichas' }}</p>
                <p class="lf-vacio-texto">{{ listaDatos.length ? 'Prueba con otra palabra o cambia de pestaña.' : 'Cuando haya fichas disponibles para esta asignatura, las verás aquí.' }}</p>
            </div>

            <ul v-else class="lf-lista">
                <li v-for="tr in filtradas" :key="tr.id" class="lf-tarjeta">
                    <div class="lf-cab">
                        <span class="lf-icono"><feather-icon icon="ClipboardIcon" svgClasses="w-5 h-5" /></span>
                        <div class="lf-cab-texto">
                            <p class="lf-unidad">Unidad {{ tr.id_unidad }}</p>
                            <h3 class="lf-titulo">{{ tr.titulo }}</h3>
                        </div>
                    </div>
                    <div class="lf-chips">
                        <span class="lf-chip" :class="tr.tipo == 1 ? 'lf-chip-azul' : 'lf-chip-ambar'">{{ tr.tipo == 1 ? 'Con guía' : 'Sin guía' }}</span>
                        <span v-if="tr.estado == 0" class="lf-chip">Inactiva</span>
                    </div>
                    <p class="lf-fecha">Publicada: {{ tr.created_at | fecha }}</p>

                    <div class="lf-bloque">
                        <span class="lf-etiqueta">Archivos</span>
                        <div v-if="tr.files && tr.files.length" class="lf-enlaces">
                            <button v-for="(item, key2) in tr.files" :key="key2" type="button" class="lf-enlace" @click="documento = item.url; openDocument(item)">
                                <feather-icon :icon="esImagen(item) ? 'ImageIcon' : 'FileTextIcon'" svgClasses="w-4 h-4" /> {{ item.archivo }}
                            </button>
                        </div>
                        <span v-else class="lf-sin">Esta ficha no tiene archivos</span>
                    </div>

                    <div v-if="userDocente && tr.tipo == 0" class="lf-acciones">
                        <button type="button" class="lf-btn lf-btn-pri" title="Asignar cursos" @click="ficha = tr; getCursosDocente();">
                            <feather-icon icon="FolderIcon" svgClasses="w-4 h-4" /> Asignar a cursos
                        </button>
                    </div>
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
                                        <ion-icon v-if="item.url.substr(-3) == 'png' || item.url.substr(-3) == 'jpg' || item.url.substr(-3) == 'PNG'" style="font-size:20px;color:green;position:relative;top:5px;" name="camera-outline"></ion-icon>
                                        <!--PDF-->
                                        <ion-icon v-else style="font-size:20px;color:green;position:relative;top:5px;" name="document-outline"></ion-icon>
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
            <p class="lf-modal-guia">Elige los cursos en los que tus estudiantes verán la ficha{{ ficha.titulo ? ' «' + ficha.titulo + '»' : '' }}.</p>
            <p v-if="!cursosDocente.length" class="lf-sin">No tienes cursos disponibles para esta asignatura.</p>
            <ul v-else class="lf-cursos">
                <li v-for="(item,$index) in cursosDocente" :key="$index" class="lf-curso">
                    <span class="lf-icono"><feather-icon icon="FolderIcon" svgClasses="w-5 h-5" /></span>
                    <div class="lf-curso-texto">
                        <p class="lf-curso-nombre">{{ item.nombre }}</p>
                        <p class="lf-curso-codigo">Código {{ item.codigo }}</p>
                    </div>
                    <span v-if="item.getCurso.length > 0" class="lf-chip lf-chip-verde">Ya asignada</span>
                    <button v-if="item.getCurso.length > 0" type="button" class="lf-btn lf-btn-sec" @click="eliminarAsignacion(item)">Quitar asignación</button>
                    <button v-else type="button" class="lf-btn lf-btn-pri" @click="asignarCurso(item)">Asignar</button>
                </li>
            </ul>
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
            filtroTipo:100,
        }
    },
    computed:{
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
.lf-tabs { display: flex; gap: 4px; margin-bottom: 16px; overflow-x: auto; overflow-y: hidden; border-bottom: 1px solid #e2e8f0; scrollbar-width: none; -ms-overflow-style: none; }
.lf-tabs::-webkit-scrollbar { display: none; }
.lf-tab { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; margin-bottom: -1px; padding: 9px 14px; font-size: 0.875rem; font-weight: 500; color: #64748b; background: none; border: 0; border-bottom: 2px solid transparent; cursor: pointer; transition: color 0.15s ease, border-color 0.15s ease; }
.lf-tab:hover { color: #0f172a; }
.lf-tab-activa { color: #0369a1; border-bottom-color: #0284c7; font-weight: 600; }
.lf-cuenta { padding: 0 7px; font-size: 0.72rem; font-weight: 600; line-height: 1.4rem; color: #475569; background: #f1f5f9; border-radius: 999px; }
.lf-tab-activa .lf-cuenta { color: #0369a1; background: #e0f2fe; }
.lf-barra { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.lf-cantidad { font-size: 0.85rem; font-weight: 600; color: #64748b; }
.lf-buscar { position: relative; }
.lf-buscar .lf-buscar-icono { position: absolute !important; left: 12px; top: 50%; display: flex; color: #94a3b8; pointer-events: none; transform: translateY(-50%); }
.lf-buscar-input { width: 280px; max-width: 100%; height: 38px; padding: 6px 12px 6px 34px; font-family: inherit; font-size: 0.875rem; color: #0f172a; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; outline: none; }
.lf-buscar-input:focus { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.lf-vacio { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 32px 16px; text-align: center; border: 1px dashed #cbd5e1; border-radius: 16px; background: #fff; }
.lf-vacio-icono { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 999px; background: #f0f9ff; color: #0284c7; }
.lf-vacio-titulo { margin: 0; font-weight: 600; color: #334155; }
.lf-vacio-texto { margin: 0; font-size: 0.875rem; color: #64748b; }
.lf-lista { display: grid; grid-template-columns: 1fr; gap: 14px; margin: 0; padding: 0; list-style: none; }
.lf-tarjeta { display: flex; flex-direction: column; gap: 10px; padding: 16px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); transition: transform 0.15s ease, box-shadow 0.15s ease; }
.lf-tarjeta:hover { transform: translateY(-2px); box-shadow: 0 6px 16px rgba(15, 23, 42, 0.08); }
.lf-cab { display: flex; align-items: center; gap: 12px; }
.lf-icono { flex-shrink: 0; display: grid; place-items: center; width: 40px; height: 40px; color: #0369a1; background: #f0f9ff; border-radius: 10px; }
.lf-cab-texto { min-width: 0; }
.lf-unidad { margin: 0; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #0284c7; }
.lf-titulo { margin: 2px 0 0; font-size: 1rem; font-weight: 600; line-height: 1.3; color: #0f172a; }
.lf-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.lf-chip { padding: 2px 10px; font-size: 0.72rem; font-weight: 600; color: #475569; background: #f1f5f9; border-radius: 999px; }
.lf-chip-azul { color: #0369a1; background: #f0f9ff; }
.lf-chip-ambar { color: #b45309; background: #fffbeb; }
.lf-chip-verde { color: #047857; background: #ecfdf5; }
.lf-fecha { margin: 0; font-size: 0.75rem; color: #94a3b8; }
.lf-bloque { display: flex; flex-direction: column; gap: 6px; padding-top: 10px; border-top: 1px solid #f1f5f9; }
.lf-etiqueta { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #94a3b8; }
.lf-enlaces { display: flex; flex-wrap: wrap; gap: 8px; }
.lf-enlace { display: inline-flex; align-items: center; gap: 6px; max-width: 100%; padding: 5px 10px; font-family: inherit; font-size: 0.8rem; font-weight: 500; text-align: left; color: #334155; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; cursor: pointer; word-break: break-all; transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease; }
.lf-enlace:hover { color: #0369a1; border-color: #bae6fd; background: #f0f9ff; }
.lf-sin { font-size: 0.82rem; color: #94a3b8; }
.lf-acciones { display: flex; justify-content: flex-end; margin-top: auto; padding-top: 12px; border-top: 1px solid #f1f5f9; }
.lf-btn { display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px; font-size: 0.82rem; font-weight: 500; border: 1px solid transparent; border-radius: 10px; cursor: pointer; }
.lf-btn-pri { color: #fff; background: #0284c7; }
.lf-btn-pri:hover { background: #0369a1; }
.lf-btn-sec { color: #334155; background: #fff; border-color: #cbd5e1; }
.lf-btn-sec:hover { background: #f8fafc; }
.lf-modal-guia { margin: 0 0 12px; font-size: 0.875rem; color: #64748b; }
.lf-cursos { display: flex; flex-direction: column; gap: 8px; margin: 0; padding: 0; list-style: none; }
.lf-curso { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding: 10px 12px; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; }
.lf-curso-texto { flex: 1; min-width: 140px; }
.lf-curso-nombre { margin: 0; font-size: 0.9rem; font-weight: 600; color: #0f172a; }
.lf-curso-codigo { margin: 0; font-size: 0.78rem; color: #64748b; }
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
/* ==== modo oscuro (generado) ==== */
body.theme-dark .lf-tabs { border-bottom: 1px solid #414561; }
body.theme-dark .lf-tab { color: #c2c6dc; }
body.theme-dark .lf-tab:hover { color: #ebeefd; }
body.theme-dark .lf-tab-activa { color: hsl(201,75%,74%); }
body.theme-dark .lf-cuenta { color: #c2c6dc; background: #222a5c; }
body.theme-dark .lf-tab-activa .lf-cuenta { color: hsl(201,75%,74%); background: hsla(204,94%,60%,.16); }
body.theme-dark .lf-cantidad { color: #c2c6dc; }
body.theme-dark .lf-buscar .lf-buscar-icono { color: #9aa3c7; }
body.theme-dark .lf-buscar-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .lf-vacio { border: 1px dashed #414561; background: #171e49; }
body.theme-dark .lf-vacio-icono { background: hsla(204,100%,60%,.16); color: hsl(200,75%,74%); }
body.theme-dark .lf-vacio-titulo { color: #ebeefd; }
body.theme-dark .lf-vacio-texto { color: #c2c6dc; }
body.theme-dark .lf-tarjeta { background: #171e49; border: 1px solid #414561; }
body.theme-dark .lf-icono { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); }
body.theme-dark .lf-unidad { color: hsl(200,75%,74%); }
body.theme-dark .lf-titulo { color: #ebeefd; }
body.theme-dark .lf-chip { color: #c2c6dc; background: #222a5c; }
body.theme-dark .lf-chip-azul { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); }
body.theme-dark .lf-chip-ambar { color: hsl(26,75%,74%); background: hsla(48,100%,60%,.16); }
body.theme-dark .lf-chip-verde { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); }
body.theme-dark .lf-fecha { color: #9aa3c7; }
body.theme-dark .lf-bloque { border-top: 1px solid #414561; }
body.theme-dark .lf-etiqueta { color: #9aa3c7; }
body.theme-dark .lf-enlace { color: #ebeefd; background: #1b2252; border: 1px solid #414561; }
body.theme-dark .lf-enlace:hover { color: hsl(201,75%,74%); border-color: hsla(201,70%,60%,.45); background: hsla(204,100%,60%,.16); }
body.theme-dark .lf-sin { color: #9aa3c7; }
body.theme-dark .lf-acciones { border-top: 1px solid #414561; }
body.theme-dark .lf-btn-sec { color: #ebeefd; background: #171e49; border-color: #414561; }
body.theme-dark .lf-btn-sec:hover { background: #1b2252; }
body.theme-dark .lf-modal-guia { color: #c2c6dc; }
body.theme-dark .lf-curso { background: #171e49; border: 1px solid #414561; }
body.theme-dark .lf-curso-nombre { color: #ebeefd; }
body.theme-dark .lf-curso-codigo { color: #c2c6dc; }
body.theme-dark .imagen:hover { color: hsl(207,75%,74%); }
/* ==== fin modo oscuro ==== */
</style>