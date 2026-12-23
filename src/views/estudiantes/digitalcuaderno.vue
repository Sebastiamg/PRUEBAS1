<template>
<LectorPantalla :titulo="nombre || 'Cuaderno'" :src="src" icono="EditIcon" regresar-a="/estudiante/cuadernos" etiqueta-volver="Regresar a Mis cuadernos" />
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
            return this.url ? this.$data_url+'archivos/upload/cuadernodigital/'+this.url : ''
        },
    },
    mounted() {
        this.nombre = localStorage.getItem('nombrecuaderno') || ''
        this.url = localStorage.getItem('url')
    },
}
</script>
