<template>
  <div class="eu">
    <div class="eu-logo">
        <!--FILE: sin imagen todavia-->
        <div v-if="attachmentArray.length == 0 && ifSaveImagen == false" class="eu-drop upload-container">
            <input type="file" name="fileEmpresa" id="fileEmpresa" v-on:change="uploadFiles()" />
            <div class="eu-drop-texto">
                <i class="feather icon-upload-cloud"></i>
                <b>Seleccione un archivo o arrastre aquí</b>
                <small>PNG, JPG o GIF</small>
            </div>
        </div>
        <!--BASE: imagen ya guardada-->
        <div v-if="attachmentArray.length == 0 && ifSaveImagen == true" class="eu-vista">
            <img id="img1" class="eu-img" :src="$data_url+'archivos/facturacion/empresa/'+imgOld">
            <div class="eu-vista-pie">
                <small>{{ imgOld }}</small>
                <button type="button" class="eu-quitar" title="Quitar logo" @click="ifSaveImagen = false;"><i class="fas fa-trash-alt"></i> Quitar</button>
            </div>
        </div>
        <!--LOCAL: imagen recien elegida-->
        <div v-if="attachmentArray.length > 0">
            <div class="eu-vista" v-for="(tr,key) in attachmentArray" :key="key">
                <img id="img1" v-if="tr.tipo == 'img'" class="eu-img" v-bind:src="tr.img">
                <img v-else class="eu-img" src="@/assets/images/file-icons/doc.png"/>
                <div class="eu-vista-pie">
                    <small>{{ tr.name }}</small>
                    <button type="button" class="eu-quitar" title="Quitar logo" @click="removeItemFromArr(attachmentArray,tr)"><i class="fas fa-trash-alt"></i> Quitar</button>
                </div>
            </div>
        </div>
    </div>
    <div class="eu-pie">
      <button type="button" class="eu-guardar" @click="subirDocumento()"><i class="feather icon-save"></i> Guardar</button>
    </div>
  </div>
