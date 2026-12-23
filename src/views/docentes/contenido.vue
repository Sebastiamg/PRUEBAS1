
<template>
<div class="ct">
    <!-- Subir archivo: arrastrar o elegir (se sube solo al soltar / elegir, como antes) -->
    <vx-card class="ct-zona" :class="{ 'ct-arrastrando': arrastrando }" @dragover.native.prevent="arrastrando = true" @dragleave.native="arrastrando = false" @drop.native.prevent="soltar">
        <div class="ct-zona-cuerpo">
            <feather-icon icon="UploadCloudIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="{ background: 'rgba(var(--vs-primary),.15)' }" />
            <p class="ct-zona-texto">Arrastra un archivo aquí o elígelo desde tu equipo.</p>
            <vs-button color="primary" icon-pack="feather" icon="icon-upload" :disabled="subiendo" @click="$refs.archivoNuevo.click()">{{ subiendo ? 'Subiendo…' : 'Elegir archivo' }}</vs-button>
            <input ref="archivoNuevo" type="file" multiple hidden aria-label="Elegir archivo para subir" @change="elegirArchivos">
        </div>
    </vx-card>

    <!-- Archivos del curso -->
    <div class="ct-barra">
        <vs-chip color="primary" transparent>{{ listaContenido.length }} {{ listaContenido.length === 1 ? 'archivo' : 'archivos' }}</vs-chip>
    </div>

    <vx-card v-if="!listaContenido.length">
        <p class="ct-vacio">Aún no has subido archivos a este curso.</p>
    </vx-card>

    <ul v-else class="ct-lista">
        <li v-for="(item,$index) in listaContenido" :key="$index">
            <vx-card class="ct-tarjeta">
                <feather-icon icon="FileTextIcon" svgClasses="w-5 h-5" class="ct-icono p-3 inline-flex rounded-full text-primary" :style="{ background: 'rgba(var(--vs-primary),.15)' }" />
                <div class="ct-texto">
                    <a class="ct-nombre" :title="item.nombre" v-bind:href="$data_url+'tareas/'+item.url" :download="item.nombre" target="_blank">{{item.nombre}}</a>
                    <span class="ct-fecha">{{item.updated_at}}</span>
                </div>
                <vs-button v-if="item.curso_idcurso != null" size="small" color="danger" type="border" icon-pack="feather" icon="icon-trash" title="Eliminar archivo" aria-label="Eliminar archivo" @click="quitarContenido(item.idcontenido)">Eliminar</vs-button>
            </vx-card>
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
            idasignatura: '',
            file: [],
            arrastrando: false,
            subiendo: false,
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
        // archivos elegidos con el botón
        elegirArchivos(e) {
            const archivos = Array.from(e.target.files || [])
            e.target.value = ''
            this.subirArchivos(archivos)
        },
        // archivos soltados sobre la zona
        soltar(e) {
            this.arrastrando = false
            this.subirArchivos(Array.from((e.dataTransfer && e.dataTransfer.files) || []))
        },
        // sube uno por uno (límite de 200 MB por archivo, como antes)
        async subirArchivos(archivos) {
            if (!archivos.length || this.subiendo) return
            this.subiendo = true
            for (const a of archivos) {
                if (a.size > 200 * 1024 * 1024) {
                    this.$vs.notify({ text: 'El archivo «' + a.name + '» supera los 200 MB.', color: 'warning', iconPack: 'feather', icon: 'icon-alert-triangle' })
                    continue
                }
                await this.guardar(a)
            }
            this.subiendo = false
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

            return axios.post(this.$data_url+'api/addContenido', formData,config)
                .then(function (response) {
                    me.getContenido();
                    me.file = '';
                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    me.$vs.loading.close()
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

<style scoped>
/* Solo acomodo (flex/grid/espaciado); el aspecto lo ponen los componentes Vuexy */
.ct { padding-bottom: 8px; }
.ct-zona { margin-bottom: 18px; border: 2px dashed rgba(128, 128, 128, 0.35); transition: border-color 0.15s ease; }
.ct-arrastrando { border-color: rgba(var(--vs-primary), 1); }
.ct-zona-cuerpo { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 8px 0; text-align: center; }
.ct-zona-texto { margin: 0; font-size: 0.9rem; opacity: 0.75; }
.ct-barra { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.ct-vacio { margin: 0; text-align: center; font-size: 0.875rem; opacity: 0.8; }
.ct-lista { display: grid; grid-template-columns: 1fr; gap: 12px; margin: 0; padding: 0; list-style: none; }
.ct-tarjeta { margin: 0; }
.ct-tarjeta >>> .vx-card__body { display: flex; align-items: center; gap: 12px; padding: 14px 16px; }
.ct-icono { flex-shrink: 0; }
.ct-texto { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.ct-nombre { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.9rem; font-weight: 600; }
.ct-nombre:hover { text-decoration: underline; }
.ct-fecha { font-size: 0.75rem; opacity: 0.6; }
@media (min-width: 640px) { .ct-lista { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1100px) { .ct-lista { grid-template-columns: repeat(3, 1fr); } }
</style>
