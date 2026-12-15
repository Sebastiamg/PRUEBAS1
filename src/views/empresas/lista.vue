<template>
  <div class="em">
    <!-- Encabezado -->
    <div class="em-header">
      <div class="em-titulo">
        <div class="em-titulo-icono"><i class="fas fa-building"></i></div>
        <div>
          <h3>Empresas</h3>
          <span>Datos, integraciones y entorno de cada empresa del grupo</span>
        </div>
      </div>
      <button type="button" class="em-btn-nuevo" @click="ObjectSelect = ''; id = 0; setSave();">
        <i class="feather icon-plus"></i> Agregar empresa
      </button>
    </div>

    <!-- Resumen -->
    <div class="em-resumen">
      <div class="em-stat" style="--c:#046AE7;">
        <i class="fas fa-building"></i>
        <div><b>{{ listaEmpresas.length }}</b><span>Empresas</span></div>
      </div>
      <div class="em-stat" style="--c:#28c76f;">
        <i class="fas fa-check-circle"></i>
        <div><b>{{ totalActivas }}</b><span>Activas</span></div>
      </div>
      <div class="em-stat" style="--c:#11998e;">
        <i class="fa-solid fa-cloud"></i>
        <div><b>{{ totalProduccion }}</b><span>En producción</span></div>
      </div>
      <div class="em-stat" style="--c:#0b8fb3;">
        <i class="fas fa-file-invoice-dollar"></i>
        <div><b>{{ totalContifico }}</b><span>Con Contífico</span></div>
      </div>
    </div>

    <!-- Tabla -->
    <vs-table class="em-tabla" max-items="10" pagination search :data="listaEmpresas" no-data-text="No hay empresas registradas">
      <template slot="thead">
        <vs-th width="60">Id</vs-th>
        <vs-th width="300">Empresa</vs-th>
        <vs-th width="300">Contacto</vs-th>
        <vs-th width="260">Configuración</vs-th>
        <vs-th width="200">Estado</vs-th>
        <vs-th width="120">Acciones</vs-th>
      </template>
      <template slot-scope="{data}">
        <vs-tr :key="indextr" v-for="(tr, indextr) in data" :class="tr.estado == 1 ? 'em-fila-activa' : 'em-fila-inactiva'">
          <!-- Id -->
          <vs-td>
            <span class="em-id">#{{ tr.id }}</span>
          </vs-td>

          <!-- Empresa -->
          <vs-td>
            <div class="em-empresa">
              <div class="em-logo" :class="{ 'em-logo-click': tr.archivo }" @click="tr.archivo ? openDocument(tr) : null"
                   :title="tr.archivo ? 'Abrir logo' : 'Sin logo'">
                <img v-if="logoSrc(tr)" :src="logoSrc(tr)" alt="Logo" @error="$event.target.style.display = 'none'" />
                <span>{{ inicial(tr) }}</span>
              </div>
              <div class="em-empresa-datos">
                <div class="em-nombre">{{ tr.nombre }}</div>
                <div class="em-corta">{{ tr.descripcion_corta }}</div>
                <span class="em-tag" :class="tr.tipo == 1 ? 'em-tag-sucursal' : 'em-tag-matriz'">
                  <i class="fas" :class="tr.tipo == 1 ? 'fa-code-branch' : 'fa-landmark'"></i>
                  {{ tr.tipo == 1 ? 'Sucursal' : 'Matriz' }}
                </span>
                <span v-if="!tr.archivo" class="em-tag em-tag-alerta"><i class="fas fa-image"></i> Sin logo</span>
              </div>
            </div>
          </vs-td>

          <!-- Contacto -->
          <vs-td>
            <div class="em-meta">
              <div class="em-kv"><i class="fas fa-id-card"></i><span class="em-k">RUC</span><span class="em-v em-mono">{{ tr.ruc }}</span></div>
              <div class="em-kv"><i class="fas fa-user-tie"></i><span class="em-k">Representante</span><span class="em-v">{{ tr.representante || '-' }}</span></div>
              <div class="em-kv"><i class="fas fa-map-marker-alt"></i><span class="em-k">Dirección</span><span class="em-v">{{ tr.direccion || '-' }}</span></div>
              <div class="em-kv"><i class="fas fa-phone"></i><span class="em-k">Teléfono</span><span class="em-v">{{ tr.telefono || '-' }}</span></div>
              <div class="em-kv"><i class="fas fa-envelope"></i><span class="em-k">Email</span><span class="em-v">{{ tr.email || '-' }}</span></div>
            </div>
          </vs-td>

          <!-- Configuración -->
          <vs-td>
            <div class="em-meta">
              <div class="em-kv"><i class="fas fa-hashtag"></i><span class="em-k">Secuencial</span><span class="em-v">{{ tr.secuencial }}</span></div>
              <div class="em-kv"><i class="fas fa-percent"></i><span class="em-k">% Acta/Guías</span><span class="em-v">{{ tr.porcentaje_acta_guias != null ? tr.porcentaje_acta_guias + '%' : '-' }}</span></div>
              <div class="em-kv"><i class="fas fa-key"></i><span class="em-k">Token local</span><span class="em-v em-mono" :title="tr.token_local">{{ corto(tr.token_local) }}</span></div>
              <div class="em-kv"><i class="fas fa-key"></i><span class="em-k">Token prod.</span><span class="em-v em-mono" :title="tr.token_prod">{{ corto(tr.token_prod) }}</span></div>
            </div>
          </vs-td>

          <!-- Estado -->
          <vs-td>
            <div class="em-estados">
              <span class="em-estado" :style="{ '--c': tr.estado == 1 ? '#28c76f' : '#ea5455' }">
                <i class="fas" :class="tr.estado == 1 ? 'fa-check-circle' : 'fa-ban'"></i>
                {{ tr.estado == 1 ? 'Activa' : 'Inactiva' }}
              </span>
              <div class="em-perseo cursor-pointer" :class="tr.perseo_enviroment == 1 ? 'em-perseo-prod' : 'em-perseo-local'"
                   title="Editar entorno de Perseo" @click="ObjectSelect = tr; id = tr.id; setSave(tr);">
                <i :class="tr.perseo_enviroment == 1 ? 'fa-solid fa-cloud' : 'fa-solid fa-laptop-code'"></i>
                Perseo: {{ tr.perseo_enviroment == 1 ? 'Producción' : 'Local' }}
              </div>
              <span v-if="tr.contifico_api_key" class="em-pill em-pill-ok"><i class="fas fa-file-invoice-dollar"></i> Contífico configurado</span>
              <span v-else class="em-pill em-pill-off"><i class="fas fa-file-invoice-dollar"></i> Sin Contífico</span>
            </div>
          </vs-td>

          <!-- Acciones -->
          <vs-td :data="tr.secuencia">
            <div class="em-acciones">
              <button type="button" class="em-btn em-btn-editar" @click="ObjectSelect = tr; id = tr.id; setSave(tr);">
                <i class="fas fa-pen"></i> Editar
              </button>
            </div>
          </vs-td>
        </vs-tr>
      </template>
    </vs-table>

    <!-- Crear / editar empresa -->
    <vs-popup class="em-popup" classContent="popup-example" :title="id == 0 ? 'Guardar Empresa' : 'Editar Empresa'"
      :active.sync="popupEdit">
      <CrearEditarVue v-if="popupEdit" :ObjectSelect="ObjectSelect" :id="id" @f_creado="f_recarga"
        :data_conf="data_conf" />
    </vs-popup>

    <!-- Modal para cambiar Entorno de Perseo por Empresa -->
    <vs-popup class="em-popup em-popup-chico" title="Cambiar Entorno de Perseo" :active.sync="popupPerseoEmpresa">
      <div class="perseo-empresa-config" v-if="selectedEmpresaPerseo">
        <div class="empresa-header mb-4">
          <h4 class="text-center font-semibold">{{ selectedEmpresaPerseo.nombre }}</h4>
          <p class="text-center text-muted">{{ selectedEmpresaPerseo.ruc }}</p>
        </div>

        <div class="config-options mb-6">
          <div class="env-option-card mb-3" :class="{'active': perseoEnviromentEmpresa == 0}" @click="perseoEnviromentEmpresa = 0">
            <vs-radio v-model="perseoEnviromentEmpresa" vs-name="radiosPerseoEmpresa" :vs-value="0">
              <div class="flex items-center">
                <i class="fa-solid fa-laptop-code mr-3" style="font-size: 24px; color: #046AE7;"></i>
                <div>
                  <span class="font-semibold">Local</span>
                  <p class="text-muted text-sm">Entorno de desarrollo</p>
                </div>
              </div>
            </vs-radio>
          </div>
          <div class="env-option-card" :class="{'active': perseoEnviromentEmpresa == 1}" @click="perseoEnviromentEmpresa = 1">
            <vs-radio v-model="perseoEnviromentEmpresa" vs-name="radiosPerseoEmpresa" :vs-value="1">
              <div class="flex items-center">
                <i class="fa-solid fa-cloud mr-3" style="font-size: 24px; color: #28c76f;"></i>
                <div>
                  <span class="font-semibold">Producción</span>
                  <p class="text-muted text-sm">Entorno en vivo</p>
                </div>
              </div>
            </vs-radio>
          </div>
        </div>

        <div class="flex" style="justify-content: center;">
          <vs-button class="mr-3" color="primary" type="gradient" @click="savePerseoEmpresa()">
            <i class="fa-solid fa-save mr-1"></i> Guardar
          </vs-button>
          <vs-button color="danger" type="flat" @click="popupPerseoEmpresa = false">
            Cancelar
          </vs-button>
        </div>
      </div>
    </vs-popup>

    <!-- Modal para mostrar Base64 e Imagen -->
    <div class="demo-alignment">
      <vs-popup class="em-popup" title="Imagen y Base64" :active.sync="base64Modal">
        <div v-if="selectedEmpresa">
          <!-- Información de la empresa -->
          <div class="empresa-info mb-4">
            <h4 class="empresa-title">{{ selectedEmpresa.nombre }}</h4>
            <p class="empresa-subtitle">{{ selectedEmpresa.ruc }}</p>
          </div>

          <!-- Mostrar imagen si existe -->
          <div v-if="selectedEmpresa.img_base64 && !imageError" class="imagen-container mb-4">
            <div class="imagen-preview">
              <img :src="selectedEmpresa.img_base64" alt="Logo empresa" @error="imageError = true" />
            </div>
          </div>

          <!-- Error de imagen -->
          <div v-if="imageError" class="error-container mb-4">
            <vs-chip color="danger" icon-pack="feather" icon="icon-alert-triangle">
              Error al cargar la imagen. El formato base64 puede no ser válido.
            </vs-chip>
          </div>
          <!-- Código Base64 -->
          <div class="base64-container">
            <div class="base64-header">
              <h5 class="base64-title">Código Base64:</h5>
              <vs-button size="small" color="primary" type="flat" @click="copyToClipboard(selectedEmpresa.img_base64)">
                <i class="feather icon-copy"></i> Copiar
              </vs-button>
            </div>
            <div class="base64-content">
              <vs-textarea label="Código Base64 completo" :value="selectedEmpresa.img_base64" readonly rows="12" />
            </div>
          </div>
        </div>
      </vs-popup>
    </div>
  </div>
