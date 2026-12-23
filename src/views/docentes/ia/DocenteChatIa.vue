<template>
  <div class="chat-page" v-if="usuario.id_group == 1 || usuario.id_group == 6 || usuario.id_group == 10">
    <!-- Encabezado -->
    <vx-card class="chat-header">
      <div class="header-content">
        <vs-avatar color="primary" icon-pack="feather" icon="icon-cpu" size="52px" />
        <div class="header-info">
          <h4>Prolipa AI - Asistente Inteligente</h4>
          <vs-chip color="success" transparent>En línea • IA Activa</vs-chip>
        </div>
        <div class="header-actions">
          <vs-button v-if="messages.length > 1" color="primary" type="border" icon-pack="feather" icon="icon-message-square" title="Empezar de nuevo" @click="confirmNewChat">Empezar de nuevo</vs-button>
        </div>
      </div>
    </vx-card>

    <!-- Conversación -->
    <vx-card class="chat-container">
      <div class="messages-area" ref="messagesArea">
        <div
          v-for="(message, index) in messages"
          :key="index"
          :class="['message', message.type]"
        >
          <vs-avatar v-if="message.type === 'bot'" color="primary" icon-pack="feather" icon="icon-cpu" size="40px" />
          <div class="message-content">
            <div :class="['message-bubble', message.type === 'user' ? 'bg-primary-gradient text-white' : 'message-bot']" v-html="formatMessage(message.text)"></div>
            <span class="message-time">{{ message.time }}</span>
          </div>
          <vs-avatar v-if="message.type === 'user'" color="success" :text="getUserInitials()" size="40px" />
        </div>

        <!-- Escribiendo -->
        <div class="message bot typing-indicator" v-if="isTyping" aria-label="Prolipa AI está escribiendo">
          <vs-avatar color="primary" icon-pack="feather" icon="icon-cpu" size="40px" />
          <div class="message-content">
            <div class="message-bubble message-bot typing">
              <span class="dot"></span>
              <span class="dot"></span>
              <span class="dot"></span>
            </div>
          </div>
        </div>
      </div>

      <!-- Sugerencias rápidas -->
      <div class="quick-suggestions" v-if="showSuggestions && messages.length <= 1">
        <span class="suggestion-label">Sugerencias rápidas:</span>
        <div class="suggestions-list">
          <vs-button
            v-for="(suggestion, index) in suggestions"
            :key="index"
            color="primary"
            type="border"
            @click="sendSuggestion(suggestion)"
          >{{ suggestion }}</vs-button>
        </div>
      </div>

      <!-- Escribir mensaje -->
      <div class="input-area">
        <div class="input-container">
          <vs-input
            class="input-campo"
            v-model="userInput"
            @keyup.enter="sendMessage"
            placeholder="Escribe cualquier pregunta..."
            :disabled="isTyping"
            ref="inputField"
          />
          <vs-button
            color="primary"
            icon-pack="feather"
            icon="icon-send"
            title="Enviar"
            aria-label="Enviar mensaje"
            :disabled="!userInput.trim() || isTyping"
            @click="sendMessage"
          />
        </div>
        <p class="input-hint">🤖 Pregunta lo que quieras • Prolipa AI puede responder cualquier consulta</p>
      </div>
    </vx-card>
  </div>

  <!-- Acceso restringido -->
  <vx-card class="access-denied" v-else>
    <feather-icon icon="LockIcon" svgClasses="w-8 h-8" class="p-4 inline-flex rounded-full text-danger" :style="{ background: 'rgba(var(--vs-danger),.15)' }" />
    <h4>Acceso Restringido</h4>
    <p>No tienes permisos para acceder a esta sección.</p>
  </vx-card>
</template>

