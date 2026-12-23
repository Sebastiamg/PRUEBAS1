// Galería de avatares del perfil. Se dibujan como SVG (sin archivos externos) y, al elegir uno,
// se convierten a PNG para enviarlos igual que una foto subida por el usuario.

const PIELES = {
  clara: { base: '#f8d9c0', sombra: '#e9b99a' },
  trigo: { base: '#ecbd92', sombra: '#d89d6f' },
  canela: { base: '#cf9467', sombra: '#b87a4f' },
  morena: { base: '#a56a45', sombra: '#8c5434' },
  oscura: { base: '#704529', sombra: '#5a341d' }
}

// Aclara u oscurece un color hex (f > 0 aclara, f < 0 oscurece)
function tono(hex, f) {
  const n = parseInt(hex.slice(1), 16)
  const ch = v => Math.max(0, Math.min(255, Math.round(f >= 0 ? v + (255 - v) * f : v * (1 + f))))
  const r = ch((n >> 16) & 255), g = ch((n >> 8) & 255), b = ch(n & 255)
  return '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('')
}

const BRILLO = '<ellipse cx="51" cy="27.5" rx="9" ry="3.2" fill="#fff" opacity=".2" transform="rotate(-18 51 27.5)"/>'

// Flequillo común (cubre la frente), con un mechón lateral
const flequillo = c => `<path d="M36.5 55C32.5 32 45 20.5 60 20.5S87.5 32 83.5 55c-1.5-8-4.5-13.5-9.5-17.5-7 4.5-20 5-29-.5-4 4-6.500 10-8 17.5z" fill="${c}"/>`

// Cada peinado tiene una parte detrás de la cabeza y otra por delante
const PEINADOS = {
  corto: { atras: () => '', frente: c => flequillo(c) + BRILLO },
  largo: {
    atras: c => `<path d="M33.5 60C28 30 43 17.500 60 17.500S92 30 86.500 60l3 30c-9 5-16 2-18-7V58H48.500v25c-2 9-9 12-18 7z" fill="${tono(c, -0.12)}"/>`,
    frente: c => flequillo(c) + BRILLO
  },
  rizado: {
    atras: () => '',
    frente: c => `<g fill="${c}"><circle cx="40" cy="42" r="10"/><circle cx="50" cy="30" r="11.5"/><circle cx="64" cy="28.5" r="12"/><circle cx="77" cy="36" r="11"/><circle cx="82" cy="50" r="8"/><circle cx="38" cy="55" r="7"/></g><g fill="#fff" opacity=".13"><circle cx="48" cy="27" r="5"/><circle cx="66" cy="25" r="4.500"/></g>`
  },
  mono: {
    atras: () => '',
    frente: c => `<circle cx="60" cy="15" r="10" fill="${c}"/><circle cx="57" cy="12.500" r="4" fill="#fff" opacity=".16"/>` + flequillo(c) + BRILLO
  },
  coletas: {
    atras: c => `<circle cx="30" cy="62" r="10" fill="${tono(c, -0.1)}"/><circle cx="90" cy="62" r="10" fill="${tono(c, -0.1)}"/>`,
    frente: c => flequillo(c) + BRILLO + '<circle cx="35.500" cy="53" r="3" fill="#ff5d8f"/><circle cx="84.500" cy="53" r="3" fill="#ff5d8f"/>'
  },
  puntas: {
    atras: () => '',
    frente: c => `<path d="M36.500 53C33 38 38 28 44 27l2-9 7 7 4-10 5 9 6-9 3 10 8-4-1 9c6 4 9 14 6 29-1.500-8-4.500-13.500-9.500-17.500-7 4.500-20 5-29-.5-4 4-6.500 10-8 17.500z" fill="${c}"/>` + BRILLO
  },
  calvo: { atras: () => '', frente: () => '' }
}

