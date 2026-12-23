<template>
<div>
    <div id="erik-launcher" v-show="isBubbleVisible">
        <transition name="erik-tip">
            <div v-if="showTip" class="erik-tip" @click="toggleChat">
                {{ tipTexto }}
                <span class="erik-tip-x" @click.stop="showTip = false">×</span>
            </div>
        </transition>
        <button id="chat-toggle" :class="{ llamando: showTip }" @click="toggleChat" aria-label="Abrir el asistente Eri">
            <img :src="erikUrl('pulgar')" alt="Eri">
        </button>
    </div>

    <div id="chat-box" :style="{ display: isChatVisible ? 'flex' : 'none' }">
        <div id="chat-header">
            <div class="erik-head">
                <span class="erik-avatar erik-avatar-header" :style="erikFondo('pulgar')" role="img" aria-label="Eri"></span>
                <div class="erik-title">
                    <strong>Eri</strong>
                    <small><i class="erik-online"></i>Tu asistente Prolipa</small>
                </div>
            </div>
            <div class="chat-header-actions">
                <button @click="clearHistoryFromSessionStorage" id="chat-clear-history" :disabled="isLoading" title="Reiniciar conversación">
                    <feather-icon icon="TrashIcon" svgClasses="w-4 h-4" />
                </button>
                <span id="chat-close" @click="closeChat" title="Cerrar">✕</span>
            </div>
        </div>
        <div id="chat-messages" ref="chatMessages">
            <div v-for="message in messages" :key="message.id" class="msg-wrap">
                <div v-if="message.hero" class="erik-hero">
                    <img :class="{ rebote: message.rebote }" :src="erikUrl(message.pose)" alt="Eri" title="Tócame" @click="animarHero(message)">
                </div>
                <div :class="['msg-row', message.type]">
                    <span v-if="message.type === 'model' && !message.hero" class="erik-avatar" :style="erikFondo(message.pose)" role="img" aria-label="Eri"></span>
                    <div :class="message.type + '-message'">
                        <div v-html="parseMarkdown(message.content)"></div>
                        <div v-if="message.acciones && message.acciones.length" class="bot-acciones">
                            <button v-for="(accion, i) in message.acciones" :key="i" class="bot-accion" @click="ejecutarAccion(accion)">
                                {{ accion.etiqueta }}
                            </button>
                        </div>
                        <small v-if="message.time" class="message-time">{{ message.time }}</small>
                    </div>
                </div>
            </div>
            <div v-if="isLoading" class="msg-row model">
                <span class="erik-avatar erik-pensando" :style="erikFondo('lupa')" role="img" aria-label="Eri"></span>
                <div class="typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                </div>
            </div>
        </div>
        <div id="chat-input">
            <input type="text"
                   id="message-input"
                   v-model="currentMessage"
                   @keypress.enter="sendMessage"
                   :disabled="isLoading"
                   placeholder="Escríbele a Eri..."/>
            <button @click="sendMessage" :disabled="isLoading || !currentMessage.trim()">
                {{ isLoading ? 'Enviando...' : 'Enviar' }}
            </button>
        </div>
        <div id="resize-handle"> </div>
    </div>
</div>
</template>

