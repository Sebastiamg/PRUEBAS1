// Pruebas Plan Lector: tipos de pregunta, formatos y el Excel de carga masiva.

export const TIPOS = {
  opcion_unica: {
    nombre: 'Opción única',
    icono: 'icon-disc',
    descripcion: 'Varias opciones y una sola correcta',
    ayuda: 'Selecciona una respuesta.'
  },
  opcion_multiple: {
    nombre: 'Selección múltiple',
    icono: 'icon-check-square',
    descripcion: 'Varias opciones, una o más correctas',
    ayuda: 'Selecciona una o más respuestas.'
  },
  verdadero_falso: {
    nombre: 'Verdadero o falso',
    icono: 'icon-toggle-left',
    descripcion: 'Una afirmación para validar',
    ayuda: 'Indica si la afirmación es verdadera o falsa.'
  },
  respuesta_corta: {
    nombre: 'Respuesta corta',
    icono: 'icon-type',
    descripcion: 'Una palabra o frase; se califica sola',
    ayuda: 'Escribe tu respuesta.'
  },
  abierta: {
    nombre: 'Abierta',
    icono: 'icon-align-left',
    descripcion: 'Texto libre; la califica el docente',
    ayuda: 'Desarrolla tu respuesta.'
  },
  emparejar: {
    nombre: 'Emparejar',
    icono: 'icon-shuffle',
    descripcion: 'Relacionar elementos de dos columnas',
    ayuda: 'Elige la pareja que corresponde a cada elemento.'
  },
  ordenar: {
    nombre: 'Ordenar',
    icono: 'icon-list',
    descripcion: 'Poner hechos o pasos en orden',
    ayuda: 'Ordena los elementos con las flechas (el primero arriba).'
  }
}

export const LISTA_TIPOS = Object.keys(TIPOS).map(clave => ({ clave, ...TIPOS[clave] }))

// Para qué es la prueba (el libro del plan lector es opcional y solo aplica al tipo plan_lector)
export const TIPOS_PRUEBA = [
  { clave: 'diagnostica', nombre: 'Diagnóstica', descripcion: 'Para ver el nivel de una institución o curso' },
  { clave: 'plan_lector', nombre: 'Plan lector', descripcion: 'Evalúa un libro del plan lector' },
  { clave: 'otra', nombre: 'Otra', descripcion: 'Cualquier otro libro, área o tema' }
]

export function nombreTipoPrueba (clave) {
  const t = TIPOS_PRUEBA.find(x => x.clave === clave)
  return t ? t.nombre : 'Diagnóstica'
}

export const LETRAS = 'abcdefghijklmnopqrst'.split('')

// Destrezas sugeridas (texto libre: se puede escribir otra). Sirven para ver resultados por destreza.
export const DESTREZAS = ['Literal', 'Inferencial', 'Crítico-valorativo']

// ---------------------------------------------------------------------------
// Lectura en voz alta con la voz del navegador (sin librerías)
// ---------------------------------------------------------------------------

export function vozDisponible () {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function'
}

function vozEspanol () {
  const voces = window.speechSynthesis.getVoices().filter(v => /^es/i.test(v.lang))
  return voces.find(v => /es[-_](EC|419|US|MX|CO|PE)/i.test(v.lang)) || voces.find(v => /es[-_]ES/i.test(v.lang)) || voces[0] || null
}

// Lee el texto por frases (Chrome corta las lecturas largas). alTerminar se llama al acabar o al detener.
export function leerEnVoz (texto, alTerminar) {
  if (!vozDisponible()) return false
  const sintesis = window.speechSynthesis
  sintesis.cancel()
  const frases = String(texto || '').replace(/\s+/g, ' ').match(/[^.!?;:]+[.!?;:]*\s*/g) || []
  if (!frases.length) return false
  const voz = vozEspanol()
  let avisado = false
  const fin = () => {
    if (!avisado && alTerminar) {
      avisado = true
      alTerminar()
    }
  }
  frases.forEach((frase, i) => {
    const u = new window.SpeechSynthesisUtterance(frase.trim())
    if (voz) u.voice = voz
    u.lang = voz ? voz.lang : 'es-ES'
    u.rate = 0.9
    u.onerror = fin
    if (i === frases.length - 1) u.onend = fin
    sintesis.speak(u)
  })
  return true
}

