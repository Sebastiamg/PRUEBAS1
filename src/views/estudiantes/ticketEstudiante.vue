<template>
    <div class="so">
        <!-- Encabezado de página: solo cuando no va embebido en una tarjeta -->
        <encabezado-curso v-if="!embebido" titulo="Mis tickets" subtitulo="Reporta un problema y sigue las respuestas de soporte." icono="LifeBuoyIcon" color="azul" regresar-a="/home" />

        <!-- Esqueleto de carga -->
        <ul v-if="cargando" class="so-lista" aria-hidden="true">
            <li v-for="n in 2" :key="'sk' + n">
                <vx-card no-shadow card-border class="so-ticket">
                    <span class="so-sk so-sk-circulo"></span>
                    <span class="so-sk-col"><span class="so-sk so-sk-linea"></span><span class="so-sk so-sk-linea so-sk-corta"></span></span>
                </vx-card>
            </li>
        </ul>

        <template v-else-if="tickets.length > 0">
            <vs-alert color="primary" icon-pack="feather" icon="icon-info" class="so-ayuda">Soporte te responde aquí. Cuando tu problema se resuelva, cierra el ticket.</vs-alert>

            <ul class="so-lista">
                <li v-for="tr in visibles" :key="tr.ticket_id">
                    <vx-card no-shadow card-border class="so-ticket">
                        <vs-avatar square size="36px" :color="tr.estado == '1' ? 'warning' : 'success'" icon-pack="feather" :icon="tr.estado == '1' ? 'icon-message-circle' : 'icon-check-circle'" class="flex-shrink-0" />
                        <div class="so-texto">
                            <h6 class="so-asunto" :title="tr.descripcion">{{ tr.descripcion }}</h6>
                            <div class="so-meta">
                                <vs-chip transparent :color="tr.estado == '1' ? 'warning' : 'dark'" class="so-chip">{{ tr.estado == '1' ? 'Abierto' : 'Cerrado' }}</vs-chip>
                                <vs-chip v-if="Number(tr.cantidad) > 0" transparent color="success" class="so-chip">Soporte respondió ({{ tr.cantidad }})</vs-chip>
                                <span v-else class="so-dato">Sin respuesta aún</span>
                                <span class="so-dato">{{ tr.fecha_ticket }}</span>
                            </div>
                        </div>
                        <div class="so-acciones">
                            <vx-tooltip text="Ver la conversación con soporte">
                                <vs-button color="primary" type="border" size="small" icon-pack="feather" icon="icon-eye" @click="SeguimientoTicket(tr.ticket_id,tr.descripcion,tr.usuario,tr.email,tr.estado)">Ver</vs-button>
                            </vx-tooltip>
                            <vx-tooltip v-if="tr.estado == '1'" text="Cerrar ticket">
                                <vs-button color="primary" type="border" size="small" icon-pack="feather" icon="icon-check" aria-label="Cerrar ticket" @click="openConfirm(tr.ticket_id)"></vs-button>
                            </vx-tooltip>
                        </div>
                    </vx-card>
                </li>
            </ul>

            <vs-button v-if="tickets.length > limite" color="primary" type="flat" class="so-mas" @click="verTodos = !verTodos">
                {{ verTodos ? 'Ver menos' : 'Ver todos (' + tickets.length + ')' }}
            </vs-button>
        </template>

        <div v-else class="so-vacio">
            <vs-avatar square size="44px" color="primary" icon-pack="feather" icon="icon-life-buoy" />
            <h6 class="mt-3">No tienes tickets por ahora</h6>
            <p class="so-suave">Si algo no funciona, tu pedido de ayuda aparecerá aquí con su estado.</p>
        </div>

        <!-- Modal: cerrar ticket (no se cierra mientras se envía) -->
        <vs-popup title="Cerrar pedido de ayuda" :active="modalCerrar" @update:active="cancelarCierre">
            <div v-if="modalCerrar">
                <h6 v-if="ticketModal" class="so-modal-nombre">{{ ticketModal.descripcion }}</h6>
                <p class="my-3">¿Tu problema ya se resolvió? El ticket pasará a <b>Cerrado</b> y ya no podrás responder en él.</p>
                <vs-alert color="primary" icon-pack="feather" icon="icon-info">Si todavía necesitas ayuda, déjalo abierto y soporte te seguirá respondiendo.</vs-alert>
                <div class="so-pie-modal">
                    <vs-button color="primary" type="flat" :disabled="cerrando" @click="cancelarCierre">Mantener abierto</vs-button>
                    <vs-button color="primary" icon-pack="feather" icon="icon-check" :disabled="cerrando" @click="cerrarTicket">{{ cerrando ? 'Cerrando…' : 'Cerrar ticket' }}</vs-button>
                </div>
            </div>
        </vs-popup>
    </div>
</template>

