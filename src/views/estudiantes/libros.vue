<template>
<div class="le">
    <EncabezadoCurso titulo="Mis libros" subtitulo="Elige un libro para leerlo y hacer sus actividades." icono="BookOpenIcon" color="azul" regresar-a="/home" :con-regresar="false">
        <vs-button color="primary" type="filled" icon-pack="feather" icon="icon-plus-circle" @click="abrirModalCodigo">Activar código</vs-button>
    </EncabezadoCurso>

    <!-- Buscador -->
    <div v-if="libros.length > 1" class="le-barra">
        <vs-input v-if="libros.length > 3" v-model="texto" icon-pack="feather" icon="icon-search" placeholder="Buscar libro…" aria-label="Buscar libro" class="le-buscar" />
        <ToggleVista v-model="vista" clave="libros" class="le-toggle" />
    </div>

    <!-- Cargando -->
    <ul v-if="cargandoLibros" class="le-grid" :class="{ 'le-lista': vista === 'lista' }" aria-busy="true">
        <li v-for="i in 8" :key="i" class="le-esqueleto"></li>
    </ul>

    <!-- Con libros -->
    <template v-else-if="libros.length > 0">
        <ul v-if="filtrados.length" class="le-grid" :class="{ 'le-lista': vista === 'lista' }">
            <li v-for="item in filtrados" :key="item.idlibro" class="le-item">
                <vx-card class="le-libro" :class="{ 'le-ocupado': abriendoId === item.idlibro }" role="button" tabindex="0" :aria-label="'Abrir ' + item.nombrelibro"
                    @click="datolibro(item)" @keyup.enter.self="datolibro(item)">
                    <template slot="no-body">
                        <div class="le-int">
                            <div class="le-portada-caja">
                                <img class="le-portada" :src="portada(item)" :alt="'Portada de ' + item.nombrelibro" loading="lazy" @error="$event.target.style.visibility = 'hidden'">
                                <span v-if="abriendoId === item.idlibro" class="le-abriendo" role="status">Abriendo…</span>
                            </div>
                            <div class="le-libro-cuerpo">
                                <span class="le-libro-nombre">{{ item.nombrelibro }}</span>
                                <span v-if="item.nombreasignatura || item.descripcionlibro" class="le-libro-area">{{ item.nombreasignatura || item.descripcionlibro }}</span>
                                <div class="le-libro-pie">
                                    <vs-chip :color="esFolleto(item) ? 'warning' : 'primary'">{{ esFolleto(item) ? 'Folleto' : 'Libro' }}</vs-chip>
                                    <vs-button size="small" type="flat" color="primary" icon-pack="feather" icon="icon-arrow-right" icon-after :disabled="abriendoId === item.idlibro" @click.stop="datolibro(item)">{{ esFolleto(item) ? 'Abrir folleto' : 'Leer' }}</vs-button>
                                </div>
                            </div>
                        </div>
                    </template>
                </vx-card>
            </li>
        </ul>
        <!-- Sin resultados de la búsqueda -->
        <vx-card v-else>
            <div class="le-estado">
                <feather-icon icon="SearchIcon" svgClasses="w-8 h-8" class="le-estado-icono" />
                <p class="le-estado-titulo">No encontramos ese libro</p>
                <p class="le-estado-detalle">Prueba con otra palabra o mira todos tus libros.</p>
                <vs-button size="small" type="flat" color="primary" @click="texto = ''">Ver todos mis libros</vs-button>
            </div>
        </vx-card>
    </template>

    <!-- Sin libros -->
    <vx-card v-else>
        <div class="le-estado">
            <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg" class="le-vacio-img" role="img" aria-label="El código del libro está impreso en las primeras páginas">
            <ellipse cx="160" cy="178" rx="120" ry="9" fill="#e2e8f0" opacity="0.6"/>
            <rect x="152" y="38" width="16" height="140" fill="#bfdbfe" opacity="0.5"/>
            <g>
                <rect x="42" y="38" width="110" height="140" rx="6" fill="#ffffff" stroke="#bfdbfe" stroke-width="2"/>
                <rect x="54" y="50" width="86" height="24" rx="5" fill="#dbeafe" stroke="#2563eb" stroke-width="2" stroke-dasharray="4 3"/>
                <text x="97" y="66" text-anchor="middle" font-family="Menlo, Consolas, monospace" font-size="10" fill="#1d4ed8" font-weight="700">MLE3-XXXXX</text>
                <line x1="54" y1="90" x2="128" y2="90" stroke="#e2e8f0" stroke-width="4" stroke-linecap="round"/>
                <line x1="54" y1="104" x2="110" y2="104" stroke="#e2e8f0" stroke-width="4" stroke-linecap="round"/>
                <line x1="54" y1="118" x2="128" y2="118" stroke="#e2e8f0" stroke-width="4" stroke-linecap="round"/>
            </g>
            <g>
                <rect x="168" y="38" width="110" height="140" rx="6" fill="#ffffff" stroke="#bfdbfe" stroke-width="2"/>
                <line x1="186" y1="60" x2="260" y2="60" stroke="#e2e8f0" stroke-width="4" stroke-linecap="round"/>
                <line x1="186" y1="74" x2="248" y2="74" stroke="#e2e8f0" stroke-width="4" stroke-linecap="round"/>
                <line x1="186" y1="88" x2="260" y2="88" stroke="#e2e8f0" stroke-width="4" stroke-linecap="round"/>
                <line x1="186" y1="102" x2="230" y2="102" stroke="#e2e8f0" stroke-width="4" stroke-linecap="round"/>
            </g>
            <path d="M97 30 C 75 14, 50 12, 40 22" fill="none" stroke="#2563eb" stroke-width="2" stroke-dasharray="3 4"/>
            <circle cx="37" cy="24" r="12" fill="#2563eb"/>
            <text x="37" y="28" text-anchor="middle" font-family="Arial" font-size="13" fill="#ffffff" font-weight="700">1</text>
        </svg>
            <p class="le-estado-titulo">Aún no tienes libros agregados</p>
            <p class="le-estado-detalle">Cada libro trae un código único impreso en sus <b>primeras páginas</b>. Escríbelo aquí y tu libro aparecerá en esta pantalla.</p>
            <vs-button color="primary" type="filled" icon-pack="feather" icon="icon-plus-circle" @click="abrirModalCodigo">Activar código</vs-button>
        </div>
    </vx-card>

    <!-- Diálogo: activar código del libro -->
    <vs-popup title="Activar un libro" :active.sync="modalCodigo">
        <form class="le-form" novalidate @submit.prevent="acceptAlert">
            <vs-input ref="campoCodigo" v-model="codigo" class="w-full" label="Escribe el código de tu libro" description-text="Está impreso en las primeras páginas del libro."
                placeholder="MLE3-KJVBXXXXXX-XXX" :danger="!!errorCodigo" autocomplete="off" autocapitalize="characters" spellcheck="false" />

            <vs-alert v-if="errorCodigo" color="danger" icon-pack="feather" icon="icon-alert-circle">{{ errorCodigo }}</vs-alert>

            <!-- Si falló: pedir ayuda a soporte -->
            <div v-if="ayuda" class="le-ayuda-caja">
                <vs-alert v-if="ayudaEnviada" color="success" icon-pack="feather" icon="icon-check-circle">Listo, pediste ayuda. Soporte revisará tu código y te responderá.</vs-alert>
                <template v-else-if="ayuda.puede">
                    <p class="le-texto">Puedes corregir el código arriba. Si estás seguro de que está bien, pide ayuda y soporte lo revisará.</p>
                    <vs-textarea v-model="ticket.observacion" label="¿Quieres contarles algo más? (opcional)" height="80px" maxlength="499" />
                    <vs-button class="le-btn-ayuda" type="border" color="primary" :disabled="enviandoAyuda" @click="abrirTicket">{{ enviandoAyuda ? 'Enviando…' : 'Pedir ayuda a soporte' }}</vs-button>
                </template>
                <p v-else class="le-texto">Puedes corregir el código arriba. Ya tienes una ayuda abierta con este código: soporte la está revisando.</p>
            </div>

            <div class="le-pie">
                <vs-button type="border" color="primary" @click="cerrarModalCodigo">{{ ayudaEnviada ? 'Cerrar' : 'Cancelar' }}</vs-button>
                <vs-button button="submit" color="primary" type="filled" :disabled="!codigo || enviandoCodigo">{{ enviandoCodigo ? 'Activando…' : 'Activar código' }}</vs-button>
            </div>
        </form>
    </vs-popup>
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
            // Datos del ticket de ayuda (mismos campos que antes)
            ticket:{
                nombreInstitucion:'',
                estudiante:'',
                usuario:'',
                institucion:'',
                codigo:'',
                descripcion:'',
                observacion:'',
                cedula:'',
            },
            modalCodigo: false,
            enviandoCodigo: false,
            errorCodigo: '',
            ayuda: null,            // datos para pedir ayuda; .puede = no tiene otro ticket abierto
            ayudaEnviada: false,
            enviandoAyuda: false,
            libros: [],
            usuario: [],
            codigo: '',
            texto: '',
            abriendoId: null,
            miusuario: '',
            cargandoLibros: true,
        }
    },
    watch:{
      codigo(results){
        if(results !=""){
          const limpio = results.replace(/\s/g, "");
          if (limpio !== results) { this.codigo = limpio; return }
        }
        // Si corrige el código, vuelve el botón "Activar libro"
        if (this.ayuda && !this.ayudaEnviada) {
          this.ayuda = null
          this.errorCodigo = ''
        }
      }
    },
    computed: {
        // Libros que coinciden con la búsqueda (sin importar tildes ni mayúsculas)
        filtrados() {
            const q = this.normalizar(this.texto)
            if (!q) return this.libros
            return this.libros.filter(l => this.normalizar([l.nombrelibro, l.descripcionlibro, l.nombreasignatura].join(' ')).includes(q))
        },
    },
    created() {
        this.usuario = JSON.parse(localStorage.getItem('usuario'));
        this.miusuario = this.usuario
    },
    mounted() {
        localStorage.removeItem('pag_inicio');
        localStorage.removeItem('pag_fin');
        this.getLibros()
        document.addEventListener('keydown', this.alTeclear)
    },
    beforeDestroy() {
        document.removeEventListener('keydown', this.alTeclear)
    },
    methods: {
        // Esc cierra el modal abierto
        alTeclear(e) {
            if (e.key !== 'Escape') return
            if (this.modalCodigo && !this.enviandoCodigo) this.modalCodigo = false
        },
        normalizar(t) {
            return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
        },
        esFolleto(item) {
            return String(item.nombrelibro || '').toLowerCase().startsWith('folleto')
        },
        portada(item) {
            return item.weblibro != null
                ? this.$data_url + 'archivos/upload/libro/' + item.weblibro + '/portada.png'
                : this.$data_url + 'tareas/img/' + item.portada
        },
        abrirModalCodigo() {
            this.codigo = ''
            this.errorCodigo = ''
            this.ayuda = null
            this.ayudaEnviada = false
            this.ticket.observacion = ''
            this.modalCodigo = true
            setTimeout(() => { const el = this.$refs.campoCodigo && this.$refs.campoCodigo.$el && this.$refs.campoCodigo.$el.querySelector('input'); if (el) el.focus() }, 200)
        },
        cerrarModalCodigo() {
            this.modalCodigo = false
        },
        // Pide ayuda a soporte (POST ticket, igual que antes)
        async abrirTicket(){
            let me = this;
             if(me.ticket.codigo.length >= 25){
                me.$vs.notify({
                    color: 'primary',
                    title: 'Mensaje',
                    text: 'El codigo no puede superar los 25 caracteres.'
                    })
                return false;
            }
            if(me.ticket.observacion.length >= 500){
                me.$vs.notify({
                    color: 'primary',
                    title: 'Mensaje',
                    text: 'El motivo no puede superar los 500 caracteres.'
                    })
                return false;
            }
            let formData = new FormData();
            formData.append('cedula',               me.ticket.cedula);
            formData.append('codigo',               me.ticket.codigo);
            formData.append('institucion_id',       me.ticket.institucion);
            formData.append('usuario_id',           me.ticket.usuario);
            formData.append('group_id',             "4");
            formData.append('descripcion',          me.ticket.descripcion);
            formData.append('observacion',          me.ticket.observacion);
            formData.append('nombreInstitucion',    me.ticket.nombreInstitucion);
            formData.append('ticket_asesor',        0)
            me.enviandoAyuda = true
            this.$http.post(this.$server_url+'ticket', formData)
                .then(function (res) {
                    me.enviandoAyuda = false
                    me.ayudaEnviada = true
                    me.$vs.notify({
                        text: res.data,
                        color: 'primary',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    })
                    me.ticket.observacion = "";
                })
                .catch(function (error) {
                    me.enviandoAyuda = false
                    me.$vs.notify({ color: 'danger', title: 'No se pudo enviar', text: 'Revisa tu internet e inténtalo otra vez.' })
                })
        },
        async getLibros() {
            let me = this;
            me.cargandoLibros = true
            let region  = localStorage.region
            this.$http.get(this.$server_url+'codigos_libros_estudiante/' + me.usuario.idusuario+'/'+me.usuario.institucion_idInstitucion+'/'+localStorage.periodo_id+'/'+region+'/4')
                .then(function (response) {
                    me.libros = response.data.libros || []
                    me.cargandoLibros = false
                })
                .catch(function (error) {
                    me.cargandoLibros = false
                    me.$vs.notify({ color: 'danger', title: 'No pudimos cargar tus libros', text: 'Revisa tu internet y recarga la página.' })
                })
        },
        datoplanlector(url) {
            let me = this;
            let h_idinstitucion = me.miusuario.institucion_idInstitucion;
            let h_idusuario = me.miusuario.idusuario;
            let h_idgrupo = me.miusuario.id_group;
            let h_idasignatura = url.asignatura_idasignatura
            let h_nombreasignatura = url.nombreplanlector
            let h_recursotipo = 1; //1 = libro
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'ver',
                'recurso_tipo': 'plan lector',
                'recurso_nombre': url.descripcionplanlector,
                'recurso_detalle': '',
            }
            me.historicoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico);
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
            localStorage.url = url.webplanlector;
            localStorage.nombrelibro = url.descripcionplanlector || url.nombreplanlector || '';
            this.$router.push('/estudiante/libros/planlector');
        },
        datolibro(url) {
            let me = this;
            if (me.abriendoId) return
            localStorage.url = url.weblibro;
            localStorage.puerto = url.puerto;
            localStorage.idasignatura = url.asignatura_idasignatura
            // Nombre para la barra del lector
            localStorage.nombrelibro = url.nombrelibro || ''
            me.abriendoId = url.idlibro
            let region  = localStorage.region
            this.$http.get(this.$server_url+'menu_unidades_libros/' + url.idlibro+'/'+region)
                .then(function (response) {
                    me.unidadesLibro = response.data
                    for (let index = 0; index < me.unidadesLibro.length; index++) {
                        if (index == 0) {
                            localStorage.pag_inicio = me.unidadesLibro[index].pag_inicio
                        }
                        localStorage.pag_fin = me.unidadesLibro[index].pag_fin
                    }
                    let h_idinstitucion = me.miusuario.institucion_idInstitucion;
                    let h_idusuario = me.miusuario.idusuario;
                    let h_idgrupo = me.miusuario.id_group;
                    let h_idasignatura = url.idasignatura
                    let h_nombreasignatura = url.nombreasignatura
                    let h_recursotipo = 1; //1 = libro
                    let datoHistorico = {
                        'user_nombre': me.miusuario.nombres,
                        'user_apellido': me.miusuario.apellidos,
                        'user_email': me.miusuario.email,
                        'user_cedula': me.miusuario.cedula,
                        'recurso_accion': 'ver',
                        'recurso_tipo': 'libro',
                        'recurso_nombre': url.nombrelibro,
                        'recurso_detalle': '',
                    }
                    me.historicoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico);
                    me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
                    me.abriendoId = null
                    let route = me.$router.resolve({path: '/estudiante/libro/digital'});
                    window.open(route.href, '_blank');
                })
                .catch(function () {
                    me.abriendoId = null
                    me.$vs.notify({ color: 'danger', title: 'No pudimos abrir el libro', text: 'Revisa tu internet e inténtalo otra vez.' })
                })
        },
        // Prepara los datos del ticket cuando el código falla
        prepararAyuda(data, motivo) {
            const d = data.datosEstudiante && data.datosEstudiante[0]
            if (!d) { this.ayuda = null; return }
            this.ticket.codigo = data.codigo;
            this.ticket.usuario = data.usuario;
            this.ticket.institucion = data.institucion;
            this.ticket.descripcion = motivo;
            this.ticket.nombreInstitucion = d.nombreInstitucion;
            this.ticket.estudiante = d.estudiante;
            this.ticket.cedula = d.cedula;
            this.ayuda = { puede: data.realizarTicket == 'ok' }
        },
        // Activar el código del libro (POST codigoslibros, igual que antes)
        acceptAlert() {
          let me = this;
          if (!me.codigo) {
            me.errorCodigo = 'Escribe el código de tu libro.'
            return
          }
          let formData = new FormData();
          formData.append('codigo', me.codigo);
          formData.append('idusuario', me.usuario.idusuario);
          formData.append('id_periodo', localStorage.periodo_id);
          formData.append('id_institucion', me.usuario.institucion_idInstitucion);
          me.enviandoCodigo = true
          me.errorCodigo = ''
          me.ayuda = null
          this.$http.post(this.$server_url+'codigoslibros', formData)
            .then(function (response) {
              me.enviandoCodigo = false
              const data = response.data
              const st = String(data.status)
              if (st == '1') {
                me.modalCodigo = false
                me.codigo = ''
                me.getLibros();
                me.$vs.notify({
                    color: 'success',
                    title: '¡Listo! Tu libro ya está en Mis libros',
                    text: 'Tócalo para empezar a leer.'
                })
                return
              }
              if (st == '5') {
                me.errorCodigo = data.message || 'Este código es de una prueba, no de un libro. Busca el código del libro.'
                return
              }
              const MENSAJES = {
                '0': ['Este código ya lo usó otra persona.', 'El código ingresado, ya está en uso.'],
                '2': ['No encontramos ese código. Revisa que esté bien escrito, letra por letra (la O y el 0 se parecen).', 'El código ingresado, no existe'],
                '3': ['Este código está bloqueado.', 'El código ingresado, se encuentra bloqueado'],
                '4': ['Este código ya no está activo.', 'El código ingresado, ha sido devuelto'],
              }
              if (MENSAJES[st]) {
                // Sin datos del estudiante y con mensaje: viene del servidor (p. ej. sin periodo activo)
                if (st == '0' && data.message && !(data.datosEstudiante && data.datosEstudiante[0])) {
                  me.errorCodigo = data.message
                  return
                }
                me.errorCodigo = MENSAJES[st][0]
                me.prepararAyuda(data, MENSAJES[st][1])
                return
              }
              me.errorCodigo = 'No pudimos activar este código. Inténtalo otra vez.'
            })
            .catch(function (error) {
              me.enviandoCodigo = false
              me.errorCodigo = 'No pudimos conectarnos. Revisa tu internet e inténtalo otra vez.'
            })
        },
    },
}
</script>
<style scoped>
/* Solo acomodo: tarjetas, botones, chips, campos, avisos y el diálogo son componentes de Vuexy */
.le-barra { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 18px; }
.le-buscar { flex: 1; max-width: 360px; }
.le-toggle { margin-left: auto; }

