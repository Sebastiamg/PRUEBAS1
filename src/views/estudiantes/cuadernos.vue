<template>
<div class="le">
    <EncabezadoCurso titulo="Mis cuadernos" subtitulo="Abre tu cuaderno digital para practicar y escribir." icono="EditIcon" color="verde" regresar-a="/home" :con-regresar="false" />

    <!-- Buscador -->
    <div v-if="cuadernos.length > 1" class="le-barra">
        <vs-input v-if="cuadernos.length > 3" v-model="texto" icon-pack="feather" icon="icon-search" placeholder="Buscar cuaderno…" aria-label="Buscar cuaderno" class="le-buscar" />
        <ToggleVista v-model="vista" clave="cuadernos" class="le-toggle" />
    </div>

    <!-- Cargando -->
    <ul v-if="cargando" class="le-grid" :class="{ 'le-lista': vista === 'lista' }" aria-busy="true">
        <li v-for="i in 8" :key="i" class="le-esqueleto"></li>
    </ul>

    <!-- Error -->
    <vx-card v-else-if="error">
        <div class="le-estado">
            <feather-icon icon="WifiOffIcon" svgClasses="w-8 h-8" class="le-estado-icono" />
            <p class="le-estado-titulo">No pudimos cargar tus cuadernos</p>
            <p class="le-estado-detalle">Revisa tu internet e inténtalo otra vez.</p>
            <vs-button size="small" type="filled" color="primary" icon-pack="feather" icon="icon-refresh-cw" @click="getLibros()">Reintentar</vs-button>
        </div>
    </vx-card>

    <!-- Con cuadernos -->
    <template v-else-if="cuadernos.length > 0">
        <ul v-if="filtrados.length" class="le-grid" :class="{ 'le-lista': vista === 'lista' }">
            <li v-for="(item, $index) in filtrados" :key="item.idcuaderno || $index" class="le-item">
                <vx-card class="le-libro" role="button" tabindex="0" :aria-label="'Abrir ' + item.nombrecuaderno" @click="datocuaderno(item)" @keyup.enter.self="datocuaderno(item)">
                    <template slot="no-body">
                        <div class="le-int">
                            <div class="le-portada-caja">
                                <img class="le-portada" :src="portada(item)" :alt="'Portada de ' + item.nombrecuaderno" loading="lazy" @error="$event.target.style.visibility = 'hidden'">
                            </div>
                            <div class="le-libro-cuerpo">
                                <span class="le-libro-nombre">{{ item.nombrecuaderno }}</span>
                                <span v-if="item.descripcioncuaderno" class="le-libro-area">{{ item.descripcioncuaderno }}</span>
                                <div class="le-libro-pie">
                                    <vs-chip color="success">Cuaderno</vs-chip>
                                    <vs-button size="small" type="flat" color="primary" icon-pack="feather" icon="icon-arrow-right" icon-after @click.stop="datocuaderno(item)">Abrir</vs-button>
                                </div>
                            </div>
                        </div>
                    </template>
                </vx-card>
            </li>
        </ul>
        <vx-card v-else>
            <div class="le-estado">
                <feather-icon icon="SearchIcon" svgClasses="w-8 h-8" class="le-estado-icono" />
                <p class="le-estado-titulo">No encontramos ese cuaderno</p>
                <p class="le-estado-detalle">Prueba con otra palabra o mira todos tus cuadernos.</p>
                <vs-button size="small" type="flat" color="primary" @click="texto = ''">Ver todos mis cuadernos</vs-button>
            </div>
        </vx-card>
    </template>

    <!-- Sin cuadernos -->
    <vx-card v-else>
        <div class="le-estado">
            <feather-icon icon="EditIcon" svgClasses="w-8 h-8" class="le-estado-icono" />
            <p class="le-estado-titulo">Aún no tienes cuadernos</p>
            <p class="le-estado-detalle">Cuando tu colegio te asigne un cuaderno digital aparecerá aquí.</p>
        </div>
    </vx-card>
</div>
</template>

<script>
import historicoMixin from "@/mixins/historicomix";
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
import ToggleVista from '@/views/estudiantes/componentes/ToggleVista.vue'
export default {
    mixins: [historicoMixin],
    components: { EncabezadoCurso, ToggleVista },
    data() {
        return {
            vista: 'cuadricula',
            cuadernos: [],
            usuario: [],
            miusuario:[],
            codigo: '',
            texto: '',
            cargando: true,
            error: false,
        }
    },
    computed: {
        // Cuadernos que coinciden con la búsqueda (sin importar tildes ni mayúsculas)
        filtrados() {
            const q = this.normalizar(this.texto)
            if (!q) return this.cuadernos
            return this.cuadernos.filter(c => this.normalizar([c.nombrecuaderno, c.descripcioncuaderno].join(' ')).includes(q))
        },
    },
    created() {
        this.usuario = JSON.parse(localStorage.getItem('usuario'));
        this.miusuario = this.usuario;
    },
    mounted() {
        this.getLibros()
    },
    methods: {
        normalizar(t) {
            return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
        },
        portada(item) {
            return item.webcuaderno != ''
                ? this.$data_url+'archivos/upload/cuadernodigital/'+item.webcuaderno+'/portada.jpg'
                : this.$data_url+'tareas/img/'+item.portada
        },
        async getLibros() {
            let me = this;
            me.cargando = true
            me.error = false
            this.$http.get(this.$server_url+'codigosCuaderno?idusuario=' + me.usuario.idusuario)
                .then(function (response) {
                    me.cuadernos = response.data || []
                    me.cargando = false
                })
                .catch(function (error) {
                    me.cargando = false
                    me.error = true
                })
        },
        datocuaderno(url) {
            let me = this;
            //GUARDAR EN EL HISTORICO
            let h_idinstitucion = me.miusuario.institucion_idInstitucion;
            let h_idusuario = me.miusuario.idusuario;
            let h_idgrupo = me.miusuario.id_group;
            let h_idasignatura = url.asignatura_idasignatura
            let h_nombreasignatura = url.descripcioncuaderno
            let h_recursotipo = 3; //1 = libro
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'ver',
                'recurso_tipo': 'cuaderno',
                'recurso_nombre': url.nombrecuaderno,
                'recurso_detalle': 'cuaderno completo',
            }
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico) 
            localStorage.url = url.webcuaderno;
            // Nombre para la barra del lector
            localStorage.nombrecuaderno = url.nombrecuaderno || '';
            let route = me.$router.resolve({path: '/estudiante/cuaderno/digital'});
            window.open(route.href, '_blank');
        },
    },
}
</script>

