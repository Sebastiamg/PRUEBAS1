<template>
<div class="ev">
    <encabezado-curso titulo="Evaluaciones" subtitulo="Resuelve tus evaluaciones pendientes y revisa tus calificaciones." icono="ClipboardIcon" color="violeta" regresar-a="/estudiante/cursos" ir-directo />

    <!-- Pestañas -->
    <vs-tabs v-model="tabIdx" color="primary" class="ev-tabs">
        <vs-tab label="Pendientes" icon-pack="feather" icon="icon-clock" @click="verEvalPend()"></vs-tab>
        <vs-tab label="Completadas" icon-pack="feather" icon="icon-check-circle" @click="verEvalComplet()"></vs-tab>
    </vs-tabs>
    <div v-if="evaluaciones.length > 1" class="ev-barra">
        <ToggleVista v-model="vista" clave="evaluaciones" />
    </div>

    <!-- Esqueletos de carga -->
    <ul v-if="cargando" class="ev-lista" :class="{ 'ev-en-lista': vista === 'lista' }" aria-hidden="true">
        <li v-for="n in 2" :key="'sk' + n">
            <vx-card class="ev-tarjeta">
                <span class="ev-sk ev-sk-linea ev-sk-corta"></span>
                <span class="ev-sk ev-sk-linea"></span>
                <span class="ev-sk ev-sk-bloque"></span>
            </vx-card>
        </li>
    </ul>

    <!-- Estado vacío -->
    <vx-card v-else-if="!evaluaciones.length" class="ev-vacio">
        <vs-avatar square size="48px" color="primary" icon-pack="feather" :icon="pestana === 'pendientes' ? 'icon-check-circle' : 'icon-inbox'" />
        <h5 class="mt-3">{{ pestana === 'pendientes' ? 'No tienes evaluaciones pendientes' : 'Aún no has resuelto evaluaciones' }}</h5>
        <p class="ev-suave">{{ pestana === 'pendientes' ? 'Cuando tu docente publique una, aparecerá aquí.' : 'Las que termines se guardarán aquí para que las revises.' }}</p>
    </vx-card>

    <!-- Pendientes -->
    <ul v-else-if="pestana === 'pendientes'" class="ev-lista" :class="{ 'ev-en-lista': vista === 'lista' }">
        <li v-for="(item, index) in evaluaciones" :key="'p' + index">
            <vx-card class="ev-tarjeta">
                <div class="ev-cab">
                    <vs-avatar square size="40px" color="primary" icon-pack="feather" icon="icon-file-text" class="flex-shrink-0" />
                    <div class="ev-cab-texto">
                        <h5 class="ev-nombre">{{ item.nombre_evaluacion || ('Evaluación ' + (index + 1)) }}</h5>
                        <p class="ev-asig ev-suave">{{ item.nombreasignatura }}</p>
                    </div>
                    <vs-chip transparent :color="estadoDisponible(item).color" class="ev-chip">{{ estadoDisponible(item).texto }}</vs-chip>
                </div>

                <p v-if="item.descripcion" class="ev-desc">{{ item.descripcion }}</p>

                <div class="ev-datos">
                    <div class="ev-dato">
                        <span class="ev-etiqueta">Disponible desde</span>
                        <span class="ev-valor">{{ item.fecha_inicio }}</span>
                    </div>
                    <div class="ev-dato">
                        <span class="ev-etiqueta">Hasta</span>
                        <span class="ev-valor">{{ item.fecha_fin }}</span>
                    </div>
                    <div class="ev-dato">
                        <span class="ev-etiqueta">Duración</span>
                        <span class="ev-valor">{{ item.duracion }} min</span>
                    </div>
                    <div class="ev-dato">
                        <span class="ev-etiqueta">Puntos</span>
                        <span class="ev-valor">{{ item.puntos }}</span>
                    </div>
                </div>

                <div class="ev-acciones">
                    <vs-button :color="estadoDisponible(item).color === 'success' ? 'primary' : 'dark'" :type="estadoDisponible(item).color === 'success' ? 'filled' : 'border'" size="small" icon-pack="feather" icon="icon-play" @click="openConfirm(item)">Resolver</vs-button>
                </div>
            </vx-card>
        </li>
    </ul>

    <!-- Completadas -->
    <ul v-else class="ev-lista" :class="{ 'ev-en-lista': vista === 'lista' }">
        <li v-for="(item, index) in evaluaciones" :key="'c' + index">
            <vx-card class="ev-tarjeta">
                <div class="ev-cab">
                    <vs-avatar square size="40px" color="success" icon-pack="feather" icon="icon-check-circle" class="flex-shrink-0" />
                    <div class="ev-cab-texto">
                        <h5 class="ev-nombre">{{ item.nombre_evaluacion || ('Evaluación ' + (index + 1)) }}</h5>
                        <p class="ev-asig ev-suave">{{ item.nombreasignatura }}</p>
                    </div>
                    <vs-chip v-if="item.ver_calificaciones == 1" transparent color="success" class="ev-chip" title="Tu calificación">{{ item.calificacion }}<template v-if="item.puntos"> / {{ item.puntos }}</template></vs-chip>
                    <vs-chip v-else transparent color="success" class="ev-chip">Resuelta</vs-chip>
                </div>

                <p v-if="item.descripcion" class="ev-desc">{{ item.descripcion }}</p>

                <div class="ev-datos">
                    <div class="ev-dato">
                        <span class="ev-etiqueta">Disponible</span>
                        <span class="ev-valor">{{ item.fecha_inicio }} → {{ item.fecha_fin }}</span>
                    </div>
                    <div class="ev-dato">
                        <span class="ev-etiqueta">Puntos</span>
                        <span class="ev-valor">{{ item.puntos }}</span>
                    </div>
                    <div class="ev-dato">
                        <span class="ev-etiqueta">Resuelta el</span>
                        <span class="ev-valor">{{ item.fecha_fin_evaluacion || item.updated_at }}</span>
                    </div>
                </div>

                <div class="ev-acciones">
                    <vs-button v-if="item.ver_calificaciones == 1" color="primary" type="border" size="small" icon-pack="feather" icon="icon-eye" @click="irRevision(item)">Ver evaluación resuelta</vs-button>
                    <vs-alert v-else color="warning" icon-pack="feather" icon="icon-lock" class="ev-aviso-nota">Tu docente aún no activó la visualización de la calificación.</vs-alert>
                </div>
            </vx-card>
        </li>
    </ul>

    <!-- Modal: confirmar inicio de la evaluación -->
    <vs-popup title="Empezar evaluación" :active.sync="modalResolver">
        <div v-if="modalResolver && itemModal">
            <h5 class="ev-nombre-modal">{{ itemModal.nombre_evaluacion || 'Evaluación' }}<span v-if="itemModal.nombreasignatura" class="ev-suave"> · {{ itemModal.nombreasignatura }}</span></h5>
            <div class="ev-datos my-4">
                <div class="ev-dato"><span class="ev-etiqueta">Duración</span><span class="ev-valor">{{ itemModal.duracion }} min</span></div>
                <div class="ev-dato"><span class="ev-etiqueta">Puntos</span><span class="ev-valor">{{ itemModal.puntos }}</span></div>
                <div class="ev-dato"><span class="ev-etiqueta">Cierra</span><span class="ev-valor">{{ itemModal.fecha_fin }}</span></div>
            </div>
            <vs-alert color="warning" icon-pack="feather" icon="icon-clock">El tiempo empieza a correr cuando pulses «Empezar evaluación» y no se detiene.</vs-alert>
            <div class="ev-pie-modal">
                <vs-button color="primary" type="flat" @click="cerrarModal">Cancelar</vs-button>
                <vs-button color="primary" icon-pack="feather" icon="icon-play" @click="empezar">Empezar evaluación</vs-button>
            </div>
        </div>
    </vs-popup>
