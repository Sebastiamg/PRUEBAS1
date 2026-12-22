<template>
<div class="ad">
    <encabezado-curso titulo="Adaptaciones curriculares" subtitulo="Documentos por unidad para adaptar tus clases." icono="LayersIcon" color="violeta" regresar-a="/docente/cursos_asig_docente" :con-regresar="grupo_usuario != 1">
        <button v-if="grupo_usuario == 1" type="button" class="ad-boton" @click="crearAdaptacion()">
            <feather-icon icon="PlusIcon" svgClasses="w-4 h-4" /> Agregar adaptación
        </button>
    </encabezado-curso>

    <!-- Buscador y total -->
    <div v-if="!cargando && adaptaciones.length" class="ad-barra">
        <div class="ad-campo">
            <feather-icon icon="SearchIcon" svgClasses="w-4 h-4" class="ad-lupa" />
            <input v-model="busqueda" class="ad-input" type="text" placeholder="Buscar por nombre o asignatura" aria-label="Buscar adaptación" autocomplete="off">
        </div>
        <span class="ad-total"><b>{{ filtradas.length }}</b> de {{ adaptaciones.length }} adaptaciones</span>
    </div>

    <div v-if="cargando" class="ad-aviso">Cargando adaptaciones…</div>
    <div v-else-if="!adaptaciones.length" class="ad-vacio">
        <span class="ad-vacio-icono"><feather-icon icon="LayersIcon" svgClasses="w-6 h-6" /></span>
        <p class="ad-vacio-titulo">Todavía no hay adaptaciones curriculares</p>
        <p class="ad-desc">Cuando se publiquen para esta asignatura aparecerán aquí.</p>
    </div>
    <div v-else-if="!filtradas.length" class="ad-vacio">
        <span class="ad-vacio-icono"><feather-icon icon="SearchIcon" svgClasses="w-6 h-6" /></span>
        <p class="ad-vacio-titulo">No encontramos «{{ busqueda }}»</p>
        <p class="ad-desc">Prueba con otra palabra.</p>
    </div>
    <ul v-else class="ad-grid">
        <li v-for="item in filtradas" :key="item.id">
            <article class="ad-card">
                <header class="ad-card-cab">
                    <span class="ad-card-icono"><feather-icon icon="FileTextIcon" svgClasses="w-5 h-5" /></span>
                    <div class="ad-card-titulo">
                        <h2 class="ad-nombre">{{ item.nombre }}</h2>
                        <span class="ad-asig">{{ item.nombreasignatura }}</span>
                    </div>
                    <span v-if="grupo_usuario == 1" class="ad-estado" :class="item.estado ? 'ad-estado-on' : 'ad-estado-off'">{{ item.estado ? 'Publicado' : 'Inactivo' }}</span>
                </header>
                <p v-if="item.descripcion" class="ad-descripcion">{{ item.descripcion }}</p>

                <div class="ad-unidades" aria-label="Unidades con archivo">
                    <span v-for="n in 6" :key="n" class="ad-unidad" :class="item['unidad' + n].length ? 'ad-unidad-si' : 'ad-unidad-no'" :title="item['unidad' + n].length ? 'Unidad ' + n + ' disponible' : (grupo_usuario == 1 ? 'Sin Unidad ' + n : 'Unidad ' + n + ' no disponible por el momento')">U{{ n }}</span>
                </div>

                <footer class="ad-pie">
                    <span class="ad-fecha">Actualizada: {{ item.updated_at | fecha }}</span>
                    <span class="ad-acciones">
                        <button v-if="grupo_usuario == 1" type="button" class="ad-icono" title="Editar contenido" aria-label="Editar contenido" @click="editarAdaptacion(item)"><feather-icon icon="EditIcon" svgClasses="w-4 h-4" /></button>
                        <button v-if="grupo_usuario == 1" type="button" class="ad-icono ad-icono-peligro" title="Eliminar contenido" aria-label="Eliminar contenido" @click="openConfirmEliminar(item)"><feather-icon icon="Trash2Icon" svgClasses="w-4 h-4" /></button>
                        <button v-if="puedeVer" type="button" class="ad-ver" @click="verAdaptacion(item)">Ver unidades <feather-icon icon="ArrowRightIcon" svgClasses="w-4 h-4" /></button>
                    </span>
                </footer>
            </article>
        </li>
    </ul>
