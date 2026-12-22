<template>
<div class="tl">
    <!-- Barra: cantidad, buscador, orden y acción principal -->
    <div class="tl-barra">
        <span class="tl-cantidad">{{ filtradas.length }} {{ filtradas.length === 1 ? 'tarea' : 'tareas' }}</span>
        <div class="tl-herramientas">
            <div class="tl-buscar">
                <feather-icon icon="SearchIcon" svgClasses="w-4 h-4" class="tl-buscar-icono" />
                <input v-model="busqueda" type="search" class="tl-buscar-input" placeholder="Buscar tarea…" aria-label="Buscar tarea">
            </div>
            <select v-model="orden" class="tl-orden" aria-label="Ordenar tareas">
                <option value="orig">Orden original</option>
                <option value="fecha_desc">Fecha: más recientes</option>
                <option value="fecha_asc">Fecha: más antiguas</option>
                <option value="descripcion">Descripción A-Z</option>
            </select>
            <slot name="acciones"></slot>
        </div>
    </div>

    <p v-if="!filtradas.length" class="tl-vacio">{{ items.length ? 'No hay tareas que coincidan con la búsqueda.' : 'Aún no has creado tareas para este curso.' }}</p>

    <ul v-else class="tl-lista">
        <li v-for="it in visibles" :key="it.n" class="tl-tarjeta">
            <div class="tl-cab">
                <span class="tl-id">Tarea {{ it.n + 1 }}</span>
                <div class="tl-cab-texto">
                    <a v-if="it.tr.tarea.nombre != null" class="tl-nombre" :title="it.tr.tarea.nombre" :href="$data_url+'tareas/'+it.tr.tarea.url" :download="it.tr.tarea.nombre" rel="noopener noreferrer">{{ it.tr.tarea.nombre }}</a>
                </div>
                <span v-if="it.tr.tarea.usuario_idusuario===null" class="tl-chip">Tarea para todo el curso</span>
                <span v-else class="tl-chip tl-chip-ambar">Tarea para: {{ it.tr.tarea.nombres_estudiante }}</span>
            </div>

            <p v-if="it.tr.tarea.descripcion" class="tl-desc">{{ it.tr.tarea.descripcion }}</p>

            <div class="tl-datos">
                <div class="tl-dato">
                    <span class="tl-etiqueta">Fecha de inicio</span>
                    <span class="tl-valor">{{ it.tr.tarea.fecha_inicio }}</span>
                </div>
                <div class="tl-dato">
                    <span class="tl-etiqueta">Fecha de entrega</span>
                    <span class="tl-valor">{{ it.tr.tarea.fecha_final }}</span>
                </div>
                <div class="tl-dato">
                    <span class="tl-etiqueta">Detalle</span>
                    <span class="tl-valor">
                        <span class="tl-estado tl-estado-verde">Tareas Entregadas {{ it.tr.total[0]['cantidad'] }}</span>
                        <span class="tl-estado">Tareas Calificadas 0</span>
                    </span>
                </div>
            </div>

            <div class="tl-acciones">
                <button type="button" class="tl-btn tl-btn-pri" title="Revisión de tareas escolares" @click="calificar(it.tr)">
                    <feather-icon icon="InfoIcon" svgClasses="w-4 h-4" /> Revisar entregas
                </button>
                <span class="tl-espacio"></span>
                <button type="button" class="tl-icono tl-icono-ambar" title="Editar tarea" aria-label="Editar tarea" @click="editar(it.tr)">
                    <feather-icon icon="EditIcon" svgClasses="w-4 h-4" />
                </button>
                <button type="button" class="tl-icono tl-icono-peligro" title="Eliminar tarea" aria-label="Eliminar tarea" @click="confirmaEliminar(it.tr.tarea.idtarea)">
                    <feather-icon icon="TrashIcon" svgClasses="w-4 h-4" />
                </button>
            </div>
        </li>
    </ul>

    <!-- Paginación -->
    <div v-if="totalPaginas > 1" class="tl-paginas">
        <button type="button" class="tl-pag" :disabled="paginaActual === 1" @click="pagina = paginaActual - 1" aria-label="Página anterior"><feather-icon icon="ChevronLeftIcon" svgClasses="w-4 h-4" /></button>
        <button v-for="p in totalPaginas" :key="p" type="button" class="tl-pag" :class="{ 'tl-pag-activa': p === paginaActual }" @click="pagina = p">{{ p }}</button>
        <button type="button" class="tl-pag" :disabled="paginaActual === totalPaginas" @click="pagina = paginaActual + 1" aria-label="Página siguiente"><feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" /></button>
    </div>
</div>
</template>

