<template>
  <div class="pla">
    <div class="pla-campo">
      <span class="pla-label">Nombre de la prueba *</span>
      <vs-input v-model="form.titulo" class="w-full" placeholder="Ej.: Diagnóstico de comprensión lectora · 5.º EGB" maxlength="200" />
    </div>

    <div class="pla-campo">
      <span class="pla-label">Tipo de prueba</span>
      <div class="plf-tipos">
        <button v-for="t in tiposPrueba" :key="t.clave" type="button" class="plf-tipo" :class="{ activo: form.tipo === t.clave }" @click="form.tipo = t.clave">
          <strong>{{ t.nombre }}</strong>
          <span>{{ t.descripcion }}</span>
        </button>
      </div>
    </div>

    <div v-if="form.tipo === 'plan_lector'" class="pla-campo">
      <span class="pla-label">Libro del plan lector</span>
      <v-select v-model="form.idplanlector" :options="libros" label="nombre" :reduce="l => l.id"
                placeholder="Opcional: elija el libro que evalúa" :loading="cargandoLibros">
        <template #no-options>No hay libros con ese nombre</template>
      </v-select>
    </div>
    <div v-else class="pla-campo">
      <span class="pla-label">Libro, área o tema</span>
      <vs-input v-model="form.tema" class="w-full" maxlength="200" placeholder="Opcional. Ej.: Lengua y Literatura · Comprensión lectora" />
      <p class="pla-ayuda">Se muestra al estudiante en el saludo. Los textos para leer se agregan en la pestaña Preguntas, como «Lecturas».</p>
    </div>

    <div class="pla-campo">
      <span class="pla-label">Instrucciones para el estudiante</span>
      <vs-textarea v-model="form.descripcion" class="w-full mb-0" height="90px" maxlength="5000"
                   placeholder="Ej.: Lee cada pregunta con calma. Tienes un solo intento." />
    </div>

    <div class="pla-fila">
      <div class="pla-campo">
        <span class="pla-label">Tiempo límite (minutos)</span>
        <vs-input v-model="form.tiempo_limite" class="w-full" type="number" min="1" max="600" placeholder="Sin límite" />
      </div>
      <div class="pla-campo">
        <span class="pla-label">Nota sobre</span>
        <vs-input v-model="form.nota_maxima" class="w-full" type="number" min="1" max="100" step="0.5" />
      </div>
      <div class="pla-campo">
        <span class="pla-label">Nota mínima para aprobar</span>
        <vs-input v-model="form.nota_aprobacion" class="w-full" type="number" min="0" step="0.5" />
      </div>
    </div>

    <div class="pla-opciones-prueba">
      <vs-checkbox v-model="form.mezclar_preguntas">Mezclar el orden de las preguntas para cada estudiante</vs-checkbox>
      <vs-checkbox v-model="form.mezclar_opciones">Mezclar el orden de las opciones de respuesta</vs-checkbox>
      <vs-checkbox v-model="form.mostrar_nota">Mostrar la nota al estudiante cuando termina</vs-checkbox>
      <vs-checkbox v-model="form.leer_en_voz_alta">Botón «Escuchar»: el estudiante puede oír la lectura, la pregunta y las opciones (útil en los primeros años)</vs-checkbox>
      <vs-checkbox v-model="form.estado">Prueba activa (los enlaces reciben respuestas)</vs-checkbox>
    </div>

    <div class="pla-pie">
      <vs-button type="flat" color="dark" @click="$emit('cancelar')">Cancelar</vs-button>
      <vs-button color="primary" icon-pack="feather" icon="icon-save" :disabled="guardando" @click="guardar">
        {{ guardando ? 'Guardando...' : (prueba ? 'Guardar cambios' : 'Crear prueba') }}
      </vs-button>
    </div>
  </div>
</template>

<script>
import vSelect from 'vue-select'
import 'vue-select/dist/vue-select.css'
import { TIPOS_PRUEBA } from '../planLector'
import './planLectorAdmin.css'

const vSelectPl = { extends: vSelect, props: { appendToBody: { type: Boolean, default: true } } }
let librosCache = null

