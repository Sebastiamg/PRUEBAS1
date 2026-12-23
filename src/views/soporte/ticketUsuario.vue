<template>
    <div class="tu">
        <encabezado-curso titulo="Soporte" subtitulo="Abre un ticket y sigue las respuestas del equipo de Prolipa." icono="LifeBuoyIcon" color="azul" :con-regresar="false">
            <vs-button v-if="puedeAbrir" color="primary" icon-pack="feather" icon="icon-plus" @click="ModalAbrirTicket()">Abrir ticket</vs-button>
        </encabezado-curso>

        <!-- Pestañas y búsqueda -->
        <vs-tabs v-model="tabIdx" color="primary" class="tu-tabs">
            <vs-tab v-for="t in pestanas" :key="t.valor" :label="t.nombre + ' (' + t.cantidad + ')'" @click="filtro = t.valor"></vs-tab>
        </vs-tabs>
        <div v-if="tickets.length > 4" class="tu-buscar">
            <vs-input v-model="texto" type="search" icon-pack="feather" icon="icon-search" class="w-full" placeholder="Buscar ticket…" aria-label="Buscar ticket" />
        </div>

        <div v-if="cargando" class="tu-estado" role="status">
            <p>Cargando tus tickets…</p>
            <vs-progress indeterminate color="primary"></vs-progress>
        </div>
        <vx-card v-else-if="!tickets.length" class="tu-vacio">
            <vs-avatar square size="48px" color="primary" icon-pack="feather" icon="icon-life-buoy" />
            <h5 class="mt-3">Aún no tienes tickets</h5>
            <p class="tu-desc">{{ puedeAbrir ? 'Si necesitas ayuda, pulsa «Abrir ticket» y cuéntanos qué pasa.' : 'Cuando abras uno aparecerá aquí.' }}</p>
            <vs-button v-if="puedeAbrir" color="primary" icon-pack="feather" icon="icon-plus" class="mt-3" @click="ModalAbrirTicket()">Abrir ticket</vs-button>
        </vx-card>
        <vx-card v-else-if="!visibles.length" class="tu-vacio">
            <h5>No hay tickets que coincidan</h5>
            <p class="tu-desc">Prueba con otra palabra o cambia de pestaña.</p>
        </vx-card>

        <ul v-else class="tu-lista">
            <li v-for="tr in paginados" :key="tr.ticket_id">
                <vx-card no-shadow card-border class="tu-ticket" :class="{ 'tu-ticket-nuevo': tieneNuevo(tr) }">
                    <vs-avatar square size="42px" :color="tr.estado == '1' ? 'primary' : 'success'" icon-pack="feather" :icon="tr.estado == '1' ? 'icon-message-circle' : 'icon-check-circle'" class="flex-shrink-0" />
                    <div class="tu-ticket-texto">
                        <h6 class="tu-asunto">{{ tr.descripcion }}</h6>
                        <div class="tu-meta">
                            <vs-chip transparent :color="tr.estado == '1' ? 'primary' : 'dark'" class="tu-chip">{{ tr.estado == '1' ? 'Abierto' : 'Cerrado' }}</vs-chip>
                            <span v-if="tr.codigo && tr.codigo != '0'" class="tu-dato"><feather-icon icon="HashIcon" svgClasses="w-3 h-3" /> {{ tr.codigo }}</span>
                            <span v-if="tr.ultima_hora" class="tu-dato"><feather-icon icon="ClockIcon" svgClasses="w-3 h-3" /> Último mensaje: {{ tr.ultima_hora }}</span>
                            <vs-chip v-if="tieneNuevo(tr)" transparent color="danger" class="tu-chip"><feather-icon icon="BellIcon" svgClasses="w-3 h-3" class="mr-1" /> Respuesta nueva</vs-chip>
                        </div>
                    </div>
                    <div class="tu-acciones">
                        <vs-button color="primary" type="border" icon-pack="feather" icon="icon-message-square" @click="SeguimientoTicket(tr.ticket_id,tr.descripcion,tr.usuario,tr.email,tr.estado);YaviMensaje(tr.ticket_id,tr.cantidad)">Ver respuestas</vs-button>
                        <vx-tooltip v-if="puedeAbrir && tr.estado == '1'" text="Cerrar el ticket cuando tu problema ya esté resuelto">
                            <vs-button color="primary" type="border" icon-pack="feather" icon="icon-check" @click="openConfirm(tr.ticket_id)">Cerrar ticket</vs-button>
                        </vx-tooltip>
                    </div>
                </vx-card>
            </li>
        </ul>
        <vs-pagination v-if="totalPaginas > 1" :total="totalPaginas" v-model="pagina" :max="7" class="tu-paginas"></vs-pagination>

        <!-- Modal: abrir ticket -->
        <vs-popup title="Pedir ayuda a soporte" :active="popupTicket" @update:active="cerrarNuevo">
            <div v-if="popupTicket">
                <p class="tu-desc mb-3">Cuéntanos qué pasa y te responderemos aquí mismo.</p>
                <div class="tu-grid">
                    <vs-input :label="rolNombre" :value="ticket.usuario" disabled class="w-full" />
                    <vs-input label="Institución" :value="ticket.nombreInstitucion" disabled class="w-full" />
                    <vs-input ref="motivo" v-model="ticket.descripcion" label="¿Qué te pasa? *" maxlength="199" placeholder="Ej.: No carga el libro de Matemática" autocomplete="off" :danger="intento && ticket.descripcion.trim().length < 5" danger-text="Escribe al menos 5 caracteres" class="tu-campo-ancho w-full" @keyup.enter="abrirTicket" />
                    <vs-input v-model="ticket.codigo" label="Código del libro o curso (opcional)" maxlength="19" placeholder="Si tiene que ver con un libro o curso" autocomplete="off" class="tu-campo-ancho w-full" />
                    <vs-textarea v-model="ticket.observacion" label="Más detalles (opcional)" :counter="499" maxlength="499" rows="3" height="84px" placeholder="Cuéntanos con detalle qué ocurre…" class="tu-campo-ancho" />
                </div>
                <vs-alert color="primary" icon-pack="feather" icon="icon-info" class="mt-3">Solo puedes tener un ticket abierto a la vez. Cuando se resuelva, ciérralo.</vs-alert>
                <div class="tu-pie-modal">
                    <vs-button color="primary" type="border" :disabled="enviando" @click="cerrarNuevo">Cancelar</vs-button>
                    <vs-button color="primary" icon-pack="feather" icon="icon-send" :disabled="enviando" @click="abrirTicket">{{ enviando ? 'Enviando…' : 'Enviar' }}</vs-button>
                </div>
            </div>
        </vs-popup>

        <!-- Modal: cerrar ticket -->
        <vs-popup title="Cerrar ticket" :active="modalCerrar" @update:active="cancelarCierre">
            <div v-if="modalCerrar">
                <h6 v-if="ticketModal" class="tu-modal-nombre">{{ ticketModal.descripcion }}</h6>
                <p class="my-3">¿Tu problema ya se resolvió? El ticket pasará a <b>Cerrado</b> y ya no podrás responder en él.</p>
                <vs-alert color="primary" icon-pack="feather" icon="icon-info">Si todavía necesitas ayuda, déjalo abierto y soporte te seguirá respondiendo.</vs-alert>
                <div class="tu-pie-modal">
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
        popupTicket:false,
        modalCerrar:false,
        cerrando:false,
        ticketModal:null,
        tickets:[],
        usuario:[],
        ticket_id:'',
        cargando: true,
        enviando: false,
        intento: false,
        filtro: 'todos',
        texto: '',
        pagina: 1,
        porPagina: 10,
        ticket:{
            nombreInstitucion:'',
            usuario:'',
            institucion:'',
            codigo:'',
            descripcion:'',
            observacion:'',
            cedula:'',
            idusuario:'',
        },
        cantidadTicketNotificacion:'',
        tabIdx: 0,
      }
    },
    computed: {
        // docentes y estudiantes abren y cierran sus tickets; soporte (grupo 1) solo responde
        puedeAbrir() { return !!this.usuario && String(this.usuario.id_group) !== '1' },
        rolNombre() { return String(this.usuario && this.usuario.id_group) === '6' ? 'Docente' : 'Estudiante' },
        pestanas() {
            const ab = this.tickets.filter(t => t.estado == '1').length
            return [
                { valor: 'todos', nombre: 'Todos', cantidad: this.tickets.length },
                { valor: 'abiertos', nombre: 'Abiertos', cantidad: ab },
                { valor: 'cerrados', nombre: 'Cerrados', cantidad: this.tickets.length - ab },
            ]
        },
        visibles() {
            const t = this.texto.trim().toLowerCase()
            return this.tickets.filter(x => {
                if (this.filtro === 'abiertos' && x.estado != '1') return false
                if (this.filtro === 'cerrados' && x.estado == '1') return false
                if (!t) return true
                return [x.descripcion, x.codigo].some(v => String(v || '').toLowerCase().includes(t))
            })
        },
        totalPaginas() { return Math.max(1, Math.ceil(this.visibles.length / this.porPagina)) },
        paginados() {
            const i = (this.pagina - 1) * this.porPagina
            return this.visibles.slice(i, i + this.porPagina)
        },
    },
    watch: {
        filtro() { this.pagina = 1 },
        texto() { this.pagina = 1 },
    },
    created () {
      let me = this;
      me.usuario = JSON.parse(localStorage.getItem('usuario'));
      me.getTicketsAbiertos();
    },
    methods:{
      // hay mensajes que el usuario aún no ha visto
      tieneNuevo(tr) {
        return Number(tr.cantidad_tickets_usuario) < Number(tr.cantidad)
      },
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

               this.$http.get(this.$server_url+'ticket?cantidadTicketNotificacion=yes&id='+me.usuario.idusuario)
                .then(function (res) {
                    me.cantidadTicketNotificacion = res.data && res.data[0] ? res.data[0].cantidad : 0
                })
                .catch(function (error) {
                    console.log(error + ' error');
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
        cerrarNuevo(){
            if (this.enviando) return
            this.popupTicket = false
        },
        cerrarTicket(){
            let me = this;
            if (me.cerrando) return
            me.cerrando = true
            this.$http.get(this.$server_url+"ticket?estadoChange=yes&estado=0&ticket_id="+me.ticket_id)
                .then(function (res) {
                    me.cerrando = false
                    me.modalCerrar = false
                    me.$vs.notify({
                    text:'Ticket cerrado con éxito',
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
        },
         YaviMensaje(ticket_id,cantidad){
              let me = this;

            this.$http.get(this.$server_url+"ticket?yaviMensaje=yes&ticket_id="+ticket_id+'&cantidad='+cantidad)
                .then(function (res) {
                    me.getTicketsAbiertos();
                })
                .catch(function (error) {
                    console.log(error + ' error');
                })
        },

        ModalAbrirTicket(){
            let me = this;
             this.$http.get(this.$server_url+"ticket?informacionUsuario=yes&idusuario="+me.usuario.idusuario)
                .then(function (response) {

                     if(response.data.realizarTicket == 'ok'){
                                //Para abrir un ticket
                                me.ticket.idusuario = response.data.datosEstudiante[0].idusuario;
                                me.ticket.usuario = response.data.datosEstudiante[0].usuario;
                                me.ticket.institucion = response.data.datosEstudiante[0].idInstitucion;
                                me.ticket.nombreInstitucion = response.data.datosEstudiante[0].nombreInstitucion;
                                me.ticket.cedula = response.data.datosEstudiante[0].cedula;
                                me.intento = false
                                me.popupTicket = true;
                                me.$nextTick(() => { const i = me.$refs.motivo && me.$refs.motivo.$el.querySelector('input'); if (i) i.focus() })
                    }
                    else{
                        me.$vs.notify({
                        color: 'warning',
                        title: 'Ya tienes un ticket abierto',
                        text: 'Ciérralo cuando se resuelva o responde en él antes de abrir otro.'
                        })
                    }
                })
                .catch(function (error) {
                    console.log(error + ' error');

                })
        },

           async abrirTicket(){

            let me = this;
            me.intento = true
            if (me.enviando) return false

             if(me.ticket.codigo.length >= 20){
                me.$vs.notify({
                    color: 'primary',
                    title: 'Mensaje',
                    text: 'El codigo no puede superar los 20 caracteres.'
                    })
                return false;
            }

            if(me.ticket.descripcion.length >= 200){
                me.$vs.notify({
                    color: 'primary',
                    title: 'Mensaje',
                    text: 'El motivo no puede superar los 200 caracteres.'
                    })
                return false;
            }

              if(me.ticket.observacion.length >= 500){
                me.$vs.notify({
                    color: 'primary',
                    title: 'Mensaje',
                    text: 'La descripcion del ticket debe tener máximo menos 500 caracteres.'
                    })
                return false;
            }

            if(me.ticket.descripcion.length < 5){
                me.$vs.notify({
                    color: 'primary',
                    title: 'Mensaje',
                    text: 'El motivo del ticket debe tener al menos 5 caracteres.'
                    })
                return false;
            }

            let formData = new FormData();

                formData.append('cedula',         me.ticket.cedula);
                formData.append('institucion_id', me.ticket.institucion);
                formData.append('usuario_id',     me.ticket.idusuario);
                formData.append('group_id',       String(me.usuario.id_group));
                formData.append('descripcion',    me.ticket.descripcion);
                formData.append('codigo',         me.ticket.codigo);
                formData.append('observacion',    me.ticket.observacion);
                formData.append('nombreInstitucion',me.ticket.nombreInstitucion);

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
                    me.getTicketsAbiertos();
                    me.popupTicket=false;
                    me.ticket.observacion = "";
                    me.ticket.cedula = "";
                    me.ticket.codigo = "";
                    me.ticket.institucion = "";
                    me.ticket.idusuario = "";
                    me.ticket.descripcion = "";
                })
                .catch(function (error) {
                    me.enviando = false
                    me.$vs.notify({ text: 'No se pudo enviar el ticket. Inténtalo de nuevo.', color: 'danger', iconPack: 'feather', icon: 'icon-alert-circle' })
                })

        },
    },
}
</script>

<style scoped>
/* Solo acomodo: la apariencia viene de Vuexy (vx-card, vs-tabs, vs-chip, vs-button, vs-input, vs-pagination, vs-popup) */
.tu { max-width: 1000px; }
.tu-desc { margin: 2px 0 0; font-size: 0.875rem; opacity: 0.7; }
.tu-tabs { margin-bottom: 12px; }
.tu-buscar { width: 280px; max-width: 100%; margin: 0 0 14px auto; }
.tu-estado { margin: 28px 0; text-align: center; opacity: 0.8; }
.tu-vacio { text-align: center; }
.tu-vacio >>> .vx-card__body { display: flex; flex-direction: column; align-items: center; padding: 36px 16px; }
.tu-lista { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
.tu-ticket { margin-bottom: 0; }
.tu-ticket >>> .vx-card__body { display: flex; align-items: center; gap: 14px; padding: 14px 16px; }
.tu-ticket-nuevo { border-color: rgb(var(--vs-primary)) !important; }
.tu-ticket-texto { flex: 1; min-width: 0; }
.tu-asunto { margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tu-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; margin-top: 4px; font-size: 0.8rem; }
.tu-chip { margin: 0; }
.tu-dato { display: inline-flex; align-items: center; gap: 4px; opacity: 0.75; }
.tu-acciones { flex-shrink: 0; display: flex; align-items: center; gap: 8px; }
.tu-paginas { margin-top: 14px; }
.tu-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 16px; }
.tu-campo-ancho { grid-column: 1 / -1; }
.tu-modal-nombre { margin: 0; }
.tu-pie-modal { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; margin-top: 18px; }
@media (max-width: 640px) { .tu-grid { grid-template-columns: 1fr; } .tu-ticket >>> .vx-card__body { flex-wrap: wrap; } .tu-acciones { width: 100%; justify-content: flex-end; } }
</style>
