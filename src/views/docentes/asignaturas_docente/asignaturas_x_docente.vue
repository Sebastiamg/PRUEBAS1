<template>
    <div class='vx-col w-full mt-4'>
        <!-- institucionSelected {{ institucionSelected }} -->
        <vs-alert active="true">Hay {{ listaDocentes.length }} docentes con asignaturas activas en periodo {{
          institucionSelected.periodo }}
        </vs-alert>

        <vs-button color="primary" icon-pack="feather" icon="icon-download" class="mt-3" @click="exportarDocentes">Exportar Excel</vs-button>
        <div class="mt-4 docentes-container">
            <vx-card v-for="(docente, indextr) in listaDocentes" :key="indextr" class="docente-item">
                <!-- Cabecera del docente -->
                <div class="docente-header">
                    <vs-chip color="primary" transparent>{{ docente.idusuario }}</vs-chip>
                    <span class="docente-nombre">{{ docente.docente }}</span>
                    <span>{{ docente.cedula }}</span>
                    <vs-chip color="success" transparent>Asignaturas: {{ docente.asignaturas.length }}</vs-chip>
                </div>

                <!-- Listado de asignaturas -->
                <div class="auto-grid">
                    <vx-card v-for="(asignatura, indexAsig) in docente.asignaturas" :key="indexAsig" class="asig-select">
                        {{ asignatura.nombre }} <br><b>{{ institucionSelected.periodo }}</b>
                        <small>Actualizada:</small>
                        <small>({{ asignatura.updated_at }})</small>
                    </vx-card>
                </div>
            </vx-card>
        </div>
    </div>
</template>


<script>
import Vue from 'vue'
import axios from 'axios'
import Codigosmix from "@/mixins/Codigosmix";
export default {
    mixins: [Codigosmix],
    props: {

        institucionSelected: {
            type: Object,
            default: () => { }
        }
    },
    components: {},
    data() {
        return {
            listaDocentes: [],
        };
    },
    created() { },
    mounted() {
        this.f_inicio();
    },
    methods: {
        f_inicio() {
            let me = this;
            me.$vs.loading()
            let formData = new FormData();
            formData.append('idInstitucion', this.institucionSelected.idInstitucion);
            formData.append('periodo_id', this.institucionSelected.periodo_id);
            this.$http.post(this.$server_url + 'docentes_x_institucion', formData)
                .then(function (res) {
                    me.listaDocentes = res.data
                    // console.log('listaDocentes', me.listaDocentes)
                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    console.log(error)
                    me.$vs.loading.close()
                })

        },
        exportarDocentes() {
          let me = this;

          // Paso 1: Encontrar cuántas asignaturas tiene el docente con más materias
          let maxAsignaturas = Math.max(...me.listaDocentes.map(d => d.asignaturas.length));

          // Paso 2: Crear headers y fieldKeys dinámicos
          let headers = ['Docente', 'Cédula'];
          let fieldKeys = ['docente', 'cedula'];

          for (let i = 1; i <= maxAsignaturas; i++) {
            headers.push(`Asignatura ${i}`);
            fieldKeys.push(`asignatura_${i}`);
          }

          // Paso 3: Transformar la listaDocentes a un array plano
          let datosPlano = me.listaDocentes.map(docente => {
            let objPlano = {
              docente: docente.docente,
              cedula: docente.cedula,
            };

            docente.asignaturas.forEach((asig, idx) => {
              objPlano[`asignatura_${idx + 1}`] = asig.nombre;
            });

            return objPlano;
          });

          // Paso 4: Llamar al exportador
          let nameFile = 'Reporte_Docentes_' + (me.institucionSelected.nombreInstitucion+'_'+ me.institucionSelected.periodo || '');
          me.m_exportTodo(headers, fieldKeys, datosPlano, nameFile);
        }

    }
};
</script>

<style scoped>
/* Solo acomodo (flex/grid/espaciado); el aspecto lo ponen los componentes Vuexy */
.docentes-container { width: 100%; margin-bottom: 30px; }
.docente-item { margin-bottom: 20px; }
.docente-header { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 16px; margin-bottom: 14px; padding-bottom: 12px; border-bottom: 1px solid rgba(128, 128, 128, 0.2); }
.docente-nombre { font-weight: 600; }
.auto-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr)); grid-gap: 1rem; }
.asig-select { margin: 0; }
</style>