</div>
</template>

<script>
import Vue from 'vue'
import axios from 'axios'
import vSelect from 'vue-select'
import moment from "moment";
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
Vue.filter('fecha', function (value) {
    if (value) {
        return moment(String(value)).format('YYYY-MM-DD HH:mm')
    }
});
export default {
    components: {
        'v-select': vSelect,
        EncabezadoCurso,
    },
    computed: {
        puedeVer() {
            return this.usuario && this.usuario.id_group == 16 ? this.adaptacion.ver == '1' : true
        },
        filtradas() {
            const q = this.busqueda.trim().toLowerCase()
            if (!q) return this.adaptaciones
            return this.adaptaciones.filter(a => ((a.nombre || '') + ' ' + (a.nombreasignatura || '') + ' ' + (a.descripcion || '')).toLowerCase().includes(q))
        },
    },
    data() {
        return {
            busqueda: '',
            cargando: true,
            tmpAdaptaciones: [],
            adaptaciones: [],
            edita: '',
            usuario: '',
            grupo_usuario: '',
            id_asignaturaDocente: '',
               //====VARIABLES PARA RECURSOS EXTERNOS
            libro:{
                libroweb:'1',
                libro_con_guia:'1',
                guia_didactica:'1',
                unidades:'1',
            },
            curso:{
                ver:'1',
                agregar:'1',
                editar:'1',
                eliminar:'1',
            },
            cuaderno:{
                guia:'1',
                didactica:'1',
                web:'1',
            },
            planificacion:{
                descargar:'1',
                visualizar:'1',
            },
            //variables para recursos adicionales
            mijuego:{
                agregar:'1',
                editar:'1',
                eliminar:'1',
                ver:'1',
                asignar:'1',
            },
            juegoProlipa:{
                asignar:'1',
                ver:'1',
                previsualizar:'1',
            },
            materialDigital:{
                ver:'1',
                previsualizar:'1',
                asignar:'1',
            },
            materialpdf:{
                subir:'1',
                ver:'1',
                descargar:'1',
                asignar:'1',
            },
            propuesta:{
                ver:'1',
            },
            adaptacion:{
                ver:'1',
            },
            articulo:{
                lengua:'1',
                matematica:'1',
                naturales:'1',
                sociales:'1',
                ensenanza:'1',
            },
            documentom:{
                ver:'1',
            },
            permisosExternos:'',
          //fin de variables para recursos adicionales
          //FIN DE VARIABLES PARA RECURSOS EXTERNOS
        }
    },
    mounted() {
        let me = this;
        localStorage.removeItem('editarA');
        localStorage.removeItem('contenidoAD');
        me.usuario = JSON.parse(localStorage.getItem('usuario'));
        me.id_asignaturaDocente = localStorage.getItem('idasignatura');
        me.grupo_usuario = me.usuario.id_group;
        me.getAdaptaciones();
        //PERMISOS EXTERNOS
        if(localStorage.status_permisos == "yes"){
            me.permisosExternos = JSON.parse(localStorage.permisosExternos)
            me.libro                    = me.permisosExternos.permisos_libros
            me.curso                    = me.permisosExternos.permisos_cursos
            me.cuaderno                 = me.permisosExternos.permisos_cuadernos
            me.planificacion            = me.permisosExternos.permisos_planificaciones
            //data de los recursos adicionales
            me.mijuego                  = me.permisosExternos.zona_diversion_mi_juego
            me.juegoProlipa             = me.permisosExternos.zona_diversion_juego_prolipa
            me.materialDigital          = me.permisosExternos.material_apoyo_digital
            me.materialpdf              = me.permisosExternos.material_apoyo_pdf
            me.propuesta                = me.permisosExternos.propuestas_metodologicas
            me.adaptacion               = me.permisosExternos.adaptaciones
            me.articulo                 = me.permisosExternos.articulos
            me.documentom               = me.permisosExternos.documentos_ministeriales
        }
        //FIN DE PERMISOS EXTERNOS
    },
    methods: {
        getAdaptaciones() {
              let me = this;
            me.cargando = true
            if (me.grupo_usuario == 1) { //todas las propuestas metodologicas, para los administradores
                this.$http.get(this.$server_url+'adaptaciones?admin=yes')
                    .then(res => {
                        me.cargando = false
                        let datos = res.data
                        for (let i = 0; i < datos.length; i++) {
                            //files
                            let fUnidad1   = []
                            let fUnidad2   = []
                            let fUnidad3   = []
                            let fUnidad4   = []
                            let fUnidad5   = []
                            let fUnidad6   = []
                            fUnidad1       =  datos[i].files.filter(p => p.unidad == 1)
                            fUnidad2       =  datos[i].files.filter(p => p.unidad == 2)
                            fUnidad3       =  datos[i].files.filter(p => p.unidad == 3)
                            fUnidad4       =  datos[i].files.filter(p => p.unidad == 4)
                            fUnidad5       =  datos[i].files.filter(p => p.unidad == 5)
                            fUnidad6       =  datos[i].files.filter(p => p.unidad == 6)
                            //guardar en arreglo
                            me.adaptaciones.push({
                                "id": datos[i].id,
                                "idusuario": datos[i].idusuario,
                                "responsable": datos[i].responsable,
                                "grupo_usuario": datos[i].grupo_usuario,
                                "nombre": datos[i].nombre,
                                "descripcion": datos[i].descripcion,
                                "nombreasignatura": datos[i].nombreasignatura,
                                "asignatura_id": datos[i].asignatura_id,
                                "estado": datos[i].estado,
                                "created_at": datos[i].created_at,
                                "updated_at": datos[i].updated_at,
                                "unidad1": fUnidad1,
                                "unidad2": fUnidad2,
                                "unidad3": fUnidad3,
                                "unidad4": fUnidad4,
                                "unidad5": fUnidad5,
                                "unidad6": fUnidad6,

                            })
                        }
                        console.log('rr',me.adaptaciones)
                    })
                    .catch(error => {
                        console.log(error)
                        me.cargando = false
                    })
            }
            if (me.grupo_usuario != 1) { //propuestas metodologicas ACTIVAS para los docentes
                this.$http.get(this.$server_url+'adaptaciones?docentes=yes')
                    .then(res => {
                         let datos = res.data
                        for (let i = 0; i < datos.length; i++) {
                            //files
                            let fUnidad1   = []
                            let fUnidad2   = []
                            let fUnidad3   = []
                            let fUnidad4   = []
                            let fUnidad5   = []
                            let fUnidad6   = []
                            fUnidad1       =  datos[i].files.filter(p => p.unidad == 1)
                            fUnidad2       =  datos[i].files.filter(p => p.unidad == 2)
                            fUnidad3       =  datos[i].files.filter(p => p.unidad == 3)
                            fUnidad4       =  datos[i].files.filter(p => p.unidad == 4)
                            fUnidad5       =  datos[i].files.filter(p => p.unidad == 5)
                            fUnidad6       =  datos[i].files.filter(p => p.unidad == 6)
                            //guardar en arreglo
                            me.tmpAdaptaciones.push({
                                "id": datos[i].id,
                                "idusuario": datos[i].idusuario,
                                "responsable": datos[i].responsable,
                                "grupo_usuario": datos[i].grupo_usuario,
                                "nombre": datos[i].nombre,
                                "descripcion": datos[i].descripcion,
                                "nombreasignatura": datos[i].nombreasignatura,
                                "asignatura_id": datos[i].asignatura_id,
                                "estado": datos[i].estado,
                                "created_at": datos[i].created_at,
                                "updated_at": datos[i].updated_at,
                                "unidad1": fUnidad1,
                                "unidad2": fUnidad2,
                                "unidad3": fUnidad3,
                                "unidad4": fUnidad4,
                                "unidad5": fUnidad5,
                                "unidad6": fUnidad6,

                            })
                        }
                        // me.tmpAdaptaciones = res.data
                        for (let index = 0; index < me.tmpAdaptaciones.length; index++) {
                            if (me.tmpAdaptaciones[index].asignatura_id == me.id_asignaturaDocente) {
                                me.adaptaciones.push(me.tmpAdaptaciones[index])
                            }
                        }
                        // console.log(me.tmpAdaptaciones, me.adaptaciones)
                        me.cargando = false

                    })
                    .catch(error => {
                        console.log(error)
                        me.cargando = false
                    })
            }
        },
        crearAdaptacion() {
            let me = this;
            localStorage.editarA = 1
            me.$router.push('/adaptaciones2/nuevaA')
        },
        editarAdaptacion(item) {
            let me = this;
            localStorage.editarA = 2;
            localStorage.contenidoAD = JSON.stringify(item);
            me.$router.push('/adaptaciones2/nuevaA')
        },
        verAdaptacion(item) {
            let me = this;
            localStorage.editarA = 2;
            localStorage.contenidoAD = JSON.stringify(item);
            if (me.grupo_usuario == 1) {
                me.$router.push('/adaptacionesAdmin2/verA')
            }
            if (me.grupo_usuario == 6 || me.grupo_usuario == 9) {
                me.$router.push('/adaptaciones2/verA')
            }
            if (me.grupo_usuario == 16) {
                me.$router.push('/colegios/adaptaciones2/verA')
            }
            if (me.grupo_usuario == 10) {
                me.$router.push('/director/institucion/docentes/contenidos/libro/adaptaciones2/ver')
            }
        },
        openConfirmEliminar(item) {
            let me = this;
            me.eliminaAdap = item
            // console.log(item)
            me.$vs.dialog({
                type: 'confirm',
                color: 'danger',
                title: `Confirmar`,
                text: '¿Está seguro en eliminar este archivo?',
                acceptText: 'Aceptar',
                cancelText: 'Cancelar',
                accept: me.eliminarAdaptacion
            })
        },
        eliminarAdaptacion() {
            let me = this;
            //eliminar archivo
            if (me.eliminaAdap.unidad1[0] != undefined) {
                axios.get(this.$data_url+'api/adaptacion/file/eliminar?id='+me.eliminaAdap.unidad1[0].id)
                    .then(function (res) {
                        me.$vs.notify({
                            text: 'Unidad 1, eliminada',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        })
                    })
                    .catch(function (error) {
                        console.log("No se elimina la unidad 1");
                    })
            }
            if (me.eliminaAdap.unidad2[0] != undefined) {
                axios.get(this.$data_url+'api/adaptacion/file/eliminar?id='+me.eliminaAdap.unidad2[0].id)
                    .then(function (res) {
                        me.$vs.notify({
                            text: 'Unidad 2, eliminada',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        })
                    })
                    .catch(function (error) {
                        console.log("No se elimina la unidad 2");
                    })
            }
            if (me.eliminaAdap.unidad3[0] != undefined) {
                axios.get(this.$data_url+'api/adaptacion/file/eliminar?id='+me.eliminaAdap.unidad3[0].id)
                    .then(function (res) {
                        me.$vs.notify({
                            text: 'Unidad 3, eliminada',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        })
                    })
                    .catch(function (error) {
                        console.log("No se elimina la unidad 3");
                    })
            }
            if (me.eliminaAdap.unidad4[0] != undefined) {
                axios.get(this.$data_url+'api/adaptacion/file/eliminar?id='+me.eliminaAdap.unidad4[0].id)
                    .then(function (res) {
                        me.$vs.notify({
                            text: 'Unidad 4, eliminada',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        })
                    })
                    .catch(function (error) {
                        console.log("No se elimina la unidad 4");
                    })
            }
            if (me.eliminaAdap.unidad5[0] != undefined) {
                axios.get(this.$data_url+'api/adaptacion/file/eliminar?id='+me.eliminaAdap.unidad5[0].id)
                    .then(function (res) {
                        me.$vs.notify({
                            text: 'Unidad 5, eliminada',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        })
                    })
                    .catch(function (error) {
                        console.log("No se elimina la unidad 5");
                    })
            }
            if (me.eliminaAdap.unidad6[0] != undefined) {
                axios.get(this.$data_url+'api/adaptacion/file/eliminar?id='+me.eliminaAdap.unidad6[0].id)
                    .then(function (res) {
                        me.$vs.notify({
                            text: 'Unidad 6, eliminada',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        })
                    })
                    .catch(function (error) {
                        console.log("No se elimina la unidad 6");
                    })
            }
            me.adaptaciones =[]
            //eliminar adaptacion curricular
            axios.get(this.$data_url+'api/adaptacion/file/eliminar?id='+me.eliminaAdap.id+'&eliminaAdaptacion=yes')
                .then(res => {
                    me.$vs.notify({
                        text: 'Adaptación curricular eliminada correctamente',
                        color: 'success',
                        iconPack: 'feather',
                        icon: 'icon-check'
                    })
                    me.getAdaptaciones()
                })
                .catch(error => {
                    console.log(error)
                    me.$vs.notify({
                        text: 'No se eliminó la Adaptación curricular',
                        color: 'warning',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    })
                })
        },
    }
}
</script>