</div>
</template>

<script>
import moment from 'moment'
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
import ToggleVista from '@/views/estudiantes/componentes/ToggleVista.vue'
export default {
    components: { EncabezadoCurso, ToggleVista },
    data() {
        return {
            vista: 'cuadricula',
            evaluaciones: [],
            evaluacion: {
                nombre: '',
                asignatura: '',
                descripcion: '',
                fecha_inicio: '',
                fecha_fin: '',
                estado: '',
                puntos: '',
            },
            editarActivo: false,
            usuario: [],
            estudiante: null,
            nombre_estudiante: null,
            apellido_estudiante: null,
            activeConfirm: false,
            grupo_estudiante: '',
            urlOrigen: '',
            // pestaña activa y estado de carga (solo visuales)
            pestana: 'pendientes',
            tabIdx: 0,
            cargando: true,
            // modal de confirmación al resolver
            modalResolver: false,
            itemModal: null,
        }
    },
    created() {
        this.usuario = JSON.parse(localStorage.getItem('usuario'));
        if (!localStorage.getItem('codigo')) { this.$router.replace('/estudiante/cursos'); return } // recarga directa sin curso elegido
        this.estudiante = this.usuario.idusuario
        this.nombre_estudiante = this.usuario.nombres
        this.apellido_estudiante = this.usuario.apellidos

        var urlBack = window.location.href
        var urlV = urlBack.split('/')
        this.urlOrigen = urlV[0]+'/'+urlV[1]+'/'+urlV[2]+'/responderEvaluacion'

        this.verEvalPend();
    },
    methods: {
        // Etiqueta de disponibilidad según la fecha actual (misma comparación que openConfirm)
        estadoDisponible(item) {
            const ahora = moment().format('YYYY-MM-DD HH:mm:ss')
            if (ahora < item.fecha_inicio) return { texto: 'Aún no disponible', color: 'warning' }
            if (ahora > item.fecha_fin) return { texto: 'Plazo vencido', color: 'danger' }
            return { texto: 'Disponible ahora', color: 'success' }
        },
        openConfirm(item) {
            this.grupo_estudiante = item.grupo;
            var date = moment();
            var fecha_actual = date.format('YYYY-MM-DD HH:mm:ss');
            if (fecha_actual < item.fecha_fin && fecha_actual > item.fecha_inicio) {
                this.evaluacion.id = item.id;
                this.itemModal = item
                this.modalResolver = true
            } else {
                this.$vs.notify({
                text:'Esta evaluación aún no está disponible.',
                color:'warning',
                iconPack: 'feather',
                icon:'icon-alert-circle'})
            }
        },
        cerrarModal() {
            this.modalResolver = false
        },
        empezar() {
            this.modalResolver = false
            this.irEvaluacion()
        },
        irEvaluacion() {
            localStorage.setItem('id_evalRevisar', this.evaluacion.id);
            localStorage.setItem('grupo_estudiante', this.grupo_estudiante);
            //this.$router.push('/responderEvaluacion')
            window.location.href = this.urlOrigen+'/'+this.evaluacion.id;
        },
        verEvalPend(){
            this.pestana = 'pendientes'
            this.evaluaciones = [];
            this.cargando = true
            let formData = new FormData();
                formData.append('codigo', localStorage.codigo);
                formData.append('estudiante', this.usuario.idusuario);

            this.$http.post(this.$server_url+'evaluacionesEstudianteCurso', formData).then(res => {
                if (this.pestana !== 'pendientes') return
                this.evaluaciones = res.data;
                this.cargando = false
            }).catch(() => { this.cargando = false })
        },
        verEvalComplet(){
            this.pestana = 'completadas'
            this.evaluaciones = [];
            this.cargando = true
            let formData = new FormData();
                formData.append('codigo', localStorage.codigo);
                formData.append('estudiante', this.usuario.idusuario);

            this.$http.post(this.$server_url+'evalCompleEstCurso', formData).then(res => {
                if (this.pestana !== 'completadas') return
                this.evaluaciones = res.data;
                this.cargando = false
            }).catch(() => { this.cargando = false })
        },
        irRevision(item){
            localStorage.setItem('id_evalRevisar', item.id);
            localStorage.setItem('grupo_estudiante', item.grupo);
            this.$router.push('/revisarevaluacion')
        }
    },
}
</script>

