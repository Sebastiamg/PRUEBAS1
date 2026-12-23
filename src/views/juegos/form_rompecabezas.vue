<template>
<div>

  <vs-prompt @cancel="modal_juego=false;" @accept="guardarJuego()" @close="modal_juego=false;" :active.sync="modal_juego" color="primary" title="Imagen del rompecabezas" acceptText="Aceptar" cancelText="Cancelar">
      <div class="w-full">
        <vx-card card-border no-shadow class="mb-2 text-center">
            <input type="file" name="file1" id="file1" class="hidden" v-on:change="mostrarImg(1,1)" accept="image/*">
            <vs-button type="border" color="primary" icon-pack="feather" icon="icon-image" class="mb-2" @click="abrirArchivo">Subir una imagen <small>(600x600)</small></vs-button>
            <img v-if="src_imagen_juego != ''" id="img1" class="mb-2" v-bind:src="$data_url + 'archivos/images/imagenes_juegos/rompecabezas/' + src_imagen_juego" style="border-radius: 5px; width: 100%;">
        </vx-card>

        <vs-input label="Título del juego" v-model="titulo" class="w-full" />

      </div>
  </vs-prompt>


  <div class="w-full mb-2" align="left">
    <vs-button color="primary" type="filled" icon-pack="feather" icon="icon-plus" @click="id_rompecabezas=''; src_imagen_juego=''; titulo=''; img_old=''; modal_juego=true;">Agregar imagen</vs-button>
  </div>

  <p v-if="!juegos || !juegos.length" class="fr-vacio">Aún no has agregado imágenes. Pulsa «Agregar imagen» para empezar.</p>

  <div class="fr-grid">
      <div class="fr-item" v-for="(item,$index) in juegos" :key="$index">
          <img class="fr-img" v-bind:src="$data_url + 'archivos/images/imagenes_juegos/rompecabezas/' + item.imagen" :alt="item.descripcion">
          <p class="font-bold fr-titulo"> {{item.descripcion}} </p>
          <div class="fr-acciones">
              <vs-button color="primary" type="border" icon-pack="feather" @click="ver_form_juego(item)" icon="icon-edit">Editar</vs-button>
              <vs-button color="danger" type="border" icon-pack="feather" @click="id_rompecabezas=item.id_contenido_juego;  openConfirm()" icon="icon-trash">Eliminar</vs-button>
          </div>
      </div>
  </div>


</div>
</template>