/* Grilla de libros */
.le-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; margin: 0; padding: 0; list-style: none; }
.le-item { display: flex; }
.le-libro { width: 100%; margin-bottom: 0; cursor: pointer; transition: box-shadow 0.2s ease, transform 0.2s ease; }
.le-libro:hover { transform: translateY(-2px); box-shadow: 0 8px 22px rgba(15, 23, 42, 0.14); }
.le-libro:focus-visible { outline: 2px solid rgba(var(--vs-primary), 1); outline-offset: 2px; }
.le-ocupado { cursor: progress; pointer-events: none; }
.le-int { display: flex; flex-direction: column; height: 100%; border-radius: inherit; overflow: hidden; }
.le-portada-caja { position: relative; display: block; background: #f1f5f9; }
.le-portada { display: block; width: 100%; aspect-ratio: 1 / 1; object-fit: cover; }
.le-abriendo { position: absolute; inset: 0; display: grid; place-items: center; font-size: 0.9rem; font-weight: 600; color: #fff; background: rgba(15, 23, 42, 0.55); }
.le-libro-cuerpo { display: flex; flex: 1; flex-direction: column; gap: 6px; padding: 12px; }
.le-libro-nombre { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: 0.9rem; font-weight: 600; line-height: 1.3; }
.le-libro-area { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: 0.78rem; opacity: 0.7; }
.le-libro-pie { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; padding-top: 6px; }

/* Vista en lista: una tarjeta por fila */
.le-lista { display: flex; flex-direction: column; gap: 10px; }
.le-lista .le-libro:hover { transform: none; }
.le-lista .le-int { flex-direction: row; align-items: center; gap: 14px; padding: 10px 14px; }
.le-lista .le-portada-caja { flex-shrink: 0; width: 56px; border-radius: 8px; overflow: hidden; }
.le-lista .le-abriendo { font-size: 0.6rem; }
.le-lista .le-libro-cuerpo { flex-direction: row; flex-wrap: wrap; align-items: center; gap: 4px 12px; padding: 0; min-width: 0; }
.le-lista .le-libro-nombre { flex: 1 1 220px; min-width: 0; -webkit-line-clamp: 1; }
.le-lista .le-libro-area { flex: 1 1 160px; min-width: 0; -webkit-line-clamp: 1; }
.le-lista .le-libro-pie { flex: 0 0 auto; margin-top: 0; padding-top: 0; gap: 14px; }
.le-lista .le-esqueleto { aspect-ratio: auto; height: 76px; }
@media (max-width: 480px) { .le-lista .le-libro-nombre, .le-lista .le-libro-area { flex-basis: 100%; } .le-lista .le-libro-pie { flex-basis: 100%; justify-content: space-between; } }

/* Esqueletos (Vuexy no trae) */
.le-esqueleto { aspect-ratio: 3 / 4; background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 37%, #f1f5f9 63%); background-size: 400% 100%; animation: le-brillo 1.4s ease infinite; border-radius: 6px; }
@keyframes le-brillo { 0% { background-position: 100% 50%; } 100% { background-position: 0 50%; } }

/* Estados vacíos */
.le-estado { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 24px 0; text-align: center; }
.le-estado-icono { opacity: 0.5; }
.le-estado-titulo { margin: 0; font-size: 1.05rem; font-weight: 600; }
.le-estado-detalle { margin: 0; max-width: 440px; font-size: 0.9rem; line-height: 1.5; opacity: 0.7; }
.le-estado .vs-button { margin-top: 8px; }
.le-vacio-img { width: 100%; max-width: 240px; height: auto; margin-bottom: 8px; }

/* Diálogo */
.le-form { display: flex; flex-direction: column; gap: 16px; }
.le-ayuda-caja { display: flex; flex-direction: column; gap: 10px; }
.le-texto { margin: 0; font-size: 0.85rem; line-height: 1.45; }
.le-btn-ayuda { align-self: flex-start; }
.le-pie { display: flex; justify-content: flex-end; gap: 10px; }

@media (max-width: 480px) { .le-pie { flex-direction: column-reverse; } .le-pie .vs-button { width: 100%; } }
@media (min-width: 640px) { .le-grid { grid-template-columns: repeat(3, 1fr); } }
@media (min-width: 1024px) { .le-grid { grid-template-columns: repeat(4, 1fr); } }
@media (min-width: 1280px) { .le-grid { grid-template-columns: repeat(5, 1fr); } }
@media (prefers-reduced-motion: reduce) { .le-libro, .le-esqueleto { transition: none; animation: none; } .le-libro:hover { transform: none; } }

/* ==== modo oscuro (solo lo propio: portada y esqueleto) ==== */
body.theme-dark .le-portada-caja { background: #222a5c; }
body.theme-dark .le-esqueleto { background: linear-gradient(90deg, #171e49 25%, #222a5c 37%, #171e49 63%); background-size: 400% 100%; }
/* ==== fin modo oscuro ==== */
</style>
