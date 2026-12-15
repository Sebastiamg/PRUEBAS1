<template>
  <div class="analytics-container">
    <!-- Header -->
    <div class="analytics-header">
      <div class="header-izq">
        <button @click="$emit('volver')" class="btn-volver">
          <Icon name="arrow-left" /> Volver
        </button>
        <div v-if="capacitacion" class="header-titulo">
          <h2>{{ capacitacion.tema }}</h2>
          <p>{{ sinCalificacion ? 'Estadísticas · respuestas recogidas (sin calificación)' : 'Estadísticas de la evaluación' }}</p>
        </div>
      </div>
      <vs-button
        v-if="estadisticas"
        color="primary"
        icon-pack="feather"
        icon="icon-download"
        :disabled="generandoPdf"
        @click="descargarPdf"
      >{{ generandoPdf ? 'Generando PDF...' : 'Descargar PDF' }}</vs-button>
    </div>

    <!-- Loading -->
    <div v-if="cargando" class="loading-container">
      <div class="spinner"></div>
      <p>Cargando estadísticas...</p>
    </div>

    <!-- Contenido -->
    <div v-else-if="estadisticas" class="analytics-content">
      <!-- Métricas Generales -->
      <div class="metricas-grid">
        <div v-for="k in kpis" :key="k.label" class="metrica-card">
          <div class="metrica-icono" :style="{ background: k.fondo, color: k.color }">
            <Icon :name="k.icono" />
          </div>
          <div class="metrica-info">
            <span class="metrica-valor">{{ k.valor }}</span>
            <span class="metrica-label">{{ k.label }}</span>
          </div>
        </div>
      </div>

      <!-- Tabla de Usuarios -->
      <div class="seccion">
        <div class="seccion-header">
          <h3><Icon name="users" /> Detalle de colaboradores <span class="contador">{{ usuariosFiltrados.length }}</span></h3>
          <div v-if="detalle.length" class="buscador">
            <Icon name="search" />
            <input v-model="busqueda" type="text" placeholder="Buscar por nombre o cédula" />
          </div>
        </div>
        <div class="tabla-wrapper">
          <table class="tabla-usuarios">
            <thead>
              <tr>
                <th>Colaborador</th>
                <th>Cédula</th>
                <th class="text-center">Intento</th>
                <th v-if="!sinCalificacion" class="text-center">Puntaje</th>
                <th class="text-center">Estado</th>
                <th class="text-center">Certificado</th>
                <th>Fecha</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(usuario, index) in usuariosFiltrados" :key="index">
                <td class="col-nombre">{{ usuario.nombres }} {{ usuario.apellidos }}</td>
                <td>{{ usuario.cedula }}</td>
                <td class="text-center">{{ usuario.numero_intento }}</td>
                <td v-if="!sinCalificacion" class="text-center">
                  <span class="badge" :class="usuario.aprobado ? 'badge-ok' : 'badge-mal'">{{ usuario.puntaje_obtenido }}%</span>
                </td>
                <td class="text-center">
                  <span class="badge" :class="usuario.aprobado ? 'badge-ok' : 'badge-mal'">
                    {{ sinCalificacion ? 'Completada' : (usuario.aprobado ? 'Aprobado' : 'Reprobado') }}
                  </span>
                </td>
                <td class="text-center">
                  <span v-if="usuario.certificado_codigo" class="certificado-codigo">{{ usuario.certificado_codigo }}</span>
                  <span v-else class="text-muted">—</span>
                </td>
                <td class="text-nowrap">{{ formatearFecha(usuario.tiempo_fin) }}</td>
              </tr>
              <tr v-if="!usuariosFiltrados.length">
                <td :colspan="sinCalificacion ? 6 : 7" class="tabla-vacia">
                  {{ detalle.length ? 'Ningún colaborador coincide con la búsqueda.' : 'Aún ningún colaborador ha completado esta capacitación.' }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Estadísticas por Pregunta -->
      <div class="seccion" v-if="preguntas.length">
        <div class="seccion-header">
          <h3><Icon name="question" /> Estadísticas por pregunta <span class="contador">{{ preguntas.length }}</span></h3>
        </div>
        <div class="preguntas-grid">
          <div v-for="(pregunta, index) in preguntas" :key="index" class="pregunta-card" :class="{ 'pregunta-card--abierta': pregunta.tipo === 'abierta' }">
            <div class="pregunta-header">
              <span class="pregunta-numero">Pregunta {{ index + 1 }}</span>
              <span class="badge-tipo">{{ formatearTipo(pregunta.tipo) }}</span>
            </div>
            <p class="pregunta-texto">{{ pregunta.enunciado }}</p>

            <!-- Abierta: lo que escribió cada colaborador -->
            <div v-if="pregunta.tipo === 'abierta'" class="abiertas">
              <p class="abiertas-total">{{ (pregunta.respuestas_abiertas || []).length }} respuesta(s)</p>
              <div v-for="(r, i) in (pregunta.respuestas_abiertas || [])" :key="'ab' + i" class="abierta-item">
                <div class="abierta-autor">
                  {{ r.nombres }} {{ r.apellidos }}
                  <span v-if="r.numero_intento > 1" class="abierta-intento">· intento {{ r.numero_intento }}</span>
                </div>
                <p class="abierta-texto">{{ r.respuesta_texto }}</p>
              </div>
              <p v-if="!(pregunta.respuestas_abiertas || []).length" class="abiertas-vacio">Aún nadie ha respondido.</p>
            </div>

            <template v-else>
              <div class="pregunta-stats">
                <span class="stat-chip">Respondidas <strong>{{ pregunta.estadisticas.total_respuestas }}</strong></span>
                <template v-if="!sinCalificacion">
                  <span class="stat-chip ok">Correctas <strong>{{ pregunta.estadisticas.correctas }}</strong></span>
                  <span class="stat-chip mal">Incorrectas <strong>{{ pregunta.estadisticas.incorrectas }}</strong></span>
                  <span class="stat-chip acierto">Acierto <strong>{{ pregunta.estadisticas.porcentaje_acierto }}%</strong></span>
                </template>
              </div>

              <!-- Cuántos eligieron cada opción -->
              <div v-if="(pregunta.estadisticas.opciones || []).length" class="opciones-elegidas">
                <div v-for="op in pregunta.estadisticas.opciones" :key="'op' + op.id" class="opcion-elegida">
                  <div class="opcion-elegida-texto">
                    <span>
                      {{ op.texto }}
                      <span v-if="op.es_correcta && !sinCalificacion" class="opcion-correcta"><Icon name="check" /> correcta</span>
                    </span>
                    <span class="opcion-elegida-num">{{ op.veces }} · {{ op.porcentaje }}%</span>
                  </div>
                  <div class="opcion-elegida-barra">
                    <div
                      class="opcion-elegida-relleno"
                      :class="{ correcta: op.es_correcta && !sinCalificacion }"
                      :style="{ width: op.porcentaje + '%' }"
                    ></div>
                  </div>
                </div>
                <p v-if="pregunta.tipo === 'multiple'" class="opciones-nota">En selección múltiple cada persona puede marcar varias opciones.</p>
              </div>
            </template>
          </div>
        </div>
      </div>
    </div>

    <!-- Error -->
    <div v-else class="error-container">
      <Icon name="warning" />
      <p>Error al cargar las estadísticas</p>
      <vs-button color="primary" type="border" @click="cargarEstadisticas">Reintentar</vs-button>
    </div>
  </div>
</template>

<script>
import Icon from '../components/Icon.vue';
import pdfMake from 'pdfmake/build/pdfmake';
import * as pdfFonts from 'pdfmake/build/vfs_fonts';

if (pdfFonts && pdfFonts.pdfMake && pdfFonts.pdfMake.vfs) {
  pdfMake.vfs = pdfFonts.pdfMake.vfs;
} else if (pdfFonts && pdfFonts.default && pdfFonts.default.pdfMake) {
  pdfMake.vfs = pdfFonts.default.pdfMake.vfs;
}

const AZUL = '#2563eb';
const GRIS = '#64748b';

export default {
  name: 'AnalyticsCapacitacion',
  components: {
    Icon
  },
  props: {
    capacitacionId: {
      type: Number,
      required: true
    }
  },
  data() {
    return {
      cargando: false,
      generandoPdf: false,
      estadisticas: null,
      capacitacion: null,
      busqueda: ''
    };
  },
  computed: {
    // Capacitación sin calificación: no hay correctas/incorrectas ni puntaje
    sinCalificacion() {
      return !!(this.capacitacion && this.capacitacion.sin_calificacion);
    },
    generales() {
      return (this.estadisticas && this.estadisticas.estadisticas_generales) || {};
    },
    detalle() {
      return (this.estadisticas && this.estadisticas.detalle_usuarios) || [];
    },
    preguntas() {
      return (this.estadisticas && this.estadisticas.estadisticas_preguntas) || [];
    },
    usuariosFiltrados() {
      const q = this.busqueda.trim().toLowerCase();
      if (!q) return this.detalle;
      return this.detalle.filter(u =>
        `${u.nombres} ${u.apellidos} ${u.cedula}`.toLowerCase().includes(q)
      );
    },
    kpis() {
      const g = this.generales;
      if (this.sinCalificacion) {
        return [
          { label: 'Colaboradores', valor: g.total_usuarios || 0, icono: 'users', color: '#2563eb', fondo: 'rgba(37, 99, 235, 0.1)' },
          { label: 'Respuestas completadas', valor: this.detalle.length, icono: 'check-circle', color: '#059669', fondo: 'rgba(5, 150, 105, 0.1)' },
          { label: 'Preguntas', valor: this.preguntas.length, icono: 'question', color: '#7c3aed', fondo: 'rgba(124, 58, 237, 0.1)' },
          { label: 'Certificados emitidos', valor: this.detalle.filter(u => u.certificado_codigo).length, icono: 'award', color: '#d97706', fondo: 'rgba(217, 119, 6, 0.1)' }
        ];
      }
      return [
        { label: 'Colaboradores', valor: g.total_usuarios || 0, icono: 'users', color: '#2563eb', fondo: 'rgba(37, 99, 235, 0.1)' },
        { label: 'Aprobados', valor: g.usuarios_aprobados || 0, icono: 'check-circle', color: '#059669', fondo: 'rgba(5, 150, 105, 0.1)' },
        { label: 'Reprobados', valor: g.usuarios_reprobados || 0, icono: 'close', color: '#dc2626', fondo: 'rgba(220, 38, 38, 0.1)' },
        { label: 'Tasa de aprobación', valor: (g.tasa_aprobacion || 0) + '%', icono: 'award', color: '#7c3aed', fondo: 'rgba(124, 58, 237, 0.1)' },
        { label: 'Puntaje promedio', valor: (g.puntaje_promedio || 0) + '%', icono: 'chart', color: '#d97706', fondo: 'rgba(217, 119, 6, 0.1)' }
      ];
    }
  },
  mounted() {
    this.cargarEstadisticas();
  },
  methods: {
    async cargarEstadisticas() {
      this.cargando = true;
      try {
        const response = await this.$http.get(
          `${this.$server_url}capacitaciones_prolipa/admin/capacitaciones/${this.capacitacionId}/analytics`
        );

        if (response.data.success) {
          this.estadisticas = response.data.data;
          this.capacitacion = response.data.data.capacitacion;
        } else {
          this.$emit('show-toast', { mensaje: 'Error al cargar estadísticas', tipo: 'error' });
        }
      } catch (error) {
        this.$emit('show-toast', { mensaje: 'Error al cargar estadísticas', tipo: 'error' });
      } finally {
        this.cargando = false;
      }
    },

    formatearFecha(fecha) {
      if (!fecha) return '—';
      const date = new Date(fecha);
      return date.toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    },

    formatearTipo(tipo) {
      const tipos = {
        'simple': 'Opción única',
        'multiple': 'Opción múltiple',
        'vf': 'Verdadero/Falso',
        'abierta': 'Respuesta abierta'
      };
      return tipos[tipo] || tipo;
    },

    // ------------------------------------------------------------------ PDF
    barraPdf(porcentaje, correcta) {
      const ancho = 160;
      const lleno = Math.max(0.5, (ancho * Math.min(100, Number(porcentaje) || 0)) / 100);
      return {
        canvas: [
          { type: 'rect', x: 0, y: 2, w: ancho, h: 7, r: 3, color: '#e2e8f0' },
          { type: 'rect', x: 0, y: 2, w: lleno, h: 7, r: 3, color: correcta ? '#10b981' : '#3b82f6' }
        ]
      };
    },

    contenidoPdf() {
      const sinCal = this.sinCalificacion;
      const contenido = [];

      contenido.push({ text: 'ESTADÍSTICAS DE CAPACITACIÓN', style: 'kicker' });
      contenido.push({ text: this.capacitacion.tema, style: 'title' });
      contenido.push({
        text: `${sinCal ? 'Respuestas recogidas (sin calificación)' : 'Resultados de la evaluación'} · Generado el ${this.formatearFecha(new Date())}`,
        style: 'subtitle'
      });
      contenido.push({ canvas: [{ type: 'line', x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 1.5, lineColor: AZUL }], margin: [0, 6, 0, 14] });

      // Indicadores
      contenido.push({
        table: {
          widths: this.kpis.map(() => '*'),
          body: [this.kpis.map(k => ({
            stack: [
              { text: String(k.valor), fontSize: 18, bold: true, color: k.color },
              { text: k.label, fontSize: 8, color: GRIS, margin: [0, 2, 0, 0] }
            ],
            fillColor: '#f8fafc',
            margin: [8, 8, 8, 8]
          }))]
        },
        layout: {
          hLineColor: () => '#e2e8f0',
          vLineColor: () => '#e2e8f0',
          hLineWidth: () => 0.8,
          vLineWidth: () => 0.8
        },
        margin: [0, 0, 0, 18]
      });

      // Detalle de colaboradores
      contenido.push({ text: `Detalle de colaboradores (${this.detalle.length})`, style: 'sectionTitle' });
      if (this.detalle.length) {
        const header = ['#', 'Colaborador', 'Cédula', 'Intento']
          .concat(sinCal ? [] : ['Puntaje'])
          .concat(['Estado', 'Certificado', 'Fecha'])
          .map(t => ({ text: t, style: 'tableHeader' }));
        const filas = this.detalle.map((u, i) => [
          String(i + 1),
          `${u.nombres} ${u.apellidos}`,
          u.cedula || '—',
          { text: String(u.numero_intento), alignment: 'center' }
        ]
          .concat(sinCal ? [] : [{ text: `${u.puntaje_obtenido}%`, alignment: 'center', color: u.aprobado ? '#059669' : '#dc2626', bold: true }])
          .concat([
            { text: sinCal ? 'Completada' : (u.aprobado ? 'Aprobado' : 'Reprobado'), color: u.aprobado ? '#059669' : '#dc2626' },
            u.certificado_codigo || '—',
            this.formatearFecha(u.tiempo_fin)
          ]));
        contenido.push({
          table: {
            headerRows: 1,
            widths: sinCal ? [16, '*', 62, 34, 56, 70, 78] : [16, '*', 58, 32, 40, 50, 64, 74],
            body: [header].concat(filas)
          },
          layout: {
            fillColor: (row) => (row === 0 ? AZUL : (row % 2 === 0 ? '#f8fafc' : null)),
            hLineColor: () => '#e2e8f0',
            vLineWidth: () => 0,
            hLineWidth: () => 0.5,
            paddingTop: () => 4,
            paddingBottom: () => 4
          },
          style: 'tableCell',
          margin: [0, 0, 0, 18]
        });
      } else {
        contenido.push({ text: 'Aún ningún colaborador ha completado esta capacitación.', color: GRIS, italics: true, fontSize: 10, margin: [0, 0, 0, 18] });
      }

      // Por pregunta
      if (this.preguntas.length) {
        contenido.push({ text: 'Estadísticas por pregunta', style: 'sectionTitle' });
      }
      this.preguntas.forEach((p, idx) => {
        const bloque = [
          {
            columns: [
              { text: `Pregunta ${idx + 1}`, bold: true, color: AZUL, fontSize: 10 },
              { text: this.formatearTipo(p.tipo), alignment: 'right', color: '#7c3aed', fontSize: 8 }
            ]
          },
          { text: p.enunciado, fontSize: 10.5, color: '#1e293b', margin: [0, 3, 0, 6] }
        ];

        if (p.tipo === 'abierta') {
          const resp = p.respuestas_abiertas || [];
          bloque.push({ text: `${resp.length} respuesta(s)`, fontSize: 8, color: GRIS, margin: [0, 0, 0, 4] });
          resp.forEach(r => {
            bloque.push({
              stack: [
                { text: `${r.nombres || ''} ${r.apellidos || ''}`.trim(), bold: true, fontSize: 8.5, color: '#1e293b' },
                { text: r.respuesta_texto, fontSize: 9, color: '#334155', margin: [0, 1, 0, 0] }
              ],
              margin: [6, 0, 0, 5]
            });
          });
        } else {
          const e = p.estadisticas || {};
          bloque.push({
            text: sinCal
              ? `Respondidas: ${e.total_respuestas || 0}`
              : `Respondidas: ${e.total_respuestas || 0}   ·   Correctas: ${e.correctas || 0}   ·   Incorrectas: ${e.incorrectas || 0}   ·   Acierto: ${e.porcentaje_acierto || 0}%`,
            fontSize: 8.5,
            color: GRIS,
            margin: [0, 0, 0, 6]
          });
          (e.opciones || []).forEach(op => {
            const correcta = op.es_correcta && !sinCal;
            bloque.push({
              columns: [
                { text: op.texto + (correcta ? '  (correcta)' : ''), fontSize: 9, color: correcta ? '#059669' : '#334155', bold: !!correcta, width: '*' },
                Object.assign({ width: 165 }, this.barraPdf(op.porcentaje, correcta)),
                { text: `${op.veces} · ${op.porcentaje}%`, fontSize: 8.5, alignment: 'right', width: 55, color: '#1e40af' }
              ],
              columnGap: 8,
              margin: [0, 0, 0, 4]
            });
          });
          if (p.tipo === 'multiple') {
            bloque.push({ text: 'En selección múltiple cada persona puede marcar varias opciones.', fontSize: 7.5, italics: true, color: GRIS });
          }
        }

        contenido.push({
          table: { widths: ['*'], body: [[{ stack: bloque, margin: [8, 8, 8, 8] }]] },
          layout: {
            hLineColor: () => '#e2e8f0',
            vLineColor: () => '#e2e8f0',
            hLineWidth: () => 0.8,
            vLineWidth: () => 0.8
          },
          unbreakable: p.tipo !== 'abierta',
          margin: [0, 0, 0, 10]
        });
      });

      return contenido;
    },

    async descargarPdf() {
      if (!this.estadisticas || this.generandoPdf) return;
      this.generandoPdf = true;
      try {
        // Imágenes corporativas (cabecera, marca de agua y pie), las mismas del reporte del listado
        let img = null;
        try {
          const r = await this.$http.get(`${this.$server_url}capacitaciones_prolipa/admin/imagenes-corporativas`);
          if (r.data && r.data.success) img = r.data.data;
        } catch (e) {
          img = null; // sin imágenes también se genera
        }

        const docDefinition = {
          pageSize: 'A4',
          pageOrientation: 'portrait',
          pageMargins: img ? [40, 130, 40, 110] : [40, 50, 40, 50],
          background: (pagina, tam) => {
            if (!img || pagina !== 1) return null;
            const fondo = [];
            if (img.cabecera) fondo.push({ image: img.cabecera, width: tam.width, absolutePosition: { x: 0, y: 0 } });
            if (img.marca_agua) fondo.push({ image: img.marca_agua, width: 400, opacity: 0.08, absolutePosition: { x: (tam.width - 400) / 2, y: 300 } });
            if (img.pie_pagina) fondo.push({ image: img.pie_pagina, width: tam.width, absolutePosition: { x: 0, y: tam.height - 80 } });
            return fondo;
          },
          header: (pagina) => (pagina > 1 || !img ? {
            margin: [40, 20, 40, 0],
            columns: [
              { text: 'PROLIPA - Capacitaciones · ' + this.capacitacion.tema, fontSize: 8, color: GRIS },
              { text: `Página ${pagina}`, alignment: 'right', fontSize: 8, color: GRIS }
            ]
          } : null),
          content: this.contenidoPdf(),
          defaultStyle: { fontSize: 9 },
          styles: {
            kicker: { fontSize: 8, bold: true, color: GRIS, characterSpacing: 1 },
            title: { fontSize: 17, bold: true, color: '#1e293b', margin: [0, 2, 0, 2] },
            subtitle: { fontSize: 9, color: GRIS },
            sectionTitle: { fontSize: 12, bold: true, color: AZUL, margin: [0, 0, 0, 8] },
            tableHeader: { bold: true, fontSize: 8.5, color: 'white' },
            tableCell: { fontSize: 8.5, color: '#334155' }
          }
        };

        const nombre = (this.capacitacion.tema || 'capacitacion')
          .normalize('NFD').replace(/[̀-ͯ]/g, '')
          .replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '');
        pdfMake.createPdf(docDefinition).download(`Estadisticas_${nombre}.pdf`);
      } catch (error) {
        this.$emit('show-toast', { mensaje: 'No se pudo generar el PDF', tipo: 'error' });
      } finally {
        this.generandoPdf = false;
      }
    }
  }
};
</script>

