<template>
<div class="va">
    <encabezado-curso titulo="Artículos pedagógicos" subtitulo="Lecturas para tu práctica docente." icono="FileTextIcon" color="azul" :regresar-a="regresarA" />

    <!-- Áreas -->
    <vs-tabs v-model="tabIdx" color="primary" class="va-tabs" alignment="left">
        <vs-tab v-for="t in areas" :key="t.id" :label="t.nombre + ' (' + cantidadDe(t.id) + ')'"></vs-tab>
    </vs-tabs>

    <vs-alert v-if="cargando" active="true" color="primary" icon-pack="feather" icon="icon-loader" role="status">Cargando artículos…</vs-alert>
    <vs-alert v-else-if="!delArea.length" active="true" color="primary" icon-pack="feather" icon="icon-info" role="status">Todavía no hay artículos en esta área. Cuando se publiquen aparecerán aquí.</vs-alert>
    <ul v-else class="va-grid">
        <li v-for="(item, index) in delArea" :key="item.id || index">
            <vx-card class="va-card" role="link" tabindex="0" :aria-label="item.nombre" @click.native="verPublicacion(item)" @keydown.native.enter="verPublicacion(item)">
                <div slot="no-body" class="va-portada-caja">
                    <img class="va-portada" :src="portadaDe(item)" :alt="'Portada de ' + item.nombre" @error="$event.target.style.visibility = 'hidden'">
                </div>
                <vs-chip color="primary" class="va-fecha">{{ item.updated_at | fecha }}</vs-chip>
                <p class="va-nombre">{{ item.nombre }}</p>
            </vx-card>
        </li>
    </ul>
</div>
</template>

<script>
import Vue from 'vue'
import historicoMixin from "@/mixins/historicomix";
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
    mixins: [historicoMixin],
    components: {
        'v-select': vSelect,
        EncabezadoCurso,
    },
    computed: {
        tabIdx: {
            get() { return this.areas.findIndex(t => t.id === this.area) },
            set(i) { if (this.areas[i]) this.area = this.areas[i].id },
        },
        delArea() {
            return this.publicaciones.filter(p => p.idarea == this.area)
        },
        regresarA() {
            return this.grupo_admin == 16 ? '/colegios/libros' : '/docente/cursos_asig_docente'
        },
    },
    data() {
        return {
            area: 1,
            cargando: true,
            portada_default:'archivos/articulos_pedagogicos/portadas/portada_articulos.jpg',
            publicaciones: [],
            areas: [{
                'id': 1,
                'nombre': 'Lengua'
            }, {
                'id': 2,
                'nombre': 'Matemática'
            }, {
                'id': 3,
                'nombre': 'Ciencias Naturales'
            }, {
                'id': 4,
                'nombre': 'Ciencias Sociales'
            }, {
                'id': 5,
                'nombre': 'Enseñanza educación'
            }],
            tituloTab: '',
            modalPDF: false,
            documentoUrl: '',
            formatoDoc: 0,
            grupo_admin: '',
            contenido: '',
            usuario:[],
            miusuario:[],

        }
    },
    mounted() {
        localStorage.removeItem('verArticulo');
        this.usuario = JSON.parse(localStorage.getItem('usuario'))
        this.miusuario = this.usuario
        this.grupo_admin = this.usuario.id_group
        this.modalPDF = false;
        this.getPublicaciones();
    },
    methods: {
        getPublicaciones() {
            let me = this;
            this.$http.get(this.$server_url + 'articulos')
                .then(function (res) {
                    me.publicaciones = res.data;
                    me.cargando = false;
                })
                .catch(function (error) {
                    console.log(error)
                    me.cargando = false;
                })
        },
        cantidadDe(id) {
            return this.publicaciones.filter(p => p.idarea == id).length
        },
        portadaDe(item) {
            return item.nombre_portada == '' || item.nombre_portada == null
                ? this.$data_url + this.portada_default
                : this.$data_url + item.ruta_portada + '/' + item.nombre_portada
        },
        volver() {
            this.$router.go(-1);
        },
        volverDocentes() {
            this.$router.back();
        },
        verPublicacion(item) {
            let me = this;
            let h_idinstitucion = me.miusuario.institucion_idInstitucion;
            let h_idusuario = me.miusuario.idusuario;
            let h_idgrupo = me.miusuario.id_group;
            let h_idasignatura = localStorage.idasignatura
            let h_nombreasignatura = localStorage.nombreasignatura
            let h_recursotipo = 10; //10 = articulos pedagogicos
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'ver',
                'recurso_tipo': 'artiulos pedagogicos',
                'recurso_nombre': item.nombre,
                'recurso_detalle': 'area '+item.area,
            }
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
            if (item.nombre_archivo.length == 0) {
                me.$vs.notify({
                    text: 'Este archivo no existe',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return
            }
            window.open('https://docs.google.com/viewer?url='+this.$data_url +item.ruta_archivo+'/'+item.nombre_archivo, '_blank')
            // localStorage.setItem('verArticulo', JSON.stringify(item.archivo[0]));
            // me.$vs.loading.close()
            // this.$router.push('/articulo');

            // me.modalPDF = true;
        },

    }
}
</script>

<style scoped>
/* Solo acomodo (grid/flex); el aspecto lo ponen vx-card, vs-tabs, vs-chip y vs-alert */
.va{ max-width: 1100px; }
.va-tabs{ margin-bottom: 20px; }
.va-grid{ list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr; gap: 16px; }
.va-grid > li{ min-width: 0; }
.va-card{ height: 100%; margin-bottom: 0; overflow: hidden; cursor: pointer; }
.va-portada-caja{ height: 150px; overflow: hidden; }
.va-portada{ display: block; width: 100%; height: 100%; object-fit: cover; }
.va-fecha{ display: flex; width: fit-content; float: none; margin: 0 0 8px; }
.va-nombre{ margin: 0; font-weight: 600; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
@media (min-width: 640px){ .va-grid{ grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1024px){ .va-grid{ grid-template-columns: repeat(3, 1fr); } }
</style>
