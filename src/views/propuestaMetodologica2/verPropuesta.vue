<template>
<div class="pv">
    <encabezado-curso v-if="grupo_usuario != 1" titulo="Propuesta metodológica" :subtitulo="adaptacion.nombre" icono="FileTextIcon" color="azul" :regresar-a="regresarA" />
    <button v-else type="button" class="pv-volver" @click="volver()">
        <feather-icon icon="ArrowLeftIcon" svgClasses="w-4 h-4" /> Regresar
    </button>

    <!-- Datos generales -->
    <section class="pv-card pv-datos">
        <div class="pv-dato pv-dato-ancho">
            <span class="pv-etiqueta">Nombre</span>
            <p class="pv-valor pv-valor-grande">{{ adaptacion.nombre }}</p>
        </div>
        <div v-if="adaptacion.descripcion" class="pv-dato pv-dato-ancho">
            <span class="pv-etiqueta">Descripción</span>
            <p class="pv-valor">{{ adaptacion.descripcion }}</p>
        </div>
        <div class="pv-dato">
            <span class="pv-etiqueta">Asignatura</span>
            <p class="pv-valor">{{ adaptacion.nombreasignatura }}</p>
        </div>
        <div class="pv-dato">
            <span class="pv-etiqueta">Estado</span>
            <p class="pv-valor">
                <span v-if="adaptacion.estado" class="pv-estado pv-estado-ok">Disponible</span>
                <span v-else class="pv-estado pv-estado-no">Inactivo</span>
            </p>
        </div>
    </section>

    <!-- Unidades -->
    <div class="pv-barra">
        <h2 class="pv-subtitulo">Documentos por unidad</h2>
        <span class="pv-chip" :class="{ 'pv-chip-ok': disponibles > 0 }">{{ disponibles }} de 6 disponibles</span>
    </div>
    <div class="pv-grid">
        <article v-for="u in unidades" :key="u.n" class="pv-unidad" :class="{ 'pv-unidad-vacia': !u.archivos.length }">
            <div class="pv-unidad-cab">
                <span class="pv-unidad-num">{{ u.n }}</span>
                <b class="pv-unidad-titulo">Unidad {{ u.n }}</b>
            </div>
            <template v-if="u.archivos.length">
                <p class="pv-archivo" :title="u.archivos[0].archivo">
                    <feather-icon icon="FileTextIcon" svgClasses="w-4 h-4" class="pv-archivo-icono" />
                    <span class="pv-archivo-nombre">{{ u.archivos[0].archivo }}</span>
                </p>
                <div class="pv-acciones">
                    <button type="button" class="pv-boton" title="Visualizar archivo" @click="mostrarArchivo(u.archivos, u.n)">
                        <feather-icon icon="EyeIcon" svgClasses="w-4 h-4" /> Visualizar
                    </button>
                    <button v-if="puedeDescargar" type="button" class="pv-boton-sec" title="Descargar archivo en mi equipo" @click="descargaArchivo(u.archivos[0])">
                        <feather-icon icon="ArrowDownIcon" svgClasses="w-4 h-4" /> Descargar
                    </button>
                </div>
            </template>
            <p v-else class="pv-no">Esta unidad no está disponible por el momento.</p>
        </article>
    </div>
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
    mixins: [historicoMixin],
    data() {
        return {
            asignaturas: [],
            asignaturaSelect: {
                'idasignatura': '',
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
        }
    },
    mounted() {
        let me = this;
        localStorage.removeItem('verArticulo');
        me.datosEditar = JSON.parse(localStorage.getItem('contenidoAD'));
        console.log('rr',me.datosEditar.asignatura_id)
        me.usuario = JSON.parse(localStorage.getItem('usuario'));
        me.miusuario=me.usuario
        me.grupo_usuario = me.usuario.id_group;
        me.adaptacion = me.datosEditar;
        // me.asignaturaSelect.idasignatura     = me.datosEditar.asignatura_id
        // me.asignaturaSelect.nombreasignatura = me.datosEditar.nombreasignatura
        me.titulo = 'Ver contenido de la propuesta metodológica'
        // console.log(me.datosEditar)
        // console.log(me.datosEditar.unidad1[0])
    },
    computed: {
        unidades() {
            const a = this.adaptacion || {}
            const lista = []
            for (let n = 1; n <= 6; n++) lista.push({ n, archivos: Array.isArray(a['unidad' + n]) ? a['unidad' + n] : [] })
            return lista
        },
        disponibles() {
            return this.unidades.filter(u => u.archivos.length).length
        },
        puedeDescargar() {
            const g = this.grupo_usuario
            return g == 1 || g == 6 || g == 9 || g == 16
        },
        regresarA() {
            if (this.grupo_usuario == 16) return '/colegios/propuestas2'
            if (this.grupo_usuario == 10) return '/director/institucion/docentes/contenidos/libro/propuestas2'
            return '/propuestas2'
        },
    },
    methods: {
        descargaArchivo(item) {
            // console.log(item)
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
            let h_idasignatura = me.asignaturaSelect.idasignatura
            let h_nombreasignatura = me.asignaturaSelect.nombreasignatura
            let h_recursotipo = 7; //7 =propuesta
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'descargar',
                'recurso_tipo': 'propuesta',
                'recurso_nombre': item.archivo,
                'recurso_detalle': '',
            }
            // console.log(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo,datoHistorico)
            me.historicoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico);
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
            let url2 = this.$data_url+'archivos/propuestas/'+item.url
            window.open(url2)
            // axios({
            //         url: 'https://foro.prolipadigital.com.ec' + item.url,
            //         method: 'GET',
            //         responseType: 'blob',
            //     })
            //     .then((response) => {
            //         var fileURL = window.URL.createObjectURL(new Blob([response.data]));
            //         var fileLink = document.createElement('a');

            //         fileLink.href = fileURL;
            //         fileLink.setAttribute('download', item.name + item.ext);
            //         document.body.appendChild(fileLink);

            //         fileLink.click();
            //         this.$vs.notify({
            //             text: 'El archivo ' + item.name + ' se ha descargado correctamente',
            //             color: 'success',
            //             iconPack: 'feather',
            //             icon: 'icon-check'
            //         })
            //         this.$vs.loading.close()
            //     })
            //     .catch(error => {
            //         this.$vs.notify({
            //             text: 'Error en la descarga del archivo, es posible que el archivo sea muy pesado, o se encuentre dañado. Favor comuniquese con su asesor',
            //             color: 'warning',
            //             iconPack: 'feather',
            //             icon: 'icon-alert-triangle'
            //         })
            //         this.$vs.loading.close()
            //     })
        },
        mostrarArchivo(item) {
            let me = this;
            console.log(item)
             let h_idinstitucion = me.miusuario.institucion_idInstitucion;
            let h_idusuario = me.miusuario.idusuario;
            let h_idgrupo = me.miusuario.id_group;
            let h_idasignatura = localStorage.idasignatura
            let h_nombreasignatura = localStorage.nombreasignatura
            let h_recursotipo = 7; //7 =propuesta
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'ver',
                'recurso_tipo': 'propuesta',
                'recurso_nombre': item[0].archivo,
                'recurso_detalle': '',
            }
            // console.log(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo,datoHistorico)
            me.historicoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico);
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
             if (item[0].url.substr(-3) == "pdf" || item[0].url.substr(-3) == "png" || item[0].url.substr(-3) == "jpg" || item[0].url.substr(-3) == "PNG") {
                window.open(this.$data_url+'archivos/propuestas/' + item[0].url, '_blank');
            } else if ( item[0].url.substr(-3) == "doc" || item[0].url.substr(-3) == "ocx" || item[0].url.substr(-3) == "xls" || item[0].url.substr(-3) == "lsx" ) {
                window.open('https://view.officeapps.live.com/op/embed.aspx?src='+this.$data_url+'archivos/propuestas/' + item[0].url, '_blank');
            }
        },
        
        volver() {
            this.$router.go(-1);
        },
    }
}
</script>

