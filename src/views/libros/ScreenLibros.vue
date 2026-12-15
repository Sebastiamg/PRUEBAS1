<template>
    <div class="sl">
        <!-- Encabezado -->
        <div class="sl-header">
            <div class="sl-titulo">
                <div class="sl-titulo-icono"><i class="fas fa-book"></i></div>
                <div>
                    <h3>Listado de libros</h3>
                    <span>Para crear un libro debe asignar una asignatura: un libro tiene una asignatura.</span>
                </div>
            </div>
        </div>

        <!-- Búsqueda -->
        <div class="sl-buscador-card">
            <div class="sl-buscador-titulo"><i class="feather icon-search"></i> Búsqueda</div>
            <div class="sl-buscador">
                <div class="sl-input">
                    <i class="feather icon-search"></i>
                    <input type="text" v-model="busqueda" placeholder="Buscar libro por nombre, código o serie..." autocomplete="off" @keyup.enter="LibrosBusqueda()" />
                </div>
                <button type="button" class="sl-btn-buscar" @click="LibrosBusqueda();"><i class="feather icon-search"></i> Buscar</button>
            </div>
        </div>

        <!--LISTADO-->
        <ListadoLibrosVue :arreglosLibros ="arreglosLibros" @recharge="recharge" @nuevoLibro="nuevoLibro"/>
    </div>
</template>
<script>
import ListadoLibrosVue from './libros.vue'
export default{
    data(){
        return{
            tipo:'0',
            busqueda:'',
            arreglosLibros:[],
        }
    },
    components:{
        ListadoLibrosVue,
    },
    methods:{
        recharge(e){
            let me = this;
            me.LibrosBusqueda()
        },
        nuevoLibro(e){
            let me      = this;
            me.busqueda = e
            me.LibrosBusqueda()
        },
        //para obtener el listado de las areas
        LibrosBusqueda() {
            let me = this;
            me.arreglosLibros = []
            if(me.busqueda == ""){
                me.$vs.notify({
                text:'El campo de búsqueda no pueda estar vacio',
                color:'warning',
                iconPack: 'feather',
                icon:'icon-check'})
                return
            }
            if(me.busqueda.length < 3){
                me.$vs.notify({
                text:'El campo de búsqueda tiene que ser mayor a 3 carácteres',
                color:'warning',
                iconPack: 'feather',
                icon:'icon-check'})
                return
            }
            me.$vs.loading();
            this.$http.get(this.$server_url + 'LibroBusqueda_new?tipo='+me.tipo+'&busqueda='+me.busqueda)
                .then(function (res) {
                    me.$vs.loading.close()
                    if(res.data.length == 0){
                        me.$vs.notify({
                        text:'No se encontro resultados',
                        color:'warning',
                        iconPack: 'feather',
                        icon:'icon-check'})
                    }
                    me.arreglosLibros = res.data
                })
                .catch(function (error) {
                    console.log(error + ' error');
                    me.$vs.loading.close()
                })
        },
    }
}
</script>
<style>
.busqueda{
    width:100%!important;
}

/* Búsqueda de libros (mismo patron visual que Movimientos y Empresas) */
.sl {
    --sl-primario: #046AE7;
    --sl-borde: #e8eaf1;
    --sl-texto: #2c3e50;
    --sl-muted: #8a91a5;
}
.sl-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 14px;
    margin: 12px 0 16px;
    padding: 16px 20px;
    background: #eef5fe;
    border: 1px solid #c3dafb;
    border-left: 4px solid var(--sl-primario);
    border-radius: 14px;
    box-shadow: 0 4px 18px rgba(34, 41, 47, .06);
}
.sl-titulo { display: flex; align-items: center; gap: 14px; }
.sl-titulo-icono {
    width: 44px;
    height: 44px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 20px;
    color: #fff;
    background: var(--sl-primario);
    box-shadow: 0 6px 14px rgba(4, 106, 231, .3);
}
.sl-titulo h3 { margin: 0; font-size: 17px; font-weight: 800; color: var(--sl-texto); }
.sl-titulo span { font-size: 12px; color: var(--sl-muted); }
.sl-buscador-card {
    margin-bottom: 16px;
    padding: 14px 18px;
    background: #fff;
    border: 1px solid var(--sl-borde);
    border-radius: 14px;
    box-shadow: 0 4px 18px rgba(34, 41, 47, .06);
}
.sl-buscador-titulo {
    margin-bottom: 10px;
    font-size: 12px;
    font-weight: 800;
    letter-spacing: .06em;
    text-transform: uppercase;
    color: var(--sl-muted);
}
.sl-buscador-titulo i { margin-right: 6px; color: var(--sl-primario); }
.sl-buscador { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }
.sl-input { position: relative; flex: 1; min-width: 260px; max-width: 560px; }
.sl-input i {
    position: absolute;
    left: 14px;
    top: 50%;
    transform: translateY(-50%);
    color: var(--sl-muted);
}
.sl-input input {
    width: 100%;
    height: 42px;
    padding: 0 14px 0 40px;
    font-size: 13px;
    color: var(--sl-texto);
    border: 1px solid #e0e3ec;
    border-radius: 10px;
    background: #fbfbfe;
    outline: none;
    transition: border-color .15s, box-shadow .15s;
}
.sl-input input:focus {
    border-color: #046AE7;
    box-shadow: 0 0 0 3px rgba(4, 106, 231, .15);
    background: #fff;
}
.sl-btn-buscar {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 42px;
    padding: 0 22px;
    border: none;
    border-radius: 10px;
    font-size: 13px;
    font-weight: 700;
    color: #fff;
    cursor: pointer;
    background: var(--sl-primario);
    box-shadow: 0 6px 14px rgba(4, 106, 231, .28);
    transition: transform .1s;
}
.sl-btn-buscar:hover { transform: translateY(-1px); }
</style>
