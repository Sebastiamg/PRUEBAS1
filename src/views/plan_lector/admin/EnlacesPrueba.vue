<template>
  <div class="pla">
    <!-- Contenido aparte de los vs-popup (se mudan al body) para que Vue inserte bien lo nuevo -->
    <div>
    <div class="pla-cabecera">
      <div>
        <h4 class="pla-seccion">Instituciones y enlaces</h4>
        <p class="pla-gris pla-pequeno">
          Cada institución (o cada curso) tiene su propio enlace y código QR. Al abrirlo, el estudiante ve el nombre de la prueba
          y de su institución, escribe sus nombres y apellidos y empieza. No necesita usuario.
        </p>
      </div>
      <vs-button color="primary" icon-pack="feather" icon="icon-plus" @click="nuevo">Agregar institución</vs-button>
    </div>

    <div v-if="!aplicaciones.length" class="pla-vacio">
      <h4>Todavía no hay instituciones</h4>
      <p>Agregue la primera institución para obtener su enlace y código QR.</p>
    </div>

    <vs-table v-else :data="aplicaciones" search max-items="20" pagination no-data-text="Sin resultados">
      <template slot="thead">
        <vs-th sort-key="institucion">Institución</vs-th>
        <vs-th>Enlace</vs-th>
        <vs-th sort-key="finalizados">Evaluados</vs-th>
        <vs-th sort-key="promedio">Promedio</vs-th>
        <vs-th>Abierto</vs-th>
        <vs-th>Acciones</vs-th>
      </template>
      <template slot-scope="{ data }">
        <vs-tr v-for="a in data" :key="a.id" :data="a">
          <vs-td :data="a.institucion">
            <div class="ple-institucion">
              <strong>{{ a.institucion || 'Institución #' + a.institucion_id }}</strong>
              <div class="pla-gris pla-pequeno">{{ [a.curso, a.ciudad].filter(Boolean).join(' · ') }}</div>
            </div>
          </vs-td>
          <vs-td>
            <div class="ple-enlace">
              <span class="pla-mono">{{ a.codigo }}</span>
              <vx-tooltip text="Copiar enlace">
                <button type="button" class="pla-icono-boton" @click="copiar(a)"><i class="feather icon-copy"></i></button>
              </vx-tooltip>
            </div>
            <div class="pla-gris pla-pequeno ple-fechas">
              <template v-if="!a.fecha_inicio && !a.fecha_fin">Sin fechas</template>
              <template v-else>
                <div v-if="a.fecha_inicio">Desde {{ fecha(a.fecha_inicio) }}</div>
                <div v-if="a.fecha_fin">Hasta {{ fecha(a.fecha_fin) }}</div>
              </template>
            </div>
          </vs-td>
          <vs-td :data="a.finalizados">
            {{ a.finalizados }}
            <div v-if="Number(a.en_curso)" class="pla-gris pla-pequeno">{{ a.en_curso }} en curso</div>
          </vs-td>
          <vs-td :data="a.promedio">{{ a.promedio !== null ? numero(a.promedio) : '—' }}</vs-td>
          <vs-td>
            <vs-switch :value="Number(a.estado) === 1" @input="cambiarEstado(a, $event)" />
          </vs-td>
          <vs-td>
            <div class="flex items-center gap-2">
              <vs-button size="small" color="primary" type="border" icon-pack="feather" icon="icon-maximize" @click="verQr(a)">QR</vs-button>
              <menu-acciones-pl :acciones="acciones(a)" @accion="ejecutar($event, a)" />
            </div>
          </vs-td>
        </vs-tr>
      </template>
    </vs-table>
    </div>

    <!-- Agregar / editar -->
    <vs-popup class="pla-popup-medio" :title="editando ? 'Editar enlace' : 'Agregar institución'" :active.sync="popupForm">
      <div v-if="popupForm" class="pla">
        <div class="pla-campo">
          <span class="pla-label">Institución *</span>
          <v-select v-model="form.institucion" :options="instituciones" label="nombre" :filterable="false"
                    :disabled="!!(editando && Number(editando.finalizados) + Number(editando.en_curso) > 0)"
                    placeholder="Escriba el nombre de la institución" @search="buscar">
            <template #option="{ nombre, ciudad }">
              <div>{{ nombre }}</div>
              <small class="pla-gris">{{ ciudad }}</small>
            </template>
            <template #no-options="{ search }">
              {{ (search || '').length < 3 ? 'Escriba al menos 3 letras' : (buscando ? 'Buscando...' : 'No se encontró la institución') }}
            </template>
          </v-select>
          <p v-if="editando && Number(editando.finalizados) + Number(editando.en_curso) > 0" class="pla-ayuda">La institución no se puede cambiar porque el enlace ya tiene respuestas.</p>
        </div>
        <div class="pla-campo">
          <span class="pla-label">Curso o paralelo <span class="pla-gris">· opcional</span></span>
          <vs-input v-model="form.curso" class="w-full" placeholder="Ej.: 8vo EGB A" maxlength="100" />
          <p class="pla-ayuda">Sirve para tener un enlace por curso dentro de la misma institución.</p>
        </div>
        <div class="pla-fila">
          <div class="pla-campo">
            <span class="pla-label">Abre (opcional)</span>
            <flat-pickr v-model="form.fecha_inicio" :config="configFecha" class="pla-input-nativo" placeholder="Desde ahora" />
          </div>
          <div class="pla-campo">
            <span class="pla-label">Cierra (opcional)</span>
            <flat-pickr v-model="form.fecha_fin" :config="configFecha" class="pla-input-nativo" placeholder="Sin fecha de cierre" />
          </div>
        </div>
        <div class="pla-pie">
          <vs-button type="flat" color="dark" @click="popupForm = false">Cancelar</vs-button>
          <vs-button color="primary" icon-pack="feather" icon="icon-save" :disabled="guardando" @click="guardar">
            {{ guardando ? 'Guardando...' : (editando ? 'Guardar cambios' : 'Crear enlace') }}
          </vs-button>
        </div>
      </div>
    </vs-popup>

    <!-- QR -->
    <vs-popup class="pla-popup-medio" title="Enlace y código QR" :active.sync="popupQr">
      <div v-if="qr" class="pla plqr">
        <div class="plqr-imagen">
          <img :src="urlQr(link(qr), 600)" alt="Código QR de la prueba">
        </div>
        <div class="plqr-info">
          <span class="pla-gris pla-pequeno">Prueba</span>
          <strong>{{ prueba.titulo }}</strong>
          <span class="pla-gris pla-pequeno mt-3">Institución</span>
          <strong>{{ qr.institucion }}</strong>
          <span v-if="qr.curso">{{ qr.curso }}</span>
          <span class="pla-gris pla-pequeno mt-3">Enlace</span>
          <div class="plqr-link pla-mono">{{ link(qr) }}</div>
          <p v-if="Number(qr.estado) !== 1" class="pla-badge pla-badge-rojo mt-2">Este enlace está cerrado: no recibe respuestas</p>
          <div class="plqr-botones">
            <vs-button color="primary" icon-pack="feather" icon="icon-copy" @click="copiar(qr)">Copiar enlace</vs-button>
            <vs-button type="border" color="primary" icon-pack="feather" icon="icon-download" @click="descargarQr(qr)">Descargar QR</vs-button>
            <vs-button type="border" color="primary" icon-pack="feather" icon="icon-printer" @click="imprimir(qr)">Imprimir hoja</vs-button>
            <vs-button type="flat" color="primary" icon-pack="feather" icon="icon-external-link" @click="abrir(qr)">Abrir</vs-button>
          </div>
        </div>
      </div>
    </vs-popup>
  </div>
