<template>
<div class="ce-entrega">
    <encabezado-curso titulo="Entregar tarea" :subtitulo="tituloTarea" icono="SendIcon" color="verde" regresar-a="/estudiante/curso/virtual" />

    <div class="ce-cols">
        <!-- Detalle de la tarea -->
        <vx-card class="ce-panel" title="Detalle de la tarea">
            <div class="ce-panel-cuerpo">
                <vs-chip :color="estadoFecha.color" :transparent="!!estadoFecha.color"><feather-icon :icon="estadoFecha.icono" svgClasses="w-4 h-4" class="mr-1" /> {{ estadoFecha.texto }}</vs-chip>

                <div class="ce-campo">
                    <span class="ce-campo-et">Descripción</span>
                    <p class="ce-campo-valor">{{ tarea.descripcion && tarea.descripcion !== 'null' ? tarea.descripcion : 'Sin descripción' }}</p>
                </div>

                <div class="ce-campo">
                    <span class="ce-campo-et">Archivo del docente</span>
                    <div v-if="tieneArchivoDocente" class="ce-adjunto">
                        <vs-button color="primary" type="flat" size="small" icon-pack="feather" icon="icon-download" :href="$data_url + 'tareas/' + tarea.url" target="_blank">{{ tarea.nombre }}</vs-button>
                    </div>
                    <p v-else class="ce-campo-valor ce-suave">El docente no adjuntó ningún archivo.</p>
                </div>

                <div class="ce-fechas">
                    <div class="ce-campo">
                        <span class="ce-campo-et">Inicio</span>
                        <p class="ce-campo-valor">{{ tarea.fecha_inicio }}</p>
                    </div>
                    <div class="ce-campo">
                        <span class="ce-campo-et">Fecha límite</span>
                        <p class="ce-campo-valor ce-limite text-danger">{{ tarea.fecha_final }}</p>
                    </div>
                </div>
            </div>
        </vx-card>

        <!-- Tu entrega -->
        <vx-card class="ce-panel" title="Tu entrega">
            <div class="ce-panel-cuerpo">
                <!-- Zona de arrastrar y soltar -->
                <div v-if="porcentaje == 0" class="ce-ancho">
                    <input ref="entrada" type="file" class="ce-entrada-oculta" aria-label="Elegir archivo" @change="obtenerImagen">
                    <vx-card v-if="!file || !file.name" class="ce-zona" :class="{ 'ce-zona-activa': arrastrando }" card-border no-shadow
                        @dragover.prevent="arrastrando = true" @dragenter.prevent="arrastrando = true" @dragleave.prevent="arrastrando = false" @drop.prevent="soltar">
                        <div class="ce-zona-cuerpo">
                            <feather-icon icon="UploadCloudIcon" svgClasses="w-7 h-7" class="p-3 inline-flex rounded-full text-success" :style="estiloIcono('success')" />
                            <span class="ce-zona-titulo">Arrastra tu archivo aquí</span>
                            <vs-button color="primary" type="border" icon-pack="feather" icon="icon-folder" @click="$refs.entrada.click()">Buscar en mi equipo</vs-button>
                            <span class="ce-zona-nota">Peso máximo: {{ limiteMegas }} MB</span>
                        </div>
                    </vx-card>

                    <!-- Archivo elegido -->
                    <vx-card v-else class="ce-elegido" card-border no-shadow>
                        <div class="ce-elegido-cuerpo">
                            <feather-icon :icon="muyPesado ? 'AlertTriangleIcon' : 'FileIcon'" svgClasses="w-5 h-5" class="ce-icono p-3 inline-flex rounded-full" :class="muyPesado ? 'text-danger' : 'text-success'" :style="estiloIcono(muyPesado ? 'danger' : 'success')" />
                            <span class="ce-elegido-texto">
                                <span class="ce-elegido-nombre">{{ file.name }}</span>
                                <span class="ce-elegido-peso">{{ pesoArchivo }} MB</span>
                            </span>
                            <vs-button color="danger" type="flat" radius icon-pack="feather" icon="icon-x" title="Quitar archivo" aria-label="Quitar archivo" @click="quitarArchivo" />
                        </div>
                    </vx-card>
                </div>

                <!-- Progreso de subida -->
                <div v-if="porcentaje > 0" class="ce-progreso ce-ancho" role="status">
                    <span class="ce-progreso-et">Enviando tu tarea… {{ porcentaje }}%</span>
                    <vs-progress :percent="porcentaje" color="success"></vs-progress>
                </div>

                <div v-if="msj" role="alert" class="ce-ancho">
                    <vs-alert color="danger" icon-pack="feather" icon="icon-alert-triangle" margin="0">{{ msj }} El peso actual de tu archivo es <b>{{ pesoArchivo }} MB</b>.</vs-alert>
                </div>
                <p class="ce-ayuda">El nombre del archivo no debe tener tildes, «ñ» ni signos especiales para que el docente lo reciba bien.</p>

                <vs-textarea v-model="comentario_estudiante" class="ce-texto" label="Comentario para tu docente (opcional)" placeholder="Escribe aquí si quieres decirle algo a tu docente…" height="110px" />

                <div class="ce-botones">
                    <vs-button color="primary" type="border" @click="$router.push('/estudiante/curso/virtual')">Cancelar</vs-button>
                    <vs-button color="primary" icon-pack="feather" icon="icon-send" :disabled="porcentaje > 0" @click="confirmarEnvio()">Enviar tarea</vs-button>
                </div>
            </div>
        </vx-card>
    </div>
