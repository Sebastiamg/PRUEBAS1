<template lang="">
    <div>
        <vs-tabs alignment="fixed">
            <vs-tab v-if="usuario.id_group == 1 || usuario.id_group == 11 " label="Banco de preguntas">
                <PreguntasComponent/>
            </vs-tab>
            <vs-tab v-if="puedeCargaMasiva" label="Carga masiva">
                <CargaMasivaPreguntas/>
            </vs-tab>
            <vs-tab v-if="usuario.id_group == 1" label="Exportar Banco de preguntas">
                <ExportarPreguntasVue/>
            </vs-tab>
            <!-- <vs-tab v-if="usuario.id_group == 1" label="Preguntas de diagnóstico">
                <ListadoPreguntasVue/>
            </vs-tab> -->
            <!-- <vs-tab v-if="usuario.id_group == 1 || usuario.id_group == 11  || usuario.id_group == 6" label="Resultado de diagnóstico">
                <ResultadoPreguntasVue/>
            </vs-tab> -->
            <vs-tab v-if="usuario.id_group == 1" label="Preguntas por Institución">
              <Preguntas_x_institucion/>
            </vs-tab>
            <vs-tab v-if="usuario.id_group == 1" label="Copiar preguntas entre asignaturas">
              <PreguntasMoverAsignaturas/>
            </vs-tab>
        </vs-tabs>
    </div>
</template>
<script>
import PreguntasComponent from '../../evaluaciones/PreguntasComponent.vue'
import CargaMasivaPreguntas from '../../evaluaciones/CargaMasivaPreguntas.vue'
import ListadoPreguntasVue from './ListadoPreguntas.vue';
import ResultadoPreguntasVue from './ResultadoPreguntas.vue';
import ExportarPreguntasVue from '../../evaluaciones/ExportarPreguntas.vue';
import Preguntas_x_institucion from '../../evaluaciones/preguntas_x_institucion.vue'
import PreguntasMoverAsignaturas from '../../evaluaciones/PreguntasMoverAsignaturas/PreguntasMoverAsignaturas.vue';
export default{
    components:{
        ListadoPreguntasVue,
        PreguntasComponent,
        CargaMasivaPreguntas,
        ResultadoPreguntasVue,
        ExportarPreguntasVue,
        Preguntas_x_institucion,
        PreguntasMoverAsignaturas
    },
    data(){
        return{
            usuario:[],
        }
    },
    computed:{
        // Administradores (1, Salle 12, contenido 29), asesores (11) o root
        puedeCargaMasiva(){
            let g = this.usuario && this.usuario.id_group
            return [1, 11, 12, 29].includes(Number(g)) || this.$store.state.userRoot === true
        }
    },
    created(){
        let me = this;
        me.usuario = JSON.parse(localStorage.getItem("usuario"))
    },
}
</script>
