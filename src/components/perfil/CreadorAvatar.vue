<template>
<div>
    <vs-popup class="avatar-popup" title="Crea tu avatar" :active="activo" @update:active="$emit('update:activo', $event)">
        <div class="avatar-creador">
            <div class="avatar-vista">
                <!-- Los colores van como atributos: el SVG se convierte en imagen y no lleva el CSS -->
                <svg ref="svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="400" height="400">
                    <rect width="200" height="200" :fill="a.fondo" />

                    <!-- Pelo por detrás -->
                    <path v-if="a.peinado === 'largo'" d="M50 92 C46 30 154 30 150 92 L158 164 Q130 176 100 170 Q70 176 42 164 Z" :fill="a.colorPelo" />
                    <circle v-if="a.peinado === 'mono'" cx="100" cy="34" r="20" :fill="a.colorPelo" />
                    <g v-if="a.peinado === 'rizado'" :fill="a.colorPelo">
                        <circle v-for="(r, i) in rizos" :key="i" :cx="r[0]" :cy="r[1]" r="17" />
                    </g>

                    <path d="M34 200 C38 160 65 144 100 144 C135 144 162 160 166 200 Z" :fill="a.ropa" />
                    <rect x="86" y="122" width="28" height="32" rx="12" :fill="a.piel" />
                    <path d="M84 146 Q100 162 116 146" fill="none" stroke="#ffffff" stroke-opacity="0.6" stroke-width="4" stroke-linecap="round" />

                    <circle cx="56" cy="94" r="10" :fill="a.piel" />
                    <circle cx="144" cy="94" r="10" :fill="a.piel" />
                    <ellipse cx="100" cy="90" rx="45" ry="50" :fill="a.piel" />

                    <!-- Barba -->
                    <path v-if="a.barba === 'barba'" d="M57 98 C58 154 142 154 143 98 C134 112 124 112 114 108 Q100 102 86 108 C76 112 66 112 57 98 Z" :fill="a.colorPelo" />

                    <!-- Pelo por delante -->
                    <path v-if="a.peinado === 'corto'" d="M55 84 C48 26 152 26 145 84 C138 62 128 58 100 58 C72 58 62 62 55 84 Z" :fill="a.colorPelo" />
                    <path v-if="a.peinado === 'lado'" d="M54 90 C44 30 120 22 140 50 C152 62 148 78 145 90 C140 66 126 62 118 52 C104 70 76 74 62 70 Z" :fill="a.colorPelo" />
                    <path v-if="a.peinado === 'largo' || a.peinado === 'mono'" d="M55 92 C48 28 152 28 145 92 C138 66 118 60 108 48 C96 66 72 68 62 68 Z" :fill="a.colorPelo" />
                    <path v-if="a.peinado === 'rizado'" d="M55 80 Q62 56 78 62 Q88 46 102 58 Q118 46 126 62 Q142 58 145 80 C150 24 50 24 55 80 Z" :fill="a.colorPelo" />

                    <!-- Cejas y ojos -->
                    <path d="M73 79 Q82 74 91 79 M109 79 Q118 74 127 79" fill="none" :stroke="a.peinado === 'ninguno' ? '#5b4636' : a.colorPelo" stroke-width="3.5" stroke-linecap="round" />
                    <g v-if="a.ojos === 'felices'" fill="none" stroke="#2b2118" stroke-width="3.5" stroke-linecap="round">
                        <path d="M75 93 Q82 85 89 93" />
                        <path d="M111 93 Q118 85 125 93" />
                    </g>
                    <g v-else>
                        <g v-if="a.ojos === 'grandes'" fill="#ffffff">
                            <circle cx="82" cy="91" r="8" />
                            <circle cx="118" cy="91" r="8" />
                        </g>
                        <circle cx="82" cy="91" r="4.5" :fill="a.colorOjos" />
                        <circle cx="118" cy="91" r="4.5" :fill="a.colorOjos" />
                        <circle cx="83.5" cy="89.5" r="1.4" fill="#ffffff" />
                        <circle cx="119.5" cy="89.5" r="1.4" fill="#ffffff" />
                    </g>

                    <path d="M100 94 Q96 108 101 109" fill="none" stroke="#000000" stroke-opacity="0.2" stroke-width="3" stroke-linecap="round" />
                    <path v-if="a.barba === 'bigote' || a.barba === 'barba'" d="M80 118 Q90 108 100 116 Q110 108 120 118 Q110 122 100 119 Q90 122 80 118 Z" :fill="a.colorPelo" />

                    <!-- Boca -->
                    <path v-if="a.boca === 'sonrisa'" d="M85 121 Q100 134 115 121" fill="none" stroke="#8a2f2f" stroke-width="4" stroke-linecap="round" />
                    <path v-if="a.boca === 'risa'" d="M84 119 Q100 144 116 119 Z" fill="#8a2f2f" />
                    <path v-if="a.boca === 'serio'" d="M89 125 L111 125" stroke="#8a2f2f" stroke-width="4" stroke-linecap="round" />

                    <!-- Gafas -->
                    <g v-if="a.gafas !== 'ninguna'" fill="none" stroke="#1f2937" stroke-width="3">
                        <template v-if="a.gafas === 'redondas'">
                            <circle cx="82" cy="91" r="14" />
                            <circle cx="118" cy="91" r="14" />
                        </template>
                        <template v-else>
                            <rect x="67" y="80" width="29" height="22" rx="4" />
                            <rect x="104" y="80" width="29" height="22" rx="4" />
                        </template>
                        <path d="M96 89 Q100 85 104 89 M67 89 L56 88 M133 89 L144 88" />
                    </g>
                </svg>
                <vs-button type="border" size="small" icon-pack="feather" icon="icon-shuffle" @click="alAzar">Al azar</vs-button>
            </div>

            <div class="avatar-opciones">
                <div v-for="grupo in grupos" :key="grupo.clave" class="avatar-grupo">
                    <span class="avatar-titulo">{{ grupo.titulo }}</span>
                    <div class="avatar-lista">
                        <template v-if="grupo.colores">
                            <button v-for="c in grupo.colores" :key="c" type="button" class="avatar-color" :class="{ activo: a[grupo.clave] === c }" :style="{ background: c }" :aria-label="grupo.titulo + ' ' + c" @click="a[grupo.clave] = c"></button>
                        </template>
                        <template v-else>
                            <button v-for="o in grupo.opciones" :key="o.valor" type="button" class="avatar-opcion" :class="{ activo: a[grupo.clave] === o.valor }" @click="a[grupo.clave] = o.valor">{{ o.texto }}</button>
                        </template>
                    </div>
                </div>
            </div>
        </div>

        <div class="avatar-acciones">
            <vs-button type="flat" color="dark" @click="$emit('update:activo', false)">Cancelar</vs-button>
            <vs-button color="primary" icon-pack="feather" icon="icon-check" :disabled="generando" @click="usar">Usar este avatar</vs-button>
        </div>
    </vs-popup>
