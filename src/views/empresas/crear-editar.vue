<template>
    <div class="ce">
        <!-- Datos generales -->
        <section class="ce-seccion">
            <div class="ce-seccion-titulo"><i class="fas fa-building"></i> Datos generales</div>
            <div class="ce-grid">
                <div class="ce-campo ce-full">
                    <label>Nombres</label>
                    <input type="text" class="ce-input" v-model="sendEmpresa.nombre" placeholder="Nombre de la empresa" />
                </div>
                <div class="ce-campo">
                    <label>Descripción corta</label>
                    <input type="text" class="ce-input" v-model="sendEmpresa.descripcion_corta" placeholder="Descripción corta" />
                </div>
                <div class="ce-campo">
                    <label>Representante legal</label>
                    <input type="text" class="ce-input" v-model="sendEmpresa.representante" placeholder="Representante legal de la empresa" />
                </div>
                <div class="ce-campo">
                    <label>Tipo</label>
                    <v-select class="ce-select" v-model="sendEmpresa.tipo" :options="tipoActividad" label="nombre" :reduce="tipoActividad => tipoActividad.id" :clearable="false" />
                </div>
                <div class="ce-campo">
                    <label>Estado</label>
                    <div class="ce-segmento">
                        <button type="button" :class="{ activo: String(sendEmpresa.estado) === '1', 'activo-ok': String(sendEmpresa.estado) === '1' }" @click="sendEmpresa.estado = '1'">
                            <i class="fas fa-check-circle"></i> Activa
                        </button>
                        <button type="button" :class="{ activo: String(sendEmpresa.estado) === '0', 'activo-off': String(sendEmpresa.estado) === '0' }" @click="sendEmpresa.estado = '0'">
                            <i class="fas fa-ban"></i> Inactiva
                        </button>
                    </div>
                </div>
            </div>
        </section>

        <!-- Contacto -->
        <section class="ce-seccion">
            <div class="ce-seccion-titulo"><i class="fas fa-address-card"></i> Contacto y datos fiscales</div>
            <div class="ce-grid">
                <div class="ce-campo">
                    <label>Ruc</label>
                    <input type="text" class="ce-input ce-mono" v-model="sendEmpresa.ruc" placeholder="Ruc" />
                </div>
                <div class="ce-campo">
                    <label>% Acta/Guías</label>
                    <input type="number" class="ce-input" v-model="sendEmpresa.porcentaje_acta_guias" placeholder="Porcentaje acta guías" min="0" max="100" />
                </div>
                <div class="ce-campo">
                    <label>Email</label>
                    <input type="text" class="ce-input" v-model="sendEmpresa.email" placeholder="Email" />
                </div>
                <div class="ce-campo">
                    <label>Teléfono</label>
                    <input type="text" class="ce-input" v-model="sendEmpresa.telefono" placeholder="Teléfono" />
                </div>
                <div class="ce-campo ce-full">
                    <label>Dirección</label>
                    <input type="text" class="ce-input" v-model="sendEmpresa.direccion" placeholder="Dirección de la empresa" />
                </div>
            </div>
        </section>

        <!-- Perseo -->
        <section class="ce-seccion">
            <div class="ce-seccion-titulo"><i class="fas fa-cash-register"></i> Perseo</div>
            <div class="ce-grid">
                <div class="ce-campo">
                    <label>Token Local</label>
                    <input type="text" class="ce-input ce-mono" v-model="sendEmpresa.token_local" placeholder="Token Local" />
                </div>
                <div class="ce-campo">
                    <label>Token Producción</label>
                    <input type="text" class="ce-input ce-mono" v-model="sendEmpresa.token_prod" placeholder="Token Producción" />
                </div>
                <div class="ce-campo ce-full">
                    <label>Entorno Perseo</label>
                    <div class="ce-entornos">
                        <button type="button" class="ce-entorno ce-entorno-local" :class="{ activo: Number(sendEmpresa.perseo_enviroment) === 0 }" @click="sendEmpresa.perseo_enviroment = 0">
                            <i class="fa-solid fa-laptop-code"></i>
                            <span><b>Local</b><small>Entorno de desarrollo</small></span>
                        </button>
                        <button type="button" class="ce-entorno ce-entorno-prod" :class="{ activo: Number(sendEmpresa.perseo_enviroment) === 1 }" @click="sendEmpresa.perseo_enviroment = 1">
                            <i class="fa-solid fa-cloud"></i>
                            <span><b>Producción</b><small>Entorno en vivo</small></span>
                        </button>
                    </div>
                </div>
            </div>
        </section>

        <!-- Contífico -->
        <section class="ce-seccion">
            <div class="ce-seccion-titulo"><i class="fas fa-file-invoice-dollar"></i> Contífico</div>
            <div class="ce-grid">
                <div class="ce-campo">
                    <label>Contifico token</label>
                    <input type="text" class="ce-input ce-mono" v-model="sendEmpresa.contifico_api_key" placeholder="Contifico token" />
                </div>
                <div class="ce-campo">
                    <label>Contifico Pos token</label>
                    <input type="text" class="ce-input ce-mono" v-model="sendEmpresa.contifico_pos_token" placeholder="Contifico Pos token" />
                </div>
            </div>
        </section>

        <!-- Logo y guardar -->
        <section class="ce-seccion">
            <div class="ce-seccion-titulo"><i class="fas fa-image"></i> Logo</div>
            <div v-if="id == 0">
                <EmpresaUploadVue :ObjectPadre="sendEmpresa" :id="id" @f_creado="changeHandleCreate"/>
            </div>
            <div v-else>
                <EmpresaUploadVue :ObjectPadre="sendEmpresa" v-if="sendEmpresa.nombre" :id="id" @f_creado="changeHandleCreate"/>
            </div>
        </section>
    </div>