</div>
</template>

<script>
import historicoMixin from "@/mixins/historicomix";
import EncabezadoCurso from "@/views/docentes/components/EncabezadoCurso.vue";
import Vue from "vue";
import axios from "axios";
Vue.use(axios);

export default {
    mixins: [historicoMixin],
    components: {
        EncabezadoCurso,
    },
    data() {
        return {
            porcentaje: 0,
            file: [],
            usuario: [],
            miusuario:[],
            descripcion: "",
            comentario_estudiante: '',
            tarea: {},
            limiteMegas: 30, //permitir maximo de megas
            bytes: 1048576, //para calculo de megas
            pesoArchivo: 0,
            muyPesado: false,
            msj: '',
            arrastrando: false,
        };
    },
    computed: {
        tieneArchivoDocente() {
            const n = this.tarea.nombre
            return !(n === null || n === 'null' || n === 'undefined' || n === undefined || n === '')
        },
        // título corto para el encabezado
        tituloTarea() {
            const d = this.tarea.descripcion
            if (!d || d === 'null') return 'Sube tu trabajo y envíalo a tu docente'
            return d.length > 90 ? d.substring(0, 90) + '…' : d
        },
        // cuánto falta para la fecha límite
        estadoFecha() {
            const fin = new Date(String(this.tarea.fecha_final || '').replace(' ', 'T'))
            if (isNaN(fin)) return { color: null, icono: 'ClockIcon', texto: 'Sin fecha límite' }
            const ms = fin - new Date()
            const horas = ms / 36e5
            const dias = Math.ceil(ms / 864e5)
            if (ms <= 0) return { color: 'danger', icono: 'AlertTriangleIcon', texto: 'La fecha límite ya pasó' }
            if (horas <= 24) return { color: 'danger', icono: 'AlertCircleIcon', texto: 'Vence hoy' }
            if (dias <= 3) return { color: 'warning', icono: 'ClockIcon', texto: 'Vence en ' + dias + ' días' }
            return { color: 'success', icono: 'ClockIcon', texto: 'Vence en ' + dias + ' días' }
        },
    },
    created() {
        let me = this
        this.usuario = JSON.parse(localStorage.getItem("usuario"));
        me.miusuario = this.usuario
        if (!localStorage.getItem('idtarea')) { this.$router.replace('/estudiante/cursos'); return } // recarga directa sin tarea elegida
        this.tarea.nombre = localStorage.nombre;
        this.tarea.descripcion = localStorage.descripcion;
        this.tarea.comentario_estudiante = localStorage.comentario_estudiante;
        this.tarea.fecha_inicio = localStorage.fecha_inicio;
        this.tarea.fecha_final = localStorage.fecha_final;
        this.tarea.url = localStorage.url;
    },
    mounted() {},
    methods: {
        // fondo suave del ícono, como las tarjetas de estadísticas de Vuexy
        estiloIcono(color) {
            return { background: 'rgba(var(--vs-' + color + '),.15)' }
        },
        guardarFile(file) {
            let me = this;
            me.file = file;
        },
        // archivo elegido con el botón
        obtenerImagen(e) {
            this.elegirArchivo(e.target.files[0]);
        },
        // archivo soltado sobre la zona
        soltar(e) {
            this.arrastrando = false
            const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]
            if (!f) return
            // se pasa al input para que el navegador lo mantenga en sincronía
            try { this.$refs.entrada.files = e.dataTransfer.files } catch (err) { /* navegadores antiguos */ }
            this.elegirArchivo(f)
        },
        elegirArchivo(file) {
            this.msj = '';
            this.porcentaje = 0;
            this.pesoArchivo = 0;
            this.muyPesado = false;
            if (!file) { this.file = []; return }
            this.file = file;
            // verificar tamaño de archivo
            this.pesoArchivo = (this.file.size / this.bytes).toFixed(2);
            if (this.pesoArchivo > this.limiteMegas) {
                this.muyPesado = true;
                this.msj = 'El archivo excede el peso permitido. Redúcelo para poder enviar tu tarea.';
            }
        },
        quitarArchivo() {
            this.file = []
            this.msj = ''
            this.muyPesado = false
            this.pesoArchivo = 0
            if (this.$refs.entrada) this.$refs.entrada.value = ''
        },
        // pide confirmación antes de enviar
        confirmarEnvio() {
            let me = this
            if (me.muyPesado) {
                me.$vs.notify({
                    text: 'El archivo que intenta enviar es muy pesado, favor corrija antes de continuar.',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return
            }
            const sinArchivo = !me.file || !me.file.name
            me.$vs.dialog({
                type: 'confirm',
                color: 'success',
                title: 'Entregar tarea',
                text: sinArchivo
                    ? 'No has adjuntado ningún archivo. ¿Quieres enviar la tarea solo con tu comentario?'
                    : '¿Enviar «' + me.file.name + '» a tu docente? Después de enviarla no podrás cambiarla.',
                acceptText: 'Entregar tarea',
                cancelText: 'Revisar',
                accept: me.guardar
            })
        },
        async guardar() {
            let me = this;
            if (me.muyPesado) {
                me.$vs.notify({
                    text: 'El archivo que intenta enviar es muy pesado, favor corrija antes de continuar.',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return
            }

            let comentarioEst;
            if (me.comentario_estudiante === '' || me.comentario_estudiante === null || me.comentario_estudiante === 'null') {
                comentarioEst = '--';
            } else {
                comentarioEst = me.comentario_estudiante;
            }

            me.$vs.loading({
                color: "#046AE7",
                text: me.porcentaje,
            });
            const config = {
                onUploadProgress: function (progressEvent) {
                    var percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total)
                    me.porcentaje = percentCompleted;
                }
            };
            let h_idinstitucion = me.miusuario.institucion_idInstitucion;
            let h_idusuario = me.miusuario.idusuario;
            let h_idgrupo = me.miusuario.id_group;
            let h_idasignatura = localStorage.idasignatura
            let h_nombreasignatura = localStorage.nombreasignatura
            let h_recursotipo = 11; //11 = tarea
            let datoHistorico = {
              recurso_accion:'Subir tarea',
              recurso_detalle: me.comentario_estudiante,
              referencia_id: localStorage.getItem("idtarea"),
              tabla_referencia: "tarea",
              curso:localStorage.codigo
            }
            let h_id_curso          = localStorage.idcurso
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico,h_id_curso)

            let formData = new FormData();
            formData.append("archivo", me.file);
            formData.append("idusuario", me.usuario.idusuario);
            formData.append("idcurso", localStorage.idcurso);
            formData.append("descripcion", me.descripcion);
            formData.append("comentario_estudiante", comentarioEst);
            formData.append("idtarea", localStorage.getItem("idtarea"));
            axios
                .post(this.$data_url+"api/addTareaContenido", formData, config)
                .then(function (response) {
                    me.file = "";
                    me.$vs.loading.close();
                    me.$vs.notify({
                        text: 'Tu tarea se envió correctamente',
                        color: 'success',
                        iconPack: 'feather',
                        icon: 'icon-check'
                    })
                    me.$router.push("/estudiante/curso/virtual");
                })
                .catch(function (error) {
                    me.$vs.loading.close();
                    me.porcentaje = 0;
                    if (error.response && error.response.status == 422) {
                        me.errors = error.response.data.errors;
                    }
                    me.$vs.notify({
                        text: 'No se pudo enviar la tarea. Intenta de nuevo.',
                        color: 'danger',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    })
                });

        },
    },
};
</script>

<style scoped>
/* Solo acomodo (grid/flex/espaciado); el aspecto lo ponen los componentes Vuexy */
.ce-cols { display: grid; grid-template-columns: 1fr; gap: 20px; align-items: start; }
.ce-panel { margin: 0; }
.ce-panel-cuerpo { display: flex; flex-direction: column; align-items: flex-start; gap: 14px; }
.ce-panel-cuerpo > * { max-width: 100%; }
.ce-campo { display: flex; flex-direction: column; gap: 4px; width: 100%; }
.ce-campo-et { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.7; }
.ce-campo-valor { margin: 0; font-size: 0.9rem; line-height: 1.5; white-space: pre-line; }
.ce-suave { opacity: 0.6; }
.ce-limite { font-weight: 600; }
.ce-fechas { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; width: 100%; padding-top: 12px; border-top: 1px solid rgba(128, 128, 128, 0.2); }

.ce-entrada-oculta { display: none; }
.ce-ancho { width: 100%; }
.ce-zona { margin: 0; border-style: dashed !important; border-width: 2px !important; }
.ce-zona-activa { border-color: rgba(var(--vs-success), 1) !important; }
.ce-zona-cuerpo { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 12px 0; text-align: center; }
.ce-zona-titulo { font-size: 0.95rem; font-weight: 600; }
.ce-zona-nota { font-size: 0.75rem; opacity: 0.6; }
.ce-elegido { margin: 0; }
.ce-elegido-cuerpo { display: flex; align-items: center; gap: 12px; }
.ce-icono { flex-shrink: 0; }
.ce-elegido-texto { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.ce-elegido-nombre { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.9rem; font-weight: 600; }
.ce-elegido-peso { font-size: 0.78rem; opacity: 0.7; }
.ce-progreso { display: flex; flex-direction: column; gap: 6px; }
.ce-progreso-et { font-size: 0.85rem; font-weight: 600; }
.ce-ayuda { margin: 0; font-size: 0.78rem; opacity: 0.7; }
.ce-texto { width: 100%; }
.ce-botones { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; width: 100%; padding-top: 12px; border-top: 1px solid rgba(128, 128, 128, 0.2); }
@media (min-width: 960px) { .ce-cols { grid-template-columns: 5fr 7fr; } }
@media (max-width: 480px) { .ce-botones > * { flex: 1; } .ce-fechas { grid-template-columns: 1fr; } }
</style>