<script>
import Echo from '../services/echo.js';
import axios from 'axios';
import { marked } from 'marked';
import { CATEGORIAS, preguntasDeCategoria, faqPorId, buscarFaq } from '../services/botFaq.js';
import { erikUrl, inferirPose, POSES_SALUDO } from '../services/erik.js';
import { irContenidoLibro, esTemaAjeno, filtrarMenuDocente, interpretar, pidePlanificacion, buscarLibros, buscarModulos, palabrasProtegidas, menuPrimerNivel, abrirLibroDigital } from '../services/botAcciones.js';
const TIPS = [
  '¿En qué te puedo ayudar?',
  '¿Buscas algún libro? Yo te lo abro.',
  '¿Necesitas una planificación?',
  'Pregúntame por tus cursos y evaluaciones.',
  'Hola, soy Eri. ¿Te ayudo?',
];
import historicoMixin from '../mixins/historicomix.js';
export default {
  name: 'AIChat',
  mixins: [historicoMixin],
  props: {
    // Menú del rol del usuario (el mismo del sidebar): define a qué módulos puede ir el asistente
    menuItems: { type: Array, default: () => [] }
  },
  data() {
    return {
      isChatVisible: false,
      isBubbleVisible: true,
      isLoading: false,
      currentMessage: '',
      messages: [],
      messageIdCounter: 0,
      chatId: null,
      lastReply: null,
      replyTimeout: null,
      librosUsuario: null,
      showTip: false,
      tipTexto: '',
      tipIndice: 0,
      tipTimer: null,
      tipHideTimer: null
    }
  },
  // mounted() {
  //   this.loadMessagesFromSessionStorage();
  //   this.initializeChatEventListeners();
  //   this.generateChatId();
  //   console.log("uwu")
  //   // 🎧 Escuchar mensajes en tiempo real
  //   Echo.channel(`chat.${this.chatId}`)
  //     .listen('MessageSent', (e) => {
  //       this.addMessage(e.message, 'model');
  //       this.saveMessagesToSessionStorage();
  //     });
  // },
  mounted() {
    this.generateChatId();
    Echo.channel(`chat.${this.chatId}`)
    .listen('MessageSent', (e) => {
      this.receiveReply(e.message);
    });
    this.loadMessagesFromSessionStorage();
    this.initializeChatEventListeners();
    this.programarTip(2500);
  },
  beforeDestroy() {
    clearTimeout(this.tipTimer);
    clearTimeout(this.tipHideTimer);
    this.cleanup();
  },
  computed: {
    // Eri solo ofrece secciones de docentes (libros, cursos, planificaciones...)
    menuDocente() {
      return filtrarMenuDocente(this.menuItems);
    }
  },
  methods: {
    erikUrl(pose) {
      return erikUrl(pose);
    },

    // Eri lanza señales desde la burbuja mientras el chat está cerrado
    programarTip(espera) {
      clearTimeout(this.tipTimer);
      this.tipTimer = setTimeout(() => {
        if (this.isChatVisible) return;
        this.tipTexto = TIPS[this.tipIndice % TIPS.length];
        this.tipIndice++;
        this.showTip = true;
        this.tipHideTimer = setTimeout(() => {
          this.showTip = false;
          this.programarTip(20000);
        }, 7000);
      }, espera);
    },
    erikFondo(pose) {
      return { backgroundImage: 'url("' + erikUrl(pose) + '")' };
    },

    // Al tocar a Eri en el saludo cambia de pose
    animarHero(message) {
      const i = POSES_SALUDO.indexOf(message.pose);
      this.$set(message, 'pose', POSES_SALUDO[(i + 1) % POSES_SALUDO.length]);
      this.$set(message, 'rebote', true);
      setTimeout(() => { this.$set(message, 'rebote', false); }, 700);
    },

    parseMarkdown(content) {
      // Configurar marked para un renderizado más seguro
      marked.setOptions({
        breaks: true, // Convertir saltos de línea en <br>
        gfm: true,    // GitHub Flavored Markdown
        sanitize: false // En producción, considera usar DOMPurify para sanitizar
      });

      return marked(content);
    },

    generateChatId() {
      // Generar un ID único para este chat
      this.chatId = Date.now() + '_' + Math.random().toString(36).substr(2, 9);
     },
    toggleChat() {
      this.showTip = false;
      clearTimeout(this.tipHideTimer);
      this.isChatVisible = !this.isChatVisible;
      this.isBubbleVisible = !this.isChatVisible;
      if (this.isChatVisible) {
        this.ensureWelcome();
        this.$nextTick(() => {
          this.scrollToBottom();
        });
      }
    },

    closeChat() {
      this.isChatVisible = false;
      this.isBubbleVisible = true;
      this.programarTip(15000);
    },

    async sendMessage() {
      if (!this.currentMessage.trim() || this.isLoading) return;

      const userMessage = this.currentMessage.trim();
      this.currentMessage = '';

      // Agrega mensaje del usuario
      this.addMessage(userMessage, 'user');
      this.saveMessagesToSessionStorage();

      // Planificaciones de sus libros: Eri entrega los archivos para descargar
      const plani = pidePlanificacion(userMessage);
      if (plani) {
        await this.manejarPlanificaciones(plani);
        return;
      }

      // Acciones que no necesitan IA (abrir libro, etc.): funcionan aunque Gemini falle o no tenga cuota
      const intencion = interpretar(userMessage, palabrasProtegidas(this.menuDocente, this.librosUsuario));
      if (intencion && intencion.tipo === 'abrir_libro') {
        await this.manejarAbrirLibro(intencion);
        return;
      }
      if (intencion && intencion.tipo === 'saludo') {
        this.addMessage('¡Hola! Soy Eri. ¿Qué quieres hacer? Elige una opción o escríbeme.', 'model', this.opcionesPrincipales(), 'bandera');
        this.saveMessagesToSessionStorage();
        return;
      }
      if (/\bgracias\b/i.test(userMessage) && userMessage.length < 40) {
        this.addMessage('¡Con mucho gusto! Aquí estaré cuando me necesites.', 'model', this.opcionesPrincipales(), 'corazon');
        this.saveMessagesToSessionStorage();
        return;
      }
      if (intencion && intencion.tipo === 'ir_modulo' && this.manejarIrModulo(intencion)) {
        return;
      }

      // Preguntas frecuentes (respuestas cerradas): no necesitan IA
      if (this.responderFaq(userMessage)) {
        return;
      }

      // Temas administrativos: Eri solo atiende recursos del docente (no gasta IA)
      if (esTemaAjeno(userMessage)) {
        this.addMessage('Ese tema no es de mi área. Yo te ayudo con tus **libros, cursos, planificaciones y evaluaciones**. ¿Qué necesitas?', 'model', this.opcionesPrincipales(), 'pensando-mates');
        this.saveMessagesToSessionStorage();
        return;
      }

      this.isLoading = true;

      try {
        // Simula llamada al backend
                this.saveMessagesToSessionStorage();
        await this.callAI(userMessage);
      } catch (error) {
        console.error('Error enviando mensaje:', error);
        this.clearReplyTimeout();
        this.isLoading = false;
        this.addMessage('Lo siento, hubo un error al procesar tu mensaje.', 'model');
        this.saveMessagesToSessionStorage();
      }
    },

    // Recibe la respuesta (por HTTP o por WebSocket) sin duplicarla
    receiveReply(text) {
      if (!text || text === this.lastReply) return;
      this.lastReply = text;
      this.clearReplyTimeout();
      this.isLoading = false;
      this.addMessage(text, 'model', null, 'idea-tablet');
      this.saveMessagesToSessionStorage();
    },

    clearReplyTimeout() {
      if (this.replyTimeout) {
        clearTimeout(this.replyTimeout);
        this.replyTimeout = null;
      }
    },

    // ===== Acciones locales (sin IA) =====
    async cargarLibrosUsuario() {
      if (this.librosUsuario) return this.librosUsuario;
      const usuario = JSON.parse(localStorage.getItem('usuario') || 'null');
      if (!usuario) return [];
      const res = await this.$http.get(this.$server_url + 'libros?idusuario=' + usuario.idusuario + '&periodo_id=' + localStorage.periodo_id);
      this.librosUsuario = Array.isArray(res.data) ? res.data : [];
      return this.librosUsuario;
    },

    async manejarAbrirLibro(intencion) {
      this.isLoading = true;
      try {
        const libros = await this.cargarLibrosUsuario();
        const encontrados = buscarLibros(libros, intencion).slice(0, 6);
        const accion = l => ({
          tipo: 'elegir_libro',
          etiqueta: l.nombrelibro,
          libro: { idlibro: l.idlibro, idasignatura: l.idasignatura, nombrelibro: l.nombrelibro, nombreasignatura: l.nombreasignatura, weblibro: l.weblibro },
        });
        if (encontrados.length === 1) {
          this.addMessage('Encontré **' + encontrados[0].nombrelibro + '**. ¿Qué quieres hacer?', 'model', this.opcionesLibro(encontrados[0]));
        } else if (encontrados.length > 1) {
          this.addMessage('Encontré varios libros. ¿Cuál quieres abrir?', 'model', encontrados.map(accion));
        } else {
          this.addMessage('No encontré un libro con esos datos entre los tuyos. Prueba con el nombre y el curso, por ejemplo: **abre el libro de ciencias de 7mo año**.', 'model', [{ tipo: 'listar_libros', etiqueta: 'Ver mis libros', pagina: 0 }, this.accionMenu()]);
        }
      } catch (error) {
        this.addMessage('No pude consultar tus libros en este momento. Intenta de nuevo en unos minutos.', 'model');
      } finally {
        this.isLoading = false;
        this.saveMessagesToSessionStorage();
      }
    },

    // Dos caminos para un libro: el libro digital o su página de contenido (cursos, planificaciones, recursos)
    opcionesLibro(l) {
      const libro = { idlibro: l.idlibro, idasignatura: l.idasignatura, nombrelibro: l.nombrelibro, nombreasignatura: l.nombreasignatura, weblibro: l.weblibro };
      return [
        { tipo: 'abrir_libro', etiqueta: 'Abrir libro digital', libro },
        { tipo: 'planificaciones_libro', etiqueta: 'Descargar planificaciones', libro },
        { tipo: 'contenido_libro', etiqueta: 'Ver contenido del libro', libro },
        this.accionMenu(),
      ];
    },

    // Devuelve true si la frase correspondía a un módulo del menú del usuario; si no, sigue al asistente (IA)
    manejarIrModulo(intencion) {
      const destinos = buscarModulos(this.menuDocente, intencion).slice(0, 6);
      if (!destinos.length) return false;
      const accion = d => ({ tipo: 'ir_modulo', etiqueta: d.etiqueta, url: d.url, externo: d.externo });
      if (destinos.length === 1) {
        this.addMessage('Te llevo a **' + destinos[0].etiqueta + '**.', 'model');
        this.saveMessagesToSessionStorage();
        this.irAModulo(accion(destinos[0]));
      } else {
        this.addMessage('Encontré varios módulos. ¿A cuál quieres ir?', 'model', destinos.map(accion));
        this.saveMessagesToSessionStorage();
      }
      return true;
    },

    irAModulo(accion) {
      if (accion.externo) {
        window.open(accion.url, '_blank');
        return;
      }
      if (this.$route.path === accion.url) return;
      this.$router.push(accion.url).catch(() => {});
    },

    // Busca la pregunta en las frecuentes. true = respondió (directo o con opciones); false = seguir con la IA
    responderFaq(texto) {
      const r = buscarFaq(texto);
      if (!r.length) return false;
      if (r.length === 1 || (r[0].puntaje >= 0.9 && r[0].puntaje - r[1].puntaje >= 0.05)) {
        this.mostrarFaq(r[0]);
      } else {
        const acciones = r.slice(0, 4).map(f => ({ tipo: 'faq_respuesta', etiqueta: f.pregunta, faqId: f.id }));
        acciones.push({ tipo: 'preguntar', etiqueta: 'Ver todos los temas' }, this.accionMenu());
        this.addMessage('Encontré estas preguntas relacionadas. ¿Cuál se parece a lo que necesitas?', 'model', acciones);
        this.saveMessagesToSessionStorage();
      }
      return true;
    },

    mostrarFaq(faq) {
      const cat = CATEGORIAS.find(c => c.id === faq.categoria);
      const acciones = [];
      if (cat) acciones.push({ tipo: 'faq_categoria', etiqueta: 'Más de ' + cat.nombre, categoria: cat.id, sinEco: true });
      acciones.push({ tipo: 'preguntar', etiqueta: 'Otros temas', sinEco: true }, this.accionMenu());
      this.addMessage('**' + faq.pregunta + '**\n\n' + faq.respuesta, 'model', acciones, 'bombilla');
      this.saveMessagesToSessionStorage();
    },

    // Cuando la IA no responde, el bot sigue siendo útil con las acciones que no la necesitan
    mostrarSinIA() {
      this.clearReplyTimeout();
      this.isLoading = false;
      this.addMessage(
        'No tengo una respuesta para eso en este momento. Puedes elegir una pregunta frecuente o una de estas opciones:',
        'model',
        this.opcionesPrincipales(),
        'lupa'
      );
      this.saveMessagesToSessionStorage();
    },

    // ===== Opciones guiadas (el usuario no tiene que escribir) =====
    opcionesPrincipales() {
      return [
        { tipo: 'listar_libros', etiqueta: 'Abrir un libro', pagina: 0 },
        { tipo: 'listar_planificaciones', etiqueta: 'Descargar planificaciones', pagina: 0 },
        { tipo: 'listar_modulos', etiqueta: 'Ir a una sección' },
        { tipo: 'preguntar', etiqueta: 'Preguntas frecuentes' },
      ];
    },

    accionMenu() {
      return { tipo: 'menu_principal', etiqueta: 'Menú principal' };
    },

    async mostrarLibros(pagina) {
      const POR_PAGINA = 8;
      this.isLoading = true;
      try {
        const libros = (await this.cargarLibrosUsuario()).filter(l => l && l.weblibro);
        if (!libros.length) {
          this.addMessage('No tienes libros digitales asignados en este período.', 'model', [this.accionMenu()]);
          return;
        }
        const desde = pagina * POR_PAGINA;
        const acciones = libros.slice(desde, desde + POR_PAGINA).map(l => ({
          tipo: 'elegir_libro',
          etiqueta: l.nombrelibro,
          libro: { idlibro: l.idlibro, idasignatura: l.idasignatura, nombrelibro: l.nombrelibro, nombreasignatura: l.nombreasignatura, weblibro: l.weblibro },
        }));
        if (desde + POR_PAGINA < libros.length) acciones.push({ tipo: 'listar_libros', etiqueta: 'Ver más libros', pagina: pagina + 1, sinEco: true });
        acciones.push(this.accionMenu());
        this.addMessage('Elige el libro que quieres abrir (o escríbeme, por ejemplo: **abre el libro de ciencias de 7mo año**):', 'model', acciones);
      } catch (error) {
        this.addMessage('No pude consultar tus libros en este momento. Intenta de nuevo en unos minutos.', 'model', [this.accionMenu()]);
      } finally {
        this.isLoading = false;
        this.saveMessagesToSessionStorage();
      }
    },

    // ===== Planificaciones =====
    libroAccion(l) {
      return { idlibro: l.idlibro, idasignatura: l.idasignatura, nombrelibro: l.nombrelibro, nombreasignatura: l.nombreasignatura, weblibro: l.weblibro };
    },

    // Si escribió de qué libro (y coincide uno) va directo a sus archivos; si no, elige el libro
    async manejarPlanificaciones(pedido) {
      let libros = [];
      try {
        libros = await this.cargarLibrosUsuario();
      } catch (error) {
        return this.mostrarListaPlanificaciones(0);
      }
      const hayFiltro = pedido.terminos.length || pedido.curso !== null;
      const encontrados = hayFiltro ? buscarLibros(libros.map(l => ({ ...l, weblibro: l.weblibro || '-' })), pedido).slice(0, 8) : [];
      if (encontrados.length === 1) return this.mostrarPlanificaciones(this.libroAccion(encontrados[0]));
      if (encontrados.length > 1) {
        this.addMessage('¿De cuál de estos libros quieres las planificaciones?', 'model', encontrados.map(l => ({ tipo: 'planificaciones_libro', etiqueta: l.nombrelibro, libro: this.libroAccion(l) })));
        this.saveMessagesToSessionStorage();
        return;
      }
      return this.mostrarListaPlanificaciones(0);
    },

    async mostrarListaPlanificaciones(pagina) {
      const POR_PAGINA = 8;
      this.isLoading = true;
      try {
        const libros = await this.cargarLibrosUsuario();
        if (!libros.length) {
          this.addMessage('No tienes libros asignados en este período.', 'model', [this.accionMenu()]);
          return;
        }
        const desde = pagina * POR_PAGINA;
        const acciones = libros.slice(desde, desde + POR_PAGINA).map(l => ({ tipo: 'planificaciones_libro', etiqueta: l.nombrelibro, libro: this.libroAccion(l) }));
        if (desde + POR_PAGINA < libros.length) acciones.push({ tipo: 'listar_planificaciones', etiqueta: 'Ver más libros', pagina: pagina + 1, sinEco: true });
        acciones.push(this.accionMenu());
        this.addMessage('¿De qué libro quieres las planificaciones?', 'model', acciones);
      } catch (error) {
        this.addMessage('No pude consultar tus libros en este momento. Intenta de nuevo en unos minutos.', 'model', [this.accionMenu()]);
      } finally {
        this.isLoading = false;
        this.saveMessagesToSessionStorage();
      }
    },

    async mostrarPlanificaciones(libro) {
      const usuario = JSON.parse(localStorage.getItem('usuario') || '{}');
      const otras = { tipo: 'listar_planificaciones', etiqueta: 'Otro libro', pagina: 0, sinEco: true };
      // Demo y colegios externos tienen permisos propios: se descarga desde la página del libro, que ya los aplica
      if (usuario.id_group == 9 || usuario.id_group == 16) {
        this.addMessage('Las planificaciones de **' + libro.nombrelibro + '** están en la página del libro, pestaña **Planificaciones**.', 'model', [{ tipo: 'contenido_libro', etiqueta: 'Ver contenido del libro', libro }, this.accionMenu()]);
        this.saveMessagesToSessionStorage();
        return;
      }
      this.isLoading = true;
      try {
        const res = await this.$http.get(this.$server_url + 'planificacion_asignatura/' + libro.idlibro);
        const lista = Array.isArray(res.data) ? res.data : [];
        if (!lista.length) {
          this.addMessage('**' + libro.nombrelibro + '** todavía no tiene planificaciones publicadas.', 'model', [otras, this.accionMenu()]);
          return;
        }
        const acciones = lista.map(p => ({
          tipo: 'descargar_planificacion',
          etiqueta: '⬇ ' + p.nombreplanificacion,
          plan: { idplanificacion: p.idplanificacion, nombreplanificacion: p.nombreplanificacion, descripcionplanificacion: p.descripcionplanificacion },
          libro,
        }));
        acciones.push(otras, this.accionMenu());
        this.addMessage('Planificaciones de **' + libro.nombrelibro + '**. Haz clic en la que quieras descargar:', 'model', acciones);
      } catch (error) {
        this.addMessage('No pude consultar las planificaciones. Intenta de nuevo en unos minutos.', 'model', [this.accionMenu()]);
      } finally {
        this.isLoading = false;
        this.saveMessagesToSessionStorage();
      }
    },

    // Misma descarga (y mismo historial) que la página del libro
    descargarPlan(plan, libro) {
      const u = JSON.parse(localStorage.getItem('usuario') || '{}');
      this.saveHistoricoVisitas(u.institucion_idInstitucion, u.idusuario, u.id_group, libro.idasignatura, libro.nombreasignatura, 16, {
        user_nombre: u.nombres,
        user_apellido: u.apellidos,
        user_email: u.email,
        user_cedula: u.cedula,
        recurso_accion: 'descargar',
        recurso_tipo: 'planificacion',
        recurso_nombre: plan.nombreplanificacion,
        recurso_detalle: plan.descripcionplanificacion,
      });
      window.open(this.$server_url + 'descargar-planificacion/' + plan.idplanificacion, '_blank');
    },

    mostrarModulos() {
      const items = menuPrimerNivel(this.menuDocente);
      if (!items.length) {
        this.addMessage('Aún no puedo ver tu menú. Escríbeme el módulo al que quieres ir, por ejemplo: **ir a cursos**.', 'model', [this.accionMenu()]);
      } else {
        const acciones = items.map(it => it.hijos
          ? { tipo: 'abrir_submenu', etiqueta: it.etiqueta + ' ▸', titulo: it.etiqueta, hijos: it.hijos }
          : { tipo: 'ir_modulo', etiqueta: it.etiqueta, url: it.url, externo: it.externo });
        acciones.push(this.accionMenu());
        this.addMessage('¿A qué módulo quieres ir?', 'model', acciones);
      }
      this.saveMessagesToSessionStorage();
    },

    async ejecutarAccion(accion) {
      // El usuario "dice" la opción que eligió, para que la conversación se lea natural
      if (['listar_libros', 'listar_planificaciones', 'listar_modulos', 'preguntar', 'menu_principal', 'abrir_submenu'].includes(accion.tipo) && !accion.sinEco) {
        this.addMessage(accion.etiqueta.replace(' ▸', ''), 'user');
      }
      switch (accion.tipo) {
        case 'menu_principal':
          this.addMessage('¿Qué quieres hacer?', 'model', this.opcionesPrincipales());
          this.saveMessagesToSessionStorage();
          return;
        case 'listar_libros':
          return this.mostrarLibros(accion.pagina || 0);
        case 'listar_modulos':
          return this.mostrarModulos();
        case 'listar_planificaciones':
          return this.mostrarListaPlanificaciones(accion.pagina || 0);
        case 'planificaciones_libro':
          this.addMessage(accion.libro.nombrelibro, 'user');
          return this.mostrarPlanificaciones(accion.libro);
        case 'descargar_planificacion':
          this.descargarPlan(accion.plan, accion.libro);
          return;
        case 'abrir_submenu': {
          const acciones = accion.hijos.map(h => ({ tipo: 'ir_modulo', etiqueta: h.nombre, url: h.url, externo: h.externo }));
          acciones.push(this.accionMenu());
          this.addMessage('Opciones de **' + accion.titulo + '**:', 'model', acciones);
          this.saveMessagesToSessionStorage();
          return;
        }
        case 'preguntar': {
          const acciones = CATEGORIAS.map(c => ({ tipo: 'faq_categoria', etiqueta: c.nombre, categoria: c.id, sinEco: true }));
          acciones.push(this.accionMenu());
          this.addMessage('Elige un tema (o escríbeme tu pregunta):', 'model', acciones);
          this.saveMessagesToSessionStorage();
          return;
        }
        case 'faq_categoria': {
          const cat = CATEGORIAS.find(c => c.id === accion.categoria);
          this.addMessage(cat ? cat.nombre : accion.etiqueta, 'user');
          const acciones = preguntasDeCategoria(accion.categoria).map(f => ({ tipo: 'faq_respuesta', etiqueta: f.pregunta, faqId: f.id, sinEco: true }));
          acciones.push({ tipo: 'preguntar', etiqueta: 'Otros temas', sinEco: true }, this.accionMenu());
          this.addMessage('Estas son las preguntas de **' + (cat ? cat.nombre : 'este tema') + '**:', 'model', acciones);
          this.saveMessagesToSessionStorage();
          return;
        }
        case 'faq_respuesta': {
          const faq = faqPorId(accion.faqId);
          if (!faq) return;
          this.addMessage(faq.pregunta, 'user');
          this.mostrarFaq(faq);
          return;
        }
        case 'ir_modulo':
          this.irAModulo(accion);
          return;
        case 'elegir_libro':
          this.addMessage(accion.libro.nombrelibro, 'user');
          this.addMessage('**' + accion.libro.nombrelibro + '**: ¿qué quieres hacer?', 'model', this.opcionesLibro(accion.libro));
          this.saveMessagesToSessionStorage();
          return;
        case 'contenido_libro':
          irContenidoLibro(this, accion.libro);
          return;
        case 'abrir_libro': {
          const ok = await abrirLibroDigital(this, accion.libro);
          if (!ok) {
            this.addMessage('No pude abrir el libro. Intenta de nuevo o ábrelo desde el menú Libros.', 'model', [this.accionMenu()]);
            this.saveMessagesToSessionStorage();
          }
          return;
        }
      }
    },

    addMessage(content, type, acciones, pose, hero) {
      const message = {
        id: ++this.messageIdCounter,
        content,
        type,
        pose: type === 'model' ? (pose || inferirPose(content)) : null,
        hero: !!hero,
        acciones: acciones || null,
        time: new Date().toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' })
      };

      this.messages.push(message);

      this.$nextTick(() => {
        this.scrollToBottom();
      });
    },

    async callAI(message) {

      try {
 const savedData = sessionStorage.getItem('chatMessages');
        let chatHistory = [];

        if (savedData) {
          const chatData = JSON.parse(savedData);
          // Convertir los mensajes al formato requerido por el backend
          chatHistory = chatData.messages && chatData.messages.map(msg => ({
            content: msg.content,
            role: msg.type // 'user' o 'model'
          })) || [];
        }

        // Preparar el payload con la estructura correcta
        const payload = {
          chatId: this.chatId,
          messages: chatHistory
        };

        const response = await axios.post(process.env.apiProlipa +'api/send-message', payload, {
          timeout: 90000,
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          }
        });

        const data = response.data || {};
        // La IA no pudo responder (clave, cuota, red): no dejamos al usuario sin salida
        if (data.error) {
          this.mostrarSinIA();
          return;
        }
        // Si el backend devuelve la respuesta en el propio POST, se usa directo
        const reply = data.reply || data.message_text;
        if (reply) {
          this.receiveReply(reply);
          return;
        }

        // Si no, esperamos la respuesta por WebSocket con un límite de tiempo
        this.clearReplyTimeout();
        this.replyTimeout = setTimeout(() => {
          if (!this.isLoading) return;
          this.isLoading = false;
          this.addMessage('No recibí respuesta del asistente. Por favor intenta de nuevo.', 'model');
          this.saveMessagesToSessionStorage();
        }, 60000);
      } catch (error) {
        this.clearReplyTimeout();
        this.isLoading = false;
        console.error('Error al enviar mensaje al backend:', error);
        this.mostrarSinIA();
      }
    },

    clearHistoryFromSessionStorage() {
      if (this.isLoading) return;

      this.clearReplyTimeout();
      this.messages = [];
      this.messageIdCounter = 0;
      this.lastReply = null;
      sessionStorage.removeItem('chatMessages');
      this.ensureWelcome();
    },

    // Saludo inicial del asistente: él guía la conversación
    ensureWelcome() {
      if (this.messages.length > 0) return;
      this.addMessage(
        '¡Hola! Soy **Eri**, tu asistente de la Plataforma Prolipa. ' +
        'Te ayudo con tus libros, cursos, planificaciones y evaluaciones. ' +
        '¿Qué necesitas hoy? Elige una opción o escríbeme.',
        'model',
        this.opcionesPrincipales(),
        'bandera',
        true
      );
      this.saveMessagesToSessionStorage();
    },

    saveMessagesToSessionStorage() {
      try {
        const chatData = {
          messages: this.messages,
          messageIdCounter: this.messageIdCounter
        };
        sessionStorage.setItem('chatMessages', JSON.stringify(chatData));
      } catch (error) {
        console.error('Error guardando mensajes en sessionStorage:', error);
      }
    },

    loadMessagesFromSessionStorage() {
      try {
        const savedData = sessionStorage.getItem('chatMessages');
        if (savedData) {
          const chatData = JSON.parse(savedData);
          this.messages = chatData.messages || [];
          this.messageIdCounter = chatData.messageIdCounter || 0;
        }
      } catch (error) {
        console.error('Error cargando mensajes del sessionStorage:', error);
        this.messages = [];
        this.messageIdCounter = 0;
      }
    },

    scrollToBottom() {
      if (this.$refs.chatMessages) {
        this.$refs.chatMessages.scrollTop = this.$refs.chatMessages.scrollHeight;
      }
    },

    initializeChatEventListeners() {
    },

    cleanup() {
    }
  }
}
</script>

