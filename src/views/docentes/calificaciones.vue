<template>
<div class="ca">
    <!-- Barra: cantidad, buscador y exportar -->
    <div class="ca-barra">
        <vs-chip color="primary" transparent>{{ filtradas.length }} {{ filtradas.length === 1 ? 'estudiante' : 'estudiantes' }}</vs-chip>
        <div class="ca-herramientas">
            <vs-input v-model="busqueda" class="ca-buscar" icon-pack="feather" icon="icon-search" placeholder="Buscar estudiante…" aria-label="Buscar estudiante" />
            <vs-button color="primary" type="border" icon-pack="feather" icon="icon-download" @click="activePrompt=true;">Exportar</vs-button>
        </div>
    </div>

    <vx-card v-if="!filtradas.length" class="ca-vacio">
        {{ respuestas.length ? 'No hay estudiantes que coincidan con la búsqueda.' : 'Aún no hay estudiantes con calificaciones en este curso.' }}
    </vx-card>

    <vs-table v-else class="ca-tabla" :data="visibles">
        <template slot="thead">
            <vs-th>Estudiante</vs-th>
            <vs-th v-for="col in columnas" :key="col">T{{ col }}</vs-th>
        </template>
        <template slot-scope="{ data }">
            <vs-tr v-for="(tr, indextr) in data" :key="tr.idusuario || indextr" :data="tr">
                <vs-td>
                    <div class="ca-persona">
                        <vs-avatar :src="$data_url+'archivos/perfil/'+tr.Avatar" size="40px" />
                        <div class="ca-persona-texto">
                            <p class="ca-nombre">{{tr.Estudiante}}</p>
                            <span class="ca-meta">{{tr.Email}}</span>
                            <span class="ca-meta">{{tr.Cedula}}</span>
                        </div>
                        <vs-button type="border" color="danger" size="small" icon-pack="feather" icon="icon-trash" title="Eliminar estudiante" aria-label="Eliminar estudiante" @click="eliminar(tr.idusuario)" />
                    </div>
                </vs-td>
                <vs-td v-for="(item, $indexs) in tr.tareas" :key="$indexs">
                    <vs-chip v-if="item" color="success" transparent>{{item}}</vs-chip>
                    <vs-chip v-else>0</vs-chip>
                </vs-td>
            </vs-tr>
        </template>
    </vs-table>

    <vs-pagination v-if="totalPaginas > 1" class="ca-paginas" :total="totalPaginas" v-model="pagina" />

    <!----modal exportar--------->
    <vs-prompt title="Exportar Calificaciones" class="export-options ca-prompt" @cancle="clearFields" @accept="exportToExcel" accept-text="Exportar" @close="clearFields" :active.sync="activePrompt">
        <div v-if="activePrompt">
            <vs-input v-model="fileName" label="Nombre del archivo" placeholder="Nombre del archivo" class="w-full ca-campo" />
            <div class="ca-campo">
                <label class="vs-input--label">Formato</label>
                <v-select v-model="selectedFormat" :options="formats" />
            </div>
        </div>
    </vs-prompt>
    <!----fin modal exportar--------->
</div>
</template>

