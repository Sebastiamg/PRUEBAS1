<template>
<div class="tc">
    <button type="button" class="tc-volver" @click="regresar">
        <feather-icon icon="ArrowLeftIcon" svgClasses="w-4 h-4" /> Listado de tareas
    </button>

    <div class="tc-cab">
        <h2 class="tc-titulo">Tareas Entregadas</h2>
        <p v-if="tarea && tarea.tarea && (tarea.tarea.nombre || tarea.tarea.descripcion)" class="tc-sub">{{ tarea.tarea.nombre }}<template v-if="tarea.tarea.nombre && tarea.tarea.descripcion"> · </template>{{ tarea.tarea.descripcion }}</p>
    </div>

    <!-- Ingresar calificación -->
    <vs-popup class="tc-popup" title="Ingresar Calificación" :active.sync="activePrompt">
        <dl class="tc-detalle">
            <div class="tc-fila">
                <dt>Fecha de Entrega</dt>
                <dd>{{estudiante.fecha}}</dd>
            </div>
            <div class="tc-fila">
                <dt>Correo</dt>
                <dd>{{estudiante.email}}</dd>
            </div>
            <div class="tc-fila">
                <dt>Cedula</dt>
                <dd>{{estudiante.cedula}}</dd>
            </div>
            <div class="tc-fila">
                <dt>Estudiante</dt>
                <dd>{{estudiante.nombres}} {{estudiante.apellidos}}</dd>
            </div>
            <div class="tc-fila">
                <dt>Tarea Entregada</dt>
                <dd><a :href="$data_url+'tareas/'+estudiante.url" target="_blank">{{estudiante.url}}</a></dd>
            </div>
            <div class="tc-fila">
                <dt>Comentario Estudiante</dt>
                <dd>{{estudiante.comentario_estudiante}}</dd>
            </div>
        </dl>

        <div class="tc-campo">
            <label class="tc-etiqueta" for="tc-nota">Nota</label>
            <input id="tc-nota" type="number" min="0" class="tc-input" v-model="estudiante.nota" />
        </div>
        <div class="tc-campo">
            <label class="tc-etiqueta" for="tc-obs">Observación</label>
            <textarea id="tc-obs" class="tc-input" rows="4" v-model="estudiante.observacion"></textarea>
        </div>
        <div class="tc-pie">
            <button type="button" class="tc-btn tc-btn-sec" @click="activePrompt = false">Cancelar</button>
            <button type="button" class="tc-btn tc-btn-pri" @click="acceptAlert()">
                <feather-icon icon="SaveIcon" svgClasses="w-4 h-4" /> Guardar
            </button>
        </div>
    </vs-popup>

    <!-- Barra -->
    <div class="tc-barra">
        <span class="tc-cantidad">{{ filtradas.length }} {{ filtradas.length === 1 ? 'entrega' : 'entregas' }}</span>
        <div class="tc-buscar">
            <feather-icon icon="SearchIcon" svgClasses="w-4 h-4" class="tc-buscar-icono" />
            <input v-model="busqueda" type="search" class="tc-buscar-input" placeholder="Buscar estudiante…" aria-label="Buscar estudiante">
        </div>
    </div>

    <p v-if="!filtradas.length" class="tc-vacio">{{ respuestas && respuestas.length ? 'No hay entregas que coincidan con la búsqueda.' : 'Aún no hay tareas entregadas.' }}</p>

    <ul v-else class="tc-lista">
        <li v-for="(tr, indextr) in visibles" :key="tr.id || indextr" class="tc-tarjeta">
            <div class="tc-persona">
                <img class="tc-avatar" :src="$data_url+'archivos/perfil/'+tr.foto_user" alt="">
                <div class="tc-persona-texto">
                    <p class="tc-nombre">{{tr.nombres}} {{tr.apellidos}}</p>
                    <span class="tc-meta">{{tr.email}}</span>
                    <span class="tc-meta">{{tr.cedula}}</span>
                </div>
                <span class="tc-nota" :class="{ 'tc-nota-vacia': tr.nota === null || tr.nota === undefined || tr.nota === '' }">
                    <template v-if="tr.nota === null || tr.nota === undefined || tr.nota === ''">Sin nota</template>
                    <template v-else>Nota: {{tr.nota}}</template>
                </span>
            </div>

            <div class="tc-datos">
                <div class="tc-dato">
                    <span class="tc-dato-etiqueta">Archivo Entregado</span>
                    <a class="tc-archivo" :href="$data_url+'tareas/'+tr.url" target="_blank">{{tr.url}}</a>
                </div>
                <div class="tc-dato">
                    <span class="tc-dato-etiqueta">Fecha de Entrega</span>
                    <span class="tc-dato-valor">{{tr.fecha}}</span>
                </div>
            </div>

            <div class="tc-acciones">
                <button type="button" class="tc-btn tc-btn-ok" @click="calificar(tr)">
                    <feather-icon icon="CheckCircleIcon" svgClasses="w-4 h-4" /> Calificar
                </button>
                <button type="button" class="tc-btn tc-btn-peligro" @click="quitar(tr)">
                    <feather-icon icon="CornerUpLeftIcon" svgClasses="w-4 h-4" /> Devolver Tarea
                </button>
            </div>
        </li>
    </ul>

    <div v-if="totalPaginas > 1" class="tc-paginas">
        <button type="button" class="tc-pag" :disabled="paginaActual === 1" @click="pagina = paginaActual - 1" aria-label="Página anterior"><feather-icon icon="ChevronLeftIcon" svgClasses="w-4 h-4" /></button>
        <button v-for="p in totalPaginas" :key="p" type="button" class="tc-pag" :class="{ 'tc-pag-activa': p === paginaActual }" @click="pagina = p">{{ p }}</button>
        <button type="button" class="tc-pag" :disabled="paginaActual === totalPaginas" @click="pagina = paginaActual + 1" aria-label="Página siguiente"><feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" /></button>
    </div>