<style>
/* ===== Eri, asistente de Prolipa ===== */
/* deja libre el rincón del botón flotante: el último contenido de cada pantalla no queda tapado */
.content-area__content { padding-bottom: 100px; }
#erik-launcher {
    position: fixed;
    bottom: 24px;
    right: 24px;
    z-index: 1000;
    display: flex;
    flex-direction: row; /* el globo va al lado de Eri, no encima */
    align-items: center;
    gap: 10px;
}
#chat-toggle {
    width: 84px;
    height: 84px;
    padding: 0;
    border: 3px solid #1f4e9e;
    border-radius: 50%;
    background: #eef3fb;
    cursor: pointer;
    overflow: hidden;
    box-shadow: 0 6px 20px rgba(20, 48, 107, 0.35);
    transition: transform 0.25s, box-shadow 0.25s;
    animation: erikFlotar 3.2s ease-in-out infinite;
}
#chat-toggle img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: 50% 4%;
    transform: scale(1.3);
    transform-origin: 50% 22%;
    display: block;
}
#chat-toggle:hover {
    transform: scale(1.08) rotate(-4deg);
    box-shadow: 0 10px 26px rgba(20, 48, 107, 0.45);
    animation: none;
}
.erik-tip {
    position: relative;
    width: max-content;
    max-width: min(220px, calc(100vw - 140px));
    background: #fff;
    color: #14306b;
    font-size: 13px;
    line-height: 1.35;
    padding: 10px 28px 10px 14px;
    border-radius: 14px 14px 2px 14px;
    box-shadow: 0 6px 18px rgba(20, 48, 107, 0.25);
    border: 1px solid #d6e2f5;
    cursor: pointer;
}
.erik-tip-x {
    position: absolute;
    top: 4px;
    right: 9px;
    font-size: 16px;
    line-height: 1;
    color: #8a9bb8;
}
.erik-tip-enter-active, .erik-tip-leave-active { transition: opacity .3s, transform .3s; }
.erik-tip-enter, .erik-tip-leave-to { opacity: 0; transform: translateY(8px); }

