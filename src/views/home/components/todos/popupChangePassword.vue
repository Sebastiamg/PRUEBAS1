<template>
<div class="max-w-md mx-auto">
    <!-- Aviso -->
    <vs-alert :active="true" color="primary" icon-pack="feather" icon="icon-lock" title="Actualización de contraseña" class="mb-5">
        Su contraseña ha sido restablecida o es su primer inicio de sesión.
        Por seguridad, debe establecer una nueva contraseña.
        Este procedimiento es <strong>obligatorio</strong>.
    </vs-alert>

    <!-- Checklist de políticas -->
    <vx-card card-border no-shadow class="mb-5">
        <div class="grid grid-cols-2 gap-2 text-xs">
            <div v-for="r in listaReglas" :key="r.clave" class="flex items-center">
                <feather-icon :icon="reglas[r.clave] ? 'CheckCircleIcon' : 'XCircleIcon'" svgClasses="w-4 h-4" :class="reglas[r.clave] ? 'text-success' : 'text-grey'" class="mr-2" />
                <span :class="reglas[r.clave] ? 'text-success' : ''">{{ r.texto }}</span>
            </div>
        </div>
    </vx-card>

    <!-- Nueva contraseña -->
    <div class="flex items-end">
        <vs-input class="w-full" label="Nueva contraseña" :type="showPwd ? 'text' : 'password'" icon-pack="feather" icon="icon-lock" icon-no-border
            placeholder="Escribe tu nueva contraseña" v-model="password" @input="evaluarFortaleza" />
        <vs-button class="ml-2" type="flat" radius color="primary" icon-pack="feather" :icon="showPwd ? 'icon-eye' : 'icon-eye-off'"
            :aria-label="showPwd ? 'Ocultar contraseña' : 'Mostrar contraseña'" @click="showPwd = !showPwd"></vs-button>
    </div>

    <!-- Indicador de fortaleza -->
    <div class="flex items-center mt-3 mb-5">
        <vs-progress class="flex-grow" :percent="fortalezaPorcentaje" :color="fortalezaColor"></vs-progress>
        <span class="ml-3 text-xs font-semibold text-right" style="min-width: 80px;" :class="password.length ? 'text-' + fortalezaColor : 'text-grey'">{{ fortalezaTexto }}</span>
    </div>

    <!-- Confirmar contraseña -->
    <div class="flex items-end mb-5">
        <vs-input class="w-full" label="Confirmar contraseña" :type="showRepeat ? 'text' : 'password'" icon-pack="feather" icon="icon-unlock" icon-no-border
            placeholder="Repite tu nueva contraseña" v-model="repeatpassword"
            :danger="!!msg" :danger-text="msg"
            :success="coinciden" success-text="Las contraseñas coinciden" />
        <vs-button class="ml-2" type="flat" radius color="primary" icon-pack="feather" :icon="showRepeat ? 'icon-eye' : 'icon-eye-off'"
            :aria-label="showRepeat ? 'Ocultar contraseña' : 'Mostrar contraseña'" @click="showRepeat = !showRepeat"></vs-button>
    </div>

    <!-- Acciones -->
    <vs-button class="w-full" color="primary" icon-pack="feather" icon="icon-lock" :disabled="!formularioValido" @click="changePassword()">Cambiar contraseña</vs-button>
    <vs-button class="w-full mt-3" type="border" color="danger" icon-pack="feather" icon="icon-log-out" @click="logout()">Salir</vs-button>
</div>
</template>

