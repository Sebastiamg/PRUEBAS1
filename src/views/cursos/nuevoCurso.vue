<template>
    <form class="nc" novalidate @submit.prevent="f_guardar_editar()">
        <!-- Libro al que pertenece el curso -->
        <div class="nc-libro">
            <span class="nc-libro-icono"><feather-icon :icon="propia ? 'FolderIcon' : 'BookOpenIcon'" svgClasses="w-5 h-5" /></span>
            <div class="nc-libro-texto">
                <span class="nc-libro-etiqueta">{{ propia ? 'Asignatura' : 'Libro' }}</span>
                <span class="nc-libro-nombre">{{ libros && libros[0] ? libros[0].nombrelibro : '' }}</span>
            </div>
        </div>

        <div class="nc-fila">
            <div class="nc-campo nc-campo-grande">
                <label class="nc-label" for="nc-nombre">Nombre del curso *</label>
                <input id="nc-nombre" ref="nombre" v-model="curso.nombre" class="nc-input" :class="{ 'nc-input-error': intento && !curso.nombre }" type="text" maxlength="100" placeholder="Ej.: Octavo" autocomplete="off">
            </div>
            <div class="nc-campo nc-campo-chico">
                <label class="nc-label" for="nc-aula">Paralelo *</label>
                <input id="nc-aula" v-model="curso.aula" class="nc-input" :class="{ 'nc-input-error': intento && !curso.aula }" type="text" maxlength="20" placeholder="Ej.: A" autocomplete="off">
            </div>
        </div>

        <!-- Asignatura propia: el área se puede escribir -->
        <div v-if="propia" class="nc-campo">
            <label class="nc-label" for="nc-area">Área</label>
            <input id="nc-area" v-model="curso.seccion" class="nc-input" type="text" maxlength="100" placeholder="Ej.: Estudios Sociales" autocomplete="off">
            <span class="nc-ayuda">Opcional. Se muestra junto al nombre del curso.</span>
        </div>
        <!-- El área viene del libro: no se edita -->
        <div v-else class="nc-campo">
            <label class="nc-label" for="nc-area">Área</label>
            <div class="nc-bloqueado">
                <input id="nc-area" class="nc-input nc-input-bloqueado" type="text" :value="curso.seccion" readonly tabindex="-1">
                <feather-icon icon="LockIcon" svgClasses="w-4 h-4" class="nc-candado" />
            </div>
            <span class="nc-ayuda">Se toma del libro y no se puede cambiar.</span>
        </div>

        <p v-if="intento && (!curso.nombre || !curso.aula)" class="nc-error" role="alert">Escribe el nombre del curso y el paralelo.</p>

        <div class="nc-acciones">
            <button v-if="$listeners.cancelar" type="button" class="nc-btn nc-btn-sec" @click="$emit('cancelar')">Cancelar</button>
            <button type="submit" class="nc-btn nc-btn-pri" :disabled="guardando">{{ guardando ? 'Guardando…' : (editando ? 'Guardar cambios' : 'Crear curso') }}</button>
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
        this.$nextTick(() => { if (this.$refs.nombre) this.$refs.nombre.focus() })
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
                    me.$f_notificacion('Error al crear el curso.', 'dange', 'alert-triangle');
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
.nc { display: flex; flex-direction: column; gap: 16px; padding: 4px 6px 8px; text-align: left; }
.nc-libro { display: flex; align-items: center; gap: 12px; padding: 10px 12px; background: #f0f9ff; border: 1px solid #e0f2fe; border-radius: 12px; }
.nc-libro-icono { flex-shrink: 0; display: grid; place-items: center; width: 38px; height: 38px; color: #0369a1; background: #fff; border-radius: 10px; }
.nc-libro-texto { display: flex; flex-direction: column; min-width: 0; }
.nc-libro-etiqueta { font-size: 0.7rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #0284c7; }
.nc-libro-nombre { font-size: 0.95rem; font-weight: 600; color: #0f172a; }
.nc-fila { display: flex; gap: 12px; }
.nc-campo { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.nc-campo-grande { flex: 2; }
.nc-campo-chico { flex: 1; }
.nc-label { font-size: 0.8rem; font-weight: 600; color: #475569; }
.nc-input { width: 100%; height: 40px; padding: 9px 12px; font-family: inherit; font-size: 0.9rem; color: #0f172a; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; outline: none; transition: border-color 0.15s ease, box-shadow 0.15s ease; }
.nc-input::placeholder { color: #94a3b8; }
.nc-input:focus { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.nc-input-error { border-color: #ef4444; }
.nc-bloqueado { position: relative; }
.nc-input-bloqueado { padding-right: 36px; color: #64748b; background: #f1f5f9; cursor: not-allowed; }
.nc-input-bloqueado:focus { border-color: #cbd5e1; box-shadow: none; }
.nc-bloqueado .nc-candado { position: absolute !important; display: flex; right: 12px; top: 50%; color: #94a3b8; pointer-events: none; transform: translateY(-50%); }
.nc-ayuda { font-size: 0.75rem; color: #94a3b8; }
.nc-error { margin: 0; padding: 10px 12px; font-size: 0.85rem; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 10px; }
.nc-acciones { display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px; padding-top: 14px; border-top: 1px solid #eef2f7; }
.nc-btn { padding: 9px 18px; font-size: 0.875rem; font-weight: 500; border: 1px solid transparent; border-radius: 10px; cursor: pointer; }
.nc-btn-sec { color: #475569; background: #fff; border-color: #cbd5e1; }
.nc-btn-sec:hover { background: #f8fafc; }
.nc-btn-pri { color: #fff; background: #0284c7; }
.nc-btn-pri:hover:not(:disabled) { background: #0369a1; }
.nc-btn-pri:disabled { opacity: 0.6; cursor: wait; }
@media (max-width: 480px) { .nc-fila { flex-direction: column; } }
</style>