<style scoped>
.analytics-container {
  width: 100%;
  padding: 20px;
}

/* Header */
.analytics-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 24px;
}

.header-izq {
  display: flex;
  align-items: center;
  gap: 16px;
  min-width: 0;
}

.header-titulo h2 {
  margin: 0;
  color: #1e293b;
  font-size: 1.3rem;
  font-weight: 700;
}

.header-titulo p {
  margin: 2px 0 0;
  color: #64748b;
  font-size: 0.85rem;
}

.btn-volver {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background-color: #ffffff;
  color: #475569;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  flex-shrink: 0;
}

.btn-volver:hover {
  background-color: #f8fafc;
  color: #1e293b;
  border-color: #cbd5e1;
}

/* Loading / error */
.loading-container,
.error-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  color: #475569;
  gap: 16px;
}

.error-container > :first-child {
  font-size: 2.5rem;
  color: #ef4444;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #e2e8f0;
  border-top-color: #3b82f6;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* KPIs */
.metricas-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 14px;
  margin-bottom: 28px;
}

.metrica-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px;
  background-color: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
}

.metrica-icono {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: 10px;
  font-size: 1.3rem;
  flex-shrink: 0;
}

.metrica-info {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.metrica-valor {
  font-size: 1.5rem;
  font-weight: 700;
  color: #1e293b;
  line-height: 1.2;
}

.metrica-label {
  font-size: 0.8rem;
  color: #64748b;
}

/* Secciones */
.seccion {
  margin-bottom: 28px;
}

.seccion-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 12px;
}

