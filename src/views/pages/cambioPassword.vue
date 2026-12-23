<template>
<div class="cp">
    <encabezado-curso titulo="Cambio de contraseña" subtitulo="Elige una contraseña nueva para tu cuenta." icono="LockIcon" color="violeta" regresar-a="/home" />
    <vx-card>
        <form @submit.prevent="btn ? null : guardar()">
            <div class="cp-campo">
                <vs-input type="password" class="w-full" label="Contraseña nueva" autocomplete="new-password" placeholder="Escribe tu nueva contraseña" v-model="password" @input="verificar" />
            </div>
            <div class="cp-campo">
                <vs-input type="password" class="w-full" label="Verificar contraseña" autocomplete="new-password" placeholder="Repite tu nueva contraseña" v-model="passwordv" :danger="!!error" :danger-text="error" @input="verificar" />
            </div>
            <div class="cp-pie">
                <vs-button button="submit" color="primary" type="filled" icon-pack="feather" icon="icon-lock" :disabled="btn">Cambiar contraseña</vs-button>
            </div>
        </form>
    </vx-card>
</div>
</template>

<script>
import Vue from 'vue'
import axios from 'axios'
import "vue-select/dist/vue-select.css";
import vSelect from "vue-select";
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue';
Vue.use(axios)
Vue.component("v-select", vSelect);
export default {
    components: { EncabezadoCurso },
    data() {
        return {
            institucion: {},
            titulo: '',
            ciudad: [],
            usuario: [],
            region: [],
            periodo: [],
            vendedor: [],
            password:'',
            passwordv:'',
            error:'',
            btn:true
        }
    },
    mounted() {
        // this.getCiudadSelect();
        // this.getRegionSelect();
        // this.getPeriodoSelect();
        // this.getVendedor();
        if (!this.$route.params.id) {
            this.titulo = "Nueva Institución";
        } else {
            this.titulo = "Editar Institución";
            this.getInstitucion(this.$route.params.id);
        }
    },
    created() {
        this.usuario = JSON.parse(localStorage.getItem('usuario'));
        // console.log( this.usuario.idusuario) 
    },
    methods: {
        verificar(){
            var n = this.password.localeCompare(this.passwordv);
            if(n == 0){
                this.btn = false;
                this.error = ""
            }else{
                this.btn = true;
                this.error = "Contraseñas no coinciden"
            }
        },
        guardar() {
            let me = this;
            let formData = new FormData();
            formData.append('idusuario', me.usuario.idusuario);
            formData.append('password', me.password);
            this.$http.post(this.$server_url+"cambio_password", formData)
                .then(function (response) {
                    localStorage.setItem('usuario', JSON.stringify(response.data));
                    me.$router.push('/home');
                })
                .catch(function (error) {
				})
        },
    },
}
</script>

<style scoped>
/* Solo acomodo: tarjeta, campos y botón son componentes de Vuexy */
.cp { max-width: 560px; }
.cp-campo { margin-bottom: 22px; }
.cp-pie { display: flex; justify-content: flex-end; }
@media (max-width: 520px) { .cp-pie .vs-button { width: 100%; } }
</style>
