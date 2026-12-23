<template>
<vs-dropdown ref="menu" vs-custom-content vs-trigger-click class="cursor-pointer" @click="cargar">
    <a class="nd-campana" href="#" :title="total ? 'Tienes ' + total + ' pendientes' : 'Sin pendientes'" @click.prevent="cargar">
        <feather-icon icon="BellIcon" svgClasses="w-6 h-6" />
        <span v-if="total" class="nd-contador">{{ total > 99 ? '99+' : total }}</span>
    </a>

    <vs-dropdown-menu class="nd-menu vx-navbar-dropdown">
        <div class="nd-caja">
            <div class="nd-cabecera">
                <strong>Mis pendientes</strong>
                <small>{{ total ? total + ' por revisar' : 'Estás al día' }}</small>
            </div>

            <div class="nd-lista">
                <p v-if="!total" class="nd-vacio">
                    <feather-icon icon="CheckCircleIcon" svgClasses="w-8 h-8" />
                    <span>No tienes nada pendiente.</span>
                </p>

                <template v-if="porCalificar.length">
                    <span class="nd-grupo">Entregas por calificar</span>
                    <a v-for="c in porCalificar" :key="'c' + c.idcurso" href="#" class="nd-item" @click.prevent="irCurso(c)">
                        <span class="nd-icono nd-rojo"><feather-icon icon="EditIcon" svgClasses="w-4 h-4" /></span>
                        <span class="nd-texto">
                            <b>{{ c.cantidad }} {{ c.cantidad == 1 ? 'entrega' : 'entregas' }} sin nota</b>
                            <small>{{ nombreCurso(c) }}</small>
                        </span>
                    </a>
                </template>

                <template v-if="porCerrar.length">
                    <span class="nd-grupo">Tareas por cerrar</span>
                    <a v-for="t in porCerrar" :key="'t' + t.idtarea" href="#" class="nd-item" @click.prevent="irCurso(t)">
                        <span class="nd-icono nd-ambar"><feather-icon icon="ClockIcon" svgClasses="w-4 h-4" /></span>
                        <span class="nd-texto">
                            <b>{{ t.descripcion || 'Tarea' }}</b>
                            <small>{{ nombreCurso(t) }} · cierra {{ cuando(t.fecha_final) }} · {{ t.entregas }} entregas</small>
                        </span>
                    </a>
                </template>

                <template v-if="agenda.length">
                    <span class="nd-grupo">Mi agenda</span>
                    <a v-for="e in agenda" :key="'a' + e.id" href="#" class="nd-item" @click.prevent="irAgenda">
                        <span class="nd-icono nd-azul"><feather-icon icon="CalendarIcon" svgClasses="w-4 h-4" /></span>
                        <span class="nd-texto">
                            <b>{{ e.title }}</b>
                            <small>{{ cuando(e.fecha) }}<template v-if="e.hora_inicio"> · {{ e.hora_inicio }}</template></small>
                        </span>
                    </a>
                </template>
            </div>
        </div>
    </vs-dropdown-menu>
</vs-dropdown>
</template>