<style scoped>
.ad{ max-width: 1100px; }
.ad-desc{ margin: 2px 0 0; font-size: 0.875rem; color: #64748b; }
.ad-boton{ display: inline-flex; align-items: center; gap: 6px; height: 40px; padding: 0 18px; font-size: 0.875rem; font-weight: 600; color: #fff; background: #0284c7; border: 0; border-radius: 10px; cursor: pointer; }
.ad-boton:hover{ background: #0369a1; }
.ad-barra{ display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; margin-bottom: 20px; padding: 14px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.ad-campo{ position: relative; flex: 1; min-width: 12rem; }
.ad-campo .ad-lupa{ position: absolute !important; left: 12px; top: 50%; transform: translateY(-50%); display: flex; color: #94a3b8; pointer-events: none; }
.ad-input{ width: 100%; height: 40px; padding: 9px 12px 9px 34px; font-family: inherit; font-size: 0.95rem; color: #0f172a; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; outline: none; }
.ad-input:focus{ border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.ad-total{ font-size: 0.85rem; color: #64748b; }
.ad-total b{ color: #334155; }
.ad-aviso{ padding: 24px; text-align: center; font-size: 0.875rem; color: #64748b; }
.ad-vacio{ display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 32px 16px; text-align: center; border: 1px dashed #cbd5e1; border-radius: 16px; background: #fff; }
.ad-vacio-icono{ display: grid; place-items: center; width: 48px; height: 48px; border-radius: 999px; background: #f5f3ff; color: #7c3aed; }
.ad-vacio-titulo{ margin: 0; font-weight: 600; color: #334155; }
.ad-grid{ list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr; gap: 16px; }
.ad-card{ display: flex; flex-direction: column; gap: 12px; height: 100%; padding: 16px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease; }
.ad-card:hover{ transform: translateY(-2px); border-color: #7dd3fc; box-shadow: 0 6px 18px rgba(15, 23, 42, 0.1); }
.ad-card-cab{ display: flex; align-items: flex-start; gap: 10px; }
.ad-card-icono{ flex-shrink: 0; display: grid; place-items: center; width: 38px; height: 38px; border-radius: 10px; color: #6d28d9; background: #f5f3ff; }
.ad-card-titulo{ flex: 1; min-width: 0; }
.ad-nombre{ margin: 0; font-size: 0.98rem; font-weight: 600; line-height: 1.3; color: #0f172a; word-break: break-word; }
.ad-asig{ display: block; margin-top: 2px; font-size: 0.8rem; color: #0369a1; }
.ad-estado{ flex-shrink: 0; padding: 2px 9px; font-size: 0.7rem; font-weight: 600; border-radius: 999px; }
.ad-estado-on{ color: #047857; background: #ecfdf5; }
.ad-estado-off{ color: #b91c1c; background: #fef2f2; }
.ad-descripcion{ margin: 0; font-size: 0.85rem; line-height: 1.45; color: #475569; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.ad-unidades{ display: flex; flex-wrap: wrap; gap: 6px; }
.ad-unidad{ min-width: 32px; padding: 2px 8px; text-align: center; font-size: 0.72rem; font-weight: 600; border-radius: 999px; }
.ad-unidad-si{ color: #0369a1; background: #e0f2fe; }
.ad-unidad-no{ color: #94a3b8; background: #f1f5f9; text-decoration: line-through; }
.ad-pie{ display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; padding-top: 12px; border-top: 1px solid #eef2f7; }
.ad-fecha{ font-size: 0.72rem; color: #94a3b8; }
.ad-acciones{ display: inline-flex; align-items: center; gap: 6px; }
.ad-ver{ display: inline-flex; align-items: center; gap: 4px; height: 34px; padding: 0 14px; font-size: 0.85rem; font-weight: 600; color: #fff; background: #0284c7; border: 0; border-radius: 9px; cursor: pointer; }
.ad-ver:hover{ background: #0369a1; }
.ad-icono{ display: grid; place-items: center; width: 34px; height: 34px; color: #64748b; background: #fff; border: 1px solid #e2e8f0; border-radius: 9px; cursor: pointer; }
.ad-icono:hover{ color: #0369a1; background: #f0f9ff; border-color: #bae6fd; }
.ad-icono-peligro:hover{ color: #b91c1c; background: #fef2f2; border-color: #fecaca; }
@media (min-width: 640px){ .ad-grid{ grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1024px){ .ad-grid{ grid-template-columns: repeat(3, 1fr); } }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .ad-desc { color: #c2c6dc; }
body.theme-dark .ad-barra { background: #171e49; border: 1px solid #414561; }
body.theme-dark .ad-campo .ad-lupa { color: #9aa3c7; }
body.theme-dark .ad-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .ad-total { color: #c2c6dc; }
body.theme-dark .ad-total b { color: #ebeefd; }
body.theme-dark .ad-aviso { color: #c2c6dc; }
body.theme-dark .ad-vacio { border: 1px dashed #414561; background: #171e49; }
body.theme-dark .ad-vacio-icono { background: hsla(250,100%,60%,.16); color: hsl(262,75%,74%); }
body.theme-dark .ad-vacio-titulo { color: #ebeefd; }
body.theme-dark .ad-card { background: #171e49; border: 1px solid #414561; }
body.theme-dark .ad-card:hover { border-color: hsla(199,70%,60%,.45); }
body.theme-dark .ad-card-icono { color: hsl(263,75%,74%); background: hsla(250,100%,60%,.16); }
body.theme-dark .ad-nombre { color: #ebeefd; }
body.theme-dark .ad-asig { color: hsl(201,75%,74%); }
body.theme-dark .ad-estado-on { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); }
body.theme-dark .ad-estado-off { color: hsl(0,75%,74%); background: hsla(0,86%,60%,.16); }
body.theme-dark .ad-descripcion { color: #c2c6dc; }
body.theme-dark .ad-unidad-si { color: hsl(201,75%,74%); background: hsla(204,94%,60%,.16); }
body.theme-dark .ad-unidad-no { color: #9aa3c7; background: #222a5c; }
body.theme-dark .ad-pie { border-top: 1px solid #414561; }
body.theme-dark .ad-fecha { color: #9aa3c7; }
body.theme-dark .ad-icono { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .ad-icono:hover { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); border-color: hsla(201,70%,60%,.45); }
body.theme-dark .ad-icono-peligro:hover { color: hsl(0,75%,74%); background: hsla(0,86%,60%,.16); border-color: hsla(0,70%,60%,.45); }
/* ==== fin modo oscuro ==== */
</style>
