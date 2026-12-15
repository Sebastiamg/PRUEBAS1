<template>
<div class="ca">
    <!-- Barra: cantidad, buscador y exportar -->
    <div class="ca-barra">
        <span class="ca-cantidad">{{ filtradas.length }} {{ filtradas.length === 1 ? 'estudiante' : 'estudiantes' }}</span>
        <div class="ca-herramientas">
            <div class="ca-buscar">
                <feather-icon icon="SearchIcon" svgClasses="w-4 h-4" class="ca-buscar-icono" />
                <input v-model="busqueda" type="search" class="ca-buscar-input" placeholder="Buscar estudiante…" aria-label="Buscar estudiante">
            </div>
            <button type="button" class="ca-exportar" @click="activePrompt=true;">
                <feather-icon icon="DownloadIcon" svgClasses="w-4 h-4" /> Exportar
            </button>
        </div>
    </div>

    <p v-if="!filtradas.length" class="ca-vacio">{{ respuestas.length ? 'No hay estudiantes que coincidan con la búsqueda.' : 'Aún no hay estudiantes con calificaciones en este curso.' }}</p>

    <div v-else class="ca-tabla-caja">
        <table class="ca-tabla">
            <thead>
                <tr>
                    <th class="ca-th ca-th-est">Estudiante</th>
                    <th v-for="col in columnas" :key="col" class="ca-th ca-th-nota">T{{ col }}</th>
                </tr>
            </thead>
            <tbody>
                <tr v-for="(tr, indextr) in visibles" :key="tr.idusuario || indextr" class="ca-fila">
                    <td class="ca-td ca-td-est">
                        <div class="ca-persona">
                            <img class="ca-avatar" :src="$data_url+'archivos/perfil/'+tr.Avatar" alt="">
                            <div class="ca-persona-texto">
                                <p class="ca-nombre">{{tr.Estudiante}}</p>
                                <span class="ca-meta">{{tr.Email}}</span>
                                <span class="ca-meta">{{tr.Cedula}}</span>
                            </div>
                            <button type="button" class="ca-eliminar" title="Eliminar estudiante" aria-label="Eliminar estudiante" @click="eliminar(tr.idusuario)">
                                <feather-icon icon="TrashIcon" svgClasses="w-4 h-4" />
                            </button>
                        </div>
                    </td>
                    <td v-for="(item, $indexs) in tr.tareas" :key="$indexs" class="ca-td ca-td-nota">
                        <span v-if="item" class="ca-nota">{{item}}</span>
                        <span v-else class="ca-nota ca-nota-cero">0</span>
                    </td>
                </tr>
            </tbody>
        </table>
    </div>

    <div v-if="totalPaginas > 1" class="ca-paginas">
        <button type="button" class="ca-pag" :disabled="paginaActual === 1" @click="pagina = paginaActual - 1" aria-label="Página anterior"><feather-icon icon="ChevronLeftIcon" svgClasses="w-4 h-4" /></button>
        <button v-for="p in totalPaginas" :key="p" type="button" class="ca-pag" :class="{ 'ca-pag-activa': p === paginaActual }" @click="pagina = p">{{ p }}</button>
        <button type="button" class="ca-pag" :disabled="paginaActual === totalPaginas" @click="pagina = paginaActual + 1" aria-label="Página siguiente"><feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" /></button>
    </div>

    <!----modal exportar--------->
    <vs-prompt title="Exportar Calificaciones" class="export-options ca-prompt" @cancle="clearFields" @accept="exportToExcel" accept-text="Exportar" @close="clearFields" :active.sync="activePrompt">
        <div class="ca-campo">
            <label class="ca-etiqueta">Nombre del archivo</label>
            <vs-input v-model="fileName" placeholder="Nombre del archivo" class="w-full" />
        </div>
        <div class="ca-campo">
            <label class="ca-etiqueta">Formato</label>
            <v-select v-model="selectedFormat" :options="formats" />
        </div>
        <div class="flex">
            <!--<span class="mr-4">Cell Auto Width:</span>
            <vs-switch v-model="cellAutoWidth">Cell Auto Width</vs-switch>-->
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
                text: 'Seguro desea eliminar?',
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