<style scoped>
/* Solo acomodo: la apariencia viene de Vuexy (vx-card, vs-chip, vs-tabs, vs-button, vs-popup) */
.ev-tabs { margin-bottom: 12px; }
.ev-barra { display: flex; justify-content: flex-end; margin-bottom: 12px; }
.ev-suave { opacity: 0.65; }
.ev-lista { display: grid; grid-template-columns: 1fr; gap: 14px; margin: 0; padding: 0; list-style: none; }
.ev-lista > li { display: flex; }
.ev-tarjeta { margin-bottom: 0; }
.ev-tarjeta >>> .vx-card__body { display: flex; flex-direction: column; gap: 12px; padding: 16px; }
.ev-cab { display: flex; align-items: center; gap: 12px; }
.ev-cab-texto { flex: 1; min-width: 0; }
.ev-nombre { margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ev-asig { margin: 2px 0 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.8rem; }
.ev-chip { flex-shrink: 0; margin: 0; }
.ev-desc { margin: 0; font-size: 0.875rem; line-height: 1.45; white-space: pre-line; }
.ev-datos { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; padding: 12px; background: rgba(120, 130, 160, 0.1); border-radius: 8px; }
.ev-dato { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.ev-etiqueta { font-size: 0.7rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.6; }
.ev-valor { font-size: 0.85rem; }
.ev-acciones { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding-top: 12px; border-top: 1px solid rgba(120, 130, 160, 0.25); }
.ev-aviso-nota { margin: 0; }
.ev-vacio { text-align: center; }
.ev-vacio >>> .vx-card__body { display: flex; flex-direction: column; align-items: center; padding: 36px 16px; }
.ev-nombre-modal { margin: 0; }
.ev-pie-modal { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; margin-top: 18px; }
/* esqueletos */
.ev-sk { display: block; margin-bottom: 10px; background: linear-gradient(90deg, rgba(120, 130, 160, 0.12) 25%, rgba(120, 130, 160, 0.24) 50%, rgba(120, 130, 160, 0.12) 75%); background-size: 200% 100%; border-radius: 8px; animation: ev-brillo 1.3s ease-in-out infinite; }
.ev-sk-linea { height: 14px; }
.ev-sk-corta { width: 40%; }
.ev-sk-bloque { height: 56px; margin-bottom: 0; }
@keyframes ev-brillo { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
@media (prefers-reduced-motion: reduce) { .ev-sk { animation: none; } }
@media (min-width: 640px) { .ev-datos { grid-template-columns: repeat(4, 1fr); } }
@media (min-width: 1100px) { .ev-lista { grid-template-columns: repeat(2, 1fr); } }
/* Vista en lista: fila compacta */
.ev-en-lista { grid-template-columns: minmax(0, 1fr) !important; gap: 8px; }
.ev-en-lista .ev-tarjeta >>> .vx-card__body { flex-direction: row; flex-wrap: wrap; align-items: center; gap: 8px 18px; padding: 12px 16px; }
.ev-en-lista .ev-cab { flex: 1 1 300px; min-width: 0; }
.ev-en-lista .ev-desc { order: 5; flex: 1 1 100%; display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; font-size: 0.8rem; }
.ev-en-lista .ev-datos { flex: 0 1 auto; grid-template-columns: repeat(4, minmax(80px, auto)); gap: 6px 16px; padding: 0; background: transparent; }
.ev-en-lista .ev-valor { font-size: 0.8rem; }
.ev-en-lista .ev-acciones { flex: 0 0 auto; padding-top: 0; border-top: 0; }
@media (max-width: 639px) { .ev-en-lista .ev-datos { flex: 1 1 100%; grid-template-columns: repeat(2, 1fr); } .ev-en-lista .ev-acciones { flex: 1 1 100%; } }
</style>