</template>

<script>
const CrearEditarVue = () => import('./crear-editar.vue')
export default {
  components: {
    CrearEditarVue
  },
  data() {
    return {
      id: 0,
      listaEmpresas: [],
      popupEdit: false,
      popupPerseoEmpresa: false,
      selectedEmpresaPerseo: null,
      perseoEnviromentEmpresa: 0,
      base64Modal: false,
      selectedEmpresa: null,
      imageError: false,
      data_conf: {
        titulo_modal: '',
        color_boton: '',
      },
      ObjectSelect: ''
    };
  },
  computed: {
    totalActivas() {
      return this.listaEmpresas.filter(e => e.estado == 1).length;
    },
    totalProduccion() {
      return this.listaEmpresas.filter(e => e.perseo_enviroment == 1).length;
    },
    totalContifico() {
      return this.listaEmpresas.filter(e => e.contifico_api_key).length;
    }
  },
  created() { },
  mounted() {
    let me = this;
    me.getEmpresas();
  },
  methods: {
    // Logo de la lista: usa el base64 guardado; si no hay, la ruta del archivo
    logoSrc(tr) {
      if (tr.img_base64 && String(tr.img_base64).indexOf('data:') === 0) return tr.img_base64;
      if (tr.url && String(tr.archivo || '').substr(-3).toLowerCase() !== 'pdf') {
        return this.$data_url + 'archivos/facturacion/empresa/' + tr.url;
      }
      return '';
    },
    inicial(tr) {
      return (tr.nombre || '?').trim().charAt(0).toUpperCase();
    },
    // Los tokens se muestran abreviados; el valor completo queda en el tooltip
    corto(valor) {
      if (!valor) return '-';
      return valor.length > 14 ? valor.substring(0, 14) + '…' : valor;
    },
    openDocument(tr) {
      let me = this;
      let ruta = me.$data_url + 'archivos/facturacion/empresa/' + tr.url
      window.open(ruta, '_blank')
    },
    setSave(dato) {
      let me = this;
      me.data_conf = {
        titulo_modal: '',
        color_boton: '',
      }
      if (dato != null) {
        me.data_conf = {
          titulo_modal: "Editar empresa",
          color_boton: "orange",
          tipo: 0, //edita
        }

      } else {
        me.data_conf = {
          titulo_modal: "Agregar empresa",
          color_boton: "success",
          tipo: 1, //nuevo registro
        }
      }
      me.popupEdit = true;
    },
    getEmpresas() {
      let me = this;
      me.listaEmpresas = []
      me.$vs.loading();
      this.$http.get(this.$server_url + 'empresa')
        .then(res => {
          // console.log(res.data)
          me.listaEmpresas = res.data;
          me.$vs.loading.close();
        })
        .catch(err => {
          console.log(err)
          me.$vs.loading.close();
        })
    },
    f_recarga(e) {
      let me = this;
      console.log(e)
      me.popupEdit = false;
      if (e == 1) {
        me.getEmpresas();
      }
    },
    truncateBase64(base64String) {
      if (!base64String) return '';
      if (base64String.length <= 50) return base64String;
      return base64String.substring(0, 50) + '...';
    },
    openBase64Modal(empresa) {
      let me = this;
      me.selectedEmpresa = empresa;
      me.imageError = false;
      me.base64Modal = true;
    },
    copyToClipboard(text) {
      let me = this;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(() => {
          me.$vs.notify({
            title: 'Copiado',
            text: 'Base64 copiado al portapapeles',
            color: 'success'
          });
        }).catch(() => {
          me.$vs.notify({
            title: 'Error',
            text: 'No se pudo copiar al portapapeles',
            color: 'danger'
          });
        });
      } else {
        // Fallback para navegadores más antiguos
        const textArea = document.createElement('textarea');
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.select();
        try {
          document.execCommand('copy');
          me.$vs.notify({
            title: 'Copiado',
            text: 'Base64 copiado al portapapeles',
            color: 'success'
          });
        } catch (err) {
          me.$vs.notify({
            title: 'Error',
            text: 'No se pudo copiar al portapapeles',
            color: 'danger'
          });
        }
        document.body.removeChild(textArea);
      }
    },
    openPerseoConfigForEmpresa(empresa) {
      let me = this;
      me.selectedEmpresaPerseo = empresa;
      me.perseoEnviromentEmpresa = empresa.perseo_enviroment || 0;
      me.popupPerseoEmpresa = true;
    },
    savePerseoEmpresa() {
      let me = this;
      me.$vs.loading();
      me.$http.post(me.$server_url + 'empresa/updatePerseoEnviroment', {
        id: me.selectedEmpresaPerseo.id,
        perseo_enviroment: me.perseoEnviromentEmpresa
      })
        .then(res => {
          me.$vs.loading.close();
          if (res.data.status == "1" || res.data.success) {
            me.$vs.notify({
              title: 'Éxito',
              text: 'Entorno de Perseo actualizado correctamente',
              color: 'success',
              iconPack: 'feather',
              icon: 'icon-check'
            });
            me.selectedEmpresaPerseo.perseo_enviroment = me.perseoEnviromentEmpresa;
            me.popupPerseoEmpresa = false;
          } else {
            me.$vs.notify({
              title: 'Error',
              text: res.data.message || 'No se pudo actualizar',
              color: 'warning',
              iconPack: 'feather',
              icon: 'icon-alert-circle'
            });
          }
        })
        .catch(err => {
          console.log(err);
          me.$vs.loading.close();
          me.$vs.notify({
            title: 'Error',
            text: 'Error al actualizar el entorno de Perseo',
            color: 'danger',
            iconPack: 'feather',
            icon: 'icon-alert-circle'
          });
        });
    },
  }
};
</script>

