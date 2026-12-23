<template>
<div class="tl">
    <!-- Barra: cantidad, buscador, orden y acción principal -->
    <div class="tl-barra">
        <vs-chip color="primary" transparent>{{ filtradas.length }} {{ filtradas.length === 1 ? 'tarea' : 'tareas' }}</vs-chip>
        <div class="tl-herramientas">
            <vs-input v-model="busqueda" class="tl-buscar" icon-pack="feather" icon="icon-search" placeholder="Buscar tarea…" aria-label="Buscar tarea" />
            <vs-select v-model="orden" class="tl-orden" aria-label="Ordenar tareas">
                <vs-select-item value="orig" text="Orden original" />
                <vs-select-item value="fecha_desc" text="Fecha: más recientes" />
                <vs-select-item value="fecha_asc" text="Fecha: más antiguas" />
                <vs-select-item value="descripcion" text="Descripción A-Z" />
            </vs-select>
            <slot name="acciones"></slot>
        </div>
    </div>

    <vx-card v-if="!filtradas.length" class="tl-vacio">
        {{ items.length ? 'No hay tareas que coincidan con la búsqueda.' : 'Aún no has creado tareas para este curso.' }}
    </vx-card>

    <ul v-else class="tl-lista">
        <li v-for="it in visibles" :key="it.n">
            <vx-card class="tl-tarjeta">
                <div class="tl-cab">
                    <vs-chip color="primary" transparent>Tarea {{ it.n + 1 }}</vs-chip>
                    <div class="tl-cab-texto">
                        <a v-if="it.tr.tarea.nombre != null" class="tl-nombre" :title="it.tr.tarea.nombre" :href="$data_url+'tareas/'+it.tr.tarea.url" :download="it.tr.tarea.nombre" rel="noopener noreferrer">{{ it.tr.tarea.nombre }}</a>
                    </div>
                    <vs-chip v-if="it.tr.tarea.usuario_idusuario===null">Tarea para todo el curso</vs-chip>
                    <vs-chip v-else color="warning" transparent>Tarea para: {{ it.tr.tarea.nombres_estudiante }}</vs-chip>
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
                            <vs-chip color="success" transparent>Tareas Entregadas {{ it.tr.total[0]['cantidad'] }}</vs-chip>
                            <vs-chip>Tareas Calificadas 0</vs-chip>
                        </span>
                    </div>
                </div>

                <div class="tl-acciones">
                    <vs-button color="primary" icon-pack="feather" icon="icon-info" title="Revisión de tareas escolares" @click="calificar(it.tr)">Revisar entregas</vs-button>
                    <span class="tl-espacio"></span>
                    <vs-button type="border" color="primary" icon-pack="feather" icon="icon-edit" title="Editar tarea" aria-label="Editar tarea" @click="editar(it.tr)" />
                    <vs-button type="border" color="danger" icon-pack="feather" icon="icon-trash" title="Eliminar tarea" aria-label="Eliminar tarea" @click="confirmaEliminar(it.tr.tarea.idtarea)" />
                </div>
            </vx-card>
        </li>
    </ul>

    <!-- Paginación -->
    <vs-pagination v-if="totalPaginas > 1" class="tl-paginas" :total="totalPaginas" v-model="pagina" />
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
                text: '¿Seguro que quieres eliminar esta tarea?',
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
/* Solo acomodo: tarjetas, botones, chips, campos y paginación son de Vuexy */
.tl-barra { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.tl-herramientas { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.tl-buscar { width: 240px; max-width: 100%; }
.tl-orden { width: 200px; max-width: 100%; }
.tl-vacio { text-align: center; font-size: 0.875rem; }
.tl-lista { display: grid; grid-template-columns: 1fr; gap: 20px; margin: 0; padding: 0; list-style: none; }
.tl-lista > li { display: flex; }
.tl-tarjeta { margin: 0; width: 100%; }
.tl-tarjeta >>> .vx-card__body { display: flex; flex-direction: column; gap: 12px; height: 100%; padding: 1.25rem; }
.tl-cab { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; }
.tl-cab-texto { flex: 1; min-width: 140px; }
.tl-nombre { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 1rem; font-weight: 600; text-decoration: none; }
.tl-nombre:hover { text-decoration: underline; }
.tl-desc { margin: 0; font-size: 0.875rem; line-height: 1.45; white-space: pre-line; opacity: 0.85; }
.tl-datos { display: grid; grid-template-columns: 1fr; gap: 10px; }
.tl-dato { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.tl-etiqueta { font-size: 0.7rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.6; }
.tl-valor { display: flex; flex-wrap: wrap; gap: 6px; font-size: 0.85rem; }
.tl-acciones { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: auto; }
.tl-espacio { flex: 1; }
.tl-paginas { margin-top: 18px; }
@media (min-width: 640px) { .tl-datos { grid-template-columns: repeat(3, 1fr); } }
.tl { padding-bottom: 72px; } /* para que el botón flotante del chatbot no tape la última tarjeta */
</style>
