// Videos subidos al files (capacitaciones y encuestas).
// Se piden por `api/video`, que responde por partes (Range → 206): el servidor de archivos
// no lo hace con los estáticos y sin eso el iPhone (Safari iOS) no reproduce el video.
const VIDEO_FILES = /^archivos\/(capacitaciones_videos|encuestas_videos)\/[A-Za-z0-9_\-/]+\.(mp4|webm)$/i;

function rutaRelativa(url, dataUrl) {
  const u = String(url || '').trim();
  if (dataUrl && u.indexOf(dataUrl) === 0) return u.slice(dataUrl.length).replace(/^\/+/, '');
  if (/^https?:\/\//i.test(u)) return null; // enlace externo
  return u.replace(/^\/+/, '');
}

// URL directa al archivo (como antes)
export function urlVideoDirecta(url, dataUrl) {
  const rel = rutaRelativa(url, dataUrl);
  return rel === null ? String(url || '') : dataUrl + rel;
}

// URL para reproducir: por api/video si es un video del files; si no, la directa
export function urlVideo(url, dataUrl) {
  const rel = rutaRelativa(url, dataUrl);
  if (rel !== null && VIDEO_FILES.test(rel)) {
    return dataUrl + 'api/video?ruta=' + encodeURIComponent(rel);
  }
  return urlVideoDirecta(url, dataUrl);
}