<style scoped>
/* ============================================================
   Empresas: lista (mismo patron visual que Movimientos, Pre-facturas y el modal Contifico)
   ============================================================ */
.em {
  --em-primario: #046AE7;
  --em-primario-suave: #e6f0fd;
  --em-borde: #e8eaf1;
  --em-texto: #2c3e50;
  --em-muted: #8a91a5;
  margin-top: 16px;
}

/* Encabezado */
.em-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 14px;
  margin-bottom: 16px;
  padding: 16px 20px;
  background: #eef5fe;
  border: 1px solid #c3dafb;
  border-left: 4px solid var(--em-primario);
  border-radius: 14px;
  box-shadow: 0 4px 18px rgba(34, 41, 47, .06);
}
.em-titulo { display: flex; align-items: center; gap: 14px; }
.em-titulo-icono {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  color: #fff;
  background: var(--em-primario);
  box-shadow: 0 6px 14px rgba(4, 106, 231, .3);
}
.em-titulo h3 { margin: 0; font-size: 17px; font-weight: 800; color: var(--em-texto); }
.em-titulo span { font-size: 12px; color: var(--em-muted); }
.em-btn-nuevo {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 11px 20px;
  border: none;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 700;
  color: #fff;
  cursor: pointer;
  background: #28c76f;
  box-shadow: 0 6px 16px rgba(40, 199, 111, .3);
  transition: transform .1s, box-shadow .15s;
}
.em-btn-nuevo:hover { transform: translateY(-1px); box-shadow: 0 8px 18px rgba(40, 199, 111, .38); }