#chat-toggle.llamando { animation: erikRebote 1.1s ease-in-out infinite; }

@keyframes erikFlotar {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-5px); }
}
@keyframes erikRebote {
    0%   { transform: scale(1) rotate(0); }
    25%  { transform: scale(1.12) rotate(-6deg); }
    50%  { transform: scale(0.96) rotate(5deg); }
    75%  { transform: scale(1.05) rotate(-3deg); }
    100% { transform: scale(1) rotate(0); }
}
@keyframes fadeIn {
    from { opacity: 0; transform: translateY(12px); }
    to { opacity: 1; transform: translateY(0); }
}

#chat-box {
    position: fixed;
    bottom: 20px;
    right: 20px;
    width: 430px;
    height: 600px;
    background: #fff;
    border: 1px solid #d6e2f5;
    border-radius: 18px;
    display: none;
    flex-direction: column;
    z-index: 999;
    box-shadow: 0 12px 40px rgba(20, 48, 107, 0.28);
    overflow: hidden;
    min-width: 300px;
    min-height: 360px;
    max-width: calc(100vw - 16px);
    max-height: calc(100vh - 120px);
    resize: both;
}
#resize-handle {
    position: absolute;
    bottom: 0;
    right: 0;
    width: 20px;
    height: 20px;
    background-image: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(0,0,0,0.3)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3 L21 3 L21 9"></path><path d="M9 21 L3 21 L3 15"></path></svg>');
    background-position: bottom right;
    background-repeat: no-repeat;
    cursor: nwse-resize;
    z-index: 1001;
}

