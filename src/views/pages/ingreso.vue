<template>
<div class="page-login" id="page-login">
    <div class="container">

        <!-- ─── PANEL DE MARCA (izquierda) ─── -->
        <div class="brand-panel">
            <div class="bp-glow g1"></div>
            <div class="bp-glow g2"></div>

            <div class="bp-top">
                <img :src="logoBlanco" alt="Prolipa" class="bp-logo" />
            </div>

            <div class="bp-texto">
                <h1 class="bp-titular">Tus libros, tus clases y tu gestión en un solo lugar.</h1>
                <p class="bp-sub">Ingresa con tu usuario de Prolipa y continúa donde lo dejaste.</p>
            </div>

            <!-- Mosaico de portadas que sube despacio -->
            <div class="bp-mosaico" aria-hidden="true">
                <div class="bp-cols">
                    <div v-for="(col, i) in columnas" :key="i" class="bp-col" :class="'c' + i">
                        <img v-for="(src, j) in col.concat(col)" :key="j" :src="src" alt="" loading="lazy"
                            @error="$event.target.style.display = 'none'" />
                    </div>
                </div>
                <div class="bp-fade bp-fade-top"></div>
                <div class="bp-fade bp-fade-bottom"></div>
            </div>

            <img src="/erik/login-eri.webp" class="bp-eri" alt="Eri, tu asistente Prolipa" />
            <p class="bp-pie">© {{ new Date().getFullYear() }} Prolipa · Vanguardia en educación</p>
        </div>

        <!-- ─── PANEL DE CONTENIDO (derecha) ─── -->
        <div class="content-panel">

            <!-- Barra superior (solo en modo registro) -->
            <div class="back-bar">
                <button class="back-btn" @click="sign_in_btn()">
                    <i class="feather icon-arrow-left"></i>
                    Volver al inicio de sesión
                </button>
                <span class="back-brand">
                    <i class="feather icon-book-open"></i> Prolipa
                </span>
            </div>

            <!-- FORMULARIO LOGIN -->
            <div class="sign-in-panel">
                <div class="login-card">
                    <img :src="logoNav" alt="Prolipa" class="lc-main-logo lc-logo-movil" />

                    <div class="lc-tarjeta">
                        <h2 class="lc-title">Bienvenido</h2>
                        <p class="lc-sub">Ingresa con tu usuario y contraseña.</p>

                        <div v-if="errors" class="lc-error">
                            <i class="feather icon-alert-circle"></i> {{ errors }}
                        </div>

                        <label class="lc-label">Usuario</label>
                        <div class="lf-wrap" :class="{'lf-active': focusEmail}">
                            <i class="feather icon-user lf-ico"></i>
                            <input class="lf-inp" type="text" v-model="user.email" placeholder="Tu usuario" autofocus
                                autocomplete="username" autocapitalize="none" spellcheck="false" v-on:keyup.enter="login"
                                @focus="focusEmail=true" @blur="focusEmail=false" />
                        </div>

                        <label class="lc-label">Contraseña</label>
                        <div class="lf-wrap" :class="{'lf-active': focusPass}">
                            <i class="feather icon-lock lf-ico"></i>
                            <input class="lf-inp" :type="showPassword ? 'text' : 'password'" autocomplete="current-password"
                                v-on:keyup.enter="login" v-model="user.password" placeholder="Tu contraseña"
                                @focus="focusPass=true" @blur="focusPass=false" />
                            <i class="feather lf-eye" :class="showPassword ? 'icon-eye-off' : 'icon-eye'"
                                @click="togglePassword"></i>
                        </div>

                        <div class="lc-forgot">
                            <router-link to="/restaurar" class="forgot-lnk">¿Olvidaste tu contraseña?</router-link>
                        </div>

                        <button type="button" class="lc-btn" @click="login" :disabled="isLoading">
                            <svg v-if="isLoading" class="lc-spin" viewBox="0 0 24 24" fill="none">
                                <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" stroke-dasharray="30 70"/>
                            </svg>
                            <i v-else class="feather icon-log-in"></i>
                            {{ isLoading ? 'Ingresando…' : 'Ingresar' }}
                        </button>
                    </div>

                    <div class="lc-services">
                        <div class="srv-row">
                            <button type="button" class="srv-card" @click="popupPreguntasFaq=true">
                                <img width="22" height="22" src="https://cdn-icons-png.flaticon.com/512/9210/9210850.png" alt=""/>
                                <span>Preguntas frecuentes</span>
                            </button>
                            <button type="button" class="srv-card" @click="irRecursos()">
                                <img width="22" height="22" src="https://cdn-icons-png.flaticon.com/128/4714/4714654.png" alt=""/>
                                <span>Recursos</span>
                            </button>
                        </div>
                    </div>

                    <p class="mobile-reg">
                        ¿Eres estudiante nuevo?
                        <button class="mobile-reg-btn" @click="showRegistro=1; sign_up_btn()">Regístrate aquí</button>
                    </p>
                </div>
            </div>

            <!-- FORMULARIO REGISTRO -->
            <div class="sign-up-panel">
                <RegistroEstudiante @nuevoUser="changeHandle" v-if="showRegistro == 1" />
            </div>
        </div>

        <!-- Panel derecho oculto (mantiene compatibilidad con JS) -->
        <div class="panel right-panel" style="display:none;">
            <div class="content">
                <button class="btn transparent" @click="sign_in_btn()" id="sign-in-btn">Iniciar sesión</button>
            </div>
        </div>
        <!-- Panel izquierdo oculto (mantiene compatibilidad con JS) -->
        <div class="panel left-panel" style="display:none;">
            <div class="content">
                <button class="btn transparent" @click="showRegistro=1;sign_up_btn()" id="sign-up-btn">Registrarme</button>
            </div>
        </div>

    </div>

    <!-- Modal Preguntas Frecuentes -->
    <div class="centerx">
        <vs-popup fullscreen title="Preguntas Frecuentes" :active.sync="popupPreguntasFaq">
            <div>
                <vs-collapse accordion>
                    <vs-collapse-item :key="indextr" v-for="(item, indextr) in preguntasFaq">
                        <div slot="header" style="color:#4EA6EA;font-weight:bold;font-size:25px;">{{ item.pregunta }}</div>
                        <p v-text="item.descripcion"></p>
                        <br/>
                        <div><video-embed :src="item.video"></video-embed></div>
                        <br>
                        <div v-if="item.url != null"><img width="700" :src="$server_url+'preguntas_frecuentes/'+item.url"/></div>
                        <br><br>
                    </vs-collapse-item>
                </vs-collapse>
            </div>
        </vs-popup>
    </div>