<style>
.caja-texto {
    border: 1px solid #ccc;
    padding: 8px;
    border-radius: 5px;
}
/* ==== modo oscuro (generado) ==== */
body.theme-dark .caja-texto { border: 1px solid #414561; }
/* ==== fin modo oscuro ==== */
</style>

<style scoped>
.pv{ max-width: 1100px; }
.pv-volver{ display: inline-flex; align-items: center; gap: 6px; margin-bottom: 12px; padding: 7px 14px 7px 10px; font-size: 0.875rem; font-weight: 500; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 999px; cursor: pointer; }
.pv-volver:hover{ color: #0369a1; background: #f0f9ff; border-color: #bae6fd; }
.pv-card{ background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.pv-datos{ display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 20px; padding: 18px; margin-bottom: 22px; }
.pv-dato{ min-width: 0; }
.pv-dato-ancho{ grid-column: 1 / -1; }
.pv-etiqueta{ font-size: 0.72rem; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: #94a3b8; }
.pv-valor{ margin: 2px 0 0; font-size: 0.95rem; line-height: 1.45; color: #334155; word-break: break-word; }
.pv-valor-grande{ font-size: 1.1rem; font-weight: 600; color: #0f172a; }
.pv-estado{ padding: 2px 10px; font-size: 0.78rem; font-weight: 600; border-radius: 999px; }
.pv-estado-ok{ color: #047857; background: #ecfdf5; }
.pv-estado-no{ color: #be123c; background: #fff1f2; }
.pv-barra{ display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 12px; }
.pv-subtitulo{ margin: 0; font-size: 1.05rem; font-weight: 600; color: #0f172a; }
.pv-chip{ padding: 2px 10px; font-size: 0.75rem; font-weight: 600; color: #64748b; background: #f1f5f9; border-radius: 999px; }
.pv-chip-ok{ color: #047857; background: #ecfdf5; }
.pv-grid{ display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
@media (max-width: 1024px){ .pv-grid{ grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px){ .pv-grid, .pv-datos{ grid-template-columns: 1fr; } }
.pv-unidad{ display: flex; flex-direction: column; gap: 10px; padding: 16px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease; }
.pv-unidad:hover{ transform: translateY(-2px); border-color: #bae6fd; box-shadow: 0 6px 16px rgba(15, 23, 42, 0.08); }
.pv-unidad-vacia{ background: #f8fafc; border-style: dashed; box-shadow: none; }
.pv-unidad-vacia:hover{ transform: none; border-color: #e2e8f0; box-shadow: none; }
.pv-unidad-cab{ display: flex; align-items: center; gap: 10px; }
.pv-unidad-num{ display: grid; place-items: center; width: 32px; height: 32px; font-weight: 700; color: #0369a1; background: #f0f9ff; border-radius: 10px; }
.pv-unidad-vacia .pv-unidad-num{ color: #94a3b8; background: #f1f5f9; }
.pv-unidad-titulo{ color: #0f172a; }
.pv-archivo{ display: flex; align-items: center; gap: 6px; margin: 0; font-size: 0.85rem; color: #475569; min-width: 0; }
.pv-archivo-icono{ flex-shrink: 0; display: flex; color: #94a3b8; }
.pv-archivo-nombre{ overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pv-acciones{ display: flex; flex-wrap: wrap; gap: 8px; margin-top: auto; }
.pv-boton, .pv-boton-sec{ display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 36px; padding: 0 14px; font-size: 0.85rem; font-weight: 600; border-radius: 10px; cursor: pointer; transition: background 0.15s ease, color 0.15s ease; }
.pv-boton{ flex: 1; color: #fff; background: #0284c7; border: 0; }
.pv-boton:hover{ background: #0369a1; }
.pv-boton-sec{ color: #475569; background: #fff; border: 1px solid #cbd5e1; }
.pv-boton-sec:hover{ color: #0369a1; background: #f0f9ff; border-color: #bae6fd; }
.pv-no{ margin: 0; font-size: 0.85rem; font-style: italic; color: #94a3b8; }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .pv-volver { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .pv-volver:hover { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); border-color: hsla(201,70%,60%,.45); }
body.theme-dark .pv-card { background: #171e49; border: 1px solid #414561; }
body.theme-dark .pv-etiqueta { color: #9aa3c7; }
body.theme-dark .pv-valor { color: #ebeefd; }
body.theme-dark .pv-valor-grande { color: #ebeefd; }
body.theme-dark .pv-estado-ok { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); }
body.theme-dark .pv-estado-no { color: hsl(345,75%,74%); background: hsla(356,100%,60%,.16); }
body.theme-dark .pv-subtitulo { color: #ebeefd; }
body.theme-dark .pv-chip { color: #c2c6dc; background: #222a5c; }
body.theme-dark .pv-chip-ok { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); }
body.theme-dark .pv-unidad { background: #171e49; border: 1px solid #414561; }
body.theme-dark .pv-unidad:hover { border-color: hsla(201,70%,60%,.45); }
body.theme-dark .pv-unidad-vacia { background: #1b2252; }
body.theme-dark .pv-unidad-vacia:hover { border-color: #414561; }
body.theme-dark .pv-unidad-num { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); }
body.theme-dark .pv-unidad-vacia .pv-unidad-num { color: #9aa3c7; background: #222a5c; }
body.theme-dark .pv-unidad-titulo { color: #ebeefd; }
body.theme-dark .pv-archivo { color: #c2c6dc; }
body.theme-dark .pv-archivo-icono { color: #9aa3c7; }
body.theme-dark .pv-boton-sec { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .pv-boton-sec:hover { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); border-color: hsla(201,70%,60%,.45); }
body.theme-dark .pv-no { color: #9aa3c7; }
/* ==== fin modo oscuro ==== */
</style>

<style>
.caja-texto {
    border: 1px solid #ccc;
    padding: 8px;
    border-radius: 5px;
}
/* ==== modo oscuro (generado) ==== */
body.theme-dark .caja-texto { border: 1px solid #414561; }
/* ==== fin modo oscuro ==== */
</style>