export function detenerVoz () {
  if (vozDisponible()) window.speechSynthesis.cancel()
}

// Texto que se escucha para una pregunta: enunciado y sus opciones
export function textoParaVoz (pregunta) {
  const partes = []
  if (pregunta.texto_apoyo) partes.push(pregunta.texto_apoyo)
  partes.push(pregunta.enunciado)
  if (['opcion_unica', 'opcion_multiple'].includes(pregunta.tipo)) {
    (pregunta.opciones || []).forEach((o, i) => {
      partes.push('Opción ' + LETRAS[i].toUpperCase() + ': ' + (o.texto || 'imagen') + '.')
    })
  } else if (pregunta.tipo === 'verdadero_falso') {
    partes.push('¿Verdadero o falso?')
  } else if (pregunta.tipo === 'ordenar') {
    (pregunta.opciones || []).forEach(o => partes.push(o.texto + '.'))
  }
  return partes.join(' ')
}

export function numero (valor, decimales = 2) {
  if (valor === null || valor === undefined || valor === '') return '—'
  const n = Number(valor)
  if (isNaN(n)) return '—'
  return n.toFixed(decimales)
}

export function puntos (valor) {
  const n = Number(valor) || 0
  const texto = Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')
  return texto + (n === 1 ? ' punto' : ' puntos')
}

export function duracion (segundos) {
  const s = Math.max(0, Math.round(Number(segundos) || 0))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = s % 60
  if (h) return `${h} h ${m} min`
  if (m) return `${m} min ${r} s`
  return `${r} s`
}

export function reloj (segundos) {
  const s = Math.max(0, Math.floor(Number(segundos) || 0))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = s % 60
  const dos = v => String(v).padStart(2, '0')
  return h ? `${h}:${dos(m)}:${dos(r)}` : `${dos(m)}:${dos(r)}`
}

export function fecha (valor) {
  if (!valor) return ''
  const d = new Date(String(valor).replace(' ', 'T'))
  if (isNaN(d.getTime())) return valor
  const dos = v => String(v).padStart(2, '0')
  return `${dos(d.getDate())}/${dos(d.getMonth() + 1)}/${d.getFullYear()} ${dos(d.getHours())}:${dos(d.getMinutes())}`
}

export function linkPublico (codigo) {
  return `${window.location.origin}/pl/${codigo}`
}

export function urlQr (texto, tamano = 320) {
  return `https://api.qrserver.com/v1/create-qr-code/?size=${tamano}x${tamano}&margin=12&data=${encodeURIComponent(texto)}`
}

// Una pregunta tiene respuesta (para la navegación y el resumen del estudiante)
export function estaRespondida (pregunta, valor) {
  if (valor === null || valor === undefined) return false
  switch (pregunta.tipo) {
    case 'opcion_multiple':
    case 'ordenar':
      return Array.isArray(valor) && valor.length > 0
    case 'respuesta_corta':
    case 'abierta':
      return String(valor).trim() !== ''
    case 'emparejar':
      return typeof valor === 'object' && Object.keys(valor).some(k => String(valor[k] || '').trim() !== '')
    default:
      return valor !== ''
  }
}

// ---------------------------------------------------------------------------
// Excel de carga masiva
// ---------------------------------------------------------------------------

export const COLUMNAS_OPCION = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']

const ENCABEZADO = ['N°', 'Tipo', 'Lectura', 'Pregunta', 'Texto de apoyo', 'Puntaje', 'Destreza']
  .concat(COLUMNAS_OPCION.map(l => 'Opción ' + l))
  .concat(['Respuesta correcta'])

