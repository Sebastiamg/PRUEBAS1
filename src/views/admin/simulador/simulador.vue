<template>
<div v-if="usuario.id_group == '1'" class="sm">
    <encabezado-curso titulo="Simuladores" subtitulo="Simuladores por asignatura y unidad, con enlace externo o HTML propio." icono="MonitorIcon" color="violeta" :con-regresar="false">
        <button type="button" class="sm-btn sm-btn-sec" :disabled="cargando" @click="getSimuladores()"><feather-icon icon="RefreshCwIcon" svgClasses="w-4 h-4" /> Recargar</button>
        <button type="button" class="sm-btn sm-btn-pri" @click="abrirModalCrear()"><feather-icon icon="PlusIcon" svgClasses="w-4 h-4" /> Crear simulador</button>
    </encabezado-curso>

    <!-- Barra: estado, buscador -->
    <div class="sm-barra">
        <div class="sm-chips" role="group" aria-label="Filtrar por estado">
            <button type="button" class="sm-chip" :class="{ 'sm-chip-verde': filtroEstado === '1' }" :aria-pressed="String(filtroEstado === '1')" @click="filtroEstado = '1'">Activos <span class="sm-chip-n">{{ contadores.activos }}</span></button>
            <button type="button" class="sm-chip" :class="{ 'sm-chip-rojo': filtroEstado === '0' }" :aria-pressed="String(filtroEstado === '0')" @click="filtroEstado = '0'">Inactivos <span class="sm-chip-n">{{ contadores.inactivos }}</span></button>
            <button type="button" class="sm-chip" :class="{ 'sm-chip-azul': filtroEstado === '' }" :aria-pressed="String(filtroEstado === '')" @click="filtroEstado = ''">Todos <span class="sm-chip-n">{{ simuladores.length }}</span></button>
        </div>
        <div class="sm-buscar">
            <feather-icon icon="SearchIcon" svgClasses="w-4 h-4" class="sm-buscar-icono" />
            <input v-model="busqueda" type="search" class="sm-buscar-input" placeholder="Buscar por asignatura o nombre…" aria-label="Buscar simulador">
        </div>
    </div>

    <p v-if="cargando && !simuladores.length" class="sm-aviso">Cargando simuladores…</p>
    <div v-else-if="!simuladores.length" class="sm-vacio">
        <span class="sm-vacio-icono"><feather-icon icon="MonitorIcon" svgClasses="w-6 h-6" /></span>
        <p class="sm-vacio-titulo">Todavía no hay simuladores</p>
        <p class="sm-desc">Crea el primero con un enlace externo, subiendo un archivo HTML o pegando su código.</p>
        <button type="button" class="sm-btn sm-btn-pri" @click="abrirModalCrear()"><feather-icon icon="PlusIcon" svgClasses="w-4 h-4" /> Crear simulador</button>
    </div>
    <p v-else-if="!filtrados.length" class="sm-aviso">Ningún simulador coincide con la búsqueda.</p>

    <ul v-else class="sm-lista">
        <li v-for="s in visibles" :key="s.simulador_id + '-' + (s.idlibro || '')" class="sm-tarjeta" :class="{ 'sm-tarjeta-inactiva': s.estado != '1' }">
            <div class="sm-cab">
                <span class="sm-tipo" :class="'sm-tipo-' + tipoDe(s)"><feather-icon :icon="ICONO_TIPO[tipoDe(s)]" svgClasses="w-3 h-3" /> {{ ROTULO_TIPO[tipoDe(s)] }}</span>
                <span class="sm-estado" :class="s.estado == '1' ? 'sm-estado-ok' : 'sm-estado-off'">{{ s.estado == '1' ? 'Activo' : 'Inactivo' }}</span>
            </div>
            <p class="sm-asignatura">{{ s.nombreasignatura || 'Sin asignatura' }}</p>
            <h3 class="sm-nombre">{{ s.nombre }}</h3>
            <p class="sm-descripcion">{{ s.descripcion }}</p>
            <div class="sm-unidades">
                <template v-if="unidadesDe(s).length">
                    <span v-for="(u, i) in unidadesDe(s).slice(0, 3)" :key="i" class="sm-unidad" :title="u">{{ u }}</span>
                    <span v-if="unidadesDe(s).length > 3" class="sm-unidad sm-unidad-mas" :title="unidadesDe(s).slice(3).join(' · ')">+{{ unidadesDe(s).length - 3 }}</span>
                </template>
                <span v-else class="sm-unidad sm-unidad-ninguna">Sin unidades</span>
            </div>
            <div class="sm-acciones">
                <button type="button" class="sm-btn sm-btn-pri sm-btn-peq" @click="abrirSimulador(s)"><feather-icon icon="PlayIcon" svgClasses="w-4 h-4" /> Abrir</button>
                <a v-if="tieneTutorial(s)" :href="s.link_tutorial" target="_blank" rel="noopener noreferrer" class="sm-btn sm-btn-sec sm-btn-peq"><feather-icon icon="VideoIcon" svgClasses="w-4 h-4" /> Tutorial</a>
                <span class="sm-espacio"></span>
                <button type="button" class="sm-btn sm-btn-sec sm-btn-peq sm-tono-ambar" @click="abrirModalEditar(s)"><feather-icon icon="EditIcon" svgClasses="w-4 h-4" /> Editar</button>
                <button v-if="s.estado == '1'" type="button" class="sm-btn sm-btn-sec sm-btn-peq sm-tono-peligro" @click="pedirCambioEstado(s, 0)"><feather-icon icon="SlashIcon" svgClasses="w-4 h-4" /> Desactivar</button>
                <button v-else type="button" class="sm-btn sm-btn-sec sm-btn-peq sm-tono-ok" @click="pedirCambioEstado(s, 1)"><feather-icon icon="CheckCircleIcon" svgClasses="w-4 h-4" /> Activar</button>
            </div>
        </li>
    </ul>

    <!-- Paginación -->
    <div v-if="totalPaginas > 1" class="sm-paginas">
        <button type="button" class="sm-pag" :disabled="pagina === 1" aria-label="Página anterior" @click="pagina--"><feather-icon icon="ChevronLeftIcon" svgClasses="w-4 h-4" /></button>
        <button v-for="p in totalPaginas" :key="p" type="button" class="sm-pag" :class="{ 'sm-pag-activa': p === pagina }" @click="pagina = p">{{ p }}</button>
        <button type="button" class="sm-pag" :disabled="pagina === totalPaginas" aria-label="Página siguiente" @click="pagina++"><feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" /></button>
    </div>

    <!-- ============ Modal crear / editar ============ -->
    <div v-if="modalForm" class="sm-modal-fondo">
        <div class="sm-modal" role="dialog" aria-modal="true" aria-labelledby="sm-form-titulo">
            <div class="sm-modal-cab">
                <h3 id="sm-form-titulo" class="sm-modal-titulo">{{ editando ? 'Editar simulador' : 'Crear simulador' }}</h3>
                <button type="button" class="sm-modal-x" aria-label="Cerrar" @click="cerrarModal()"><feather-icon icon="XIcon" svgClasses="w-5 h-5" /></button>
            </div>
            <div class="sm-modal-cuerpo">
                <div class="sm-campos">
                    <div class="sm-campo sm-campo-completo">
                        <label class="sm-label">Asignatura</label>
                        <v-select :options="asignaturas" label="nombreasignatura" class="w-full" v-model="form.asignatura" placeholder="Elige la asignatura" />
                    </div>
                    <div v-if="unidades.length" class="sm-campo sm-campo-completo">
                        <label class="sm-label">Unidades <span class="sm-opcional">(opcional)</span></label>
                        <v-select :options="unidades" :reduce="u => u.id_unidad_libro" label="label" class="w-full" v-model="form.unidades_ids" multiple placeholder="Elige las unidades" />
                    </div>
                    <div class="sm-campo sm-campo-completo">
                        <label class="sm-label" for="sm-nombre">Nombre del simulador</label>
                        <input id="sm-nombre" v-model="form.nombre" class="sm-input" type="text" maxlength="200" autocomplete="off">
                    </div>
                    <div class="sm-campo sm-campo-completo">
                        <label class="sm-label" for="sm-descripcion">Descripción</label>
                        <textarea id="sm-descripcion" v-model="form.descripcion" class="sm-input sm-textarea" rows="3" maxlength="300"></textarea>
                        <span class="sm-contador">{{ form.descripcion.length }}/300</span>
                    </div>

                    <!-- Origen del simulador -->
                    <div class="sm-campo sm-campo-completo">
                        <label class="sm-label">¿De dónde sale el simulador?</label>
                        <div class="sm-origenes" role="radiogroup" aria-label="Origen del simulador">
                            <button v-for="o in ORIGENES" :key="o.id" type="button" role="radio" :aria-checked="String(origen === o.id)" class="sm-origen" :class="{ 'sm-origen-activo': origen === o.id }" @click="origen = o.id">
                                <feather-icon :icon="o.icono" svgClasses="w-5 h-5" />
                                <span class="sm-origen-t">{{ o.titulo }}</span>
                                <span class="sm-origen-d">{{ o.detalle }}</span>
                            </button>
                        </div>
                    </div>

                    <!-- Enlace externo -->
                    <div v-if="origen === 'externa'" class="sm-campo sm-campo-completo">
                        <label class="sm-label" for="sm-link">Enlace del simulador</label>
                        <input id="sm-link" v-model="form.link" class="sm-input" type="url" maxlength="200" placeholder="https://…" autocomplete="off">
                    </div>

                    <!-- Ruta Prolipa (archivo ya subido al servidor) -->
                    <div v-else-if="origen === 'ruta'" class="sm-campo sm-campo-completo">
                        <label class="sm-label" for="sm-ruta">Ruta del archivo</label>
                        <input id="sm-ruta" v-model="form.link" class="sm-input" type="text" maxlength="200" placeholder="archivo.pdf o carpeta/archivo.html" autocomplete="off">
                        <span class="sm-ayuda">Para archivos que ya están en el servidor de Prolipa. Ejemplo: archivo.pdf o carpeta/archivo.html</span>
                    </div>

                    <!-- Subir archivo HTML -->
                    <div v-else-if="origen === 'archivo'" class="sm-campo sm-campo-completo">
                        <label class="sm-label">Archivo HTML</label>
                        <label class="sm-zona" :class="{ 'sm-zona-arrastre': arrastrando, 'sm-zona-lleno': archivo }" @dragover.prevent="arrastrando = true" @dragleave.prevent="arrastrando = false" @drop.prevent="soltarArchivo">
                            <input ref="inputArchivo" class="sm-zona-input" type="file" accept=".html,.htm,text/html" @change="elegirArchivo">
                            <feather-icon :icon="archivo ? 'FileTextIcon' : 'UploadCloudIcon'" svgClasses="w-6 h-6" />
                            <template v-if="archivo">
                                <span class="sm-zona-t">{{ archivo.name }}</span>
                                <span class="sm-zona-d">{{ tamanoLegible(archivo.size) }} · clic o arrastra otro para cambiarlo</span>
                            </template>
                            <template v-else>
                                <span class="sm-zona-t">Arrastra el archivo aquí o haz clic para elegirlo</span>
                                <span class="sm-zona-d">.html o .htm, hasta {{ LIMITE_MB }} MB. Debe ser un solo archivo (con el CSS y el JavaScript dentro).</span>
                            </template>
                        </label>
                        <p v-if="!archivo && htmlGuardado" class="sm-ayuda">Ahora usa el archivo guardado <code>{{ form.linkOriginal }}</code>. Si eliges otro, lo reemplaza.</p>
                    </div>

                    <!-- Pegar código -->
                    <div v-else class="sm-campo sm-campo-completo">
                        <div class="sm-fila-label">
                            <label class="sm-label" for="sm-codigo">Código HTML</label>
                            <span v-if="cargandoCodigo" class="sm-ayuda">Cargando el código guardado…</span>
                        </div>
                        <textarea id="sm-codigo" v-model="codigo" class="sm-input sm-codigo" rows="12" spellcheck="false" placeholder="Pega aquí el código del simulador: puede ser un documento completo o solo el contenido (por ejemplo un <div> con su <style> y <script>)."></textarea>
                        <span class="sm-ayuda">Si pegas solo un fragmento, el sistema lo envuelve en una página HTML completa al guardar.</span>
                    </div>

                    <!-- Vista previa (archivo o código) -->
                    <div v-if="origen === 'archivo' || origen === 'codigo'" class="sm-campo sm-campo-completo">
                        <button type="button" class="sm-btn sm-btn-sec sm-btn-peq sm-btn-inicio" :disabled="!htmlParaVista" @click="vistaPrevia = !vistaPrevia">
                            <feather-icon :icon="vistaPrevia ? 'EyeOffIcon' : 'EyeIcon'" svgClasses="w-4 h-4" /> {{ vistaPrevia ? 'Ocultar vista previa' : 'Ver vista previa' }}
                        </button>
                        <iframe v-if="vistaPrevia && htmlParaVista" class="sm-vista" title="Vista previa del simulador" sandbox="allow-scripts allow-forms allow-modals allow-popups" :srcdoc="htmlParaVista"></iframe>
                    </div>

                    <div class="sm-campo sm-campo-completo">
                        <label class="sm-label" for="sm-tutorial">Tutorial <span class="sm-opcional">(opcional, enlace externo como YouTube)</span></label>
                        <input id="sm-tutorial" v-model="form.link_tutorial" class="sm-input" type="url" maxlength="200" placeholder="https://youtube.com/…" autocomplete="off">
                    </div>
                </div>
                <div class="sm-pie">
                    <button type="button" class="sm-btn sm-btn-sec" :disabled="guardando" @click="cerrarModal()">Cancelar</button>
                    <button type="button" class="sm-btn sm-btn-pri" :disabled="guardando" @click="guardarSimulador()">{{ guardando ? 'Guardando…' : (editando ? 'Actualizar' : 'Guardar') }}</button>
                </div>
            </div>
        </div>
    </div>

    <!-- ============ Confirmar activar / desactivar ============ -->
    <div v-if="confirmacion" class="sm-modal-fondo sm-modal-fondo-alto">
        <div class="sm-modal sm-modal-confirma" role="alertdialog" aria-modal="true" aria-labelledby="sm-confirma-titulo">
            <div class="sm-modal-cab"><h3 id="sm-confirma-titulo" class="sm-modal-titulo">{{ confirmacion.estado == 1 ? 'Activar simulador' : 'Desactivar simulador' }}</h3></div>
            <div class="sm-modal-cuerpo">
                <p class="sm-confirma-texto">¿{{ confirmacion.estado == 1 ? 'Activar' : 'Desactivar' }} «{{ confirmacion.nombre }}»? {{ confirmacion.estado == 1 ? 'Volverá a verse para docentes y estudiantes.' : 'Dejará de verse para docentes y estudiantes.' }}</p>
                <div class="sm-pie">
                    <button type="button" class="sm-btn sm-btn-sec" @click="confirmacion = null">Cancelar</button>
                    <button type="button" class="sm-btn" :class="confirmacion.estado == 1 ? 'sm-btn-ok' : 'sm-btn-peligro-solido'" @click="cambiarEstado()">{{ confirmacion.estado == 1 ? 'Sí, activar' : 'Sí, desactivar' }}</button>
                </div>
            </div>
        </div>
    </div>
