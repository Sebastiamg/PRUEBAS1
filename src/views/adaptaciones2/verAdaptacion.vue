<template>
<div class="av">
    <encabezado-curso titulo="Adaptación curricular" :subtitulo="adaptacion.nombre || 'Archivos por unidad.'" icono="LayersIcon" color="violeta" regresar-a="/adaptaciones2" />

    <!-- Datos generales -->
    <section class="av-info">
        <div class="av-dato av-dato-ancho">
            <span class="av-etiqueta">Nombre</span>
            <span class="av-valor av-valor-fuerte">{{ adaptacion.nombre }}</span>
        </div>
        <div class="av-dato">
            <span class="av-etiqueta">Asignatura</span>
            <span class="av-valor">{{ adaptacion.nombreasignatura }}</span>
        </div>
        <div class="av-dato">
            <span class="av-etiqueta">Estado</span>
            <span class="av-estado" :class="adaptacion.estado ? 'av-estado-on' : 'av-estado-off'">{{ adaptacion.estado ? 'Disponible' : 'Inactivo' }}</span>
        </div>
        <div v-if="adaptacion.descripcion" class="av-dato av-dato-completo">
            <span class="av-etiqueta">Descripción</span>
            <span class="av-valor">{{ adaptacion.descripcion }}</span>
        </div>
    </section>

    <h2 class="av-seccion">Unidades</h2>
    <ul class="av-grid">
        <li v-for="u in unidades" :key="u.n">
            <article class="av-card" :class="{ 'av-card-vacia': !u.tiene }">
                <header class="av-card-cab">
                    <span class="av-num">{{ u.n }}</span>
                    <h3 class="av-card-titulo">Unidad {{ u.n }}</h3>
                </header>
                <template v-if="u.tiene">
                    <p class="av-archivo" :title="u.archivos[0].archivo">
                        <feather-icon icon="FileIcon" svgClasses="w-4 h-4" class="av-archivo-icono" />
                        <span class="av-archivo-nombre">{{ nombreCorto(u.archivos[0]) }}</span>
                    </p>
                    <div class="av-acciones">
                        <button type="button" class="av-ver" title="Visualizar archivo" @click="mostrarArchivo(u.archivos, u.n)">
                            <feather-icon icon="EyeIcon" svgClasses="w-4 h-4" /> Visualizar
                        </button>
                        <button v-if="puedeDescargar" type="button" class="av-descargar" title="Descargar archivo en mi equipo" @click="descargaArchivo(u.archivos[0])">
                            <feather-icon icon="DownloadIcon" svgClasses="w-4 h-4" /> Descargar
                        </button>
                    </div>
                </template>
                <p v-else class="av-sin">Esta unidad no está disponible por el momento.</p>
            </article>
        </li>
    </ul>
</div>
</template>