.seccion-header h3 {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  color: #1e293b;
  font-size: 1.05rem;
  font-weight: 700;
}

.contador {
  padding: 2px 9px;
  border-radius: 10px;
  background: #eff6ff;
  color: #2563eb;
  font-size: 0.75rem;
  font-weight: 700;
}

.buscador {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 12px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #fff;
  color: #94a3b8;
  min-width: 260px;
}

.buscador input {
  border: none;
  outline: none;
  flex: 1;
  font-size: 0.85rem;
  color: #1e293b;
  background: transparent;
}

/* Tabla */
.tabla-wrapper {
  overflow-x: auto;
  background-color: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
}

.tabla-usuarios {
  width: 100%;
  border-collapse: collapse;
}

.tabla-usuarios thead {
  background-color: #f8fafc;
}

.tabla-usuarios th {
  padding: 12px 14px;
  text-align: left;
  color: #475569;
  font-size: 0.78rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.02em;
  border-bottom: 1px solid #e2e8f0;
}

.tabla-usuarios td {
  padding: 11px 14px;
  border-bottom: 1px solid #f1f5f9;
  color: #334155;
  font-size: 0.86rem;
}

.tabla-usuarios tbody tr:last-child td {
  border-bottom: none;
}

.tabla-usuarios tbody tr:hover {
  background-color: #f8fafc;
}

