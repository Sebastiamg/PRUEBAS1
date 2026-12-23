<template>
<div class="perfil-page">
    <div class="perfil-grid">
        <!-- Resumen del usuario -->
        <vx-card class="perfil-resumen">
            <div class="perfil-banda"></div>
            <div class="perfil-avatar-wrap">
                <img v-if="fotoMostrar" :src="fotoMostrar" class="perfil-avatar perfil-avatar-click" alt="Foto de perfil" title="Ver foto" @click="mostrarImagenCompleta(fotoMostrar)" />
                <div v-else class="perfil-avatar perfil-avatar-vacio">
                    <span v-if="iniciales">{{ iniciales }}</span>
                    <i v-else class="feather icon-user"></i>
                </div>
                <label for="profileFile" class="perfil-camara" title="Cambiar foto">
                    <i class="feather icon-camera"></i>
                </label>
                <input type="file" id="profileFile" class="hidden" @change="obtenerImagen" accept="image/png, image/gif, image/jpeg, image/jpg" />
            </div>

            <vs-button type="border" size="small" class="perfil-btn-avatar" icon-pack="feather" icon="icon-smile" @click="mostrarAvatar = true">Crear mi avatar</vs-button>

            <h3 class="perfil-nombre">{{ nombreCompleto }}</h3>
            <span v-if="rol" class="perfil-rol">{{ rol }}</span>

            <div v-if="previewImage && !muyPesado" class="perfil-foto-nueva">
                <p><i class="feather icon-check-circle"></i> Foto lista ({{ pesoArchivo }} MB)</p>
                <small>Presiona <b>Guardar cambios</b> para aplicarla.</small>
                <vs-button @click="cancelarSeleccion" size="small" type="flat" color="danger">Quitar</vs-button>
            </div>
            <p v-else class="perfil-ayuda">PNG, JPG o GIF de hasta {{ limiteMegas }} MB</p>
            <div v-if="msj" class="perfil-error">
                <i class="feather icon-alert-triangle"></i> {{ msj }}
            </div>

            <ul class="perfil-datos">
                <li v-if="usuario.email">
                    <i class="feather icon-mail"></i>
                    <div><small>Correo</small><span>{{ usuario.email }}</span></div>
                </li>
                <li v-if="usuario.cedula">
                    <i class="feather icon-credit-card"></i>
                    <div><small>Cédula</small><span>{{ usuario.cedula }}</span></div>
                </li>
                <li v-if="usuario.nombreInstitucion">
                    <i class="feather icon-home"></i>
                    <div><small>Institución</small><span>{{ usuario.nombreInstitucion }}</span></div>
                </li>
                <li v-if="usuario.ciudad">
                    <i class="feather icon-map-pin"></i>
                    <div><small>Ciudad</small><span>{{ usuario.ciudad }}</span></div>
                </li>
            </ul>
        </vx-card>

        <!-- Formularios -->
        <vx-card class="perfil-form">
            <vs-tabs color="primary">
                <vs-tab label="Mis datos" icon-pack="feather" icon="icon-user">
                    <div class="perfil-tab">
                        <h5 class="perfil-seccion">Información personal</h5>
                        <div class="perfil-campos">
                            <vs-input class="w-full" label="Nombres" v-model="usuario.nombres" />
                            <vs-input class="w-full" label="Apellidos" v-model="usuario.apellidos" />
                            <div>
                                <label class="perfil-label">Fecha de nacimiento</label>
                                <flat-pickr :config="configdateTimePicker" v-model="usuario.fecha_nacimiento" placeholder="Selecciona la fecha" class="perfil-fecha" />
                            </div>
                            <div>
                                <label class="perfil-label">Nacionalidad</label>
                                <v-select :options="nacionalidades" label="nacionalidad" :reduce="item => item.nacionalidad" placeholder="Selecciona tu nacionalidad" v-model="usuario.nacionalidad" />
                            </div>
                            <div>
                                <label class="perfil-label">Género</label>
                                <div class="perfil-radios">
                                    <vs-radio v-model="usuario.sexo" vs-name="radios1" vs-value="hombre">Hombre</vs-radio>
                                    <vs-radio v-model="usuario.sexo" vs-name="radios1" vs-value="mujer">Mujer</vs-radio>
                                </div>
                            </div>
                        </div>

                        <h5 class="perfil-seccion">Contacto</h5>
                        <div class="perfil-campos">
                            <vs-input class="w-full" type="tel" label="Teléfono" v-model="usuario.telefono" />
                            <vs-input class="w-full" type="email" label="Correo (no se puede cambiar)" disabled v-model="usuario.email" />
                        </div>

                        <template v-if="usuario.id_group == 4">
                            <h5 class="perfil-seccion">Mi curso</h5>
                            <div class="perfil-campos">
                                <div>
                                    <label class="perfil-label">Grado</label>
                                    <v-select :options="cursos" :reduce="cursos => cursos" label="nombrenivel" v-model="usuario.curso" />
                                </div>
                                <div>
                                    <label class="perfil-label">Paralelo</label>
                                    <v-select id="paralelo" :options="paralelos" :reduce="paralelos => paralelos" label="descripcion" v-model="usuario.paralelo" />
                                </div>
                            </div>
                        </template>

                        <div v-if="porcentaje > 0" class="mt-4">
                            <vs-progress :percent="porcentaje" color="success">{{ porcentaje }}%</vs-progress>
                        </div>

                        <div class="perfil-acciones">
                            <vs-button @click="guardar" color="primary" icon-pack="feather" icon="icon-save">Guardar cambios</vs-button>
                        </div>
                    </div>
                </vs-tab>

                <vs-tab label="Contraseña" icon-pack="feather" icon="icon-lock">
                    <div class="perfil-tab perfil-tab-pwd">
                        <h5 class="perfil-seccion">Cambiar contraseña</h5>
                        <p class="perfil-ayuda-pwd">Escribe tu contraseña actual y luego la nueva.</p>

                <!-- Contraseña actual -->
                <div class="pwd-perfil-field">
                    <label class="pwd-perfil-label">Contraseña actual</label>
                    <div class="pwd-perfil-input-wrap">
                        <input
                            ref="password_actual"
                            :type="showPasswordActual ? 'text' : 'password'"
                            class="pwd-perfil-input"
                            :class="classvalidar_password_actual ? 'pwd-perfil-input-error' : ''"
                            placeholder="Ingresa tu contraseña actual"
                            v-model="formCambioPassword.password_actual"
                            @input="quitarEspaciosPwd('password_actual')"
                        />
                        <button class="pwd-perfil-toggle" type="button" @click="showPasswordActual = !showPasswordActual">
                            <i :class="showPasswordActual ? 'feather icon-eye' : 'feather icon-eye-off'"></i>
                        </button>
                    </div>
                </div>

                <!-- Checklist -->
                <div class="pwd-perfil-rules" style="margin-bottom: 20px;">
                    <div class="pwd-perfil-rule" :class="reglasPerfil.longitud ? 'ok' : 'fail'">
                        <i :class="reglasPerfil.longitud ? 'feather icon-check-circle' : 'feather icon-circle'"></i>
                        Mínimo 8 caracteres
                    </div>
                    <div class="pwd-perfil-rule" :class="reglasPerfil.maximo ? 'ok' : 'fail'">
                        <i :class="reglasPerfil.maximo ? 'feather icon-check-circle' : 'feather icon-circle'"></i>
                        Máximo 64 caracteres
                    </div>
                    <div class="pwd-perfil-rule" :class="reglasPerfil.letras ? 'ok' : 'fail'">
                        <i :class="reglasPerfil.letras ? 'feather icon-check-circle' : 'feather icon-circle'"></i>
                        Al menos una letra
                    </div>
                    <div class="pwd-perfil-rule" :class="reglasPerfil.numero ? 'ok' : 'fail'">
                        <i :class="reglasPerfil.numero ? 'feather icon-check-circle' : 'feather icon-circle'"></i>
                        Al menos un número (0-9)
                    </div>
                </div>

                <!-- Nueva contraseña -->
                <div class="pwd-perfil-field">
                    <label class="pwd-perfil-label">Nueva contraseña</label>
                    <div class="pwd-perfil-input-wrap">
                        <input
                            ref="password_nuevo"
                            :type="showPasswordNuevo ? 'text' : 'password'"
                            class="pwd-perfil-input"
                            :class="classvalidar_password_nuevo ? 'pwd-perfil-input-error' : ''"
                            placeholder="Ingresa tu nueva contraseña"
                            v-model="formCambioPassword.password_nuevo"
                            @input="evaluarFortalezaPerfil"
                        />
                        <button class="pwd-perfil-toggle" type="button" @click="showPasswordNuevo = !showPasswordNuevo">
                            <i :class="showPasswordNuevo ? 'feather icon-eye' : 'feather icon-eye-off'"></i>
                        </button>
                    </div>

                    <!-- Barra de fortaleza -->
                    <div class="pwd-perfil-strength-wrap" style="margin-top: 5px; margin-bottom: 15px;">
                        <div class="pwd-perfil-bar">
                            <div class="pwd-perfil-bar-fill" :style="{ width: fortalezaPerfilPct + '%', background: fortalezaPerfilColor }"></div>
                        </div>
                        <span class="pwd-perfil-bar-label" :style="{ color: fortalezaPerfilColor }">{{ fortalezaPerfilTexto }}</span>
                    </div>
                </div>

                <!-- Confirmar nueva contraseña -->
                <div class="pwd-perfil-field">
                    <label class="pwd-perfil-label">Confirmar nueva contraseña</label>
                    <div class="pwd-perfil-input-wrap">
                        <input
                            ref="password_confirm"
                            :type="showPasswordConfirm ? 'text' : 'password'"
                            class="pwd-perfil-input"
                            :class="{
                                'pwd-perfil-input-error': formCambioPassword.password_confirm.length > 2 && formCambioPassword.password_confirm !== formCambioPassword.password_nuevo,
                                'pwd-perfil-input-ok': formCambioPassword.password_confirm.length > 2 && formCambioPassword.password_confirm === formCambioPassword.password_nuevo
                            }"
                            placeholder="Confirma tu nueva contraseña"
                            v-model="formCambioPassword.password_confirm"
                        />
                        <button class="pwd-perfil-toggle" type="button" @click="showPasswordConfirm = !showPasswordConfirm">
                            <i :class="showPasswordConfirm ? 'feather icon-eye' : 'feather icon-eye-off'"></i>
                        </button>
                    </div>
                    <p v-if="formCambioPassword.password_confirm.length > 2 && formCambioPassword.password_confirm !== formCambioPassword.password_nuevo" class="pwd-perfil-msg-error">
                        <i class="feather icon-alert-triangle"></i> Las contraseñas no coinciden
                    </p>
                    <p v-if="formCambioPassword.password_confirm.length > 2 && formCambioPassword.password_confirm === formCambioPassword.password_nuevo" class="pwd-perfil-msg-ok">
                        <i class="feather icon-check-circle"></i> Las contraseñas coinciden
                    </p>
                </div>

                <!-- Botón -->
                <button
                    class="pwd-perfil-btn"
                    :class="formularioPerfilValido ? 'pwd-perfil-btn-active' : 'pwd-perfil-btn-disabled'"
                    :disabled="!formularioPerfilValido"
                    @click="Confirmar_cambio_password()">
                    <i class="feather icon-key"></i>
                    Confirmar cambio de contraseña
                </button>
                    </div>
                </vs-tab>
            </vs-tabs>
        </vx-card>
    </div>

    <creador-avatar :activo.sync="mostrarAvatar" :sexo="usuario.sexo" @usar="usarAvatar" />

    <!-- Modal Imagen -->
    <vs-popup class="image-modal" title="Foto de Perfil" :active.sync="mostrarModal">
        <div class="text-center p-4">
            <img :src="imagenModal" class="max-w-full max-h-96 mx-auto rounded-lg shadow-lg" alt="Foto de perfil completa" />
            <div class="mt-4">
                <vs-button @click="mostrarModal = false" color="primary">Cerrar</vs-button>
            </div>
        </div>
    </vs-popup>