</div>
</template>

<script>
const lista = pares => pares.map(([valor, texto]) => ({ valor, texto }))

const GRUPOS = [
    { clave: 'piel', titulo: 'Tono de piel', colores: ['#ffe0bd', '#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#5c3317'] },
    { clave: 'peinado', titulo: 'Peinado', opciones: lista([['corto', 'Corto'], ['lado', 'De lado'], ['largo', 'Largo'], ['rizado', 'Rizado'], ['mono', 'Moño'], ['ninguno', 'Sin pelo']]) },
    { clave: 'colorPelo', titulo: 'Color de pelo', colores: ['#1f1a17', '#4a2f1b', '#8b5a2b', '#d6a756', '#b4452b', '#9ca3af'] },
    { clave: 'ojos', titulo: 'Ojos', opciones: lista([['normales', 'Normales'], ['grandes', 'Grandes'], ['felices', 'Felices']]) },
    { clave: 'colorOjos', titulo: 'Color de ojos', colores: ['#2b2118', '#7a4a21', '#2f855a', '#2563eb'] },
    { clave: 'boca', titulo: 'Boca', opciones: lista([['sonrisa', 'Sonrisa'], ['risa', 'Risa'], ['serio', 'Serio']]) },
    { clave: 'gafas', titulo: 'Gafas', opciones: lista([['ninguna', 'Sin gafas'], ['redondas', 'Redondas'], ['cuadradas', 'Cuadradas']]) },
    { clave: 'barba', titulo: 'Barba', opciones: lista([['ninguna', 'Sin barba'], ['bigote', 'Bigote'], ['barba', 'Barba']]) },
    { clave: 'ropa', titulo: 'Color de ropa', colores: ['#2563eb', '#0f766e', '#b91c1c', '#7c3aed', '#ea580c', '#334155'] },
    { clave: 'fondo', titulo: 'Fondo', colores: ['#dbeafe', '#dcfce7', '#fef9c3', '#fce7f3', '#ede9fe', '#e2e8f0'] }
]