</template>
<script>
import vSelect from 'vue-select'
import axios from 'axios'
export default{
  components:{
    vSelect,
  },
  data(){
    return{
      //VARIABLES IMAGEN
      attachmentArray:[],
      tipoFile:'',
      ifSaveImagen:false,
      imgOld:'',
      ifImagenBd:false,
      base64Image: '',
      //FIN VARIABLES IMAGEN
    }
  },
  props:{
    id:{
      type:Number,
      default:0
    },
    usuario:{
      type:Object,
      default:function(){
        return {}
      }
    },
    ObjectPadre:{
      type:Object,
      default:function(){
        return {}
      }
    }
  },
  created(){
    let me = this;
  },
  mounted(){
    let me = this;
    me.attachmentArray = []
    if(me.id > 0){
      me.imgOld         = me.ObjectPadre.url
      if(me.imgOld){
        me.ifSaveImagen = true
        me.ifImagenBd   = true
      }
    }else{
      me.ifSaveImagen = false
    }
  },
  watch:{
    ObjectPadre(results){
      this.ObjectPadre = results
    },
  },
  methods:{
    removeItemFromArr (arr, item) {
        let me = this;
        const i = arr.indexOf(item)
        arr.splice(i, 1)
        document.getElementById("fileEmpresa").value = ''
    },
    uploadFiles(){
        let me = this;
        me.attachmentArray = []
        var archivo = document.getElementById("fileEmpresa").files[0];
        me.tipoFile  = ""
        if(archivo.type == "image/png" || archivo.type == "image/gif" || archivo.type == "image/jpeg" || archivo.type == "image/jpg") me.tipoFile = "img"
        else me.tipoFile = "other"
        var reader = new FileReader();
        if (me) {
            reader.readAsDataURL(archivo );
            reader.onloadend = function () {
                var cal = new Object();
                cal.file = archivo
                cal.img  = reader.result
                cal.tipo = me.tipoFile
                cal.name = archivo.name
                me.base64Image = reader.result;
                me.attachmentArray.push(cal)
            }
        }
    },

    subirDocumento() {
      let me = this;
      let formData = new FormData();

      // Trim de campos obligatorios
      me.ObjectPadre.nombre = me.ObjectPadre.nombre ? me.ObjectPadre.nombre.trim() : '';
      me.ObjectPadre.descripcion_corta = me.ObjectPadre.descripcion_corta ? me.ObjectPadre.descripcion_corta.trim() : '';
      me.ObjectPadre.direccion = me.ObjectPadre.direccion ? me.ObjectPadre.direccion.trim() : '';
      me.ObjectPadre.representante = me.ObjectPadre.representante ? me.ObjectPadre.representante.trim() : '';
      me.ObjectPadre.ruc = me.ObjectPadre.ruc ? me.ObjectPadre.ruc.trim() : '';
      me.ObjectPadre.telefono = me.ObjectPadre.telefono ? me.ObjectPadre.telefono.trim() : '';
      me.ObjectPadre.email = me.ObjectPadre.email ? me.ObjectPadre.email.trim() : '';

      // Validación: RUC obligatorio y solo números
      if (!me.ObjectPadre.ruc) {
        me.$vs.notify({
          text: "El campo RUC es obligatorio",
          color: 'warning',
          iconPack: 'feather',
          icon: 'icon-check'
        });
        return;
      }
      if (!/^\d+$/.test(me.ObjectPadre.ruc)) {
        me.$vs.notify({
          text: "El campo RUC debe contener solo números",
          color: 'warning',
          iconPack: 'feather',
          icon: 'icon-check'
        });
        return;
      }

      // Validación: Nombre obligatorio
      if (me.ObjectPadre.nombre === '') {
        me.$vs.notify({
          text: "El campo Nombre es obligatorio",
          color: 'warning',
          iconPack: 'feather',
          icon: 'icon-check'
        });
        return;
      }

      // Validación: Descripción corta obligatoria
      if (me.ObjectPadre.descripcion_corta === '') {
        me.$vs.notify({
          text: "El campo Descripción Corta es obligatorio",
          color: 'warning',
          iconPack: 'feather',
          icon: 'icon-check'
        });
        return;
      }

      // Validación: Dirección obligatoria
      if (me.ObjectPadre.direccion === '') {
        me.$vs.notify({
          text: "El campo Dirección es obligatorio",
          color: 'warning',
          iconPack: 'feather',
          icon: 'icon-check'
        });
        return;
      }

      // Validación: Representante obligatorio
      if (me.ObjectPadre.representante === '') {
        me.$vs.notify({
          text: "El campo Representante es obligatorio",
          color: 'warning',
          iconPack: 'feather',
          icon: 'icon-check'
        });
        return;
      }

      // Validación: Teléfono obligatorio y solo números
      if (me.ObjectPadre.telefono === '') {
        me.$vs.notify({
          text: "El campo Teléfono es obligatorio",
          color: 'warning',
          iconPack: 'feather',
          icon: 'icon-check'
        });
        return;
      }
      if (!/^\d+$/.test(me.ObjectPadre.telefono)) {
        me.$vs.notify({
          text: "El campo Teléfono debe contener solo números",
          color: 'warning',
          iconPack: 'feather',
          icon: 'icon-check'
        });
        return;
      }

      // Validación: Email obligatorio y con formato válido
      if (me.ObjectPadre.email === '') {
        me.$vs.notify({
          text: "El campo Email es obligatorio",
          color: 'warning',
          iconPack: 'feather',
          icon: 'icon-check'
        });
        return;
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(me.ObjectPadre.email)) {
        me.$vs.notify({
          text: "El campo Email no tiene un formato válido",
          color: 'warning',
          iconPack: 'feather',
          icon: 'icon-check'
        });
        return;
      }

      // Manejo de imagen
      if (me.ifSaveImagen == false && me.attachmentArray.length == 0 && me.ifImagenBd) {
        formData.append('archivo', 'no');
        formData.append('url', 'no');
        formData.append('img_base64', 'sinimagen');
      } else {
        formData.append('img_base64', me.base64Image);
      }

      // Agregando datos al formData
      formData.append('id', me.id);
      formData.append('tipo', me.ObjectPadre.tipo);
      formData.append('nombre', me.ObjectPadre.nombre);
      formData.append('descripcion_corta', me.ObjectPadre.descripcion_corta);
      formData.append('representante', me.ObjectPadre.representante);
      formData.append('direccion', me.ObjectPadre.direccion);
      formData.append('ruc', me.ObjectPadre.ruc);
      formData.append('email', me.ObjectPadre.email);
      formData.append('telefono', me.ObjectPadre.telefono);
      formData.append('secuencial', me.ObjectPadre.secuencial | 1);
      formData.append('estado', me.ObjectPadre.estado);
      formData.append('facturas', me.ObjectPadre.facturas);
      formData.append('notas', me.ObjectPadre.notas);
      formData.append('token_local', me.ObjectPadre.token_local || '');
      formData.append('token_prod', me.ObjectPadre.token_prod || '');
      formData.append('contifico_api_key', me.ObjectPadre.contifico_api_key || '');
      formData.append('contifico_pos_token', me.ObjectPadre.contifico_pos_token || '');
      formData.append('perseo_enviroment', me.ObjectPadre.perseo_enviroment || 0);
      formData.append('porcentaje_acta_guias', me.ObjectPadre.porcentaje_acta_guias || 0);
      // Envío del formulario
      this.$http.post(this.$server_url + 'empresa', formData)
        .then(res => {
          let getId = res.data.id;
          me.$vs.notify({
            text: "Se guardó correctamente",
            color: 'success',
            iconPack: 'feather',
            icon: 'icon-check'
          });
          me.saveEvidencia(getId);
        })
        .catch(err => {
          console.log(err);
        });
    },
    saveEvidencia(getId){
      let me = this
      //files
      let imgsEnviar = []
      let formData = new FormData();
      if(me.ifSaveImagen || me.attachmentArray.length == 0){
        formData.append('noSendFiles','yes')
        this.$emit('f_creado', 1);
        return
      }else{
        me.attachmentArray.forEach(element => {
        imgsEnviar.push(element.file)
        });
        for(let i=0; i<this.attachmentArray.length;i++){
            formData.append('archivos[]',              imgsEnviar[i]);
        }
      }
      formData.append('id',                   getId)
      formData.append('saveArchivos',         'yes')
      formData.append('imgOld',               me.imgOld)
      formData.append('archivoEmpresa',       'yes')
      const config = { headers: { 'Content-Type': 'multipart/form-data' } };
      axios.post(this.$data_url + 'api/guardarDatosPedido', formData, config)
      .then(function (res) {
        me.regresar()
      })
      .catch(function (error) {
        console.log(error);
        me.$vs.loading.close()
        me.$vs.notify({
          title: 'Error',
          text: 'Hubo un error al subir los archivos',
          color: 'danger',
          iconPack: 'feather',
          icon: 'icon-alert-circle'
        })
      })
    },
    regresar(){
      this.$emit('f_creado', 1);
    }
  }
}


