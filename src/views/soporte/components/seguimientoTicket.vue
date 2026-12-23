<template>
    <div class="st">
        <encabezado-curso :titulo="'Ticket #' + ticket_id" :subtitulo="asunto" icono="MessageSquareIcon" color="azul" :regresar-a="regresarA">
            <vs-chip transparent :color="estado_ticket == '1' ? 'primary' : 'dark'" class="st-estado">{{ estado_ticket == '1' ? 'Abierto' : 'Cerrado' }}</vs-chip>
            <vx-tooltip v-if="puedeCerrar" text="Cierra el ticket cuando tu problema ya esté resuelto">
                <vs-button color="primary" type="border" icon-pack="feather" icon="icon-check" @click="abrirCierre">Cerrar ticket</vs-button>
            </vx-tooltip>
        </encabezado-curso>

        <!-- Conversación -->
        <div v-if="cargando" class="st-aviso" role="status">
            <p>Cargando la conversación…</p>
            <vs-progress indeterminate color="primary"></vs-progress>
        </div>
        <vx-card v-else-if="!tickets.length" class="st-vacio">
            <vs-avatar square size="48px" color="primary" icon-pack="feather" icon="icon-message-square" />
            <h5 class="mt-3">No hay respuestas para mostrar</h5>
        </vx-card>
        <ul v-else class="st-hilo">
            <li v-for="(tr, indextr) in tickets" :key="indextr" class="st-msg" :class="esSoporte(tr) ? 'st-soporte' : 'st-usuario'">
                <vs-avatar size="34px" :color="esSoporte(tr) ? 'primary' : 'success'" icon-pack="feather" :icon="esSoporte(tr) ? 'icon-life-buoy' : 'icon-user'" class="flex-shrink-0" />
                <vx-card no-shadow card-border class="st-burbuja">
                    <div class="st-cab">
                        <strong class="st-quien">{{ esSoporte(tr) ? 'Soporte' : (ticketAyuda == 'no' && tr.usuario ? tr.usuario : 'Tú') }}</strong>
                        <vs-chip v-if="!esSoporte(tr) && tr.rol" transparent color="dark" class="st-rol">{{ tr.rol }}</vs-chip>
                        <span class="st-fecha">{{ tr.fecha }}</span>
                    </div>
                    <p class="st-texto">{{ tr.descripcion }}</p>
                </vx-card>
            </li>
        </ul>

        <!-- Responder -->
        <vx-card class="st-responder">
            <template v-if="estado_ticket == '1'">
                <vs-textarea v-model="respuesta" :label="'Responder' + (usuario_ticket ? ' · ' + usuario_ticket + (email_ticket ? ' (' + email_ticket + ')' : '') : '')" :counter="500" maxlength="499" rows="3" height="100px" placeholder="Escribe tu mensaje…" @keydown.ctrl.enter="respuestaTicket()" />
                <div class="st-pie">
                    <vs-button color="primary" icon-pack="feather" icon="icon-send" :disabled="enviando" @click="respuestaTicket()">{{ enviando ? 'Enviando…' : 'Responder' }}</vs-button>
                </div>
            </template>
            <vs-alert v-else color="dark" icon-pack="feather" icon="icon-lock" class="st-cerrado-aviso">Este ticket está cerrado: ya no se puede responder.</vs-alert>
        </vx-card>

        <!-- Modal: cerrar ticket (no se cierra mientras se envía) -->
        <vs-popup title="Cerrar ticket" :active="modalCerrar" @update:active="cancelarCierre">
            <div>
                <h6 class="st-modal-nombre">{{ asunto }}</h6>
                <p class="mt-3">¿Tu problema ya se resolvió? El ticket pasará a <b>Cerrado</b> y ya no podrás responder en él.</p>
                <div class="st-pie-modal">
                    <vs-button color="primary" type="border" :disabled="cerrando" @click="cancelarCierre">Mantener abierto</vs-button>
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
data() {
    return{
        usuario:[],
        respuesta: '',
        cargando: true,
        enviando: false,
        ticket_id:0,
        asunto:'',
        tickets:[],
        usuario_ticket:'',
        email_ticket:'',
        estado_ticket:'',
        ticketAyuda:'',
        modalCerrar:false,
        cerrando:false,
    }
},
  computed: {
        // docentes y estudiantes cierran su propio ticket; soporte (1 y 11) no
        puedeCerrar() {
            const g = String(this.usuario.id_group)
            return this.estado_ticket == '1' && g != '1' && g != '11'
        },
        // a dónde vuelve «Regresar» si no hay historial
        regresarA() {
            const g = String(this.usuario.id_group)
            if (g == '1') return '/soporte'
            if (g == '6') return '/soporte/docente'
            return '/soporte/estudiante'
        },
  },
  methods: {
        esSoporte(tr) { return tr.group_id == '1' || tr.group_id == '11' },
        abrirCierre() {
            this.modalCerrar = true
        },
        cancelarCierre() {
            if (this.cerrando) return
            this.modalCerrar = false
        },
        cerrarTicket() {
            let me = this
            if (me.cerrando) return
            me.cerrando = true
            this.$http.get(this.$server_url+'ticket?estadoChange=yes&estado=0&ticket_id='+me.ticket_id)
                .then(function () {
                    me.cerrando = false
                    me.modalCerrar = false
                    me.estado_ticket = '0'
                    localStorage.setItem('estado_ticket', '0')
                    me.$vs.notify({ text: 'Ticket cerrado con éxito', color: 'success', iconPack: 'feather', icon: 'icon-check' })
                })
                .catch(function (error) {
                    console.log(error + ' error')
                    me.cerrando = false
                    me.$vs.notify({ text: 'No se pudo cerrar el ticket. Inténtalo de nuevo.', color: 'danger', iconPack: 'feather', icon: 'icon-alert-circle' })
                })
        },
        //para obtener el listado de las respuestas de los  tickets
        getTicketsRespuesta() {
            let me = this;
            me.cargando = !me.tickets.length
            this.$http.get(this.$server_url+'ticket?RespuestaTicketAbierto=yes&ticket_id='+me.ticket_id)
                .then(function (res) {
                    // el back responde lo más reciente primero: en el chat va al final, junto a la caja de respuesta
                    me.tickets = Array.isArray(res.data) ? res.data.slice().reverse() : []
                    me.cargando = false
                })
                .catch(function (error) {
                    console.log(error + ' error');
                    me.cargando = false
                })
        },
        respuestaTicket(){
          let me = this;
            if(me.enviando) return false;
            if(me.respuesta.length >= 500){
                me.$vs.notify({
                    color: 'primary',
                    title: 'Mensaje',
                    text: 'El motivo del ticket debe tener un maximo de 500 caracteres'
                    })
                return false;
            }
             if(me.respuesta.length < 2){
                me.$vs.notify({
                    color: 'primary',
                    title: 'Mensaje',
                    text: 'El motivo del ticket debe tener al menos 2 caracteres.'
                    })
                return false;
            }
            let formData = new FormData();
            formData.append('ticket_id',      me.ticket_id);
            formData.append('descripcion',    me.respuesta);
            formData.append('soporte'         ,"yes");
            formData.append('usuario_id',     me.usuario.idusuario);
            formData.append('group_id',       me.usuario.id_group);
            me.enviando = true
            this.$http.post(this.$server_url+'ticket', formData)
                .then(function (res) {
                    me.enviando = false
                    me.$vs.notify({
                        text: res.data,
                        color: 'success',
                        iconPack: 'feather',
                        icon: 'icon-check'
                    })
                    me.respuesta = "";
                    if(me.usuario.id_group == '1'){
                        me.estado_ticket = localStorage.getItem("estado_ticket");
                    }else{
                        me.estadoTicket();
                    }
                    me.getTicketsRespuesta();
                })
                .catch(function (error) {
                    me.enviando = false
                })
        },
        estadoTicket(){
            let me = this;
            this.$http.get(this.$server_url+`getInfoTicket/${me.ticket_id}`)
             .then(function (res) {
              if(res.data.length == 0){
                  return false;
              }
              me.estado_ticket = res.data[0].estado
              })
              .catch(function (error) {
                  console.log(error + ' error');
              })
        }
  },
  created () {
      let me =this;
      me.usuario = JSON.parse(localStorage.getItem('usuario'));
      me.ticket_id = localStorage.getItem("ticket_id");
      me.asunto = localStorage.getItem("asunto");
      me.usuario_ticket = localStorage.getItem("usuario_ticket");
      me.email_ticket = localStorage.getItem("email_ticket");
      me.ticketAyuda = localStorage.getItem("ticketAyuda");
      // el estado de la lista ya se conoce: se muestra sin esperar
      me.estado_ticket = localStorage.getItem("estado_ticket");
      if(me.usuario.id_group != '1'){
          me.estadoTicket();
      }
      me.getTicketsRespuesta();
  },
}
</script>

