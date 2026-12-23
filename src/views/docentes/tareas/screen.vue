<template>
    <div>
        <div v-if="plista == true">
            <list :key="claveLista" v-on:tarea="recuperar" v-on:estado="menu" v-on:cantidad="n => $emit('cantidad', n)">
                <vs-button slot="acciones" color="primary" icon-pack="feather" icon="icon-plus" @click="setNuevo">Agregar tarea</vs-button>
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
    // vs-popup se mueve a <body>: al salir de la pantalla se quita para que no quede abierto
    beforeDestroy() {
        this.$children.forEach(c => { if (c.$options.name === 'VsPopup' && c.$el && c.$el.parentNode) c.$el.parentNode.removeChild(c.$el) })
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
/* Ventana de «Nueva tarea»: solo el ancho; el aspecto es de vs-popup */
.ts-popup .vs-popup { width: 760px; max-width: 96vw; overflow: visible; }
.ts-popup .vs-popup--content { max-height: 78vh; overflow-y: auto; }
</style>