const ACCESORIOS = {
  gafas: () => `<g fill="rgba(255,255,255,.18)" stroke="#2b2f3a" stroke-width="2.200"><rect x="43" y="47.500" width="15" height="12" rx="5"/><rect x="62" y="47.500" width="15" height="12" rx="5"/></g><path d="M58 52.500h4M43 51l-4-1.500M77 51l4-1.500" stroke="#2b2f3a" stroke-width="2.200" fill="none" stroke-linecap="round"/>`,
  pecas: () => `<g fill="#b8693f" opacity=".5"><circle cx="46" cy="62" r=".9"/><circle cx="49.500" cy="63.500" r=".9"/><circle cx="52.500" cy="61.500" r=".9"/><circle cx="67.500" cy="61.500" r=".9"/><circle cx="70.500" cy="63.500" r=".9"/><circle cx="74" cy="62" r=".9"/></g>`,
  ninguno: () => ''
}

const BOCAS = {
  sonrisa: () => '<path d="M52.500 64.500c4 4.500 11 4.500 15 0" fill="none" stroke="#7a3b2e" stroke-width="2.200" stroke-linecap="round"/>',
  alegre: () => '<path d="M51.500 63.500c1.500 7.500 15.500 7.500 17 0z" fill="#7a3b2e"/><path d="M53.500 64.200h13c-.8 2.200-3 3.200-6.500 3.200s-5.700-1-6.500-3.200z" fill="#fff"/>',
  suave: () => '<path d="M54 65c3.500 2.500 8.500 2.500 12 0" fill="none" stroke="#7a3b2e" stroke-width="2.200" stroke-linecap="round"/>'
}

function ojos(piel, pelo) {
  const ceja = tono(pelo, -0.2)
  return `<g>
<ellipse cx="51" cy="54" rx="3.600" ry="4" fill="#fff"/><ellipse cx="69" cy="54" rx="3.600" ry="4" fill="#fff"/>
<circle cx="51.500" cy="54.500" r="2.500" fill="#2b2f3a"/><circle cx="69.500" cy="54.500" r="2.500" fill="#2b2f3a"/>
<circle cx="52.400" cy="53.500" r=".9" fill="#fff"/><circle cx="70.400" cy="53.500" r=".9" fill="#fff"/>
<path d="M45.500 46.500c3-2.200 7-2.200 10 0M64.500 46.500c3-2.200 7-2.200 10 0" fill="none" stroke="${ceja}" stroke-width="2.400" stroke-linecap="round"/>
</g>`
}

function dibujar({ fondo, camisa, piel, peinado, pelo, accesorio = 'ninguno', boca = 'sonrisa', cuello = 'redondo' }) {
  const p = PIELES[piel]
  const claro = tono(fondo, 0.45)
  const oscuroCamisa = tono(camisa, -0.18)
  const cuelloSvg = cuello === 'v'
    ? `<path d="M51 88l9 12 9-12" fill="${p.base}"/><path d="M50 88l10 14 10-14" fill="none" stroke="${oscuroCamisa}" stroke-width="2.500" stroke-linejoin="round"/>`
    : `<path d="M50 88c2 8 18 8 20 0" fill="${p.base}"/><path d="M49.500 88c3 9 18 9 21 0" fill="none" stroke="${oscuroCamisa}" stroke-width="2.500" stroke-linecap="round"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="240" height="240">
<defs><radialGradient id="g" cx="50%" cy="35%" r="75%"><stop offset="0" stop-color="${claro}"/><stop offset="1" stop-color="${fondo}"/></radialGradient></defs>
<rect width="120" height="120" fill="url(#g)"/>
<circle cx="98" cy="22" r="22" fill="#fff" opacity=".16"/><circle cx="14" cy="104" r="26" fill="#fff" opacity=".12"/>
<path d="M14 124c0-24 20-38 46-38s46 14 46 38z" fill="${camisa}"/>
<path d="M14 124c0-14 6-24 15-30-3 10-3 20-1 30zM106 124c0-14-6-24-15-30 3 10 3 20 1 30z" fill="${oscuroCamisa}" opacity=".55"/>
<rect x="51" y="68" width="18" height="24" rx="7" fill="${p.base}"/>
<path d="M51 80c5 6 13 6 18 0v8H51z" fill="${p.sombra}" opacity=".75"/>
${cuelloSvg}
${PEINADOS[peinado].atras(pelo)}
<ellipse cx="38.500" cy="56" rx="4" ry="5" fill="${p.base}"/><ellipse cx="81.500" cy="56" rx="4" ry="5" fill="${p.base}"/>
<ellipse cx="38.800" cy="56.500" rx="1.700" ry="2.800" fill="${p.sombra}"/><ellipse cx="81.200" cy="56.500" rx="1.700" ry="2.800" fill="${p.sombra}"/>
<ellipse cx="60" cy="53" rx="22" ry="24" fill="${p.base}"/>
<ellipse cx="60" cy="70" rx="14" ry="4" fill="${p.sombra}" opacity=".25"/>
${PEINADOS[peinado].frente(pelo)}
${ojos(p, pelo)}
<path d="M58.500 58.500c.8 2.500 2.800 2.800 3.800 1.600" fill="none" stroke="${p.sombra}" stroke-width="1.700" stroke-linecap="round"/>
<circle cx="45" cy="62" r="4" fill="#ff7a7a" opacity=".22"/><circle cx="75" cy="62" r="4" fill="#ff7a7a" opacity=".22"/>
${BOCAS[boca]()}
${ACCESORIOS[accesorio]()}
</svg>`
}

