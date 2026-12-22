// Acciones del Asistente Virtual que NO dependen de IA (funcionan aunque Gemini falle o no haya cuota).
// Interpreta frases como "abre el libro de ciencias de 7mo año" y abre el libro digital
// usando los mismos endpoints y datos que ya usa la plataforma (solo ve los libros del propio usuario).

const STOP = new Set([
  'abre', 'abrir', 'abreme', 'abrime', 'abra', 'muestra', 'muestrame', 'mostrar', 'ver', 'quiero', 'necesito',
  'dame', 'ir', 've', 'al', 'a', 'el', 'la', 'los', 'las', 'un', 'una', 'de', 'del', 'en', 'por', 'favor',
  'libro', 'libros', 'texto', 'digital', 'web', 'ano', 'grado', 'curso', 'año', 'mi', 'mis', 'me', 'puedes',
  'podrias', 'quisiera', 'leer', 'para', 'que', 'y',
  'llevame', 'lleva', 'entrar', 'entra', 'ingresar', 'ingresa', 'navega', 'dirigeme', 'modulo', 'pantalla',
  'seccion', 'apartado', 'menu', 'pagina', 'ventana', 'vista', 'esta',
]);

const ORDINALES = {
  primero: 1, primer: 1, segundo: 2, tercero: 3, tercer: 3, cuarto: 4, quinto: 5, sexto: 6,
  septimo: 7, octavo: 8, noveno: 9, decimo: 10,
};