</div>
</template>

<script>
import Vue from 'vue'
import axios from 'axios'
Vue.use(axios)
export default {
    props: {
        tarea: Object
    },
    data: () => ({
        respuestas: [],
        activePrompt: false,
        val: '',
        estudiante: [],
        usuario: '',
        grupo_usuario: '',
        idusuario: '',
        datoU: '',
        busqueda: '',
        pagina: 1,
        porPagina: 10,
    }),
    computed: {
        filtradas() {
            const lista = Array.isArray(this.respuestas) ? this.respuestas : []
            const q = this.busqueda.trim().toLowerCase()
            if (!q) return lista
            return lista.filter(r => [r.nombres, r.apellidos, r.email, r.cedula, r.url, r.fecha, r.nota]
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
    },
    mounted() {
        console.log(this.tarea.respuesta)
        this.respuestas = this.tarea.respuesta;
        this.usuario = JSON.parse(localStorage.getItem('usuario'));
        this.grupo_usuario = this.usuario.id_group;
        this.idusuario = this.usuario.idusuario;
        if (this.grupo_usuario == 10) { //director
            this.datoU = JSON.parse(localStorage.getItem('datoUser'))
            // console.log(this.datoU)
            this.idusuario = this.datoU.idusuario;
        }
    },
    created() {},
    methods: {
        regresar() {
            this.$emit('estado', {
                plista: true,
                pnuevo: false,
                peditar: false,
                pcalificar:false
            });
        },
        calificar(item) {
            this.activePrompt = true;
            console.log(item);
            this.estudiante = item;
            console.log(this.activePrompt);
        },
        acceptAlert() {
            let me = this;
            let formData = new FormData();
            formData.append('id', me.estudiante.id);
            formData.append('idtarea', me.estudiante.tarea_idtarea);
            formData.append('nota', me.estudiante.nota);
            formData.append('observacion', me.estudiante.observacion);
            this.$http.post(this.$server_url+"postCalificacion", formData)
                .then(function (response) {
                    localStorage.setItem('respuesta', JSON.stringify(response.data));
                    me.respuestas = JSON.parse(localStorage.getItem('respuesta'));
                    me.activePrompt = false;
                    me.$vs.notify({
                        color: 'success',
                        title: '',
                        text: 'Datos guardados.'
                    })

                })
                .catch(function (error) {})
        },
        close() {
            this.$vs.notify({
                color: 'danger',
                title: '',
                text: 'Datos no guardados!'
            })
        },
        quitar(item) {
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
            let formData = new FormData();
            formData.append('id', item.id);
            formData.append('idtarea', item.tarea_idtarea);
            this.$http.post(this.$server_url+"quitarTareaEntregada", formData)
                .then(function (response) {
                    localStorage.setItem('respuesta', JSON.stringify(response.data));
                    me.respuestas = JSON.parse(localStorage.getItem('respuesta'));
                    me.$vs.notify({
                        color: 'warning',
                        title: '',
                        text: 'Tarea devuelta, el estudiante podrá reenviar la Tarea.'
                    })
                })
                .catch(function (error) {})
        }
    },
}
</script>

<style scoped>
button, select, input, textarea { font-family: inherit; }
.tc-volver { display: inline-flex; align-items: center; gap: 6px; margin-bottom: 14px; padding: 7px 14px 7px 10px; font-size: 0.875rem; font-weight: 500; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 999px; cursor: pointer; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06); transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease; }
.tc-volver:hover { color: #0369a1; background: #f0f9ff; border-color: #bae6fd; }
.tc-cab { margin-bottom: 16px; }
.tc-titulo { margin: 0; font-size: 1.1rem; font-weight: 600; color: #0f172a; }
.tc-sub { margin: 2px 0 0; font-size: 0.85rem; color: #64748b; }
.tc-barra { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.tc-cantidad { font-size: 0.85rem; font-weight: 600; color: #64748b; }
.tc-buscar { position: relative; }
.tc-buscar .tc-buscar-icono { position: absolute !important; left: 12px; top: 50%; display: flex; color: #94a3b8; pointer-events: none; transform: translateY(-50%); }
.tc-buscar-input { width: 260px; max-width: 100%; height: 36px; padding: 6px 12px 6px 34px; font-family: inherit; font-size: 0.875rem; color: #0f172a; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; outline: none; }
.tc-buscar-input:focus { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.tc-vacio { margin: 0; padding: 28px 16px; text-align: center; font-size: 0.875rem; color: #64748b; border: 1px dashed #cbd5e1; border-radius: 12px; }
.tc-lista { display: grid; grid-template-columns: 1fr; gap: 14px; margin: 0; padding: 0; list-style: none; }
.tc-tarjeta { display: flex; flex-direction: column; gap: 12px; padding: 16px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.tc-persona { display: flex; align-items: center; gap: 12px; }
.tc-avatar { flex-shrink: 0; width: 44px; height: 44px; object-fit: cover; background: #e2e8f0; border-radius: 50%; }
.tc-persona-texto { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.tc-nombre { margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.95rem; font-weight: 600; color: #0f172a; }
.tc-meta { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.78rem; color: #64748b; }
.tc-nota { flex-shrink: 0; padding: 3px 12px; font-size: 0.78rem; font-weight: 700; color: #047857; background: #ecfdf5; border-radius: 999px; }
.tc-nota-vacia { color: #64748b; background: #f1f5f9; font-weight: 600; }
.tc-datos { display: grid; grid-template-columns: 1fr; gap: 10px; padding: 12px; background: #f8fafc; border-radius: 10px; }
.tc-dato { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.tc-dato-etiqueta { font-size: 0.7rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #94a3b8; }
.tc-dato-valor { font-size: 0.85rem; color: #0f172a; }
.tc-archivo { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.85rem; font-weight: 500; color: #0369a1; }
.tc-archivo:hover { text-decoration: underline; }
.tc-acciones { display: flex; flex-wrap: wrap; gap: 8px; padding-top: 12px; border-top: 1px solid #f1f5f9; }
.tc-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 36px; padding: 0 14px; font-size: 0.82rem; font-weight: 600; border: 1px solid transparent; border-radius: 10px; cursor: pointer; transition: background 0.15s ease; }
.tc-btn-ok { color: #047857; background: #fff; border-color: #a7f3d0; }
.tc-btn-ok:hover { background: #ecfdf5; }
.tc-btn-peligro { color: #dc2626; background: #fff; border-color: #fecaca; }
.tc-btn-peligro:hover { background: #fef2f2; }
.tc-btn-sec { color: #334155; background: #fff; border-color: #cbd5e1; }
.tc-btn-sec:hover { background: #f8fafc; }
.tc-btn-pri { height: 40px; color: #fff; background: #0284c7; }
.tc-btn-pri:hover { background: #0369a1; }
.tc-detalle { margin: 0 0 16px; padding: 12px 14px; background: #f8fafc; border-radius: 10px; }
.tc-fila { display: grid; grid-template-columns: 1fr; gap: 2px; padding: 6px 0; }
.tc-fila + .tc-fila { border-top: 1px solid #eef2f7; }
.tc-fila dt { font-size: 0.7rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #94a3b8; }
.tc-fila dd { margin: 0; font-size: 0.875rem; color: #0f172a; word-break: break-word; }
.tc-fila a { color: #0369a1; }
.tc-campo { display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px; }
.tc-etiqueta { font-size: 0.8rem; font-weight: 600; color: #334155; }
.tc-input { width: 100%; height: 40px; padding: 0 12px; font-family: inherit; font-size: 0.875rem; color: #0f172a; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; outline: none; transition: border-color 0.15s ease, box-shadow 0.15s ease; }
textarea.tc-input { height: auto; padding: 10px 12px; line-height: 1.45; resize: vertical; }
.tc-input:focus { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.tc-pie { display: flex; justify-content: flex-end; gap: 10px; padding-top: 14px; border-top: 1px solid #f1f5f9; }
.tc-paginas { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-top: 18px; }
.tc-pag { display: grid; place-items: center; min-width: 34px; height: 34px; padding: 0 8px; font-size: 0.85rem; font-weight: 500; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; cursor: pointer; }
.tc-pag:hover:not(:disabled) { border-color: #7dd3fc; color: #0369a1; }
.tc-pag:disabled { opacity: 0.4; cursor: not-allowed; }
.tc-pag-activa, .tc-pag-activa:hover { color: #fff !important; background: #0284c7; border-color: #0284c7 !important; }
@media (min-width: 640px) { .tc-datos { grid-template-columns: 1fr 1fr; } .tc-fila { grid-template-columns: 180px 1fr; gap: 12px; } }
@media (min-width: 1100px) { .tc-lista { grid-template-columns: repeat(2, 1fr); } }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .tc-volver { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .tc-volver:hover { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); border-color: hsla(201,70%,60%,.45); }
body.theme-dark .tc-titulo { color: #ebeefd; }
body.theme-dark .tc-sub { color: #c2c6dc; }
body.theme-dark .tc-cantidad { color: #c2c6dc; }
body.theme-dark .tc-buscar .tc-buscar-icono { color: #9aa3c7; }
body.theme-dark .tc-buscar-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .tc-vacio { color: #c2c6dc; border: 1px dashed #414561; }
body.theme-dark .tc-tarjeta { background: #171e49; border: 1px solid #414561; }
body.theme-dark .tc-avatar { background: #222a5c; }
body.theme-dark .tc-nombre { color: #ebeefd; }
body.theme-dark .tc-meta { color: #c2c6dc; }
body.theme-dark .tc-nota { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); }
body.theme-dark .tc-nota-vacia { color: #c2c6dc; background: #222a5c; }
body.theme-dark .tc-datos { background: #1b2252; }
body.theme-dark .tc-dato-etiqueta { color: #9aa3c7; }
body.theme-dark .tc-dato-valor { color: #ebeefd; }
body.theme-dark .tc-archivo { color: hsl(201,75%,74%); }
body.theme-dark .tc-acciones { border-top: 1px solid #414561; }
body.theme-dark .tc-btn-ok { color: hsl(163,75%,74%); background: #171e49; border-color: hsla(152,70%,60%,.45); }
body.theme-dark .tc-btn-ok:hover { background: hsla(152,81%,60%,.16); }
body.theme-dark .tc-btn-peligro { color: hsl(0,75%,74%); background: #171e49; border-color: hsla(0,70%,60%,.45); }
body.theme-dark .tc-btn-peligro:hover { background: hsla(0,86%,60%,.16); }
body.theme-dark .tc-btn-sec { color: #ebeefd; background: #171e49; border-color: #414561; }
body.theme-dark .tc-btn-sec:hover { background: #1b2252; }
body.theme-dark .tc-detalle { background: #1b2252; }
body.theme-dark .tc-fila + .tc-fila { border-top: 1px solid #414561; }
body.theme-dark .tc-fila dt { color: #9aa3c7; }
body.theme-dark .tc-fila dd { color: #ebeefd; }
body.theme-dark .tc-fila a { color: hsl(201,75%,74%); }
body.theme-dark .tc-etiqueta { color: #ebeefd; }
body.theme-dark .tc-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .tc-pie { border-top: 1px solid #414561; }
body.theme-dark .tc-pag { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .tc-pag:hover:not(:disabled) { border-color: hsla(199,70%,60%,.45); color: hsl(201,75%,74%); }
/* ==== fin modo oscuro ==== */
</style>
