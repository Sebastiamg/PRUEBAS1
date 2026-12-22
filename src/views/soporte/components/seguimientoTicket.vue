<template>
    <div class="st">
        <encabezado-curso :titulo="'Ticket #' + ticket_id" :subtitulo="asunto" icono="MessageSquareIcon" color="azul" :regresar-a="regresarA">
            <span class="st-estado" :class="estado_ticket == '1' ? 'st-abierto' : 'st-cerrado'">{{ estado_ticket == '1' ? 'Abierto' : 'Cerrado' }}</span>
        </encabezado-curso>

        <!-- Conversación -->
        <p v-if="cargando" class="st-aviso" role="status">Cargando la conversación…</p>
        <div v-else-if="!tickets.length" class="st-vacio">
            <span class="st-vacio-icono"><feather-icon icon="MessageSquareIcon" svgClasses="w-6 h-6" /></span>
            <p class="st-vacio-titulo">No hay respuestas para mostrar</p>
        </div>
        <ul v-else class="st-hilo">
            <li v-for="(tr, indextr) in tickets" :key="indextr" class="st-msg" :class="tr.group_id == '1' ? 'st-soporte' : 'st-usuario'">
                <span class="st-avatar" aria-hidden="true"><feather-icon :icon="tr.group_id == '1' ? 'LifeBuoyIcon' : 'UserIcon'" svgClasses="w-4 h-4" /></span>
                <div class="st-burbuja">
                    <p class="st-cab">
                        <span class="st-quien">{{ tr.group_id == '1' ? 'Soporte' : (ticketAyuda == 'no' && tr.usuario ? tr.usuario : 'Tú') }}</span>
                        <span v-if="tr.group_id != '1' && tr.rol" class="st-rol">{{ tr.rol }}</span>
                        <span class="st-fecha">{{ tr.fecha }}</span>
                    </p>
                    <p class="st-texto">{{ tr.descripcion }}</p>
                </div>
            </li>
        </ul>

        <!-- Responder -->
        <div class="st-responder">
            <template v-if="estado_ticket == '1'">
                <label class="st-label" for="st-respuesta">Responder <span v-if="usuario_ticket" class="st-opc">· {{ usuario_ticket }}<template v-if="email_ticket"> ({{ email_ticket }})</template></span></label>
                <textarea id="st-respuesta" v-model="respuesta" class="st-textarea" rows="3" maxlength="499" placeholder="Escribe tu mensaje…" @keydown.ctrl.enter="respuestaTicket()"></textarea>
                <div class="st-pie">
                    <span class="st-contador" :class="{ 'st-contador-alerta': respuesta.length >= 450 }">{{ respuesta.length }} / 500</span>
                    <button type="button" class="st-btn" :disabled="enviando" @click="respuestaTicket()">
                        <feather-icon icon="SendIcon" svgClasses="w-4 h-4" /> {{ enviando ? 'Enviando…' : 'Responder' }}
                    </button>
                </div>
            </template>
            <p v-else class="st-cerrado-aviso"><feather-icon icon="LockIcon" svgClasses="w-4 h-4" /> Este ticket está cerrado: ya no se puede responder.</p>
        </div>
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
    }
},
  computed: {
        // a dónde vuelve «Regresar» si no hay historial
        regresarA() {
            const g = String(this.usuario.id_group)
            if (g == '1') return '/soporte'
            if (g == '6') return '/soporte/docente'
            return '/soporte/estudiante'
        },
  },
  methods: {
        //para obtener el listado de las respuestas de los  tickets
        getTicketsRespuesta() {
            let me = this;
            me.cargando = !me.tickets.length
            this.$http.get(this.$server_url+'ticket?RespuestaTicketAbierto=yes&ticket_id='+me.ticket_id)
                .then(function (res) {
                    me.tickets = res.data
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
                        color: 'primary',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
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
.st { color: #0f172a; max-width: 860px; }
.st-estado { padding: 4px 12px; font-size: 0.8rem; font-weight: 600; border-radius: 999px; }
.st-abierto { color: #0369a1; background: #e0f2fe; }
.st-cerrado { color: #475569; background: #f1f5f9; }
.st-aviso { margin: 28px 0; text-align: center; color: #64748b; }
.st-vacio { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 36px 16px; text-align: center; background: #fff; border: 1px dashed #cbd5e1; border-radius: 16px; }
.st-vacio-icono { display: grid; place-items: center; width: 48px; height: 48px; color: #94a3b8; background: #f1f5f9; border-radius: 999px; }
.st-vacio-titulo { margin: 0; font-weight: 600; color: #334155; }
.st-hilo { list-style: none; margin: 0 0 18px; padding: 0; display: flex; flex-direction: column; gap: 14px; }
.st-msg { display: flex; align-items: flex-start; gap: 10px; max-width: 86%; }
.st-usuario { align-self: flex-end; flex-direction: row-reverse; }
.st-avatar { flex-shrink: 0; display: grid; place-items: center; width: 34px; height: 34px; border-radius: 999px; }
.st-soporte .st-avatar { color: #0369a1; background: #e0f2fe; }
.st-usuario .st-avatar { color: #047857; background: #ecfdf5; }
.st-burbuja { padding: 10px 14px; border: 1px solid #e2e8f0; border-radius: 14px; background: #fff; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04); min-width: 0; }
.st-soporte .st-burbuja { border-top-left-radius: 4px; }
.st-usuario .st-burbuja { background: #f0fdf9; border-color: #bbf7d0; border-top-right-radius: 4px; }
.st-cab { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 10px; margin: 0 0 4px; font-size: 0.78rem; }
.st-quien { font-weight: 700; color: #0f172a; }
.st-rol { color: #64748b; }
.st-fecha { color: #94a3b8; }
.st-texto { margin: 0; font-size: 0.92rem; line-height: 1.45; color: #334155; white-space: pre-wrap; word-break: break-word; }
.st-responder { padding: 16px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04); }
.st-label { display: block; margin-bottom: 8px; font-size: 0.85rem; font-weight: 600; color: #475569; }
.st-opc { font-weight: 400; color: #94a3b8; }
.st-textarea { width: 100%; padding: 10px 12px; font-family: inherit; font-size: 0.92rem; color: #0f172a; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; outline: none; resize: vertical; }
.st-textarea:focus { border-color: #0284c7; box-shadow: 0 0 0 3px rgba(2, 132, 199, 0.15); }
.st-pie { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 10px; }
.st-contador { font-size: 0.78rem; color: #94a3b8; }
.st-contador-alerta { color: #be123c; }
.st-btn { display: inline-flex; align-items: center; gap: 6px; height: 38px; padding: 0 16px; font-family: inherit; font-size: 0.85rem; font-weight: 600; color: #fff; background: #0284c7; border: 1px solid #0284c7; border-radius: 10px; cursor: pointer; }
.st-btn:hover:not(:disabled) { background: #0369a1; }
.st-btn:disabled { opacity: 0.6; cursor: not-allowed; }
.st-cerrado-aviso { display: flex; align-items: center; gap: 8px; margin: 0; font-size: 0.9rem; color: #64748b; }
@media (max-width: 600px) { .st-msg { max-width: 100%; } }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .st { color: #ebeefd; }
body.theme-dark .st-abierto { color: hsl(201,75%,74%); background: hsla(204,94%,60%,.16); }
body.theme-dark .st-cerrado { color: #c2c6dc; background: #222a5c; }
body.theme-dark .st-aviso { color: #c2c6dc; }
body.theme-dark .st-vacio { background: #171e49; border: 1px dashed #414561; }
body.theme-dark .st-vacio-icono { color: #9aa3c7; background: #222a5c; }
body.theme-dark .st-vacio-titulo { color: #ebeefd; }
body.theme-dark .st-soporte .st-avatar { color: hsl(201,75%,74%); background: hsla(204,94%,60%,.16); }
body.theme-dark .st-usuario .st-avatar { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); }
body.theme-dark .st-burbuja { border: 1px solid #414561; background: #171e49; }
body.theme-dark .st-usuario .st-burbuja { background: hsla(162,76%,60%,.16); border-color: hsla(141,70%,60%,.45); }
body.theme-dark .st-quien { color: #ebeefd; }
body.theme-dark .st-rol { color: #c2c6dc; }
body.theme-dark .st-fecha { color: #9aa3c7; }
body.theme-dark .st-texto { color: #ebeefd; }
body.theme-dark .st-responder { background: #171e49; border: 1px solid #414561; }
body.theme-dark .st-label { color: #c2c6dc; }
body.theme-dark .st-opc { color: #9aa3c7; }
body.theme-dark .st-textarea { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .st-contador { color: #9aa3c7; }
body.theme-dark .st-contador-alerta { color: hsl(345,75%,74%); }
body.theme-dark .st-cerrado-aviso { color: #c2c6dc; }
/* ==== fin modo oscuro ==== */
</style>
