<template>
    <div class="fd">
        <encabezado-curso titulo="Fichas" :subtitulo="'Asignatura: ' + nombreasignatura" icono="ClipboardIcon" color="azul" regresar-a="/docente/libro/desgloselibro" />

        <div v-if="tipo != 0" class="fd-volver">
            <vs-button color="primary" type="border" @click="tipo = 0;">← Regresar</vs-button>
        </div>
        <div v-if="tipo == 0">
            <div v-if="cargando" class="fd-aviso">Cargando…</div>
            <listadoFichaVue v-else :modoTarjetas="true" :listaDatos="listaDatos" @recharge="recharge" @changeEdit="changeEdit"/>
        </div>
        <div><New v-if="tipo == 1" :ficha="ficha" @recharge="recharge" /></div>
    </div>
</template>

<script>
    import vSelect from 'vue-select';
    import New from '../new.vue';
    import listadoFichaVue from '../listadoFicha.vue';
    import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue';
    export default {
        components: {
            "v-select": vSelect,
            New,
            listadoFichaVue,
            EncabezadoCurso,
        },
        data() {
            return {
                listaDatos:[],
                tipo:0,
                ficha:{},
                nombreasignatura:'',
                cargando:true,
            }
        },
        mounted() {
            let me = this;
            me.nombreasignatura = localStorage.nombreasignatura
            me.f_getFichas()
        },
        methods: {
            recharge(e){
                let me = this;
                me.f_getFichas()
                me.tipo = 0
            },
            changeEdit(e){
                let me = this;
                me.ficha = {}
                me.ficha = e
                me.tipo  = 1
            },
            f_getFichas() {
                let me = this;
                // me.modalAdd = false;
                this.$http.get(this.$server_url + 'fichas')
                    .then(res => {
                        me.$vs.loading.close();
                        let id_asignatura = localStorage.idasignatura
                        let datos = res.data
                        me.listaDatos = datos.filter(p => p.id_asignatura == id_asignatura && p.estado == '1')
                        me.cargando = false
                    })
                    .catch(error => {
                        console.log(error)
                        me.$vs.loading.close();
                        me.cargando = false
                    })
            },
        },
    }
</script>

<style scoped>
.fd { max-width: 1100px; }
.fd-volver { margin-bottom: 12px; }
.fd-aviso { padding: 24px; text-align: center; font-size: 0.875rem; color: #64748b; }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .fd-aviso { color: #c2c6dc; }
/* ==== fin modo oscuro ==== */
</style>
