// Preguntas frecuentes del Asistente Virtual para DOCENTES (respuestas cerradas, sin IA).
// Fuente: memoria de la Plataforma Prolipa (Aula docente, planificaciones, banco de preguntas, soporte).
// Solo recursos del docente (libros, cursos, planificaciones, evaluaciones). Nada de pedidos, usuarios ni temas administrativos.
// `claves` son palabras extra para que el buscador encuentre la pregunta cuando el usuario escribe.
import { normalizar, coincideTermino } from './botAcciones.js';

export const CATEGORIAS = [
  { id: 'libros', nombre: 'Mis libros' },
  { id: 'lector', nombre: 'Leer el libro web' },
  { id: 'cursos', nombre: 'Cursos y estudiantes' },
  { id: 'planificaciones', nombre: 'Planificaciones' },
  { id: 'evaluaciones', nombre: 'Evaluaciones y preguntas' },
  { id: 'cuenta', nombre: 'Ayuda' },
];

export const FAQ = [
  // ===== Mis libros =====
  {
    id: 'abrir-libro', categoria: 'libros',
    pregunta: '¿Cómo abro un libro?',
    claves: 'abrir libro web digital entrar ver leer',
    respuesta: 'Entra a **Mis libros**, elige el libro y pulsa **Abrir libro web**.\n\nTambién puedo abrirlo por ti: pulsa **Abrir un libro** en el menú del chat o escríbeme, por ejemplo, "abre el libro de ciencias de 7mo".',
  },
  {
    id: 'guia-pdf', categoria: 'libros',
    pregunta: '¿Dónde está la guía didáctica o el PDF con respuestas?',
    claves: 'guia didactica pdf respuestas cuaderno solucionario con sin guia',
    respuesta: 'En la página del libro, en el menú **⋯**, están (según el libro): el libro **con respuestas**, el **PDF con o sin guía**, la **guía didáctica** y los **cuadernos**.\n\nSi una opción no aparece, ese libro no la tiene cargada.',
  },
  {
    id: 'libro-plus', categoria: 'libros',
    pregunta: '¿Qué es un libro Plus y su folleto?',
    claves: 'plus folleto sinapsis libro folleto segunda edicion',
    respuesta: 'Un libro **Plus** viene con su **folleto** (que es otro libro). En **Mis libros** la tarjeta dice "Libro + folleto" y el folleto no sale suelto.\n\nEn la página del libro verás el botón **Abrir folleto** y, en **Unidades**, un selector **Libro | Folleto**.\n\nTienen folleto las series Sinapsis, Sinapsis Plus, Plus Segunda Edición y Plus BG.',
  },
  {
    id: 'unidades-recursos', categoria: 'libros',
    pregunta: '¿Cómo veo las unidades y los recursos de un libro?',
    claves: 'unidad unidades recursos temas anterior siguiente pestañas',
    respuesta: 'En la página del libro hay pestañas: **Unidades**, **Cursos** y **Planificaciones**.\n\nAl entrar a una unidad ves sus **recursos** y **temas**, con botones para ir a la unidad anterior o a la siguiente.',
  },
  {
    id: 'no-veo-libro', categoria: 'libros',
    pregunta: '¿Por qué no veo un libro?',
    claves: 'falta no aparece libro asignado no me sale desaparecio',
    respuesta: 'En **Mis libros** solo salen los libros asignados a tu usuario.\n\nSi te falta alguno, abre un ticket en **Ayuda** indicando el nombre del libro y el curso.',
  },

  // ===== Leer el libro web =====
  {
    id: 'lector-moverse', categoria: 'lector',
    pregunta: '¿Cómo me muevo por las páginas del libro?',
    claves: 'pasar pagina avanzar retroceder flechas teclado deslizar miniaturas ir a pagina',
    respuesta: 'Puedes usar:\n- Las **flechas grandes** a los lados.\n- El teclado: **←  →**, **Inicio** y **Fin**.\n- **Deslizar el dedo** en el celular.\n- La **barra de páginas** de abajo.\n\nCon el botón **Páginas** ves las miniaturas agrupadas por unidad y saltas a la que quieras.',
  },
  {
    id: 'lector-vista', categoria: 'lector',
    pregunta: '¿Cómo cambio entre una página, doble página o continuo?',
    claves: 'vista doble pagina una pagina continuo modo celular automatico',
    respuesta: 'Pulsa el botón **Vista** y elige:\n- **Automático** (el predeterminado): doble página si cabe bien y una página en celular.\n- **Una página**.\n- **Doble página**.\n- **Continuo**: todas las hojas hacia abajo, como un PDF.\n\nLa plataforma recuerda tu elección.',
  },
  {
    id: 'lector-zoom', categoria: 'lector',
    pregunta: '¿Cómo hago zoom o pongo pantalla completa?',
    claves: 'zoom acercar agrandar ampliar pantalla completa lupa',
    respuesta: 'Para **acercar** (×2) usa el botón de zoom o haz **doble clic** sobre la página. También hay un botón de **pantalla completa**.\n\nSi quieres el libro grande en otra ventana, usa **Abrir en otra pestaña** (no aparece en celular).',
  },
  {
    id: 'lector-pagina', categoria: 'lector',
    pregunta: '¿El libro recuerda en qué página me quedé?',
    claves: 'recuerda pagina quede continuar seguir donde ultima',
    respuesta: 'Sí. Al volver a abrir el libro te avisa **"Sigues en la página N"** y puedes elegir **Ir al inicio** si prefieres empezar de nuevo.',
  },
  {
    id: 'lector-actividades', categoria: 'lector',
    pregunta: '¿Dónde están las actividades del libro?',
    claves: 'actividades audios recursos interactivos iconos enlaces videos',
    respuesta: 'Si el libro tiene actividades, aparece el botón **Actividades**. También hay íconos y zonas con enlace dentro de las páginas: al pasar el mouse se marcan (en pantallas táctiles se ven suaves siempre).\n\nLas actividades se abren en una ventana dentro de la plataforma; puedes **maximizarla** para verlas grandes.',
  },

  // ===== Cursos y estudiantes =====
  {
    id: 'crear-curso', categoria: 'cursos',
    pregunta: '¿Cómo creo un curso?',
    claves: 'crear curso nuevo generar agregar mis cursos',
    respuesta: 'Entra a **Mis cursos** y pulsa **Crear curso**. Al terminar aparece **"¡Curso creado!"** con el **código** en grande y el botón **Copiar**, para que se lo envíes a tus estudiantes.',
  },
  {
    id: 'codigo-curso', categoria: 'cursos',
    pregunta: '¿Dónde veo el código del curso para mis estudiantes?',
    claves: 'codigo curso estudiantes compartir copiar unirse ingresar',
    respuesta: 'En **Mis cursos**, cada tarjeta muestra el **código del curso** siempre visible, con un botón **Copiar**. Comparte ese código con tus estudiantes.',
  },
  {
    id: 'dentro-curso', categoria: 'cursos',
    pregunta: '¿Qué puedo hacer dentro de un curso?',
    claves: 'curso estudiantes evaluaciones tareas foros pestañas lista alumnos',
    respuesta: 'Dentro del curso hay dos pestañas: **Estudiantes** y **Evaluaciones**.\n\nTambién están los botones **Tareas y foros** y **Crear evaluación**, que abren la versión clásica de la plataforma.',
  },
  {
    id: 'agenda', categoria: 'cursos',
    pregunta: '¿Cómo uso la agenda?',
    claves: 'agenda eventos recordatorio actividades calendario lo que viene',
    respuesta: 'En **Agenda** puedes **crear, editar y eliminar** tus eventos. Lo próximo aparece en el **Inicio**, en la sección "Lo que viene".',
  },

  // ===== Planificaciones =====
  {
    id: 'ver-planificacion', categoria: 'planificaciones',
    pregunta: '¿Cómo veo o descargo una planificación (PCA o PUD)?',
    claves: 'planificacion planificaciones pca pud visualizar descargar word documento',
    respuesta: 'Entra al libro y abre la pestaña **Planificaciones**. Desde ahí puedes **Visualizar** el documento en pantalla o **Descargar** el archivo.\n\nAlgunos perfiles solo pueden visualizar, sin descargar.',
  },
  {
    id: 'planificacion-doc', categoria: 'planificaciones',
    pregunta: 'Mi planificación no se ve en pantalla, solo me deja descargar',
    claves: 'doc word antiguo no se ve no abre no visualiza solo descargar',
    respuesta: 'La vista en pantalla funciona con archivos **.docx** y **PDF**. Los archivos **.doc** (Word 97-2003) no se pueden mostrar: la plataforma avisa y te ofrece el botón **Descargar**.',
  },
  {
    id: 'planificacion-error', categoria: 'planificaciones',
    pregunta: 'Una planificación no abre o da error',
    claves: 'planificacion error 404 no abre archivo dañado danado no existe',
    respuesta: 'Puede ser que ese archivo no esté cargado en el servidor.\n\nAbre un ticket en **Ayuda** con el **libro** y el **nombre de la planificación**, para que lo vuelvan a subir.',
  },

  // ===== Evaluaciones y preguntas =====
  {
    id: 'tipos-pregunta', categoria: 'evaluaciones',
    pregunta: '¿Qué tipos de pregunta puedo crear?',
    claves: 'tipos pregunta opcion multiple verdadero falso abierta cerrada seleccion simple puntaje',
    respuesta: 'Hay cinco tipos, con su puntaje por defecto:\n- **Opción múltiple** (1)\n- **Respuesta cerrada**, con palabras clave (2)\n- **Verdadero / Falso** (0.5)\n- **Selección simple** (1)\n- **Abierta** (2)',
  },
  {
    id: 'crear-pregunta', categoria: 'evaluaciones',
    pregunta: '¿Cómo creo una pregunta en el banco?',
    claves: 'crear pregunta banco tema unidad asignatura formula imagen agregar',
    respuesta: 'En el **Banco de preguntas** elige primero la **asignatura**, la **unidad** y el **tema** (si falta el tema, usa **+ Crear tema**).\n\nLuego pulsa **Crear pregunta**: el botón está deshabilitado hasta que elijas un tema. Puedes agregar **fórmulas** e **imágenes** a la pregunta y a sus opciones.',
  },
  {
    id: 'preguntas-visibles', categoria: 'evaluaciones',
    pregunta: '¿Qué preguntas veo en el banco?',
    claves: 'banco preguntas visibles compartidas mis preguntas quien ve todos',
    respuesta: 'Ves las preguntas **compartidas con todos** y las **que tú creaste**.',
  },

  // ===== Mi cuenta y ayuda =====
  {
    id: 'ticket-ayuda', categoria: 'cuenta',
    pregunta: '¿Cómo pido ayuda a Soporte?',
    claves: 'soporte ayuda ticket problema reportar error contacto nuevo ticket',
    respuesta: 'Entra a **Ayuda** y crea un **ticket** contando el problema (si puedes, con el nombre del libro o curso). Soporte te responde ahí mismo.',
  },
  {
    id: 'ticket-funciona', categoria: 'cuenta',
    pregunta: '¿Cómo funciona un ticket?',
    claves: 'ticket respuesta soporte respondio cerrado abierto seguimiento sin respuesta',
    respuesta: 'Abres el ticket y Soporte responde. En la lista verás **"Soporte respondió (N)"** y el botón **Ver respuesta**.\n\nSolo puedes escribir de nuevo mientras el ticket esté **abierto**. Soporte a veces lo cierra sin responder; entonces la lista dice **"Sin respuesta de soporte"** y conviene abrir otro con más detalle.',
  },
  {
    id: 'mas-funciones', categoria: 'cuenta',
    pregunta: '¿Dónde están las demás funciones?',
    claves: 'mas funciones otras opciones menu no encuentro version clasica',
    respuesta: 'En **Más funciones** hay tarjetas agrupadas con el resto de opciones, varias de ellas enlazan a la versión clásica de la plataforma.\n\nTambién puedo llevarte directo a un módulo: pulsa **Ir a una sección** o escribe, por ejemplo, "ir a cursos".',
  },
  {
    id: 'que-puedes-hacer', categoria: 'cuenta',
    pregunta: '¿Qué puede hacer Eri?',
    claves: 'erik asistente que haces ayuda funciones sirves quien eres',
    respuesta: 'Soy **Eri**, tu asistente. Puedo:\n- **Abrir tus libros** (di, por ejemplo, "abre el libro de matemática 5to").\n- **Llevarte a un módulo** del menú.\n- Resolver tus **dudas frecuentes** sobre libros, cursos, planificaciones y evaluaciones.',
  },
];

