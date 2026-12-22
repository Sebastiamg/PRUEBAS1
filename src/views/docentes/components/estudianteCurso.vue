<template>
    <div class="ec">
        <!-- Barra: total, búsqueda y exportar -->
        <div class="ec-barra">
            <span class="ec-total"><feather-icon icon="UsersIcon" svgClasses="w-4 h-4" /> {{ estudiantes.length }} {{ estudiantes.length === 1 ? 'estudiante' : 'estudiantes' }}</span>
            <div class="ec-buscar">
                <feather-icon icon="SearchIcon" svgClasses="w-4 h-4" class="ec-buscar-icono" />
                <input v-model="texto" type="search" class="ec-buscar-input" placeholder="Buscar por nombre, usuario o cédula…" aria-label="Buscar estudiante">
            </div>
            <button type="button" class="ec-btn ec-btn-sec" :disabled="!estudiantes.length" @click="activePrompt = true">
                <feather-icon icon="DownloadIcon" svgClasses="w-4 h-4" /> Exportar
                <span v-if="codigoSelected.length" class="ec-cuenta">{{ codigoSelected.length }}</span>
            </button>
        </div>

        <p v-if="cargando" class="ec-estado">Cargando estudiantes…</p>
        <div v-else-if="!estudiantes.length" class="ec-vacio">
            <span class="ec-vacio-icono"><feather-icon icon="UsersIcon" svgClasses="w-6 h-6" /></span>
            <p class="ec-vacio-titulo">Aún no hay estudiantes en este curso</p>
            <p class="ec-desc">Comparte el código del curso para que se unan.</p>
        </div>
        <div v-else-if="!filtrados.length" class="ec-vacio">
            <p class="ec-vacio-titulo">No hay estudiantes que coincidan con la búsqueda</p>
        </div>

        <template v-else>
            <div class="ec-seleccion">
                <label class="ec-check">
                    <input type="checkbox" :checked="todosMarcados" @change="marcarTodos($event.target.checked)">
                    <span>Seleccionar {{ filtrados.length === estudiantes.length ? 'todos' : 'los ' + filtrados.length + ' de la búsqueda' }} para exportar</span>
                </label>
            </div>
            <ul class="ec-lista">
                <li v-for="tr in visibles" :key="tr.idusuario || tr.cedula" class="ec-fila" :class="{ 'ec-fila-marcada': estaMarcado(tr) }">
                    <label class="ec-check ec-check-fila" :title="'Seleccionar a ' + tr.student">
                        <input type="checkbox" :checked="estaMarcado(tr)" @change="marcar(tr, $event.target.checked)">
                    </label>
                    <span class="ec-avatar" aria-hidden="true">{{ iniciales(tr.student) }}</span>
                    <div class="ec-datos">
                        <p class="ec-nombre">{{ tr.student }}</p>
                        <p class="ec-meta">
                            <span v-if="tr.name_usuario" class="ec-dato"><feather-icon icon="UserIcon" svgClasses="w-3 h-3" /> {{ tr.name_usuario }}</span>
                            <span v-if="tr.cedula" class="ec-dato"><feather-icon icon="CreditCardIcon" svgClasses="w-3 h-3" /> {{ tr.cedula }}</span>
                        </p>
                    </div>
                    <div class="ec-inst">
                        <p class="ec-inst-nombre">{{ tr.nombreInstitucion }}</p>
                        <p v-if="tr.ciudad" class="ec-meta"><span class="ec-dato"><feather-icon icon="MapPinIcon" svgClasses="w-3 h-3" /> {{ tr.ciudad }}</span></p>
                    </div>
                    <button type="button" class="ec-btn ec-btn-quitar" title="Quitar a este estudiante del curso" @click="openConfirm(tr)">
                        <feather-icon icon="UserMinusIcon" svgClasses="w-4 h-4" /> No es mi estudiante
                    </button>
                </li>
            </ul>
            <div v-if="totalPaginas > 1" class="ec-paginas" role="navigation" aria-label="Paginación">
                <button type="button" class="ec-pag" :disabled="pagina === 1" aria-label="Página anterior" @click="pagina--"><feather-icon icon="ChevronLeftIcon" svgClasses="w-4 h-4" /></button>
                <span class="ec-pag-texto">Página {{ pagina }} de {{ totalPaginas }}</span>
                <button type="button" class="ec-pag" :disabled="pagina === totalPaginas" aria-label="Página siguiente" @click="pagina++"><feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" /></button>
            </div>
        </template>

        <!--MODAL PARA EXPORTAR A EXCEL-->
        <vs-prompt title="Exportar a Excel" class="export-options" @cancle="clearFields" @accept="exportToExcel"
            accept-text="Exportar" @close="clearFields" :active.sync="activePrompt">
            <p class="ec-aviso">{{ codigoSelected.length ? 'Se exportarán los ' + codigoSelected.length + ' estudiantes seleccionados.' : 'No seleccionaste a nadie: se exportarán todos los estudiantes del curso.' }}</p>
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
                text: 'Esta seguro/a de quitar el estudiante del curso',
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
            let headerTitle = ['Estudiante', 'Cedula', 'institucion', 'ciudad'];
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
.ec { color: #0f172a; }
.ec-barra { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 14px; }
.ec-total { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; font-size: 0.85rem; font-weight: 600; color: #047857; background: #ecfdf5; border-radius: 999px; }
.ec-buscar { position: relative; flex: 1; min-width: 220px; max-width: 380px; margin-left: auto; }
.ec-buscar .ec-buscar-icono { position: absolute !important; display: flex; left: 12px; top: 50%; transform: translateY(-50%); color: #94a3b8; pointer-events: none; }
.ec-buscar-input { width: 100%; height: 38px; padding: 0 12px 0 36px; font-family: inherit; font-size: 0.875rem; color: #0f172a; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; outline: none; }
.ec-buscar-input:focus { border-color: #0284c7; box-shadow: 0 0 0 3px rgba(2, 132, 199, 0.15); }
.ec-btn { display: inline-flex; align-items: center; gap: 6px; height: 38px; padding: 0 14px; font-family: inherit; font-size: 0.85rem; font-weight: 600; border-radius: 10px; cursor: pointer; transition: background 0.15s ease, border-color 0.15s ease; }
.ec-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.ec-btn-sec { color: #0369a1; background: #fff; border: 1px solid #bae6fd; }
.ec-btn-sec:hover:not(:disabled) { background: #f0f9ff; border-color: #7dd3fc; }
.ec-cuenta { padding: 0 7px; font-size: 0.72rem; line-height: 1.3rem; color: #fff; background: #0284c7; border-radius: 999px; }
.ec-btn-quitar { height: 34px; color: #b45309; background: #fff; border: 1px solid #fde68a; font-size: 0.8rem; white-space: nowrap; }
.ec-btn-quitar:hover { background: #fffbeb; border-color: #fbbf24; }
.ec-estado { margin: 24px 0; text-align: center; color: #64748b; }
.ec-desc { margin: 2px 0 0; font-size: 0.875rem; color: #64748b; }
.ec-vacio { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 32px 16px; text-align: center; background: #fff; border: 1px dashed #cbd5e1; border-radius: 16px; }
.ec-vacio-icono { display: grid; place-items: center; width: 48px; height: 48px; color: #94a3b8; background: #f1f5f9; border-radius: 999px; }
.ec-vacio-titulo { margin: 0; font-weight: 600; color: #334155; }
.ec-seleccion { margin: 0 0 8px 4px; }
.ec-check { display: inline-flex; align-items: center; gap: 8px; font-size: 0.82rem; color: #64748b; cursor: pointer; }
.ec-check input { width: 16px; height: 16px; accent-color: #0284c7; cursor: pointer; }
.ec-lista { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.ec-fila { display: flex; align-items: center; gap: 14px; padding: 12px 14px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04); transition: border-color 0.15s ease, background 0.15s ease; }
.ec-fila:hover { border-color: #cbd5e1; }
.ec-fila-marcada { border-color: #7dd3fc; background: #f8fcff; }
.ec-check-fila { flex-shrink: 0; }
.ec-avatar { flex-shrink: 0; display: grid; place-items: center; width: 40px; height: 40px; font-size: 0.85rem; font-weight: 700; color: #0369a1; background: #e0f2fe; border-radius: 999px; }
.ec-datos { flex: 1 1 0; min-width: 0; }
.ec-nombre { margin: 0; font-size: 0.95rem; font-weight: 600; color: #0f172a; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ec-meta { display: flex; flex-wrap: wrap; gap: 4px 14px; margin: 2px 0 0; font-size: 0.8rem; color: #64748b; }
.ec-dato { display: inline-flex; align-items: center; gap: 4px; }
.ec-inst { flex: 1 1 0; min-width: 0; }
.ec-inst-nombre { margin: 0; font-size: 0.85rem; font-weight: 500; color: #334155; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ec-paginas { display: flex; align-items: center; justify-content: center; gap: 12px; margin-top: 14px; }
.ec-pag-texto { font-size: 0.85rem; color: #64748b; }
.ec-pag { display: grid; place-items: center; width: 34px; height: 34px; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; cursor: pointer; }
.ec-pag:hover:not(:disabled) { background: #f1f5f9; }
.ec-pag:disabled { opacity: 0.4; cursor: not-allowed; }
.ec-aviso { margin: 0 0 12px; padding: 10px 12px; font-size: 0.85rem; color: #0369a1; background: #f0f9ff; border-radius: 10px; }
@media (max-width: 768px) {
    .ec-fila { flex-wrap: wrap; }
    .ec-datos { flex-basis: calc(100% - 100px); }
    .ec-inst { flex-basis: 100%; order: 3; padding-left: 54px; }
    .ec-btn-quitar { order: 4; margin-left: 54px; }
    .ec-buscar { max-width: none; margin-left: 0; }
}
/* ==== modo oscuro (generado) ==== */
body.theme-dark .ec { color: #ebeefd; }
body.theme-dark .ec-total { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); }
body.theme-dark .ec-buscar .ec-buscar-icono { color: #9aa3c7; }
body.theme-dark .ec-buscar-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .ec-btn-sec { color: hsl(201,75%,74%); background: #171e49; border: 1px solid hsla(201,70%,60%,.45); }
body.theme-dark .ec-btn-sec:hover:not(:disabled) { background: hsla(204,100%,60%,.16); border-color: hsla(199,70%,60%,.45); }
body.theme-dark .ec-btn-quitar { color: hsl(26,75%,74%); background: #171e49; border: 1px solid hsla(48,70%,60%,.45); }
body.theme-dark .ec-btn-quitar:hover { background: hsla(48,100%,60%,.16); }
body.theme-dark .ec-estado { color: #c2c6dc; }
body.theme-dark .ec-desc { color: #c2c6dc; }
body.theme-dark .ec-vacio { background: #171e49; border: 1px dashed #414561; }
body.theme-dark .ec-vacio-icono { color: #9aa3c7; background: #222a5c; }
body.theme-dark .ec-vacio-titulo { color: #ebeefd; }
body.theme-dark .ec-check { color: #c2c6dc; }
body.theme-dark .ec-fila { background: #171e49; border: 1px solid #414561; }
body.theme-dark .ec-fila:hover { border-color: #414561; }
body.theme-dark .ec-fila-marcada { border-color: hsla(199,70%,60%,.45); background: hsla(206,100%,60%,.16); }
body.theme-dark .ec-avatar { color: hsl(201,75%,74%); background: hsla(204,94%,60%,.16); }
body.theme-dark .ec-nombre { color: #ebeefd; }
body.theme-dark .ec-meta { color: #c2c6dc; }
body.theme-dark .ec-inst-nombre { color: #ebeefd; }
body.theme-dark .ec-pag-texto { color: #c2c6dc; }
body.theme-dark .ec-pag { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .ec-pag:hover:not(:disabled) { background: #222a5c; }
body.theme-dark .ec-aviso { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); }
/* ==== fin modo oscuro ==== */
</style>
