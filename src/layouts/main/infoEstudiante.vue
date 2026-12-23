<template>
<div>
    <vs-sidebar click-not-close position-right parent="body" default-index="1" color="primary" class="add-new-data-sidebar items-no-padding ie" spacer v-model="isSidebarActiveLocal">
        <div class="ie-cab">
            <vs-avatar color="primary" icon-pack="feather" icon="icon-map-pin" size="large" />
            <div>
                <h4 class="ie-titulo">Actualiza tu información</h4>
                <p class="ie-sub">Solo te tomará un minuto.</p>
            </div>
        </div>
        <component :is="scrollbarTag" class="scroll-area--data-list-add-new" :key="$vs.rtl">
            <div class="ie-cuerpo">
                <vs-alert color="primary" icon-pack="feather" icon="icon-info" class="ie-aviso">
                    Estimado estudiante, selecciona la ciudad y la institución en la que te encuentras <strong>actualmente</strong>.
                </vs-alert>

                <div class="ie-campo">
                    <label class="ie-etiqueta">Ciudad</label>
                    <v-select class="w-full" :class="{ 'ie-select-error': errores.ciudad }" :options="ciudades" placeholder="Selecciona tu ciudad" v-model="info.ciudad" @input="alElegirCiudad" :dir="$vs.rtl ? 'rtl' : 'ltr'" />
                    <small v-if="errores.ciudad" class="ie-error text-danger" role="alert">{{ errores.ciudad }}</small>
                </div>
                <div class="ie-campo">
                    <label class="ie-etiqueta">Institución</label>
                    <v-select class="w-full" :class="{ 'ie-select-error': errores.institucion }" :options="instituciones" :disabled="!info.ciudad" :placeholder="info.ciudad ? 'Selecciona tu institución' : 'Primero elige una ciudad'" v-model="info.institucion" @input="errores.institucion = ''" :dir="$vs.rtl ? 'rtl' : 'ltr'" />
                    <small v-if="errores.institucion" class="ie-error text-danger" role="alert">{{ errores.institucion }}</small>
                </div>
            </div>
        </component>
        <div class="ie-pie" slot="footer">
            <vs-button type="border" color="dark" icon-pack="feather" icon="icon-log-out" :disabled="guardando" @click="salir()">Salir</vs-button>
            <vs-button type="filled" color="primary" icon-pack="feather" icon="icon-save" :disabled="guardando" @click="actualizarInfoStudent()">{{ guardando ? 'Guardando…' : 'Guardar información' }}</vs-button>
        </div>
    </vs-sidebar>