#chat-header {
    background: #1f4e9e;
    color: #fff;
    padding: 10px 14px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex: 0 0 auto;
}
.erik-head { display: flex; align-items: center; gap: 10px; }
.erik-title { display: flex; flex-direction: column; line-height: 1.2; }
.erik-title strong { font-size: 17px; font-weight: 700; letter-spacing: .3px; }
.erik-title small { font-size: 11.5px; opacity: .9; display: flex; align-items: center; gap: 5px; }
.erik-online {
    display: inline-block;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #4ade80;
    box-shadow: 0 0 0 2px rgba(74, 222, 128, 0.3);
}
.chat-header-actions { display: flex; align-items: center; gap: 10px; }
#chat-close {
    cursor: pointer;
    font-size: 16px;
    padding: 4px;
    transition: transform 0.2s;
}
#chat-close:hover { transform: scale(1.2); }

.erik-avatar {
    flex: 0 0 auto;
    width: 38px;
    height: 38px;
    border-radius: 50%;
    background: #e3ecfa;
    border: 2px solid #fff;
    box-shadow: 0 1px 4px rgba(20, 48, 107, 0.25);
    background-repeat: no-repeat;
    background-size: 190%;
    background-position: 50% 3%;
    align-self: flex-end;
}
.erik-avatar-header {
    width: 46px;
    height: 46px;
    background-color: #eef3fb;
    border-color: rgba(255, 255, 255, 0.9);
}
.erik-pensando { animation: erikFlotar 1.2s ease-in-out infinite; }

