<template>
    <div class="fi">
        <encabezado-curso
            titulo="Fichas"
            :subtitulo="subtitulo"
            icono="ClipboardIcon"
            color="azul"
            regresar-a="/estudiante/cursos"
        />

        <div v-if="cargando" class="fi-esqueleto" aria-busy="true" aria-label="Cargando fichas">
            <div v-for="n in 3" :key="n" class="fi-esq-tarjeta">
                <span class="fi-esq fi-esq-icono"></span>
                <span class="fi-esq fi-esq-linea"></span>
                <span class="fi-esq fi-esq-linea fi-esq-corta"></span>
            </div>
        </div>

        <vx-card v-else-if="error" role="alert">
            <div class="fi-vacio">
                <feather-icon icon="AlertCircleIcon" svgClasses="w-8 h-8 text-danger" />
                <p class="fi-vacio-titulo">No pudimos cargar tus fichas</p>
                <p class="fi-vacio-texto">Revisa tu conexión e inténtalo de nuevo.</p>
                <vs-button color="primary" type="filled" icon-pack="feather" icon="icon-refresh-cw" @click="f_getFichas">Reintentar</vs-button>
            </div>
        </vx-card>

        <template v-else>
            <template v-if="listaDatos.length">
                <vs-tabs v-model="tabIdx" color="primary">
                    <vs-tab v-for="t in pestanas" :key="t.id" :label="t.nombre + ' (' + t.cantidad + ')'" />
                </vs-tabs>
                <div class="fi-herramientas">
                    <vs-input v-model="busqueda" class="fi-buscar" icon-pack="feather" icon="icon-search" placeholder="Buscar ficha por título…" aria-label="Buscar ficha" />
                    <ToggleVista v-model="vista" clave="fichas" />
                </div>
            </template>

            <vx-card v-if="!filtradas.length">
                <div class="fi-vacio">
                    <feather-icon icon="ClipboardIcon" svgClasses="w-8 h-8" class="fi-vacio-icono" />
                    <p class="fi-vacio-titulo">{{ listaDatos.length ? 'No hay fichas que coincidan' : 'Aún no hay fichas' }}</p>
                    <p class="fi-vacio-texto">{{ listaDatos.length ? 'Prueba con otra palabra o cambia de pestaña.' : 'Cuando tu profesor asigne fichas a tu curso, las verás aquí.' }}</p>
                </div>
            </vx-card>

            <ul v-else :class="vista === 'lista' ? 'fi-lista' : 'fi-grilla'">
                <li v-for="tr in filtradas" :key="tr.id" class="fi-li">
                    <vx-card class="fi-item" :class="{ 'fi-item-fila': vista === 'lista' }">
                        <div class="fi-cuerpo">
                            <vs-avatar color="primary" icon-pack="feather" icon="icon-clipboard" class="fi-icono" />
                            <div class="fi-datos">
                                <p class="fi-unidad">{{ tr.nombreasignatura ? tr.nombreasignatura + ' · ' : '' }}Unidad {{ tr.id_unidad }}</p>
                                <h3 class="fi-titulo">{{ tr.titulo }}</h3>
                                <div class="fi-meta">
                                    <vs-chip :color="tr.tipo == 1 ? 'primary' : 'warning'">{{ tr.tipo == 1 ? 'Con guía' : 'Sin guía' }}</vs-chip>
                                    <span class="fi-fecha">Publicada: {{ formatoFecha(tr.created_at) }}</span>
                                </div>
                            </div>
                            <div class="fi-archivos">
                                <span v-if="vista !== 'lista'" class="fi-etiqueta">Archivos</span>
                                <div v-if="tr.files && tr.files.length" class="fi-enlaces">
                                    <vs-button v-for="(item, k) in tr.files" :key="k" size="small" type="border" color="primary" icon-pack="feather" :icon="esImagen(item) ? 'icon-image' : 'icon-file-text'" :title="item.archivo" @click="abrirArchivo(item)">{{ item.archivo }}</vs-button>
                                </div>
                                <span v-else class="fi-sin">Esta ficha no tiene archivos</span>
                            </div>
                        </div>
                    </vx-card>
                </li>
            </ul>
        </template>

        <!-- Visor de imagen -->
        <vs-popup :title="visor ? visor.archivo : ''" :active.sync="visorActivo">
            <div v-if="visor" class="fi-visor">
                <img :src="urlArchivo(visor)" :alt="visor.archivo" class="fi-visor-img">
                <div class="fi-pie">
                    <vs-button type="border" color="primary" icon-pack="feather" icon="icon-external-link" :href="urlArchivo(visor)" target="_blank">Abrir en otra pestaña</vs-button>
                    <vs-button type="filled" color="primary" @click="cerrarVisor">Cerrar</vs-button>
                </div>
            </div>
        </vs-popup>
    </div>