</template>

<script>
import vSelect from 'vue-select'
import 'vue-select/dist/vue-select.css'
import flatPickr from 'vue-flatpickr-component'
import 'flatpickr/dist/flatpickr.css'
import { Spanish } from 'flatpickr/dist/l10n/es.js'
import MenuAccionesPl from './MenuAccionesPl.vue'
import { numero, fecha, linkPublico, urlQr } from '../planLector'
import './planLectorAdmin.css'

const vSelectPl = { extends: vSelect, props: { appendToBody: { type: Boolean, default: true } } }

export default {
  name: 'EnlacesPrueba',
  components: { 'v-select': vSelectPl, flatPickr, MenuAccionesPl },
  props: {
    prueba: { type: Object, required: true },
    aplicaciones: { type: Array, default: () => [] }
  },
  data () {
    return {
      popupForm: false,
      popupQr: false,
      editando: null,
      qr: null,
      guardando: false,
      buscando: false,
      instituciones: [],
      temporizador: null,
      form: { institucion: null, curso: '', fecha_inicio: '', fecha_fin: '' },
      configFecha: {
        enableTime: true,
        time_24hr: true,
        dateFormat: 'Y-m-d H:i',
        altInput: true,
        altFormat: 'd/m/Y H:i',
        locale: Spanish,
        allowInput: false
      }
    }
  },
  methods: {
    numero,
    fecha,
    urlQr,
    link (a) { return linkPublico(a.codigo) },
    acciones (a) {
      return [
        { clave: 'copiar', texto: 'Copiar enlace', icono: 'icon-copy' },
        { clave: 'abrir', texto: 'Abrir enlace', icono: 'icon-external-link' },
        { clave: 'imprimir', texto: 'Imprimir hoja con QR', icono: 'icon-printer' },
        { clave: 'resultados', texto: 'Ver resultados', icono: 'icon-bar-chart-2' },
        { clave: 'editar', texto: 'Editar', icono: 'icon-edit-2' },
        { clave: 'eliminar', texto: 'Eliminar', icono: 'icon-trash-2', peligro: true }
      ]
    },
    ejecutar (accion, a) {
      if (accion === 'copiar') this.copiar(a)
      if (accion === 'abrir') this.abrir(a)
      if (accion === 'imprimir') this.imprimir(a)
      if (accion === 'resultados') this.$emit('ver-resultados', a.id)
      if (accion === 'editar') this.editar(a)
      if (accion === 'eliminar') this.eliminar(a)
    },
    nuevo () {
      this.editando = null
      this.form = { institucion: null, curso: '', fecha_inicio: '', fecha_fin: '' }
      this.instituciones = []
      this.popupForm = true
    },
    editar (a) {
      this.editando = a
      const actual = { id: Number(a.institucion_id), nombre: a.institucion, ciudad: a.ciudad }
      this.instituciones = [actual]
      this.form = {
        institucion: actual,
        curso: a.curso || '',
        fecha_inicio: a.fecha_inicio ? a.fecha_inicio.slice(0, 16) : '',
        fecha_fin: a.fecha_fin ? a.fecha_fin.slice(0, 16) : ''
      }
      this.popupForm = true
    },
    buscar (texto, cargando) {
      clearTimeout(this.temporizador)
      if (!texto || texto.trim().length < 3) return
      this.temporizador = setTimeout(async () => {
        this.buscando = true
        cargando(true)
        try {
          const { data } = await this.$http.get(this.$server_url + 'plan-lector/instituciones', { params: { q: texto.trim() } })
          if (data.status === 1) this.instituciones = data.instituciones
        } catch (e) {
          this.$vs.notify({ color: 'danger', title: 'Error', text: 'No se pudo buscar la institución' })
        } finally {
          this.buscando = false
          cargando(false)
        }
      }, 350)
    },
    async guardar () {
      if (!this.form.institucion) {
        return this.$vs.notify({ color: 'warning', title: 'Falta la institución', text: 'Seleccione la institución' })
      }
      this.guardando = true
      try {
        const url = this.editando
          ? this.$server_url + 'plan-lector/aplicaciones/' + this.editando.id
          : this.$server_url + 'plan-lector/pruebas/' + this.prueba.id + '/aplicaciones'
        const { data } = await this.$http.post(url, {
          institucion_id: this.form.institucion.id,
          curso: this.form.curso,
          fecha_inicio: this.form.fecha_inicio || '',
          fecha_fin: this.form.fecha_fin || ''
        })
        if (data.status !== 1) {
          return this.$vs.notify({ color: 'danger', title: 'No se guardó', text: data.message, time: 5000 })
        }
        this.popupForm = false
        this.$emit('actualizar')
        if (!this.editando && data.aplicacion) {
          this.$vs.notify({ color: 'success', title: 'Enlace creado', text: 'Ya puede compartir el enlace o el código QR' })
          this.verQr(data.aplicacion)
        } else {
          this.$vs.notify({ color: 'success', title: 'Listo', text: data.message })
        }
      } catch (e) {
        this.$vs.notify({ color: 'danger', title: 'Error', text: 'No hay conexión con el servidor' })
      } finally {
        this.guardando = false
      }
    },
    async cambiarEstado (a, activo) {
      const anterior = a.estado
      this.$set(a, 'estado', activo ? 1 : 0)
      try {
        const { data } = await this.$http.post(this.$server_url + 'plan-lector/aplicaciones/' + a.id, { estado: activo })
        if (data.status !== 1) throw new Error(data.message)
        this.$vs.notify({ color: activo ? 'success' : 'warning', title: activo ? 'Enlace abierto' : 'Enlace cerrado', text: activo ? 'Recibe respuestas' : 'Ya no recibe respuestas nuevas' })
        this.$emit('actualizar')
      } catch (e) {
        this.$set(a, 'estado', anterior)
        this.$vs.notify({ color: 'danger', title: 'Error', text: 'No se pudo cambiar el estado' })
      }
    },
    eliminar (a) {
      this.$vs.dialog({
        type: 'confirm',
        color: 'danger',
        title: 'Eliminar enlace',
        text: `¿Eliminar el enlace de ${a.institucion}${a.curso ? ' (' + a.curso + ')' : ''}? Solo se puede si nadie lo ha usado; si ya tiene respuestas, ciérrelo.`,
        acceptText: 'Eliminar',
        cancelText: 'Cancelar',
        accept: async () => {
          try {
            const { data } = await this.$http.delete(this.$server_url + 'plan-lector/aplicaciones/' + a.id)
            this.$vs.notify({ color: data.status === 1 ? 'success' : 'warning', title: data.status === 1 ? 'Eliminado' : 'No se eliminó', text: data.message, time: 5000 })
            if (data.status === 1) this.$emit('actualizar')
          } catch (e) {
            this.$vs.notify({ color: 'danger', title: 'Error', text: 'No hay conexión con el servidor' })
          }
        }
      })
    },
    verQr (a) {
      this.qr = a
      this.popupQr = true
    },
    abrir (a) {
      window.open(this.link(a), '_blank')
    },
    async copiar (a) {
      const texto = this.link(a)
      try {
        await navigator.clipboard.writeText(texto)
      } catch (e) {
        const area = document.createElement('textarea')
        area.value = texto
        document.body.appendChild(area)
        area.select()
        document.execCommand('copy')
        document.body.removeChild(area)
      }
      this.$vs.notify({ color: 'success', title: 'Enlace copiado', text: texto })
    },
    nombreArchivo (a) {
      return ('QR ' + (a.institucion || '') + (a.curso ? ' ' + a.curso : '')).replace(/[\\/:*?"<>|]+/g, '').trim() + '.png'
    },
    async descargarQr (a) {
      const url = urlQr(this.link(a), 1000)
      try {
        const respuesta = await fetch(url)
        const blob = await respuesta.blob()
        const enlace = document.createElement('a')
        enlace.href = URL.createObjectURL(blob)
        enlace.download = this.nombreArchivo(a)
        document.body.appendChild(enlace)
        enlace.click()
        document.body.removeChild(enlace)
        setTimeout(() => URL.revokeObjectURL(enlace.href), 2000)
      } catch (e) {
        window.open(url, '_blank')
      }
    },
    imprimir (a) {
      const esc = t => String(t || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
      const ventana = window.open('', '_blank')
      if (!ventana) {
        return this.$vs.notify({ color: 'warning', title: 'Ventana bloqueada', text: 'Permita las ventanas emergentes para imprimir' })
      }
      ventana.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(this.prueba.titulo)}</title>
        <style>
          body{font-family:Montserrat,Arial,sans-serif;color:#0f172a;text-align:center;margin:0;padding:48px 32px}
          .marca{display:flex;align-items:center;justify-content:center;gap:10px;color:#046ae7;font-weight:700;letter-spacing:.08em;font-size:13px;text-transform:uppercase}
          .marca img{width:44px;height:44px;border-radius:6px}
          h1{font-size:28px;margin:22px 0 6px}
          .inst{font-size:18px;margin:0}
          .curso{color:#475569;margin:4px 0 0}
          .qr{margin:26px auto 12px;width:340px;height:340px}
          .link{font-family:Consolas,monospace;font-size:17px;border:1px solid #cbd5e1;border-radius:6px;display:inline-block;padding:8px 14px;margin-top:6px}
          ol{display:inline-block;text-align:left;margin:26px auto 0;line-height:1.9;font-size:15px}
        </style></head><body>
        <div class="marca"><img src="${window.location.origin}/logo.png" alt="">Prueba de Plan Lector</div>
        <h1>${esc(this.prueba.titulo)}</h1>
        <p class="inst">${esc(a.institucion)}</p>
        ${a.curso ? `<p class="curso">${esc(a.curso)}</p>` : ''}
        <img class="qr" src="${urlQr(this.link(a), 700)}" alt="">
        <div>Escanea el código con la cámara del celular o entra a:</div>
        <div class="link">${esc(this.link(a))}</div>
        <br>
        <ol>
          <li>Abre el enlace o escanea el código.</li>
          <li>Escribe tus nombres y apellidos.</li>
          <li>Responde las preguntas y presiona «Enviar y terminar».</li>
        </ol>
        <script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script>
        </body></html>`)
      ventana.document.close()
    }
  }
}
</script>

<style>
.ple-institucion { min-width: 200px; max-width: 360px; }
.ple-enlace { display: flex; align-items: center; gap: 6px; white-space: nowrap; }
.ple-fechas { white-space: nowrap; }
.plqr { display: grid; grid-template-columns: 260px 1fr; gap: 24px; align-items: start; }
.plqr-imagen { border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; background: #fff; }
.plqr-imagen img { width: 100%; height: auto; display: block; }
.plqr-info { display: flex; flex-direction: column; }
.plqr-info strong { font-size: 15px; color: #0f172a; }
.plqr-link { margin-top: 4px; padding: 8px 10px; border: 1px solid #e2e8f0; border-radius: 6px; background: #f8fafc; word-break: break-all; font-size: 13px; }
.plqr-botones { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; }
@media (max-width: 640px) {
  .plqr { grid-template-columns: 1fr; }
  .plqr-imagen { max-width: 260px; margin: 0 auto; }
}
</style>
