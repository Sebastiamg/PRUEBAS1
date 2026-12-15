
<template>
<div class="ct">
    <!-- Subir archivo -->
    <div class="ct-zona">
        <vue-dropzone class="ct-drop" ref="dropzone" id="drop1" @vdropzone-complete="guardar" :options="dropzoneOptions"></vue-dropzone>
    </div>

    <!-- Archivos del curso -->
    <div class="ct-barra">
        <span class="ct-cantidad">{{ listaContenido.length }} {{ listaContenido.length === 1 ? 'archivo' : 'archivos' }}</span>
    </div>

    <p v-if="!listaContenido.length" class="ct-vacio">Aún no has subido archivos a este curso.</p>

    <ul v-else class="ct-lista">
        <li v-for="(item,$index) in listaContenido" :key="$index" class="ct-tarjeta">
            <span class="ct-icono"><feather-icon icon="FileTextIcon" svgClasses="w-5 h-5" /></span>
            <div class="ct-texto">
                <a class="ct-nombre" :title="item.nombre" v-bind:href="$data_url+'tareas/'+item.url" :download="item.nombre" target="_blank">{{item.nombre}}</a>
                <span class="ct-fecha">{{item.updated_at}}</span>
            </div>
            <button v-if="item.curso_idcurso != null" type="button" class="ct-eliminar" title="Eliminar archivo" aria-label="Eliminar archivo" @click="quitarContenido(item.idcontenido)">
                <feather-icon icon="TrashIcon" svgClasses="w-4 h-4" /> Eliminar
            </button>
        </li>
    </ul>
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
            asignaturas: [],
            listaContenido: [],
            idasignatura: '',
            file: [],
            dropzoneOptions: {
                url: './',
                dictDefaultMessage: "<i class='fa fa-cloud-upload'></i> Click o arrastra un archivo aquí.",
                chunking: true,
                thumbnailWidth: 150,
                maxFilesize: 200.5,
                addRemoveLinks: true,
                headers: {
                    "My-Awesome-Header": "header value"
                }
            },
        }
    },
    watch: {
        listaContenido(v) {
            this.$emit('cantidad', Array.isArray(v) ? v.length : 0)
        },
    },
    mounted() {
        this.getAsignaturas();
        this.getContenido();
    },
    methods: {
        async getAsignaturas() {
            let me = this;
            // this.$http.get(this.$server_url+"asignatura/"+me.usuario.idusuario)
            this.$http.get(this.$server_url+"asignatura/5763")
                .then(function (response) {
                    me.asignaturas = response.data
                })
                .catch(function (error) {})
        },
        async guardar(file) {
            let me = this
            me.$vs.loading({
                color: '#046AE7'
            })
            let formData = new FormData();
            formData.append('archivo', file);
            formData.append('idcurso', localStorage.idcurso);
            const config = { headers: { 'Content-Type': 'multipart/form-data' } };

            axios.post(this.$data_url+'api/addContenido', formData,config)
                .then(function (response) {
                    me.getContenido();
                    me.file = '';
                    me.$refs.dropzone.removeAllFiles();
                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    me.$vs.loading.close()
                })
        },
        async quitarContenido(id) {
            let me = this;
            if (me.grupo_usuario == 10) {
                me.$vs.notify({
                    text: 'Este contenido pertenece a otro docente',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-check'
                })
                return;
            }
            me.$vs.loading({
                color: '#046AE7'
            })
            this.$http
                .get(this.$server_url+"eliminarContenido?id=" + id)
                .then(function (response) {
                    me.getContenido();
                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    if (error.response.status == 422) {
                        me.errors = error.response.data.errors;
                    }
                });
        },
        async getContenido() {
            let me = this;
            me.$vs.loading({
                color: '#046AE7'
            })
            var url = this.$server_url+"getContenido?idcurso="+localStorage.idcurso+"&idasignatura=" + me.idasignatura;
            this.$http.get(url).then(function (response) {
                    var respuesta = response.data;
                    me.listaContenido = response.data;
                    me.$vs.loading.close()
                })
                .catch(function (error) {});
        },
        async getContenidoTodo() {
            let me = this;
            me.$vs.loading({
                color: '#046AE7'
            })
            var url = this.$server_url+"getContenidoTodo?idcurso="+localStorage.idcurso+"&idusuario=5763&todo=1";
            this.$http.get(url).then(function (response) {
                    var respuesta = response.data;
                    me.listaContenido = response.data;
                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    console.log(error);
                });
        },
    },
}
</script>

<style>
/* Zona de arrastre (vue2-dropzone) */
.ct-zona .vue-dropzone { min-height: 120px; padding: 18px; font-family: inherit; color: #64748b; background: #f8fafc; border: 2px dashed #cbd5e1; border-radius: 14px; transition: border-color 0.15s ease, background 0.15s ease; }
.ct-zona .vue-dropzone:hover { background: #f0f9ff; border-color: #7dd3fc; }
.ct-zona .vue-dropzone .dz-message { margin: 1.4em 0; font-size: 0.95rem; font-weight: 500; color: #475569; }
.ct-zona .vue-dropzone .dz-message i { margin-right: 6px; color: #0284c7; }
</style>

<style scoped>
button, select, input, textarea { font-family: inherit; }
.ct { padding-bottom: 8px; }
.ct-zona { margin-bottom: 18px; }
.ct-barra { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.ct-cantidad { font-size: 0.85rem; font-weight: 600; color: #64748b; }
.ct-vacio { margin: 0; padding: 28px 16px; text-align: center; font-size: 0.875rem; color: #64748b; border: 1px dashed #cbd5e1; border-radius: 12px; }
.ct-lista { display: grid; grid-template-columns: 1fr; gap: 12px; margin: 0; padding: 0; list-style: none; }
.ct-tarjeta { display: flex; align-items: center; gap: 12px; padding: 14px 16px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.ct-icono { flex-shrink: 0; display: grid; place-items: center; width: 40px; height: 40px; color: #0369a1; background: #f0f9ff; border-radius: 10px; }
.ct-texto { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.ct-nombre { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.9rem; font-weight: 600; color: #0f172a; text-decoration: none; }
.ct-nombre:hover { color: #0369a1; text-decoration: underline; }
.ct-fecha { font-size: 0.75rem; color: #94a3b8; }
.ct-eliminar { display: inline-flex; flex-shrink: 0; align-items: center; gap: 6px; padding: 6px 12px; font-size: 0.8rem; font-weight: 500; color: #dc2626; background: #fff; border: 1px solid #fecaca; border-radius: 8px; cursor: pointer; }
.ct-eliminar:hover { background: #fef2f2; }
@media (min-width: 640px) { .ct-lista { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1100px) { .ct-lista { grid-template-columns: repeat(3, 1fr); } }
</style>