#chat-messages {
    flex: 1 1 auto;
    padding: 16px 14px;
    overflow-y: auto;
    background: #eef3fb;
    scroll-behavior: smooth;
    min-height: 100px;
}
#chat-messages::-webkit-scrollbar { width: 7px; }
#chat-messages::-webkit-scrollbar-track { background: transparent; }
#chat-messages::-webkit-scrollbar-thumb { background: #b9c7de; border-radius: 4px; }

.msg-row {
    display: flex;
    align-items: flex-end;
    gap: 8px;
    margin: 8px 0;
    animation: fadeIn 0.3s ease-in;
}
.msg-row.user { justify-content: flex-end; }

.erik-hero { text-align: center; margin: 2px 0 -4px; }
.erik-hero img {
    height: 150px;
    max-width: 100%;
    object-fit: contain;
    cursor: pointer;
    filter: drop-shadow(0 8px 10px rgba(20, 48, 107, 0.25));
    animation: erikFlotar 3.6s ease-in-out infinite;
}
.erik-hero img.rebote { animation: erikRebote 0.7s ease; }

.user-message, .model-message {
    font-size: 13.5px;
    padding: 10px 14px;
    max-width: 82%;
    word-break: break-word;
    box-shadow: 0 2px 8px rgba(20, 48, 107, 0.10);
}
.user-message {
    background: #1f4e9e;
    color: #fff;
    border-radius: 16px 16px 4px 16px;
    text-align: left;
}
.model-message {
    background: #fff;
    color: #1e293b;
    border: 1px solid #dbe5f5;
    border-radius: 16px 16px 16px 4px;
    text-align: left;
}
.msg-wrap > .msg-row.model .model-message { flex: 0 1 auto; }