/* Resumen */
.em-resumen {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 12px;
  margin-bottom: 8px;
}
.em-stat {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: #fff;
  border: 1px solid var(--em-borde);
  border-radius: 14px;
  box-shadow: 0 4px 18px rgba(34, 41, 47, .06);
}
.em-stat > i {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  color: var(--c);
  background: #f5f6fa;
  border: 1px solid var(--c);
}
.em-stat b { display: block; font-size: 20px; line-height: 1.1; color: var(--em-texto); }
.em-stat span { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; color: var(--em-muted); }

/* Tabla: filas tipo tarjeta */
.em-tabla >>> .vs-table--tbody-table {
  border-collapse: separate;
  border-spacing: 0 12px;
}
.em-tabla >>> .vs-table--thead th,
.em-tabla >>> .vs-table--thead .vs-table--thead-th {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: .06em;
  color: var(--em-muted);
}
.em-tabla >>> .vs-table--tbody-table tbody tr {
  box-shadow: none;
  background: transparent;
}
.em-tabla >>> .vs-table--tbody-table tbody tr td {
  background: #ffffff;
  border-top: 1px solid var(--em-borde);
  border-bottom: 1px solid var(--em-borde);
  padding: 14px 12px;
  vertical-align: top;
}
.em-tabla >>> .vs-table--tbody-table tbody tr td:first-child {
  border-left: 4px solid #046AE7;
  border-top-left-radius: 12px;
  border-bottom-left-radius: 12px;
}
.em-tabla >>> .vs-table--tbody-table tbody tr td:last-child {
  border-right: 1px solid var(--em-borde);
  border-top-right-radius: 12px;
  border-bottom-right-radius: 12px;
}
.em-tabla >>> .vs-table--tbody-table tbody tr:hover td { background: #f6f9fe; }
.em-tabla >>> tr.em-fila-activa td:first-child { border-left-color: #28c76f; }
.em-tabla >>> tr.em-fila-inactiva td:first-child { border-left-color: #ea5455; }
.em-tabla >>> tr.em-fila-inactiva td { opacity: .78; }

/* Id */
.em-id {
  font-family: Consolas, Menlo, monospace;
  font-size: 13px;
  font-weight: 800;
  color: var(--em-primario);
}

/* Empresa */
.em-empresa { display: flex; align-items: flex-start; gap: 12px; }
.em-logo {
  position: relative;
  flex: 0 0 56px;
  width: 56px;
  height: 56px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  font-size: 22px;
  font-weight: 800;
  color: var(--em-primario);
  background: var(--em-primario-suave);
  border: 1px solid #c3dafb;
}
.em-logo img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  padding: 4px;
  object-fit: contain;
  background: #fff;
}
.em-logo-click { cursor: pointer; transition: transform .1s, box-shadow .15s; }
.em-logo-click:hover { transform: translateY(-1px); box-shadow: 0 4px 10px rgba(34, 41, 47, .16); }
.em-empresa-datos { min-width: 0; }
.em-nombre { font-size: 14px; font-weight: 800; color: var(--em-texto); line-height: 1.25; }
.em-corta { margin: 2px 0 6px; font-size: 12px; color: var(--em-muted); }
.em-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin: 0 4px 4px 0;
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 700;
}
.em-tag-matriz { color: var(--em-primario); background: var(--em-primario-suave); }
.em-tag-sucursal { color: #d97706; background: #fff4e5; }
.em-tag-alerta { color: #d12e2e; background: #fde8e8; }

/* Lista clave / valor */
.em-meta { display: flex; flex-direction: column; gap: 5px; }
.em-kv { display: flex; align-items: baseline; gap: 6px; font-size: 12px; line-height: 1.35; }
.em-kv i { width: 14px; text-align: center; color: #a3a9bd; font-size: 11px; }
.em-k {
  font-size: 10.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: .04em;
  color: var(--em-muted);
  white-space: nowrap;
}
.em-v { color: var(--em-texto); font-weight: 500; word-break: break-word; }
.em-mono { font-family: Consolas, Menlo, monospace; font-size: 11.5px; }

/* Estado */
.em-estados { display: flex; flex-direction: column; align-items: flex-start; gap: 7px; }
.em-estado {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 700;
  color: var(--c);
  background: #fff;
  border: 1px solid var(--c);
}
.em-perseo {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  color: #fff;
  transition: transform .1s, box-shadow .15s;
}
.em-perseo:hover { transform: translateY(-1px); box-shadow: 0 4px 12px rgba(34, 41, 47, .18); }
.em-perseo-local { background: #046AE7; }
.em-perseo-prod { background: #28c76f; }
.em-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 700;
  line-height: 1.4;
}
.em-pill-ok { color: #fff; background: #00cfe8; }
.em-pill-off { color: #6b7280; background: #f3f4f8; }

/* Acciones */
.em-acciones { display: flex; flex-direction: column; gap: 7px; min-width: 100px; }
.em-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  padding: 8px 12px;
  border: 1px solid transparent;
  border-radius: 9px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: transform .1s, box-shadow .15s, background .15s;
}
.em-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 10px rgba(34, 41, 47, .14); }
.em-btn:active { transform: translateY(0); }
.em-btn-editar { background: #fff4e5; color: #d97706; border-color: #fadcb0; }

@media (max-width: 768px) {
  .em-header { padding: 14px; }
  .em-btn-nuevo { width: 100%; justify-content: center; }
}

/* ---- Modales auxiliares (Imagen y Base64, Entorno de Perseo) ---- */
.empresa-info {
  text-align: center;
  border-bottom: 1px solid #e5e7eb;
  padding-bottom: 16px;
}

.empresa-title {
  font-size: 1.25rem;
  font-weight: 700;
  color: #111827;
  margin: 0 0 8px 0;
}

.empresa-subtitle {
  font-size: 0.9rem;
  color: #6b7280;
  margin: 0;
  font-weight: 500;
}

.imagen-container {
  display: flex;
  justify-content: center;
  align-items: center;
}

.imagen-preview {
  border: 2px solid #e5e7eb;
  border-radius: 12px;
  padding: 8px;
  background-color: #f9fafb;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05);
  max-width: 300px;
  width: 100%;
}

.imagen-preview img {
  max-width: 100%;
  max-height: 150px;
  width: auto;
  height: auto;
  border-radius: 8px;
  display: block;
  margin: 0 auto;
}

.error-container {
  text-align: center;
  padding: 16px;
  background-color: #fef2f2;
  border-radius: 8px;
  border: 1px solid #fecaca;
}

.base64-container {
  border: 1px solid #d1d5db;
  border-radius: 12px;
  padding: 16px;
  background-color: #f9fafb;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05);
}

.base64-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.base64-title {
  font-size: 1rem;
  font-weight: 600;
  color: #1f2937;
  margin: 0;
}

.mb-4 {
  margin-bottom: 1rem;
}

.text-muted {
  color: #6b7280;
  font-style: italic;
}

.config-options {
  padding: 20px;
  background-color: #f9fafb;
  border-radius: 8px;
}

.mb-3 {
  margin-bottom: 0.75rem;
}

.mb-6 {
  margin-bottom: 1.5rem;
}

.font-semibold {
  font-weight: 600;
}

.perseo-empresa-config {
  padding: 16px;
  min-width: 350px;
}

.empresa-header {
  padding-bottom: 16px;
  border-bottom: 1px solid #e5e7eb;
}

.env-option-card {
  padding: 16px;
  border: 2px solid #e5e7eb;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.env-option-card:hover {
  border-color: #046AE7;
  background: rgba(4, 106, 231, 0.05);
}

.env-option-card.active {
  border-color: #046AE7;
  background: rgba(4, 106, 231, 0.1);
  box-shadow: 0 4px 12px rgba(4, 106, 231, 0.2);
}

.text-sm {
  font-size: 12px;
}

.cursor-pointer {
  cursor: pointer;
}
</style>

<style>
/* Popups de Empresas (el popup de Vuesax se mueve al body, por eso el estilo no es scoped) */
.em-popup .vs-popup {
  width: 900px;
  max-width: 96vw;
  border-radius: 16px;
  overflow: visible;
}
.em-popup.em-popup-chico .vs-popup { width: 460px; }
.em-popup .vs-popup--header {
  position: relative;
  min-height: 52px;
  padding-right: 60px;
  border-radius: 16px 16px 0 0;
  background: #046AE7;
}
.em-popup .vs-popup--title { width: 100%; }
.em-popup .vs-popup--title h3 {
  color: #fff;
  font-weight: 800;
  font-size: 16px;
}
/* Boton cerrar: dentro de la cabecera, centrado y siempre visible */
.em-popup .vs-popup--close {
  position: absolute !important;
  top: 50% !important;
  right: 14px !important;
  transform: translateY(-50%) !important;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #fff;
  color: #046AE7;
  box-shadow: 0 2px 8px rgba(0, 0, 0, .25);
  cursor: pointer;
  z-index: 5;
  transition: background .15s, transform .15s;
}
.em-popup .vs-popup--close:hover {
  background: #fde8e8;
  color: #d12e2e;
  transform: translateY(-50%) scale(1.08) !important;
}
.em-popup .vs-popup--content {
  max-height: 78vh;
  padding: 18px 20px;
  border-radius: 0 0 16px 16px;
  background: #f7f7fb;
}
</style>
