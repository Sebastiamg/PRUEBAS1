<template>
<LectorPantalla :titulo="nombre || 'Plan lector'" :src="src" icono="BookmarkIcon" regresar-a="/estudiante/libros" etiqueta-volver="Regresar a Mis libros" />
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
            return this.url ? this.$data_url+'archivos/upload/planlectordigital/'+this.url : ''
        },
    },
    mounted() {
        this.nombre = localStorage.getItem('nombrelibro') || ''
        this.url = localStorage.getItem('url')
    },
}
</script>