export default {
  name: 'PruebaFormulario',
  components: { 'v-select': vSelectPl },
  props: {
    prueba: { type: Object, default: null }
  },
  data () {
    return {
      form: this.formularioInicial(),
      libros: librosCache || [],
      cargandoLibros: false,
      guardando: false,
      tiposPrueba: TIPOS_PRUEBA
    }
  },
  watch: {
    prueba () { this.form = this.formularioInicial() },
    'form.tipo' (t) { if (t === 'plan_lector' && !librosCache && !this.cargandoLibros) this.cargarLibros() }
  },
  mounted () {
    if (this.form.tipo === 'plan_lector' && !librosCache) this.cargarLibros()
  },
  methods: {
    formularioInicial () {
      const p = this.prueba
      if (!p) {
        return {
          titulo: '', tipo: 'diagnostica', tema: '', idplanlector: null, descripcion: '', tiempo_limite: '', nota_maxima: 10, nota_aprobacion: 7,
          mezclar_preguntas: false, mezclar_opciones: true, mostrar_nota: true, leer_en_voz_alta: false, estado: true
        }
      }
      return {
        titulo: p.titulo,
        tipo: p.tipo || 'diagnostica',
        tema: p.tema || '',
        idplanlector: p.idplanlector ? Number(p.idplanlector) : null,
        descripcion: p.descripcion || '',
        tiempo_limite: p.tiempo_limite || '',
        nota_maxima: Number(p.nota_maxima),
        nota_aprobacion: Number(p.nota_aprobacion),
        mezclar_preguntas: Number(p.mezclar_preguntas) === 1,
        mezclar_opciones: Number(p.mezclar_opciones) === 1,
        mostrar_nota: Number(p.mostrar_nota) === 1,
        leer_en_voz_alta: Number(p.leer_en_voz_alta) === 1,
        estado: Number(p.estado) === 1
      }
    },
    async cargarLibros () {
      this.cargandoLibros = true
      try {
        const { data } = await this.$http.get(this.$server_url + 'plan-lector/libros')
        if (data.status === 1) {
          librosCache = data.libros.map(l => ({ id: Number(l.id), nombre: l.nombre }))
          this.libros = librosCache
        }
      } catch (e) {
        this.$vs.notify({ color: 'warning', title: 'Libros', text: 'No se pudo cargar la lista de libros' })
      } finally {
        this.cargandoLibros = false
      }
    },
    async guardar () {
      if (!String(this.form.titulo || '').trim()) {
        return this.$vs.notify({ color: 'warning', title: 'Falta el nombre', text: 'Escriba el nombre de la prueba' })
      }
      if (Number(this.form.nota_aprobacion) > Number(this.form.nota_maxima)) {
        return this.$vs.notify({ color: 'warning', title: 'Notas', text: 'La nota para aprobar no puede ser mayor que la nota máxima' })
      }
      this.guardando = true
      try {
        const url = this.$server_url + 'plan-lector/pruebas' + (this.prueba ? '/' + this.prueba.id : '')
        const { data } = await this.$http.post(url, this.form)
        if (data.status !== 1) {
          return this.$vs.notify({ color: 'danger', title: 'No se guardó', text: data.message, time: 5000 })
        }
        this.$vs.notify({ color: 'success', title: 'Listo', text: this.prueba ? 'Cambios guardados' : 'Prueba creada' })
        this.$emit('guardada', data.id, !this.prueba)
      } catch (e) {
        this.$vs.notify({ color: 'danger', title: 'Error', text: 'No hay conexión con el servidor' })
      } finally {
        this.guardando = false
      }
    }
  }
}
</script>

<style>
.plf-tipos { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.plf-tipo { display: flex; flex-direction: column; gap: 2px; text-align: left; border: 1px solid #dde3ea; border-radius: 8px; background: #fff; padding: 9px 12px; cursor: pointer; font-family: inherit; color: #334155; }
.plf-tipo strong { font-size: 13px; color: #0f172a; }
.plf-tipo span { font-size: 11.5px; color: #64748b; line-height: 1.35; }
.plf-tipo:hover { border-color: #046ae7; }
.plf-tipo.activo { border-color: #046ae7; background: #f2f7fe; box-shadow: inset 0 0 0 1px #046ae7; }
@media (max-width: 600px) { .plf-tipos { grid-template-columns: 1fr; } }
.pla-opciones-prueba { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; margin: 4px 0 8px; }
.pla-opciones-prueba .con-vs-checkbox { margin: 0; }
</style>