<script>
import historicomix from '../../../mixins/historicomix'
import {
    mapState
} from 'vuex'
export default {
    mixins: [historicomix],
    computed: {
        ...mapState(['tareas']),
        // Tareas con su número original (Tarea 1, Tarea 2…)
        items() {
            return (this.tareas || []).map((tr, n) => ({ tr, n }))
        },
        filtradas() {
            const q = this.busqueda.trim().toLowerCase()
            let lista = this.items
            if (q) {
                lista = lista.filter(({ tr, n }) => {
                    const t = tr.tarea || {}
                    return ['Tarea ' + (n + 1), t.nombre, t.descripcion, t.fecha_inicio, t.fecha_final, t.nombres_estudiante]
                        .some(v => v != null && String(v).toLowerCase().includes(q))
                })
            }
            const campo = { fecha_desc: 'fecha_inicio', fecha_asc: 'fecha_inicio', descripcion: 'descripcion' }[this.orden]
            if (campo) {
                const dir = this.orden === 'fecha_desc' ? -1 : 1
                lista = lista.slice().sort((a, b) => dir * String(a.tr.tarea[campo] || '').localeCompare(String(b.tr.tarea[campo] || '')))
            }
            return lista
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
    data() {
        return {
            eliminarId: '',
            usuario:[],
            busqueda: '',
            orden: 'orig',
            pagina: 1,
            porPagina: 10,
        }
    },
    watch: {
        busqueda() { this.pagina = 1 },
        orden() { this.pagina = 1 },
        tareas: {
            immediate: true,
            handler(v) { this.$emit('cantidad', (v || []).length) },
        },
    },
    mounted() {
        this.usuario = JSON.parse(localStorage.getItem('usuario'))
        this.$store.dispatch('getTareasDocentes')
    },
    methods: {
        confirmaEliminar(id) {
            console.log(id)
            let me = this;
            me.eliminarId = id;
            me.$vs.dialog({
                type: 'confirm',
                color: 'danger',
                title: `Confirmar`,
                text: '¿Está seguro en eliminar esta tarea?',
                acceptText: 'Aceptar',
                cancelText: 'Cancelar',
                accept: me.eliminar
            })
        },
        async eliminar() {
            let me = this;

            me.$vs.loading({
                color: '#046AE7'
            })

            try {
                await this.$http.get(this.$server_url + "eliminarTarea?id=" + me.eliminarId)
                await me.$store.dispatch('getTareasDocentes')

                me.$vs.loading.close()
                me.$vs.notify({
                    title: 'Éxito',
                    text: 'La tarea se eliminó correctamente',
                    color: 'success',
                    position: 'top-right'
                })
            } catch (error) {
                me.$vs.loading.close()
                me.$vs.notify({
                    title: 'Error',
                    text: 'Error al eliminar la tarea',
                    color: 'danger',
                    position: 'top-right'
                })
                if (error.response && error.response.status == 422) {
                    me.errors = error.response.data.errors;
                }
            }
        },
        editar(item) {
            this.f_saveHistorico(item,'Editar Tarea');
            this.$emit('estado', {
                plista: false,
                pnuevo: false,
                peditar: true,
                pcalificar: false
            });
            this.$emit('tarea', item);
        },
        f_saveHistorico(item,accion){
          let me = this;
          // save historico
          let h_idinstitucion     = me.usuario.institucion_idInstitucion;
          let h_idusuario         = me.usuario.idusuario;
          let h_idgrupo           = me.usuario.id_group;
          let h_idasignatura      = localStorage.idasignatura
          let h_nombreasignatura  = localStorage.nombreasignatura
          let h_recursotipo       = 11; //11 = tarea
          let h_id_curso          = localStorage.idcurso

          let datoHistorico = {
            recurso_accion:accion,
            recurso_detalle: item.tarea.descripcion,
            referencia_id: item.tarea.idtarea,
            tabla_referencia: "tarea",
            curso:localStorage.codigo
          }
          me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico,h_id_curso)
        },
        calificar(item) {
          this.f_saveHistorico(item,'Calificar Tarea');
          this.$emit('estado', {
              plista: false,
              pnuevo: false,
              peditar: false,
              pcalificar: true
          });
          this.$emit('tarea', item);
        }
    },
}
</script>

<style scoped>
button, select, input, textarea { font-family: inherit; }
.tl-barra { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.tl-cantidad { font-size: 0.85rem; font-weight: 600; color: #64748b; }
.tl-herramientas { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.tl-buscar { position: relative; }
.tl-buscar .tl-buscar-icono { position: absolute !important; left: 12px; top: 50%; display: flex; color: #94a3b8; pointer-events: none; transform: translateY(-50%); }
.tl-buscar-input { width: 240px; max-width: 100%; height: 36px; padding: 6px 12px 6px 34px; font-family: inherit; font-size: 0.875rem; color: #0f172a; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; outline: none; }
.tl-buscar-input:focus, .tl-orden:focus { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.tl-orden { height: 36px; padding: 0 10px; font-family: inherit; font-size: 0.85rem; color: #334155; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; outline: none; }
.tl-vacio { margin: 0; padding: 28px 16px; text-align: center; font-size: 0.875rem; color: #64748b; border: 1px dashed #cbd5e1; border-radius: 12px; }
.tl-lista { display: grid; grid-template-columns: 1fr; gap: 14px; margin: 0; padding: 0; list-style: none; }
.tl-tarjeta { display: flex; flex-direction: column; gap: 12px; padding: 16px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.tl-cab { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; }
.tl-id { flex-shrink: 0; padding: 2px 10px; font-size: 0.72rem; font-weight: 700; color: #0369a1; background: #f0f9ff; border-radius: 999px; }
.tl-cab-texto { flex: 1; min-width: 140px; }
.tl-nombre { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 1rem; font-weight: 600; color: #0f172a; text-decoration: none; }
.tl-nombre:hover { color: #0369a1; text-decoration: underline; }
.tl-chip { padding: 2px 10px; font-size: 0.72rem; font-weight: 600; color: #475569; background: #f1f5f9; border-radius: 999px; }
.tl-chip-ambar { color: #b45309; background: #fffbeb; }
.tl-desc { margin: 0; font-size: 0.875rem; line-height: 1.45; color: #475569; white-space: pre-line; }
.tl-datos { display: grid; grid-template-columns: 1fr; gap: 10px; padding: 12px; background: #f8fafc; border-radius: 10px; }
.tl-dato { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.tl-etiqueta { font-size: 0.7rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #94a3b8; }
.tl-valor { display: flex; flex-wrap: wrap; gap: 6px; font-size: 0.85rem; color: #0f172a; }
.tl-estado { padding: 2px 10px; font-size: 0.75rem; font-weight: 600; color: #64748b; background: #fff; border: 1px solid #e2e8f0; border-radius: 999px; }
.tl-estado-verde { color: #047857; background: #ecfdf5; border-color: #a7f3d0; }
.tl-acciones { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding-top: 12px; border-top: 1px solid #f1f5f9; }
.tl-espacio { flex: 1; }
.tl-btn { display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px; font-size: 0.82rem; font-weight: 500; border: 1px solid transparent; border-radius: 10px; cursor: pointer; }
.tl-btn-pri { color: #fff; background: #0284c7; }
.tl-btn-pri:hover { background: #0369a1; }
.tl-icono { display: grid; place-items: center; width: 34px; height: 34px; color: #475569; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; cursor: pointer; }
.tl-icono-ambar:hover { color: #b45309; border-color: #fde68a; background: #fffbeb; }
.tl-icono-peligro:hover { color: #dc2626; border-color: #fecaca; background: #fef2f2; }
.tl-paginas { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-top: 18px; }
.tl-pag { display: grid; place-items: center; min-width: 34px; height: 34px; padding: 0 8px; font-size: 0.85rem; font-weight: 500; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; cursor: pointer; }
.tl-pag:hover:not(:disabled) { border-color: #7dd3fc; color: #0369a1; }
.tl-pag:disabled { opacity: 0.4; cursor: not-allowed; }
.tl-pag-activa, .tl-pag-activa:hover { color: #fff !important; background: #0284c7; border-color: #0284c7 !important; }
@media (min-width: 640px) { .tl-datos { grid-template-columns: repeat(3, 1fr); } }
@media (min-width: 1100px) { .tl-lista { grid-template-columns: repeat(2, 1fr); } }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .tl-cantidad { color: #c2c6dc; }
body.theme-dark .tl-buscar .tl-buscar-icono { color: #9aa3c7; }
body.theme-dark .tl-buscar-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .tl-orden { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .tl-vacio { color: #c2c6dc; border: 1px dashed #414561; }
body.theme-dark .tl-tarjeta { background: #171e49; border: 1px solid #414561; }
body.theme-dark .tl-id { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); }
body.theme-dark .tl-nombre { color: #ebeefd; }
body.theme-dark .tl-nombre:hover { color: hsl(201,75%,74%); }
body.theme-dark .tl-chip { color: #c2c6dc; background: #222a5c; }
body.theme-dark .tl-chip-ambar { color: hsl(26,75%,74%); background: hsla(48,100%,60%,.16); }
body.theme-dark .tl-desc { color: #c2c6dc; }
body.theme-dark .tl-datos { background: #1b2252; }
body.theme-dark .tl-etiqueta { color: #9aa3c7; }
body.theme-dark .tl-valor { color: #ebeefd; }
body.theme-dark .tl-estado { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .tl-estado-verde { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); border-color: hsla(152,70%,60%,.45); }
body.theme-dark .tl-acciones { border-top: 1px solid #414561; }
body.theme-dark .tl-icono { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .tl-icono-ambar:hover { color: hsl(26,75%,74%); border-color: hsla(48,70%,60%,.45); background: hsla(48,100%,60%,.16); }
body.theme-dark .tl-icono-peligro:hover { color: hsl(0,75%,74%); border-color: hsla(0,70%,60%,.45); background: hsla(0,86%,60%,.16); }
body.theme-dark .tl-pag { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .tl-pag:hover:not(:disabled) { border-color: hsla(199,70%,60%,.45); color: hsl(201,75%,74%); }
/* ==== fin modo oscuro ==== */
</style>
