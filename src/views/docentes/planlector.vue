<template>
<div>
    <EncabezadoCurso titulo="Plan lector" subtitulo="Elige un título para abrirlo en su versión web o en PDF." icono="BookOpenIcon" color="azul" regresarA="/home" :conRegresar="false" />
    <vx-card v-if="cargado && !planlectors.length">
        <div class="lb-vacio">
            <p class="lb-vacio-titulo">Aún no tienes planes lectores</p>
            <p class="lb-vacio-detalle">Cuando se agreguen aparecerán aquí.</p>
        </div>
    </vx-card>
    <div class="vx-row lb-fila">
        <div class="vx-col w-1/2 md:w-1/3 xl:w-1/4 mt-3 lb-col" v-for="(item,$index) in planlectors" :key="$index">
            <vx-card class="text-center lb-card">
                <div slot="no-body">
                    <img v-if="item.webplanlector != null " class="responsive card-img-top" v-bind:src="$data_url+'archivos/upload/planlectordigital/'+item.webplanlector+'/portada.png'" alt="Card image cap">
                    <img v-else class="responsive card-img-top" v-bind:src="$data_url+'archivos/upload/planlectordigital/portada.png'" alt="Card image cap">
                </div>
                <div class="mt-4">
                    <p class="font-bold">
                        {{item.nombreplanlector}}
                    </p>
                    <small v-if="item.descripcionplanlector && item.descripcionplanlector !== item.nombreplanlector">
                        {{item.descripcionplanlector}}
                    </small>
                </div>
                <div class="mt-4 lb-botones">
                    <div class="w-3/3 mt-2 ml-auto">
                        <vs-button v-if="item.pdfsinguia!== null" color="danger" class="w-full" type="border" icon-pack="feather" icon="icon-file-text " @click="datopdfsinguia(item.pdfsinguia)" icon-after>Pdf sin guía</vs-button>
                    </div>
                    <div class="w-3/3 mt-2 ml-auto">
                        <vs-button v-if="item.pdfconguia!== null" color="danger" class="w-full" type="border" icon-pack="feather" icon="icon-file-text " @click="datopdfconguia(item.pdfconguia)" icon-after>Pdf con guía</vs-button>
                    </div>
                    <div class="w-3/3 mt-2 ml-auto">
                        <vs-button v-if="item.guiadidactica!== null" color="danger" class="w-full" type="border" icon-pack="feather" icon="icon-file-text " @click="datopdfguiadidactica(item.guiadidactica)" icon-after>Guía didáctica</vs-button>
                    </div>
                    <div class="w-3/3 mt-2 ml-auto mt-3">
                        <vs-button v-if="item.webplanlector!== null" color="primary" class="w-full" type="border" icon-pack="feather" @click="datoplanlector(item.webplanlector)" icon="icon-book">Plan Lector Web</vs-button>
                    </div>
                </div>
            </vx-card>
        </div>
    </div>
</div>
</template>

<script>
import Vue from 'vue'
import axios from 'axios'
import EncabezadoCurso from './components/EncabezadoCurso.vue'
import vSelect from 'vue-select'
import 'vue-select/dist/vue-select.css';
Vue.use(axios)
export default {
    components: {
        EncabezadoCurso,
        'v-select': vSelect,
    },
    data() {
        return {
            activePrompt: false,
            activePrompt2: false,
            val: '',
            idplanlector: '',
            valMultipe: {
                value1: '',
                value2: ''
            },
            select: [],
            planlectors: [],
            usuario: [],
            cargado: false
        }
    },
    computed: {
        validName() {
            return (this.valMultipe.value1.length > 0 && this.valMultipe.value2.length > 0)
        }
    },
    created() {
        this.usuario = JSON.parse(localStorage.getItem('usuario'));
    },
    mounted() {
        this.getLibros()
    },
    methods: {
        async getLibros() {
            let me = this;
            this.$http.get(this.$server_url+'planlector?idusuario=' + me.usuario.idusuario)
                .then(function (response) {
                    me.planlectors = response.data
                })
                .catch(function (error) {})
                .then(function () { me.cargado = true })
        },
        datoplanlector(url) {
            localStorage.url = url;
            this.$router.push('/docente/planlector/digital');
        },
        datopdfsinguia(url) {
            localStorage.url = url;
            window.open('/docente/planlector/pdfsinguia', '_blank');
        },
        datopdfconguia(url) {
            localStorage.url = url;
            window.open('/docente/planlector/pdfconguia', '_blank');
        },
        datopdfguiadidactica(url) {
            localStorage.url = url;
            window.open('/docente/planlector/pdfguiadidactica', '_blank');
        }
    },
}
</script>

<style scoped>
/* Solo acomodo: tarjetas del mismo alto con los botones al fondo */
.lb-col { display: flex; }
.lb-card { width: 100%; margin-bottom: 0; }
.lb-card >>> .vx-card__collapsible-content { display: flex; flex-direction: column; height: 100%; }
.lb-card >>> .vx-card__body { display: flex; flex: 1; flex-direction: column; }
.lb-botones { margin-top: auto; padding-top: 8px; }
.lb-card .card-img-top { display: block; width: 100%; }
.lb-vacio { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 24px 0; text-align: center; }
.lb-vacio-titulo { margin: 0; font-weight: 600; }
.lb-vacio-detalle { margin: 0; font-size: 0.875rem; opacity: 0.7; }
</style>