</div>
</template>

<script>
import RegistroEstudiante from './RegistroEstudiante.vue'
import logoNav from '@/assets/images/logo/logo-prolipa.png'
import logoBlanco from '@/assets/images/logo/logo-prolipa-blanco.png'
import { mapState, mapActions } from 'vuex'
import Vue from 'vue'
import Embed from 'v-video-embed'
Vue.use(Embed);
import Carousel from './components/carousel/Carousel.vue';
import CarouselSlide from './components/carousel/CarouselSlide';
export default {
    data() {
        return {
            logoNav,
            logoBlanco,
            popupPreguntasFaq: false,
            user: { email: '', password: '' },
            showPassword: false,
            checkbox_remember_me: false,
            popupIrRegistro: false,
            slides: 's1.jpg',
            inc: 1, rdn: 1, x: true, repeticiones: 30, anterior: '', cadena: '',
            preguntasFaq: [],
            showRegistro: 0,
            isLoading: false,
            focusEmail: false,
            focusPass: false,
        }
    },
    components: { Carousel, CarouselSlide, RegistroEstudiante },
    computed: {
        // Portadas reales de libros Prolipa para el mosaico (si alguna no carga se oculta)
        columnas() {
            const carpetas = ['SinapsisLengua6_V2','TimeToLearn6','SinapsisNaturales6_V2','Iluminar_Robotica_Creativa_6_SG','SinapsisMatematica6_V2','Travel_for_English-6','DHI_6','Proyecto_el_arte_de_crear6','SinapsisSociales8_V2']
            const urls = carpetas.map(c => this.$data_url + 'archivos/upload/libro/' + c + '/portada.png')
            return [urls.slice(0,3), urls.slice(3,6), urls.slice(6,9)]
        },
        ...mapState(['usuario']),
        ...mapState(['auth']),
        ...mapState(['errors']),
        ...mapState(['contador'])
    },
    mounted() {
        this.checkExistingSession();
        this.getUsuario();
        this.preguntasfaq();
        window.addEventListener('storage', this.handleStorageChange);
    },
    beforeDestroy() {
        window.removeEventListener('storage', this.handleStorageChange);
    },
    methods: {
        checkExistingSession() {
            try {
                const usuario = localStorage.getItem('usuario');
                const token = localStorage.getItem('tk');
                const sessionLocked = localStorage.getItem('session_locked');
                if (sessionLocked) return;
                if (usuario && token) {
                    const userData = JSON.parse(usuario);
                    if (userData && userData.idusuario) {
                        const lastActivity = localStorage.getItem('last_activity');
                        if (lastActivity) {
                            const idleTimeSeconds = Math.floor((Date.now() - parseInt(lastActivity, 10)) / 1000);
                            if (idleTimeSeconds < 3600) this.$router.push('/home');
                        }
                    }
                }
            } catch (e) { console.warn('Error checking existing session:', e); }
        },
        handleStorageChange(event) {
            if (event.key === 'usuario' && event.newValue && !event.oldValue) {
                try {
                    const newUser = JSON.parse(event.newValue);
                    if (newUser && newUser.idusuario && this.$route.path === '/') {
                        this.$router.push('/home');
                    }
                } catch (e) { console.warn('Error parsing usuario from storage:', e); }
            }
        },
        togglePassword() { this.showPassword = !this.showPassword; },
        incrementarContador(e) {
            e.preventDefault();
            this.$store.dispatch('incrementar', "variable :V")
            this.$store.dispatch('prueba')
        },
        changeHandle(e) {
            const container = document.querySelector(".container");
            container.classList.remove("sign-up-mode");
        },
        sign_in_btn() {
            const container = document.querySelector(".container");
            container.classList.remove("sign-up-mode");
        },
        sign_up_btn() {
            const container = document.querySelector(".container");
            container.classList.add("sign-up-mode");
        },
        irWebinar() {
            let route = this.$router.resolve({ path: '/webinar/presentacion' });
            window.open(route.href, '_blank');
        },
        irRecursos() {
            window.open("https://plataforma.prolipadigital.com.ec/v/eyJpdiI6IkNCNkFjYU1B", '_blank');
        },
        async preguntasfaq() {
            let me = this;
            await this.$http.get(this.$server_url + "preguntasfaq")
                .then(function(response) { me.preguntasFaq = response.data })
                .catch(function(error) { console.log(error) });
        },
        async getUsuario() {
            await this.$store.dispatch('getUsuario', this.user);
            if (this.$store.state.auth == true) return await this.$router.push('/home');
        },
        async login(e) {
            let me = this;
            if (e && e.preventDefault) e.preventDefault();
            if (me.isLoading) return;
            if (me.user.email.trim() == "" || me.user.password.trim() == "") {
                me.$vs.notify({ text: 'Por favor ingrese su usuario y su password', color: 'warning', iconPack: 'feather', icon: 'icon-check' });
                return;
            }
            me.isLoading = true;
            try {
                await this.$store.dispatch('login', this.user);
                if (localStorage.getItem("bloqueoUser") == "yes") {
                    this.$store.dispatch('logout');
                    me.$vs.notify({ text: 'Su usuario se encuentra bloqueado, por favor envíe un correo a soporte@prolipa.com.ec', color: 'warning', iconPack: 'feather', icon: 'icon-check', time: 8000 });
                    return await this.$router.push('/');
                } else {
                    if (me.auth) {
                        try { localStorage.removeItem('session_locked'); } catch (_) {}
                        return await this.$router.push('/home');
                    }
                }
            } finally { me.isLoading = false; }
        },
        getSlides() { this.inc++; this.rdn = Math.ceil(Math.random() * 6); this.slides = 's' + this.rdn + '.jpg'; },
    },
}
</script>

