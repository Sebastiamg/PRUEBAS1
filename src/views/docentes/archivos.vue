<template>
<div class="vx-row">
    <div class="vx-col w-full">
        <!-- Subir archivo: se elige y se envía (sin dropzone, que sube solo al soltar) -->
        <vx-card class="ar-subir">
            <input ref="archivo" type="file" class="ar-input-oculto" @change="elegirArchivo">
            <feather-icon icon="UploadCloudIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="{ background: 'rgba(var(--vs-primary),.15)' }" />
            <p class="ar-subir-texto">Elige un archivo (máximo 10 MB) para agregarlo al curso.</p>
            <vs-button color="primary" icon-pack="feather" icon="icon-upload" @click="$refs.archivo.click()">Elegir archivo</vs-button>
        </vx-card>
        <ul v-if="listaContenido && listaContenido.length" class="ar-grid">
            <li v-for="(item,$index) in listaContenido" :key="$index">
                <vx-card class="ar-item">
                    <vx-tooltip :text="item.nombre" position="top">
                        <a class="ar-enlace" :href="'./'+item.url" target="_blank" rel="noopener noreferrer">
                            <vs-avatar color="primary" icon-pack="feather" icon="icon-file" />
                            <span class="ar-nombre">{{item.nombre}}</span>
                        </a>
                    </vx-tooltip>
                    <span class="ar-fecha">{{item.updated_at}}</span>
                    <vs-button v-if="item.curso_idcurso != null" type="border" color="danger" icon-pack="feather" icon="icon-trash" @click="quitarContenido(item.idcontenido)">Eliminar</vs-button>
                </vx-card>
            </li>
        </ul>
        <vx-card v-else-if="cargado" class="ar-vacio">Aún no has subido archivos.</vx-card>
    </div>
</div>
</template>

<script>
import vSelect from 'vue-select'
import 'vue-select/dist/vue-select.css';
import VueDocPreview from 'vue-doc-preview'
import Vue from 'vue'
import axios from 'axios'
Vue.use(axios)
export default {
    components: {
        'v-select': vSelect,
        VueDocPreview
    },
    data() {
        return {
            asignaturas: [],
            listaContenido: [],
            cargado: false,
            file: [],
            idasignatura: '',
        }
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
        // archivo elegido con el botón: se envía al elegirlo
        elegirArchivo(e) {
            const f = e.target.files && e.target.files[0]
            e.target.value = ''
            if (!f) return
            if (f.size > 10.5 * 1024 * 1024) {
                this.$vs.notify({ color: 'warning', title: 'Archivo muy grande', text: 'El máximo es 10 MB.' })
                return
            }
            this.guardar(f)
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
                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    if (error.response.status == 422) {
                        me.errors = error.response.data.errors;
                        me.$vs.loading.close()
                    }
                })
        },
        // Pide confirmación antes de borrar (la acción no se puede deshacer)
        quitarContenido(id) {
            if (this.grupo_usuario == 10) { this.eliminarContenido(id); return }
            const item = (this.listaContenido || []).find(c => c.idcontenido === id)
            this.$vs.dialog({
                type: 'confirm',
                color: 'danger',
                title: 'Eliminar archivo',
                text: '¿Seguro que quieres eliminar ' + (item && item.nombre ? '«' + item.nombre + '»' : 'este archivo') + '? Esta acción no se puede deshacer.',
                acceptText: 'Eliminar',
                cancelText: 'Cancelar',
                accept: () => this.eliminarContenido(id)
            })
        },
        async eliminarContenido(id) {
            let me = this;
            me.$vs.loading({
                color: '#046AE7'
            })
            axios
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
            var url = this.$server_url+"getContenido?idcurso=908&idasignatura=" + me.idasignatura;
            this.$http.get(url).then(function (response) {
                    var respuesta = response.data;
                    me.listaContenido = response.data;
                    me.cargado = true;
                    me.$vs.loading.close()
                })
                .catch(function (error) {});
        },
        async getContenidoTodo() {
            let me = this;
            me.$vs.loading({
                color: '#046AE7'
            })
            var url = this.$server_url+"getContenidoTodo?idcurso=908&idusuario=5763&todo=1";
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

<style scoped>
/* Solo acomodo */
.ar-input-oculto { display: none; }
.ar-subir { text-align: center; }
.ar-subir >>> .vx-card__body { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 28px 16px; }
.ar-subir-texto { margin: 0; font-size: 0.875rem; opacity: 0.75; }
.ar-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin: 16px 0 72px; padding: 0; list-style: none; }
.ar-grid > li { display: flex; min-width: 0; }
.ar-item { width: 100%; margin: 0; }
.ar-item >>> .vx-card__body { display: flex; flex-direction: column; align-items: center; gap: 10px; height: 100%; padding: 16px; text-align: center; }
.ar-item >>> .con-vs-tooltip { max-width: 100%; }
.ar-enlace { display: flex; flex-direction: column; align-items: center; gap: 8px; max-width: 100%; text-decoration: none; }
.ar-nombre { display: block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; }
.ar-fecha { font-size: 0.8rem; opacity: 0.7; }
.ar-vacio { margin-top: 16px; text-align: center; font-size: 0.875rem; }
@media (min-width: 640px) { .ar-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (min-width: 1024px) { .ar-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
</style>
