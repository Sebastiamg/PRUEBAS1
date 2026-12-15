// Eri, la mascota de Prolipa: asistente del chat. Las imágenes están en public/erik/.
export const POSES = [
  'pulgar', 'bandera', 'laptop', 'lupa', 'bombilla', 'idea-tablet',
  'megafono', 'pensando-mates', 'corazon', 'tablet', 'manzana', 'pincel',
];

// Poses que Eri va mostrando cuando el usuario le da clic en el saludo
export const POSES_SALUDO = ['bandera', 'pulgar', 'megafono', 'laptop', 'bombilla', 'pincel', 'manzana', 'tablet'];

export function erikUrl(pose) {
  const base = process.env.BASE_URL || '/';
  return base + 'erik/' + (POSES.includes(pose) ? pose : 'pulgar') + '.webp';
}

// Si no se indica la pose, Eri reacciona según lo que dice el mensaje
export function inferirPose(texto) {
  const t = String(texto || '').toLowerCase();
  if (/no encontr|no pude|no tengo una respuesta|no está disponible|no esta disponible|hubo un error/.test(t)) return 'pensando-mates';
  if (/^encontr|te llevo|libro digital/.test(t)) return 'laptop';
  if (/elige|qué quieres hacer|que quieres hacer|a qué módulo|a que modulo|opciones de|estas son las preguntas/.test(t)) return 'megafono';
  return 'pulgar';
}