<style scoped>
* { margin: 0; padding: 0; box-sizing: border-box; }

/* ─── LAYOUT BASE ─── */
.page-login, #page-login {
    width: 100%;
    margin: 0;
    padding: 0;
    min-height: 100vh;
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    background: #f8fafc;
}

.container {
    position: relative;
    width: 100vw;
    max-width: 100%;
    height: 100vh;
    overflow: hidden;
    background: #f8fafc;
}

/* ─── BRAND PANEL ─── */
.brand-panel {
    position: absolute;
    left: 0; top: 0; bottom: 0;
    width: 50%;
    background: #0a55c0;
    color: #fff;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    transition: transform 0.9s cubic-bezier(0.77, 0, 0.175, 1);
    z-index: 10;
}
.bp-glow { position: absolute; border-radius: 50%; filter: blur(60px); pointer-events: none; }
.g1 { width: 380px; height: 380px; left: -120px; top: -120px; background: rgba(47,127,251,0.45); }
.g2 { width: 440px; height: 440px; right: -60px; bottom: -160px; background: rgba(56,189,248,0.2); }
.bp-top { position: relative; z-index: 2; padding: 40px 48px 0; }
.bp-logo { height: 46px; width: auto; display: block; }
.bp-texto { position: relative; z-index: 2; padding: 48px 48px 0; }
.bp-titular { font-size: 2.3rem; line-height: 1.15; font-weight: 700; letter-spacing: -0.5px; max-width: 28rem; color: #fff; margin: 0; }
.bp-sub { margin-top: 14px; max-width: 28rem; font-size: 15px; color: #d9eaff; line-height: 1.6; }
.bp-mosaico { position: relative; flex: 1; margin-top: 32px; overflow: hidden; }
.bp-cols { position: absolute; left: 48px; right: 48px; top: -16px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
.bp-col { display: flex; flex-direction: column; gap: 16px; animation: bpSubir 36s linear infinite; }
.bp-col.c1 { margin-top: 48px; animation-delay: -6s; }
.bp-col.c2 { animation-delay: -12s; }
.bp-col img { width: 100%; aspect-ratio: 1 / 1; object-fit: cover; border-radius: 12px; box-shadow: 0 12px 28px rgba(0,0,0,0.22); border: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.06); }
@keyframes bpSubir { from { transform: translateY(0); } to { transform: translateY(-50%); } }
.bp-fade { position: absolute; left: 0; right: 0; pointer-events: none; }
.bp-fade-top { top: 0; height: 64px; background: linear-gradient(to bottom, #0a55c0, rgba(10,85,192,0)); }
.bp-fade-bottom { bottom: 0; height: 120px; background: linear-gradient(to top, #0a55c0, rgba(10,85,192,0)); }
.bp-eri { position: absolute; right: 36px; bottom: 34px; height: 200px; width: auto; z-index: 3; pointer-events: none; filter: drop-shadow(0 12px 18px rgba(0,0,0,0.35)); }
.bp-pie { position: relative; z-index: 2; padding: 0 48px 28px; font-size: 13px; color: #bcdaff; margin: 0; }
@media (prefers-reduced-motion: reduce) { .bp-col { animation: none; } }

/* ─── CONTENT PANEL ─── */
.content-panel {
    position: absolute;
    top: 0; bottom: 0; right: 0;
    left: 50%;
    background: #f8fafc;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    transition: left 0.9s cubic-bezier(0.77, 0, 0.175, 1);
}

/* Barra de regreso */
.back-bar {
    position: absolute;
    top: 0; left: 0; right: 0;
    z-index: 20;
    padding: 14px 24px;
    display: flex; align-items: center; justify-content: space-between;
    background: white;
    border-bottom: 1px solid #e2e8f0;
    box-shadow: 0 1px 8px rgba(0,0,0,0.06);
    opacity: 0;
    transform: translateY(-100%);
    transition: opacity 0.4s ease, transform 0.4s ease;
    pointer-events: none;
}

.back-btn {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 8px 16px;
    background: #f1f5f9; border: 1px solid #e2e8f0;
    border-radius: 8px; font-size: 13px; font-weight: 600;
    color: #1e293b; cursor: pointer;
    transition: all 0.2s; font-family: 'Inter', sans-serif;
}

.back-btn:hover { background: #e0f2fe; color: #0284c7; border-color: #bae6fd; }

.back-brand {
    display: flex; align-items: center; gap: 6px;
    font-size: 16px; font-weight: 800; color: #0f3460;
    font-family: 'Inter', sans-serif;
}

/* Sign-in panel */
.sign-in-panel {
    flex: 1;
    display: flex; align-items: center; justify-content: center;
    padding: 40px 24px;
    transition: opacity 0.4s ease, transform 0.4s ease;
    opacity: 1; transform: translateX(0);
}

/* Sign-up panel */
.sign-up-panel {
    position: absolute;
    inset: 0;
    overflow-y: auto;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.4s ease 0.25s;
    background: #f8fafc;
}

/* ─── SIGN-UP MODE ─── */
.container.sign-up-mode .brand-panel {
    transform: translateX(-105%);
}

.container.sign-up-mode .content-panel {
    left: 0;
}

.container.sign-up-mode .back-bar {
    opacity: 1;
    transform: translateY(0);
    pointer-events: all;
}

.container.sign-up-mode .sign-in-panel {
    opacity: 0;
    pointer-events: none;
    transform: translateX(-40px);
}

.container.sign-up-mode .sign-up-panel {
    opacity: 1;
    pointer-events: all;
    padding-top: 58px;
}

/* ─── LOGIN CARD ─── */
.login-card { width: 100%; max-width: 416px; display: flex; flex-direction: column; align-items: stretch; }
.lc-main-logo { height: 46px; width: auto; object-fit: contain; margin: 0 auto 28px; }
.lc-tarjeta { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 32px; box-shadow: 0 1px 3px rgba(15,23,42,0.06); }
.lc-title { font-size: 1.5rem; font-weight: 700; letter-spacing: -0.3px; color: #0f172a; margin: 0; }
.lc-sub { margin: 4px 0 0; font-size: 15px; color: #64748b; }
.lc-label { display: block; margin: 20px 0 6px; font-size: 14px; font-weight: 500; color: #334155; }
.lf-wrap { display: flex; align-items: center; background: #fff; border: 1px solid #cbd5e1; border-radius: 12px; padding: 0 14px; height: 48px; transition: all .2s ease; }
.lf-wrap.lf-active { border-color: #2f7ffb; box-shadow: 0 0 0 4px #d9eaff; }
.lf-ico { font-size: 18px; color: #94a3b8; margin-right: 10px; flex-shrink: 0; }
.lf-inp { flex: 1; background: none; border: none; outline: none; font-size: 15px; color: #0f172a; font-family: 'Inter', sans-serif; }
.lf-inp::placeholder { color: #94a3b8; }
.lf-eye { font-size: 18px; color: #94a3b8; cursor: pointer; margin-left: 8px; transition: color .2s; }
.lf-eye:hover { color: #0a55c0; }
.lc-error { margin-top: 18px; font-size: 13.5px; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 12px; padding: 10px 12px; display: flex; align-items: center; gap: 8px; }
.lc-forgot { text-align: right; margin: 10px 0 0; }
.forgot-lnk { font-size: 14px; font-weight: 500; color: #0a55c0; text-decoration: none; }
.forgot-lnk:hover { text-decoration: underline; }
.lc-btn { width: 100%; height: 48px; margin-top: 22px; background: #046ae7; color: #fff; border: none; border-radius: 12px; font-size: 15px; font-weight: 600; font-family: 'Inter', sans-serif; display: flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; transition: background .2s; box-shadow: 0 1px 2px rgba(15,23,42,0.1); }
.lc-btn:hover:not(:disabled) { background: #0a55c0; }
.lc-btn:disabled { opacity: .6; cursor: not-allowed; }
.lc-btn i { font-size: 18px; }
.lc-spin { width: 18px; height: 18px; animation: lspin .9s linear infinite; }
@keyframes lspin { to { transform: rotate(360deg); } }

.lc-services { margin-top: 18px; }
.srv-row { display: flex; gap: 10px; }
.srv-card { flex: 1; display: flex; align-items: center; justify-content: center; gap: 8px; height: 44px; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; cursor: pointer; font-size: 13.5px; font-weight: 500; color: #475569; font-family: 'Inter', sans-serif; transition: all .2s; }
.srv-card:hover { border-color: #59a2ff; color: #0a55c0; }

.mobile-reg { margin: 22px 0 0; text-align: center; font-size: 14px; color: #64748b; font-family: 'Inter', sans-serif; }
.mobile-reg-btn { background: none; border: none; color: #0a55c0; font-weight: 600; cursor: pointer; font-family: 'Inter', sans-serif; font-size: 14px; }
.mobile-reg-btn:hover { text-decoration: underline; }
.lc-logo-movil { display: none; }

/* ─── RESPONSIVE ─── */
@media (max-width: 1100px) {
    .bp-titular { font-size: 1.9rem; }
    .bp-eri { height: 150px; right: 20px; }
}
@media (max-width: 900px) {
    .brand-panel { width: 42%; }
    .content-panel { left: 42%; }
    .bp-eri { display: none; }
    .bp-top, .bp-texto, .bp-pie { padding-left: 28px; padding-right: 28px; }
    .bp-cols { left: 28px; right: 28px; }
}
@media (max-width: 680px) {
    .brand-panel { display: none; }
    .content-panel { left: 0; }
    .lc-logo-movil { display: block; }
    .sign-in-panel { padding: 24px 16px; }
    .lc-tarjeta { padding: 24px; }
}
</style>