<style scoped>
/* Solo acomodo: la apariencia viene de Vuexy (vx-card, vs-avatar, vs-chip, vs-textarea, vs-button, vs-popup) */
.st { max-width: 860px; }
.st-estado { margin: 0 8px 0 0; }
.st-aviso { margin: 28px 0; text-align: center; opacity: 0.8; }
.st-vacio { text-align: center; }
.st-vacio >>> .vx-card__body { display: flex; flex-direction: column; align-items: center; padding: 36px 16px; }
.st-hilo { list-style: none; margin: 0 0 18px; padding: 0; display: flex; flex-direction: column; gap: 14px; }
.st-msg { display: flex; align-items: flex-start; gap: 10px; max-width: 86%; }
.st-usuario { align-self: flex-end; flex-direction: row-reverse; }
.st-burbuja { min-width: 0; margin-bottom: 0; }
.st-burbuja >>> .vx-card__body { padding: 10px 14px; }
.st-usuario .st-burbuja { border-color: rgba(var(--vs-success), 0.5); }
.st-cab { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 10px; margin: 0 0 4px; font-size: 0.78rem; }
.st-rol { margin: 0; }
.st-fecha { opacity: 0.6; }
.st-texto { margin: 0; font-size: 0.92rem; line-height: 1.45; white-space: pre-wrap; word-break: break-word; }
.st-pie { display: flex; justify-content: flex-end; margin-top: 10px; }
.st-cerrado-aviso { margin: 0; }
.st-modal-nombre { margin: 0; }
.st-pie-modal { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; margin-top: 18px; }
@media (max-width: 600px) { .st-msg { max-width: 100%; } }
</style>