const LECTURA_EJEMPLO = 'El huerto de la escuela'

const EJEMPLOS = [
  ['Ejemplo', 'Opción única', LECTURA_EJEMPLO, '¿Qué hicieron primero los estudiantes?', '', 1,
    'Limpiaron el terreno', 'Sembraron zanahorias', 'Cosecharon rábanos', 'Regaron las plantas', '', '', '', '', 'A'],
  ['Ejemplo', 'Selección múltiple', LECTURA_EJEMPLO, '¿Qué sembraron en el huerto?', '', 2,
    'Lechuga', 'Rábano', 'Tomate', 'Zanahoria', '', '', '', '', 'A, B, D'],
  ['Ejemplo', 'Verdadero o falso', LECTURA_EJEMPLO, 'Cosecharon los primeros rábanos después de seis semanas.', '', 1,
    '', '', '', '', '', '', '', '', 'V'],
  ['Ejemplo', 'Respuesta corta', LECTURA_EJEMPLO, '¿Cómo se llama la maestra?', '', 1,
    '', '', '', '', '', '', '', '', 'Lucía; La maestra Lucía'],
  ['Ejemplo', 'Ordenar', LECTURA_EJEMPLO, 'Ordena los pasos como ocurren en la lectura.', '', 2,
    'Limpiaron el terreno', 'Prepararon la tierra con abono', 'Sembraron las semillas', 'Cosecharon los rábanos', '', '', '', '', ''],
  ['Ejemplo', 'Abierta', LECTURA_EJEMPLO, 'Según la maestra, ¿qué más enseña el huerto además de dar alimentos?', '', 2,
    '', '', '', '', '', '', '', '', 'A trabajar en equipo y a cuidar la naturaleza (guía para calificar)'],
  ['Ejemplo', 'Emparejar', '', 'Relaciona cada palabra con su significado.', '', 2,
    'Sembrar = Poner semillas en la tierra', 'Cosechar = Recoger lo que se sembró', 'Regar = Echar agua a las plantas', '= Pintar la cerca', '', '', '', '', ''],
  ['Ejemplo', 'Opción única', '', 'Lee la oración y responde.', '«El perro de Ana corre feliz por el parque.»', 1,
    '¿Quién corre? El perro', '¿Quién corre? Ana', '¿Quién corre? El parque', '', '', '', '', '', 'A'],
  ['Ejemplo', 'Abierta', '', '¿Te gustaría tener un huerto en tu escuela? ¿Por qué? (opinión, no se califica)', '', 0,
    '', '', '', '', '', '', '', '', '']
]

// Destreza de cada ejemplo (columna que va después de Puntaje)
const DESTREZA_EJEMPLOS = ['Literal', 'Literal', 'Literal', 'Literal', 'Literal', 'Inferencial', 'Inferencial', 'Literal', 'Crítico-valorativo']

const LECTURAS_ENCABEZADO = ['N°', 'Título', 'Texto']
const LECTURAS_EJEMPLO = [
  ['Ejemplo', LECTURA_EJEMPLO,
    'Los estudiantes de quinto grado decidieron sembrar un huerto en el patio de la escuela. Primero limpiaron el terreno y quitaron las piedras. ' +
    'Luego prepararon la tierra con abono y sembraron semillas de lechuga, rábano y zanahoria.\n\n' +
    'Cada mañana, un grupo distinto regaba las plantas y anotaba en un cuaderno cuánto habían crecido. Después de seis semanas cosecharon los primeros rábanos y los compartieron en el recreo.\n\n' +
    'La maestra Lucía les explicó que el huerto no solo daba alimentos: también les enseñaba a trabajar en equipo y a cuidar la naturaleza.']
]

