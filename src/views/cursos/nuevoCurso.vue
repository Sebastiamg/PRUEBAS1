<template>
    <form class="nc" novalidate @submit.prevent="f_guardar_editar()">
        <!-- Libro al que pertenece el curso -->
        <vs-alert active="true" color="primary" :icon="propia ? 'icon-folder' : 'icon-book-open'" icon-pack="feather" class="nc-libro">
            <span class="nc-libro-etiqueta">{{ propia ? 'Asignatura' : 'Libro' }}</span>
            <span class="nc-libro-nombre">{{ libros && libros[0] ? libros[0].nombrelibro : '' }}</span>
        </vs-alert>

        <div class="nc-fila">
            <vs-input ref="nombre" v-model="curso.nombre" class="nc-campo-grande" label="Nombre del curso *" maxlength="100" placeholder="Ej.: Octavo" autocomplete="off" :danger="intento && !curso.nombre" />
            <vs-input v-model="curso.aula" class="nc-campo-chico" label="Paralelo *" maxlength="20" placeholder="Ej.: A" autocomplete="off" :danger="intento && !curso.aula" />
        </div>

        <!-- Asignatura propia: el área se puede escribir -->
        <div v-if="propia" class="nc-campo">
            <vs-input v-model="curso.seccion" class="w-full" label="Área" maxlength="100" placeholder="Ej.: Estudios Sociales" autocomplete="off" />
            <span class="nc-ayuda">Opcional. Se muestra junto al nombre del curso.</span>
        </div>
        <!-- El área viene del libro: no se edita -->
        <div v-else class="nc-campo">
            <vs-input v-model="curso.seccion" class="w-full" label="Área" icon-pack="feather" icon="icon-lock" icon-after readonly disabled />
            <span class="nc-ayuda">Se toma del libro y no se puede cambiar.</span>
        </div>

        <vs-alert v-if="intento && (!curso.nombre || !curso.aula)" active="true" color="danger" icon-pack="feather" icon="icon-alert-triangle">Escribe el nombre del curso y el paralelo.</vs-alert>

        <div class="nc-acciones">
            <vs-button v-if="$listeners.cancelar" color="primary" type="border" :disabled="guardando" @click="$emit('cancelar')">Cancelar</vs-button>
            <vs-button color="primary" button="submit" :disabled="guardando">{{ guardando ? 'Guardando…' : (editando ? 'Guardar cambios' : 'Crear curso') }}</vs-button>
        </div>
    </form>
</template>


<script>
export default {
    props: {
        libros: {
            type: Array,
            required: false,
        },
        docente: {
            type: Object,
            default: false
        },
        editarCurso: {
            type: Object,
            default: false
        },
        // Curso de una asignatura creada por el docente (no de un libro)
        propia: {
            type: Boolean,
            default: false
        },
    },
    data() {
        return {
            curso: {
                idcurso: "",
                nombre: "",
                seccion: "",
                paralelo: "",
            },
            editando:false,
            intento:false,
            guardando:false,
            txt_mensaje:'',
        };
    },
    mounted() {
        setTimeout(() => { const c = this.$refs.nombre; if (c && c.$refs.vsinput) c.$refs.vsinput.focus() }, 200)
        // console.log("Componente NUEVO CURSO", this.libros);
        if (Object.keys(this.editarCurso).length > 0) {
            //si viene la edicion del curso
            this.editando = true
            this.txt_mensaje = "Curso EDITADO correctamente"
            this.curso = {
                idcurso: this.editarCurso.idcurso,
                nombre: this.editarCurso.nombre,
                seccion: this.editarCurso.seccion,
                aula: this.editarCurso.aula,
            }
        } else {
            if (this.libros && this.libros.length > 0 && this.libros[0].nombrelibro) {
                this.txt_mensaje = "Curso creado correctamente"
                const nombreLibro = this.libros[0].nombrelibro;

                // Procesar el nombre del libro
                this.curso.seccion = this.propia ? nombreLibro : this.defaultNombreCurso(nombreLibro);
            };
        }
    },
    methods: {
        defaultNombreCurso(nombreLibro) {
            // Busca el guion en el nombre del libro
            const indiceGuion = nombreLibro.indexOf("-");

            // Si hay un guion, toma la parte después del guion
            if (indiceGuion !== -1) {
                return nombreLibro.substring(indiceGuion + 1).trim();
            }

            // Si no hay guion, devuelve el nombre completo
            return nombreLibro;
        },
        f_guardar_editar() {
            let me = this;
            // Validar los datos
            me.intento = true
            if (!me.curso.nombre || !me.curso.aula) {
                return;
            }
            if (me.guardando) return
            if (!me.libros || !me.libros.length) {
                me.$f_notificacion('Todavía está cargando. Intenta de nuevo en un momento.', 'warning', 'icon-alert-triangle')
                return
            }
            me.guardando = true

            let formData = new FormData();
            me.$vs.loading();
            formData.append("idcurso", me.curso.idcurso);
            formData.append("idusuario", me.docente.idusuario);
            formData.append("nombre", me.curso.nombre);
            formData.append("seccion", me.curso.seccion);
            formData.append("materia", '---');
            formData.append("aula", me.curso.aula);
            formData.append('id_asignatura', this.libros[0].asignatura_idasignatura)
            // if (me.usuario.id_group == 16) {
            //     formData.append('id_asignatura', localStorage.idasignatura)
            // } else {
            //     formData.append("id_asignatura", me.asignaturaSelected.id);
            // }
            this.$http.post(this.$server_url + 'curso', formData)
                .then(function (response) {
                    if(response.data.status == 0){
                      me.$vs.notify({
                          text: response.data.message,
                          color: 'warning',
                          iconPack: 'feather',
                          icon: 'icon-check'
                      })
                      return
                    }
                    me.$emit('cursoCreadoOk', true)
                    me.$f_notificacion(me.txt_mensaje);
                })

                .catch(function (error) {
                    me.$f_notificacion('Error al guardar el curso.', 'danger', 'icon-alert-triangle');
                })
                .finally(function () {
                    me.guardando = false;
                    me.$vs.loading.close();
                })

        }
    }
};
</script>

<style scoped>
/* Solo acomodo; el aspecto lo ponen los componentes Vuexy */
.nc { display: flex; flex-direction: column; gap: 16px; padding: 4px 6px 8px; text-align: left; }
.nc-libro { margin: 0; }
.nc-libro-etiqueta { display: block; font-size: 0.7rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.8; }
.nc-libro-nombre { display: block; font-size: 0.95rem; font-weight: 600; }
.nc-fila { display: flex; gap: 12px; }
.nc-campo { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.nc-campo-grande { flex: 2; min-width: 0; }
.nc-campo-chico { flex: 1; min-width: 0; }
.nc-ayuda { font-size: 0.75rem; opacity: 0.7; }
.nc-acciones { display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px; padding-top: 14px; }
.nc >>> .vs-inputx { width: 100%; }
@media (max-width: 480px) { .nc-fila { flex-direction: column; } }
</style>
