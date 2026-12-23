<template>
<div class="tc">
    <vs-button class="tc-volver" type="border" color="primary" icon-pack="feather" icon="icon-arrow-left" @click="regresar">Listado de tareas</vs-button>

    <div class="tc-cab">
        <h2 class="tc-titulo">Tareas Entregadas</h2>
        <p v-if="tarea && tarea.tarea && (tarea.tarea.nombre || tarea.tarea.descripcion)" class="tc-sub">{{ tarea.tarea.nombre }}<template v-if="tarea.tarea.nombre && tarea.tarea.descripcion"> · </template>{{ tarea.tarea.descripcion }}</p>
    </div>

    <!-- Ingresar calificación -->
    <vs-popup class="tc-popup" title="Ingresar Calificación" :active.sync="activePrompt">
        <div v-if="activePrompt">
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
                    <dt>Cédula</dt>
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

            <vs-input class="w-full tc-campo" type="number" min="0" label="Nota" v-model="estudiante.nota" />
            <vs-textarea class="w-full tc-campo" rows="4" label="Observación" v-model="estudiante.observacion" />
            <div class="tc-pie">
                <vs-button color="primary" type="border" @click="activePrompt = false">Cancelar</vs-button>
                <vs-button color="primary" icon-pack="feather" icon="icon-save" @click="acceptAlert()">Guardar</vs-button>
            </div>
        </div>
    </vs-popup>

    <!-- Barra -->
    <div class="tc-barra">
        <vs-chip color="primary" transparent>{{ filtradas.length }} {{ filtradas.length === 1 ? 'entrega' : 'entregas' }}</vs-chip>
        <vs-input v-model="busqueda" class="tc-buscar" icon-pack="feather" icon="icon-search" placeholder="Buscar estudiante…" aria-label="Buscar estudiante" />
    </div>

    <vx-card v-if="!filtradas.length" class="tc-vacio">
        {{ respuestas && respuestas.length ? 'No hay entregas que coincidan con la búsqueda.' : 'Aún no hay tareas entregadas.' }}
    </vx-card>

    <ul v-else class="tc-lista">
        <li v-for="(tr, indextr) in visibles" :key="tr.id || indextr">
            <vx-card class="tc-tarjeta">
                <div class="tc-persona">
                    <vs-avatar :src="$data_url+'archivos/perfil/'+tr.foto_user" size="44px" />
                    <div class="tc-persona-texto">
                        <p class="tc-nombre">{{tr.nombres}} {{tr.apellidos}}</p>
                        <span class="tc-meta">{{tr.email}}</span>
                        <span class="tc-meta">{{tr.cedula}}</span>
                    </div>
                    <vs-chip v-if="tr.nota === null || tr.nota === undefined || tr.nota === ''">Sin nota</vs-chip>
                    <vs-chip v-else color="success" transparent>Nota: {{tr.nota}}</vs-chip>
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
                    <vs-button color="primary" type="border" icon-pack="feather" icon="icon-check-circle" @click="calificar(tr)">Calificar</vs-button>
                    <vs-button color="danger" type="border" icon-pack="feather" icon="icon-corner-up-left" @click="quitar(tr)">Devolver Tarea</vs-button>
                </div>
            </vx-card>
        </li>
    </ul>

    <vs-pagination v-if="totalPaginas > 1" class="tc-paginas" :total="totalPaginas" v-model="pagina" />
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
    // vs-popup se mueve a <body>: al salir de la pantalla se quita para que no quede abierto
    beforeDestroy() {
        this.$children.forEach(c => { if (c.$options.name === 'VsPopup' && c.$el && c.$el.parentNode) c.$el.parentNode.removeChild(c.$el) })
    },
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
            me.$vs.dialog({
                type: 'confirm',
                color: 'danger',
                title: 'Devolver tarea',
                text: '¿Seguro que quieres devolver la tarea entregada por «' + ((item.nombres || '') + ' ' + (item.apellidos || '')).trim() + '»? Se eliminará su entrega y podrá reenviarla.',
                acceptText: 'Devolver',
                cancelText: 'Cancelar',
                accept: () => me.confirmarQuitar(item)
            })
        },
        confirmarQuitar(item) {
            let me = this;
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
/* Solo acomodo: botones, tarjetas, chips, avatar y campos son de Vuexy */
.tc-volver { margin-bottom: 14px; }
.tc-cab { margin-bottom: 16px; }
.tc-titulo { margin: 0; font-size: 1.1rem; font-weight: 600; }
.tc-sub { margin: 2px 0 0; font-size: 0.85rem; opacity: 0.7; }
.tc-barra { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.tc-buscar { width: 260px; max-width: 100%; }
.tc-vacio { text-align: center; font-size: 0.875rem; }
.tc-lista { display: grid; grid-template-columns: 1fr; gap: 20px; margin: 0; padding: 0; list-style: none; }
.tc-lista > li { display: flex; }
.tc-tarjeta { margin: 0; width: 100%; }
.tc-tarjeta >>> .vx-card__body { display: flex; flex-direction: column; gap: 12px; height: 100%; padding: 1.25rem; }
.tc-persona { display: flex; align-items: center; gap: 12px; }
.tc-persona >>> .vs-avatar--con-img { flex-shrink: 0; }
.tc-persona-texto { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.tc-nombre { margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.95rem; font-weight: 600; }
.tc-meta { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.78rem; opacity: 0.7; }
.tc-datos { display: grid; grid-template-columns: 1fr; gap: 10px; }
.tc-dato { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.tc-dato-etiqueta { font-size: 0.7rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.6; }
.tc-dato-valor { font-size: 0.85rem; }
.tc-archivo { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.85rem; font-weight: 500; }
.tc-archivo:hover { text-decoration: underline; }
.tc-acciones { display: flex; flex-wrap: wrap; gap: 8px; margin-top: auto; }
.tc-detalle { margin: 0 0 16px; }
.tc-fila { display: grid; grid-template-columns: 1fr; gap: 2px; padding: 6px 0; }
.tc-fila dt { font-size: 0.7rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.6; }
.tc-fila dd { margin: 0; font-size: 0.875rem; word-break: break-word; }
.tc-campo { margin-bottom: 14px; }
.tc-pie { display: flex; justify-content: flex-end; gap: 10px; padding-top: 14px; }
.tc-paginas { margin-top: 18px; }
.tc-popup >>> .vs-popup { width: 560px; max-width: calc(100vw - 16px); }
@media (min-width: 640px) { .tc-datos { grid-template-columns: 1fr 1fr; } .tc-fila { grid-template-columns: 180px 1fr; gap: 12px; } }
@media (min-width: 1100px) { .tc-lista { grid-template-columns: repeat(2, 1fr); } }
</style>