const INSTRUCCIONES = [
  ['Formato de preguntas · Pruebas (diagnósticas, plan lector u otras)'],
  [''],
  ['Cómo llenarlo'],
  ['1. Escriba una pregunta por fila en la hoja "Preguntas", desde la fila 2.'],
  ['2. Las filas con "Ejemplo" en la columna N° NO se importan (en ninguna hoja): déjelas de guía o bórrelas.'],
  ['3. En N° escriba el número de la pregunta (1, 2, 3...). Se importan en el orden de las filas.'],
  ['4. Puntaje: número de puntos que vale la pregunta (si se deja vacío vale 1).'],
  ['5. Texto de apoyo (opcional): frase o fragmento corto que se ve solo en esa pregunta.'],
  ['6. Destreza (opcional): lo que mide la pregunta (Literal, Inferencial, Crítico-valorativo u otra). En Resultados se ve el acierto por destreza.'],
  ['7. Las imágenes no van en el Excel: después de importar, agréguelas en cada lectura, pregunta u opción.'],
  [''],
  ['Lecturas (texto para leer y responder)'],
  ['8. En la hoja "Lecturas" escriba cada texto: un título y el texto completo (puede tener varios párrafos).'],
  ['9. En la hoja "Preguntas", columna Lectura, escriba el título de la lectura que acompaña la pregunta. Varias preguntas pueden usar la misma lectura.'],
  ['10. El estudiante ve la lectura al lado de la pregunta (en el celular, arriba). Si la columna Lectura queda vacía, la pregunta va sin lectura.'],
  [''],
  ['Tipo', 'Opciones (columnas Opción A a H)', 'Respuesta correcta'],
  ['Opción única', 'Escriba las opciones (mínimo 2)', 'La letra de la opción correcta. Ej.: A'],
  ['Selección múltiple', 'Escriba las opciones (mínimo 2)', 'Las letras correctas separadas por coma. Ej.: A, C'],
  ['Verdadero o falso', 'Déjelas vacías', 'V o F (también Verdadero o Falso)'],
  ['Respuesta corta', 'Déjelas vacías', 'Respuestas aceptadas separadas por punto y coma. No importan mayúsculas ni tildes. Ej.: Lucía; La maestra Lucía'],
  ['Abierta', 'Déjelas vacías', 'Opcional: respuesta esperada (solo la ve quien califica). Con puntaje 0 es de opinión y no se califica.'],
  ['Emparejar', 'Cada opción como "elemento = pareja". Ej.: Regar = Echar agua a las plantas. Para agregar una pareja que sobra (distractor) escriba "= texto".', 'Déjela vacía'],
  ['Ordenar', 'Escriba los elementos en el orden CORRECTO; al estudiante le salen mezclados', 'Déjela vacía'],
  [''],
  ['Al cargar el archivo verá una vista previa con los errores de cada fila antes de importar.']
]

// Arma el Excel de formato (XLSX llega como parámetro para poder usarlo fuera del navegador)
export function construirFormato (XLSX) {
  const libro = XLSX.utils.book_new()

  const ejemplos = EJEMPLOS.map((f, i) => f.slice(0, 6).concat([DESTREZA_EJEMPLOS[i] || ''], f.slice(6)))
  const hoja = XLSX.utils.aoa_to_sheet([ENCABEZADO].concat(ejemplos))
  hoja['!cols'] = [{ wch: 9 }, { wch: 18 }, { wch: 24 }, { wch: 50 }, { wch: 30 }, { wch: 8 }, { wch: 18 }]
    .concat(COLUMNAS_OPCION.map(() => ({ wch: 26 })))
    .concat([{ wch: 30 }])
  XLSX.utils.book_append_sheet(libro, hoja, 'Preguntas')

  const lecturas = XLSX.utils.aoa_to_sheet([LECTURAS_ENCABEZADO].concat(LECTURAS_EJEMPLO))
  lecturas['!cols'] = [{ wch: 9 }, { wch: 30 }, { wch: 120 }]
  XLSX.utils.book_append_sheet(libro, lecturas, 'Lecturas')

  const ayuda = XLSX.utils.aoa_to_sheet(INSTRUCCIONES)
  ayuda['!cols'] = [{ wch: 22 }, { wch: 60 }, { wch: 70 }]
  XLSX.utils.book_append_sheet(libro, ayuda, 'Instrucciones')

  return libro
}