</div>
</template>

<script>
import flatPickr from 'vue-flatpickr-component';
import vSelect from 'vue-select'
import 'vue-select/dist/vue-select.css';
import VueDocPreview from 'vue-doc-preview'
import Vue from 'vue'
import axios from 'axios'
import vue2Dropzone from 'vue2-dropzone'
import 'vue2-dropzone/dist/vue2Dropzone.min.css'
import nacionalidades from './nacionalidades.json';
import CreadorAvatar from '@/components/perfil/CreadorAvatar.vue';
Vue.use(axios)
export default {
    components: {
        'v-select': vSelect,
        vueDropzone: vue2Dropzone,
        VueDocPreview,
        flatPickr,
        CreadorAvatar
    },
    data() {
        return {
            file: null,
            user: [],
            usuario: [],
            error: '',
            password: '',
            passwordc: '',
            btn: true,
            ciudad: [],
            instituciones: [],
            idregion: '',
            idciudad: '',
            ciudadSelect: '',
            institucion_estudiante: [],
            configdateTimePicker: {
                enableTime: true,
                dateFormat: 'Y-m-d'
            },
            paralelos: [],
            cursos: [],
            nacionalidades: [],
            // Variables para la funcionalidad de preview de imagen
            limiteMegas: 2,
            porcentaje: 0,
            pesoArchivo: '',
            muyPesado: false,
            msj: '',
            previewImage: null,
            selectedFileName: '',
            // Variables para el modal de imagen
            mostrarModal: false,
            mostrarAvatar: false,
            imagenModal: '',
            formCambioPassword: {
                password_actual: '',
                password_nuevo: '',
                password_confirm: ''
            },
            // Toggle visibilidad contraseñas
            showPasswordActual:  false,
            showPasswordNuevo:   false,
            showPasswordConfirm: false,
            // Validación class (error flash)
            classvalidar_password_actual:  '',
            classvalidar_password_nuevo:   '',
            classvalidar_password_confirm: '',
            // Contraseña (Perfil)
            reglasPerfil: {
                longitud:  false,
                maximo:    false,
                letras:    false,
                numero:    false,
            },
        }
    },
    created() {
        this.nacionalidades = nacionalidades;
        this.infoRegistro();
        this.user = JSON.parse(localStorage.getItem('usuario'));
        this.institucion_estudiante = {
            idInstitucion: this.usuario.institucion_idInstitucion,
            nombreInstitucion: this.usuario.nombreInstitucion
        }
    },
    mounted() {
        let me = this;
        me.getCiudadSelect();
        me.getInstituciones();
        me.userInfo();
    },
    computed: {
        fotoMostrar() {
            if (this.previewImage && !this.muyPesado) return this.previewImage;
            const foto = this.usuario.foto_user;
            return foto && foto !== 'default.png' ? this.$data_url + 'archivos/perfil/' + foto : '';
        },
        nombreCompleto() {
            return [this.usuario.nombres, this.usuario.apellidos].filter(Boolean).join(' ');
        },
        iniciales() {
            return [this.usuario.nombres, this.usuario.apellidos]
                .map(t => String(t || '').trim().charAt(0))
                .join('')
                .toUpperCase();
        },
        rol() {
            const roles = { 1: 'Administrador', 4: 'Estudiante', 5: 'PostVenta', 6: 'Docente' };
            return roles[this.usuario.id_group] || '';
        },
        activeUserInfo() {
            return this.$store.state.AppActiveUser
        },
        reglasPerfilAprobadas() {
            return Object.values(this.reglasPerfil).filter(v => v).length;
        },
        fortalezaPerfilPct() {
            if (this.formCambioPassword.password_nuevo.length === 0) return 0;
            return (this.reglasPerfilAprobadas / 4) * 100;
        },
        fortalezaPerfilColor() {
            if (this.formCambioPassword.password_nuevo.length === 0) return '#cbd5e1';
            const c = ['#ef4444', '#f97316', '#eab308', '#22c55e'];
            return c[Math.max(0, this.reglasPerfilAprobadas - 1)] || '#ef4444';
        },
        fortalezaPerfilTexto() {
            if (this.formCambioPassword.password_nuevo.length === 0) return 'Escribe tu contraseña';
            const t = ['Muy débil', 'Débil', 'Buena', 'Fuerte ✓'];
            return t[Math.max(0, this.reglasPerfilAprobadas - 1)] || 'Muy débil';
        },
        formularioPerfilValido() {
            return this.reglasPerfilAprobadas === 4
                && this.formCambioPassword.password_actual.trim() !== ''
                && this.formCambioPassword.password_nuevo === this.formCambioPassword.password_confirm;
        }
    },
    methods: {
        quitarEspaciosPwd(campo) {
            if (this.formCambioPassword[campo] !== undefined) {
                this.formCambioPassword[campo] = this.formCambioPassword[campo].replace(/\s/g, '');
            }
        },
        quitarEspacios(campo) {
            if (this.formCambioPassword[campo]) {
                this.formCambioPassword[campo] = this.formCambioPassword[campo].replace(/\s/g, '');
            }
        },
        evaluarFortalezaPerfil() {
            const p = this.formCambioPassword.password_nuevo;
            this.reglasPerfil.longitud  = p.length >= 8;
            this.reglasPerfil.maximo    = p.length > 0 && p.length <= 64;
            this.reglasPerfil.letras    = /[a-zA-Z]/.test(p);
            this.reglasPerfil.numero    = /[0-9]/.test(p);
        },
        validarcampo_password_actual(textonotify) {
            let me = this;
            if (me.$refs.password_actual) me.$refs.password_actual.focus();
            me.classvalidar_password_actual = 'stylevalidar';
            me.$vs.notify({
                text: textonotify,
                color: 'warning',
                iconPack: 'feather',
                icon: 'icon-alert-triangle',
                time: 8000
            });
            setTimeout(() => { me.classvalidar_password_actual = ''; }, 1500);
        },
        validarcampo_password_nuevo() {
            let me = this;
            if (me.$refs.password_nuevo) me.$refs.password_nuevo.focus();
            me.classvalidar_password_nuevo = 'stylevalidar';
            me.$vs.notify({
                text: 'Ingresa tu contraseña nueva.',
                color: 'warning',
                iconPack: 'feather',
                icon: 'icon-alert-triangle',
                time: 8000
            });
            setTimeout(() => { me.classvalidar_password_nuevo = ''; }, 1500);
        },
        validarcampo_password_confirm() {
            let me = this;
            if (me.$refs.password_confirm) me.$refs.password_confirm.focus();
            me.classvalidar_password_confirm = 'stylevalidar';
            me.$vs.notify({
                text: 'Confirma tu contraseña nueva.',
                color: 'warning',
                iconPack: 'feather',
                icon: 'icon-alert-triangle',
                time: 8000
            });
            setTimeout(() => { me.classvalidar_password_confirm = ''; }, 1500);
        },
        validar_passwords_no_coinciden() {
            let me = this;
            if (me.$refs.password_confirm) me.$refs.password_confirm.focus();
            me.classvalidar_password_confirm = 'stylevalidar';
            me.classvalidar_password_nuevo   = 'stylevalidar';
            me.$vs.notify({
                text: 'Las contraseñas no coinciden. Verifica e inténtalo nuevamente.',
                color: 'danger',
                iconPack: 'feather',
                icon: 'icon-x-circle',
                time: 8000
            });
            setTimeout(() => {
                me.classvalidar_password_confirm = '';
                me.classvalidar_password_nuevo   = '';
            }, 1500);
        },
        validar_password_repetido(mensaje) {
            let me = this;
            if (me.$refs.password_nuevo) me.$refs.password_nuevo.focus();
            me.classvalidar_password_nuevo   = 'stylevalidar';
            me.classvalidar_password_confirm = 'stylevalidar';
            me.$vs.notify({
                text: mensaje,
                color: 'warning',
                iconPack: 'feather',
                icon: 'icon-alert-triangle',
                time: 8000
            });
            setTimeout(() => {
                me.classvalidar_password_nuevo   = '';
                me.classvalidar_password_confirm = '';
            }, 1500);
        },
        validar_password_minima_longitud() {
            let me = this;
            if (me.$refs.password_nuevo) me.$refs.password_nuevo.focus();
            me.classvalidar_password_nuevo = 'stylevalidar';
            me.$vs.notify({
                text: 'La contraseña nueva debe tener al menos 8 caracteres.',
                color: 'warning',
                iconPack: 'feather',
                icon: 'icon-alert-triangle',
                time: 8000
            });
            setTimeout(() => { me.classvalidar_password_nuevo = ''; }, 1500);
        },
        infoRegistro() {
            let me = this;
            this.$http.get(this.$server_url + 'infoRegistro')
                .then(function (res) {
                    me.paralelos = res.data.paralelos
                    me.cursos = res.data.cursos

                })
                .catch(function (error) {
                    console.log(error + ' error');

                })
        },
        userInfo() {
            let me = this;
            this.$http.get(this.$server_url + 'userInformacion?idusuario=' + me.user.idusuario)
                .then(function (res) {
                    me.usuario = res.data[0]
                    me.usuario.curso = {
                        orden: me.usuario.curso,
                        nombrenivel: me.usuario.nombrenivel
                    };
                    me.usuario.paralelo = {
                        paralelo_id: me.usuario.paralelo,
                        descripcion: me.usuario.descripcion
                    };

                })
                .catch(function (error) {
                    console.log(error + ' error');

                })
        },
        verificar() {
            var n = this.password.localeCompare(this.passwordc);
            if (n == 0) {
                this.btn = false;
                this.error = ""
            } else {
                this.btn = true;
                this.error = "Contraseñas no coinciden"
            }
        },
        async guardar() {
            let me = this

            if (me.usuario.nombres.length >= 200 && me.usuario.nombres !== '') {
                me.$vs.notify({
                    color: 'warning',
                    title: 'Mensaje',
                    text: 'Los nombres no pueden un maximo de 200 caracteres'
                })
                return false;
            }

            if (me.usuario.apellidos && me.usuario.apellidos.length >= 200) {
                me.$vs.notify({
                    color: 'warning',
                    title: 'Mensaje',
                    text: 'Los apellidos no pueden tener más de 200 caracteres'
                });
                return false;
            }

            // Validación para que teléfono tenga solo números
            if (me.usuario.telefono && !/^\d+$/.test(me.usuario.telefono)) {
                me.$vs.notify({
                    color: 'warning',
                    title: 'Error',
                    text: 'El teléfono solo puede contener números'
                });
                return false;
            }
            if (me.usuario.telefono && me.usuario.telefono.length > 15) {
                me.$vs.notify({
                    color: 'warning',
                    title: 'Mensaje',
                    text: 'El teléfono no puede tener más de 15 caracteres'
                });
                return false;
            }

            let formData = new FormData();
            // Solo agregar archivo si se seleccionó uno nuevo
            if (me.file) {
                formData.append('archivo', me.file);
            }
            formData.append('idusuario', this.usuario.idusuario);
            formData.append('nombres', this.usuario.nombres);
            formData.append('apellidos', this.usuario.apellidos);
            formData.append('telefono', this.usuario.telefono || '');
            formData.append('nacionalidad', this.usuario.nacionalidad || '');
            formData.append('fecha_nacimiento', this.usuario.fecha_nacimiento || '');

            if (this.usuario.curso == null || this.usuario.curso == undefined || this.usuario.curso == "") {

            } else {
                formData.append('curso', this.usuario.curso.orden);
            }
            if (this.usuario.paralelo == null || this.usuario.paralelo == undefined || this.usuario.paralelo == "") {

            } else {
                formData.append('paralelo', this.usuario.paralelo.paralelo_id);
            }
            formData.append('genero', this.usuario.sexo || '');
            me.$vs.loading();

            axios.post(this.$data_url + 'api/perfil', formData)
                .then(function (response) {

                    me.file = '';
                    me.$vs.loading.close();
                    localStorage.setItem('usuario', JSON.stringify(response.data[0]));

                    location.reload();
                    me.userInfo()
                })
                .catch(function (error) {
                    me.$vs.loading.close();

                    if (error.response) {
                        const status = error.response.status;
                        let errorMsg = "Error al procesar la solicitud.";

                        if (error.response.data.message) {
                            // Si hay message lo usamos
                            errorMsg = error.response.data.message;
                        }

                        if (error.response.data.errors) {
                            // Si hay errors (objeto con arrays), lo convertimos a texto plano
                            errorMsg = Object.values(error.response.data.errors)
                                .flat()
                                .join(", ");
                        }

                        // Puedes añadir chequeos específicos por status si quieres, ejemplo:
                        if (status === 412) {
                            errorMsg = error.response.data.message || errorMsg;
                        }

                        me.$vs.notify({
                            color: status >= 400 && status < 500 ? 'danger' : 'warning',
                            title: status === 412 ? 'Validación Fallida' : `Error ${status}`,
                            text: errorMsg
                        });

                        console.error("Error del servidor:", status, error.response.data);

                    } else if (error.request) {
                        me.$vs.notify({
                            color: 'danger',
                            title: 'Error de Red',
                            text: 'No hay respuesta del servidor.'
                        });
                        console.error("Sin respuesta:", error.request);

                    } else {
                        me.$vs.notify({
                            color: 'danger',
                            title: 'Error inesperado',
                            text: 'Error inesperado: ' + error.message
                        });
                        console.error("Error desconocido:", error);
                    }
                });

        },
        obtenerImagen(e) {
            let me = this;
            me.file = e.target.files[0];

            if (!me.file) {
                me.previewImage = null;
                me.selectedFileName = '';
                return;
            }

            // Guardar el nombre del archivo
            me.selectedFileName = me.file.name;

            // Crear preview de la imagen
            const reader = new FileReader();
            reader.onload = function (event) {
                me.previewImage = event.target.result;
            };
            reader.readAsDataURL(me.file);

            // Validar tamaño
            me.muyPesado = false;
            me.msj = '';
            me.pesoArchivo = (me.file.size / (1024 * 1024)).toFixed(2); // Convertir a MB

            if (me.pesoArchivo > me.limiteMegas) {
                me.muyPesado = true;
                me.msj = `El archivo pesa ${me.pesoArchivo} MB y excede el límite de ${me.limiteMegas} MB permitido`;
                me.previewImage = null; // No mostrar preview si es muy pesado
            }
        },
        usarAvatar({ file, url }) {
            // Queda como foto pendiente: se sube con "Guardar cambios"
            this.file = file;
            this.previewImage = url;
            this.selectedFileName = file.name;
            this.pesoArchivo = (file.size / (1024 * 1024)).toFixed(2);
            this.muyPesado = false;
            this.msj = '';
            document.getElementById('profileFile').value = '';
        },
        cancelarSeleccion() {
            let me = this;
            me.file = null;
            me.previewImage = null;
            me.selectedFileName = '';
            me.msj = '';
            me.muyPesado = false;
            me.pesoArchivo = '';
            // Limpiar el input file
            document.getElementById('profileFile').value = '';
        },
        getInstituciones() {
            let me = this;
            this.$http.get(this.$server_url + 'selectInstitucion?idregion=' + me.idregion + '&idciudad=' + me.idciudad)
                .then(function (response) {
                    me.instituciones = response.data;
                })
                .catch(function (error) {})
        },
        getInstitucion() {
            let me = this;
            me.institucion_estudiante = []
            this.$http.get(this.$server_url + 'selectInstitucion?idregion=' + me.idregion + '&idciudad=' + me.idciudad)
                .then(function (response) {
                    me.instituciones = response.data;
                    // console.log( me.instituciones )
                })
                .catch(function (error) {})
        },
        async getCiudadSelect() {
            let me = this;
            this.$http.get(this.$server_url + "ciudad").then(function (response) {
                me.ciudad = response.data
            });
        },
        mostrarImagenCompleta(imagenUrl) {
            this.imagenModal = imagenUrl;
            this.mostrarModal = true;
        },
        async Confirmar_cambio_password() {
            let me = this;
            return new Promise((resolve, reject) => {

                if (me.formCambioPassword.password_actual === '' || me.formCambioPassword.password_actual === null || me.formCambioPassword.password_actual === 0) {
                    me.validarcampo_password_actual('Ingresa tu contraseña actual antes de cambiarla.');
                    return;
                }
                if (me.formCambioPassword.password_nuevo === '' || me.formCambioPassword.password_nuevo === null || me.formCambioPassword.password_nuevo === 0) {
                    me.validarcampo_password_nuevo();
                    return;
                }
                if (me.formCambioPassword.password_confirm === '' || me.formCambioPassword.password_confirm === null || me.formCambioPassword.password_confirm === 0) {
                    me.validarcampo_password_confirm();
                    return;
                }
                // 🔹 Validar longitud mínima (6 caracteres)
                if (me.formCambioPassword.password_nuevo.length < 6) {
                    me.validar_password_minima_longitud();
                    return;
                }
                // 🔸 Nueva validación: comprobar si las contraseñas coinciden
                if (me.formCambioPassword.password_nuevo !== me.formCambioPassword.password_confirm) {
                    me.validar_passwords_no_coinciden();
                    return;
                }
                let data_Guardado = {
                    idusuario: me.user.idusuario,
                    password_actual: me.formCambioPassword.password_actual,
                    password_nuevo: me.formCambioPassword.password_nuevo,
                    password_confirm: me.formCambioPassword.password_confirm
                };

                // Mostrar loading
                me.$vs.loading();

                me.$http.post(me.$server_url + 'actualizarPassword_PerfilUser', data_Guardado)
                    .then(response => {
                                me.$vs.loading.close(); // Quitar loading al responder

                                if (response.data.status == 1) {
                                    me.$vs.notify({
                                        text: 'Contraseña cambiada con éxito.',
                                        color: 'success',
                                        iconPack: 'feather',
                                        icon: 'icon-check',
                                        time: 8000
                                    })
                                    me.formCambioPassword.password_actual = '';
                                    me.formCambioPassword.password_nuevo = '';
                                    me.formCambioPassword.password_confirm = '';
                                    // Mostrar modal de éxito
                                    me.$vs.dialog({
                                        type: 'alert',
                                        color: 'success',
                                        title: 'Contraseña Actualizada',
                                        text: 'La contraseña se ha actualizado correctamente. En tu próximo inicio de sesión deberás usar la nueva contraseña para ingresar a la plataforma.',
                                        acceptText: 'Aceptar',
                                        onAccept: () => {}
                                    });
                                    resolve();
                                } else if (response.data.status == 2) {
                                    me.validarcampo_password_actual('La contraseña actual no es correcta.');
                                    reject("Confirmar_cambio_password else 2", response.data.message);
                                } else if (response.data.status == 3) {
                                    me.validar_password_repetido(response.data.message);
                                    reject("Confirmar_cambio_password else 2", response.data.message);
                                } else {
                                    me.$vs.notify({
                                        title: 'Advertencia',
                                        text: response.data.message,
                                        color: 'warning',
                                        iconPack: 'feather',
                                        icon: 'icon-triangle',
                                        time: 8000
                                    });
                                    reject("Confirmar_cambio_password else", response.data.message);
                                }
                            })
                            .catch(error => {
                                me.$vs.loading.close(); // Quitar loading en caso de error
                                console.error('Error al cambiar la contraseña:', error);
                                me.$vs.notify({
                                    title: 'Error',
                                    text: 'Error al cambiar la contraseña.',
                                    color: 'danger',
                                    iconPack: 'feather',
                                    icon: 'icon-alert-circle'
                                });
                                reject("Confirmar_cambio_password catch", error);
                            });
            });
        },
    },
}
</script>

