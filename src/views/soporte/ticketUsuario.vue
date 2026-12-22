<template>
    <div class="tu">
        <encabezado-curso titulo="Soporte" subtitulo="Abre un ticket y sigue las respuestas del equipo de Prolipa." icono="LifeBuoyIcon" color="azul" :con-regresar="false">
            <button v-if="usuario.id_group == '6'" type="button" class="tu-btn tu-btn-pri" @click="ModalAbrirTicket()">
                <feather-icon icon="PlusIcon" svgClasses="w-4 h-4" /> Abrir ticket
            </button>
        </encabezado-curso>

        <!-- Pestañas y búsqueda -->
        <div class="tu-barra">
            <div class="tu-tabs" role="tablist">
                <button v-for="t in pestanas" :key="t.valor" type="button" role="tab" class="tu-tab" :class="{ 'tu-tab-activa': filtro === t.valor }" :aria-selected="String(filtro === t.valor)" @click="filtro = t.valor">
                    {{ t.nombre }} <span class="tu-cuenta">{{ t.cantidad }}</span>
                </button>
            </div>
            <div v-if="tickets.length > 4" class="tu-buscar">
                <feather-icon icon="SearchIcon" svgClasses="w-4 h-4" class="tu-buscar-icono" />
                <input v-model="texto" type="search" class="tu-buscar-input" placeholder="Buscar ticket…" aria-label="Buscar ticket">
            </div>
        </div>

        <p v-if="cargando" class="tu-estado" role="status">Cargando tus tickets…</p>
        <div v-else-if="!tickets.length" class="tu-vacio">
            <span class="tu-vacio-icono"><feather-icon icon="LifeBuoyIcon" svgClasses="w-6 h-6" /></span>
            <p class="tu-vacio-titulo">Aún no tienes tickets</p>
            <p class="tu-desc">{{ usuario.id_group == '6' ? 'Si necesitas ayuda, pulsa «Abrir ticket» y cuéntanos qué pasa.' : 'Cuando abras uno aparecerá aquí.' }}</p>
        </div>
        <div v-else-if="!visibles.length" class="tu-vacio">
            <p class="tu-vacio-titulo">No hay tickets que coincidan</p>
            <p class="tu-desc">Prueba con otra palabra o cambia de pestaña.</p>
        </div>

        <ul v-else class="tu-lista">
            <li v-for="tr in paginados" :key="tr.ticket_id" class="tu-ticket" :class="{ 'tu-ticket-nuevo': tieneNuevo(tr) }">
                <span class="tu-ticket-icono" :class="tr.estado == '1' ? 'tu-abierto-ico' : 'tu-cerrado-ico'"><feather-icon :icon="tr.estado == '1' ? 'MessageCircleIcon' : 'CheckCircleIcon'" svgClasses="w-5 h-5" /></span>
                <div class="tu-ticket-texto">
                    <p class="tu-asunto">{{ tr.descripcion }}</p>
                    <p class="tu-meta">
                        <span class="tu-estadochip" :class="tr.estado == '1' ? 'tu-abierto' : 'tu-cerrado'">{{ tr.estado == '1' ? 'Abierto' : 'Cerrado' }}</span>
                        <span v-if="tr.codigo && tr.codigo != '0'" class="tu-dato"><feather-icon icon="HashIcon" svgClasses="w-3 h-3" /> {{ tr.codigo }}</span>
                        <span v-if="tr.ultima_hora" class="tu-dato"><feather-icon icon="ClockIcon" svgClasses="w-3 h-3" /> Último mensaje: {{ tr.ultima_hora }}</span>
                        <span v-if="tieneNuevo(tr)" class="tu-nuevo"><feather-icon icon="BellIcon" svgClasses="w-3 h-3" /> Respuesta nueva</span>
                    </p>
                </div>
                <div class="tu-acciones">
                    <button type="button" class="tu-btn tu-btn-sec" @click="SeguimientoTicket(tr.ticket_id,tr.descripcion,tr.usuario,tr.email,tr.estado);YaviMensaje(tr.ticket_id,tr.cantidad)">
                        <feather-icon icon="MessageSquareIcon" svgClasses="w-4 h-4" /> Ver respuestas
                    </button>
                    <button v-if="usuario.id_group == '6' && tr.estado == '1'" type="button" class="tu-btn tu-btn-cerrar" title="Cerrar el ticket cuando tu problema ya esté resuelto" @click="openConfirm(tr.ticket_id)">
                        <feather-icon icon="CheckIcon" svgClasses="w-4 h-4" /> Cerrar ticket
                    </button>
                </div>
            </li>
        </ul>
        <div v-if="totalPaginas > 1" class="tu-paginas" role="navigation" aria-label="Paginación">
            <button type="button" class="tu-pag" :disabled="pagina === 1" aria-label="Página anterior" @click="pagina--"><feather-icon icon="ChevronLeftIcon" svgClasses="w-4 h-4" /></button>
            <span class="tu-desc">Página {{ pagina }} de {{ totalPaginas }}</span>
            <button type="button" class="tu-pag" :disabled="pagina === totalPaginas" aria-label="Página siguiente" @click="pagina++"><feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" /></button>
        </div>

        <!-- Abrir ticket -->
        <vs-popup class="tu-popup" title="Abrir ticket" :active.sync="popupTicket">
            <form class="tu-form" novalidate @submit.prevent="abrirTicket">
                <div class="tu-grid">
                    <div class="tu-campo">
                        <label class="tu-label" for="tu-docente">Docente</label>
                        <input id="tu-docente" type="text" class="tu-input tu-input-bloqueado" :value="ticket.usuario" disabled>
                    </div>
                    <div class="tu-campo">
                        <label class="tu-label" for="tu-inst">Institución</label>
                        <input id="tu-inst" type="text" class="tu-input tu-input-bloqueado" :value="ticket.nombreInstitucion" disabled>
                    </div>
                    <div class="tu-campo">
                        <label class="tu-label" for="tu-codigo">Código <span class="tu-opc">(opcional)</span></label>
                        <input id="tu-codigo" v-model="ticket.codigo" type="text" class="tu-input" maxlength="20" placeholder="Código del curso o del libro" autocomplete="off">
                    </div>
                    <div class="tu-campo">
                        <label class="tu-label" for="tu-motivo">Motivo del ticket *</label>
                        <input id="tu-motivo" ref="motivo" v-model="ticket.descripcion" type="text" class="tu-input" :class="{ 'tu-input-error': intento && ticket.descripcion.trim().length < 5 }" maxlength="199" placeholder="Ej.: No carga el libro de Matemática" autocomplete="off">
                        <span v-if="intento && ticket.descripcion.trim().length < 5" class="tu-error">Escribe al menos 5 caracteres</span>
                    </div>
                    <div class="tu-campo tu-campo-ancho">
                        <label class="tu-label" for="tu-mensaje">Mensaje <span class="tu-opc">(opcional)</span></label>
                        <textarea id="tu-mensaje" v-model="ticket.observacion" class="tu-input tu-textarea" rows="4" maxlength="499" placeholder="Cuéntanos con detalle qué ocurre…"></textarea>
                        <span class="tu-contador">{{ ticket.observacion.length }} / 500</span>
                    </div>
                </div>
                <div class="tu-pie">
                    <button type="button" class="tu-btn tu-btn-sec" @click="popupTicket = false">Cancelar</button>
                    <button type="submit" class="tu-btn tu-btn-pri" :disabled="enviando"><feather-icon icon="SendIcon" svgClasses="w-4 h-4" /> {{ enviando ? 'Enviando…' : 'Abrir ticket' }}</button>
                </div>
            </form>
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
      }
    },
    computed: {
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
                    me.cantidadTicketNotificacion = res.data[0].cantidad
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
            me.$vs.dialog({
                type:'confirm',
                color: 'danger',
                title: `Cerrar ticket`,
                text: 'Cierra el ticket si tu problema ya se resolvió. Una vez cerrado ya no podrás responder en él. ¿Deseas cerrarlo?',
                acceptText: 'Sí, cerrar',
                cancelText: 'Cancelar',
                accept:me.cerrarTicket
            })
      },
        cerrarTicket(){
             let me = this;
            me.$vs.loading();

            this.$http.get(this.$server_url+"ticket?estadoChange=yes&estado=0&ticket_id="+me.ticket_id)
                .then(function (res) {

                    me.$vs.loading.close()
                    me.$vs.notify({
                    text:'Ticket cambiado con exito',
                    color:'success',
                    iconPack: 'feather',
                    icon:'icon-check'})

                    me.getTicketsAbiertos();
                })
                .catch(function (error) {
                    console.log(error + ' error');
                    me.$vs.loading.close()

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
                                me.$nextTick(() => { if (me.$refs.motivo) me.$refs.motivo.focus() })
                    }
                    else{
                        me.$vs.notify({
                        color: 'primary',
                        title: 'Mensaje',
                        text: 'Tiene un ticket abierto.'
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
                formData.append('group_id',       "6");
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
                        color: 'primary',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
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
                .catch(function (error) { me.enviando = false })

        },
    },
}
</script>

<style scoped>
.tu { color: #0f172a; max-width: 1000px; }
.tu-desc { margin: 2px 0 0; font-size: 0.875rem; color: #64748b; }
.tu-btn { display: inline-flex; align-items: center; gap: 6px; height: 38px; padding: 0 14px; font-family: inherit; font-size: 0.85rem; font-weight: 600; border-radius: 10px; cursor: pointer; transition: background 0.15s ease, border-color 0.15s ease; }
.tu-btn:disabled { opacity: 0.6; cursor: not-allowed; }
.tu-btn-pri { color: #fff; background: #0284c7; border: 1px solid #0284c7; }
.tu-btn-pri:hover:not(:disabled) { background: #0369a1; border-color: #0369a1; }
.tu-btn-sec { color: #0369a1; background: #fff; border: 1px solid #bae6fd; }
.tu-btn-sec:hover { background: #f0f9ff; border-color: #7dd3fc; }
.tu-barra { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 16px; border-bottom: 1px solid #e2e8f0; }
.tu-tabs { display: flex; gap: 4px; overflow-x: auto; scrollbar-width: none; }
.tu-tabs::-webkit-scrollbar { display: none; }
.tu-tab { display: inline-flex; align-items: center; gap: 8px; flex-shrink: 0; margin-bottom: -1px; padding: 10px 16px; font-size: 0.9rem; font-weight: 500; color: #64748b; background: none; border: 0; border-bottom: 2px solid transparent; cursor: pointer; }
.tu-tab:hover { color: #0f172a; }
.tu-tab-activa { color: #0369a1; border-bottom-color: #0284c7; font-weight: 600; }
.tu-cuenta { padding: 0 7px; font-size: 0.72rem; font-weight: 600; line-height: 1.4rem; color: #0369a1; background: #e0f2fe; border-radius: 999px; }
.tu-buscar { position: relative; width: 260px; max-width: 100%; margin-bottom: 6px; }
.tu-buscar .tu-buscar-icono { position: absolute !important; display: flex; left: 12px; top: 50%; transform: translateY(-50%); color: #94a3b8; pointer-events: none; }
.tu-buscar-input { width: 100%; height: 36px; padding: 0 12px 0 36px; font-family: inherit; font-size: 0.875rem; color: #0f172a; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; outline: none; }
.tu-buscar-input:focus { border-color: #0284c7; box-shadow: 0 0 0 3px rgba(2, 132, 199, 0.15); }
.tu-estado { margin: 28px 0; text-align: center; color: #64748b; }
.tu-vacio { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 36px 16px; text-align: center; background: #fff; border: 1px dashed #cbd5e1; border-radius: 16px; }
.tu-vacio-icono { display: grid; place-items: center; width: 48px; height: 48px; color: #94a3b8; background: #f1f5f9; border-radius: 999px; }
.tu-vacio-titulo { margin: 0; font-weight: 600; color: #334155; }
.tu-lista { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
.tu-ticket { display: flex; align-items: center; gap: 14px; padding: 14px 16px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04); transition: border-color 0.15s ease; }
.tu-ticket:hover { border-color: #cbd5e1; }
.tu-ticket-nuevo { border-color: #7dd3fc; background: #f8fcff; }
.tu-ticket-icono { flex-shrink: 0; display: grid; place-items: center; width: 42px; height: 42px; border-radius: 12px; }
.tu-abierto-ico { color: #0369a1; background: #e0f2fe; }
.tu-cerrado-ico { color: #047857; background: #ecfdf5; }
.tu-ticket-texto { flex: 1; min-width: 0; }
.tu-asunto { margin: 0; font-size: 0.95rem; font-weight: 600; color: #0f172a; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tu-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; margin: 4px 0 0; font-size: 0.8rem; color: #64748b; }
.tu-dato { display: inline-flex; align-items: center; gap: 4px; }
.tu-estadochip { padding: 1px 9px; font-size: 0.72rem; font-weight: 600; border-radius: 999px; }
.tu-abierto { color: #0369a1; background: #e0f2fe; }
.tu-cerrado { color: #475569; background: #f1f5f9; }
.tu-nuevo { display: inline-flex; align-items: center; gap: 4px; font-weight: 600; color: #be123c; }
.tu-acciones { flex-shrink: 0; display: flex; align-items: center; gap: 8px; }
.tu-btn-cerrar { color: #475569; background: #fff; border: 1px solid #e2e8f0; }
.tu-btn-cerrar:hover { color: #be123c; background: #fff1f2; border-color: #fecdd3; }
.tu-paginas { display: flex; align-items: center; justify-content: center; gap: 12px; margin-top: 14px; }
.tu-pag { display: grid; place-items: center; width: 34px; height: 34px; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; cursor: pointer; }
.tu-pag:hover:not(:disabled) { background: #f1f5f9; }
.tu-pag:disabled { opacity: 0.4; cursor: not-allowed; }
.tu-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 16px; }
.tu-campo { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.tu-campo-ancho { grid-column: 1 / -1; }
.tu-label { font-size: 0.8rem; font-weight: 600; color: #475569; }
.tu-opc { font-weight: 400; color: #94a3b8; }
.tu-input { width: 100%; height: 40px; padding: 0 12px; font-family: inherit; font-size: 0.9rem; color: #0f172a; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; outline: none; }
.tu-input:focus { border-color: #0284c7; box-shadow: 0 0 0 3px rgba(2, 132, 199, 0.15); }
.tu-input-bloqueado { color: #64748b; background: #f1f5f9; }
.tu-input-error { border-color: #e11d48; }
.tu-textarea { height: auto; padding: 10px 12px; resize: vertical; }
.tu-error { font-size: 0.78rem; color: #be123c; }
.tu-contador { align-self: flex-end; font-size: 0.75rem; color: #94a3b8; }
.tu-pie { display: flex; justify-content: flex-end; gap: 8px; margin-top: 16px; padding: 12px 0 16px; border-top: 1px solid #e2e8f0; }
@media (max-width: 700px) {
    .tu-grid { grid-template-columns: 1fr; }
    .tu-ticket { flex-wrap: wrap; }
    .tu-acciones { width: 100%; }
}
/* ==== modo oscuro (generado) ==== */
body.theme-dark .tu { color: #ebeefd; }
body.theme-dark .tu-desc { color: #c2c6dc; }
body.theme-dark .tu-btn-sec { color: hsl(201,75%,74%); background: #171e49; border: 1px solid hsla(201,70%,60%,.45); }
body.theme-dark .tu-btn-sec:hover { background: hsla(204,100%,60%,.16); border-color: hsla(199,70%,60%,.45); }
body.theme-dark .tu-barra { border-bottom: 1px solid #414561; }
body.theme-dark .tu-tab { color: #c2c6dc; }
body.theme-dark .tu-tab:hover { color: #ebeefd; }
body.theme-dark .tu-tab-activa { color: hsl(201,75%,74%); }
body.theme-dark .tu-cuenta { color: hsl(201,75%,74%); background: hsla(204,94%,60%,.16); }
body.theme-dark .tu-buscar .tu-buscar-icono { color: #9aa3c7; }
body.theme-dark .tu-buscar-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .tu-estado { color: #c2c6dc; }
body.theme-dark .tu-vacio { background: #171e49; border: 1px dashed #414561; }
body.theme-dark .tu-vacio-icono { color: #9aa3c7; background: #222a5c; }
body.theme-dark .tu-vacio-titulo { color: #ebeefd; }
body.theme-dark .tu-ticket { background: #171e49; border: 1px solid #414561; }
body.theme-dark .tu-ticket:hover { border-color: #414561; }
body.theme-dark .tu-ticket-nuevo { border-color: hsla(199,70%,60%,.45); background: hsla(206,100%,60%,.16); }
body.theme-dark .tu-abierto-ico { color: hsl(201,75%,74%); background: hsla(204,94%,60%,.16); }
body.theme-dark .tu-cerrado-ico { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); }
body.theme-dark .tu-asunto { color: #ebeefd; }
body.theme-dark .tu-meta { color: #c2c6dc; }
body.theme-dark .tu-abierto { color: hsl(201,75%,74%); background: hsla(204,94%,60%,.16); }
body.theme-dark .tu-cerrado { color: #c2c6dc; background: #222a5c; }
body.theme-dark .tu-nuevo { color: hsl(345,75%,74%); }
body.theme-dark .tu-btn-cerrar { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .tu-btn-cerrar:hover { color: hsl(345,75%,74%); background: hsla(356,100%,60%,.16); border-color: hsla(353,70%,60%,.45); }
body.theme-dark .tu-pag { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .tu-pag:hover:not(:disabled) { background: #222a5c; }
body.theme-dark .tu-label { color: #c2c6dc; }
body.theme-dark .tu-opc { color: #9aa3c7; }
body.theme-dark .tu-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .tu-input-bloqueado { color: #c2c6dc; background: #222a5c; }
body.theme-dark .tu-error { color: hsl(345,75%,74%); }
body.theme-dark .tu-contador { color: #9aa3c7; }
body.theme-dark .tu-pie { border-top: 1px solid #414561; }
/* ==== fin modo oscuro ==== */
</style>

<style>
.tu-popup .vs-popup { width: 640px; max-width: 96vw; border-radius: 16px; overflow: visible; background: #fff; }
.tu-popup .vs-popup--header { border-radius: 16px 16px 0 0; background: #fff; border-bottom: 1px solid #e2e8f0; }
.tu-popup .vs-popup--content { border-radius: 0 0 16px 16px; max-height: 80vh; overflow-y: auto; margin: 0; padding: 18px 24px 0; width: auto; }
.tu-popup .vs-popup--title h3 { font-size: 1.05rem; font-weight: 600; color: #0f172a; }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .tu-popup .vs-popup { background: #171e49; }
body.theme-dark .tu-popup .vs-popup--header { background: #171e49; border-bottom: 1px solid #414561; }
body.theme-dark .tu-popup .vs-popup--title h3 { color: #ebeefd; }
/* ==== fin modo oscuro ==== */
</style>