function sinTildes (texto) {
  return String(texto === null || texto === undefined ? '' : texto)
    .toLowerCase()
    .replace(/[áàäâ]/g, 'a').replace(/[éèëê]/g, 'e').replace(/[íìïî]/g, 'i')
    .replace(/[óòöô]/g, 'o').replace(/[úùüû]/g, 'u').replace(/ñ/g, 'n')
    .replace(/\s+/g, ' ').trim()
}

const ALIAS_TIPO = {
  opcion_unica: ['opcion unica', 'unica', 'seleccion simple', 'seleccion unica', 'opcion simple', 'simple', 'opcion multiple con una respuesta'],
  opcion_multiple: ['seleccion multiple', 'opcion multiple', 'multiple', 'varias respuestas'],
  verdadero_falso: ['verdadero o falso', 'verdadero/falso', 'verdadero falso', 'v o f', 'v/f', 'vf'],
  respuesta_corta: ['respuesta corta', 'corta', 'completar', 'cerrada'],
  abierta: ['abierta', 'respuesta abierta', 'ensayo', 'desarrollo'],
  emparejar: ['emparejar', 'emparejamiento', 'relacionar', 'unir', 'parejas'],
  ordenar: ['ordenar', 'ordenamiento', 'secuencia', 'orden']
}

export function tipoDesdeTexto (texto) {
  const t = sinTildes(texto)
  if (!t) return null
  for (const clave of Object.keys(ALIAS_TIPO)) {
    if (clave === t.replace(/ /g, '_') || ALIAS_TIPO[clave].includes(t)) return clave
  }
  return null
}

function columnaDe (encabezados, nombres) {
  return encabezados.findIndex(h => nombres.includes(h))
}

