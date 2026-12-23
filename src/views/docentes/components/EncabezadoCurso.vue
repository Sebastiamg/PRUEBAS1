<template>
  <div class="ec">
    <!-- Regresar -->
    <button v-if="conRegresar" type="button" class="ec-volver" title="Regresar a la pantalla anterior" aria-label="Regresar a la pantalla anterior" @click="volver">
      <feather-icon icon="ArrowLeftIcon" svgClasses="w-5 h-5" /> Regresar
    </button>

    <!-- Encabezado: ícono de la sección, título, subtítulo y acciones a la derecha -->
    <div class="ec-cab">
      <span class="ec-icono" :class="'ec-' + color"><feather-icon :icon="icono" svgClasses="w-6 h-6" /></span>
      <div class="ec-texto">
        <h1 class="ec-titulo">{{ titulo }}</h1>
        <p v-if="subtitulo || $slots.subtitulo" class="ec-sub"><slot name="subtitulo">{{ subtitulo }}</slot></p>
      </div>
      <div v-if="$slots.default" class="ec-acciones"><slot /></div>
    </div>
  </div>
</template>

<script>
// Cuántos encabezados hay abiertos. Al pasar de una pantalla a otra, la que se va se destruye un instante antes de que
// nazca la nueva: si se quitara la clase en ese hueco, la plantilla mostraría un momento el título y las migas.
let abiertos = 0
let quitarPendiente = null
const CLASE = 'sin-cabecera-ruta'

/**
 * Encabezado de las pantallas de un curso (tareas, foros, actividades, proyectos, evaluaciones…):
 * botón «Regresar», ícono de la sección, título y subtítulo. Reemplaza el título y las migas de la plantilla
 * (se ocultan mientras la pantalla está abierta; el director conserva las suyas).
 */
export default {
  name: 'EncabezadoCurso',
  props: {
    titulo: { type: String, default: '' },
    subtitulo: { type: String, default: '' },
    icono: { type: String, default: 'FileTextIcon' },
    // azul · verde · ambar · rosa · violeta
    color: { type: String, default: 'azul' },
    // A dónde ir si no hay historial
    regresarA: { type: String, default: '/docente/desglose_curso' },
    // false en pantallas de primer nivel (se entra desde el menú): no hay a dónde regresar
    conRegresar: { type: Boolean, default: true },
    // true: «Regresar» va siempre a regresarA (y no a la pantalla anterior del historial). Útil cuando entre medias hay
    // pantallas de las que se sale sin volver atrás, como resolver una evaluación.
    irDirecto: { type: Boolean, default: false },
  },
  created() {
    const u = JSON.parse(localStorage.getItem('usuario') || '{}')
    this.ocultoCabecera = u.id_group != 10
    if (!this.ocultoCabecera) return
    abiertos++
    clearTimeout(quitarPendiente)
    document.body.classList.add(CLASE)
  },
  beforeDestroy() {
    if (!this.ocultoCabecera) return
    abiertos--
    // se espera un momento por si la pantalla siguiente también trae su encabezado
    clearTimeout(quitarPendiente)
    quitarPendiente = setTimeout(() => { if (abiertos <= 0) document.body.classList.remove(CLASE) }, 350)
  },
  methods: {
    volver() {
      this.$emit('regresar')
      if (!this.irDirecto && window.history.length > 1) this.$router.back()
      else this.$router.push(this.regresarA)
    },
  },
}
</script>

<style>
/* Sin el título "Curso/Tareas…" ni las migas de la plantilla mientras haya un EncabezadoCurso */
body.sin-cabecera-ruta .router-header { display: none !important; }
</style>

<style scoped>
.ec-volver { display: inline-flex; align-items: center; gap: 6px; margin-bottom: 12px; padding: 7px 14px 7px 10px; font-size: 0.875rem; font-weight: 500; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 999px; cursor: pointer; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06); transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease; }
.ec-volver:hover { color: #0369a1; background: #f0f9ff; border-color: #bae6fd; }
.ec-cab { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; }
.ec-icono { flex-shrink: 0; display: grid; place-items: center; width: 46px; height: 46px; border-radius: 12px; }
.ec-azul { color: #0369a1; background: #f0f9ff; }
.ec-verde { color: #047857; background: #ecfdf5; }
.ec-ambar { color: #b45309; background: #fffbeb; }
.ec-rosa { color: #be123c; background: #fff1f2; }
.ec-violeta { color: #6d28d9; background: #f5f3ff; }
.ec-texto { flex: 1; min-width: 0; }
.ec-titulo { margin: 0; font-size: 1.4rem; font-weight: 600; letter-spacing: -0.01em; color: #0f172a; }
.ec-sub { margin: 2px 0 0; font-size: 0.875rem; color: #64748b; }
.ec-sub b { color: #334155; }
.ec-acciones { display: flex; flex-shrink: 0; flex-wrap: wrap; align-items: center; gap: 8px; }
@media (max-width: 640px) { .ec-cab { flex-wrap: wrap; } .ec-acciones { width: 100%; } }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .ec-volver { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .ec-volver:hover { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); border-color: hsla(201,70%,60%,.45); }
body.theme-dark .ec-azul { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); }
body.theme-dark .ec-verde { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); }
body.theme-dark .ec-ambar { color: hsl(26,75%,74%); background: hsla(48,100%,60%,.16); }
body.theme-dark .ec-rosa { color: hsl(345,75%,74%); background: hsla(356,100%,60%,.16); }
body.theme-dark .ec-violeta { color: hsl(263,75%,74%); background: hsla(250,100%,60%,.16); }
body.theme-dark .ec-titulo { color: #ebeefd; }
body.theme-dark .ec-sub { color: #c2c6dc; }
body.theme-dark .ec-sub b { color: #ebeefd; }
/* ==== fin modo oscuro ==== */
</style>