</div>
</template>
<script>
import VuePerfectScrollbar from 'vue-perfect-scrollbar'
import "vue-select/dist/vue-select.css";
import vSelect from "vue-select";
export default {
    props: {
        isSidebarActive: {
            type: Boolean,
            required: true
        },
        data: {
            type: Object,
            default: () => {}
        }
    },
    components: {
        'v-select': vSelect,
        VuePerfectScrollbar, 
    },
    data() {
        return {
            usuario:[],
            info:{
                ciudad:'',
                institucion:'',
            },
            errores:{ ciudad:'', institucion:'' },
            guardando:false,
            ciudades:[],
            instituciones:[],
        }
    },
    created(){
        let me = this;
        me.usuario = JSON.parse(localStorage.getItem("usuario"))
    },
    mounted() {
        let me = this;
        // me.getCiudad()
    },
    watch: {
        // las ciudades se cargan la primera vez que se abre el panel
        isSidebarActive(val) {
            if (val && !this.ciudades.length) this.getCiudad()
        },
    },
    computed: {
        isSidebarActiveLocal: {
            get() {
                return this.isSidebarActive
            },
            set(val) {
                if (!val) {
                    console.log('rr',val)
                    this.$emit('closeInfoEstudiante')
                }
            }
        },
        scrollbarTag() {
            return this.$store.getters.scrollbarTag
        }
    },
    methods: {
        async salir() {
            let me = this; 
            document.cookie='laravel_session=X;path=/;domain=.localhost;expires=Sat, 01-Jan-2000 00:00:00 GMT';
            this.$router.push('/');
            this.$store.dispatch('logout2')
            localStorage.clear()
            localStorage.setItem('bloqueo','yes')
            // this.$store.dispatch('logout')
            // location.reload();
            // return await this.$router.push('/');
        },
        getCiudad() {
            let me = this;
            this.$http.get(this.$server_url + 'ciudades')
                .then(function (response) {
                    me.ciudades = response.data;
                })
                .catch(function (error) {})
        },
        alElegirCiudad() {
            this.errores.ciudad = ''
            this.info.institucion = ''
            this.instituciones = []
            if (this.info.ciudad) this.verInstCiudad2()
        },
         verInstCiudad2() {
            let me = this;
            this.$http.get(this.$server_url + 'verInstitucionCiudad/' + me.info.ciudad.id)
                .then(function (response) {
                    me.instituciones = response.data;
                })
                .catch(function (error) {})
        },
         //metodo para validar datos del estudiante
        validateInformationStudent(){
            let me = this;
            let institucion         = me.usuario.institucion_idInstitucion
            let periodo             = localStorage.periodo_id
            let estudiante          = me.usuario.idusuario
            this.$http.get(this.$server_url+'informationStudent?institucion_id='+institucion+'&periodo_id='+periodo+'&idusuario='+estudiante)
            .then(function (res) { 
                if(res.data.status == 1){
                    me.$emit('closeInfoEstudiante')
                }else{
                    me.isSidebarActive = true
                    me.$vs.notify({
                    text:res.data.message,
                    color:'success',
                    iconPack: 'feather',
                    icon:'icon-check'
                    })
                    location.reload()
                    return 
                }
               
            })
            .catch(function (error) {
                console.log(error + ' error');
            })
        },
        actualizarInfoStudent(){
            let me = this; 
            me.errores = { ciudad: '', institucion: '' }
            if(me.info.ciudad == null || me.info.ciudad == undefined || me.info.ciudad == ""){
                me.errores.ciudad = 'Selecciona tu ciudad para continuar.'
            }
            if(me.info.institucion == null || me.info.institucion == undefined || me.info.institucion == ""){
                me.errores.institucion = 'Selecciona tu institución para continuar.'
            }
            if (me.errores.ciudad || me.errores.institucion) return
            let institucion_actual  = me.info.institucion.id
            let institucion         = me.usuario.institucion_idInstitucion
            let ciudad              = me.info.ciudad.id
            let periodo             = localStorage.periodo_id
            let estudiante          = me.usuario.idusuario 
            me.guardando = true
            this.$http.get(this.$server_url+'informationStudent?institucion_id='+institucion+'&periodo_id='+periodo+'&ciudad_id='+ciudad+'&idusuario='+estudiante+'&institucion_actual='+institucion_actual+'&guardarInfo=yes')
                .then(function (res) { 
                    me.guardando = false
                    me.$vs.notify({
                    text:res.data.message,
                    color:'success',
                    iconPack: 'feather',
                    icon:'icon-check'
                    })
                    me.validateInformationStudent() 
                })
                .catch(function (error) {
                    me.guardando = false
                    me.$vs.notify({ text:'No se pudo guardar tu información. Inténtalo de nuevo.', color:'danger', iconPack:'feather', icon:'icon-alert-triangle' })
                    console.log(error + ' error');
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
                    width: 100% ; 
        max-width: 100%;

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

/* Solo acomodo: botones, avisos, avatar y selects son componentes de Vuexy */
.ie-cab { display: flex; align-items: center; gap: 12px; padding: 20px 24px 14px; }
.ie-titulo { margin: 0; font-size: 1.15rem; font-weight: 600; }
.ie-sub { margin: 2px 0 0; font-size: 0.85rem; opacity: 0.7; }
.ie-cuerpo { max-width: 520px; margin: 0 auto; padding: 8px 24px 24px; }
.ie-aviso { margin-bottom: 20px; }
.ie-campo { margin-bottom: 18px; }
.ie-etiqueta { display: block; margin-bottom: 6px; font-size: 0.82rem; font-weight: 600; }
.ie-error { display: block; margin-top: 6px; }
.ie-select-error ::v-deep .vs__dropdown-toggle { border-color: #ea5455; }
.ie-pie { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; padding: 14px 24px; border-top: 1px solid rgba(0, 0, 0, 0.1); }
@media (max-width: 520px) {
    .ie-cab { padding: 16px 16px 10px; }
    .ie-cuerpo { padding: 8px 16px 20px; }
    .ie-pie { padding: 12px 16px; }
    .ie-pie .vs-button { flex: 1; }
}
body.theme-dark .ie-pie { border-top-color: #414561; }
</style>
