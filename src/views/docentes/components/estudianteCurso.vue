<template>
    <div class="ec">
        <!-- Barra: total, búsqueda y exportar -->
        <div class="ec-barra">
            <vs-chip color="success" transparent><feather-icon icon="UsersIcon" svgClasses="w-4 h-4" class="mr-1" /> {{ estudiantes.length }} {{ estudiantes.length === 1 ? 'estudiante' : 'estudiantes' }}</vs-chip>
            <vs-input v-model="texto" class="ec-buscar" icon-pack="feather" icon="icon-search" placeholder="Buscar por nombre, usuario o cédula…" aria-label="Buscar estudiante" />
            <vs-button color="primary" type="border" icon-pack="feather" icon="icon-download" :disabled="!estudiantes.length" @click="activePrompt = true">
                Exportar<template v-if="codigoSelected.length"> ({{ codigoSelected.length }})</template>
            </vs-button>
        </div>

        <p v-if="cargando" class="ec-estado">Cargando estudiantes…</p>
        <vx-card v-else-if="!estudiantes.length" class="ec-vacio">
            <feather-icon icon="UsersIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="{ background: 'rgba(var(--vs-primary),.15)' }" />
            <p class="ec-vacio-titulo">Aún no hay estudiantes en este curso</p>
            <p class="ec-desc">Comparte el código del curso para que se unan.</p>
        </vx-card>
        <vx-card v-else-if="!filtrados.length" class="ec-vacio">
            <p class="ec-vacio-titulo">No hay estudiantes que coincidan con la búsqueda</p>
        </vx-card>

        <template v-else>
            <div class="ec-seleccion">
                <vs-checkbox v-model="todosSel">Seleccionar {{ filtrados.length === estudiantes.length ? 'todos' : 'los ' + filtrados.length + ' de la búsqueda' }} para exportar</vs-checkbox>
            </div>
            <vs-table class="ec-tabla" :data="visibles">
                <template slot="thead">
                    <vs-th></vs-th>
                    <vs-th>Estudiante</vs-th>
                    <vs-th>Cédula</vs-th>
                    <vs-th>Institución</vs-th>
                    <vs-th></vs-th>
                </template>
                <template slot-scope="{ data }">
                    <vs-tr v-for="tr in data" :key="tr.idusuario || tr.cedula" :data="tr">
                        <vs-td>
                            <vs-checkbox :value="estaMarcado(tr)" :title="'Seleccionar a ' + tr.student" @input="marcar(tr, $event)" />
                        </vs-td>
                        <vs-td>
                            <div class="ec-persona">
                                <vs-avatar :text="tr.student" color="primary" size="40px" />
                                <div class="ec-datos">
                                    <p class="ec-nombre">{{ tr.student }}</p>
                                    <p v-if="tr.name_usuario" class="ec-meta"><feather-icon icon="UserIcon" svgClasses="w-3 h-3" class="mr-1" /> {{ tr.name_usuario }}</p>
                                </div>
                            </div>
                        </vs-td>
                        <vs-td>
                            <span v-if="tr.cedula" class="ec-meta"><feather-icon icon="CreditCardIcon" svgClasses="w-3 h-3" class="mr-1" /> {{ tr.cedula }}</span>
                        </vs-td>
                        <vs-td>
                            <p class="ec-inst-nombre">{{ tr.nombreInstitucion }}</p>
                            <p v-if="tr.ciudad" class="ec-meta"><feather-icon icon="MapPinIcon" svgClasses="w-3 h-3" class="mr-1" /> {{ tr.ciudad }}</p>
                        </vs-td>
                        <vs-td>
                            <vs-button color="warning" type="border" size="small" icon-pack="feather" icon="icon-user-minus" title="Quitar a este estudiante del curso" @click="openConfirm(tr)">No es mi estudiante</vs-button>
                        </vs-td>
                    </vs-tr>
                </template>
            </vs-table>
            <vs-pagination v-if="totalPaginas > 1" class="ec-paginas" :total="totalPaginas" v-model="pagina" />
        </template>

        <!--MODAL PARA EXPORTAR A EXCEL-->
        <vs-prompt title="Exportar a Excel" class="export-options" @cancle="clearFields" @accept="exportToExcel"
            accept-text="Exportar" @close="clearFields" :active.sync="activePrompt">
            <vs-alert active="true" color="primary" icon-pack="feather" icon="icon-info" class="mb-4">{{ codigoSelected.length ? 'Se exportarán los ' + codigoSelected.length + ' estudiantes seleccionados.' : 'No seleccionaste a nadie: se exportarán todos los estudiantes del curso.' }}</vs-alert>
            <vs-input v-model="fileName" placeholder="Ingrese el nombre del archivo" class="w-full" />
            <v-select v-model="selectedFormat" :options="formats" class="my-4" />
        </vs-prompt>
    </div>
</template>