<script>
import historicoMixin from "@/mixins/historicomix";
import Vue from 'vue'
import axios from 'axios'
import vSelect from 'vue-select'
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
export default {
    components: {
        'v-select': vSelect,
        EncabezadoCurso,
    },
    computed: {
        // Las 6 unidades con su archivo (si lo hay)
        unidades() {
            const a = this.adaptacion || {}
            return [1, 2, 3, 4, 5, 6].map(n => {
                const archivos = Array.isArray(a['unidad' + n]) ? a['unidad' + n] : []
                return { n, archivos, tiene: archivos.length > 0 }
            })
        },
        puedeDescargar() {
            return [1, 6, 9, 16].includes(Number(this.grupo_usuario))
        },
    },
     mixins: [historicoMixin],
    data() {
        return {
            asignaturas: [],
            asignaturaSelect: {
                'idasignatura': 0,
                'nombreasignatura': '',
                'area_idarea': '',
                'nivel_idnivel': '',
                'user_grupoUsuario': '',
                'user_idUsuario': '',
                'user_nombreUsuario': '',
                'user_email': '',
                'asignatura_id':'',
            },
            adaptacion: {
                'id': '',
                'nombre': "",
                'descripcion': '',
                'asignatura': '',
                'unidad1': '',
                'unidad2': '',
                'unidad3': '',
                'unidad4': '',
                'unidad5': '',
                'unidad6': '',
                'estado': '',
            },
            datosEditar: '',
            adaptacion: '',
            asignaturaSelect: '',
            titulo: '',
            long_name_file: 25, //longitud del nombre de archivo a mostrar
            usuario: '',
            grupo_usuario: '',
            miusuario:'',
            asignatura_id:0,
            nombreasignatura:''

        }
    },
    mounted() {
        let me = this;
        localStorage.removeItem('verArticulo');
        me.datosEditar = JSON.parse(localStorage.getItem('contenidoAD'));
        me.usuario = JSON.parse(localStorage.getItem('usuario'));
        me.miusuario=me.usuario
        me.grupo_usuario = me.usuario.id_group;
        me.adaptacion = {
            "id":               me.datosEditar.id,
            "idusuario":        me.datosEditar.idusuario,
            "responsable":      me.datosEditar.responsable,
            "grupo_usuario":    me.datosEditar.grupo_usuario,
            "nombre":           me.datosEditar.nombre,
            "descripcion":      me.datosEditar.descripcion,
            "nombreasignatura": me.datosEditar.nombreasignatura,
            "asignatura_id":    me.datosEditar.asignatura_id,
            "estado":           me.datosEditar.estado,
            "created_at":       me.datosEditar.created_at,
            "updated_at":       me.datosEditar.updated_at,
            "unidad1":          me.datosEditar.unidad1,
            "unidad2":          me.datosEditar.unidad2,
            "unidad3":          me.datosEditar.unidad3,
            "unidad4":          me.datosEditar.unidad4,
            "unidad5":          me.datosEditar.unidad5,
            "unidad6":          me.datosEditar.unidad6
        };
        console.log('ff',me.datosEditar.nombreasignatura)
        me.asignatura_id     = me.datosEditar.asignatura_id
        // me.asignaturaSelect.nombreasignatura = me.datosEditar.nombreasignatura
        // me.adaptacion = me.datosEditar;
        // me.asignaturaSelect = me.datosEditar.asignatura
        me.titulo = 'Ver contenido de la adaptación curricular'
        // console.log(me.datosEditar)
        // console.log(me.datosEditar.unidad1[0])
    },
    methods: {
        nombreCorto(f) {
            const nombre = f.archivo || ''
            return nombre.length > this.long_name_file ? nombre.substr(0, this.long_name_file) + '.....' + (f.ext || '') : nombre
        },
        descargaArchivo(item) {
            console.log(item)
            if (this.grupo_usuario == 9) {
                this.$vs.notify({
                    text: 'El archivo no esta disponible en la version DEMO',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return
            }
            // this.$vs.loading()
            let me = this;
            let h_idinstitucion = me.miusuario.institucion_idInstitucion;
            let h_idusuario = me.miusuario.idusuario;
            let h_idgrupo = me.miusuario.id_group;
            let h_idasignatura = me.asignatura_id
            let h_nombreasignatura = me.adaptacion.nombreasignatura
            let h_recursotipo = 6; //6 =adaptacion
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'descargar',
                'recurso_tipo': 'adaptacion',
                'recurso_nombre': item.archivo,
                'recurso_detalle': '',
            }
            //saveHistoricoVisitas(idinstitucion, idusuario, idgrupo, idasignatura,nombreasignatura,recurso, tipo_recurso, datos
            // console.log(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo,datoHistorico)
            me.historicoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico);
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
            let url2 = this.$data_url+'archivos/adaptaciones/'+item.url
            window.open(url2)

        },
        mostrarArchivo(item) {
            let me = this;

            let h_idinstitucion = me.miusuario.institucion_idInstitucion;
            let h_idusuario = me.miusuario.idusuario;
            let h_idgrupo = me.miusuario.id_group;
            let h_idasignatura = me.asignatura_id
            let h_nombreasignatura = me.adaptacion.nombreasignatura
            let h_recursotipo = 6; //6 =adaptacion
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'ver',
                'recurso_tipo': 'adaptacion',
                'recurso_nombre': item[0].archivo,
                'recurso_detalle': '',
            }
            // console.log(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo,datoHistorico)
            me.historicoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico);
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
            if (item[0].url.substr(-3) == "pdf" || item[0].url.substr(-3) == "png" || item[0].url.substr(-3) == "jpg" || item[0].url.substr(-3) == "PNG") {
                window.open(this.$data_url+'archivos/adaptaciones/' + item[0].url, '_blank');
            } else if ( item[0].url.substr(-3) == "doc" || item[0].url.substr(-3) == "ocx" || item[0].url.substr(-3) == "xls" || item[0].url.substr(-3) == "lsx" ) {
                window.open('https://view.officeapps.live.com/op/embed.aspx?src='+this.$data_url+'archivos/adaptaciones/' + item[0].url, '_blank');
            }
            // me.$vs.loading()
            // localStorage.setItem('verArticulo', JSON.stringify(item[0]));
            // me.$vs.loading.close()
            // me.$router.push('/verArchivo');
        },

        volver() {
            this.$router.go(-1);
        },
    }
}
</script>