// Convierte una fila del Excel en pregunta. Devuelve { ...pregunta, error }
function filaAPregunta (celda, numeroFila) {
  const texto = c => String(celda(c) === null || celda(c) === undefined ? '' : celda(c)).trim()
  const base = {
    fila: numeroFila,
    tipo: tipoDesdeTexto(texto('tipo')),
    tipoTexto: texto('tipo'),
    enunciado: texto('pregunta'),
    lectura: texto('lectura'),
    texto_apoyo: texto('apoyo'),
    destreza: texto('destreza').replace(/\s+/g, ' ').slice(0, 80),
    puntaje: texto('puntaje') === '' ? 1 : Number(texto('puntaje').replace(',', '.')),
    respuesta_guia: '',
    opciones: [],
    error: null
  }
  const conError = mensaje => Object.assign(base, { error: mensaje })

  if (!base.tipoTexto) return conError('Falta el tipo de pregunta')
  if (!base.tipo) return conError(`Tipo "${base.tipoTexto}" no reconocido`)
  if (!base.enunciado) return conError('Falta el texto de la pregunta')
  if (isNaN(base.puntaje) || base.puntaje < 0 || base.puntaje > 100) return conError('El puntaje debe ser un número entre 0 y 100')
  if (base.puntaje === 0 && base.tipo !== 'abierta') return conError('Solo una pregunta abierta puede valer 0')

  const opciones = COLUMNAS_OPCION.map((letra, i) => ({ letra, texto: texto('op' + i) }))
  const llenas = opciones.filter(o => o.texto !== '')
  const correcta = texto('correcta')

  switch (base.tipo) {
    case 'opcion_unica':
    case 'opcion_multiple': {
      if (llenas.length < 2) return conError('Escriba al menos 2 opciones')
      if (!correcta) return conError('Indique la respuesta correcta (letra)')
      let marcadas = []
      const soloLetras = correcta.toUpperCase().replace(/\bY\b/g, ' ').replace(/[\s,;.\-/]+/g, ' ').trim()
      if (/^([A-H])( [A-H])*$/.test(soloLetras)) {
        marcadas = soloLetras.split(' ')
      } else if (/^[A-H]+$/.test(soloLetras)) {
        marcadas = soloLetras.split('')
      } else {
        const porTexto = llenas.find(o => sinTildes(o.texto) === sinTildes(correcta))
        if (porTexto) marcadas = [porTexto.letra]
      }
      if (!marcadas.length) return conError(`No se entiende la respuesta correcta "${correcta}" (use la letra)`)
      const vacia = marcadas.find(l => !llenas.some(o => o.letra === l))
      if (vacia) return conError(`La opción ${vacia} marcada como correcta está vacía`)
      if (base.tipo === 'opcion_unica' && new Set(marcadas).size !== 1) return conError('Opción única: marque solo una letra correcta')
      base.opciones = llenas.map(o => ({ texto: o.texto, es_correcta: marcadas.includes(o.letra) ? 1 : 0 }))
      break
    }
    case 'verdadero_falso': {
      const c = sinTildes(correcta)
      let verdadero = null
      if (['v', 'verdadero', 'verdadera', 'si', 'true', 'cierto'].includes(c)) verdadero = true
      if (['f', 'falso', 'falsa', 'no', 'false'].includes(c)) verdadero = false
      if (verdadero === null) return conError('Escriba V o F en Respuesta correcta')
      base.opciones = [{ texto: 'Verdadero', es_correcta: verdadero ? 1 : 0 }, { texto: 'Falso', es_correcta: verdadero ? 0 : 1 }]
      break
    }
    case 'respuesta_corta': {
      const aceptadas = correcta.split(/[;|]/).map(s => s.trim()).filter(Boolean)
        .concat(llenas.map(o => o.texto))
      if (!aceptadas.length) return conError('Escriba la respuesta aceptada en Respuesta correcta')
      base.opciones = aceptadas.map(t => ({ texto: t, es_correcta: 1 }))
      break
    }
    case 'abierta':
      base.respuesta_guia = correcta
      break
    case 'emparejar': {
      const parejas = []
      for (const o of llenas) {
        const partes = o.texto.split(/\s*(?:=|->|→)\s*/)
        if (partes.length < 2 || !partes.slice(1).join(' ').trim()) {
          return conError(`Opción ${o.letra}: escriba "elemento = pareja"`)
        }
        parejas.push({ texto: partes[0].trim(), pareja: partes.slice(1).join(' ').trim() })
      }
      if (parejas.filter(p => p.texto).length < 2) return conError('Escriba al menos 2 parejas')
      base.opciones = parejas.map(p => ({ texto: p.texto, pareja: p.pareja, es_correcta: p.texto ? 1 : 0 }))
      break
    }
    case 'ordenar':
      if (llenas.length < 2) return conError('Escriba al menos 2 elementos en orden')
      base.opciones = llenas.map(o => ({ texto: o.texto, es_correcta: 1 }))
      break
  }
  return base
}

