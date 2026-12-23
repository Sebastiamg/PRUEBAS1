<template>
<div>
    <div class="m-4 w-full">
        <template v-if="!arch.nombre">
            <vue-dropzone class="vx-card" ref="dropzone" id="drop1" @vdropzone-complete="guardar" :options="dropzoneOptions"></vue-dropzone>
        </template>
        <img v-if="arch.nombre" :src="get_ext_img(arch.file_ext)" :alt="arch.nombre" style="witch:70px" class="mt-4">
        <p>
            {{arch.nombre}}
        </p>
        <vs-button v-if="arch.nombre" @click="quitarArchivo()" size="small">Cambiar archivo</vs-button>
    </div>
</div>
</template>

<script>
import imgDoc from '@/assets/images/file-icons/doc.png'
import imgJpg from '@/assets/images/file-icons/jpg.png'
import imgXls from '@/assets/images/file-icons/xls.png'
import imgPdf from '@/assets/images/file-icons/pdf.png'
import Vue from 'vue'
import axios from 'axios'
import vue2Dropzone from 'vue2-dropzone'
import 'vue2-dropzone/dist/vue2Dropzone.min.css'
export default {
    components: {
        vueDropzone: vue2Dropzone,
    },
    props:{
        id:Number,
        name:String,
        tipo:Number,
    },
    data() {
        return {
            file: [],
            dropzoneOptions: {
                url: this.$data_url + 'api/upload/file',
                dictDefaultMessage: "<i class='fa fa-cloud-upload'></i> Click o arrastra un archivo aquí.",
                chunking: true,
                thumbnailWidth: 150,
                maxFilesize: 200.5,
                addRemoveLinks: true,
                headers: {
                    "My-Awesome-Header": "header value"
                },
                init: function() {
                    this.on("success", function(file, responseText) {
                        // localStorage.setItem('imagenContenido',responseText.url)
                    });
                },
            },
            errors: [],
            arch: {},
            material_id:'',
            usuario:[],
        }
    },
    mounted() {
        this.usuario = JSON.parse(localStorage.getItem("usuario"))
        if(this.name){
            console.log(this.name)
            this.arch.nombre = this.name
            this.arch.file_ext = '.doc'
        }
        if(this.tipo == 1){
            this.material_id = this.id
        }
    },
    computed: {
        get_ext_img() {
            return (ext) => {
                if (ext === 'doc') return imgDoc
                else if (ext === 'jpg' || ext === 'JPG'  ||  ext == 'PNG' || ext == 'png') return imgJpg
                else if (ext === 'xls') return imgXls
                else if (ext === 'pdf') return imgPdf
                else return imgDoc
            }
        },
    },
    methods: {
        successUpload() {
            this.$vs.notify({
                color: 'success',
                title: 'Upload Success',
                text: 'Lorem ipsum dolor sit amet, consectetur'
            })
        },
        onUploadProgress: uploadEvent => {
            var pocentaje = Math.round(uploadEvent.loaded / uploadEvent.total * 100);
            console.log(pocentaje)
        },
        quitarArchivo() {
            let me = this;
            me.$vs.dialog({
                type: 'confirm',
                color: 'danger',
                title: 'Cambiar archivo',
                text: '¿Seguro que quieres cambiar el archivo «' + (me.arch.nombre || '') + '»? Se eliminará el archivo ya subido.',
                acceptText: 'Cambiar',
                cancelText: 'Cancelar',
                accept: () => me.confirmarQuitarArchivo()
            })
        },
        async confirmarQuitarArchivo() {
            let me = this;
            this.arch = {}
            me.eliminarArchivo()
        },

        async eliminarArchivo() {
            let me = this
            let formData = new FormData();
            formData.append('material_url',   localStorage.material_url);
            formData.append('id',             localStorage.material_id)
            axios.post(this.$data_url + 'api/eliminar/material/subir', formData, this.onUploadProgress)
                .then(function (response) {
                   me.material_id = ""
                   me.$emit('file',response.data)
                })
                .catch(function (error) {
                    me.$vs.loading.close()
                })
        },

        async guardar(file) {
            let me = this
            me.$vs.loading({
                color: '#046AE7'
            })
            let formData = new FormData();
            formData.append('archivo', file);
            formData.append('usuario',me.usuario.idusuario)
            if(me.material_id){
                formData.append('id', me.material_id);
            }
            axios.post(this.$data_url + 'api/agregarMaterial', formData, this.onUploadProgress)
                .then(function (response) {
                    me.arch = response.data;
                    localStorage.setItem('material_id',response.data.id)
                    localStorage.setItem('material_url',response.data.url)
                    localStorage.setItem('material_nombre',response.data.nombre)
                    me.material_id = response.data.id;
                    me.$refs.dropzone.removeAllFiles();
                    me.$vs.loading.close();
                    me.setButton = false;
                    me.$emit('file',response.data)
                })
                .catch(function (error) {
                    me.$vs.loading.close()
                })
        },
    },
}
</script>

<style lang="scss" scoped>
.add-new-data-sidebar {
    ::v-deep .vs-sidebar--background {
        z-index: 52010;
    }

    ::v-deep .vs-sidebar {
        z-index: 52010;
        width: 60%;
        max-width: 60%;

        .img-upload {
            margin-top: 2rem;

            .con-img-upload {
                padding: 0;
            }

            .con-input-upload {
                width: 100%;
                margin: 0;
            }
        }
    }
}

.scroll-area--data-list-add-new {
    // height: calc(var(--vh, 1vh) * 100 - 4.3rem);
    height: calc(var(--vh, 1vh) * 100 - 16px - 45px - 82px);

    &:not(.ps) {
        overflow-y: auto;
    }
}
</style>
