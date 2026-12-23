<template>
<div class="vx-row">
    <div class="vx-col mt-4 w-full">
        <vx-card title-color="primary" v-bind:title="asignatura">
            <vs-table max-items="10" search pagination no-data-text="No hay archivos para mostrar" :data="listaContenido">
                <template slot="header">
                    <ul class="tt-unidades" role="radiogroup" aria-label="Unidad">
                        <li v-for="n in 8" :key="n"><vs-radio v-model="unidad" :vs-value="String(n)" @input="getContenido()">{{ n }}</vs-radio></li>
                    </ul>
                </template>
                <template slot="thead">
                    <vs-th>Archivo</vs-th>
                    <vs-th>Temas</vs-th>
                    <vs-th sort-key="unidad">Unidad</vs-th>
                    <vs-th>Fecha de registro</vs-th>
                </template>
                <template slot-scope="{data}">
                    <vs-tr :key="indextr" v-for="(tr, indextr) in data">
                        <vs-td :data="data[indextr].nombre">
                            <a v-bind:href="$data_url+'tareas/'+data[indextr].url" target="_blank">
                                <p>
                                    {{data[indextr].nombre.substr(0,35)}}
                                </p>
                            </a>
                        </vs-td>
                        <vs-td>
                            <ul :key="item" v-for="item in data[indextr].temas">
                                <li>{{item.nombre_tema}} </li>
                            </ul>
                        </vs-td>
                        <vs-td :data="data[indextr].unidad">
                            {{data[indextr].unidad}}
                        </vs-td>
                        <vs-td :data="data[indextr].updated_at">
                            {{data[indextr].updated_at}}
                        </vs-td>
                    </vs-tr>
                </template>
            </vs-table>
        </vx-card>
    </div>
</div>
</template>

<script>
import vSelect from 'vue-select'
import 'vue-select/dist/vue-select.css';
import VueDocPreview from 'vue-doc-preview'
import Vue from 'vue'
import axios from 'axios'
import vue2Dropzone from 'vue2-dropzone'
import 'vue2-dropzone/dist/vue2Dropzone.min.css'
Vue.use(axios)
export default {
    components: {
        'v-select': vSelect,
        vueDropzone: vue2Dropzone,
        VueDocPreview
    },
    data() {
        return {
            asignatura: localStorage.nombreasignatura,
            unidad: 1,
            usuario: [],
            asignaturas: [],
            listaContenido: [],
            file: [],
            idasignatura: '',
            dropzoneOptions: {
                url: './',
                dictDefaultMessage: "<i class='fa fa-cloud-upload'></i> Click o arrastra un archivo aquí.",
                chunking: true,
                thumbnailWidth: 150,
                maxFilesize: 10.5,
                addRemoveLinks: true,
                headers: {
                    "My-Awesome-Header": "header value"
                }
            },
        }
    },
    created() {
        this.usuario = JSON.parse(localStorage.getItem('usuario'));
    },
    mounted() {
        this.getAsignaturas();
        this.getContenido()
    },
    methods: {
        async getContenido() {
            let me = this;
            me.$vs.loading({
                color: '#046AE7'
            })
            var url = this.$server_url+"getContenidoTodo?idusuario="+me.usuario.idusuario+"&idasignatura=" + localStorage.idasignatura + "&unidad="+me.unidad;
            this.$http.get(url).then(function (response) {
                    var respuesta = response.data.items;
                    me.listaContenido = response.data.items;
                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    me.$vs.loading.close()
                });
        },
        async getAsignaturas() {
            let me = this;
            this.$http.get(this.$server_url+"asignatura/"+me.usuario.idusuario)
                .then(function (response) {
                    me.asignaturas = response.data
                })
                .catch(function (error) {})
        },
    },
}
</script>

<style scoped>
/* Solo acomodo: las opciones de unidad son vs-radio de Vuexy */
.tt-unidades { display: flex; flex-wrap: wrap; gap: 8px 18px; margin: 6px 0 0; padding: 0; list-style: none; }
</style>
