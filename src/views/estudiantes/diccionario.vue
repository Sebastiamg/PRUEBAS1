<template>
<div class="le">
    <EncabezadoCurso titulo="Diccionario" subtitulo="Busca el significado de una palabra en español o en inglés." icono="BookIcon" color="violeta" regresar-a="/home" :con-regresar="false" />

    <!-- Buscador -->
    <form class="le-dic-form" role="search" @submit.prevent="buscarSignificado">
        <vs-input v-model="palabra" class="le-dic-campo" icon-pack="feather" icon="icon-search" placeholder="Escribe una palabra…" aria-label="Palabra a buscar" autocomplete="off" spellcheck="false" />
        <div class="le-dic-idioma" role="group" aria-label="Idioma">
            <vs-button color="primary" :type="language === 'es' ? 'filled' : 'border'" :aria-pressed="String(language === 'es')" @click="cambiarIdioma('es')">Español</vs-button>
            <vs-button color="primary" :type="language === 'en' ? 'filled' : 'border'" :aria-pressed="String(language === 'en')" @click="cambiarIdioma('en')">Inglés</vs-button>
        </div>
        <vs-button button="submit" color="primary" type="filled" icon-pack="feather" icon="icon-search" :disabled="!palabra.trim() || buscando">{{ buscando ? 'Buscando…' : 'Buscar' }}</vs-button>
    </form>

    <!-- Cargando -->
    <vx-card v-if="buscando">
        <div aria-busy="true">
            <div class="le-esqueleto le-sk-l1"></div>
            <div class="le-esqueleto le-sk-l2"></div>
            <div class="le-esqueleto le-sk-l2"></div>
        </div>
    </vx-card>

    <!-- Resultado -->
    <vx-card v-else-if="significado.length > 0">
        <div class="le-dic-cab">
            <h2 class="le-dic-palabra">{{ significado[0].word }}</h2>
            <span v-if="significado[0].phonetic" class="le-dic-fonetica">{{ significado[0].phonetic }}</span>
        </div>
        <section v-for="(m, i) in significado[0].meanings" :key="i" class="le-dic-sig">
            <vs-chip v-if="m.partOfSpeech" color="primary" class="le-dic-tipo">{{ m.partOfSpeech }}</vs-chip>
            <ol class="le-dic-defs">
                <li v-for="(d, j) in m.definitions.slice(0, 5)" :key="j" class="le-dic-def">
                    {{ d.definition }}
                    <span v-if="d.example" class="le-dic-ejemplo">Ejemplo: {{ d.example }}</span>
                </li>
            </ol>
        </section>
    </vx-card>

    <!-- Sin resultado -->
    <vx-card v-else-if="buscado">
        <div class="le-estado">
            <feather-icon icon="SearchIcon" svgClasses="w-8 h-8" class="le-estado-icono" />
            <p class="le-estado-titulo">No encontramos esa palabra</p>
            <p class="le-estado-detalle">{{ errorRed ? 'No pudimos conectarnos. Revisa tu internet e inténtalo otra vez.' : 'Revisa que esté bien escrita o prueba con otra palabra. También puedes cambiar el idioma.' }}</p>
        </div>
    </vx-card>

    <!-- Aún no busca -->
    <vx-card v-else>
        <div class="le-estado">
            <feather-icon icon="BookIcon" svgClasses="w-8 h-8" class="le-estado-icono" />
            <p class="le-estado-titulo">¿Qué palabra quieres descubrir?</p>
            <p class="le-estado-detalle">Escríbela arriba y pulsa «Buscar» para ver sus significados y ejemplos.</p>
        </div>
    </vx-card>
</div>
</template>

<script>
import axios from 'axios'
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
export default {
    components: { EncabezadoCurso },
    data() {
        return {
            usuario: [],
            palabra: '',
            significado: [],
            language: 'es',
            buscando: false,
            buscado: false,
            errorRed: false,
        }
    },
    created() {
        this.usuario = JSON.parse(localStorage.getItem('usuario'));
    },
    methods: {
        cambiarIdioma(l) {
            this.language = l
            // Si ya había una palabra, se vuelve a buscar en el otro idioma
            if (this.palabra.trim() && this.buscado) this.buscarSignificado()
        },
        buscarSignificado(){
            let me = this
            const p = me.palabra.trim()
            if (!p) return
            me.significado = []
            me.buscando = true
            me.errorRed = false
            // Evita que una respuesta lenta anterior pise a la más reciente
            const turno = me._turno = (me._turno || 0) + 1
            axios.get('https://api.dictionaryapi.dev/api/v2/entries/'+me.language+'/' + encodeURIComponent(p))
            .then((response) => {
                if (turno !== me._turno) return
                me.significado = response.data;
            })
            .catch((error) => {
                if (turno !== me._turno) return
                // 404 = la palabra no existe; otro error = sin conexión
                me.errorRed = !(error.response && error.response.status === 404)
            })
            .then(() => {
                if (turno !== me._turno) return
                me.buscando = false
                me.buscado = true
            })
        }
    },
}
</script>

<style scoped>
/* Solo acomodo: campo, botones, chips y tarjetas son componentes de Vuexy */
.le-dic-form { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 20px; }
.le-dic-campo { flex: 1 1 260px; }
.le-dic-idioma { display: inline-flex; gap: 6px; }

/* Resultado */
.le-dic-cab { display: flex; flex-wrap: wrap; align-items: baseline; gap: 10px; margin-bottom: 14px; }
.le-dic-palabra { margin: 0; font-size: 1.6rem; font-weight: 700; text-transform: capitalize; }
.le-dic-fonetica { font-size: 0.95rem; opacity: 0.7; }
.le-dic-sig { margin-bottom: 16px; }
.le-dic-sig:last-child { margin-bottom: 0; }
.le-dic-tipo { text-transform: capitalize; margin-left: 0; }
.le-dic-defs { margin: 8px 0 0; padding-left: 22px; }
.le-dic-def { margin-bottom: 10px; font-size: 0.95rem; line-height: 1.5; }
.le-dic-ejemplo { display: block; margin-top: 2px; font-size: 0.85rem; font-style: italic; opacity: 0.7; }

/* Esqueleto (Vuexy no trae) y estados */
.le-esqueleto { height: 16px; margin-bottom: 12px; background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 37%, #f1f5f9 63%); background-size: 400% 100%; animation: le-brillo 1.4s ease infinite; border-radius: 8px; }
.le-sk-l1 { width: 30%; height: 26px; }
.le-sk-l2 { width: 90%; }
@keyframes le-brillo { 0% { background-position: 100% 50%; } 100% { background-position: 0 50%; } }
.le-estado { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 24px 0; text-align: center; }
.le-estado-icono { opacity: 0.5; }
.le-estado-titulo { margin: 0; font-size: 1.05rem; font-weight: 600; }
.le-estado-detalle { margin: 0; max-width: 440px; font-size: 0.9rem; line-height: 1.5; opacity: 0.7; }
@media (prefers-reduced-motion: reduce) { .le-esqueleto { animation: none; } }

/* ==== modo oscuro (solo el esqueleto) ==== */
body.theme-dark .le-esqueleto { background: linear-gradient(90deg, #171e49 25%, #222a5c 37%, #171e49 63%); background-size: 400% 100%; }
/* ==== fin modo oscuro ==== */
</style>