<script>
export default {
    data() {
        return {
            idusuario: 0,
            estudiantes: [],
            cargando: true,
            texto: '',
            pagina: 1,
            porPagina: 25,
            //variables para el export a excel
            activePrompt: false,
            codigoSelected: [],
            reportesActivo: 0,
            fileName: null,
            formats: ['xls', 'xlsx', 'csv', 'txt'],
            cellAutoWidth: true,
            selectedFormat: 'xls',
            //fin variables para el export a excel

        }
    },
    props: {
        setCurso: {
            type: String,
            default: ""
        },

    },
    computed: {
        filtrados() {
            const t = this.texto.trim().toLowerCase()
            if (!t) return this.estudiantes
            return this.estudiantes.filter(e => [e.student, e.name_usuario, e.cedula, e.nombreInstitucion].some(v => String(v || '').toLowerCase().includes(t)))
        },
        totalPaginas() { return Math.max(1, Math.ceil(this.filtrados.length / this.porPagina)) },
        visibles() {
            const i = (this.pagina - 1) * this.porPagina
            return this.filtrados.slice(i, i + this.porPagina)
        },
        todosMarcados() {
            return this.filtrados.length > 0 && this.filtrados.every(e => this.estaMarcado(e))
        },
        // casilla «seleccionar todos» (vs-checkbox con v-model)
        todosSel: {
            get() { return this.todosMarcados },
            set(si) { this.marcarTodos(si) },
        },
    },
    // vs-prompt se mueve a <body>: al salir de la pantalla se quita para que no quede abierto
    beforeDestroy() {
        this.$children.forEach(c => { if (c.$options.name === 'VsPrompt' && c.$el && c.$el.parentNode) c.$el.parentNode.removeChild(c.$el) })
    },
    watch: {
        texto() { this.pagina = 1 },
    },
    mounted() {
        let me = this;
        me.getCursos()
    },
    methods: {
        iniciales(nombre) {
            const p = String(nombre || '').trim().split(/\s+/).filter(Boolean)
            return ((p[0] || '').charAt(0) + (p.length > 1 ? p[p.length - 1].charAt(0) : '')).toUpperCase() || '?'
        },
        estaMarcado(e) { return this.codigoSelected.indexOf(e) !== -1 },
        marcar(e, si) {
            const i = this.codigoSelected.indexOf(e)
            if (si && i === -1) this.codigoSelected.push(e)
            if (!si && i !== -1) this.codigoSelected.splice(i, 1)
        },
        marcarTodos(si) {
            this.filtrados.forEach(e => this.marcar(e, si))
        },
        //para obtener el listado de los estudiantes
        getCursos() {
            let me = this;
            me.cargando = true
            this.$http.get(this.$server_url + 'cursosEstudiante?curso=' + me.setCurso)
                .then(function (res) {
                    me.estudiantes = res.data
                    me.codigoSelected = []
                    me.cargando = false
                })
                .catch(function (error) {
                    console.log(error + ' error');
                    me.cargando = false
                })
        },
        openConfirm(tr) {
            let me = this;
            me.idusuario = tr.idusuario
            // console.log(me.setCurso)
            localStorage.codigo = me.setCurso
            this.$vs.dialog({
                type: 'confirm',
                color: 'danger',
                title: `Confirmar`,
                text: '¿Seguro que quieres quitar al estudiante del curso?',
                accept: this.quitarEstudiante
            })
        },
        //para bloquear el estudiante
        //eliminar a un estudiante de un curso
        quitarEstudiante() {
            let me = this;
            me.$vs.loading();
            let formData = new FormData();
            formData.append('idusuario', me.idusuario);
            formData.append('codigo', localStorage.codigo);
            this.$http.post(this.$server_url + "quitarEstudianteDeCurso", formData)
                .then(function (response) {
                    console.log(response.data)
                    me.$vs.notify({
                        color: 'success',
                        title: 'Correcto',
                        text: 'Estudiante eliminado del curso actual',
                        time: 5000
                    })
                    me.$vs.loading.close()
                    me.getCursos();
                })
                .catch(function (error) {
                    me.$vs.notify({
                        color: 'danger',
                        title: 'Error',
                        text: error
                    });
                    me.$vs.loading.close()
                })

            // this.$http.get(this.$server_url+'cursosEstudiante?bloquear=yes&idusuario='+me.idusuario)
            //     .then(function (res) {
            //         me.$vs.loading.close()
            //         me.getCursos();
            //     })
            //     .catch(function (error) {
            //         console.log(error + ' error');
            //         me.$vs.loading.close()

            //     })
        },
        //METODOS PARA EXCEL
        //para limipiar los campos del excel
        clearFields() {
            this.fileName = ''
            this.cellAutoWidth = true
            this.selectedFormat = 'xls'
        },
        //metodo par descargar el excel
        exportToExcel() {
            let headerTitle = ['Estudiante', 'Cédula', 'Institución', 'Ciudad'];
            let headerVal = ['student', 'cedula', 'nombreInstitucion', 'ciudad'];
            // sin selección se exportan todos; se trabaja sobre copias para no cambiar lo que se ve en pantalla
            const origen = this.codigoSelected.length ? this.codigoSelected : this.estudiantes
            let codigoSelectedMayus = origen.map(e => {
                const c = Object.assign({}, e)
                for (var key in c) {
                    if (typeof c[key] == "string") c[key] = c[key].toUpperCase()
                }
                return c
            })
            import('@/vendor/Export2Excel').then(excel => {
                const list = codigoSelectedMayus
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
    }
}
</script>

<style scoped>
/* Solo acomodo: tabla, botones, chips, avatar y campos son de Vuexy */
.ec-barra { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 14px; }
.ec-buscar { flex: 1; min-width: 220px; max-width: 380px; margin-left: auto; }
.ec-estado { margin: 24px 0; text-align: center; opacity: 0.7; }
.ec-desc { margin: 2px 0 0; font-size: 0.875rem; opacity: 0.7; }
.ec-vacio { text-align: center; }
.ec-vacio >>> .vx-card__body { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 32px 16px; }
.ec-vacio-titulo { margin: 0; font-weight: 600; }
.ec-seleccion { margin: 0 0 8px 4px; }
.ec-persona { display: flex; align-items: center; gap: 12px; min-width: 220px; }
.ec-datos { min-width: 0; }
.ec-nombre { margin: 0; font-size: 0.95rem; font-weight: 600; }
.ec-meta { display: flex; align-items: center; margin: 2px 0 0; font-size: 0.8rem; opacity: 0.7; }
.ec-inst-nombre { margin: 0; font-size: 0.85rem; font-weight: 500; }
.ec-paginas { margin-top: 14px; }
</style>
