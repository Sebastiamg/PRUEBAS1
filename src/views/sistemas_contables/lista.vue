<template>
  <div class="sc">
    <!-- Encabezado -->
    <div class="sc-header">
      <div class="sc-titulo">
        <div class="sc-titulo-icono"><i class="fas fa-calculator"></i></div>
        <div>
          <h3>Sistema Contable</h3>
          <span>Sistemas contables disponibles para elegir en cada período (Perseo, Contífico u otros)</span>
        </div>
      </div>
      <button type="button" class="sc-btn-nuevo" @click="abrirNuevo()">
        <i class="feather icon-plus"></i> Agregar sistema contable
      </button>
    </div>

    <!-- Resumen -->
    <div class="sc-resumen">
      <div class="sc-stat" style="--c:#046AE7;">
        <i class="fas fa-calculator"></i>
        <div><b>{{ lista.length }}</b><span>Sistemas</span></div>
      </div>
      <div class="sc-stat" style="--c:#28c76f;">
        <i class="fas fa-check-circle"></i>
        <div><b>{{ totalActivos }}</b><span>Activos</span></div>
      </div>
      <div class="sc-stat" style="--c:#ea5455;">
        <i class="fas fa-ban"></i>
        <div><b>{{ lista.length - totalActivos }}</b><span>Inactivos</span></div>
      </div>
    </div>

    <p class="sc-ayuda">
      <i class="fas fa-info-circle"></i>
      El sistema contable se elige al crear o modificar un período (Instituciones → Períodos). Un período puede usar uno solo o varios.
      Un período sin sistema elegido trabaja solo con Perseo. Perseo y Contífico son la base de la plataforma: no se pueden eliminar ni desactivar.
    </p>

    <!-- Tabla -->
    <vs-table class="sc-tabla" max-items="10" pagination search :data="lista" no-data-text="No hay sistemas contables registrados">
      <template slot="thead">
        <vs-th width="60">Id</vs-th>
        <vs-th>Sistema</vs-th>
        <vs-th>Descripción</vs-th>
        <vs-th width="140">Períodos</vs-th>
        <vs-th width="130">Estado</vs-th>
        <vs-th width="170">Acciones</vs-th>
      </template>
      <template slot-scope="{data}">
        <vs-tr :key="'sc' + tr.id" v-for="tr in data" :class="Number(tr.estado) === 1 ? 'sc-fila-activa' : 'sc-fila-inactiva'">
          <vs-td><span class="sc-id">#{{ tr.id }}</span></vs-td>
          <vs-td>
            <div class="sc-nombre">{{ tr.nombre }}</div>
            <span class="sc-codigo">{{ tr.codigo }}</span>
            <span v-if="tr.es_base" class="sc-base">Base</span>
          </vs-td>
          <vs-td><span class="sc-desc">{{ tr.descripcion || '—' }}</span></vs-td>
          <vs-td><span class="sc-periodos"><b>{{ tr.periodos_usados }}</b> {{ Number(tr.periodos_usados) === 1 ? 'período' : 'períodos' }}</span></vs-td>
          <vs-td>
            <span class="sc-estado" :class="Number(tr.estado) === 1 ? 'sc-estado-ok' : 'sc-estado-off'">{{ Number(tr.estado) === 1 ? 'Activo' : 'Inactivo' }}</span>
          </vs-td>
          <vs-td>
            <div class="sc-acciones">
              <button type="button" class="sc-ico sc-ico-editar" title="Editar" @click="abrirEditar(tr)"><i class="fas fa-pen"></i></button>
              <button v-if="!tr.es_base" type="button" class="sc-ico" :class="Number(tr.estado) === 1 ? 'sc-ico-aviso' : 'sc-ico-ok'" :title="Number(tr.estado) === 1 ? 'Desactivar' : 'Activar'" @click="cambiarEstado(tr)">
                <i class="fas" :class="Number(tr.estado) === 1 ? 'fa-toggle-on' : 'fa-toggle-off'"></i>
              </button>
              <button v-if="!tr.es_base" type="button" class="sc-ico sc-ico-peligro" title="Eliminar" @click="confirmarEliminar(tr)"><i class="fas fa-trash"></i></button>
            </div>
          </vs-td>
        </vs-tr>
      </template>
    </vs-table>

    <!-- Crear / editar -->
    <vs-popup class="sc-popup" :title="form.id ? 'Editar sistema contable' : 'Agregar sistema contable'" :active.sync="popupForm">
      <div class="sc-form">
        <div class="sc-campo">
          <label>Nombre <span class="sc-req">*</span></label>
          <input type="text" v-model="form.nombre" maxlength="100" placeholder="Ej. Perseo" @input="generarCodigo()" />
        </div>
        <div class="sc-campo">
          <label>Código <small class="sc-auto">(se genera solo)</small></label>
          <input type="text" v-model="form.codigo" maxlength="30" placeholder="Se completa con el nombre" disabled />
          <small v-if="!form.id">Es el nombre en mayúsculas, sin tildes y con guion bajo en lugar de espacios. Es el nombre interno con el que el programa reconoce al sistema: no lo ven los usuarios y no se puede cambiar después.</small>
          <small v-else>Nombre interno con el que el programa reconoce al sistema. No se puede cambiar, aunque se cambie el nombre.</small>
        </div>
        <div class="sc-campo">
          <label>Descripción</label>
          <textarea v-model="form.descripcion" maxlength="300" rows="3" placeholder="Opcional"></textarea>
        </div>
        <div class="sc-campo" v-if="form.id && !form.es_base">
          <label>Estado</label>
          <div class="sc-opciones">
            <button type="button" class="sc-opcion" :class="{ 'sc-opcion-on': Number(form.estado) === 1 }" @click="form.estado = 1">Activo</button>
            <button type="button" class="sc-opcion" :class="{ 'sc-opcion-on sc-opcion-off': Number(form.estado) === 0 }" @click="form.estado = 0">Inactivo</button>
          </div>
        </div>
        <div class="sc-botones">
          <button type="button" class="sc-btn sc-btn-guardar" :disabled="guardando" @click="guardar()"><i class="fas fa-check"></i> Guardar</button>
          <button type="button" class="sc-btn sc-btn-cancelar" @click="popupForm = false">Cancelar</button>
        </div>
      </div>
    </vs-popup>
  </div>