// Lee el Excel cargado. Devuelve { preguntas: [...], ignoradas: n } o lanza Error con el motivo
export function leerFormato (XLSX, datos) {
  const libro = XLSX.read(datos, { type: 'array' })
  const nombreHoja = libro.SheetNames.find(n => sinTildes(n) === 'preguntas') || libro.SheetNames[0]
  const filas = XLSX.utils.sheet_to_json(libro.Sheets[nombreHoja], { header: 1, defval: '', blankrows: false })

  const filaEncabezado = filas.findIndex(f => f.some(c => sinTildes(c) === 'pregunta') && f.some(c => sinTildes(c) === 'tipo'))
  if (filaEncabezado === -1) {
    throw new Error('No se encontró la fila de títulos (Tipo, Pregunta...). Use el formato descargado.')
  }
  const encabezados = filas[filaEncabezado].map(sinTildes)
  const col = {
    numero: columnaDe(encabezados, ['n°', 'no', 'nro', 'n', '#', 'numero', 'n.']),
    tipo: columnaDe(encabezados, ['tipo', 'tipo de pregunta']),
    pregunta: columnaDe(encabezados, ['pregunta', 'enunciado']),
    apoyo: columnaDe(encabezados, ['texto de apoyo', 'texto apoyo', 'fragmento']),
    lectura: columnaDe(encabezados, ['lectura', 'titulo de la lectura', 'lectura (titulo)']),
    puntaje: columnaDe(encabezados, ['puntaje', 'puntos', 'valor']),
    destreza: columnaDe(encabezados, ['destreza', 'nivel', 'habilidad']),
    correcta: columnaDe(encabezados, ['respuesta correcta', 'correcta', 'respuesta'])
  }
  COLUMNAS_OPCION.forEach((letra, i) => {
    col['op' + i] = columnaDe(encabezados, ['opcion ' + letra.toLowerCase(), 'opcion ' + (i + 1)])
  })

  const preguntas = []
  let ignoradas = 0
  for (let r = filaEncabezado + 1; r < filas.length; r++) {
    const fila = filas[r]
    const celda = clave => (col[clave] === -1 || col[clave] === undefined ? '' : fila[col[clave]])
    const vacia = !String(celda('tipo')).trim() && !String(celda('pregunta')).trim()
    if (vacia) continue
    if (sinTildes(celda('numero')) === 'ejemplo') {
      ignoradas++
      continue
    }
    preguntas.push(filaAPregunta(celda, r + 1))
  }
  return { preguntas, ignoradas, lecturas: leerLecturas(XLSX, libro) }
}

// Hoja "Lecturas": N° | Título | Texto. Devuelve [{ fila, titulo, texto, error }]
function leerLecturas (XLSX, libro) {
  const nombreHoja = libro.SheetNames.find(n => sinTildes(n) === 'lecturas')
  if (!nombreHoja) return []
  const filas = XLSX.utils.sheet_to_json(libro.Sheets[nombreHoja], { header: 1, defval: '', blankrows: false })
  const filaEncabezado = filas.findIndex(f => f.some(c => ['titulo', 'lectura'].includes(sinTildes(c))) && f.some(c => sinTildes(c) === 'texto'))
  if (filaEncabezado === -1) return []
  const encabezados = filas[filaEncabezado].map(sinTildes)
  const col = {
    numero: columnaDe(encabezados, ['n°', 'no', 'nro', 'n', '#', 'numero', 'n.']),
    titulo: columnaDe(encabezados, ['titulo', 'lectura']),
    texto: columnaDe(encabezados, ['texto'])
  }
  const lista = []
  const vistos = {}
  for (let r = filaEncabezado + 1; r < filas.length; r++) {
    const fila = filas[r]
    const celda = clave => String(col[clave] === -1 ? '' : (fila[col[clave]] === undefined ? '' : fila[col[clave]])).trim()
    if (!celda('titulo') && !celda('texto')) continue
    if (sinTildes(celda('numero')) === 'ejemplo') continue
    const item = { fila: r + 1, titulo: celda('titulo').replace(/\s+/g, ' '), texto: celda('texto'), error: null }
    const clave = sinTildes(item.titulo)
    if (!item.titulo) item.error = 'Falta el título de la lectura'
    else if (!item.texto) item.error = 'Falta el texto de la lectura'
    else if (vistos[clave]) item.error = 'Título repetido'
    vistos[clave] = true
    lista.push(item)
  }
  return lista
}

// Misma comparación de títulos de lectura que el servidor (sin tildes ni mayúsculas)
export function claveLectura (titulo) {
  return sinTildes(titulo).replace(/^[\s.,;:¡!¿?"'«»()-]+|[\s.,;:¡!¿?"'«»()-]+$/g, '')
}