</div>
</template>

<script>
import vSelect from 'vue-select'
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'

const LIMITE_MB = 5
const DOMINIO_PROLIPA = 'data.prolipadigital.com.ec'
// Los HTML que genera la plataforma (archivo o código pegado) se guardan así: ver SimuladoresArchivosController (files)
const HTML_PROPIO = /^sim_[a-f0-9]{16}\.html$/
const quitarTildes = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export default {
    components: { 'v-select': vSelect, EncabezadoCurso },
    data() {
        return {
            LIMITE_MB,
            ORIGENES: [
                { id: 'externa', titulo: 'Enlace externo', detalle: 'Una página en internet', icono: 'LinkIcon' },
                { id: 'archivo', titulo: 'Subir HTML', detalle: 'Un archivo .html', icono: 'UploadCloudIcon' },
                { id: 'codigo', titulo: 'Pegar código', detalle: 'Se genera el HTML', icono: 'CodeIcon' },
                { id: 'ruta', titulo: 'Ruta Prolipa', detalle: 'Archivo ya en el servidor', icono: 'FolderIcon' },
            ],
            ROTULO_TIPO: { externa: 'Enlace externo', html: 'HTML propio', ruta: 'Ruta Prolipa' },
            ICONO_TIPO: { externa: 'LinkIcon', html: 'CodeIcon', ruta: 'FolderIcon' },
            usuario: {},
            simuladores: [],
            asignaturas: [],
            unidades: [],
            cargando: false,
            busqueda: '',
            filtroEstado: '1',
            pagina: 1,
            porPagina: 12,

            modalForm: false,
            editando: false,
            guardando: false,
            form: this.formVacio(),
            origen: 'externa',
            archivo: null,
            arrastrando: false,
            textoArchivo: '',
            codigo: '',
            codigoOriginal: '',
            cargandoCodigo: false,
            vistaPrevia: false,
            confirmacion: null,
            pedidoUnidades: 0,
        }
    },
    computed: {
        contadores() {
            const activos = this.simuladores.filter((s) => s.estado == '1').length
            return { activos, inactivos: this.simuladores.length - activos }
        },
        filtrados() {
            const q = quitarTildes(this.busqueda.trim())
            return this.simuladores.filter((s) =>
                (this.filtroEstado === '' || (this.filtroEstado === '1') === (s.estado == '1')) &&
                (!q || quitarTildes(s.nombreasignatura + ' ' + s.nombre + ' ' + s.descripcion).includes(q)))
        },
        totalPaginas() { return Math.max(1, Math.ceil(this.filtrados.length / this.porPagina)) },
        visibles() { return this.filtrados.slice((this.pagina - 1) * this.porPagina, this.pagina * this.porPagina) },
        // El simulador que se está editando ya es un HTML guardado por la plataforma
        htmlGuardado() { return HTML_PROPIO.test(this.form.linkOriginal || '') },
        htmlParaVista() { return this.origen === 'archivo' ? this.textoArchivo : (this.origen === 'codigo' ? this.codigo : '') },
    },
    watch: {
        busqueda() { this.pagina = 1 },
        filtroEstado() { this.pagina = 1 },
        totalPaginas(n) { if (this.pagina > n) this.pagina = n },
        'form.asignatura'(a) { this.getUnidades(a && a.idlibro, true) },
        origen(o) {
            this.vistaPrevia = false
            // Al pasar de un HTML guardado a un enlace o ruta, no se deja el nombre del archivo como si fuera un link
            if ((o === 'externa' || o === 'ruta') && this.htmlGuardado && this.form.link === this.form.linkOriginal) this.form.link = ''
        },
    },
    created() {
        this.usuario = JSON.parse(localStorage.getItem('usuario')) || {}
        if (this.usuario.id_group == '1') this.getSimuladores()
    },
    methods: {
        formVacio() {
            return { simulador_id: null, asignatura: null, nombre: '', descripcion: '', link: '', linkOriginal: '', link_tutorial: '', unidades_ids: [] }
        },
        notificar(text, color = 'primary', time = 4000) {
            this.$vs.notify({ text, color, time, iconPack: 'feather', icon: color === 'success' ? 'icon-check' : 'icon-alert-triangle' })
        },
        tamanoLegible(b) { return b < 1048576 ? Math.max(1, Math.round(b / 1024)) + ' KB' : (b / 1048576).toFixed(1) + ' MB' },

        // ---------- Datos ----------
        getSimuladores() {
            this.cargando = true
            return this.$http.get(this.$server_url + 'simulador')
                .then((res) => {
                    this.simuladores = res.data.simulador || []
                    this.asignaturas = res.data.asignaturas || []
                })
                .catch(() => this.notificar('No se pudieron cargar los simuladores.', 'danger'))
                .finally(() => { this.cargando = false })
        },
        getUnidades(idlibro, limpiar) {
            const mio = ++this.pedidoUnidades
            if (limpiar) this.form.unidades_ids = []
            this.unidades = []
            if (!idlibro) return Promise.resolve()
            return this.$http.get(this.$server_url + 'unidadesX_Libro/' + idlibro)
                .then((res) => {
                    if (mio !== this.pedidoUnidades) return
                    this.unidades = (res.data || []).map((u) => ({ id_unidad_libro: u.id_unidad_libro, label: u.unidad + ' - ' + u.nombre_unidad }))
                })
                .catch(() => { if (mio === this.pedidoUnidades) this.unidades = [] })
        },

        // ---------- Tarjetas ----------
        tipoDe(s) {
            if (s.tipo_ruta != 2) return 'externa'
            return HTML_PROPIO.test(s.link || '') ? 'html' : 'ruta'
        },
        unidadesDe(s) { return s.unidades_ids && s.unidades_ids !== 'null' && Array.isArray(s.unidades_nombres) ? s.unidades_nombres : [] },
        tieneTutorial(s) { return s.link_tutorial && s.link_tutorial !== 'null' && s.link_tutorial !== '' },
        abrirSimulador(s) {
            if (s.tipo_ruta == 2) {
                // Ruta Prolipa / HTML propio: se abre en la página embebida, como siempre
                localStorage.setItem('simulador_url', s.link)
                localStorage.setItem('simulador_nombre', s.nombre || '')
                localStorage.setItem('simulador_asignatura', s.nombreasignatura || '')
                localStorage.setItem('simulador_tutorial', this.tieneTutorial(s) ? s.link_tutorial : '')
                window.open('/admin/simulador/ruta', '_blank')
            } else {
                window.open(s.link, '_blank', 'noopener')
            }
        },

        // ---------- Activar / desactivar ----------
        pedirCambioEstado(s, estado) { this.confirmacion = { id: s.simulador_id, nombre: s.nombre, estado } },
        cambiarEstado() {
            const c = this.confirmacion
            this.confirmacion = null
            this.$http.get(this.$server_url + 'simulador?cambiarEstado=yes&simulador_id=' + c.id + '&estado=' + c.estado)
                .then(() => { this.notificar('Estado cambiado con éxito.', 'success'); return this.getSimuladores() })
                .catch(() => this.notificar('No se pudo cambiar el estado.', 'danger'))
        },

        // ---------- Crear / editar ----------
        reiniciarOrigen() {
            this.archivo = null; this.textoArchivo = ''; this.codigo = ''; this.codigoOriginal = ''
            this.vistaPrevia = false; this.arrastrando = false; this.cargandoCodigo = false
        },
        abrirModalCrear() {
            this.form = this.formVacio()
            this.editando = false
            this.origen = 'externa'
            this.unidades = []
            this.reiniciarOrigen()
            this.modalForm = true
        },
        abrirModalEditar(s) {
            this.reiniciarOrigen()
            this.editando = true
            const tipo = this.tipoDe(s)
            this.origen = tipo === 'externa' ? 'externa' : (tipo === 'html' ? 'codigo' : 'ruta')
            this.form = {
                simulador_id: s.simulador_id,
                asignatura: { idasignatura: s.asignatura_id, nombreasignatura: s.nombreasignatura, idlibro: s.idlibro },
                nombre: s.nombre || '', descripcion: s.descripcion || '',
                link: s.link || '', linkOriginal: s.link || '',
                link_tutorial: this.tieneTutorial(s) ? s.link_tutorial : '',
                unidades_ids: [],
            }
            this.modalForm = true
            // El watch de asignatura vacía las unidades: se cargan después y se vuelven a marcar
            const ids = s.unidades_ids && s.unidades_ids !== 'null' ? String(s.unidades_ids).split(',').map((x) => parseInt(x)).filter((x) => !isNaN(x)) : []
            this.$nextTick(() => this.getUnidades(s.idlibro).then(() => { this.form.unidades_ids = ids }))
            if (tipo === 'html') this.cargarCodigoGuardado(s.link)
        },
        cerrarModal() { if (!this.guardando) this.modalForm = false },

        // ---------- Archivo y código ----------
        elegirArchivo(e) { this.tomarArchivo(e.target.files && e.target.files[0]); e.target.value = '' },
        soltarArchivo(e) { this.arrastrando = false; this.tomarArchivo(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) },
        tomarArchivo(f) {
            if (!f) return
            if (!/\.html?$/i.test(f.name)) return this.notificar('Solo se aceptan archivos .html o .htm.', 'warning')
            if (f.size > LIMITE_MB * 1048576) return this.notificar('El archivo pesa más de ' + LIMITE_MB + ' MB.', 'warning')
            if (!f.size) return this.notificar('El archivo está vacío.', 'warning')
            this.archivo = f
            this.vistaPrevia = false
            const lector = new FileReader()
            lector.onload = () => { if (this.archivo === f) this.textoArchivo = String(lector.result || '') }
            lector.readAsText(f)
        },
        // Pide al servidor de archivos el código de un HTML que se generó aquí, para poder editarlo
        cargarCodigoGuardado(link) {
            this.cargandoCodigo = true
            return this.tokenSubida()
                .then((token) => this.$http.get(this.$data_url + 'api/simuladores/html', { params: { link }, headers: { 'X-Upload-Token': token } }))
                .then((res) => { this.codigo = res.data.codigo || ''; this.codigoOriginal = this.codigo })
                .catch(() => {
                    // Sin el código no se puede editar aquí: queda la opción de reemplazarlo
                    this.origen = 'archivo'
                    this.notificar('No se pudo cargar el código guardado. Puedes reemplazarlo subiendo un archivo o pegando uno nuevo.', 'warning', 6000)
                })
                .finally(() => { this.cargandoCodigo = false })
        },
        tokenSubida() {
            return this.$http.get(this.$server_url + 'tokenSubida').then((r) => r.data.token)
        },
        // Sube el archivo o el código y devuelve el nombre con el que quedó guardado
        subirHtml() {
            const fd = new FormData()
            if (this.origen === 'archivo') fd.append('archivo', this.archivo)
            else fd.append('codigo', this.codigo)
            if (HTML_PROPIO.test(this.form.linkOriginal || '')) fd.append('anterior', this.form.linkOriginal)
            return this.tokenSubida()
                .then((token) => this.$http.post(this.$data_url + 'api/simuladores/html', fd, { headers: { 'X-Upload-Token': token } }))
                .then((res) => {
                    if (!res.data || String(res.data.status) !== '1') throw new Error((res.data && res.data.message) || 'No se pudo guardar el HTML.')
                    return res.data.link
                })
        },

        // ---------- Guardar ----------
        validar() {
            const f = this.form
            const aviso = (m) => { this.notificar(m, 'warning', 5000); return false }
            if (!f.asignatura || !f.asignatura.idasignatura) return aviso('Elige la asignatura.')
            if (f.nombre.trim().length < 4) return aviso('El nombre debe tener mínimo 4 caracteres.')
            if (f.nombre.length > 200) return aviso('El nombre debe tener máximo 200 caracteres.')
            if (f.descripcion.trim().length < 4) return aviso('La descripción debe tener mínimo 4 caracteres.')
            if (f.descripcion.length > 300) return aviso('La descripción debe tener máximo 300 caracteres.')
            if (f.link_tutorial && f.link_tutorial.length > 200) return aviso('El link del tutorial debe tener máximo 200 caracteres.')
            if (f.link_tutorial && f.link_tutorial.includes(DOMINIO_PROLIPA)) { this.notificar('El tutorial no puede usar URLs de ' + DOMINIO_PROLIPA + '. Usa un enlace externo como YouTube.', 'danger', 6000); return false }
            if (this.origen === 'externa' || this.origen === 'ruta') {
                const link = f.link.trim()
                if (link.length < 8) return aviso('El link debe tener mínimo 8 caracteres.')
                if (link.length > 200) return aviso('El link debe tener máximo 200 caracteres.')
                if (this.origen === 'externa' && link.includes(DOMINIO_PROLIPA)) { this.notificar('Para enlace externo no puedes usar URLs de ' + DOMINIO_PROLIPA + '. Usa Ruta Prolipa, sube el HTML u otra URL externa.', 'danger', 6000); return false }
            } else if (this.origen === 'archivo') {
                if (!this.archivo && !this.htmlGuardado) return aviso('Elige el archivo HTML.')
            } else if (!this.codigo.trim()) {
                return aviso('Pega el código HTML del simulador.')
            }
            return true
        },
        async guardarSimulador() {
            if (this.guardando || !this.validar()) return
            this.guardando = true
            try {
                const f = this.form
                let link = f.link.trim()
                let tipoRuta = this.origen === 'externa' ? '1' : '2'
                if (this.origen === 'archivo' || this.origen === 'codigo') {
                    const sinCambios = this.origen === 'codigo' ? (this.htmlGuardado && this.codigo === this.codigoOriginal) : (!this.archivo && this.htmlGuardado)
                    link = sinCambios ? f.linkOriginal : await this.subirHtml()
                    tipoRuta = '2'
                }
                const fd = new FormData()
                if (this.editando) fd.append('simulador_id', f.simulador_id)
                fd.append('asignatura_id', f.asignatura.idasignatura)
                fd.append('nombre', f.nombre.trim())
                fd.append('descripcion', f.descripcion.trim())
                fd.append('link', link)
                fd.append('link_tutorial', (f.link_tutorial || '').trim())
                fd.append('tipo_ruta', tipoRuta)
                ;(f.unidades_ids || []).forEach((id, i) => fd.append('unidades_ids[' + i + ']', id))
                const res = await this.$http.post(this.$server_url + 'simulador', fd)
                this.notificar(typeof res.data === 'string' && res.data ? res.data : 'Se guardó correctamente.', 'success')
                this.modalForm = false
                this.getSimuladores()
            } catch (e) {
                const d = e && e.response && e.response.data
                this.notificar((d && d.message) || e.message || 'No se pudo guardar el simulador.', 'danger', 6000)
            } finally {
                this.guardando = false
            }
        },
    },
}
</script>