</template>

<script>
export default {
  name: 'SistemasContablesLista',
  data() {
    return {
      lista: [],
      popupForm: false,
      guardando: false,
      form: this.formVacio()
    };
  },
  computed: {
    totalActivos() {
      return this.lista.filter(s => Number(s.estado) === 1).length;
    }
  },
  mounted() {
    this.cargar();
  },
  methods: {
    formVacio() {
      return { id: 0, codigo: '', nombre: '', descripcion: '', estado: 1, es_base: false };
    },
    avisar(texto, color) {
      this.$vs.notify({ text: texto, color: color || 'success', iconPack: 'feather', icon: color === 'danger' ? 'icon-alert-triangle' : 'icon-check', time: color === 'danger' ? 7000 : 3500 });
    },
    mensaje(err, porDefecto) {
      const d = err && err.response && err.response.data;
      return (d && d.message) || porDefecto;
    },
    cargar() {
      const me = this;
      me.$vs.loading();
      me.$http.get(me.$server_url + 'api/sistemas-contables')
        .then(res => { me.lista = (res.data && res.data.data) || []; })
        .catch(err => me.avisar(me.mensaje(err, 'No se pudo cargar la lista de sistemas contables.'), 'danger'))
        .then(() => me.$vs.loading.close());
    },
    // El código es el nombre en mayúsculas, sin tildes, con guion bajo en lugar de espacios (solo al crear)
    generarCodigo() {
      if (this.form.id) return;
      this.form.codigo = String(this.form.nombre || '')
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 30);
    },
    abrirNuevo() {
      this.form = this.formVacio();
      this.popupForm = true;
    },
    abrirEditar(s) {
      this.form = { id: s.id, codigo: s.codigo, nombre: s.nombre, descripcion: s.descripcion || '', estado: Number(s.estado), es_base: !!s.es_base };
      this.popupForm = true;
    },
    guardar() {
      const me = this;
      const f = me.form;
      if (!f.nombre || !f.nombre.trim()) { me.avisar('El nombre es obligatorio.', 'danger'); return; }
      if (!f.id && !f.codigo) { me.avisar('El nombre debe tener al menos una letra o un número para generar el código.', 'danger'); return; }
      me.guardando = true;
      const cuerpo = { nombre: f.nombre.trim(), descripcion: f.descripcion || null, estado: Number(f.estado) };
      const peticion = f.id
        ? me.$http.put(me.$server_url + 'api/sistemas-contables/' + f.id, cuerpo)
        : me.$http.post(me.$server_url + 'api/sistemas-contables', Object.assign({ codigo: f.codigo }, cuerpo));
      peticion
        .then(res => { me.avisar((res.data && res.data.message) || 'Guardado.'); me.popupForm = false; me.cargar(); })
        .catch(err => me.avisar(me.mensaje(err, 'No se pudo guardar el sistema contable.'), 'danger'))
        .then(() => { me.guardando = false; });
    },
    cambiarEstado(s) {
      const me = this;
      const nuevo = Number(s.estado) === 1 ? 0 : 1;
      me.$http.put(me.$server_url + 'api/sistemas-contables/' + s.id, { nombre: s.nombre, descripcion: s.descripcion, estado: nuevo })
        .then(res => { me.avisar((res.data && res.data.message) || 'Actualizado.'); me.cargar(); })
        .catch(err => me.avisar(me.mensaje(err, 'No se pudo cambiar el estado.'), 'danger'));
    },
    confirmarEliminar(s) {
      this.$vs.dialog({
        type: 'confirm',
        color: 'danger',
        title: 'Eliminar sistema contable',
        text: '¿Eliminar «' + s.nombre + '»? Esta acción no se puede deshacer.',
        acceptText: 'Eliminar',
        cancelText: 'Cancelar',
        accept: () => this.eliminar(s)
      });
    },
    eliminar(s) {
      const me = this;
      me.$http.delete(me.$server_url + 'api/sistemas-contables/' + s.id)
        .then(res => { me.avisar((res.data && res.data.message) || 'Eliminado.'); me.cargar(); })
        .catch(err => me.avisar(me.mensaje(err, 'No se pudo eliminar.'), 'danger'));
    }
  }
};
</script>