<script>
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
export default {
    components: { EncabezadoCurso },
    props: {
        // true: va dentro de una tarjeta (inicio); false: pantalla propia con encabezado
        embebido: { type: Boolean, default: true },
        // cuántos tickets se ven antes de «Ver todos»
        limite: { type: Number, default: 4 },
    },
    data() {
      return{
        tickets:[],
        usuario:[],
        ticket_id:'',
        cargando: true,
        verTodos: false,
        // modal de cierre
        modalCerrar: false,
        cerrando: false,
        ticketModal: null,
      }
    },
    computed: {
        visibles() {
            return this.verTodos ? this.tickets : this.tickets.slice(0, this.limite)
        },
    },
      created () {

      let me = this;
      me.usuario = JSON.parse(localStorage.getItem('usuario'));
      me.getTicketsAbiertos();
    },
    methods:{
      //para obtener el listado de los tickets
        getTicketsAbiertos() {
            let me = this;
            me.cargando = !me.tickets.length

            this.$http.get(this.$server_url+'ticket/'+me.usuario.idusuario)
                .then(function (res) {
                    me.tickets = res.data
                    me.cargando = false
                })
                .catch(function (error) {
                    console.log(error + ' error');
                    me.cargando = false
                })
        },
        //para dar seguimiento al ticket
        SeguimientoTicket(ticket_id,asunto,usuario,email,estado){
            let me = this;

            localStorage.setItem("ticket_id",ticket_id);
            localStorage.setItem("asunto",asunto);
            localStorage.setItem("usuario_ticket",usuario);
            localStorage.setItem("email_ticket",email);
            localStorage.setItem("estado_ticket",estado);
            localStorage.setItem("ticketAyuda","yes");
            me.$router.push('/usuario/ticket/abierto/');

        },

        openConfirm(ticket_id){
            let me =this;

            me.ticket_id = ticket_id;
            me.ticketModal = me.tickets.find(t => t.ticket_id == ticket_id) || null
            me.modalCerrar = true
      },
        cancelarCierre(){
            if (this.cerrando) return
            this.modalCerrar = false
        },
        cerrarTicket(){

             let me = this;
            me.cerrando = true

            this.$http.get(this.$server_url+"ticket?estadoChange=yes&estado=0&ticket_id="+me.ticket_id)
                .then(function (res) {

                    me.cerrando = false
                    me.modalCerrar = false
                    me.$vs.notify({
                    text:'Ticket cambiado con exito',
                    color:'success',
                    iconPack: 'feather',
                    icon:'icon-check'})

                    me.getTicketsAbiertos();
                })
                .catch(function (error) {
                    console.log(error + ' error');
                    me.cerrando = false
                    me.$vs.notify({ text: 'No se pudo cerrar el ticket. Inténtalo de nuevo.', color: 'danger', iconPack: 'feather', icon: 'icon-alert-circle' })

                })
        }
    },
}
</script>

<style scoped>
/* Solo acomodo: la apariencia viene de Vuexy (vx-card, vs-chip, vs-avatar, vs-button, vs-popup) */
.so-ayuda { margin-bottom: 12px; }
.so-lista { display: flex; flex-direction: column; gap: 8px; margin: 0; padding: 0; list-style: none; }
.so-ticket { margin-bottom: 0; }
.so-ticket >>> .vx-card__body { display: flex; align-items: center; gap: 10px; padding: 10px 12px; }
.so-texto { flex: 1; min-width: 0; }
.so-asunto { margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.so-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 8px; margin-top: 3px; font-size: 0.72rem; }
.so-chip { margin: 0; }
.so-dato, .so-suave { opacity: 0.65; }
.so-acciones { display: flex; flex-shrink: 0; align-items: center; gap: 6px; }
.so-mas { display: flex; align-items: center; justify-content: center; width: 100%; margin-top: 10px; }
.so-vacio { padding: 24px 12px; text-align: center; }
.so-modal-nombre { margin: 0; }
.so-pie-modal { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; margin-top: 18px; }
/* esqueletos */
.so-sk { display: block; background: linear-gradient(90deg, rgba(120, 130, 160, 0.12) 25%, rgba(120, 130, 160, 0.24) 50%, rgba(120, 130, 160, 0.12) 75%); background-size: 200% 100%; border-radius: 8px; animation: so-brillo 1.3s ease-in-out infinite; }
.so-sk-circulo { flex-shrink: 0; width: 36px; height: 36px; border-radius: 10px; }
.so-sk-col { display: flex; flex: 1; flex-direction: column; gap: 6px; }
.so-sk-linea { height: 12px; }
.so-sk-corta { width: 50%; }
@keyframes so-brillo { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
@media (prefers-reduced-motion: reduce) { .so-sk { animation: none; } }
@media (max-width: 420px) { .so-ticket >>> .vx-card__body { flex-wrap: wrap; } .so-acciones { width: 100%; justify-content: flex-end; } }
</style>