<style>
/* vue-select dentro del cuadro de exportar */
.ca-prompt .vs__dropdown-toggle { min-height: 40px; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; }
.ca-prompt .vs--open .vs__dropdown-toggle { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
</style>

<style scoped>
button, select, input, textarea { font-family: inherit; }
.ca-barra { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.ca-cantidad { font-size: 0.85rem; font-weight: 600; color: #64748b; }
.ca-herramientas { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.ca-buscar { position: relative; }
.ca-buscar .ca-buscar-icono { position: absolute !important; left: 12px; top: 50%; display: flex; color: #94a3b8; pointer-events: none; transform: translateY(-50%); }
.ca-buscar-input { width: 260px; max-width: 100%; height: 36px; padding: 6px 12px 6px 34px; font-family: inherit; font-size: 0.875rem; color: #0f172a; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; outline: none; }
.ca-buscar-input:focus { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.ca-exportar { display: inline-flex; align-items: center; gap: 8px; height: 36px; padding: 0 16px; font-size: 0.875rem; font-weight: 600; color: #047857; background: #fff; border: 1px solid #a7f3d0; border-radius: 10px; cursor: pointer; transition: background 0.15s ease; }
.ca-exportar:hover { background: #ecfdf5; }
.ca-vacio { margin: 0; padding: 28px 16px; text-align: center; font-size: 0.875rem; color: #64748b; border: 1px dashed #cbd5e1; border-radius: 12px; }
.ca-tabla-caja { overflow-x: auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.ca-tabla { width: 100%; border-collapse: collapse; }
.ca-th { padding: 12px 16px; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-align: left; text-transform: uppercase; color: #64748b; background: #f8fafc; border-bottom: 1px solid #e2e8f0; white-space: nowrap; }
.ca-th-nota { text-align: center; }
.ca-th-est, .ca-td-est { position: sticky; left: 0; min-width: 280px; }
.ca-td { padding: 12px 16px; border-bottom: 1px solid #f1f5f9; }
.ca-td-est { z-index: 1; background: #fff; }
.ca-th-est { z-index: 2; }
.ca-fila:last-child .ca-td { border-bottom: 0; }
.ca-fila:hover .ca-td, .ca-fila:hover .ca-td-est { background: #f8fafc; }
.ca-td-nota { text-align: center; }
.ca-persona { display: flex; align-items: center; gap: 12px; }
.ca-avatar { flex-shrink: 0; width: 40px; height: 40px; object-fit: cover; background: #e2e8f0; border-radius: 50%; }
.ca-persona-texto { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.ca-nombre { margin: 0; font-size: 0.9rem; font-weight: 600; color: #0f172a; }
.ca-meta { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.78rem; color: #64748b; }
.ca-eliminar { display: grid; flex-shrink: 0; place-items: center; width: 32px; height: 32px; color: #64748b; background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; cursor: pointer; }
.ca-eliminar:hover { color: #dc2626; border-color: #fecaca; background: #fef2f2; }
.ca-nota { display: inline-block; min-width: 36px; padding: 3px 10px; font-size: 0.82rem; font-weight: 700; color: #047857; background: #ecfdf5; border-radius: 999px; }
.ca-nota-cero { color: #94a3b8; background: #f1f5f9; font-weight: 600; }
.ca-paginas { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-top: 18px; }
.ca-pag { display: grid; place-items: center; min-width: 34px; height: 34px; padding: 0 8px; font-size: 0.85rem; font-weight: 500; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; cursor: pointer; }
.ca-pag:hover:not(:disabled) { border-color: #7dd3fc; color: #0369a1; }
.ca-pag:disabled { opacity: 0.4; cursor: not-allowed; }
.ca-pag-activa, .ca-pag-activa:hover { color: #fff !important; background: #0284c7; border-color: #0284c7 !important; }
.ca-campo { display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px; }
.ca-etiqueta { font-size: 0.8rem; font-weight: 600; color: #334155; }
@media (max-width: 640px) { .ca-th-est, .ca-td-est { min-width: 230px; } }
</style>