<script>
export default {
  data() {
    return {
      usuario: [],
      userInput: '',
      messages: [],
      isTyping: false,
      showSuggestions: true,
      conversationHistory: [],
      // Configuración de APIs (múltiples opciones de fallback)
      apis: [
        {
          name: 'gemini',
          url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent',
          key: 'AIzaSyDxG7aeJOuw8GpHnlvRu1wv8FKca-aO6qI'
        }
      ],
      suggestions: [
        '¿Cuánto es 125 × 48?',
        '¿Cuál es la capital de Ecuador?',
        'Explícame la fotosíntesis',
        '¿Cuántas provincias tiene Ecuador?',
        'Dame un dato curioso'
      ]
    };
  },
  created() {
    this.usuario = JSON.parse(localStorage.getItem('usuario')) || {};
    this.resetChat();
  },
  methods: {
    confirmNewChat() {
      if (this.messages.length > 1) {
        this.$vs.dialog({
          type: 'confirm',
          color: 'danger',
          title: '¿Empezar de nuevo?',
          text: 'Se perderá el historial de la conversación actual. ¿Deseas continuar?',
          accept: this.resetChat,
          acceptText: 'Sí, empezar de nuevo',
          cancelText: 'Cancelar'
        });
      } else {
        this.resetChat();
      }
    },
    confirmClearAll() {
      if (this.messages.length > 0) {
        this.$vs.dialog({
          type: 'confirm',
          color: 'danger',
          title: '¿Limpiar todo?',
          text: 'Se borrarán todos los mensajes de la pantalla. ¿Deseas continuar?',
          accept: this.clearAll
        });
      }
    },
    resetChat() {
      this.messages = [];
      this.conversationHistory = [];
      this.showSuggestions = true;
      this.isTyping = false;
      this.userInput = '';
      this.addBotMessage('¡Hola! 👋 Soy **Prolipa AI**, tu asistente inteligente.\n\n🤖 **Puedo responder cualquier pregunta:**\n• Matemáticas y cálculos\n• Ciencias y tecnología\n• Historia y geografía\n• Idiomas y literatura\n• Tareas escolares\n• ¡Y mucho más!\n\n¿En qué puedo ayudarte hoy?');
    },
    clearAll() {
      this.messages = [];
      this.conversationHistory = [];
      this.showSuggestions = true; // Mostramos sugerencias si está vacío
      this.isTyping = false;
      this.userInput = '';
    },
    getUserInitials() {
      if (this.usuario && this.usuario.nombre) {
        const parts = this.usuario.nombre.split(' ');
        return parts.map(p => p[0]).join('').substring(0, 2).toUpperCase();
      }
      return 'U';
    },
    getCurrentTime() {
      const now = new Date();
      return now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    },
    formatMessage(text) {
      return text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/\n/g, '<br>')
        .replace(/• /g, '&bull; ');
    },
    addBotMessage(text) {
      this.messages.push({
        type: 'bot',
        text: text,
        time: this.getCurrentTime()
      });
      this.$nextTick(() => {
        this.scrollToBottom();
      });
    },
    addUserMessage(text) {
      this.messages.push({
        type: 'user',
        text: text,
        time: this.getCurrentTime()
      });
      this.$nextTick(() => {
        this.scrollToBottom();
      });
    },
    scrollToBottom() {
      if (this.$refs.messagesArea) {
        this.$refs.messagesArea.scrollTop = this.$refs.messagesArea.scrollHeight;
      }
    },
    // async callGeminiAPI(prompt) {
    //   // Usar el proxy Laravel del backend para evitar CORS
    //   const proxyUrl = 'http://localhost:8000/api/gemini-proxy';

    //   const contents = [
    //     {
    //       role: 'user',
    //       parts: [{ text: 'Eres Prolipa AI, un asistente educativo amigable para estudiantes y docentes de Ecuador y Latinoamérica. Responde SIEMPRE en español de forma clara, concisa y educativa. Usa emojis ocasionalmente para hacer las respuestas más amigables. Si te preguntan operaciones matemáticas, calcula y muestra el resultado. Adapta tus respuestas al nivel educativo apropiado. Sé amable y motivador.' }]
    //     },
    //     {
    //       role: 'model',
    //       parts: [{ text: '¡Entendido! Soy Prolipa AI, tu asistente educativo. Respondo en español, uso emojis cuando es apropiado y puedo hacer cálculos matemáticos. ¿En qué puedo ayudarte hoy? 😊' }]
    //     },
    //     ...this.conversationHistory.slice(-8),
    //     {
    //       role: 'user',
    //       parts: [{ text: prompt }]
    //     }
    //   ];

    //   const response = await fetch(proxyUrl, {
    //     method: 'POST',
    //     headers: { 'Content-Type': 'application/json' },
    //     body: JSON.stringify({
    //       contents: contents,
    //       generationConfig: {
    //         temperature: 0.7,
    //         maxOutputTokens: 1024,
    //       }
    //     })
    //   });

    //   if (!response.ok) {
    //     const errorData = await response.json().catch(() => ({}));
    //     console.error('Gemini API Error:', errorData);
    //     throw new Error('API Error');
    //   }

    //   const data = await response.json();

    //   if (data.candidates && data.candidates[0] && data.candidates[0].content) {
    //     const text = data.candidates[0].content.parts[0].text;
    //     this.conversationHistory.push({ role: 'user', parts: [{ text: prompt }] });
    //     this.conversationHistory.push({ role: 'model', parts: [{ text }] });
    //     return text;
    //   }

    //   throw new Error('No response');
    // },
    async callGroqAPI(prompt) {
      const proxyUrl = 'http://localhost:8000/api/groq-proxy';

      const messages = [
        {
          role: 'system',
          content: 'Eres Prolipa AI, un asistente educativo amigable para estudiantes y docentes de Ecuador y Latinoamérica. Responde SIEMPRE en español, de forma clara, educativa y amable. Usa emojis ocasionalmente.'
        },
        ...this.conversationHistory.slice(-8),
        {
          role: 'user',
          content: prompt
        }
      ];

      const response = await fetch(proxyUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages })
      });

      if (!response.ok) throw new Error('Groq API Error');

      const data = await response.json();

      const text = data.choices[0].message.content;

      this.conversationHistory.push({ role: 'user', content: prompt });
      this.conversationHistory.push({ role: 'assistant', content: text });

      return text;
    },

    solveMath(input) {
      let cleanInput = input.toLowerCase()
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .replace(/cuanto es/gi, '').replace(/cuanto da/gi, '')
        .replace(/\?/g, '').trim()
        .replace(/\bmas\b/gi, '+').replace(/\bmenos\b/gi, '-')
        .replace(/\bpor\b/gi, '*').replace(/\bentre\b/gi, '/')
        .replace(/\bx\b/gi, '*').replace(/×/g, '*').replace(/÷/g, '/').trim();

      const pattern = /(\d+\.?\d*)\s*([\+\-\*\/])\s*(\d+\.?\d*)/;
      try {
        if (pattern.test(cleanInput)) {
          const match = cleanInput.match(pattern);
          const num1 = parseFloat(match[1]);
          const op = match[2];
          const num2 = parseFloat(match[3]);
          let result, expr;

          switch(op) {
            case '+': result = num1 + num2; expr = `${num1} + ${num2}`; break;
            case '-': result = num1 - num2; expr = `${num1} - ${num2}`; break;
            case '*': result = num1 * num2; expr = `${num1} × ${num2}`; break;
            case '/':
              if (num2 === 0) return '⚠️ ¡No se puede dividir entre cero!';
              result = num1 / num2; expr = `${num1} ÷ ${num2}`;
              break;
          }

          if (result !== undefined) {
            const formatted = Number.isInteger(result) ? result : parseFloat(result.toFixed(4));
            return `🧮 **${expr} = ${formatted}**`;
          }
        }
      } catch (e) { return null; }
      return null;
    },
    getLocalResponse(input) {
      const lower = input.toLowerCase();

      // Matemáticas
      const math = this.solveMath(input);
      if (math) return math;

      // Respuestas educativas locales
      if (lower.includes('provincia') && lower.includes('ecuador'))
        return '🇪🇨 Ecuador tiene **24 provincias**:\n\n**Costa:** Esmeraldas, Manabí, Santa Elena, Guayas, Los Ríos, El Oro\n**Sierra:** Carchi, Imbabura, Pichincha, Santo Domingo, Cotopaxi, Tungurahua, Bolívar, Chimborazo, Cañar, Azuay, Loja\n**Oriente:** Sucumbíos, Napo, Orellana, Pastaza, Morona Santiago, Zamora Chinchipe\n**Insular:** Galápagos';

      if (lower.includes('capital') && lower.includes('ecuador'))
        return '🇪🇨 La capital de Ecuador es **Quito**, ubicada en la provincia de Pichincha, en la Sierra.';

      if (lower.includes('fotosintesis') || lower.includes('fotosíntesis'))
        return '🌱 **La fotosíntesis** es el proceso por el cual las plantas convierten:\n\n• **Luz solar** ☀️\n• **Agua** 💧\n• **Dióxido de carbono (CO₂)** 🌫️\n\nEn:\n• **Glucosa** (alimento) 🍬\n• **Oxígeno** (O₂) que liberan al aire 💨\n\n*Fórmula:* 6CO₂ + 6H₂O + Luz → C₆H₁₂O₆ + 6O₂';

      if (lower.includes('hola')) return '¡Hola! 👋 ¿En qué puedo ayudarte hoy?';
      if (lower.includes('gracias')) return '¡De nada! 😊 Estoy aquí para ayudarte siempre.';
      if (lower.includes('quien eres') || lower.includes('quién eres'))
        return '🤖 Soy **Prolipa AI**, tu asistente educativo inteligente. Puedo ayudarte con tareas, resolver dudas, hacer cálculos matemáticos y responder preguntas sobre cualquier tema. ¡Pregúntame lo que quieras!';

      if (lower.includes('dato curioso'))
        return '🧠 **Dato curioso:** ¿Sabías que el cerebro humano tiene aproximadamente **86 mil millones de neuronas**? ¡Es el órgano más complejo del universo conocido! 🌟';

      if (lower.includes('tabla') && lower.includes('multiplicar'))
        return '✖️ **Tablas de multiplicar básicas:**\n\n2×2=4, 2×3=6, 2×4=8, 2×5=10\n3×3=9, 3×4=12, 3×5=15\n4×4=16, 4×5=20\n5×5=25\n\n¿Necesitas una tabla específica?';

      // Respuesta genérica mejorada
      return '📚 Esa es una excelente pregunta. Estoy procesando la información para darte la mejor respuesta. ¿Podrías darme más detalles o intentar reformular tu pregunta?';
    },
    async sendMessage() {
      const message = this.userInput.trim();
      if (!message) return;

      this.addUserMessage(message);
      this.userInput = '';
      this.showSuggestions = false;
      this.isTyping = true;

      try {
        // Primero intentar con la API de Groq
        const response = await this.callGroqAPI(message);
        this.isTyping = false;
        this.addBotMessage(response);
      } catch (error) {
        console.error('API Error:', error);
        this.isTyping = false;
        // Fallback a respuestas locales inteligentes
        const localResponse = this.getLocalResponse(message);
        this.addBotMessage(localResponse);
      }
    },
    sendSuggestion(suggestion) {
      this.userInput = suggestion;
      this.sendMessage();
    }
  }
};
</script>