/* Markdown dentro de los mensajes */
.user-message div, .model-message div { line-height: 1.45; }
.user-message p, .model-message p { margin: 0 0 8px 0; }
.user-message p:last-child, .model-message p:last-child { margin-bottom: 0; }
.user-message h1, .user-message h2, .user-message h3,
.model-message h1, .model-message h2, .model-message h3 { margin: 8px 0 4px 0; font-weight: 600; }
.user-message h1, .model-message h1 { font-size: 16px; }
.user-message h2, .model-message h2 { font-size: 15px; }
.user-message h3, .model-message h3 { font-size: 14px; }
.user-message code, .model-message code {
    background: rgba(0,0,0,0.08);
    padding: 2px 4px;
    border-radius: 3px;
    font-family: 'Courier New', monospace;
    font-size: 12px;
}
.user-message pre, .model-message pre {
    background: rgba(0,0,0,0.08);
    padding: 8px;
    border-radius: 6px;
    overflow-x: auto;
    margin: 4px 0;
    font-family: 'Courier New', monospace;
    font-size: 12px;
}
.user-message ul, .user-message ol, .model-message ul, .model-message ol { margin: 4px 0; padding-left: 18px; }
.user-message li, .model-message li { margin: 2px 0; }
.user-message blockquote, .model-message blockquote {
    border-left: 3px solid rgba(0,0,0,0.2);
    margin: 4px 0;
    padding-left: 8px;
    font-style: italic;
}
.user-message strong, .model-message strong { font-weight: 700; }
.user-message em, .model-message em { font-style: italic; }