</template>

<script>
    const EmpresaUploadVue = () => import('./components/EmpresaUpload.vue');
    import vSelect from 'vue-select'
    export default {
        components: {
          'v-select': vSelect,
          EmpresaUploadVue,
        },
        data() {
            return {
                sendEmpresa:{
                    nombre:'',
                    descripcion_corta:'',
                    representante:'',
                    direccion:'',
                    ruc:'',
                    email:'',
                    telefono:'',
                    porcentaje_acta_guias:0,
                    secuencial:'',
                    estado:1,
                    tipo:0,
                    img_base64:'',
                    archivo:'',
                    url:'',
                    facturas:0,
                    notas:0,
                    token_local:'',
                    token_prod:'',
                    contifico_api_key:'',
                    contifico_pos_token:'',
                    perseo_enviroment:0,
                },
                ocultarBASE64: true,
                tipoActividad: [{
                    "id": 0,
                    "nombre": "Matriz"
                }, {
                    "id": 1,
                    "nombre": "Sucursal"
                }],
                color_boton: 'success',
            };
        },
        props: {
            id:{
                type:Number,
                default:0
            },
            ObjectSelect: {
                type: Object,
                default: function(){
                    return {}
                }
            },
            data_conf: {
                type: Object,
                default: ''
            }
        },
        created() {

        },
        mounted() {
            let me = this;
            me.start()
        },
        methods: {
          changeHandleCreate(e){
            this.$emit('f_creado', e);
          },
          start() {
            let me = this;
            //save
            if(me.id > 0 ){
              me.sendEmpresa = {
                nombre:             me.ObjectSelect.nombre,
                descripcion_corta:  me.ObjectSelect.descripcion_corta,
                representante:      me.ObjectSelect.representante,
                direccion:          me.ObjectSelect.direccion,
                ruc:                me.ObjectSelect.ruc,
                email:              me.ObjectSelect.email,
                telefono:           me.ObjectSelect.telefono,
                porcentaje_acta_guias: me.ObjectSelect.porcentaje_acta_guias || 0,
                secuencial:         me.ObjectSelect.secuencial,
                estado:             me.ObjectSelect.estado,
                tipo:               me.ObjectSelect.tipo,
                img_base64:         me.ObjectSelect.img_base64,
                archivo:            me.ObjectSelect.archivo,
                url:                me.ObjectSelect.url,
                facturas:           me.ObjectSelect.facturas,
                notas:              me.ObjectSelect.notas,
                token_local:        me.ObjectSelect.token_local,
                token_prod:         me.ObjectSelect.token_prod,
                contifico_api_key:  me.ObjectSelect.contifico_api_key,
                contifico_pos_token: me.ObjectSelect.contifico_pos_token,
                perseo_enviroment:  me.ObjectSelect.perseo_enviroment || 0,
              }
            }
            //edit
            else{
              me.sendEmpresa = {
                nombre:'',
                descripcion_corta:'',
                representante:'',
                direccion:'',
                ruc:'',
                email:'',
                telefono:'',
                porcentaje_acta_guias:0,
                secuencial:'',
                estado:1,
                tipo:0,
                img_base64:'',
                archivo:'',
                url:'',
                facturas:'0',
                notas:'0',
                token_local:'',
                token_prod:'',
                contifico_api_key:'',
                contifico_pos_token:'',
                perseo_enviroment:0,
              }
            }
          },
        }
    };