</template>

<script>
    import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue';
    import ToggleVista from '@/views/estudiantes/componentes/ToggleVista.vue';

    const sinTildes = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

    export default {
        components: {
            EncabezadoCurso,
            ToggleVista,
        },
        data() {
            return {
                listaDatos:[],
                curso:'',
                nombreasignatura:'',
                cargando:true,
                error:false,
                busqueda:'',
                tabIdx:0,
                vista:'cuadricula',
                visor:null,
            }
        },
        computed: {
            subtitulo() {
                const partes = []
                if (this.nombreasignatura) partes.push('Asignatura: ' + this.nombreasignatura)
                if (this.curso) partes.push('Curso: ' + this.curso)
                return partes.join(' · ') || 'Material de apoyo de tu curso'
            },
            pestanas() {
                const l = this.listaDatos
                return [
                    { id: 100, nombre: 'Todas', cantidad: l.length },
                    { id: 1, nombre: 'Con guía', cantidad: l.filter(f => f.tipo == 1).length },
                    { id: 0, nombre: 'Sin guía', cantidad: l.filter(f => f.tipo == 0).length },
                ]
            },
            // id de la pestaña activa (100 = todas, 1 = con guía, 0 = sin guía)
            filtroTipo() {
                return this.pestanas[this.tabIdx] ? this.pestanas[this.tabIdx].id : 100
            },
            // el visor de imagen (vs-popup) se abre mientras haya una imagen elegida
            visorActivo: {
                get() { return !!this.visor },
                set(v) { if (!v) this.cerrarVisor() },
            },
            filtradas() {
                const q = sinTildes(this.busqueda).trim()
                return this.listaDatos.filter(f => (this.filtroTipo === 100 || f.tipo == this.filtroTipo) && (!q || sinTildes(f.titulo).includes(q)))
            },
        },
        mounted() {
            let me = this;
            me.nombreasignatura = localStorage.nombreasignatura
            me.curso            = localStorage.getItem('codigo_curso');
            me.f_getFichas()
        },
        beforeDestroy() {
            document.removeEventListener('keydown', this.alTeclear)
        },
        methods: {
            f_getFichas() {
                let me = this;
                me.cargando = true
                me.error    = false
                this.$http.get(this.$server_url + 'fichas?fichasEstudiante=yes&curso='+localStorage.codigo_curso)
                    .then(res => {
                        me.$vs.loading.close();
                        let datos     = Array.isArray(res.data) ? res.data : []
                        me.listaDatos = datos.filter(p => p.estado == '1')
                        me.cargando   = false
                    })
                    .catch(error => {
                        console.log(error)
                        me.$vs.loading.close();
                        me.error    = true
                        me.cargando = false
                    })
            },
            formatoFecha(f) {
                if (!f) return '—'
                const d = new Date(String(f).replace(' ', 'T'))
                return isNaN(d) ? String(f).slice(0, 10) : d.toLocaleDateString('es-EC', { day: '2-digit', month: 'short', year: 'numeric' })
            },
            extension(item) {
                return String(item.url || '').slice(-3).toLowerCase()
            },
            esImagen(item) {
                const e = this.extension(item)
                return e == 'png' || e == 'jpg' || e == 'peg' || e == 'gif'
            },
            urlArchivo(item) {
                return this.$data_url + 'archivos/fichas/' + item.url
            },
            abrirArchivo(item) {
                const e = this.extension(item)
                if (e == 'doc' || e == 'ocx' || e == 'xls' || e == 'lsx') {
                    window.open('https://view.officeapps.live.com/op/embed.aspx?src=' + this.urlArchivo(item), '_blank')
                    return
                }
                if (this.esImagen(item)) {
                    this.visor = item
                    document.addEventListener('keydown', this.alTeclear)
                    return
                }
                window.open(this.urlArchivo(item), '_blank')
            },
            alTeclear(e) {
                if (e.key === 'Escape') this.cerrarVisor()
            },
            cerrarVisor() {
                this.visor = null
                document.removeEventListener('keydown', this.alTeclear)
            },
        },
    }
