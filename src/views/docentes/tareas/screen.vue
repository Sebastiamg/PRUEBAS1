<template>
    <div>
        <div v-if="plista == true">
            <list :key="claveLista" v-on:tarea="recuperar" v-on:estado="menu" v-on:cantidad="n => $emit('cantidad', n)">
                <button slot="acciones" type="button" class="ts-nueva" @click="setNuevo">
                    <feather-icon icon="PlusIcon" svgClasses="w-4 h-4" /> Agregar tarea
                </button>
            </list>
        </div>
        <!-- Nueva tarea en una ventana, sin salir del listado -->
        <vs-popup class="ts-popup" title="Nueva tarea" :active.sync="modalNuevo">
            <nueva-tarea v-if="modalNuevo" :en-modal="true" v-on:estado="cerrarNuevo"></nueva-tarea>
        </vs-popup>
        <div>
            <editar v-if="peditar == true" :tarea="tr.tarea" v-on:estado="menu"></editar>
        </div>
        <div>
            <calificaciones v-if="pcalificar == true" :tarea="tr" v-on:estado="menu"></calificaciones>
        </div>
    </div>
</template>
<script>
import {
    mapState
} from 'vuex'
import list from './lista.vue'
import editar from './editar.vue'
import NuevaTarea from './nueva-tarea.vue'
import calificaciones from './calificaciones.vue'
export default {
    components:{
        list,
        editar,
        calificaciones,
        NuevaTarea,
    },
    data() {
        return {
            tr:{
            },
            plista: true,
            pnuevo: false,
            modalNuevo: false,
            claveLista: 0,
            peditar: false,
            pcalificar: false,
        }
    },
    computed:{
        ...mapState(['usuario'])
    },
    methods: {
        setNuevo(){
            this.modalNuevo = true;
        },
        // Cierra la ventana; si se guardó, el listado se vuelve a cargar
        cerrarNuevo(guardado){
            this.modalNuevo = false;
            if (guardado) this.claveLista++;
        },
        menu(item){
            this.plista = item.plista
            this.pnuevo = item.pnuevo
            this.peditar = item.peditar
            this.pcalificar = item.pcalificar
        },
        recuperar(item){
            this.tr = item;
        }
    },
}
</script>

<style>
.ts-popup .vs-popup { width: 760px; max-width: 96vw; border-radius: 16px; overflow: visible; background: #fff; }
.ts-popup .vs-popup--header { border-radius: 16px 16px 0 0; }
.ts-popup .vs-popup--content { border-radius: 0 0 16px 16px; }
.ts-popup .vs-popup--header { background: #fff; border-bottom: 1px solid #e2e8f0; }
.ts-popup .vs-popup--title h3 { font-size: 1.05rem; font-weight: 600; color: #0f172a; }
.ts-popup .vs-popup--content { max-height: 78vh; overflow-y: auto; margin: 0; padding: 20px 24px 0; width: auto; }
body.theme-dark .ts-popup .vs-popup--content { background: #171e49 !important; }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .ts-popup .vs-popup { background: #171e49; }
body.theme-dark .ts-popup .vs-popup--header { background: #171e49; border-bottom: 1px solid #414561; }
body.theme-dark .ts-popup .vs-popup--title h3 { color: #ebeefd; }
/* ==== fin modo oscuro ==== */
</style>

<style scoped>
button, select, input, textarea { font-family: inherit; }
.ts-nueva { display: inline-flex; align-items: center; gap: 8px; height: 36px; padding: 0 16px; font-size: 0.875rem; font-weight: 600; color: #fff; background: #0284c7; border: 0; border-radius: 10px; cursor: pointer; transition: background 0.15s ease; }
.ts-nueva:hover { background: #0369a1; }
</style>
