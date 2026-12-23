<template>
<LectorPantalla :titulo="nombre || 'Juego'" :src="src" icono="PlayCircleIcon" regresar-a="/estudiante/juegos" etiqueta-volver="Regresar a los juegos" />
</template>

<script>
import LectorPantalla from '@/views/estudiantes/componentes/LectorPantalla.vue'
export default {
    components: { LectorPantalla },
    data() {
        return {
            url: '',
            nombre: '',
        }
    },
    computed: {
        src() {
            return this.url ? this.$data_url+'archivos/upload/juegos/'+this.url+'/' : ''
        },
    },
    mounted() {
        this.nombre = localStorage.getItem('nombrejuego') || ''
        this.url = localStorage.getItem('url')
    },
}
</script>
