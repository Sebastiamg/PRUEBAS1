<template>
<LectorPantalla :titulo="nombrelibro || 'Libro'" :src="src" icono="BookOpenIcon" regresar-a="/estudiante/libros" etiqueta-volver="Regresar a Mis libros" />
</template>

<script>
import LectorPantalla from '@/views/estudiantes/componentes/LectorPantalla.vue'
export default {
    components: { LectorPantalla },
    data() {
        return {
            url: '',
            puerto: 0,
            usuario:[],
            idasignatura:'',
            idusuario:'',
            periodo_id:'',
            pag_inicio: '',
            pag_fin: '',
            nombrelibro: '',
        }
    },
    computed: {
        // Misma URL del libro digital de siempre (iframe con unidades, usuario y periodo)
        src() {
            if (!this.url) return ''
            return this.$data_url+'archivos/upload/libro/'+this.url+'/?init='+this.pag_inicio+'&final='+this.pag_fin+'&id_group='+this.usuario.id_group+'&idasignatura='+this.idasignatura+'&idusuario='+this.idusuario+'&url='+this.url+'&periodo_id='+this.periodo_id
        },
    },
    methods: {
        salir(){
            this.$router.push('/estudiante/libros');
        }
    },
    created() {
        this.pag_inicio = localStorage.pag_inicio
        this.pag_fin = localStorage.pag_fin
        this.usuario = JSON.parse(localStorage.getItem('usuario'));
    },
    mounted() {
        let me = this;
        this.idasignatura = localStorage.idasignatura
        this.idusuario    = me.usuario.idusuario
        this.periodo_id   = localStorage.periodo_id
        this.nombrelibro  = localStorage.getItem('nombrelibro') || ''
        this.puerto = localStorage.getItem('puerto')
        this.url = localStorage.getItem('url')
    },
}
</script>