</script>
<style scoped>
.eu-drop {
    position: relative;
    min-height: 150px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 2px dashed #b3d1f9;
    border-radius: 14px;
    background: #f3f8fe;
    transition: border-color .15s, background .15s;
}
.eu-drop:hover { border-color: #046AE7; background: #e6f0fd; }
.eu-drop input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
}
.eu-drop-texto { display: flex; flex-direction: column; align-items: center; gap: 4px; pointer-events: none; color: #046AE7; }
.eu-drop-texto i { font-size: 30px; }
.eu-drop-texto b { font-size: 13px; }
.eu-drop-texto small { font-size: 11px; color: #8a91a5; }
.eu-vista { padding: 12px; border: 1px solid #e8eaf1; border-radius: 14px; background: #fbfbfe; }
.eu-img {
    display: block;
    max-width: 100%;
    max-height: 220px;
    margin: 0 auto;
    object-fit: contain;
    border-radius: 8px;
}
.eu-vista-pie { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 10px; }
.eu-vista-pie small { color: #8a91a5; word-break: break-all; }
.eu-quitar {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 12px;
    border: 1px solid #f3c0c0;
    border-radius: 9px;
    background: #fff;
    color: #d12e2e;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
    transition: background .15s;
}
.eu-quitar:hover { background: #fde8e8; }
.eu-pie { display: flex; justify-content: center; margin-top: 16px; }
.eu-guardar {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 11px 28px;
    border: none;
    border-radius: 10px;
    font-size: 13px;
    font-weight: 700;
    color: #fff;
    cursor: pointer;
    background: #28c76f;
    box-shadow: 0 6px 16px rgba(40, 199, 111, .3);
    transition: transform .1s, box-shadow .15s;
}
.eu-guardar:hover { transform: translateY(-1px); box-shadow: 0 8px 18px rgba(40, 199, 111, .38); }
</style>