<style scoped>
.sm { max-width: 1200px; }
.sm-desc { margin: 2px 0 0; font-size: 0.875rem; color: #64748b; }
.sm-aviso { padding: 24px; text-align: center; font-size: 0.875rem; color: #64748b; }

/* Botones */
.sm-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 40px; padding: 0 16px; font-family: inherit; font-size: 0.875rem; font-weight: 500; white-space: nowrap; text-decoration: none; border: 1px solid transparent; border-radius: 10px; cursor: pointer; transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease; }
.sm-btn:disabled { opacity: 0.55; cursor: not-allowed; }
.sm-btn-peq { height: 34px; padding: 0 12px; font-size: 0.82rem; }
.sm-btn-inicio { align-self: flex-start; }
.sm-btn-pri { color: #fff; background: #0284c7; }
.sm-btn-pri:hover:not(:disabled) { background: #0369a1; }
.sm-btn-sec { color: #334155; background: #fff; border-color: #cbd5e1; }
.sm-btn-sec:hover:not(:disabled) { color: #0369a1; background: #f0f9ff; border-color: #bae6fd; }
.sm-btn-ok { color: #fff; background: #059669; }
.sm-btn-ok:hover { background: #047857; }
.sm-btn-peligro-solido { color: #fff; background: #dc2626; }
.sm-btn-peligro-solido:hover { background: #b91c1c; }

/* Barra */
.sm-barra { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; margin-bottom: 18px; padding: 12px 14px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.sm-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.sm-chip { display: inline-flex; align-items: center; gap: 6px; padding: 6px 14px; font-family: inherit; font-size: 0.82rem; font-weight: 600; color: #64748b; background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 999px; cursor: pointer; transition: all 0.15s ease; }
.sm-chip:hover { border-color: #cbd5e1; }
.sm-chip-n { padding: 1px 7px; font-size: 0.72rem; background: rgba(15, 23, 42, 0.06); border-radius: 999px; }
.sm-chip-verde { color: #047857; background: #ecfdf5; border-color: #34d399; }
.sm-chip-rojo { color: #b91c1c; background: #fef2f2; border-color: #f87171; }
.sm-chip-azul { color: #0369a1; background: #f0f9ff; border-color: #38bdf8; }
.sm-buscar { position: relative; flex: 1; min-width: 12rem; max-width: 22rem; }
.sm-buscar .sm-buscar-icono { position: absolute !important; left: 12px; top: 50%; transform: translateY(-50%); display: flex; color: #94a3b8; pointer-events: none; }
.sm-buscar-input { width: 100%; height: 40px; padding: 9px 12px 9px 34px; font-family: inherit; font-size: 0.9rem; color: #0f172a; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; outline: none; }
.sm-buscar-input:focus { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }

/* Vacío */
.sm-vacio { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 36px 16px; text-align: center; background: #fff; border: 1px dashed #cbd5e1; border-radius: 16px; }
.sm-vacio-icono { display: grid; place-items: center; width: 48px; height: 48px; color: #7c3aed; background: #f5f3ff; border-radius: 999px; }
.sm-vacio-titulo { margin: 0; font-weight: 600; color: #334155; }

/* Tarjetas */
.sm-lista { display: grid; grid-template-columns: repeat(auto-fill, minmax(310px, 1fr)); gap: 14px; margin: 0; padding: 0; list-style: none; }
.sm-tarjeta { display: flex; flex-direction: column; padding: 16px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.sm-tarjeta-inactiva { background: #f8fafc; }
.sm-tarjeta-inactiva .sm-nombre, .sm-tarjeta-inactiva .sm-descripcion { opacity: 0.7; }
.sm-cab { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
.sm-tipo { display: inline-flex; align-items: center; gap: 4px; padding: 3px 10px; font-size: 0.72rem; font-weight: 600; border-radius: 999px; }
.sm-tipo-externa { color: #0369a1; background: #f0f9ff; }
.sm-tipo-html { color: #6d28d9; background: #f5f3ff; }
.sm-tipo-ruta { color: #b45309; background: #fffbeb; }
.sm-estado { padding: 3px 10px; font-size: 0.72rem; font-weight: 600; border-radius: 999px; }
.sm-estado-ok { color: #047857; background: #ecfdf5; }
.sm-estado-off { color: #b91c1c; background: #fef2f2; }
.sm-asignatura { margin: 0; font-size: 0.78rem; font-weight: 600; letter-spacing: 0.02em; color: #0369a1; }
.sm-nombre { margin: 2px 0 0; font-size: 1.05rem; font-weight: 600; color: #0f172a; }
.sm-descripcion { margin: 4px 0 0; font-size: 0.85rem; line-height: 1.45; color: #64748b; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.sm-unidades { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; margin-bottom: 14px; }
.sm-unidad { max-width: 100%; padding: 2px 9px; font-size: 0.72rem; font-weight: 500; color: #1d4ed8; background: #eff6ff; border-radius: 6px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sm-unidad-mas { color: #475569; background: #f1f5f9; cursor: help; }
.sm-unidad-ninguna { color: #64748b; background: #f1f5f9; }
.sm-acciones { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: auto; padding-top: 14px; border-top: 1px solid #f1f5f9; }
.sm-espacio { flex: 1; }
.sm-btn.sm-tono-ambar { color: #b45309; }
.sm-btn.sm-tono-ambar:hover:not(:disabled) { background: #fffbeb; border-color: #fde68a; color: #b45309; }
.sm-btn.sm-tono-peligro { color: #dc2626; }
.sm-btn.sm-tono-peligro:hover:not(:disabled) { background: #fef2f2; border-color: #fecaca; color: #dc2626; }
.sm-btn.sm-tono-ok { color: #059669; }
.sm-btn.sm-tono-ok:hover:not(:disabled) { background: #ecfdf5; border-color: #a7f3d0; color: #059669; }

/* Paginación */
.sm-paginas { display: flex; justify-content: center; gap: 6px; margin-top: 20px; }
.sm-pag { display: grid; place-items: center; min-width: 34px; height: 34px; padding: 0 8px; font-family: inherit; font-size: 0.85rem; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 9px; cursor: pointer; }
.sm-pag:hover:not(:disabled) { color: #0369a1; border-color: #bae6fd; }
.sm-pag:disabled { opacity: 0.45; cursor: not-allowed; }
.sm-pag-activa { color: #fff; background: #0284c7; border-color: #0284c7; }
.sm-pag-activa:hover:not(:disabled) { color: #fff; }

/* Modales */
.sm-modal-fondo { position: fixed; inset: 0; z-index: 60000; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(15, 23, 42, 0.5); }
.sm-modal-fondo-alto { z-index: 60100; }
.sm-modal { display: flex; flex-direction: column; width: 100%; max-width: 720px; max-height: calc(100vh - 48px); background: #fff; border-radius: 16px; box-shadow: 0 20px 50px rgba(15, 23, 42, 0.25); }
.sm-modal-confirma { max-width: 440px; }
.sm-modal-cab { display: flex; flex-shrink: 0; align-items: center; justify-content: space-between; padding: 18px 24px 8px; }
.sm-modal-titulo { margin: 0; font-size: 1.15rem; font-weight: 600; color: #0f172a; }
.sm-modal-x { display: grid; place-items: center; width: 32px; height: 32px; color: #64748b; background: none; border: 0; border-radius: 8px; cursor: pointer; }
.sm-modal-x:hover { color: #0f172a; background: #f1f5f9; }
.sm-modal-cuerpo { padding: 8px 24px 24px; overflow-y: auto; }
.sm-confirma-texto { margin: 4px 0 18px; font-size: 0.92rem; line-height: 1.5; color: #475569; }
.sm-pie { display: flex; justify-content: flex-end; gap: 10px; margin-top: 18px; }

/* Formulario */
.sm-campos { display: grid; grid-template-columns: 1fr; gap: 16px; }
.sm-campo { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.sm-fila-label { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.sm-label { font-size: 0.8rem; font-weight: 600; color: #475569; }
.sm-opcional { font-weight: 400; color: #94a3b8; }
.sm-input { width: 100%; height: 40px; padding: 9px 12px; font-family: inherit; font-size: 0.9rem; color: #0f172a; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; outline: none; transition: border-color 0.15s ease, box-shadow 0.15s ease; }
.sm-input::placeholder { color: #94a3b8; }
.sm-input:focus { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.sm-textarea { height: auto; min-height: 84px; resize: vertical; }
.sm-codigo { height: auto; min-height: 220px; font-family: Consolas, 'Courier New', monospace; font-size: 0.82rem; line-height: 1.5; white-space: pre; overflow: auto; resize: vertical; tab-size: 2; }
.sm-contador { align-self: flex-end; font-size: 0.75rem; color: #94a3b8; }
.sm-ayuda { font-size: 0.78rem; color: #64748b; }
.sm-ayuda code { padding: 1px 5px; font-size: 0.76rem; background: #f1f5f9; border-radius: 4px; }

/* Origen */
.sm-origenes { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
.sm-origen { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; padding: 10px 12px; font-family: inherit; text-align: left; color: #475569; background: #fff; border: 1.5px solid #e2e8f0; border-radius: 12px; cursor: pointer; transition: all 0.15s ease; }
.sm-origen:hover { border-color: #bae6fd; background: #f8fafc; }
.sm-origen-activo, .sm-origen-activo:hover { color: #0369a1; background: #f0f9ff; border-color: #0284c7; }
.sm-origen-t { margin-top: 4px; font-size: 0.85rem; font-weight: 600; color: #0f172a; }
.sm-origen-d { font-size: 0.72rem; color: #64748b; }

/* Zona de archivo */
.sm-zona { position: relative; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 22px 16px; text-align: center; color: #64748b; background: #f8fafc; border: 2px dashed #cbd5e1; border-radius: 12px; cursor: pointer; transition: all 0.15s ease; }
.sm-zona:hover, .sm-zona-arrastre { color: #0369a1; background: #f0f9ff; border-color: #38bdf8; }
.sm-zona-lleno { color: #047857; background: #ecfdf5; border-color: #6ee7b7; border-style: solid; }
.sm-zona-input { position: absolute; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
.sm-zona-t { font-size: 0.9rem; font-weight: 600; color: #0f172a; word-break: break-all; }
.sm-zona-d { font-size: 0.78rem; }
.sm-vista { width: 100%; height: 340px; margin-top: 8px; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; }

@media (max-width: 640px) {
    .sm-origenes { grid-template-columns: repeat(2, 1fr); }
    .sm-barra { flex-direction: column; align-items: stretch; }
    .sm-buscar { max-width: none; }
    .sm-modal-cuerpo { padding: 8px 16px 20px; }
}
/* ==== modo oscuro (generado) ==== */
body.theme-dark .sm-desc { color: #c2c6dc; }
body.theme-dark .sm-aviso { color: #c2c6dc; }
body.theme-dark .sm-btn-sec { color: #ebeefd; background: #171e49; border-color: #414561; }
body.theme-dark .sm-btn-sec:hover:not(:disabled) { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); border-color: hsla(201,70%,60%,.45); }
body.theme-dark .sm-barra { background: #171e49; border: 1px solid #414561; }
body.theme-dark .sm-chip { color: #c2c6dc; background: #1b2252; border: 1.5px solid #414561; }
body.theme-dark .sm-chip:hover { border-color: #414561; }
body.theme-dark .sm-chip-verde { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); }
body.theme-dark .sm-chip-rojo { color: hsl(0,75%,74%); background: hsla(0,86%,60%,.16); border-color: hsla(0,70%,60%,.45); }
body.theme-dark .sm-chip-azul { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); }
body.theme-dark .sm-buscar .sm-buscar-icono { color: #9aa3c7; }
body.theme-dark .sm-buscar-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .sm-vacio { background: #171e49; border: 1px dashed #414561; }
body.theme-dark .sm-vacio-icono { color: hsl(262,75%,74%); background: hsla(250,100%,60%,.16); }
body.theme-dark .sm-vacio-titulo { color: #ebeefd; }
body.theme-dark .sm-tarjeta { background: #171e49; border: 1px solid #414561; }
body.theme-dark .sm-tarjeta-inactiva { background: #1b2252; }
body.theme-dark .sm-tipo-externa { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); }
body.theme-dark .sm-tipo-html { color: hsl(263,75%,74%); background: hsla(250,100%,60%,.16); }
body.theme-dark .sm-tipo-ruta { color: hsl(26,75%,74%); background: hsla(48,100%,60%,.16); }
body.theme-dark .sm-estado-ok { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); }
body.theme-dark .sm-estado-off { color: hsl(0,75%,74%); background: hsla(0,86%,60%,.16); }
body.theme-dark .sm-asignatura { color: hsl(201,75%,74%); }
body.theme-dark .sm-nombre { color: #ebeefd; }
body.theme-dark .sm-descripcion { color: #c2c6dc; }
body.theme-dark .sm-unidad { color: hsl(224,75%,74%); background: hsla(214,100%,60%,.16); }
body.theme-dark .sm-unidad-mas { color: #c2c6dc; background: #222a5c; }
body.theme-dark .sm-unidad-ninguna { color: #c2c6dc; background: #222a5c; }
body.theme-dark .sm-acciones { border-top: 1px solid #414561; }
body.theme-dark .sm-btn.sm-tono-ambar { color: hsl(26,75%,74%); }
body.theme-dark .sm-btn.sm-tono-ambar:hover:not(:disabled) { background: hsla(48,100%,60%,.16); border-color: hsla(48,70%,60%,.45); color: hsl(26,75%,74%); }
body.theme-dark .sm-btn.sm-tono-peligro { color: hsl(0,75%,74%); }
body.theme-dark .sm-btn.sm-tono-peligro:hover:not(:disabled) { background: hsla(0,86%,60%,.16); border-color: hsla(0,70%,60%,.45); color: hsl(0,75%,74%); }
body.theme-dark .sm-btn.sm-tono-ok { color: hsl(161,75%,74%); }
body.theme-dark .sm-btn.sm-tono-ok:hover:not(:disabled) { background: hsla(152,81%,60%,.16); border-color: hsla(152,70%,60%,.45); color: hsl(161,75%,74%); }
body.theme-dark .sm-pag { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .sm-pag:hover:not(:disabled) { color: hsl(201,75%,74%); border-color: hsla(201,70%,60%,.45); }
body.theme-dark .sm-modal { background: #171e49; }
body.theme-dark .sm-modal-titulo { color: #ebeefd; }
body.theme-dark .sm-modal-x { color: #c2c6dc; }
body.theme-dark .sm-modal-x:hover { color: #ebeefd; background: #222a5c; }
body.theme-dark .sm-confirma-texto { color: #c2c6dc; }
body.theme-dark .sm-label { color: #c2c6dc; }
body.theme-dark .sm-opcional { color: #9aa3c7; }
body.theme-dark .sm-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .sm-input::placeholder { color: #9aa3c7; }
body.theme-dark .sm-contador { color: #9aa3c7; }
body.theme-dark .sm-ayuda { color: #c2c6dc; }
body.theme-dark .sm-ayuda code { background: #222a5c; }
body.theme-dark .sm-origen { color: #c2c6dc; background: #171e49; border: 1.5px solid #414561; }
body.theme-dark .sm-origen:hover { border-color: hsla(201,70%,60%,.45); background: #1b2252; }
body.theme-dark .sm-origen-activo,
body.theme-dark .sm-origen-activo:hover { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); }
body.theme-dark .sm-origen-t { color: #ebeefd; }
body.theme-dark .sm-origen-d { color: #c2c6dc; }
body.theme-dark .sm-zona { color: #c2c6dc; background: #1b2252; border: 2px dashed #414561; }
body.theme-dark .sm-zona:hover,
body.theme-dark .sm-zona-arrastre { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); }
body.theme-dark .sm-zona-lleno { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); }
body.theme-dark .sm-zona-t { color: #ebeefd; }
body.theme-dark .sm-vista { background: #171e49; border: 1px solid #414561; }
/* ==== fin modo oscuro ==== */
</style>