<script>
export default {
    data() {
        return {
            usuario: JSON.parse(localStorage.getItem('usuario')) || {},
            porCalificar: [],
            porCerrar: [],
            agenda: [],
            reloj: null
        }
    },
    computed: {
        total() {
            const entregas = this.porCalificar.reduce((suma, c) => suma + Number(c.cantidad), 0)
            return entregas + this.porCerrar.length + this.agenda.length
        }
    },
    watch: {
        // Al cambiar de pantalla puede haber calificado o anotado algo
        $route() { this.cargar() }
    },
    mounted() {
        this.cargar()
        this.reloj = setInterval(this.cargar, 5 * 60 * 1000)
    },
    beforeDestroy() {
        clearInterval(this.reloj)
    },
    methods: {
        cargar() {
            this.$http.get(this.$server_url + 'notificaciones_docente/' + this.usuario.idusuario)
                .then(({ data }) => {
                    this.porCalificar = data.por_calificar || []
                    this.porCerrar = data.por_cerrar || []
                    this.agenda = data.agenda || []
                })
                // Si falla, la campana se queda como está: no interrumpe al docente
                .catch(() => {})
        },
        nombreCurso(c) {
            return [c.nombre, c.seccion].filter(Boolean).join(' ')
        },
        cuando(valor) {
            const fecha = new Date(String(valor).slice(0, 10) + 'T00:00:00')
            const hoy = new Date()
            hoy.setHours(0, 0, 0, 0)
            const dias = Math.round((fecha - hoy) / 86400000)
            if (dias <= 0) return 'hoy'
            if (dias === 1) return 'mañana'
            return 'el ' + fecha.toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'short' })
        },
        cerrar() {
            // Vuesax guarda el estado en dos sitios: el desplegable y su menú
            const menu = this.$refs.menu
            if (!menu) return
            menu.vsDropdownVisible = false
            menu.$children.forEach(hijo => { if (hijo.dropdownVisible !== undefined) hijo.dropdownVisible = false })
        },
        irCurso(c) {
            // Los mismos datos que deja "Mis cursos" al entrar a un curso
            localStorage.nombrelibroSelec = this.nombreCurso(c)
            localStorage.nombre_curso = this.nombreCurso(c)
            localStorage.codigo = c.codigo
            localStorage.idcurso = c.idcurso
            this.cerrar()
            if (this.$route.path === '/docente/desglose_curso') window.location.reload()
            else this.$router.push('/docente/desglose_curso')
        },
        irAgenda() {
            this.cerrar()
            const bajar = () => {
                const el = document.querySelector('.dh-agenda')
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }
            if (this.$route.path === '/home') return bajar()
            this.$router.push('/home').then(() => setTimeout(bajar, 600)).catch(() => {})
        }
    }
}
</script>

<style>
.nd-campana { position: relative; display: inline-flex; margin-right: 1.25rem; padding: 0.35rem; color: inherit; }
.nd-campana:hover { color: inherit; opacity: 0.85; }
.nd-contador {
    position: absolute;
    top: -0.2rem;
    right: -0.45rem;
    min-width: 1.2rem;
    height: 1.2rem;
    padding: 0 0.3rem;
    border-radius: 1rem;
    background: #ef4444;
    color: #fff;
    font-size: 0.7rem;
    font-weight: 700;
    line-height: 1.2rem;
    text-align: center;
}
.nd-menu .vs-dropdown--custom { padding: 0 !important; }
.nd-caja { width: 22rem; max-width: 90vw; }
.nd-cabecera {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.9rem 1rem;
    border-bottom: 1px solid rgba(148, 163, 184, 0.3);
}
.nd-cabecera small { color: #94a3b8; }
.nd-lista { max-height: 60vh; overflow-y: auto; padding-bottom: 0.5rem; }
.nd-grupo { display: block; padding: 0.75rem 1rem 0.25rem; font-size: 0.7rem; font-weight: 700; text-transform: uppercase; color: #94a3b8; }
.nd-item { display: flex; align-items: center; gap: 0.75rem; padding: 0.55rem 1rem; color: inherit; }
.nd-item:hover { background: rgba(var(--vs-primary), 0.08); color: inherit; }
.nd-icono { flex: none; width: 2.2rem; height: 2.2rem; border-radius: 50%; display: flex; align-items: center; justify-content: center; }
.nd-rojo { background: #fee2e2; color: #dc2626; }
.nd-ambar { background: #fef3c7; color: #b45309; }
.nd-azul { background: #dbeafe; color: #1d4ed8; }
.nd-texto { min-width: 0; line-height: 1.3; }
.nd-texto b { display: block; font-size: 0.85rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nd-texto small { display: block; color: #94a3b8; }
.nd-vacio { display: flex; flex-direction: column; align-items: center; gap: 0.5rem; padding: 2rem 1rem; color: #94a3b8; }
</style>