<script>
    import Vue from 'vue'
    import axios from 'axios'
    import vSelect from 'vue-select'
    import $ from 'jquery'
    Vue.use(axios)
    export default {
        data(){
            return {
                usuario: [],
                juegos: {},
                id_juego: '',
                titulo: '',
                img_portada: '',
                src_imagen_juego: '',
                img_old: '',
                modal_juego: false,
                tipo_juego: 'ROMPECABEZAS',
                id_rompecabezas: '',
            }
        },
        components: {
                'v-select': vSelect,
        },
        created(){
            let me = this
            me.usuario = JSON.parse(localStorage.getItem('usuario'))
            me.id_juego = localStorage.getItem('id_rompecabezas')

        },
        mounted() {
          this.get_img_rompecabezas()
        },
        beforeDestroy() {
          // vs-prompt / vs-popup se mueven a <body>: los retiramos al cerrar el asistente
          this.$children.forEach(c => { if ((c.$options.name === 'VsPopup' || c.$options.name === 'VsPrompt') && c.$el && c.$el.parentNode) c.$el.parentNode.removeChild(c.$el) })
        },
        methods: {
            // abre el selector de archivo nativo (oculto) desde el botón Vuexy
            abrirArchivo(){
                document.getElementById('file1').click()
            },
            get_img_rompecabezas(){
                let me = this
                axios.get(me.$server_url+'get_img_rompecabezas/'+me.id_juego)
                .then(res => {
                    me.juegos = res.data;
                    me.$vs.loading.close()
                })
            },
            mostrarImg(file, img){
                let me = this;
                me.src_imagen_juego = ' ';
                var archivo = document.getElementById("file"+file).files[0];
                if( archivo.type != 'image/png' && archivo.type != 'image/jpeg' ){
                   me.$vs.notify({ text:'Formato no permitido. Usa una imagen PNG o JPG.', color:'warning', iconPack: 'feather', icon:'icon-alert-triangle'})
                   me.modal_juego = false
                   window.$("#file"+file).val('')
                   return
                }

                var reader = new FileReader();
                reader.readAsDataURL(archivo);
                reader.onload = function (e) {
                    var image = new Image();
                    image.src = e.target.result;
                    image.onload = function () {
                        var height = this.height;
                        var width = this.width;
                        if (height != 600 || width != 600) {
                            me.src_imagen_juego = ''
                            window.$("#file"+file).val('')
                            me.$vs.notify({ text:'Tamaño de imagen no permitido. La medida recomendada es 600 x 600 píxeles.', color:'warning', iconPack: 'feather', icon:'icon-alert-triangle'})
                            return
                        }
                    };

                    // mostrar imagen
                    var reader = new FileReader();
                    if (me) {
                        reader.readAsDataURL(archivo );
                        reader.onloadend = function () {
                            document.getElementById("img"+img).src = reader.result;
                        }
                    }
                }
            },
            guardarJuego(){
                let me = this;

                if( me.titulo == '' || me.src_imagen_juego == '' ){
                    me.$vs.notify({ text:'Debe completar todos los campos antes de continuar.', color:'warning', iconPack: 'feather', icon:'icon-alert-triangle'})
                    return
                }

                let fileImgPreg;
                fileImgPreg = document.getElementById("file1").files[0];
                if(fileImgPreg === undefined ){
                    fileImgPreg = me.imagen;
                }

                me.$vs.loading()
                const formData = new FormData();
                    formData.append('id', me.id_rompecabezas);
                    formData.append('img_portada', fileImgPreg);
                    formData.append('img_old', me.img_old);
                    formData.append('titulo', me.titulo);
                    formData.append('id_juego', me.id_juego);

                axios.post(this.$data_url+'api/save_rompecabezas', formData)
                .then(res => {
                  me.$vs.loading.close()
                      console.log('*************')
                      console.log(res.data)
                      console.log('*************')
                      me.$vs.notify({ text:'Guardado correctamente', color:'success', iconPack: 'feather', icon:'icon-check'})
                      me.get_img_rompecabezas()
                })
                .catch(function (error) {
                  console.log('*********************')
                  console.log(error)
                  console.log('*********************')
                  me.$vs.loading.close()
                })
            },
            ver_form_juego(item){
              let me = this
                me.id_rompecabezas = item.id_contenido_juego
                me.img_old = item.imagen
                me.titulo = item.descripcion
                me.src_imagen_juego = item.imagen
                me.modal_juego = true
            },
            openConfirm() {
              this.$vs.dialog({
                type: 'confirm',
                color: 'danger',
                title: `Confirmar`,
                text: '¿Seguro que quieres eliminar este rompecabezas?',
                accept: this.acceptEliminar
              })
            },
            acceptEliminar() {
              let me = this
              axios.get(this.$data_url+'api/delete_rompecabezas/' + me.id_rompecabezas)
              .then(res => {
                me.$vs.loading.close()
                this.$vs.notify({ color: 'danger', title: 'Rompecabezas eliminado', text: 'Ya no estará disponible.' })
                me.get_img_rompecabezas()
              })
            },

        },
    }
</script>

<style scoped>
/* Solo acomodo: cuadrícula de imágenes y sus acciones */
.fr-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 16px; margin-top: 8px; }
.fr-item { display: flex; flex-direction: column; overflow: hidden; text-align: center; border: 1px solid rgba(128, 128, 128, 0.3); border-radius: 12px; }
.fr-img { display: block; width: 100%; height: 150px; object-fit: cover; }
.fr-vacio { margin: 12px 0; font-size: 0.875rem; opacity: 0.75; }
.fr-titulo { margin: 10px 8px 0; word-break: break-word; }
.fr-acciones { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; padding: 10px 8px 12px; margin-top: auto; }
</style>