<style scoped>
/* Solo acomodo: tarjetas, botones, chips y buscador son componentes de Vuexy */
.le-barra { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 18px; }
.le-buscar { flex: 1; max-width: 360px; }
.le-toggle { margin-left: auto; }

/* Grilla */
.le-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; margin: 0; padding: 0; list-style: none; }
.le-item { display: flex; }
.le-libro { width: 100%; margin-bottom: 0; cursor: pointer; transition: box-shadow 0.2s ease, transform 0.2s ease; }
.le-libro:hover { transform: translateY(-2px); box-shadow: 0 8px 22px rgba(15, 23, 42, 0.14); }
.le-libro:focus-visible { outline: 2px solid rgba(var(--vs-success), 1); outline-offset: 2px; }
.le-int { display: flex; flex-direction: column; height: 100%; border-radius: inherit; overflow: hidden; }
.le-portada-caja { display: block; background: #f1f5f9; }
.le-portada { display: block; width: 100%; aspect-ratio: 1 / 1; object-fit: cover; }
.le-libro-cuerpo { display: flex; flex: 1; flex-direction: column; gap: 6px; padding: 12px; }
.le-libro-nombre { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: 0.9rem; font-weight: 600; line-height: 1.3; }
.le-libro-area { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: 0.78rem; opacity: 0.7; }
.le-libro-pie { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; padding-top: 6px; }

/* Vista en lista: una tarjeta por fila */
.le-lista { display: flex; flex-direction: column; gap: 10px; }
.le-lista .le-libro:hover { transform: none; }
.le-lista .le-int { flex-direction: row; align-items: center; gap: 14px; padding: 10px 14px; }
.le-lista .le-portada-caja { flex-shrink: 0; width: 56px; border-radius: 8px; overflow: hidden; }
.le-lista .le-libro-cuerpo { flex-direction: row; flex-wrap: wrap; align-items: center; gap: 4px 12px; padding: 0; min-width: 0; }
.le-lista .le-libro-nombre { flex: 1 1 220px; min-width: 0; -webkit-line-clamp: 1; }
.le-lista .le-libro-area { flex: 1 1 160px; min-width: 0; -webkit-line-clamp: 1; }
.le-lista .le-libro-pie { flex: 0 0 auto; margin-top: 0; padding-top: 0; gap: 14px; }
.le-lista .le-esqueleto { aspect-ratio: auto; height: 76px; }
@media (max-width: 480px) { .le-lista .le-libro-nombre, .le-lista .le-libro-area { flex-basis: 100%; } .le-lista .le-libro-pie { flex-basis: 100%; justify-content: space-between; } }

/* Esqueletos (Vuexy no trae) */
.le-esqueleto { aspect-ratio: 3 / 4; background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 37%, #f1f5f9 63%); background-size: 400% 100%; animation: le-brillo 1.4s ease infinite; border-radius: 6px; }
@keyframes le-brillo { 0% { background-position: 100% 50%; } 100% { background-position: 0 50%; } }

/* Estados */
.le-estado { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 24px 0; text-align: center; }
.le-estado-icono { opacity: 0.5; }
.le-estado-titulo { margin: 0; font-size: 1.05rem; font-weight: 600; }
.le-estado-detalle { margin: 0; max-width: 440px; font-size: 0.9rem; line-height: 1.5; opacity: 0.7; }
.le-estado .vs-button { margin-top: 8px; }

@media (min-width: 640px) { .le-grid { grid-template-columns: repeat(3, 1fr); } }
@media (min-width: 1024px) { .le-grid { grid-template-columns: repeat(4, 1fr); } }
@media (min-width: 1280px) { .le-grid { grid-template-columns: repeat(5, 1fr); } }
@media (prefers-reduced-motion: reduce) { .le-libro, .le-esqueleto { transition: none; animation: none; } .le-libro:hover { transform: none; } }

/* ==== modo oscuro (solo lo propio: portada y esqueleto) ==== */
body.theme-dark .le-portada-caja { background: #222a5c; }
body.theme-dark .le-esqueleto { background: linear-gradient(90deg, #171e49 25%, #222a5c 37%, #171e49 63%); background-size: 400% 100%; }
/* ==== fin modo oscuro ==== */
</style>