export default {
    props: {
        activo: { type: Boolean, default: false },
        sexo: { type: String, default: '' }
    },
    data() {
        return {
            grupos: GRUPOS,
            generando: false,
            rizos: [[62, 62], [78, 46], [100, 40], [122, 46], [138, 62], [52, 82], [148, 82], [52, 104], [148, 104]],
            a: {
                piel: '#f1c27d',
                peinado: 'corto',
                colorPelo: '#1f1a17',
                ojos: 'normales',
                colorOjos: '#2b2118',
                boca: 'sonrisa',
                gafas: 'ninguna',
                barba: 'ninguna',
                ropa: '#2563eb',
                fondo: '#dbeafe'
            },
            tocado: false
        }
    },
    watch: {
        activo(abierto) {
            // Primera vez: el peinado inicial sale del género del perfil
            if (abierto && !this.tocado) {
                this.a.peinado = this.sexo === 'mujer' ? 'largo' : 'corto'
                this.tocado = true
            }
        }
    },
    methods: {
        alAzar() {
            this.grupos.forEach(g => {
                const valores = g.colores || g.opciones.map(o => o.valor)
                this.a[g.clave] = valores[Math.floor(Math.random() * valores.length)]
            })
        },
        usar() {
            this.generando = true
            const texto = new XMLSerializer().serializeToString(this.$refs.svg)
            const img = new Image()
            const fallo = () => {
                this.generando = false
                this.$vs.notify({ title: 'Avatar', text: 'No se pudo crear la imagen. Intenta de nuevo.', color: 'danger' })
            }
            img.onload = () => {
                const lienzo = document.createElement('canvas')
                lienzo.width = 400
                lienzo.height = 400
                lienzo.getContext('2d').drawImage(img, 0, 0, 400, 400)
                lienzo.toBlob(blob => {
                    if (!blob) return fallo()
                    this.generando = false
                    this.$emit('usar', {
                        file: new File([blob], 'avatar.png', { type: 'image/png' }),
                        url: lienzo.toDataURL('image/png')
                    })
                    this.$emit('update:activo', false)
                }, 'image/png')
            }
            img.onerror = fallo
            img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(texto)
        }
    }
}
</script>

<style>
.avatar-popup .vs-popup { width: 46rem; max-width: 94vw; }
.avatar-creador { display: grid; grid-template-columns: 15rem minmax(0, 1fr); gap: 1.5rem; }
.avatar-vista { display: flex; flex-direction: column; align-items: center; gap: 0.75rem; }
.avatar-vista svg { width: 100%; max-width: 15rem; height: auto; border-radius: 50%; }
.avatar-opciones { max-height: 55vh; overflow-y: auto; padding-right: 0.5rem; }
.avatar-grupo { margin-bottom: 0.9rem; }
.avatar-titulo { display: block; font-size: 0.8rem; font-weight: 700; margin-bottom: 0.4rem; }
.avatar-lista { display: flex; flex-wrap: wrap; gap: 0.5rem; padding: 0.15rem; }
.avatar-color {
    width: 2rem;
    height: 2rem;
    border-radius: 50%;
    border: 1px solid rgba(0, 0, 0, 0.15);
    cursor: pointer;
}
.avatar-color.activo { box-shadow: 0 0 0 2px #fff, 0 0 0 4px rgb(var(--vs-primary)); }
.avatar-opcion {
    padding: 0.35rem 0.8rem;
    border-radius: 1rem;
    border: 1px solid rgba(148, 163, 184, 0.6);
    background: transparent;
    color: inherit;
    font-size: 0.8rem;
    cursor: pointer;
}
.avatar-opcion.activo { background: rgb(var(--vs-primary)); border-color: rgb(var(--vs-primary)); color: #fff; }
.avatar-acciones { display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 1rem; }

@media (max-width: 40rem) {
    .avatar-creador { grid-template-columns: minmax(0, 1fr); gap: 1rem; }
    .avatar-vista svg { max-width: 9rem; }
    .avatar-opciones { max-height: 38vh; }
}
</style>
