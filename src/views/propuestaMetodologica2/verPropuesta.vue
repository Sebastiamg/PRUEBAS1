<template>
<div class="pv">
    <encabezado-curso v-if="grupo_usuario != 1" titulo="Propuesta metodológica" :subtitulo="adaptacion.nombre" icono="FileTextIcon" color="azul" :regresar-a="regresarA" />
    <vs-button v-else class="pv-volver" color="primary" type="border" icon-pack="feather" icon="icon-arrow-left" @click="volver()">Regresar</vs-button>

    <!-- Datos generales -->
    <vx-card class="pv-datos-card">
        <div class="pv-datos">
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
                    <vs-chip v-if="adaptacion.estado" color="primary">Disponible</vs-chip>
                    <vs-chip v-else color="danger">Inactivo</vs-chip>
                </p>
            </div>
        </div>
    </vx-card>

    <!-- Unidades -->
    <div class="pv-barra">
        <h2 class="pv-subtitulo">Documentos por unidad</h2>
        <vs-chip :color="disponibles > 0 ? 'primary' : 'warning'">{{ disponibles }} de 6 disponibles</vs-chip>
    </div>
    <div class="pv-grid">
        <vx-card v-for="u in unidades" :key="u.n" class="pv-unidad">
            <div class="pv-unidad-cab">
                <vs-avatar :text="String(u.n)" :color="u.archivos.length ? 'primary' : 'dark'" size="small" />
                <b class="pv-unidad-titulo">Unidad {{ u.n }}</b>
            </div>
            <template v-if="u.archivos.length">
                <p class="pv-archivo" :title="u.archivos[0].archivo">
                    <feather-icon icon="FileTextIcon" svgClasses="w-4 h-4" class="pv-archivo-icono" />
                    <span class="pv-archivo-nombre">{{ u.archivos[0].archivo }}</span>
                </p>
                <div class="pv-acciones">
                    <vs-button color="primary" type="filled" icon-pack="feather" icon="icon-eye" title="Visualizar archivo" @click="mostrarArchivo(u.archivos, u.n)">Visualizar</vs-button>
                    <vs-button v-if="puedeDescargar" color="primary" type="border" icon-pack="feather" icon="icon-download" title="Descargar archivo en mi equipo" @click="descargaArchivo(u.archivos[0])">Descargar</vs-button>
                </div>
            </template>
            <p v-else class="pv-no">Esta unidad no está disponible por el momento.</p>
        </vx-card>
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

<style scoped>
/* Solo acomodo (flex/grid/espaciado); el aspecto lo ponen los componentes Vuexy */
.pv { max-width: 1100px; }
.pv-volver { margin-bottom: 12px; }
.pv-datos-card { margin-bottom: 20px; }
.pv-datos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 20px; }
.pv-dato-ancho { grid-column: 1 / -1; }
.pv-etiqueta { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; opacity: 0.6; }
.pv-valor { margin: 2px 0 0; font-size: 0.95rem; }
.pv-valor-grande { font-size: 1.15rem; font-weight: 600; }
.pv-barra { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 12px; }
.pv-subtitulo { margin: 0; font-size: 1.05rem; font-weight: 600; }
.pv-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.pv-unidad { margin-bottom: 0; }
.pv-unidad >>> .vx-card__body { display: flex; flex-direction: column; gap: 10px; height: 100%; }
.pv-unidad-cab { display: flex; align-items: center; gap: 10px; }
.pv-archivo { display: flex; align-items: center; gap: 6px; margin: 0; font-size: 0.85rem; min-width: 0; }
.pv-archivo-icono { flex-shrink: 0; opacity: 0.6; }
.pv-archivo-nombre { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pv-acciones { display: flex; flex-wrap: wrap; gap: 8px; margin-top: auto; }
.pv-no { margin: 0; font-size: 0.85rem; opacity: 0.6; }
@media (max-width: 1024px) { .pv-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px) { .pv-grid { grid-template-columns: 1fr; } .pv-datos { grid-template-columns: 1fr; } }
</style>
