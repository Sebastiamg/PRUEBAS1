<!-- =========================================================================================
    File Name: Main.vue
    Description: Main layout
    ----------------------------------------------------------------------------------------
    Item Name: Vuexy - Vuejs, HTML & Laravel Admin Dashboard Template
    Author: Pixinvent
    Author URL: http://www.themeforest.net/user/pixinvent
========================================================================================== -->

<template>
    <div class="layout--main" :class="[
          layoutTypeClass,
          navbarClasses,
          footerClasses,
          { 'no-scroll': isAppPage },
        ]">
        <!-- v-idle deshabilitado: ahora usamos sistema global con localStorage que funciona entre pestañas -->
        <!-- <v-idle style="display: none" @idle="onidle" @remind="onremind" :loop="false" :reminders="[10, 5]" :wait="5" :duration="IDLE_TIMEOUT_SECONDS" /> -->
        <data-view-sidebar :isSidebarActive="addNewDataSidebar" @closeSidebar="toggleDataSidebar" :data="sidebarData" />
        <InfoEstudiante :isSidebarActive="IfinfoEstudiante" @closeInfoEstudiante="toggleDataSidebarEstudiante" :data="sidebarData" />
        <bloqueo-session
            :isSidebarActive="addNewDataSidebarr"
            @update:isSidebarActive="addNewDataSidebarr = $event"
            @closeSidebar="addNewDataSidebarr = false"
        />
        <!-- Cambio obligatorio de contrasena: unica instancia, en cualquier ruta (Home.vue ya no lo gestiona) -->
        <vs-popup class="holamundo" title="Actualización de contraseña" :active.sync="popupCambioClave"
            button-close-hidden @close="revisarCambioClave">
            <popupChangePasswordVue v-if="popupCambioClave" @changeRecarge="popupCambioClave = false" />
        </vs-popup>
        <v-nav-menu :navMenuItems="navMenuItems" title="Prolipa" parent=".layout--main" />
        <div id="content-area" :class="[contentAreaClass, { 'show-overlay': bodyOverlay }]">
            <div id="content-overlay" />

            <!-- Navbar -->
            <template v-if="mainLayoutType === 'horizontal' && windowWidth >= 1200">
                <the-navbar-horizontal :navbarType="navbarType" :class="[
                { 'text-white': isNavbarDark && !isThemeDark },
                { 'text-base': !isNavbarDark && isThemeDark },
              ]" />

                <div style="height: 62px" v-if="navbarType === 'static'"></div>

                <h-nav-menu :class="[
                { 'text-white': isNavbarDark && !isThemeDark },
                { 'text-base': !isNavbarDark && isThemeDark },
              ]" :navMenuItems="navMenuItems" />
            </template>

            <template v-else>
                <the-navbar-vertical :navbarColor="navbarColor" :class="[
                { 'text-white': isNavbarDark && !isThemeDark },
                { 'text-base': !isNavbarDark && isThemeDark },
              ]" />
            </template>
            <!-- /Navbar -->

            <div class="content-wrapper">
                <div class="router-view">
                    <div class="router-content">
                        <transition :name="routerTransition">
                            <div v-if="$route.meta.breadcrumb || $route.meta.pageTitle" class="router-header flex flex-wrap items-center mb-6">
                                <div class="content-area__heading" :class="{
                        'pr-4 border-0 md:border-r border-solid border-grey-light':
                          $route.meta.breadcrumb,
                      }">
                                    <h2 class="mb-1">{{ routeTitle }}</h2>
                                </div>

                                <!-- BREADCRUMB -->
                                <vx-breadcrumb class="ml-4 md:block hidden" v-if="$route.meta.breadcrumb" :route="$route" :isRTL="$vs.rtl" />

                                <!-- DROPDOWN -->
                                <!-- <vs-dropdown vs-trigger-click class="ml-auto md:block hidden cursor-pointer">
                                    <vs-button radius icon="icon-settings" icon-pack="feather" />

                                    <vs-dropdown-menu class="w-32">
                                        <vs-dropdown-item>
                                            <div @click="$router.push('/pages/profile').catch(() => {})" class="flex items-center">
                                                <feather-icon icon="UserIcon" class="inline-block mr-2" svgClasses="w-4 h-4" />
                                                <span>Profile</span>
                                            </div>
                                        </vs-dropdown-item>
                                        <vs-dropdown-item>
                                            <div @click="$router.push('/apps/todo').catch(() => {})" class="flex items-center">
                                                <feather-icon icon="CheckSquareIcon" class="inline-block mr-2" svgClasses="w-4 h-4" />
                                                <span>Tasks</span>
                                            </div>
                                        </vs-dropdown-item>
                                        <vs-dropdown-item>
                                            <div @click="$router.push('/apps/email').catch(() => {})" class="flex items-center">
                                                <feather-icon icon="MailIcon" class="inline-block mr-2" svgClasses="w-4 h-4" />
                                                <span>Inbox</span>
                                            </div>
                                        </vs-dropdown-item>
                                    </vs-dropdown-menu>

                                </vs-dropdown> -->
                            </div>
                        </transition>

                        <div class="content-area__content">
                            <back-to-top bottom="130px" :right="$vs.rtl ? 'calc(100% - 2.2rem - 38px)' : '30px'" visibleoffset="500" v-if="!hideScrollToTop">
                                <vs-button icon-pack="feather" icon="icon-arrow-up" class="shadow-lg btn-back-to-top" />
                            </back-to-top>

                            <transition :name="routerTransition" mode="out-in">
                                <router-view @changeRouteTitle="changeRouteTitle" @setAppClasses="
                        (classesStr) => $emit('setAppClasses', classesStr)
                      " />
                            </transition>
                        </div>
                    </div>
                </div>
            </div>
            <the-footer />
        </div>
        <!-- <AIChat v-if="usuario.id_group == 6"/> -->
         <AIChat
            :menu-items="navMenuItems"
            v-if="configuracionChat && configuracionChat.roles && configuracionChat.roles.includes(String(usuario.id_group))"
          />
    </div>
    </template>

    <script>
    import Vue from "vue";
    import axios from "axios";
    import Vidle from "v-idle";
    import BackToTop from "vue-backtotop";
    import HNavMenu from "@/layouts/components/horizontal-nav-menu/HorizontalNavMenu.vue";
    //import navMenuItems from '@/layouts/components/vertical-nav-menu/navMenuItems.js'
    import TheNavbarHorizontal from "@/layouts/components/navbar/TheNavbarHorizontal.vue";
    import TheNavbarVertical from "@/layouts/components/navbar/TheNavbarVertical.vue";
    import TheFooter from "@/layouts/components/TheFooter.vue";
    import themeConfig from "@/../VirtualConfig.js";
    import VNavMenu from "@/layouts/components/vertical-nav-menu/VerticalNavMenu.vue";
    import DataViewSidebar from "./bloqueo";
    import BloqueoSession from "./session";
    import FormatoNewmix from "@/mixins/FormatoNewmix";
    // import io from "socket.io-client";
    import AIChat from "@/components/AI-Chat.vue";
    import {
        mapState
    } from "vuex";
    import InfoEstudiante from "./infoEstudiante.vue";
    import popupChangePasswordVue from "@/views/home/components/todos/popupChangePassword.vue";
    Vue.use(Vidle);
    Vue.use(axios);
    const CARGA_INICIAL_MAX_MS = 60000;
    export default {
        components: {
            BackToTop,
            HNavMenu,
            TheFooter,
            TheNavbarHorizontal,
            TheNavbarVertical,
            VNavMenu,
            DataViewSidebar,
            BloqueoSession,
            InfoEstudiante,
            AIChat,
            popupChangePasswordVue
        },
        mixins: [FormatoNewmix],
        data() {
            return {
                activePrompt: false,
                usuario: [],
                navMenuItems: [],
                footerType: themeConfig.footerType || "static",
                hideScrollToTop: themeConfig.hideScrollToTop,
                isNavbarDark: false,
                navbarColor: themeConfig.navbarColor || "#fff",
                navbarType: themeConfig.navbarType || "floating",
                routerTransition: themeConfig.routerTransition || "none",
                routeTitle: this.$route.meta.pageTitle,
                sidebarData: {},
                addNewDataSidebar: false,
                addNewDataSidebarr: false,
                IfinfoEstudiante: false,
                configuracionChat: {},
                popupCambioClave: false,
                // socket: io(process.env.socket),
                
                // ⏱️ CONFIGURACIÓN DE INACTIVIDAD (en segundos)
                // Cambia este valor para ajustar el tiempo de bloqueo por inactividad
                IDLE_TIMEOUT_SECONDS: 3600, // 👈 CAMBIA ESTE VALOR (actualmente 1 hora = 3600 segundos)
            };
        },
        async mounted() {
            let me = this;

            // No activar el sistema de bloqueo en páginas de login
            const isLoginPage = ['/', '/login', '/ingreso', '/docente-ingreso'].includes(this.$route.path);
            
            if (!isLoginPage) {
                // Listen for storage changes from other tabs (e.g., when user logs in on another tab)
                window.addEventListener('storage', this.handleStorageChange);

                // Track user activity in THIS tab and share it with other tabs
                this.setupActivityTracking();
            }

            // If a session lock flag exists (user was blocked) then clear auth storage and redirect to '/'
            try {
                if (localStorage.getItem('session_locked')) {
                    // The logout should already have been executed by onidle().
                    // On reload we only perform client-side cleanup and redirect so
                    // logout is not executed again here.
                    try { localStorage.removeItem('tk'); } catch(_) {}
                    try { localStorage.removeItem('usuario'); } catch(_) {}
                    try { localStorage.removeItem('session_locked'); } catch(_) {}
                    this.$router.push('/');
                    return;
                }
            } catch (e) {
                // ignore
            }
            // Bloqueo de pantalla hasta que terminen formato, menu y permisos (con exito o con error).
            // Las peticiones salen en paralelo: ninguna depende del resultado de mixin_FormatoNewId.
            me.iniciarCargaProtegida();
            const esenciales = [me.mixin_FormatoNewId(false)];
            try {
                if (!localStorage.usuario) {
                    if (this.$store.state.auth == true) {
                        console.log(this.auth);
                        this.$router.push("/home");
                    } else {
                        this.$router.push("/");
                    }
                }
                esenciales.push(this.getMenu());
                this.getPeriodo();
                this.getVerInstitucionActiva();
                if(me.usuario.id_group !=4){
                  this.getConfiguracionChat()
                }
                if(me.usuario.id_group != 4 && me.usuario.id_group != 6 && me.usuario.id_group != 12 && me.usuario.id_group != 13){
                  esenciales.push(me.getUserRoot())
                  this.configuracionFichero()
                }
            } finally {
                // aunque algo falle aqui, la pantalla se libera cuando terminen las peticiones ya lanzadas
                me.terminarCargaProtegida(esenciales);
            }
        },
        beforeDestroy() {
            this.finCargaProtegida();
            // Clean up storage listener
            window.removeEventListener('storage', this.handleStorageChange);
            // Clean up activity listeners
            this.cleanupActivityTracking();
        },
        watch: {
            $route() {
                this.routeTitle = this.$route.meta.pageTitle;
                this.revisarCambioClave();
            },
            isThemeDark(val) {
                const color = this.navbarColor === "#046AE7" && val ? "#10163a" : "#046AE7";
                this.updateNavbarColor(color);
            },
            "$store.state.mainLayoutType"(val) {
                this.setNavMenuVisibility(val);
            },
        },
        computed: {
            ...mapState(["auth",'userRoot','susuario']),
            bodyOverlay() {
                return this.$store.state.bodyOverlay;
            },
            contentAreaClass() {
                if (this.mainLayoutType === "vertical") {
                    if (this.verticalNavMenuWidth === "default")
                        return "content-area-reduced";
                    else if (this.verticalNavMenuWidth === "reduced")
                        return "content-area-lg";
                    else return "content-area-full";
                } else return "content-area-full";
            },
            footerClasses() {
                return {
                    "footer-hidden": this.footerType === "hidden",
                    "footer-sticky": this.footerType === "sticky",
                    "footer-static": this.footerType === "static",
                };
            },
            isAppPage() {
                return this.$route.meta.no_scroll;
            },
            isThemeDark() {
                return this.$store.state.theme === "dark";
            },
            layoutTypeClass() {
                return `main-${this.mainLayoutType}`;
            },
            mainLayoutType() {
                return this.$store.state.mainLayoutType;
            },
            navbarClasses() {
                return {
                    "navbar-hidden": this.navbarType === "hidden",
                    "navbar-sticky": this.navbarType === "sticky",
                    "navbar-static": this.navbarType === "static",
                    "navbar-floating": this.navbarType === "floating",
                };
            },
            verticalNavMenuWidth() {
                return this.$store.state.verticalNavMenuWidth;
            },
            windowWidth() {
                return this.$store.state.windowWidth;
            },
        },
        methods: {
          getConfiguracionChat() {
            const me = this;
            this.$http.get(this.$server_url + 'getConfiguracionGenerlaXId/9')
                .then(function (res) {
                    me.configuracionChat = res.data[0];

                    if (me.configuracionChat && me.configuracionChat.descripcion) {
                        // Separar por comas y asignar a la nueva propiedad 'roles'
                        me.configuracionChat.roles = me.configuracionChat.descripcion.split(',');
                        // Si los valores deben ser numéricos:
                        // me.configuracionChat.roles = me.configuracionChat.descripcion.split(',').map(Number);
                    }

                    console.log("configuracionChat", me.configuracionChat);
                })
                .catch(function (error) {
                    console.log(error + ' error');
                });
            },
            configuracionFichero(){
              let me = this;
              this.$http.get(this.$server_url + 'getConfiguracionGenerlaXId/10')
                .then(function (res) {
                  let permisoFichero = 0;
                  if(res.data.length > 0){
                    permisoFichero = res.data[0].descripcion;
                  }
                  me.$store.dispatch('setPermisoFichero',permisoFichero)
                })
                .catch(function (error) {
                    console.log(error + ' error');
                });
            },
            getUserRoot() {
                let me = this;
                this.$store.dispatch('getUserInfo')
                return this.$http.get(this.$server_url + 'permisos/' + this.usuario.idusuario)
                    .then((result) => {
                        //root
                        let preRoot = false
                        if(result.data.length > 0){ preRoot = true; this.$store.dispatch('setRoot',true) }
                        else{ preRoot = false; this.$store.dispatch('setRoot',false) }
                        //grupo facturador
                        if(this.usuario.id_group == 23 || this.usuario.id_group == 22 || preRoot){ this.$store.dispatch('setGroupFacturador',true) }
                        //grupo Bodega
                        if(this.usuario.id_group == 17 || this.usuario.id_group == 27 || preRoot){ this.$store.dispatch('setGrupoBodega',true) }
                        //Admin Bodega
                        if(this.usuario.id_group == 27){ this.$store.dispatch('setAdminBodega',true) }
                        //Admin Facturador
                        if(this.usuario.id_group == 23 || preRoot){ this.$store.dispatch('setAdminFacturador',true) }
                        //Asistente Gerencia
                        if(this.usuario.id_group == 32){ this.$store.dispatch('setAsisGerencia',true) }
                        { this.$store.dispatch('setGroup',{ "grupo":me.usuario.id_group,"permiso":true }) }

                    })
                    .catch((err) => {
                        console.log(err)
                    })
                },
            async onidle() {
                // When idle triggers, perform logout immediately so app state is cleaned
                try {
                    await this.$store.dispatch('logout');
                } catch (err) {
                    // If there's no logout action or it fails, continue with client cleanup
                    console.warn('Logout dispatch failed on idle:', err);
                }

                // Clear auth storage, set lock flag and show bloqueo
                try { localStorage.removeItem('tk'); } catch(_) {}
                try { localStorage.removeItem('usuario'); } catch(_) {}
                try { localStorage.removeItem('last_activity'); } catch(_) {}
                try { localStorage.setItem('session_locked', '1'); } catch (_) {}

                this.addNewDataSidebarr = true;
            },
            // Setup activity tracking across all tabs
            setupActivityTracking() {
                // Update last activity timestamp on any user interaction
                const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
                const updateActivity = () => {
                    try {
                        localStorage.setItem('last_activity', Date.now().toString());
                    } catch (e) {
                        console.warn('Error updating last_activity:', e);
                    }
                };
                
                // Store reference to the handler so we can remove it later
                this._activityHandler = updateActivity;
                
                // Add listeners for all activity events
                events.forEach(event => {
                    window.addEventListener(event, this._activityHandler, { passive: true });
                });
                
                // Initialize with current timestamp
                updateActivity();
                
                // Check for inactivity every second (across ALL tabs)
                this._idleCheckInterval = setInterval(() => {
                    this.checkGlobalInactivity();
                }, 1000);
            },
            cleanupActivityTracking() {
                if (this._activityHandler) {
                    const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
                    events.forEach(event => {
                        window.removeEventListener(event, this._activityHandler);
                    });
                }
                if (this._idleCheckInterval) {
                    clearInterval(this._idleCheckInterval);
                }
            },
            checkGlobalInactivity() {
                // Don't check if already locked
                if (this.addNewDataSidebarr) return;
                
                // Don't check on login pages
                const isLoginPage = ['/', '/login', '/ingreso', '/docente-ingreso'].includes(this.$route.path);
                if (isLoginPage) return;
                
                try {
                    const lastActivity = localStorage.getItem('last_activity');
                    if (!lastActivity) return;
                    
                    const lastActivityTime = parseInt(lastActivity, 10);
                    const now = Date.now();
                    const idleTimeMs = now - lastActivityTime;
                    const idleTimeSeconds = Math.floor(idleTimeMs / 1000);
                    
                    // Calcular tiempo restante
                    const remainingSeconds = this.IDLE_TIMEOUT_SECONDS - idleTimeSeconds;
                    const remainingMinutes = Math.floor(remainingSeconds / 60);
                    const remainingSecondsDisplay = remainingSeconds % 60;
                    
                    // Guardar tiempo restante en localStorage (actualizado cada segundo)
                    if (remainingSeconds > 0) {
                        localStorage.setItem('session_remaining_time', `${remainingMinutes}m ${remainingSecondsDisplay}s`);
                        localStorage.setItem('session_remaining_seconds', remainingSeconds.toString());
                    } else {
                        localStorage.removeItem('session_remaining_time');
                        localStorage.removeItem('session_remaining_seconds');
                    }
                    
                    // Mostrar en consola cada 30 segundos (cuando remainingSeconds es múltiplo de 30)
                    if (remainingSeconds > 0 && remainingSeconds % 30 === 0) {
                        // console.log(`⏱️ Tiempo restante hasta bloqueo: ${remainingMinutes}m ${remainingSecondsDisplay}s`);
                    }
                    
                    // If idle for more than configured seconds across ALL tabs, trigger lock
                    if (idleTimeSeconds >= this.IDLE_TIMEOUT_SECONDS) {
                        // console.log(`🔒 Global inactivity detected (${idleTimeSeconds}s), locking session...`);
                        this.onidle();
                    }
                } catch (e) {
                    console.warn('Error checking global inactivity:', e);
                }
            },
            // Listen for changes in localStorage from other tabs
            handleStorageChange(event) {
                // When another tab gets locked (session_locked is SET), lock this tab too
                if (event.key === 'session_locked' && !event.oldValue && event.newValue) {
                    // Another tab just got locked, lock this one too
                    this.addNewDataSidebarr = true;
                    return;
                }
                
                // SOLO recargar si este tab está mostrando el bloqueo Y otro tab hace login exitoso
                if (event.key === 'usuario' && event.newValue && !event.oldValue) {
                    // Otro tab acaba de hacer login
                    try {
                        const newUser = JSON.parse(event.newValue);
                        if (newUser && newUser.idusuario) {
                            // SOLO recargar si estamos mostrando el modal de bloqueo
                            if (this.addNewDataSidebarr === true) {
                                // Close bloqueo if open
                                this.addNewDataSidebarr = false;
                                // Reload current page (stay in same route)
                                window.location.reload();
                            }
                            // Si NO estamos bloqueados, NO hacer nada (mantener la página como está)
                        }
                    } catch (e) {
                        console.warn('Error parsing new usuario from storage event:', e);
                    }
                }
                
                // If session_locked is removed in another tab (successful login), refresh ONLY if blocked
                if (event.key === 'session_locked' && event.oldValue && !event.newValue) {
                    // Session lock was cleared in another tab
                    if (localStorage.getItem('usuario') && localStorage.getItem('tk')) {
                        // SOLO recargar si estamos mostrando el modal de bloqueo
                        if (this.addNewDataSidebarr === true) {
                            this.addNewDataSidebarr = false;
                            window.location.reload();
                        }
                    }
                }
            },
            onremind(hora) {
                // Alerta segundos restantes hasta las 00:00
                //   alert(hora);
            },
            addNewData() {
                this.sidebarData = {};
                this.toggleDataSidebar(true);
            },
            toggleDataSidebar(val = false) {
                this.addNewDataSidebar = val;
            },
            toggleDataSidebarEstudiante(val = false) {
                this.IfinfoEstudiante = val;
            },
            getMenu() {
                let me = this;

                if (me.usuario.idusuario == null) {
                    return false;
                }
                // el bloqueo de pantalla lo gestiona mounted (iniciarCargaProtegida)
                return this.$http
                    .get(this.$server_url + "menu?idgrupo=" + me.usuario.id_group)
                    .then(function (response) {
                        me.navMenuItems = response.data;
                        // Docente: entrada «Cursos» (lista todos sus cursos), justo después de «Libros»
                        if (me.usuario.id_group == 6 && Array.isArray(me.navMenuItems) && !me.navMenuItems.some(i => i.url === '/docente/mis_cursos')) {
                            const pos = me.navMenuItems.findIndex(i => i.url === '/docente/libros2')
                            me.navMenuItems.splice(pos >= 0 ? pos + 1 : me.navMenuItems.length, 0, {
                                url: '/docente/mis_cursos',
                                name: 'Cursos',
                                slug: 'mis_cursos',
                                icon: 'UsersIcon',
                            })
                        }

                        // if (me.usuario.id_group == 1 || me.usuario.jefe_departamento == '1') {
                        //     me.navMenuItems.push({
                        //         url: "/reportes_talento_humano",
                        //         name: "Reportes",
                        //         slug: "reportes_talento_humano",
                        //         icon: "FileTextIcon",
                        //     });
                        // }
                        
                        // // Agregar item de Perseo al menú dinámicamente
                        // me.navMenuItems.push({
                        //     url: "/perseo",
                        //     name: "Perseo",
                        //     slug: "perseo",
                        //     icon: "BriefcaseIcon",
                        //     tagColor: "warning",
                        // });
                        
                        // console.log(me.navMenuItems);
                    })
                    .catch(function (error) {
                    });
            },
            // Overlay de la carga inicial en un contenedor propio: $vs.loading.close() sin argumentos
            // (el que usan otros componentes) solo cierra 'body > .con-vs-loading' y no lo alcanza.
            iniciarCargaProtegida() {
                // El estudiante no ve el spinner de pantalla completa (cambio del real, 23-dic-2026): la pantalla se pinta y el menu aparece al llegar
                if (this.usuario && this.usuario.id_group == 4) return;
                const cont = document.createElement('div');
                cont.className = 'main-carga-inicial';
                document.body.appendChild(cont);
                this._cargaInicial = cont;
                // mismos valores que $vs.loading() sin parametros, para conservar el aspecto
                this.$vs.loading({ container: cont, type: 'default', background: 'rgba(255,255,255,.6)', color: null, scale: 1 });
                // tope de seguridad: una peticion sin respuesta no deja la pantalla bloqueada indefinidamente
                this._cargaTope = setTimeout(() => {
                    console.warn('Carga inicial: se libera la pantalla tras ' + CARGA_INICIAL_MAX_MS / 1000 + ' s sin respuesta');
                    this.finCargaProtegida();
                    this.revisarCambioClave();
                }, CARGA_INICIAL_MAX_MS);
            },
            terminarCargaProtegida(promesas) {
                // se libera cuando todas terminan, con exito o con error
                Promise.all(promesas.map((p) => Promise.resolve(p).catch(() => {}))).then(() => {
                    this.finCargaProtegida();
                    this.revisarCambioClave();
                });
            },
            // Obligatorio: si se cierra (clic en el fondo) vuelve a abrirse mientras change_password siga en 1.
            // Lee localStorage porque popupChangePassword.vue lo actualiza al cambiar la clave.
            revisarCambioClave() {
                if (this._isDestroyed) return; // p. ej. peticiones que terminan despues de salir del layout
                let u = null;
                try { u = JSON.parse(localStorage.getItem('usuario')); } catch (e) { u = null; }
                this.popupCambioClave = !!(u && u.id_group != 4 && u.change_password == 1);
            },
            finCargaProtegida() {
                clearTimeout(this._cargaTope);
                const cont = this._cargaInicial;
                if (!cont) return;
                this._cargaInicial = null;
                this.$vs.loading.close(cont);
                setTimeout(() => cont.remove(), 400);
            },
            changeRouteTitle(title) {
                this.routeTitle = title;
            },
            updateNavbarColor(val) {
                this.navbarColor = val;
                if (val === "#fff") this.isNavbarDark = false;
                else this.isNavbarDark = true;
            },
            setNavMenuVisibility(layoutType) {
                if (
                    (layoutType === "horizontal" && this.windowWidth >= 1200) ||
                    (layoutType === "vertical" && this.windowWidth < 1200)
                ) {
                    this.$store.commit("TOGGLE_IS_VERTICAL_NAV_MENU_ACTIVE", false);
                    this.$store.dispatch("updateVerticalNavMenuWidth", "no-nav-menu");
                } else {
                    this.$store.commit("TOGGLE_IS_VERTICAL_NAV_MENU_ACTIVE", true);
                }
            },
            getPeriodo() {
                let me = this;
                this.$http
                    .get(
                        this.$server_url +
                        "periodoInstitucion?idInstitucion=" +
                        me.usuario.institucion_idInstitucion
                    )
                    .then(function (response) {
                        if (response.data == 1) {
                            me.addNewDataSidebar = false;
                        } else {
                            me.addNewDataSidebar = true;
                            localStorage.removeItem("tk");
                        }
                    })
                    .catch(function (error) {});
            },
            getVerInstitucionActiva() {
                let me = this;
                this.$http
                    .get(
                        this.$server_url +
                        "institucionActiva?idInstitucion=" +
                        me.usuario.institucion_idInstitucion
                    )
                    .then(function (response) {
                        if (response.data[0].estado == 1) {
                            me.addNewDataSidebar = false;
                        } else {
                            me.addNewDataSidebar = true;
                            localStorage.removeItem("tk");
                        }
                    })
                    .catch(function (error) {});
            },

            //metodo para validar datos del estudiante
            validateInformationStudent() {
                let me = this;
                let institucion = me.usuario.institucion_idInstitucion
                let estudiante = me.usuario.idusuario
                this.$http.get(this.$server_url + 'informationStudent?institucion_id=' + institucion + '&idusuario=' + estudiante)
                    .then(function (res) {
                        if (res.data.status == 1) {
                            me.IfinfoEstudiante = false
                        } else {
                            me.IfinfoEstudiante = true
                            me.$vs.notify({
                                text: res.data.message,
                                color: 'success',
                                iconPack: 'feather',
                                icon: 'icon-check'
                            })
                            return
                        }

                    })
                    .catch(function (error) {
                        console.log(error + ' error');
                    })
            },
            saveHistoricoVisitas() {
                let me = this;
                let formData = new FormData();
                formData.append('idusuario', me.usuario.idusuario)
                formData.append('institucion_id', me.usuario.institucion_idInstitucion)
                formData.append('id_group', me.usuario.id_group)
                formData.append('recurso', '15')
                formData.append('datos', 'Ingreso al sistema')
                this.$http.post(this.$server_url + 'historico', formData)
                    .then(res => {
                        console.log(res.data.message)
                    })
                    .catch(function (e) {
                        console.log(e)
                    })
            },
        },
        created() {
            let me = this;
            // en modo oscuro la barra superior es azul noche (también si la pantalla se monta ya en oscuro)
            const color =
                (this.navbarColor === "#fff" || this.navbarColor === "#046AE7") && this.isThemeDark ?
                "#10163a" :
                this.navbarColor;
            this.updateNavbarColor(color);
            this.setNavMenuVisibility(this.$store.state.mainLayoutType);
            try {
                this.usuario = JSON.parse(localStorage.getItem("usuario"));
                // console.log(this.usuario);
                if (this.usuario == null || this.usuario.length != 1) {
                    localStorage.removeItem("tk");
                    localStorage.removeItem("token");
                }
            } catch (error) {
                localStorage.removeItem("tk");
                localStorage.removeItem("token");
            }
            var hoy = new Date();
            var fecha =
                hoy.getDate() + "-" + (hoy.getMonth() + 1) + "-" + hoy.getFullYear();
            var hora = hoy.getHours() + ":" + hoy.getMinutes() + ":" + hoy.getSeconds();
            if (this.usuario.id_group == 6) {
                var grupo = "Docente";
            }
            if (this.usuario.id_group == 4) {
                var grupo = "Estudiante";
            }
            if (this.usuario.id_group == 1) {
                var grupo = "Administrador";
            }
            var usr = new Object();
            usr.id = this.usuario.idusuario;
            usr.nombres = this.usuario.nombres;
            usr.idusuario = this.usuario.idusuario;
            usr.nombres = this.usuario.nombres;
            usr.apellidos = this.usuario.apellidos;
            usr.email = this.usuario.email;
            usr.grupo = this.usuario.id_group;
            usr.Institucion = this.usuario.nombreInstitucion;
            usr.token = localStorage.tk;
            usr.fecha = fecha + " " + hora;
            // try {
            //     this.socket.on(this.usuario.idusuario, (data) => {
            //         this.addNewDataSidebarr = true
            //     })
            //     this.socket.emit("sessionclose", usr);
            // } catch (error) {
            //     console.log(error)
            // }

            //SOCKET DE NOTIFICACIONES MENSAJES PEDIDOS
            // try {
            //     this.socket.on('enviar', (data) => {
            //         console.log("nuevo mensaje",data)
            //         if(data.tipo == 'pedidos_chat'){
            //              //si el mensaje envia un asesor
            //             if(data.grupo == 11){
            //                 if(me.usuario.id_group == 22 || me.usuario.id_group == 23){
            //                 me.$vs.notify({
            //                 text:'Tienes un nuevo mensaje del pedido',
            //                 color:'success',
            //                 iconPack: 'feather',
            //                 icon:'icon-check',
            //                 time:5000,
            //                 })
            //                 return
            //                 }
            //             }
            //             if(data.grupo == 22 || data.grupo == 23){
            //                 if(me.usuario.id_group == 11 && data.id_asesor == me.usuario.idusuario){
            //                 me.$vs.notify({
            //                     text:'Tienes un nuevo mensaje del pedido',
            //                     color:'success',
            //                     iconPack: 'feather',
            //                     icon:'icon-check',
            //                     time:5000,
            //                     })
            //                     return
            //                 }
            //             }
            //         }
            //     })
            // } catch (error) {
            //     console.log(error)
            // }

            // axios
            //     .post("https://foro.prolipadigital.com.ec/estudiantes", {
            //         idusuario: this.usuario.idusuario,
            //         cedula: this.usuario.cedula,
            //         nombres: this.usuario.nombres,
            //         apellidos: this.usuario.apellidos,
            //         email: this.usuario.email,
            //         idgrupo: this.usuario.id_group,
            //         token: localStorage.tk,
            //         fecha: fecha,
            //         hora: hora,
            //     })
            //     .then(function (response) {
            //         console.log(me.response);
            //     })
            //     .catch(function (error) {});
            this.saveHistoricoVisitas();
        },
    };
    </script>