export function normalizar(texto) {
  return String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const VERBOS_IR = ['ir', 've', 'abre', 'abrir', 'abreme', 'abrime', 'abra', 'llevame', 'lleva', 'entrar', 'entra',
  'ingresar', 'ingresa', 'navega', 'dirigeme', 'muestra', 'muestrame', 'mostrar', 'ver', 'quiero', 'necesito'];
const VERBOS_LIBRO = ['abre', 'abrir', 'abreme', 'abrime', 'abra', 'muestra', 'muestrame', 'mostrar', 'ver', 'leer', 'ir',
  'quiero', 'necesito', 'dame'];


// Distancia de edición (con transposiciones: "insituciones" -> 1)
function distancia(a, b) {
  const n = a.length, m = b.length;
  if (Math.abs(n - m) > 3) return 99;
  const d = [];
  for (let i = 0; i <= n; i++) { d[i] = [i]; }
  for (let j = 0; j <= m; j++) { d[0][j] = j; }
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[n][m];
}

// Forma "fonética" para errores de ortografía comunes: v/b, c/s/z, ll/y, qu/k, h muda ("kiero", "yevame", "siencias")
function fonetica(w) {
  return w
    .replace(/h/g, '')
    .replace(/ll/g, 'y')
    .replace(/qu/g, 'k')
    .replace(/c(?=[ei])/g, 's')
    .replace(/z/g, 's')
    .replace(/c/g, 'k')
    .replace(/v/g, 'b')
    .replace(/(.)\1+/g, '$1');
}

function dist(a, b) {
  return Math.min(distancia(a, b), distancia(fonetica(a), fonetica(b)));
}

// Errores tolerados según el largo de la palabra (las cortas deben ser exactas)
function toleranciaPalabra(len) {
  if (len < 5) return 0;
  if (len < 8) return 1;
  return 2;
}

// Para palabras de comando ("abir" -> "abre") se admite 1 error desde 4 letras
function toleranciaComando(len) {
  if (len < 4) return 0;
  if (len < 8) return 1;
  return 2;
}

const VERBOS_IR_BASE = ['abre', 'abrir', 'abreme', 'abrime', 'abra', 'llevame', 'lleva', 'entrar', 'entra', 'ingresar',
  'ingresa', 'navega', 'dirigeme', 'muestra', 'muestrame', 'mostrar', 'quiero', 'necesito', 'dame', 'quisiera'];
const PALABRAS_LIBRO = ['libro', 'libros', 'texto'];
const VOCABULARIO = [...new Set([
  ...VERBOS_IR_BASE, ...PALABRAS_LIBRO, 'digital', 'modulo', 'pantalla', 'seccion', 'apartado', 'menu', 'pagina',
  'ventana', 'favor', 'puedes', 'podrias',
])];

// Corrige errores de tipeo en palabras de comando ("abir", "kiero", "libor", "yevame").
// No toca palabras que son nombres de módulos/libros (protegidas) ni variantes (plurales) de una palabra conocida.
function corregirPalabras(palabras, protegidas) {
  return palabras.map(p => {
    if (p.length < 4 || (protegidas && protegidas.has(p)) || VOCABULARIO.includes(p)) return p;
    let mejor = null, mejorD = 99;
    for (const v of VOCABULARIO) {
      if (p.startsWith(v) || v.startsWith(p)) return p;
      const d = dist(p, v);
      if (d < mejorD) { mejorD = d; mejor = v; }
    }
    return mejor && mejorD <= toleranciaComando(p.length) ? mejor : p;
  });
}

function ordinalAproximado(p) {
  if (ORDINALES[p]) return ORDINALES[p];
  if (p.length < 5) return null;
  for (const k of Object.keys(ORDINALES)) {
    if (k.length >= 5 && dist(p, k) <= 1) return ORDINALES[k];
  }
  return null;
}

// Devuelve { tipo: 'abrir_libro' | 'ir_modulo', terminos, curso } o null si la frase no es una acción conocida
const SALUDOS = ['hola', 'hla', 'ola', 'holaa', 'buenas', 'buenos dias', 'buen dia', 'buenas tardes', 'buenas noches', 'hey',
  'saludos', 'que tal', 'hola buenas', 'hola buenos dias', 'hola buenas tardes', 'hola buenas noches', 'menu', 'inicio', 'ayuda', 'opciones'];

export function interpretar(texto, protegidas) {
  const t = normalizar(texto);
  if (!t) return null;
  if (SALUDOS.includes(t)) return { tipo: 'saludo', terminos: [], curso: null };
  const palabras = corregirPalabras(t.split(' '), protegidas);

  const pideAbrir = palabras.some(p => VERBOS_LIBRO.includes(p));
  const mencionaLibro = palabras.some(p => p === 'libro' || p === 'libros' || p === 'texto');

  // Curso: "7mo", "7º", "7", "septimo"
  let curso = null;
  const usadas = new Set();
  palabras.forEach((p, i) => {
    if (curso !== null) return;
    const m = p.match(/^(\d{1,2})(mo|vo|to|ro|do|er|avo|ava|o|a)?$/);
    if (m) { curso = parseInt(m[1], 10); usadas.add(i); return; }
    const ord = ordinalAproximado(p);
    if (ord) { curso = ord; usadas.add(i); }
  });
  const terminos = palabras.filter((p, i) => !usadas.has(i) && !STOP.has(p) && p.length > 1);

  // "Abre el libro de ... " (con asignatura o curso)
  if (pideAbrir && mencionaLibro && (terminos.length || curso !== null)) {
    return { tipo: 'abrir_libro', terminos, curso };
  }

  // "Ir a pedidos", "llévame a instituciones", "abre usuarios"
  const pideIr = palabras.some(p => VERBOS_IR.includes(p));
  const todos = palabras.filter(p => !STOP_MODULO.has(p) && p.length > 1);
  if (pideIr && todos.length && todos.length <= 4) {
    return { tipo: 'ir_modulo', terminos: todos, curso: null };
  }
  return null;
}

// Para módulos del menú, palabras como "libros" sí cuentan (hay un módulo "Libros")
const STOP_MODULO = new Set([...STOP].filter(w => !['libro', 'libros', 'texto', 'digital', 'web'].includes(w)));

export function coincideTermino(tokens, termino) {
  const tol = toleranciaPalabra(termino.length);
  return tokens.some(h => {
    if (h.startsWith(termino) || (h.length >= 4 && termino.startsWith(h))) return true;
    if (!tol) return false;
    return dist(termino, h) <= tol || dist(termino, h.slice(0, termino.length)) <= tol;
  });
}

function coincideCurso(tokens, curso) {
  const inv = Object.keys(ORDINALES).filter(k => ORDINALES[k] === curso);
  return tokens.some(h => {
    const m = h.match(/^0*(\d{1,2})(mo|vo|to|ro|do|er|avo|ava|o|a)?$/);
    return (m && parseInt(m[1], 10) === curso) || inv.includes(h);
  });
}

// Filtra los libros del usuario que cumplen TODOS los términos y el curso pedido
export function buscarLibros(libros, intencion) {
  if (!Array.isArray(libros) || !intencion) return [];
  if (!intencion.terminos.length && intencion.curso === null) return [];
  return libros.filter(l => {
    if (!l || !l.weblibro) return false;
    const tokens = normalizar([l.nombrelibro, l.nombreasignatura, l.descripcionlibro].join(' ')).split(' ');
    const okTerminos = intencion.terminos.every(t => coincideTermino(tokens, t));
    const okCurso = intencion.curso === null || coincideCurso(tokens, intencion.curso);
    return okTerminos && okCurso;
  });
}

// Debe llamarse directamente desde un clic (para que el navegador permita abrir la pestaña nueva).
// Reproduce lo que hace DesgloseLibroDetalle.datolibro: guarda los datos del libro y abre el visor.
export function abrirLibroDigital(vm, libro) {
  const ventana = window.open('', '_blank');
  const usuario = JSON.parse(localStorage.getItem('usuario') || 'null');
  const periodoId = localStorage.getItem('periodo_id');
  const region = localStorage.region;

  const abrir = () => {
    const ruta = vm.$router.resolve({ path: '/docente/libro/digital' }).href;
    if (ventana) ventana.location.href = ruta; else window.open(ruta, '_blank');
  };

  localStorage.datoUser = localStorage.getItem('usuario');
  localStorage.idlibro = libro.idlibro;
  localStorage.idasignatura = libro.idasignatura;
  localStorage.nombreasignatura = libro.nombreasignatura;
  localStorage.tipo_asignatura = 'prolipa';
  localStorage.nombrelibroSelec = libro.nombrelibro;
  localStorage.carpetaLibroSelec = libro.weblibro;
  localStorage.url = libro.weblibro;
  localStorage.vistalibro = 'por_unidad';

  return vm.$http
    .get(vm.$server_url + 'menu_unidades_libros_new/' + libro.idlibro + '/' + region + '/' + (usuario ? usuario.idusuario : '') + '/' + periodoId)
    .then(res => {
      const unidades = Array.isArray(res.data) ? res.data : [];
      if (unidades.length) {
        localStorage.pag_inicio = unidades[0].pag_inicio;
        localStorage.pag_fin = unidades[unidades.length - 1].pag_fin;
      }
      abrir();
      return true;
    })
    .catch(() => {
      if (ventana) ventana.close();
      return false;
    });
}

// ===== Módulos del menú =====
// Aplana el menú del rol (con submenús) en una lista de destinos { nombre, etiqueta, url, externo }
export function aplanarMenu(items, padre) {
  const out = [];
  (items || []).forEach(it => {
    if (!it) return;
    const etiqueta = padre && normalizar(padre) !== normalizar(it.name) ? padre + ' › ' + it.name : it.name;
    if (it.submenu && it.submenu.length) {
      out.push(...aplanarMenu(it.submenu, it.name));
    } else if (it.url) {
      out.push({ nombre: it.name, etiqueta, url: it.url, externo: it.slug === 'external' });
    }
  });
  return out;
}

// Destinos del menú cuyo nombre contiene TODOS los términos. Si uno coincide exactamente, solo ese.
export function buscarModulos(menuItems, intencion) {
  if (!intencion || !intencion.terminos.length) return [];
  const destinos = aplanarMenu(menuItems);
  const encontrados = destinos.filter(d => {
    const tokens = normalizar(d.etiqueta).split(' ');
    return intencion.terminos.every(t => coincideTermino(tokens, t));
  });
  const consulta = intencion.terminos.join(' ');
  const tol = toleranciaPalabra(consulta.length);
  const exacto = encontrados.filter(d => dist(normalizar(d.nombre), consulta) <= tol);
  return exacto.length ? exacto : encontrados;
}

// Palabras reales del sistema (módulos y libros del usuario) que nunca deben "corregirse" como comandos
export function palabrasProtegidas(menuItems, libros) {
  const set = new Set();
  aplanarMenu(menuItems).forEach(d => normalizar(d.etiqueta).split(' ').forEach(w => set.add(w)));
  (libros || []).forEach(l => normalizar([l.nombrelibro, l.nombreasignatura].join(' ')).split(' ').forEach(w => set.add(w)));
  return set;
}

// Primer nivel del menú del rol: cada entrada es un destino directo o un grupo con sus destinos hijos
export function menuPrimerNivel(menuItems) {
  const out = [];
  (menuItems || []).forEach(it => {
    if (!it || !it.name) return;
    if (it.submenu && it.submenu.length) {
      const hijos = aplanarMenu(it.submenu, it.name);
      if (hijos.length) out.push({ etiqueta: it.name, hijos });
    } else if (it.url) {
      out.push({ etiqueta: it.name, url: it.url, externo: it.slug === 'external' });
    }
  });
  return out;
}

// "dame la planificación de ciencias de 7mo" -> { terminos, curso }. null si no pide el archivo
// (las dudas y errores sobre planificaciones siguen yendo a las preguntas frecuentes)
export function pidePlanificacion(texto) {
  const t = normalizar(texto);
  if (!/\b(planific\w*|pca|pud)\b/.test(t)) return null;
  if (/\b(como|error|404|no)\b/.test(t)) return null;
  const resto = t.replace(/\b(planific\w*|pca|pud|descarg\w*|baj\w*|archivo\w*|documento\w*|word|pdf|libro\w*)\b/g, ' ');
  const i = interpretar('abre libro ' + resto);
  return i && i.tipo === 'abrir_libro' ? { terminos: i.terminos, curso: i.curso } : { terminos: [], curso: null };
}

// ===== Alcance del asistente: solo recursos del docente (libros, cursos, planificaciones, evaluaciones) =====
// Temas administrativos que Eri NO atiende ni muestra en sus opciones
const TEMAS_AJENOS = /\b(pedid\w*|convenio\w*|venta\w*|obsequi\w*|regalad\w*|usuario\w*|cobr\w*|factur\w*|devoluci\w*|contab\w*|verificaci\w*|instituci\w*|liquidaci\w*|despacho\w*|contrato\w*|abono\w*|pago\w*|comisi\w*|temporada\w*|asesor\w*|talento|perfil\w*|anticipo\w*|cupon\w*|combo\w*|paquete\w*|retencion\w*|nota\w* de credito)\b/;

export function esTemaAjeno(texto) {
  return TEMAS_AJENOS.test(normalizar(texto));
}

// Quita del menú (y de sus submenús) lo que no es de docentes
export function filtrarMenuDocente(items) {
  const out = [];
  (items || []).forEach(it => {
    if (!it || esTemaAjeno(it.name)) return;
    if (it.submenu && it.submenu.length) {
      const sub = filtrarMenuDocente(it.submenu);
      if (sub.length) out.push({ ...it, submenu: sub });
    } else {
      out.push(it);
    }
  });
  return out;
}

// Abre la página de contenido del libro (cursos, planificaciones y recursos adicionales), igual que el botón del listado de libros
export function irContenidoLibro(vm, libro) {
  localStorage.datoUser = localStorage.getItem('usuario');
  localStorage.idlibro = libro.idlibro;
  localStorage.idasignatura = libro.idasignatura;
  localStorage.nombreasignatura = libro.nombreasignatura;
  localStorage.tipo_asignatura = 'prolipa';
  if (vm.$route.path === '/docente/libro/desgloselibro') {
    vm.$router.go(0);
    return;
  }
  vm.$router.push('/docente/libro/desgloselibro').catch(() => {});
}