</script>

<style scoped>
/* Solo acomodo: tarjetas, pestañas, chips, botones, campo y visor son componentes de Vuexy */
.fi { max-width: 1100px; }
.fi-herramientas { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 16px 0; }
.fi-buscar { flex: 1; max-width: 360px; }
/* Vacío / error */
.fi-vacio { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 16px 0; text-align: center; }
.fi-vacio-icono { opacity: 0.5; }
.fi-vacio-titulo { margin: 0; font-weight: 600; }
.fi-vacio-texto { margin: 0 0 6px; font-size: 0.875rem; opacity: 0.7; }
/* Elementos */
.fi-grilla, .fi-lista { margin: 0; padding: 0; list-style: none; }
.fi-grilla { display: grid; grid-template-columns: 1fr; gap: 14px; }
.fi-lista { display: flex; flex-direction: column; gap: 10px; }
.fi-li { display: flex; }
.fi-item { width: 100%; margin-bottom: 0; }
.fi-cuerpo { display: flex; flex-direction: column; gap: 10px; }
.fi-icono { align-self: flex-start; }
.fi-datos { min-width: 0; }
.fi-unidad { margin: 0; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: rgba(var(--vs-primary), 1); }
.fi-titulo { margin: 2px 0 6px; font-size: 1rem; font-weight: 600; line-height: 1.3; word-break: break-word; }
.fi-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.fi-fecha { font-size: 0.75rem; opacity: 0.6; }
.fi-archivos { display: flex; flex-direction: column; gap: 6px; padding-top: 10px; border-top: 1px solid rgba(0, 0, 0, 0.08); }
.fi-etiqueta { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.6; }
.fi-enlaces { display: flex; flex-wrap: wrap; gap: 8px; }
.fi-enlaces .vs-button { max-width: 100%; }
.fi-sin { font-size: 0.82rem; opacity: 0.6; }
/* Vista en lista: icono, datos y archivos en una fila en pantallas anchas */
.fi-item-fila .fi-cuerpo { gap: 12px; }
/* Visor */
.fi-visor { text-align: center; }
.fi-visor-img { max-width: 100%; max-height: 60vh; height: auto; border-radius: 8px; }
.fi-pie { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; margin-top: 16px; }
/* Esqueleto (Vuexy no trae) */
.fi-esqueleto { display: grid; grid-template-columns: 1fr; gap: 14px; }
.fi-esq-tarjeta { display: flex; flex-direction: column; gap: 10px; padding: 16px; border: 1px solid rgba(0, 0, 0, 0.08); border-radius: 6px; }
.fi-esq { display: block; background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 37%, #f1f5f9 63%); background-size: 400% 100%; border-radius: 8px; animation: fi-brillo 1.4s ease infinite; }
.fi-esq-icono { width: 40px; height: 40px; border-radius: 10px; }
.fi-esq-linea { height: 12px; }
.fi-esq-corta { width: 55%; }
@keyframes fi-brillo { 0% { background-position: 100% 50%; } 100% { background-position: 0 50%; } }
@media (min-width: 700px) { .fi-grilla, .fi-esqueleto { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1100px) { .fi-grilla, .fi-esqueleto { grid-template-columns: repeat(3, 1fr); } }
@media (min-width: 800px) {
    .fi-item-fila .fi-cuerpo { flex-direction: row; align-items: center; }
    .fi-item-fila .fi-icono { align-self: center; }
    .fi-item-fila .fi-datos { flex: 1; }
    .fi-item-fila .fi-archivos { flex: 0 1 40%; padding-top: 0; border-top: 0; align-items: flex-end; }
    .fi-item-fila .fi-enlaces { justify-content: flex-end; }
}
@media (max-width: 640px) { .fi-buscar { max-width: none; } }
/* ==== modo oscuro (solo lo propio: separadores y esqueleto) ==== */
body.theme-dark .fi-archivos, body.theme-dark .fi-esq-tarjeta { border-color: #414561; }
body.theme-dark .fi-esq { background: linear-gradient(90deg, #1b2252 25%, #222a5c 37%, #1b2252 63%); background-size: 400% 100%; }
/* ==== fin modo oscuro ==== */
</style>