<script>
import flatPickr from 'vue-flatpickr-component';
import 'flatpickr/dist/flatpickr.css';
import Vue from 'vue'
import axios from 'axios'
import vSelect from 'vue-select'
Vue.use(axios)
export default {
    components: {
        'v-select': vSelect,
        flatPickr
    },
    data: () => ({
        fileName: null,
        formats: ['xls', 'txt'],
        cellAutoWidth: true,
        selectedFormat: 'xls',
        respuestas: [],
        activePrompt: false,
        val: '',
        alumnos: [],
        codigoSelected: [],
        idusuario: '',
        estudiantes: [],
        grupo_usuario: '',
            idusuario: '',
            datoU: '',
        busqueda: '',
        pagina: 1,
        porPagina: 10,
    }),
    computed: {
        // Columnas T0, T1… según las tareas del primer estudiante
        columnas() {
            return this.respuestas.length ? Object.keys(this.respuestas[0].tareas) : []
        },
        filtradas() {
            const q = this.busqueda.trim().toLowerCase()
            if (!q) return this.respuestas
            return this.respuestas.filter(r => [r.Estudiante, r.Email, r.Cedula]
                .some(v => v != null && String(v).toLowerCase().includes(q)))
        },
        totalPaginas() {
            return Math.max(1, Math.ceil(this.filtradas.length / this.porPagina))
        },
        paginaActual() {
            return Math.min(this.pagina, this.totalPaginas)
        },
        visibles() {
            const ini = (this.paginaActual - 1) * this.porPagina
            return this.filtradas.slice(ini, ini + this.porPagina)
        },
    },
    // vs-prompt se mueve a <body>: al salir se quita para que no quede abierto
    beforeDestroy() {
        this.$children.forEach(c => { if (c.$options.name === 'VsPrompt' && c.$el && c.$el.parentNode) c.$el.parentNode.removeChild(c.$el) })
    },
    watch: {
        busqueda() { this.pagina = 1 },
        respuestas(v) { this.$emit('cantidad', v.length) },
    },
    mounted() {
        this.usuario = JSON.parse(localStorage.getItem('usuario'));
        this.grupo_usuario = this.usuario.id_group;
        this.idusuario = this.usuario.idusuario;
        if (this.grupo_usuario == 10) { //director
            this.datoU = JSON.parse(localStorage.getItem('datoUser'))
            // console.log(this.datoU)
            this.idusuario = this.datoU.idusuario;
        }
        this.getEstudiantes()
    },
    created() {},
    methods: {
        getEstudiantes() {
            let me = this;
            const calf = []
            var url = this.$server_url+"calificacion?codigo=" + localStorage.codigo;
            this.$http.get(url).then(function (response) {
                    me.respuestas = []
                    var respuesta = response.data;
                    me.estudiantes = response.data;
                    console.log(me.estudiantes);
                    if (response.data.length != 0) {
                        me.alumnos = response.data.items;
                        me.alumnos.forEach(element => {
                            var cal = new Object();
                            cal.idusuario = element.idusuario
                            cal.Avatar = element.foto_user
                            cal.Email = element.email
                            cal.Cedula = element.cedula
                            cal.Estudiante = element.nombres + " " + element.apellidos
                            cal.tareas = new Object();
                            for (let index = 0; index < element.total.length; index++) {
                                try {
                                    cal.tareas[index] = element.tareas[index].nota
                                    eval("cal.Tarea" + index + "=" + element.tareas[index].nota);
                                } catch (error) {
                                    cal.tareas[index] = 0
                                    eval("cal.Tarea" + index + "=" + 0);
                                }
                                // if(element.Tarea[index].nota){
                                // }else{
                                // }
                            }
                            me.respuestas.push(cal)
                        });
                    }

                })
                .catch(function (error) {
                    console.log(error);
                });
        },
        exportToExcel() {
            let headerTitle = ['Cedula', 'Estudiante'];
            let headerVal = ['Cedula', 'Estudiante'];

            for (let index = 0; index < this.alumnos[0].total.length; index++) {
                headerTitle.push("Tarea" + index)
                headerVal.push("Tarea" + index)
            }

            import('@/vendor/Export2Excel').then(excel => {
                const list = this.respuestas
                const data = this.formatJson(headerVal, list)
                excel.export_json_to_excel({
                    header: headerTitle,
                    data,
                    filename: this.fileName,
                    autoWidth: this.cellAutoWidth,
                    bookType: this.selectedFormat
                })
                this.clearFields()
                this.guardarActivo = '';
                this.generarActivo = ' ';
                this.textAlertCant = '';
                this.cantidad = '';
                this.codigoSelected = [];
            })
        },
        formatJson(filterVal, jsonData) {
            return jsonData.map(v => filterVal.map(j => {
                return v[j]
            }))
        },
        clearFields() {
            this.fileName = ''
            this.cellAutoWidth = true
            this.selectedFormat = 'xls'
        },
        eliminar(id) {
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
            this.idusuario = id;
            console.log(this.idusuario);
            this.$vs.dialog({
                color: 'danger',
                title: `Eliminar estudiante`,
                text: '¿Seguro que quieres eliminar a este estudiante? Esta acción no se puede deshacer.',
                acceptText:'Aceptar',
                accept: this.acceptAlert,
            })
        },
        acceptAlert() {
            let me = this;
            let formData = new FormData();
            formData.append('id', me.idusuario);
            formData.append('codigo', localStorage.codigo);
            this.$http.post(this.$server_url+"eliminarAlumno", formData)
                .then(function (response) {
                    me.$vs.notify({
                        color: 'success',
                        title: 'Aceptado',
                        text: 'Estudiante eliminado'
                    })
                    me.getEstudiantes();
                })
                .catch(function (error) {
                    me.$vs.notify({
                        color: 'danger',
                        title: 'Error',
                        text: error
                    })
                })
        },
    },
}
</script>

<style scoped>
/* Solo acomodo: tabla, botones, avatar y chips son de Vuexy */
.ca-barra { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.ca-herramientas { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.ca-buscar { width: 260px; max-width: 100%; }
.ca-vacio { text-align: center; font-size: 0.875rem; }
.ca-tabla { margin-bottom: 8px; }
.ca-persona { display: flex; align-items: center; gap: 12px; min-width: 260px; }
.ca-persona >>> .vs-avatar--con-img { flex-shrink: 0; }
.ca-persona-texto { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.ca-nombre { margin: 0; font-size: 0.9rem; font-weight: 600; }
.ca-meta { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.78rem; opacity: 0.7; }
.ca-paginas { margin-top: 18px; }
.ca-campo { margin-bottom: 14px; }
</style>