<style scoped>
.av{ max-width: 1100px; }
.av-info{ display: grid; grid-template-columns: 1fr; gap: 14px 20px; margin-bottom: 24px; padding: 18px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.av-dato{ display: flex; flex-direction: column; align-items: flex-start; gap: 3px; min-width: 0; }
.av-etiqueta{ font-size: 0.72rem; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: #94a3b8; }
.av-valor{ font-size: 0.92rem; line-height: 1.45; color: #334155; word-break: break-word; }
.av-valor-fuerte{ font-size: 1.05rem; font-weight: 600; color: #0f172a; }
.av-estado{ padding: 2px 10px; font-size: 0.78rem; font-weight: 600; border-radius: 999px; }
.av-estado-on{ color: #047857; background: #ecfdf5; }
.av-estado-off{ color: #b91c1c; background: #fef2f2; }
.av-seccion{ margin: 0 0 12px; font-size: 1.05rem; font-weight: 600; color: #0f172a; }
.av-grid{ list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr; gap: 16px; }
.av-card{ display: flex; flex-direction: column; gap: 12px; height: 100%; padding: 16px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease; }
.av-card:hover{ transform: translateY(-2px); border-color: #7dd3fc; box-shadow: 0 6px 18px rgba(15, 23, 42, 0.1); }
.av-card-vacia{ background: #f8fafc; border-style: dashed; box-shadow: none; }
.av-card-vacia:hover{ transform: none; border-color: #e2e8f0; box-shadow: none; }
.av-card-cab{ display: flex; align-items: center; gap: 10px; }
.av-num{ display: grid; place-items: center; width: 34px; height: 34px; font-weight: 700; color: #6d28d9; background: #f5f3ff; border-radius: 10px; }
.av-card-vacia .av-num{ color: #94a3b8; background: #f1f5f9; }
.av-card-titulo{ margin: 0; font-size: 0.98rem; font-weight: 600; color: #0f172a; }
.av-archivo{ display: flex; align-items: center; gap: 8px; margin: 0; padding: 8px 10px; font-size: 0.85rem; color: #475569; background: #f8fafc; border-radius: 9px; }
.av-archivo-icono{ flex-shrink: 0; color: #94a3b8; }
.av-archivo-nombre{ min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.av-acciones{ display: flex; flex-wrap: wrap; gap: 8px; margin-top: auto; }
.av-ver, .av-descargar{ display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 36px; padding: 0 14px; font-size: 0.85rem; font-weight: 600; border-radius: 9px; cursor: pointer; }
.av-ver{ flex: 1; color: #fff; background: #0284c7; border: 0; }
.av-ver:hover{ background: #0369a1; }
.av-descargar{ color: #475569; background: #fff; border: 1px solid #cbd5e1; }
.av-descargar:hover{ color: #0369a1; background: #f0f9ff; border-color: #bae6fd; }
.av-sin{ margin: 0; font-size: 0.85rem; color: #94a3b8; }
@media (min-width: 640px){ .av-info{ grid-template-columns: 2fr 1fr 1fr; } .av-dato-completo{ grid-column: 1 / -1; } .av-grid{ grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1024px){ .av-grid{ grid-template-columns: repeat(3, 1fr); } }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .av-info { background: #171e49; border: 1px solid #414561; }
body.theme-dark .av-etiqueta { color: #9aa3c7; }
body.theme-dark .av-valor { color: #ebeefd; }
body.theme-dark .av-valor-fuerte { color: #ebeefd; }
body.theme-dark .av-estado-on { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); }
body.theme-dark .av-estado-off { color: hsl(0,75%,74%); background: hsla(0,86%,60%,.16); }
body.theme-dark .av-seccion { color: #ebeefd; }
body.theme-dark .av-card { background: #171e49; border: 1px solid #414561; }
body.theme-dark .av-card:hover { border-color: hsla(199,70%,60%,.45); }
body.theme-dark .av-card-vacia { background: #1b2252; }
body.theme-dark .av-card-vacia:hover { border-color: #414561; }
body.theme-dark .av-num { color: hsl(263,75%,74%); background: hsla(250,100%,60%,.16); }
body.theme-dark .av-card-vacia .av-num { color: #9aa3c7; background: #222a5c; }
body.theme-dark .av-card-titulo { color: #ebeefd; }
body.theme-dark .av-archivo { color: #c2c6dc; background: #1b2252; }
body.theme-dark .av-archivo-icono { color: #9aa3c7; }
body.theme-dark .av-descargar { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .av-descargar:hover { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); border-color: hsla(201,70%,60%,.45); }
body.theme-dark .av-sin { color: #9aa3c7; }
/* ==== fin modo oscuro ==== */
</style>