.col-nombre {
  font-weight: 600;
  color: #1e293b !important;
}

.tabla-vacia {
  text-align: center !important;
  padding: 28px 14px !important;
  color: #94a3b8 !important;
}

.text-center {
  text-align: center !important;
}

.text-nowrap {
  white-space: nowrap;
}

.text-muted {
  color: #94a3b8;
}

.badge {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 10px;
  font-size: 0.78rem;
  font-weight: 600;
}

.badge-ok {
  background-color: rgba(16, 185, 129, 0.12);
  color: #059669;
}

.badge-mal {
  background-color: rgba(239, 68, 68, 0.12);
  color: #dc2626;
}

.certificado-codigo {
  font-family: monospace;
  font-size: 0.8rem;
  color: #7c3aed;
}

/* Preguntas */
.preguntas-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(380px, 1fr));
  gap: 14px;
}

.pregunta-card {
  background-color: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 16px;
}

.pregunta-card--abierta { grid-column: 1 / -1; }
.abiertas { display: flex; flex-direction: column; gap: 10px; max-height: 420px; overflow-y: auto; }
.abiertas-total { margin: 0; font-size: 0.8rem; color: #64748b; font-weight: 600; }
.abierta-item { border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; background: #f8fafc; }
.abierta-autor { font-size: 0.8rem; font-weight: 700; color: #1e293b; }
.abierta-intento { font-weight: 400; color: #64748b; }
.abierta-texto { margin: 4px 0 0; font-size: 0.9rem; color: #334155; white-space: pre-wrap; }
.abiertas-vacio { margin: 0; font-size: 0.85rem; color: #94a3b8; }

.pregunta-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.pregunta-numero {
  font-weight: 700;
  color: #2563eb;
  font-size: 0.82rem;
}

.badge-tipo {
  padding: 3px 10px;
  border-radius: 10px;
  font-size: 0.72rem;
  font-weight: 600;
  background-color: rgba(124, 58, 237, 0.1);
  color: #7c3aed;
}

.pregunta-texto {
  margin: 0 0 12px;
  color: #1e293b;
  font-size: 0.92rem;
  font-weight: 500;
  line-height: 1.45;
}

.pregunta-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
}

.stat-chip {
  padding: 4px 10px;
  border-radius: 8px;
  background: #f1f5f9;
  color: #475569;
  font-size: 0.76rem;
}

.stat-chip strong { color: #1e293b; margin-left: 2px; }
.stat-chip.ok { background: rgba(16, 185, 129, 0.1); }
.stat-chip.ok strong { color: #059669; }
.stat-chip.mal { background: rgba(239, 68, 68, 0.08); }
.stat-chip.mal strong { color: #dc2626; }
.stat-chip.acierto { background: rgba(245, 158, 11, 0.1); }
.stat-chip.acierto strong { color: #b45309; }

.opciones-elegidas {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.opcion-elegida-texto {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font-size: 0.85rem;
  color: #334155;
  margin-bottom: 4px;
}

.opcion-elegida-num {
  white-space: nowrap;
  font-weight: 600;
  color: #1e40af;
}

.opcion-correcta {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  margin-left: 6px;
  font-size: 0.72rem;
  font-weight: 700;
  color: #059669;
}

.opcion-elegida-barra {
  height: 7px;
  background-color: #e2e8f0;
  border-radius: 4px;
  overflow: hidden;
}

.opcion-elegida-relleno {
  height: 100%;
  background: #3b82f6;
  border-radius: 4px;
  transition: width 0.3s;
}

.opcion-elegida-relleno.correcta {
  background: #10b981;
}

.opciones-nota {
  margin: 0;
  font-size: 0.75rem;
  color: #64748b;
}

/* Responsive */
@media (max-width: 768px) {
  .analytics-container {
    padding: 12px;
  }

  .header-izq {
    flex-wrap: wrap;
  }

  .buscador {
    min-width: 0;
    width: 100%;
  }

  .preguntas-grid {
    grid-template-columns: 1fr;
  }

  .tabla-usuarios {
    min-width: 760px;
  }
}
</style>
