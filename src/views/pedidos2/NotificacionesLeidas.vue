<template>
  <vx-card class="nl">
    <div class="nl-cab">
      <div>
        <h1 class="nl-h1">Notificaciones leídas</h1>
        <p class="nl-sub">Las 150 más recientes que ya se marcaron como leídas. Haz clic en una para abrir su pedido.</p>
      </div>
      <input v-model="texto" type="search" class="nl-buscar" placeholder="Buscar contrato, institución o asesor…" aria-label="Buscar notificación">
    </div>

    <div v-if="!userRoot" class="nl-estado">Esta sección está disponible solo para el usuario root.</div>
    <div v-else-if="cargando" class="nl-estado">Cargando…</div>
    <div v-else-if="!filtradas.length" class="nl-estado">No hay notificaciones leídas{{ texto ? ' con esa búsqueda' : '' }}.</div>

    <ul v-else class="nl-lista">
      <li v-for="n in filtradas" :key="n.id" class="nl-item" :class="{ 'nl-item-clic': n.contrato_generado }"
        :title="n.contrato_generado ? 'Abrir el pedido ' + n.contrato_generado : ''" @click="abrirPedido(n)">
        <div class="nl-item-top">
          <span class="nl-inst">{{ n.nombreInstitucion || 'Sin institución' }}</span>
          <span class="nl-fecha">{{ fecha(n.fecha_solicita) }}</span>
        </div>
        <div class="nl-meta">
          <span v-if="n.contrato_generado" class="nl-contrato">{{ n.contrato_generado }}</span>
          <span v-if="n.nombre" class="nl-chip">{{ n.nombre }}</span>
          <span v-if="n.asesor">{{ n.asesor }}</span>
          <span v-if="n.ciudad">· {{ n.ciudad }}</span>
        </div>
      </li>
    </ul>
  </vx-card>
</template>

<script>
import { mapState } from 'vuex'
/**
 * Historial de notificaciones ya marcadas como leídas (solo root, por ahora).
 * Usa el mismo endpoint de las pendientes con leidas=1 y abre el pedido igual que el desplegable.
 */
export default {
  name: 'NotificacionesLeidas',
  data() {
    return { lista: [], cargando: true, texto: '' }
  },
  computed: {
    ...mapState(['userRoot']),
    filtradas() {
      const t = this.sinTildes(this.texto)
      if (!t) return this.lista
      return this.lista.filter(n => this.sinTildes(`${n.contrato_generado} ${n.nombreInstitucion} ${n.asesor} ${n.ciudad} ${n.nombre}`).includes(t))
    },
  },
  created() {
    this.cargar()
  },
  methods: {
    sinTildes(s) {
      return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
    },
    fecha(f) {
      if (!f) return ''
      const d = new Date(String(f).replace(' ', 'T'))
      return isNaN(d) ? String(f) : new Intl.DateTimeFormat('es-EC', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(d)
    },
    cargar() {
      const me = this
      const u = JSON.parse(localStorage.getItem('usuario')) || {}
      me.cargando = true
      me.$http.get(me.$server_url + 'notificacionesVerificaciones?leidas=1&id_group=' + (u.id_group || 0))
        .then(res => { me.lista = Array.isArray(res.data) ? res.data : [] })
        .catch(() => { me.lista = [] })
        .finally(() => { me.cargando = false })
    },
    // Igual que en el desplegable de notificaciones
    abrirPedido(n) {
      const me = this
      const contrato = n && n.contrato_generado
      if (!contrato) return
      me.$vs.loading()
      me.$http.get(me.$server_url + 'get_pedidos_periodoxContrato/' + encodeURIComponent(contrato))
        .then(res => {
          const lista = Array.isArray(res.data) ? res.data : []
          const pedido = lista.find(p => p.contrato_generado === contrato) || lista[0]
          if (!pedido) {
            me.$vs.notify({ text: 'No se encontró el pedido ' + contrato, color: 'warning', iconPack: 'feather', icon: 'icon-alert-triangle' })
            return
          }
          me.$store.dispatch('setPedido', pedido)
          localStorage.setItem('id_periodo_selected', pedido.id_periodo)
          localStorage.setItem('nombre_periodo_selected', pedido.periodo || '')
          localStorage.setItem('pid', pedido.id_periodo)
          if (pedido.periodo) localStorage.setItem('pnombre', pedido.periodo)
          localStorage.setItem('contrato_generado', pedido.contrato_generado)
          localStorage.setItem('pedido_desde_admin', 'activo')
          localStorage.setItem('menuNovedad', 0)
          localStorage.setItem('abrir_pedido_notificacion', '1')
          me.$router.push('/p_pedidos').catch(() => {})
        })
        .catch(() => {
          me.$vs.notify({ text: 'No se pudo abrir el pedido', color: 'danger', iconPack: 'feather', icon: 'icon-alert-triangle' })
        })
        .finally(() => me.$vs.loading.close())
    },
  },
}
</script>

<style scoped>
.nl { width: 100%; }
.nl-cab { display: flex; flex-wrap: wrap; gap: 14px 20px; align-items: flex-end; justify-content: space-between; margin-bottom: 18px; }
.nl-h1 { font-size: 1.5rem; font-weight: 700; color: #0f172a; margin: 0; }
.nl-sub { margin: 4px 0 0; font-size: 14px; color: #64748b; }
.nl-buscar { width: 320px; max-width: 100%; height: 40px; padding: 0 14px; border: 1px solid #cbd5e1; border-radius: 12px; background: #fff; font-size: 14px; outline: none; }
.nl-buscar:focus { border-color: #2f7ffb; box-shadow: 0 0 0 4px #d9eaff; }
.nl-estado { padding: 28px; text-align: center; color: #64748b; background: #f8fafc; border-radius: 14px; }
.nl-lista { list-style: none; margin: 0; padding: 0; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; }
.nl-item { padding: 14px 20px; border-bottom: 1px solid #f1f5f9; transition: background .15s ease; }
.nl-item:last-child { border-bottom: 0; }
.nl-item-clic { cursor: pointer; }
.nl-item-clic:hover { background: #f0f9ff; }
.nl-item-top { display: flex; justify-content: space-between; gap: 12px; }
.nl-inst { font-weight: 600; color: #0f172a; font-size: 14px; }
.nl-fecha { color: #64748b; font-size: 12.5px; white-space: nowrap; }
.nl-meta { margin-top: 6px; display: flex; flex-wrap: wrap; gap: 4px 10px; align-items: center; font-size: 12.5px; color: #64748b; }
.nl-contrato { font-weight: 600; color: #0a55c0; }
.nl-chip { background: #eef6ff; color: #0a55c0; padding: 1px 10px; border-radius: 999px; font-weight: 500; }
</style>