<style>
/* ─── Mi Perfil ─── */
.perfil-grid {
    display: grid;
    grid-template-columns: 19rem minmax(0, 1fr);
    gap: 1.5rem;
    align-items: start;
}
.perfil-resumen { text-align: center; overflow: hidden; }
.perfil-banda {
    height: 6rem;
    margin: -1.5rem -1.5rem 0;
    background: rgb(var(--vs-primary));
}
.perfil-avatar-wrap {
    position: relative;
    width: 8rem;
    height: 8rem;
    margin: -4rem auto 1rem;
}
.perfil-avatar {
    width: 8rem;
    height: 8rem;
    border-radius: 50%;
    object-fit: cover;
    border: 0.3rem solid #fff;
    box-shadow: 0 0.25rem 0.75rem rgba(15, 23, 42, 0.18);
    background: #fff;
}
.perfil-avatar-click { cursor: zoom-in; }
.perfil-avatar-vacio {
    display: flex;
    align-items: center;
    justify-content: center;
    background: #eff6ff;
    color: rgb(var(--vs-primary));
    font-size: 2.25rem;
    font-weight: 700;
}
.perfil-camara {
    position: absolute;
    right: 0;
    bottom: 0.25rem;
    width: 2.4rem;
    height: 2.4rem;
    border-radius: 50%;
    border: 0.2rem solid #fff;
    background: rgb(var(--vs-primary));
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
}
.perfil-camara:hover { filter: brightness(1.1); }
.perfil-btn-avatar { margin: 0 auto 0.75rem; }
.perfil-nombre {
    font-size: 1.25rem;
    font-weight: 700;
    text-transform: capitalize;
    word-break: break-word;
}
.perfil-rol {
    display: inline-block;
    margin-top: 0.4rem;
    padding: 0.2rem 0.8rem;
    border-radius: 1rem;
    background: rgba(var(--vs-primary), 0.12);
    color: rgb(var(--vs-primary));
    font-size: 0.8rem;
    font-weight: 600;
}
.perfil-ayuda { margin-top: 0.75rem; font-size: 0.75rem; color: #94a3b8; }
.perfil-foto-nueva { margin-top: 0.75rem; }
.perfil-foto-nueva p { color: #16a34a; font-weight: 600; }
.perfil-foto-nueva small { display: block; color: #64748b; }
.perfil-foto-nueva .vs-button { margin: 0.25rem auto 0; }
.perfil-error {
    margin-top: 0.75rem;
    padding: 0.6rem;
    border-radius: 0.5rem;
    background: #fee2e2;
    color: #b91c1c;
    font-size: 0.8rem;
}
.perfil-datos {
    margin-top: 1.25rem;
    border-top: 1px solid rgba(148, 163, 184, 0.3);
    text-align: left;
}
.perfil-datos li { display: flex; align-items: center; gap: 0.75rem; margin-top: 1rem; }
.perfil-datos li > i { font-size: 1.1rem; color: rgb(var(--vs-primary)); }
.perfil-datos li > div { min-width: 0; }
.perfil-datos small { display: block; font-size: 0.7rem; color: #94a3b8; text-transform: uppercase; }
.perfil-datos span { display: block; word-break: break-word; font-size: 0.9rem; }
.perfil-tab { padding: 0.5rem 0.25rem; }
.perfil-tab-pwd { max-width: 34rem; margin: 0 auto; }
.perfil-seccion {
    margin: 1.25rem 0 1rem;
    padding-bottom: 0.5rem;
    border-bottom: 1px solid rgba(148, 163, 184, 0.3);
    font-weight: 700;
}
.perfil-campos {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.1rem 1.25rem;
    align-items: end;
}
.perfil-label,
.perfil-form .vs-input--label { display: block; font-size: 0.85rem; margin-bottom: 0.25rem; }
.perfil-fecha {
    width: 100%;
    height: 2.4rem;
    padding: 0 0.75rem;
    border: 1px solid rgba(0, 0, 0, 0.2);
    border-radius: 5px;
    background: transparent;
    color: inherit;
}
.perfil-radios { display: flex; align-items: center; gap: 1.5rem; height: 2.4rem; }
.perfil-ayuda-pwd { margin-bottom: 1rem; color: #64748b; }
.perfil-acciones { display: flex; justify-content: flex-end; margin-top: 1.75rem; }

.theme-dark .perfil-avatar,
.theme-dark .perfil-camara { border-color: #10163a; }
.theme-dark .perfil-fecha { border-color: rgba(255, 255, 255, 0.2); }
.theme-dark .perfil-page .pwd-perfil-input,
.theme-dark .perfil-page .pwd-perfil-rules { background: #10163a; border-color: #414561; color: #c2c6dc; }

@media (max-width: 62rem) {
    .perfil-grid { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 40rem) {
    .perfil-campos { grid-template-columns: minmax(0, 1fr); }
    .perfil-acciones .vs-button { width: 100%; }
}

/* Estilo para el modal de imagen */
.image-modal .vs-popup {
    max-width: 90vw;
    max-height: 90vh;
}

.image-modal .vs-popup--content {
    padding: 0;
}

.stylevalidar {
    /* border: 2px solid #00f; */
    box-shadow: 0px 0px 2px 4px #ff0000;
    border-radius: 5px;
}

.pwd-perfil-field {
    margin-bottom: 16px;
}
.pwd-perfil-label {
    display: block;
    font-size: 11px;
    font-weight: 700;
    color: #475569;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 6px;
}
.pwd-perfil-input-wrap {
    position: relative;
}
.pwd-perfil-input {
    width: 100%;
    padding: 11px 42px 11px 14px;
    border: 1.5px solid #cbd5e1;
    border-radius: 10px;
    font-size: 14px;
    background: #f8fafc;
    color: #1e293b;
    outline: none;
    transition: border-color 0.2s, box-shadow 0.2s;
    box-sizing: border-box;
}
.pwd-perfil-input:focus {
    border-color: #2563eb;
    background: #fff;
    box-shadow: 0 0 0 3px rgba(37,99,235,0.12);
}
.pwd-perfil-input-error { border-color: #ef4444 !important; box-shadow: 0 0 0 3px rgba(239,68,68,0.12) !important; }
.pwd-perfil-input-ok    { border-color: #22c55e !important; box-shadow: 0 0 0 3px rgba(34,197,94,0.12)  !important; }
.pwd-perfil-toggle {
    position: absolute;
    right: 12px;
    top: 50%;
    transform: translateY(-50%);
    background: none;
    border: none;
    cursor: pointer;
    color: #94a3b8;
    font-size: 14px;
    transition: color 0.2s;
    padding: 0;
}
.pwd-perfil-toggle:hover { color: #2563eb; }
.pwd-perfil-strength-wrap {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 8px;
}
.pwd-perfil-bar {
    flex: 1;
    height: 5px;
    background: #e2e8f0;
    border-radius: 10px;
    overflow: hidden;
}
.pwd-perfil-bar-fill {
    height: 100%;
    border-radius: 10px;
    transition: width 0.35s ease, background 0.35s ease;
}
.pwd-perfil-bar-label {
    font-size: 11px;
    font-weight: 700;
    min-width: 68px;
    text-align: right;
    transition: color 0.3s;
}
.pwd-perfil-rules {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 10px 14px;
    margin-top: 8px;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 5px 10px;
}
.pwd-perfil-rule {
    font-size: 11px;
    font-weight: 500;
    display: flex;
    align-items: center;
    gap: 5px;
    transition: color 0.2s;
}
.pwd-perfil-rule.ok   { color: #16a34a; }
.pwd-perfil-rule.fail { color: #94a3b8; }
.pwd-perfil-msg-error {
    margin: 5px 0 0;
    font-size: 11px;
    color: #ef4444;
    font-weight: 500;
    display: flex;
    align-items: center;
    gap: 4px;
}
.pwd-perfil-msg-ok {
    margin: 5px 0 0;
    font-size: 11px;
    color: #22c55e;
    font-weight: 500;
    display: flex;
    align-items: center;
    gap: 4px;
}
.pwd-perfil-btn {
    width: 100%;
    padding: 13px;
    border: none;
    border-radius: 10px;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    transition: all 0.25s ease;
    margin-top: 4px;
}
.pwd-perfil-btn-active {
    background: rgb(var(--vs-primary));
    color: white;
    box-shadow: 0 4px 14px rgba(37,99,235,0.35);
}
.pwd-perfil-btn-active:hover {
    transform: translateY(-1px);
    box-shadow: 0 6px 18px rgba(37,99,235,0.45);
}
.pwd-perfil-btn-disabled {
    background: #e2e8f0;
    color: #94a3b8;
    cursor: not-allowed;
}
.pwd-perfil-note {
    text-align: center;
    font-size: 11px;
    color: #515964;
    font-weight: 500;
    margin-top: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
}
</style>