<style scoped>
/* Solo acomodo (flex/espaciado/animación de «escribiendo»); botones, tarjetas, avatares y chips son de Vuexy */
.chat-header { margin-bottom: 20px; }
.header-content { display: flex; align-items: center; gap: 16px; }
.header-info h4 { margin: 0 0 6px 0; }
.header-actions { margin-left: auto; display: flex; gap: 12px; }

.chat-container >>> .vx-card__body { display: flex; flex-direction: column; height: calc(100vh - 290px); min-height: 460px; padding: 0; }
.messages-area { flex: 1; overflow-y: auto; padding: 24px; display: flex; flex-direction: column; gap: 16px; }

.message { display: flex; gap: 12px; max-width: 85%; }
.message.user { align-self: flex-end; flex-direction: row-reverse; }
.message.bot { align-self: flex-start; }
.message-content { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.message-bubble { padding: 12px 16px; border-radius: 18px; line-height: 1.6; font-size: 0.95rem; }
.message.bot .message-bubble { border-bottom-left-radius: 6px; }
.message.user .message-bubble { border-bottom-right-radius: 6px; }
.message-bot { background: rgba(var(--vs-primary), 0.1); }
.message-time { font-size: 0.75rem; opacity: 0.6; padding: 0 4px; }
.message.user .message-time { text-align: right; }

.typing-indicator .message-bubble.typing { display: flex; gap: 6px; padding: 16px 20px; }
.typing-indicator .dot { width: 8px; height: 8px; background: rgba(var(--vs-primary), 1); border-radius: 50%; opacity: 0.6; animation: bounce 1.4s infinite ease-in-out; }
.typing-indicator .dot:nth-child(2) { animation-delay: 0.2s; }
.typing-indicator .dot:nth-child(3) { animation-delay: 0.4s; }
@keyframes bounce { 0%, 80%, 100% { transform: translateY(0); } 40% { transform: translateY(-8px); } }
@media (prefers-reduced-motion: reduce) { .typing-indicator .dot { animation: none; } }

.quick-suggestions { padding: 16px 24px; }
.suggestion-label { display: block; font-size: 0.8rem; opacity: 0.7; margin-bottom: 12px; }
.suggestions-list { display: flex; flex-wrap: wrap; gap: 8px; }

.input-area { padding: 16px 24px 20px; }
.input-container { display: flex; align-items: center; gap: 12px; }
.input-campo { flex: 1; }
.input-hint { text-align: center; font-size: 0.75rem; opacity: 0.6; margin: 10px 0 0; }

.access-denied { text-align: center; }
.access-denied >>> .vx-card__body { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 48px 16px; }
.access-denied h4, .access-denied p { margin: 0; }

@media (max-width: 768px) {
  .header-content { flex-wrap: wrap; }
  .header-actions { width: 100%; margin: 0; }
  .message { max-width: 95%; }
  .suggestions-list { flex-direction: column; align-items: stretch; }
}
</style>