.bot-acciones {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 10px;
}
.bot-accion {
    background: #fff;
    color: #1f4e9e;
    border: 1.5px solid #1f4e9e;
    border-radius: 999px;
    padding: 6px 14px;
    font-size: 12.5px;
    font-weight: 500;
    cursor: pointer;
    transition: background .2s, color .2s, transform .15s, box-shadow .2s;
}
.bot-accion:hover {
    background: #1f4e9e;
    color: #fff;
    transform: translateY(-1px);
    box-shadow: 0 3px 8px rgba(31, 78, 158, 0.3);
}
.message-time {
    display: block;
    margin-top: 4px;
    font-size: 10px;
    opacity: 0.55;
}

/* Animación de puntos mientras Eri busca */
.typing-indicator {
    background: #fff;
    border: 1px solid #dbe5f5;
    padding: 12px 14px;
    border-radius: 16px 16px 16px 4px;
    text-align: center;
}
.typing-indicator span {
    height: 8px;
    width: 8px;
    background-color: #1f4e9e;
    border-radius: 50%;
    display: inline-block;
    margin: 0 2px;
    opacity: 0.4;
    animation: typing 1.2s infinite;
}
.typing-indicator span:nth-child(2) { animation-delay: 0.2s; }
.typing-indicator span:nth-child(3) { animation-delay: 0.4s; }
@keyframes typing {
    0%   { transform: translateY(0); opacity: 0.4; }
    50%  { transform: translateY(-5px); opacity: 1; }
    100% { transform: translateY(0); opacity: 0.4; }
}

#chat-input {
    display: flex;
    gap: 8px;
    align-items: center;
    padding: 10px 12px;
    border-top: 1px solid #e3ebf7;
    background: #fff;
    flex: 0 0 auto;
}
#chat-input input {
    flex: 1;
    min-width: 0;
    border: 1.5px solid #dbe5f5;
    padding: 11px 16px;
    outline: none;
    font-size: 14px;
    border-radius: 999px;
    background: #f6f9fe;
    color: #1e293b;
    transition: border-color .2s, background .2s;
}
#chat-input input:focus {
    border-color: #1f4e9e;
    background: #fff;
}
#chat-input button {
    padding: 11px 20px;
    border: none;
    background: #1f4e9e;
    color: #fff;
    cursor: pointer;
    font-size: 14px;
    border-radius: 999px;
    transition: background .2s, transform .15s;
    font-weight: 600;
}
#chat-input button:hover:not(:disabled) {
    background: #14306b;
    transform: scale(1.04);
}
#chat-input button:disabled {
    background: #b9c7de;
    cursor: not-allowed;
}

/* Botón para reiniciar la conversación */
#chat-clear-history {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border: none;
    background: rgba(255, 255, 255, 0.15);
    color: #fff;
    cursor: pointer;
    border-radius: 50%;
    transition: all 0.2s ease;
}
#chat-clear-history:hover:not(:disabled) {
    background: rgba(255, 255, 255, 0.28);
    transform: scale(1.1);
}
#chat-clear-history:active:not(:disabled) { transform: scale(0.95); }
#chat-clear-history:disabled { opacity: 0.5; cursor: not-allowed; }

@media (max-width: 520px) {
    #chat-box { right: 8px; bottom: 8px; width: calc(100vw - 16px); height: calc(100vh - 110px); }
    #erik-launcher { right: 14px; bottom: 14px; }
    .erik-hero img { height: 150px; }
}
@media (prefers-reduced-motion: reduce) {
    #chat-toggle, .erik-hero img, .erik-pensando, .msg-row { animation: none !important; }
}
</style>
