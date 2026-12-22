<template>
<div class="va">
    <encabezado-curso titulo="Artículos pedagógicos" subtitulo="Lecturas para tu práctica docente." icono="FileTextIcon" color="azul" :regresar-a="regresarA" />

    <!-- Áreas -->
    <div class="va-tabs" role="tablist">
        <button v-for="t in areas" :key="t.id" type="button" role="tab" class="va-tab" :class="{ 'va-tab-activa': area === t.id }" :aria-selected="String(area === t.id)" @click="area = t.id">
            {{ t.nombre }} <span class="va-cuenta">{{ cantidadDe(t.id) }}</span>
        </button>
    </div>

    <div v-if="cargando" class="va-aviso">Cargando artículos…</div>
    <div v-else-if="!delArea.length" class="va-vacio">
        <span class="va-vacio-icono"><feather-icon icon="FileTextIcon" svgClasses="w-6 h-6" /></span>
        <p class="va-vacio-titulo">Todavía no hay artículos en esta área</p>
        <p class="va-desc">Cuando se publiquen aparecerán aquí.</p>
    </div>
    <ul v-else class="va-grid">
        <li v-for="(item, index) in delArea" :key="item.id || index">
            <a href="#" class="va-card" @click.prevent="verPublicacion(item)">
                <span class="va-portada-caja">
                    <img class="va-portada" :src="portadaDe(item)" :alt="'Portada de ' + item.nombre" @error="$event.target.style.visibility = 'hidden'">
                </span>
                <span class="va-card-cuerpo">
                    <span class="va-fecha">{{ item.updated_at | fecha }}</span>
                    <span class="va-nombre">{{ item.nombre }}</span>
                </span>
            </a>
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
.va{ max-width: 1100px; }
.va-desc{ margin: 2px 0 0; font-size: 0.875rem; color: #64748b; }
.va-tabs{ display: flex; gap: 4px; margin-bottom: 20px; overflow-x: auto; border-bottom: 1px solid #e2e8f0; scrollbar-width: none; }
.va-tabs::-webkit-scrollbar{ display: none; }
.va-tab{ display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; margin-bottom: -1px; padding: 10px 16px; font-size: 0.9rem; font-weight: 500; color: #64748b; background: none; border: 0; border-bottom: 2px solid transparent; cursor: pointer; transition: color 0.15s ease, border-color 0.15s ease; }
.va-tab:hover{ color: #0f172a; }
.va-tab-activa{ color: #0369a1; border-bottom-color: #0284c7; font-weight: 600; }
.va-cuenta{ padding: 0 7px; font-size: 0.72rem; font-weight: 600; line-height: 1.4rem; color: #475569; background: #f1f5f9; border-radius: 999px; }
.va-tab-activa .va-cuenta{ color: #0369a1; background: #e0f2fe; }
.va-aviso{ padding: 24px; text-align: center; font-size: 0.875rem; color: #64748b; }
.va-vacio{ display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 32px 16px; text-align: center; border: 1px dashed #cbd5e1; border-radius: 16px; background: #fff; }
.va-vacio-icono{ display: grid; place-items: center; width: 48px; height: 48px; border-radius: 999px; background: #f1f5f9; color: #94a3b8; }
.va-vacio-titulo{ margin: 0; font-weight: 600; color: #334155; }
.va-grid{ list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr; gap: 16px; }
.va-card{ display: flex; flex-direction: column; height: 100%; overflow: hidden; color: inherit; text-decoration: none; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease; }
.va-card:hover{ transform: translateY(-2px); border-color: #7dd3fc; box-shadow: 0 6px 18px rgba(15, 23, 42, 0.1); }
.va-portada-caja{ display: block; height: 150px; background: #f1f5f9; }
.va-portada{ display: block; width: 100%; height: 100%; object-fit: cover; }
.va-card-cuerpo{ display: flex; flex-direction: column; gap: 4px; padding: 12px 14px 14px; }
.va-fecha{ font-size: 0.72rem; color: #94a3b8; }
.va-nombre{ font-size: 0.95rem; font-weight: 600; line-height: 1.3; color: #0f172a; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
@media (min-width: 640px){ .va-grid{ grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1024px){ .va-grid{ grid-template-columns: repeat(3, 1fr); } }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .va-desc { color: #c2c6dc; }
body.theme-dark .va-tabs { border-bottom: 1px solid #414561; }
body.theme-dark .va-tab { color: #c2c6dc; }
body.theme-dark .va-tab:hover { color: #ebeefd; }
body.theme-dark .va-tab-activa { color: hsl(201,75%,74%); }
body.theme-dark .va-cuenta { color: #c2c6dc; background: #222a5c; }
body.theme-dark .va-tab-activa .va-cuenta { color: hsl(201,75%,74%); background: hsla(204,94%,60%,.16); }
body.theme-dark .va-aviso { color: #c2c6dc; }
body.theme-dark .va-vacio { border: 1px dashed #414561; background: #171e49; }
body.theme-dark .va-vacio-icono { background: #222a5c; color: #9aa3c7; }
body.theme-dark .va-vacio-titulo { color: #ebeefd; }
body.theme-dark .va-card { background: #171e49; border: 1px solid #414561; }
body.theme-dark .va-card:hover { border-color: hsla(199,70%,60%,.45); }
body.theme-dark .va-portada-caja { background: #222a5c; }
body.theme-dark .va-fecha { color: #9aa3c7; }
body.theme-dark .va-nombre { color: #ebeefd; }
/* ==== fin modo oscuro ==== */
</style>
