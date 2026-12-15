<template>
    <div>
        <div v-if="plista == true">
            <list v-on:tarea="recuperar" v-on:estado="menu" v-on:cantidad="n => $emit('cantidad', n)">
                <button slot="acciones" type="button" class="ts-nueva" @click="setNuevo">
                    <feather-icon icon="PlusIcon" svgClasses="w-4 h-4" /> Agregar tarea
                </button>
            </list>
        </div>
        <div>
            <nueva-tarea v-if="pnuevo == true" v-on:estado="menu"></nueva-tarea>
        </div>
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
            peditar: false,
            pcalificar: false,
        }
    },
    computed:{
        ...mapState(['usuario'])
    },
    methods: {
        setNuevo(){
            this.plista = false;
            this.pnuevo = true;
            this.peditar = false;
            this.pcalificar = false;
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

<style scoped>
button, select, input, textarea { font-family: inherit; }
.ts-nueva { display: inline-flex; align-items: center; gap: 8px; height: 36px; padding: 0 16px; font-size: 0.875rem; font-weight: 600; color: #fff; background: #0284c7; border: 0; border-radius: 10px; cursor: pointer; transition: background 0.15s ease; }
.ts-nueva:hover { background: #0369a1; }
</style>