<script>
export default {
    data() {
        return {
            usuario: [],
            password: '',
            repeatpassword: '',
            msg: '',
            showPwd: false,
            showRepeat: false,
            reglas: {
                longitud: false,
                maximo: false,
                letras: false,
                numero: false,
            },
            listaReglas: [
                { clave: 'longitud', texto: 'Mínimo 8 caracteres' },
                { clave: 'maximo', texto: 'Máximo 64 caracteres' },
                { clave: 'letras', texto: 'Al menos una letra' },
                { clave: 'numero', texto: 'Al menos un número (0-9)' },
            ],
        }
    },
    created() {
        this.usuario = JSON.parse(localStorage.getItem("usuario"))
    },
    mounted() {
        this.password = ''
        this.repeatpassword = ''
    },
    computed: {
        reglasAprobadas() {
            return Object.values(this.reglas).filter(v => v).length;
        },
        fortalezaPorcentaje() {
            if (this.password.length === 0) return 0;
            return (this.reglasAprobadas / 4) * 100;
        },
        // nombre de color Vuexy (sirve para vs-progress y para la clase text-*)
        fortalezaColor() {
            if (this.password.length === 0) return 'primary';
            const c = ['danger', 'warning', 'warning', 'success'];
            return c[Math.max(0, this.reglasAprobadas - 1)] || 'danger';
        },
        fortalezaTexto() {
            if (this.password.length === 0) return 'Escribe tu contraseña';
            const t = ['Muy débil', 'Débil', 'Buena', 'Fuerte ✓'];
            return t[Math.max(0, this.reglasAprobadas - 1)] || 'Muy débil';
        },
        coinciden() {
            return !this.msg && this.repeatpassword.length > 3 && this.repeatpassword === this.password;
        },
        formularioValido() {
            return this.reglasAprobadas === 4 &&
                this.password.trim() !== '' &&
                this.password === this.repeatpassword;
        }
    },
    watch: {
        repeatpassword(val) {
            this.msg = (val.length > 2 && val !== this.password) ?
                'Las contraseñas no coinciden' :
                '';
        },
    },
    methods: {
        evaluarFortaleza() {
            const p = this.password;
            this.reglas.longitud = p.length >= 8;
            this.reglas.maximo = p.length > 0 && p.length <= 64;
            this.reglas.letras = /[a-zA-Z]/.test(p);
            this.reglas.numero = /[0-9]/.test(p);
        },
        changePassword() {
            let me = this;
            if (!me.formularioValido) return;

            let formData = new FormData();
            formData.append('idusuario', me.usuario.idusuario);
            formData.append('password', me.password);

            me.$vs.loading();
            this.$http.post(this.$server_url + 'changePassword', formData)
                .then(res => {
                    me.$vs.loading.close();
                    if (res.data.status === 0) {
                        me.$vs.notify({
                            title: 'No se pudo cambiar',
                            text: res.data.message,
                            color: 'danger',
                            iconPack: 'feather',
                            icon: 'icon-x-circle',
                            time: 7000
                        });
                        return;
                    }
                    localStorage.setItem('usuario', JSON.stringify(res.data.usuario));
                    me.$emit('changeRecarge', true);

                    me.$vs.dialog({
                        type: 'alert',
                        color: 'success',
                        title: 'Contraseña Actualizada',
                        text: 'La contraseña se ha actualizado correctamente. En tu próximo inicio de sesión deberás usar la nueva contraseña para ingresar a la plataforma.',
                        acceptText: 'Aceptar',
                        onAccept: () => {}
                    });
                })
                .catch(() => {
                    me.$vs.loading.close();
                    me.$vs.notify({
                        text: 'Error al procesar la solicitud. Intenta de nuevo.',
                        color: 'danger',
                        iconPack: 'feather',
                        icon: 'icon-x-circle',
                        time: 8000
                    });
                });
        },
        async logout() {
            let me = this;
            if(me.usuario.id_group == 18 || me.usuario.id_group == 19 || me.usuario.id_group == 20 || me.usuario.id_group == 21){
                 this.$router.push('/northospital');
                localStorage.clear();
                location.reload();
            }
            else if(me.usuario.id_group == 16){
                 this.$router.push('/docente/ingreso');
                localStorage.clear();
                location.reload();
                return
            }
            else{
                await this.$store.dispatch('logout');
                window.location.href = '/';
            }
        },
    }
}
</script>