</script>

<style scoped>
.ce {
    --ce-primario: #046AE7;
    --ce-primario-suave: #e6f0fd;
    --ce-borde: #e8eaf1;
    --ce-texto: #2c3e50;
    --ce-muted: #8a91a5;
}

/* Secciones tipo tarjeta */
.ce-seccion {
    margin-bottom: 14px;
    padding: 16px 18px;
    background: #fff;
    border: 1px solid var(--ce-borde);
    border-radius: 14px;
    box-shadow: 0 4px 18px rgba(34, 41, 47, .05);
}
.ce-seccion-titulo {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 14px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--ce-borde);
    font-size: 12px;
    font-weight: 800;
    letter-spacing: .06em;
    text-transform: uppercase;
    color: var(--ce-primario);
}
.ce-seccion-titulo i { font-size: 13px; }

/* Rejilla de campos */
.ce-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px 16px;
}
.ce-full { grid-column: 1 / -1; }
.ce-campo label {
    display: block;
    margin-bottom: 5px;
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: .05em;
    text-transform: uppercase;
    color: var(--ce-muted);
}
.ce-input {
    width: 100%;
    height: 42px;
    padding: 0 14px;
    font-size: 13px;
    color: var(--ce-texto);
    border: 1px solid #e0e3ec;
    border-radius: 10px;
    background: #fbfbfe;
    outline: none;
    transition: border-color .15s, box-shadow .15s, background .15s;
}
.ce-input:focus {
    border-color: #046AE7;
    box-shadow: 0 0 0 3px rgba(4, 106, 231, .15);
    background: #fff;
}
.ce-mono { font-family: Consolas, Menlo, monospace; font-size: 12.5px; }
.ce-select >>> .vs__dropdown-toggle {
    height: 42px;
    border: 1px solid #e0e3ec;
    border-radius: 10px;
    background: #fbfbfe;
}

/* Estado */
.ce-segmento {
    display: inline-flex;
    padding: 4px;
    gap: 4px;
    background: #f3f4f8;
    border-radius: 999px;
}
.ce-segmento button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 18px;
    border: none;
    border-radius: 999px;
    background: transparent;
    font-size: 12px;
    font-weight: 700;
    color: #6b7280;
    cursor: pointer;
    transition: background .15s, color .15s, box-shadow .15s;
}
.ce-segmento button:hover { color: var(--ce-primario); }
.ce-segmento button.activo { background: #fff; box-shadow: 0 2px 8px rgba(34, 41, 47, .12); }
.ce-segmento button.activo-ok { color: #1f9d57; }
.ce-segmento button.activo-off { color: #d12e2e; }

/* Entorno de Perseo */
.ce-entornos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.ce-entorno {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 16px;
    text-align: left;
    background: #fff;
    border: 2px solid var(--ce-borde);
    border-radius: 12px;
    cursor: pointer;
    transition: border-color .15s, background .15s, box-shadow .15s, transform .1s;
}
.ce-entorno:hover { transform: translateY(-1px); }
.ce-entorno i { font-size: 22px; }
.ce-entorno b { display: block; font-size: 13px; color: var(--ce-texto); }
.ce-entorno small { font-size: 11px; color: var(--ce-muted); }
.ce-entorno-local i { color: #046AE7; }
.ce-entorno-prod i { color: #28c76f; }
.ce-entorno-local.activo { border-color: #046AE7; background: var(--ce-primario-suave); box-shadow: 0 4px 12px rgba(4, 106, 231, .22); }
.ce-entorno-prod.activo { border-color: #28c76f; background: #e5f8ed; box-shadow: 0 4px 12px rgba(40, 199, 111, .22); }

@media (max-width: 640px) {
    .ce-grid, .ce-entornos { grid-template-columns: 1fr; }
}
</style>
