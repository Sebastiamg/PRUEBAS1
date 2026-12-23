<template>
<juego-lector titulo="Rompecabezas" icono="LayersIcon" :src="src" />
</template>

<script>
import JuegoLector from './componentes/JuegoLector.vue'
/**
 * Rompecabezas (jugador del estudiante): el juego es una plantilla externa que se abre en un iframe
 * con el id del juego, el usuario y el código del curso.
 */
export default {
    components: { JuegoLector },
    data() {
        return {
            id_juego: '',
            idusuario: '',
            codigo_curso: '',
        }
    },
    computed: {
        src() {
            if (!this.id_juego) return ''
            return this.$data_url + 'archivos/upload/juegos/rompecabezasTemplate/index.html?id_juego=' + this.id_juego + '&usuario=' + this.idusuario + '&codigo_curso=' + this.codigo_curso
        },
    },
    mounted() {
        let curso = null
        let usuario = null
        try { curso = JSON.parse(localStorage.getItem('curso_juego')) } catch (e) { curso = null }
        try { usuario = JSON.parse(localStorage.getItem('usuario')) } catch (e) { usuario = null }
        this.codigo_curso = curso && curso.codigo ? curso.codigo : '_'
        this.idusuario = usuario ? usuario.idusuario : ''
        this.id_juego = this.$route.params.id
    },
}
</script>