const PALABRAS_PREGUNTA = new Set([
  'como', 'que', 'cual', 'cuales', 'es', 'son', 'se', 'un', 'una', 'el', 'la', 'los', 'las', 'de', 'del', 'en', 'por',
  'para', 'puedo', 'debo', 'hago', 'hacer', 'quiero', 'saber', 'necesito', 'sobre', 'me', 'mi', 'mis', 'lo', 'al',
  'cuando', 'donde', 'quien', 'porque', 'y', 'o', 'a', 'no', 'si', 'hay', 'tengo', 'otro', 'otra', 'ya', 'le', 'tu', 'su', 'ese', 'esa', 'eso', 'esto', 'esta', 'este', 'ayuda', 'explicame', 'dime', 'ayudame',
]);

export function preguntasDeCategoria(id) {
  return FAQ.filter(f => f.categoria === id);
}

export function faqPorId(id) {
  return FAQ.find(f => f.id === id) || null;
}

// Busca preguntas frecuentes parecidas a lo que escribió el usuario (tolera errores de ortografía).
// Devuelve las mejores coincidencias, de más a menos parecida; vacío si nada se parece.
export function buscarFaq(texto) {
  const terminos = normalizar(texto).split(' ').filter(p => p.length > 1 && !PALABRAS_PREGUNTA.has(p));
  if (!terminos.length) return [];
  // Calidad de cada término: exacto 1, mismo inicio 0.9, con errores de ortografía 0.7
  const calidad = (tokens, t) => {
    if (tokens.includes(t)) return 1;
    if (tokens.some(h => h.startsWith(t) || (h.length >= 4 && t.startsWith(h)))) return 0.9;
    return coincideTermino(tokens, t) ? 0.7 : 0;
  };
  const resultados = FAQ.map(f => {
    const tokensP = normalizar(f.pregunta).split(' ');
    const tokensC = normalizar(f.claves).split(' ');
    const tokens = tokensP.concat(tokensC);
    // Lo que aparece en la pregunta pesa más que lo que solo está en las palabras clave
    const q = terminos.map(t => Math.max(calidad(tokensP, t), 0.85 * calidad(tokensC, t)));
    const aciertos = q.filter(v => v > 0).length;
    // Bonus a la pregunta que "se parece más por completo" a lo escrito (la más específica gana los empates)
    const sig = tokensP.filter(p => p.length > 2 && !PALABRAS_PREGUNTA.has(p));
    const cubiertas = sig.filter(p => terminos.some(t => coincideTermino([p], t))).length;
    const bonus = sig.length ? 0.1 * (cubiertas / sig.length) : 0;
    return { faq: f, largo: tokens.length, aciertos, cobertura: aciertos / terminos.length, puntaje: q.reduce((a, b) => a + b, 0) / terminos.length + bonus };
  }).filter(r => r.aciertos > 0 && r.cobertura >= 0.6);
  resultados.sort((a, b) => b.puntaje - a.puntaje || b.aciertos - a.aciertos || a.largo - b.largo);
  return resultados.map(r => ({ ...r.faq, puntaje: r.puntaje, aciertos: r.aciertos }));
}