<style>
/* Sistema Contable (SICOM): mismo patrón visual que Empresas. Estilo global con prefijo sc- (el popup se mueve al body). */
.sc { --sc-primario: #046AE7; --sc-borde: #e8eaf1; --sc-texto: #2c3e50; --sc-muted: #6b7388; margin-top: 16px; }
.sc-header { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px; margin-bottom: 16px; padding: 16px 20px; background: #eef5fe; border: 1px solid #c3dafb; border-left: 4px solid var(--sc-primario); border-radius: 8px; box-shadow: 0 4px 18px rgba(34, 41, 47, .06); }
.sc-titulo { display: flex; align-items: center; gap: 14px; }
.sc-titulo-icono { width: 44px; height: 44px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 20px; color: #fff; background: var(--sc-primario); }
.sc-titulo h3 { margin: 0; font-size: 18px; font-weight: 800; color: var(--sc-texto); }
.sc-titulo span { font-size: 13px; color: var(--sc-muted); }
.sc-btn-nuevo { display: inline-flex; align-items: center; gap: 8px; padding: 11px 20px; border: none; border-radius: 6px; font-size: 14px; font-weight: 700; color: #fff; cursor: pointer; background: #28c76f; }
.sc-btn-nuevo:hover { background: #20b060; }
.sc-resumen { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; margin-bottom: 12px; }
.sc-stat { display: flex; align-items: center; gap: 12px; padding: 12px 16px; background: #fff; border: 1px solid var(--sc-borde); border-radius: 8px; }
.sc-stat > i { width: 38px; height: 38px; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 16px; color: var(--c); background: #f5f6fa; border: 1px solid var(--c); }
.sc-stat b { display: block; font-size: 20px; line-height: 1.1; color: var(--sc-texto); }
.sc-stat span { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; color: var(--sc-muted); }
.sc-ayuda { margin: 0 0 8px; padding: 10px 14px; font-size: 13.5px; color: #475569; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; }
.sc-ayuda i { color: var(--sc-primario); margin-right: 6px; }
.sc-tabla .vs-table--tbody-table { border-collapse: separate; border-spacing: 0 10px; }
.sc-tabla .vs-table--tbody-table .tr-values td { background: #fff; padding: 19px 17px; vertical-align: middle; border-top: 1px solid var(--sc-borde); border-bottom: 1px solid var(--sc-borde); }
.sc-tabla .vs-table--tbody-table .tr-values td:first-child { border-left: 4px solid #28c76f; border-radius: 6px 0 0 6px; }
.sc-tabla .vs-table--tbody-table .tr-values td:last-child { border-right: 1px solid var(--sc-borde); border-radius: 0 6px 6px 0; }
.sc-tabla .sc-fila-inactiva td:first-child { border-left-color: #ea5455; }
.sc-tabla .sc-fila-inactiva td { background: #f8f9fb; }
.sc-tabla .vs-table--thead th { font-size: 12px; text-transform: uppercase; letter-spacing: .05em; color: var(--sc-muted); }
.sc-id { font-family: Consolas, monospace; font-weight: 700; color: var(--sc-muted); }
.sc-nombre { font-size: 15.5px; font-weight: 800; color: var(--sc-texto); margin-bottom: 4px; }
.sc-codigo { display: inline-block; padding: 2px 8px; font-family: Consolas, monospace; font-size: 12.5px; font-weight: 700; color: #0553b8; background: #e6f0fd; border-radius: 4px; }
.sc-base { display: inline-block; margin-left: 6px; padding: 2px 8px; font-size: 11.5px; font-weight: 800; text-transform: uppercase; letter-spacing: .04em; color: #0b5d75; background: #d9f3f7; border: 1px solid #9fd9e3; border-radius: 4px; }
.sc-desc { font-size: 14px; color: #475569; }
.sc-periodos { font-size: 14px; color: var(--sc-texto); }
.sc-estado { display: inline-block; padding: 4px 12px; font-size: 12.5px; font-weight: 800; border-radius: 4px; border: 1px solid; }
.sc-estado-ok { color: #0d5c2e; background: #d4f5e2; border-color: #8fdcae; }
.sc-estado-off { color: #8a1f1f; background: #fde2e2; border-color: #f0a3a3; }
.sc-acciones { display: flex; gap: 12px; align-items: center; }
.sc-ico { width: 38px; height: 38px; display: inline-flex; align-items: center; justify-content: center; font-size: 15px; background: #fff; border: 1px solid #cbd5e1; border-radius: 6px; cursor: pointer; color: #475569; }
.sc-ico:hover { background: #f1f5f9; }
.sc-ico-editar { color: #1e6fd9; border-color: #9cc3f2; }
.sc-ico-ok { color: #0d7a3c; border-color: #8fdcae; }
.sc-ico-aviso { color: #b45309; border-color: #f2c48a; }
.sc-ico-peligro { color: #c62828; border-color: #f0a3a3; }
.sc-popup .vs-popup { width: 560px !important; max-width: 96vw; border-radius: 12px; overflow: visible; }
.sc-popup .vs-popup--header { position: relative; min-height: 52px; padding-right: 60px; border-radius: 12px 12px 0 0; background: #046AE7; }
.sc-popup .vs-popup--title { width: 100%; }
.sc-popup .vs-popup--title h3 { color: #fff; font-weight: 800; font-size: 16px; }
.sc-popup .vs-popup--close { position: absolute !important; top: 50% !important; right: 14px !important; transform: translateY(-50%) !important; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; border-radius: 50%; background: #fff; color: #046AE7; box-shadow: 0 2px 8px rgba(0, 0, 0, .25); cursor: pointer; z-index: 5; }
.sc-popup .vs-popup--close:hover { background: #fde8e8; color: #d12e2e; transform: translateY(-50%) scale(1.08) !important; }
.sc-popup .vs-popup--content { padding: 18px 20px; border-radius: 0 0 12px 12px; background: #f7f7fb; }
.sc-form { padding: 6px 4px 4px; }
.sc-campo { margin-bottom: 16px; }
.sc-campo label { display: block; margin-bottom: 6px; font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: .04em; color: #475569; }
.sc-req { color: #ea5455; }
.sc-campo input, .sc-campo textarea { width: 100%; padding: 10px 12px; font-size: 15px; color: #1e293b; background: #fff; border: 1px solid #cbd5e1; border-radius: 6px; outline: none; }
.sc-campo input { height: 42px; }
.sc-campo input:focus, .sc-campo textarea:focus { border-color: #046AE7; box-shadow: 0 0 0 2px rgba(4, 106, 231, .15); }
.sc-campo input:disabled { background: #f1f5f9; color: #64748b; }
.sc-campo label small.sc-auto { display: inline; margin: 0 0 0 4px; font-size: 11.5px; font-weight: 600; text-transform: none; letter-spacing: 0; color: #64748b; }
.sc-campo small { display: block; margin-top: 4px; font-size: 12.5px; color: #64748b; }
.sc-opciones { display: flex; gap: 10px; }
.sc-opcion { padding: 9px 22px; font-size: 14px; font-weight: 700; color: #475569; background: #fff; border: 1px solid #cbd5e1; border-radius: 6px; cursor: pointer; }
.sc-opcion-on { color: #fff; background: #28c76f; border-color: #28c76f; }
.sc-opcion-off { background: #ea5455; border-color: #ea5455; }
.sc-botones { display: flex; gap: 14px; margin-top: 8px; }
.sc-btn { padding: 11px 24px; font-size: 14px; font-weight: 700; border-radius: 6px; cursor: pointer; border: 1px solid transparent; }
.sc-btn-guardar { color: #fff; background: #28c76f; }
.sc-btn-guardar:disabled { opacity: .55; cursor: not-allowed; }
.sc-btn-cancelar { color: #c62828; background: #fff; border-color: #f0a3a3; }
</style>
