<template>
    <div>
        <vs-table stripe :data="arregloEstudiantes">
            <template slot="thead">
                <vs-th>#</vs-th>
                <vs-th>Estudiante</vs-th>
                <vs-th>Fecha de entrega</vs-th>
                <vs-th>Tarea</vs-th>
                <vs-th>Calificación</vs-th>
            </template>
            <template slot-scope="{data}">
                <vs-tr v-for="(item,key) in data" :key="key">
                    <vs-td>{{ key + 1 }}</vs-td>
                    <vs-td>{{ item.estudiante }}</vs-td>
                    <vs-td>
                        <span v-if="item.tarea.length > 0">{{ item.tarea[0].created_at }}</span>
                        <span v-else>Tarea aun no subida</span>
                    </vs-td>
                    <vs-td>
                        <vs-button v-if="item.tarea.length > 0" size="small" type="border" color="primary" icon-pack="feather" icon="icon-file-text" @click="estudianteTarea=item;getRespuestasTareas()">Ver tarea</vs-button>
                        <span v-else>Tarea aun no subida</span>
                    </vs-td>
                    <vs-td>
                        <span v-if="item.tarea.length > 0">{{ item.tarea[0].calificacion }}</span>
                        <span v-else>0</span>
                    </vs-td>
                </vs-tr>
            </template>
        </vs-table>
        <!--MODALES-->
        <vs-popup classContent="popup-example" title="Tarea enviada" :active.sync="popupMostrarTarea">
            <DetalleTareasEnviadasVue @recharge="recharge" v-if="popupMostrarTarea" :arregloRespuestas="arregloRespuestas" :userDocente="userDocente" :estudianteTarea="estudianteTarea"/>
        </vs-popup>
    </div>
</template>
<script>
import DetalleTareasEnviadasVue from './DetalleTareasEnviadas.vue';
export default{
    data(){
        return{
            arregloEstudiantes:[],
            arregloRespuestas:[],
            estudianteTarea:{},
            popupMostrarTarea:false,
        }
    },
    components:{
        DetalleTareasEnviadasVue,
    },
    props:{
        codigoCurso:{
            type:String,
            default:'',
        },
        recurso:{
            type:Object,
            default:{}
        },
        userDocente:{
            type:Boolean,
            default:false,
        }
    },
    mounted() {
        let me = this;
        me.getEstudiantes()
    },
    methods: {
        getEstudiantes(){
           let me = this;
           let datos = me.codigoCurso + "*"+me.recurso.id
           this.$http.get(this.$server_url+'neetTema?listadoEstudiantesXCurso=yes&datos='+datos)
            .then(function (res) {
              me.arregloEstudiantes = res.data
            })
            .catch(function (error) {
              console.log(error + ' error');
              me.$vs.loading.close()
            })
        },
        getRespuestasTareas(){
            let me = this
            this.$http.get(this.$server_url + 'neetTema?listadoRespuestas=yes&tarea_id='+me.estudianteTarea.tarea[0].id)
                .then(function (res) {
                    me.arregloRespuestas = res.data
                    me.popupMostrarTarea = true
                })
                .catch(function (error) {
                    console.log(error + ' error');
                })
        },
        recharge(e){
            let me = this
            me.getEstudiantes()
            me.popupMostrarTarea = false
        },
    },
}
</script>
