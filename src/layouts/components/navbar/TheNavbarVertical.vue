<!-- =========================================================================================
  File Name: TheNavbar.vue
  Description: Navbar component
  Component Name: TheNavbar
  ----------------------------------------------------------------------------------------
  Item Name: Vuexy - Vuejs, HTML & Laravel Admin Dashboard Template
  Author: Pixinvent
  Author URL: http://www.themeforest.net/user/pixinvent
========================================================================================== -->

<template>
<div class="relative">

    <div class="vx-navbar-wrapper" :class="classObj">

        <vs-navbar class="vx-navbar navbar-custom navbar-skelton" :color="navbarColorLocal" :class="textColor">

            <!-- SM - OPEN SIDEBAR BUTTON -->
            <feather-icon class="sm:inline-flex xl:hidden cursor-pointer p-2" icon="MenuIcon" @click.stop="showSidebar" />

            <vs-icon size="20px" class="m-2" :class="(themeMode == false) ? 'text-success' : ''" icon-pack="feather" icon="icon-sun" />
            <vx-tooltip class="text-success" text="Cambiar tema (claro / oscuro)">
                <vs-switch v-model="themeMode" />
            </vx-tooltip>
            <vs-icon size="20px" class="m-2" :class="(themeMode == true) ? 'text-success' : ''" icon-pack="feather" icon="icon-moon" />
            <PeriodoEvaluacionSelectVue/>
            <bookmarks :navbarColor="navbarColor" v-if="windowWidth >= 992" />

            <vs-spacer />

            <search-bar class="mr-4" />
            <notification-drop-down />
            <notificaciones-docente v-if="esDocente" />

            <profile-drop-down />

        </vs-navbar>
    </div>
</div>
</template>

<script>
import Bookmarks from './components/Bookmarks.vue'
import SearchBar from './components/SearchBar.vue'
import NotificationDropDown from './components/NotificationDropDown.vue'
import NotificacionesDocente from './components/NotificacionesDocente.vue'
import ProfileDropDown from './components/ProfileDropDown.vue'
import PeriodoEvaluacionSelectVue from '../../../views/salle/administrador/periodos/PeriodoEvaluacionSelect.vue'
export default {
    name: 'the-navbar-vertical',
    props: {
        navbarColor: {
            type: String,
            default: '#fff'
        }
    },
    components: {
        Bookmarks,
        SearchBar,
        NotificationDropDown,
        NotificacionesDocente,
        ProfileDropDown,
        PeriodoEvaluacionSelectVue,
    },
    computed: {
        esDocente() {
            const usuario = JSON.parse(localStorage.getItem('usuario')) || {}
            return usuario.id_group == 6
        },
        themeMode: {
            get() {
                console.log(this.$store.state.theme)
                const theme = (this.$store.state.theme == 'light') ? false : true
                return theme
            },
            set(val) {
                const theme = (val == false) ? 'light' : 'dark';
                localStorage.theme = theme;
                this.$store.dispatch('updateTheme', theme)
            }
        },
        navbarColorLocal() {
            return this.$store.state.theme === 'dark' && this.navbarColor === '#fff' ? '#10163a' : this.navbarColor
        },
        verticalNavMenuWidth() {
            return this.$store.state.verticalNavMenuWidth
        },
        textColor() {
            return {
                'text-white': (this.navbarColor !== '#10163a' && this.$store.state.theme === 'dark') || (this.navbarColor !== '#fff' && this.$store.state.theme !== 'dark')
            }
        },
        windowWidth() {
            return this.$store.state.windowWidth
        },

        // NAVBAR STYLE
        classObj() {
            if (this.verticalNavMenuWidth === 'default') return 'navbar-default'
            else if (this.verticalNavMenuWidth === 'reduced') return 'navbar-reduced'
            else if (this.verticalNavMenuWidth) return 'navbar-full'
        }
    },
    mounted(){
      if(localStorage.theme){
        this.themeMode = (localStorage.theme == 'light') ? false : true
      }
    },
    methods: {
        showSidebar() {
            this.$store.commit('TOGGLE_IS_VERTICAL_NAV_MENU_ACTIVE', true)
        }
    }
}
</script>

<style lang="scss">
/* Desplegable de notificaciones: más limpio y con aire */
body .notification-dropdown.vx-navbar-dropdown { width: 380px; }
body .notification-dropdown .vs-dropdown--menu {
  border-radius: 16px;
  border: 1px solid #e2e8f0;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.18), 0 4px 10px rgba(15, 23, 42, 0.08);
  padding: 0 !important;
}
body .notification-dropdown .vs-dropdown--custom { padding: 0 !important; }
body .notification-dropdown .notification-top {
  background: #fff !important;
  text-align: left !important;
  padding: 16px 20px 8px !important;
  border-radius: 15px 15px 0 0;
}
body .notification-dropdown .notification-top h3 {
  font-size: 15px;
  font-weight: 600;
  margin: 0;
  color: #0f172a !important;
}
body .notification-dropdown .notification-top p {
  margin: 10px 0 4px;
  padding: 14px 12px;
  border-radius: 12px;
  background: #f8fafc;
  color: #64748b !important;
  font-size: 13.5px;
  text-align: center;
  opacity: 1 !important;
}
body .notification-dropdown .notification-top p:not(.ntf-vacio) { display: none; }
body .notification-dropdown .vs-dropdown--menu--after { background: #fff !important; border-color: #e2e8f0 !important; }
body .notification-dropdown .scroll-area--nofications-dropdown {
  max-height: 24rem;
  margin-bottom: 0 !important;
  min-height: 8px;
  background: #fff;
  border-radius: 0 0 15px 15px;
}
body .notification-dropdown .bordered-items > li {
  padding: 14px 20px !important;
  border-bottom: 1px solid #f1f5f9;
  transition: background 0.15s ease;
}
body .notification-dropdown .bordered-items > li:last-child { border-bottom: 0; }
body .notification-dropdown .bordered-items > li:hover { background: #f0fdf4; }
body .notification-dropdown .bordered-items h4 { font-weight: 600; color: #0f172a; }
body .notification-dropdown .bordered-items small { color: #64748b; }
body .notification-dropdown .notification-footer {
  border-top: 1px solid #e2e8f0;
  background: #f8fafc;
  padding: 10px;
  font-weight: 600;
}
</style>