const DEFINICIONES = [
  { fondo: '#ffd96b', camisa: '#7367f0', piel: 'clara', peinado: 'corto', pelo: '#6a4326', boca: 'alegre' },
  { fondo: '#7fd4f5', camisa: '#2e8b73', piel: 'canela', peinado: 'rizado', pelo: '#2a1d16', boca: 'sonrisa', cuello: 'v' },
  { fondo: '#97e6bd', camisa: '#e0525e', piel: 'trigo', peinado: 'largo', pelo: '#4a3022', boca: 'alegre' },
  { fondo: '#cdb6ff', camisa: '#f59e0b', piel: 'morena', peinado: 'mono', pelo: '#1d1612', boca: 'sonrisa' },
  { fondo: '#ffb3a8', camisa: '#046ae7', piel: 'clara', peinado: 'coletas', pelo: '#c85f22', boca: 'alegre', accesorio: 'pecas' },
  { fondo: '#b3cdff', camisa: '#1f2a44', piel: 'oscura', peinado: 'corto', pelo: '#15100d', boca: 'sonrisa', accesorio: 'gafas', cuello: 'v' },
  { fondo: '#eef28f', camisa: '#0e9f6e', piel: 'canela', peinado: 'puntas', pelo: '#2a1b12', boca: 'alegre' },
  { fondo: '#ffc2e1', camisa: '#6d28d9', piel: 'trigo', peinado: 'corto', pelo: '#e3a82a', boca: 'suave', accesorio: 'gafas' },
  { fondo: '#4a5080', camisa: '#f4a261', piel: 'morena', peinado: 'rizado', pelo: '#120d0a', boca: 'alegre' },
  { fondo: '#f6d6b0', camisa: '#2563eb', piel: 'clara', peinado: 'largo', pelo: '#8a4b1d', boca: 'sonrisa', accesorio: 'gafas', cuello: 'v' },
  { fondo: '#8fdcc8', camisa: '#ef4444', piel: 'oscura', peinado: 'coletas', pelo: '#17110e', boca: 'alegre' },
  { fondo: '#dfe6f2', camisa: '#0891b2', piel: 'trigo', peinado: 'calvo', pelo: '#000000', boca: 'sonrisa', accesorio: 'gafas' }
]

export const AVATARES = DEFINICIONES.map((d, i) => {
  const svg = dibujar(d)
  return { id: String(i + 1), nombre: 'Avatar ' + (i + 1), svg, src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) }
})

// Convierte el SVG del avatar en un archivo PNG (256x256) listo para subir como foto de perfil
export function avatarAArchivo(avatar, lado = 256) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = lado
      canvas.height = lado
      canvas.getContext('2d').drawImage(img, 0, 0, lado, lado)
      canvas.toBlob(blob => {
        if (!blob) return reject(new Error('No se pudo crear la imagen'))
        resolve(new File([blob], 'avatar-' + avatar.id + '.png', { type: 'image/png' }))
      }, 'image/png')
    }
    img.onerror = () => reject(new Error('No se pudo cargar el avatar'))
    img.src = avatar.src
  })
}
