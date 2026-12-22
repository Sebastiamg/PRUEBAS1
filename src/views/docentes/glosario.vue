<template>
<div class="gl">
    <encabezado-curso titulo="Glosario" subtitulo="Busca el significado de una palabra." icono="BookIcon" color="violeta" regresar-a="/docente/cursos_asig_docente" />

    <!-- Buscador -->
    <form class="gl-buscador" role="search" @submit.prevent="buscar">
        <div class="gl-campo">
            <feather-icon icon="SearchIcon" svgClasses="w-4 h-4" class="gl-lupa" />
            <input v-model="palabra" class="gl-input" type="text" placeholder="Escribe una palabra" aria-label="Palabra a buscar" autocomplete="off" autofocus>
        </div>
        <div class="gl-idioma" role="group" aria-label="Idioma">
            <button type="button" class="gl-idioma-op" :class="{ 'gl-idioma-activo': language === 'es' }" :aria-pressed="String(language === 'es')" @click="cambiarIdioma('es')">Español</button>
            <button type="button" class="gl-idioma-op" :class="{ 'gl-idioma-activo': language === 'en' }" :aria-pressed="String(language === 'en')" @click="cambiarIdioma('en')">Inglés</button>
        </div>
        <button type="submit" class="gl-boton" :disabled="!palabra.trim() || cargando">{{ cargando ? 'Buscando…' : 'Buscar' }}</button>
    </form>

    <!-- Resultado -->
    <div v-if="cargando" class="gl-aviso">Buscando…</div>
    <div v-else-if="!buscado" class="gl-vacio">
        <span class="gl-vacio-icono"><feather-icon icon="BookIcon" svgClasses="w-6 h-6" /></span>
        <p class="gl-vacio-titulo">Consulta el diccionario</p>
        <p class="gl-desc">Escribe una palabra y elige el idioma para ver sus definiciones y ejemplos.</p>
    </div>
    <div v-else-if="!significado.length" class="gl-vacio">
        <span class="gl-vacio-icono"><feather-icon icon="SearchIcon" svgClasses="w-6 h-6" /></span>
        <p class="gl-vacio-titulo">No encontramos «{{ ultima }}»</p>
        <p class="gl-desc">Revisa la ortografía o prueba con otra palabra.</p>
    </div>
    <article v-else class="gl-resultado">
        <header class="gl-palabra">
            <h2 class="gl-palabra-texto">{{ significado[0].word }}</h2>
            <span v-if="significado[0].phonetic" class="gl-fonetica">{{ significado[0].phonetic }}</span>
        </header>
        <section v-for="(m, i) in significado[0].meanings" :key="i" class="gl-significado">
            <h3 class="gl-tipo">{{ m.partOfSpeech }}</h3>
            <ol class="gl-definiciones">
                <li v-for="(d, j) in m.definitions.slice(0, 8)" :key="j">
                    <span class="gl-def"><em v-if="d.uso" class="gl-uso">{{ d.uso }}</em>{{ d.definition }}</span>
                    <span v-if="d.example" class="gl-ejemplo">Ejemplo: {{ d.example }}</span>
                    <span v-if="d.synonyms && d.synonyms.length" class="gl-sinonimos">Sinónimos: {{ d.synonyms.slice(0, 6).join(', ') }}</span>
                </li>
            </ol>
        </section>
    </article>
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
.gl{ max-width: 860px; }
.gl-desc{ margin: 2px 0 0; font-size: 0.875rem; color: #64748b; }
.gl-buscador{ display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-bottom: 20px; padding: 14px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.gl-campo{ position: relative; flex: 1; min-width: 12rem; }
.gl-campo .gl-lupa{ position: absolute !important; left: 12px; top: 50%; transform: translateY(-50%); display: flex; color: #94a3b8; pointer-events: none; }
.gl-input{ width: 100%; height: 40px; padding: 9px 12px 9px 34px; font-family: inherit; font-size: 0.95rem; color: #0f172a; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; outline: none; }
.gl-input:focus{ border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.gl-idioma{ display: inline-flex; padding: 3px; background: #f1f5f9; border-radius: 10px; }
.gl-idioma-op{ padding: 6px 14px; font-size: 0.85rem; font-weight: 500; color: #64748b; background: none; border: 0; border-radius: 8px; cursor: pointer; }
.gl-idioma-activo{ color: #0f172a; background: #fff; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.1); }
.gl-boton{ height: 40px; padding: 0 20px; font-size: 0.875rem; font-weight: 600; color: #fff; background: #0284c7; border: 0; border-radius: 10px; cursor: pointer; }
.gl-boton:hover:not(:disabled){ background: #0369a1; }
.gl-boton:disabled{ opacity: 0.55; cursor: not-allowed; }
.gl-aviso{ padding: 24px; text-align: center; font-size: 0.875rem; color: #64748b; }
.gl-vacio{ display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 32px 16px; text-align: center; border: 1px dashed #cbd5e1; border-radius: 16px; background: #fff; }
.gl-vacio-icono{ display: grid; place-items: center; width: 48px; height: 48px; border-radius: 999px; background: #f5f3ff; color: #7c3aed; }
.gl-vacio-titulo{ margin: 0; font-weight: 600; color: #334155; }
.gl-resultado{ padding: 20px; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.gl-palabra{ display: flex; align-items: baseline; flex-wrap: wrap; gap: 8px 12px; margin-bottom: 14px; padding-bottom: 12px; border-bottom: 1px solid #eef2f7; }
.gl-palabra-texto{ margin: 0; font-size: 1.6rem; font-weight: 700; color: #0f172a; text-transform: capitalize; }
.gl-fonetica{ font-size: 0.95rem; color: #7c3aed; }
.gl-uso{ margin-right: 6px; padding: 1px 8px; font-size: 0.72rem; font-style: normal; font-weight: 600; color: #b45309; background: #fffbeb; border-radius: 999px; }
.gl-sinonimos{ display: block; margin-top: 2px; font-size: 0.82rem; color: #0369a1; }
.gl-significado{ margin-bottom: 16px; }
.gl-tipo{ margin: 0 0 6px; font-size: 0.75rem; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: #0369a1; }
.gl-definiciones{ margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 8px; color: #334155; }
.gl-def{ display: block; line-height: 1.45; }
.gl-ejemplo{ display: block; margin-top: 2px; font-size: 0.85rem; font-style: italic; color: #64748b; }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .gl-desc { color: #c2c6dc; }
body.theme-dark .gl-buscador { background: #171e49; border: 1px solid #414561; }
body.theme-dark .gl-campo .gl-lupa { color: #9aa3c7; }
body.theme-dark .gl-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .gl-idioma { background: #222a5c; }
body.theme-dark .gl-idioma-op { color: #c2c6dc; }
body.theme-dark .gl-idioma-activo { color: #ebeefd; background: #171e49; }
body.theme-dark .gl-aviso { color: #c2c6dc; }
body.theme-dark .gl-vacio { border: 1px dashed #414561; background: #171e49; }
body.theme-dark .gl-vacio-icono { background: hsla(250,100%,60%,.16); color: hsl(262,75%,74%); }
body.theme-dark .gl-vacio-titulo { color: #ebeefd; }
body.theme-dark .gl-resultado { background: #171e49; border: 1px solid #414561; }
body.theme-dark .gl-palabra { border-bottom: 1px solid #414561; }
body.theme-dark .gl-palabra-texto { color: #ebeefd; }
body.theme-dark .gl-fonetica { color: hsl(262,75%,74%); }
body.theme-dark .gl-uso { color: hsl(26,75%,74%); background: hsla(48,100%,60%,.16); }
body.theme-dark .gl-sinonimos { color: hsl(201,75%,74%); }
body.theme-dark .gl-tipo { color: hsl(201,75%,74%); }
body.theme-dark .gl-definiciones { color: #ebeefd; }
body.theme-dark .gl-ejemplo { color: #c2c6dc; }
/* ==== fin modo oscuro ==== */
</style>
