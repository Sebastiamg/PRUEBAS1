<template>
<div class="gl">
    <encabezado-curso titulo="Glosario" subtitulo="Busca el significado de una palabra." icono="BookIcon" color="violeta" regresar-a="/docente/cursos_asig_docente" />

    <!-- Buscador -->
    <vx-card class="gl-buscador-card">
        <form class="gl-buscador" role="search" @submit.prevent="buscar">
            <vs-input v-model="palabra" class="gl-campo" icon-pack="feather" icon="icon-search" placeholder="Escribe una palabra" aria-label="Palabra a buscar" autocomplete="off" autofocus />
            <div class="gl-idioma" role="group" aria-label="Idioma">
                <vs-button color="primary" :type="language === 'es' ? 'filled' : 'border'" :aria-pressed="String(language === 'es')" @click="cambiarIdioma('es')">Español</vs-button>
                <vs-button color="primary" :type="language === 'en' ? 'filled' : 'border'" :aria-pressed="String(language === 'en')" @click="cambiarIdioma('en')">Inglés</vs-button>
            </div>
            <vs-button button="submit" color="primary" icon-pack="feather" icon="icon-search" :disabled="!palabra.trim() || cargando">{{ cargando ? 'Buscando…' : 'Buscar' }}</vs-button>
        </form>
    </vx-card>

    <!-- Resultado -->
    <div v-if="cargando" class="gl-aviso">Buscando…</div>
    <vx-card v-else-if="!buscado">
        <div class="gl-vacio">
            <feather-icon icon="BookIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="{ background: 'rgba(var(--vs-primary),.15)' }" />
            <p class="gl-vacio-titulo">Consulta el diccionario</p>
            <p class="gl-desc">Escribe una palabra y elige el idioma para ver sus definiciones y ejemplos.</p>
        </div>
    </vx-card>
    <vx-card v-else-if="!significado.length">
        <div class="gl-vacio">
            <feather-icon icon="SearchIcon" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full text-primary" :style="{ background: 'rgba(var(--vs-primary),.15)' }" />
            <p class="gl-vacio-titulo">No encontramos «{{ ultima }}»</p>
            <p class="gl-desc">Revisa la ortografía o prueba con otra palabra.</p>
        </div>
    </vx-card>
    <vx-card v-else class="gl-resultado">
        <div class="gl-palabra">
            <h2 class="gl-palabra-texto">{{ significado[0].word }}</h2>
            <vs-chip v-if="significado[0].phonetic" color="primary" transparent>{{ significado[0].phonetic }}</vs-chip>
        </div>
        <section v-for="(m, i) in significado[0].meanings" :key="i" class="gl-significado">
            <h3 class="gl-tipo">{{ m.partOfSpeech }}</h3>
            <ol class="gl-definiciones">
                <li v-for="(d, j) in m.definitions.slice(0, 8)" :key="j">
                    <span class="gl-def"><vs-chip v-if="d.uso" color="warning" transparent>{{ d.uso }}</vs-chip>{{ d.definition }}</span>
                    <span v-if="d.example" class="gl-ejemplo">Ejemplo: {{ d.example }}</span>
                    <span v-if="d.synonyms && d.synonyms.length" class="gl-sinonimos">Sinónimos: {{ d.synonyms.slice(0, 6).join(', ') }}</span>
                </li>
            </ol>
        </section>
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
            palabra: '',
            ultima: '',
            significado: [],
            language: 'es',
            cargando: false,
            buscado: false,
        }
    },
    methods: {
        cambiarIdioma(l) {
            this.language = l
            if (this.palabra.trim() && this.buscado) this.buscar()
        },
        buscar() {
            const p = this.palabra.trim()
            if (!p || this.cargando) return
            this.cargando = true
            this.significado = []
            this.ultima = p
            const pedido = this.language === 'es' ? this.buscarEs(p) : this.buscarEn(p)
            pedido
                .then((r) => { this.significado = r })
                .catch(() => { this.significado = [] })
                .finally(() => { this.cargando = false; this.buscado = true })
        },
        // Español: diccionario de la RAE (rae-api.com)
        buscarEs(p) {
            return axios.get('https://rae-api.com/api/words/' + encodeURIComponent(p.toLowerCase())).then((r) => {
                const d = r.data && r.data.data
                if (!d || !d.meanings || !d.meanings.length) return []
                const meanings = []
                d.meanings.forEach((lema) => {
                    const grupos = {}
                    ;(lema.senses || []).forEach((sn) => {
                        const tipo = (sn.category_labels && sn.category_labels[0]) || sn.category || 'definición'
                        if (!grupos[tipo]) { grupos[tipo] = { partOfSpeech: tipo, definitions: [] }; meanings.push(grupos[tipo]) }
                        grupos[tipo].definitions.push({
                            definition: sn.description || sn.raw,
                            example: (sn.examples && sn.examples[0]) || '',
                            uso: { rare: 'poco usado', obsolete: 'desusado' }[sn.usage] || '',
                            synonyms: (sn.synonyms_v2 && sn.synonyms_v2.length ? sn.synonyms_v2 : (sn.synonyms || []).map((w) => ({ word: w })))
                                .filter((x) => x.kind !== 'related' || !sn.synonyms_v2.some((y) => y.kind === 'synonym'))
                                .map((x) => (x.label ? x.word + ' (' + x.label + ')' : x.word)),
                        })
                    })
                })
                return meanings.length ? [{ word: d.word || p, phonetic: '', meanings }] : []
            })
        },
        // Inglés: dictionaryapi.dev
        buscarEn(p) {
            return axios.get('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(p))
                .then((r) => (Array.isArray(r.data) ? r.data : []))
        },
    },
}
</script>

<style scoped>
/* Solo acomodo (flex/grid/espaciado); el aspecto lo ponen los componentes Vuexy */
.gl { max-width: 860px; }
.gl-desc { margin: 2px 0 0; font-size: 0.875rem; opacity: 0.7; }
.gl-buscador { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
.gl-campo { flex: 1; min-width: 12rem; }
.gl-idioma { display: inline-flex; gap: 6px; }
.gl-aviso { padding: 24px; text-align: center; font-size: 0.875rem; opacity: 0.7; }
.gl-vacio { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 16px; text-align: center; }
.gl-vacio-titulo { margin: 0; font-weight: 600; }
.gl-palabra { display: flex; align-items: baseline; flex-wrap: wrap; gap: 8px 12px; margin-bottom: 14px; padding-bottom: 12px; border-bottom: 1px solid rgba(128, 128, 128, 0.2); }
.gl-palabra-texto { margin: 0; font-size: 1.6rem; font-weight: 700; text-transform: capitalize; }
.gl-sinonimos { display: block; margin-top: 2px; font-size: 0.82rem; opacity: 0.8; }
.gl-significado { margin-bottom: 16px; }
.gl-tipo { margin: 0 0 6px; font-size: 0.75rem; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; opacity: 0.8; }
.gl-definiciones { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 8px; }
.gl-def { display: block; line-height: 1.45; }
.gl-ejemplo { display: block; margin-top: 2px; font-size: 0.85rem; font-style: italic; opacity: 0.7; }
</style>
