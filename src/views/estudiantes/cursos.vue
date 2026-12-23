<template>
<div id="knowledge-base-category-page" class="ce-pagina">
    <!-- Institución (obligatoria si aún no tiene) -->
    <vs-popup class="ce-popup" title="Seleccione su institución" :active.sync="popupActive">
        <p class="ce-popup-texto">Por favor seleccione la institución a la que pertenece antes de continuar.</p>
        Ciudad:
        <v-select class="w-full mb-6" :options="ciudades" v-model="ciudad" @input="verInstCiudad()" :dir="$vs.rtl ? 'rtl' : 'ltr'" />
        Institución:
        <v-select class="w-full mb-6" :options="instituciones" v-model="institucion" :dir="$vs.rtl ? 'rtl' : 'ltr'" />
        <div class="ce-popup-botones">
            <vs-button color="primary" icon-pack="feather" icon="icon-check" @click="asignarInstitucion()">Guardar institución</vs-button>
        </div>
    </vs-popup>

    <!-- Unirme a un curso con código -->
    <vs-popup class="ce-popup ce-popup-estrecho" title="Unirme a un curso" :active.sync="activePrompt">
        <p class="ce-popup-texto">Escribe el código que te dio tu docente.</p>
        <vs-input ref="campoCodigoCurso" v-model.trim="codigo" class="w-full" label="Código del curso" placeholder="Ej.: eJz0xExx"
            autocomplete="off" spellcheck="false" :danger="!!errorCodigo" :danger-text="errorCodigo" val-icon-danger="error" @input="errorCodigo = ''" @keyup.enter="acceptAlert" />
        <div class="ce-popup-botones">
            <vs-button color="primary" type="border" :disabled="uniendo" @click="cerrarUnirme">Cancelar</vs-button>
            <vs-button color="primary" :disabled="uniendo" @click="acceptAlert">{{ uniendo ? 'Uniéndome…' : 'Unirme al curso' }}</vs-button>
        </div>
    </vs-popup>

    <encabezado-curso titulo="Mis cursos" :subtitulo="subtituloCursos" icono="BookOpenIcon" color="azul" regresar-a="/home" :con-regresar="false">
        <vs-button color="primary" icon-pack="feather" icon="icon-plus" @click="activePrompt = true">Unirme a un curso</vs-button>
    </encabezado-curso>

    <!-- Buscador (solo si hay varios cursos) -->
    <div v-if="cursos.length > 1" class="ce-barra">
        <vs-input v-if="cursos.length > 6" v-model="busqueda" class="ce-buscar" icon-pack="feather" icon="icon-search" placeholder="Buscar curso o docente…" aria-label="Buscar curso" />
        <ToggleVista v-model="vista" clave="cursos" class="ce-toggle" />
    </div>

    <!-- Cargando -->
    <ul v-if="cargando && !cursos.length" class="ce-grid" :class="{ 'ce-lista': vista === 'lista' }" aria-busy="true" aria-label="Cargando cursos">
        <li v-for="n in 3" :key="'sk' + n">
            <vx-card class="ce-tarjeta ce-esqueleto">
                <span class="ce-sk ce-sk-icono"></span><span class="ce-sk ce-sk-linea"></span><span class="ce-sk ce-sk-linea ce-sk-corta"></span><span class="ce-sk ce-sk-boton"></span>
            </vx-card>
        </li>
    </ul>

    <!-- Sin cursos -->
    <vx-card v-else-if="!cursos.length" class="ce-vacio">
        <feather-icon icon="BookOpenIcon" svgClasses="w-6 h-6" class="ce-vacio-icono p-3 inline-flex rounded-full text-primary" :style="estiloIcono('primary')" />
        <p class="ce-vacio-titulo">Todavía no estás en ningún curso</p>
        <p class="ce-vacio-texto">Pide a tu docente el código del curso, toca «Unirme a un curso» y escríbelo.</p>
        <vs-button color="primary" icon-pack="feather" icon="icon-plus" @click="activePrompt = true">Unirme a un curso</vs-button>
    </vx-card>

    <vx-card v-else-if="!cursosFiltrados.length" class="ce-vacio">
        <feather-icon icon="SearchIcon" svgClasses="w-6 h-6" class="ce-vacio-icono p-3 inline-flex rounded-full text-primary" :style="estiloIcono('primary')" />
        <p class="ce-vacio-titulo">No encontramos ese curso</p>
        <p class="ce-vacio-texto">Revisa cómo lo escribiste o borra la búsqueda.</p>
    </vx-card>

    <!-- Cursos -->
    <ul v-else class="ce-grid" :class="{ 'ce-lista': vista === 'lista' }" aria-label="Mis cursos">
        <li v-for="(section, index) in cursosFiltrados" :key="index">
            <vx-card class="ce-tarjeta">
                <div class="ce-tarjeta-cab">
                    <feather-icon icon="BookOpenIcon" svgClasses="w-5 h-5" class="ce-icono p-3 inline-flex rounded-full text-primary" :style="estiloIcono('primary')" />
                    <div class="ce-tarjeta-texto">
                        <h3 class="ce-nombre">{{ section.cursos.nombre }} <span v-if="section.cursos.aula" class="ce-paralelo">· {{ section.cursos.aula }}</span></h3>
                        <p class="ce-area" :title="section.cursos.seccion">{{ section.cursos.seccion }}</p>
                    </div>
                </div>

                <p v-if="section.docente.length > 0" class="ce-docente"><feather-icon icon="UserIcon" svgClasses="w-4 h-4" /> Docente: <b>{{ section.docente[0].docente }}</b></p>

                <div class="ce-estado">
                    <vs-chip v-if="pendientes(section) > 0" color="warning" transparent>
                        <feather-icon icon="AlertCircleIcon" svgClasses="w-4 h-4" class="mr-1" />
                        {{ pendientes(section) }} tarea{{ pendientes(section) == 1 ? '' : 's' }} pendiente{{ pendientes(section) == 1 ? '' : 's' }}
                    </vs-chip>
                    <vs-chip v-else-if="pendientesPorCurso[section.cursos.idcurso] === 0" color="success" transparent>
                        <feather-icon icon="CheckCircleIcon" svgClasses="w-4 h-4" class="mr-1" /> Sin tareas pendientes
                    </vs-chip>
                    <span v-else class="ce-sk ce-sk-chip" aria-label="Cargando tareas pendientes"></span>
                </div>

                <vs-chip class="ce-codigo">Código: <b class="ml-1">{{ section.cursos.codigo }}</b></vs-chip>
                <p v-if="section.cursos.updated_at" class="ce-fecha">Actualizado {{ fechaCorta(section.cursos.updated_at) }}</p>

                <div class="ce-acciones">
                    <vs-button class="ce-btn-ver" color="primary" icon-pack="feather" icon="icon-arrow-right" icon-after
                        @mouseenter="precargarConteos(section.cursos)" @focus="precargarConteos(section.cursos)" @mouseleave="cancelarPrecarga" @touchstart="cargarConteos(section.cursos)"
                        @click="getIfNecesidadEducativa(section.cursos.codigo);showModal = true; tmpSeccion= section.cursos;abrirCurso(section.cursos);">
                        Ver contenido
                    </vs-button>
                </div>
            </vx-card>
        </li>
    </ul>

    <!-- Contenido del curso: accesos -->
    <vs-popup class="ce-popup ce-popup-accesos" title="¿Qué quieres ver?" :active.sync="showModal">
        <p v-if="tmpSeccion" class="ce-popup-texto">{{ tmpSeccion.nombre }}<span v-if="tmpSeccion.seccion"> · {{ tmpSeccion.seccion }}</span></p>
        <div class="ce-accesos">
            <vx-card v-for="op in opciones" :key="op.clave" class="ce-acceso cursor-pointer" role="button" tabindex="0" :aria-label="op.titulo" @click="abrirOpcion(op.clave)" @keyup.enter="abrirOpcion(op.clave)">
                <div class="ce-acceso-cuerpo">
                    <feather-icon :icon="op.icono" svgClasses="w-6 h-6" class="p-3 inline-flex rounded-full" :class="'text-' + colorVs(op.color)" :style="estiloIcono(colorVs(op.color))" />
                    <span class="ce-acceso-texto">{{ op.titulo }}</span>
                    <template v-if="cuenta(op.clave)">
                        <span v-if="cuenta(op.clave).cargando" class="ce-sk ce-sk-chip" aria-label="Cargando"></span>
                        <vs-chip v-else :color="colorVs(cuenta(op.clave).tono)" :transparent="!!colorVs(cuenta(op.clave).tono)">{{ cuenta(op.clave).texto }}</vs-chip>
                    </template>
                </div>
            </vx-card>
        </div>
    </vs-popup>
</div>
</template>

<script>
import Vue from 'vue'
import axios from 'axios'
import vSelect from 'vue-select'
import historicomix from '../../mixins/historicomix'
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
import ToggleVista from '@/views/estudiantes/componentes/ToggleVista.vue'
Vue.use(axios)
import {
    mapState
} from 'vuex'
export default {
  mixins: [historicomix],
    data() {
        return {
            showModal: false,
            popupActive: false,
            instituciones: [],
            ciudades: [],
            ciudad: '',
            institucion: '',
            curso: [],
            usuario: [],
            activePrompt: false,
            errorCodigo: '',
            uniendo: false,
            menuOpciones: false,
            isNavOpen: false,
            codigo: '',
            tmpSeccion: '',
            simulador:0,
            //variables para necesidad educativa
            ifHaveNecesidad:false,
            //fin variables para necesidad educativa
            pendientesPorCurso: {},
            // cuántos elementos tiene el curso abierto en cada sección (undefined = cargando, null = sin dato)
            conteos: {},
            conteosCurso: '',
            // buscador y estado de carga de la lista
            busqueda: '',
            cargando: true,
            vista: 'cuadricula',
        }
    },
    computed: {
        ...mapState(['cursos']),
        subtituloCursos() {
            return this.cursos.length ? 'Toca un curso para ver tus tareas, foros y material.' : 'Aquí aparecen las clases de tus docentes.'
        },
        // filtra por curso, área o docente (sin tildes)
        cursosFiltrados() {
            const norm = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
            const q = norm(this.busqueda).trim()
            if (!q) return this.cursos
            return this.cursos.filter(s => norm([s.cursos.nombre, s.cursos.seccion, s.cursos.aula, s.docente && s.docente[0] && s.docente[0].docente].join(' ')).includes(q))
        },
        // accesos que se muestran dentro de un curso
        opciones() {
            const o = [
                { clave: 'tareas', titulo: 'Mis tareas', icono: 'ClipboardIcon', color: 'azul' },
                { clave: 'proyectos', titulo: 'Proyectos', icono: 'BriefcaseIcon', color: 'violeta' },
                { clave: 'foros', titulo: 'Foros', icono: 'MessageCircleIcon', color: 'verde' },
                { clave: 'material', titulo: 'Material de apoyo', icono: 'FolderIcon', color: 'ambar' },
                { clave: 'evaluaciones', titulo: 'Evaluaciones', icono: 'CheckSquareIcon', color: 'rosa' },
                { clave: 'juegos', titulo: 'Zona de diversión', icono: 'SmileIcon', color: 'violeta' },
                { clave: 'fichas', titulo: 'Fichas', icono: 'FileTextIcon', color: 'azul' },
            ]
            if (this.simulador > 0) o.push({ clave: 'simulador', titulo: 'Simulador', icono: 'MonitorIcon', color: 'verde' })
            if (this.ifHaveNecesidad) o.push({ clave: 'necesidades', titulo: 'Necesidades educativas', icono: 'HeartIcon', color: 'rosa' })
            return o
        },
    },
    created() {
        localStorage.removeItem('codigo');
        localStorage.removeItem('idcurso');
        localStorage.removeItem('curso_foro');
        localStorage.removeItem('curso_proyecto');
        localStorage.removeItem('curso_material');
        localStorage.removeItem('curso_juego');
        this.usuario = JSON.parse(localStorage.getItem('usuario'));
        this.menuOpciones = false;

    },
    methods: {
        // 2026-11-24 17:04:31 → 24 nov 2026
        fechaCorta(t) {
            if (!t) return ''
            const [y, m, d] = String(t).split(' ')[0].split('-').map(Number)
            if (!y) return String(t)
            return new Intl.DateTimeFormat('es-EC', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(y, m - 1, d)).replace('.', '')
        },
        // color Vuexy según el tono (gris = chip sin color)
        colorVs(tono) {
            return { azul: 'primary', violeta: 'primary', verde: 'success', ambar: 'warning', rosa: 'danger', gris: null }[tono] || null
        },
        // fondo suave del ícono, como las tarjetas de estadísticas de Vuexy
        estiloIcono(color) {
            return { background: 'rgba(var(--vs-' + color + '),.15)' }
        },
        // tareas pendientes de un curso (0 si aún no cargó)
        pendientes(section) {
            return this.pendientesPorCurso[section.cursos.idcurso] || 0
        },
        // Texto y color de la píldora de cada acceso del curso ("3 pendientes", "Sin foros"…)
        cuenta(clave) {
            const pl = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios)
            if (clave === 'simulador') return { texto: pl(this.simulador, 'simulador', 'simuladores'), tono: 'azul' }
            if (clave === 'necesidades') return null
            const n = this.conteos[clave]
            if (n === undefined) return { cargando: true }
            if (n === null) return null
            const d = {
                tareas: n ? [pl(n, 'pendiente', 'pendientes'), 'ambar'] : ['Sin tareas pendientes', 'verde'],
                proyectos: n ? [pl(n, 'proyecto', 'proyectos'), 'violeta'] : ['Sin proyectos', 'gris'],
                foros: n ? [pl(n, 'foro', 'foros'), 'verde'] : ['Sin foros', 'gris'],
                material: n ? [pl(n, 'recurso', 'recursos'), 'ambar'] : ['Sin material', 'gris'],
                evaluaciones: n ? [n + ' por resolver', 'rosa'] : ['Sin pendientes', 'gris'],
                juegos: n ? [pl(n, 'juego', 'juegos'), 'violeta'] : ['Sin juegos', 'gris'],
                fichas: n ? [pl(n, 'ficha', 'fichas'), 'azul'] : ['Sin fichas', 'gris'],
            }[clave]
            return d ? { texto: d[0], tono: d[1] } : null
        },
        // Pide en paralelo cuántos elementos hay en cada sección del curso (los mismos endpoints de cada pantalla)
        // Si el curso se cargó hace menos de 2 min no se vuelve a pedir; si es más viejo se muestran los últimos números
        // mientras llegan los nuevos. Se llama también al acercar el mouse a «Ver contenido» (precargarConteos) para que
        // al abrir la ventana los números ya estén.
        precargarConteos(curso) {
            clearTimeout(this._tPrecarga)
            this._tPrecarga = setTimeout(() => this.cargarConteos(curso), 200)
        },
        cancelarPrecarga() { clearTimeout(this._tPrecarga) },
        cargarConteos(curso) {
            const me = this
            const codigo = curso.codigo
            const idusuario = me.usuario && me.usuario.idusuario
            if (!me._cacheConteos) me._cacheConteos = {}
            const previo = me._cacheConteos[codigo]
            if (previo && Date.now() - previo.t < 120000) { me.conteos = Object.assign({}, previo.datos); me.conteosCurso = codigo; return } // reciente o aún en camino: las respuestas que falten se pintan al llegar
            const reg = me._cacheConteos[codigo] = { t: Date.now(), datos: previo ? Object.assign({}, previo.datos) : {} }
            me.conteos = Object.assign({}, reg.datos)
            me.conteosCurso = codigo
            const poner = (clave, valor) => { reg.datos[clave] = valor; if (me.conteosCurso === codigo) me.$set(me.conteos, clave, valor) }
            const pedir = (clave, promesa, contar) => promesa.then(res => poner(clave, contar(res.data))).catch(() => poner(clave, null))
            const largo = d => (Array.isArray(d) ? d.length : (d && typeof d === 'object' && Object.keys(d).length ? 1 : 0))
            const S = me.$server_url
            const post = (url, campos) => { const f = new FormData(); Object.keys(campos).forEach(k => f.append(k, campos[k])); return me.$http.post(S + url, f) }

            if (me.pendientesPorCurso[curso.idcurso] !== undefined) poner('tareas', me.pendientesPorCurso[curso.idcurso])
            else pedir('tareas', me.$http.get(S + 'tareaEstudiantePendiente?idcurso=' + curso.idcurso + '&idusuario=' + idusuario), largo)
            pedir('proyectos', me.$http.get(S + 'proyectos?curso=' + codigo), largo)
            pedir('foros', me.$http.get(S + 'foros_curso/' + encodeURIComponent(codigo)), largo)
            pedir('evaluaciones', post('evaluacionesEstudianteCurso', { codigo: codigo, estudiante: idusuario }), largo)
            pedir('juegos', me.$http.get(S + 'juegos_has_curso/' + encodeURIComponent(codigo)), largo)
            pedir('fichas', me.$http.get(S + 'fichas?fichasEstudiante=yes&curso=' + encodeURIComponent(codigo)), largo)
            // material = material digital + archivos del docente
            Promise.all([
                post('material_curso', { codigo_curso: codigo, id_usuario: idusuario }),
                post('archivo_curso', { codigo_curso: codigo }),
            ]).then(r => poner('material', largo(r[0].data) + largo(r[1].data))).catch(() => poner('material', null))
        },
        // abre la sección elegida en la ventana de accesos (misma navegación de antes)
        abrirOpcion(clave) {
            const s = this.tmpSeccion
            if (clave === 'tareas') return this.verClase(s)
            if (clave === 'proyectos') return this.verProyectos(s)
            if (clave === 'foros') return this.verForo(s)
            if (clave === 'material') return this.verMaterial(s)
            if (clave === 'evaluaciones') return this.verEvaluaciones(s)
            if (clave === 'juegos') return this.verJuegos(s)
            if (clave === 'fichas') return this.$router.push('/estudiante/fichas')
            if (clave === 'simulador') return this.$router.push('/simulador/estudiante')
            if (clave === 'necesidades') return this.$router.push('/estudiante/necesidades-educativas')
        },
        //cuenta real de tareas pendientes por curso, con el mismo endpoint
        //que usa la pantalla de "Tareas Pendientes" (tareasp.vue), para que
        //el numero coincida con lo que el estudiante ve al entrar al curso
        cargarPendientesPorCurso(lista){
            let me = this
            if (!lista || lista.length == 0 || !me.usuario || !me.usuario.idusuario) return
            lista.forEach(function(section){
                let idcurso = section.cursos && section.cursos.idcurso
                if (!idcurso || me.pendientesPorCurso[idcurso] !== undefined) return
                me.$http.get(me.$server_url+'tareaEstudiantePendiente?idcurso='+idcurso+'&idusuario='+me.usuario.idusuario)
                    .then(function(res){
                        me.$set(me.pendientesPorCurso, idcurso, (res.data || []).length)
                    })
                    .catch(function(){
                        me.$set(me.pendientesPorCurso, idcurso, 0)
                    })
            })
        },
        abrirCurso(data){
            let me = this;
            localStorage.setItem('idasignatura',data.id_asignatura)
            localStorage.setItem('codigo_curso',data.codigo)
            localStorage.setItem('nombreasignatura',data.nombreasignatura)
            me.getSimuladoresEstudiante(data.codigo)
            me.cargarConteos(data)
        },
        //simulador estudiante
         getSimuladoresEstudiante(codigo_curso) {
            let me = this;
            this.$http.get(this.$server_url+'simulador?estudiante=yes'+'&codigo_curso='+codigo_curso)
                .then(function (res) {
                    me.simulador = res.data.length;
                    console.log(me.simulador)
                })
                .catch(function (error) {
                    console.log(error + ' error');
                })
        },
        getCurso() {
            let me = this;
            me.$vs.loading()
            this.$http.get(this.$server_url+'estudianteCurso?idusuario=' + me.usuario.idusuario)
                .then(function (response) {
                    me.curso = response.data.items[0].cursos;
                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    me.$vs.loading.close()

                })
        },
        verClase(clase) {
          let me = this
          localStorage.idcurso    = clase.idcurso;
          localStorage.codigo     = clase.codigo;
          this.$router.push('/estudiante/curso/virtual');
        },
        acceptAlert() {
            let me = this;
            if (me.uniendo) return
            if (!me.codigo) {
                me.errorCodigo = 'Escribe el código de tu curso.'
                if (me.$refs.campoCodigoCurso) me.$refs.campoCodigoCurso.focus()
                return
            }
            let formData = new FormData();
            formData.append('codigo', me.codigo);
            formData.append('idusuario', me.usuario.idusuario);
            me.uniendo = true
            me.errorCodigo = ''
            this.$http.post(this.$server_url+'addClase', formData)
                .then(function (response) {
                    me.uniendo = false
                    if (response.data.status == '1') {
                        me.$vs.notify({ text: response.data.message, color: 'success', iconPack: 'feather', icon: 'icon-check' })
                        me.codigo = ''
                        me.activePrompt = false
                        me.getCurso();
                        window.location.reload();
                    } else {
                        // se queda abierta para corregir el código
                        me.errorCodigo = response.data.message || 'No encontramos un curso con ese código.'
                    }
                })
                .catch(function () {
                    me.uniendo = false
                    me.errorCodigo = 'No pudimos conectar. Revisa tu internet e inténtalo otra vez.'
                })
        },
        cerrarUnirme() {
            if (this.uniendo) return
            this.activePrompt = false
            this.codigo = ''
            this.errorCodigo = ''
        },
        verEvaluaciones(section) {
            localStorage.codigo = section.codigo;
            localStorage.idcurso = section.idcurso;
            this.$router.push(`/estudiante/evaluaciones`);
        },
        verForo(section) {
            let me = this;
            localStorage.curso_foro = JSON.stringify(section);
            me.$router.push(`/estudiante/foro`);
        },
        verProyectos(section) {
            let me = this;
            localStorage.curso_proyecto = JSON.stringify(section);
            me.$router.push(`/estudiante/proyectos2`);
        },
        verMaterial(section) {
            let me = this;
            console.log(section)
            localStorage.curso_material = JSON.stringify(section);
            me.$router.push(`/estudiante/material`);
        },
        verJuegos(section) {
            let me = this;
            // console.log(section)
            localStorage.curso_juego = JSON.stringify(section);
            me.$router.push(`/estudiante/zonadiversion`);
        },
        getInstitucion() {
            let me = this;
            this.$http.get(this.$server_url+'verificarInstitucion/' + me.usuario.idusuario)
                .then(function (response) {
                    if (response.data[0].institucion_idInstitucion === null) {
                        me.getCiudad();
                        me.popupActive = true
                    }
                })
                .catch(function (error) {
                    console.log(error);
                })
        },
        getCiudad() {
            let me = this;
            this.$http.get(this.$server_url+'ciudades')
                .then(function (response) {
                    me.ciudades = response.data;
                })
                .catch(function (error) {})
        },
        verInstCiudad() {
            let me = this;
            this.$http.get(this.$server_url+'verInstitucionCiudad/' + me.ciudad.id)
                .then(function (response) {
                    me.instituciones = response.data;
                })
                .catch(function (error) {})
        },
      asignarInstitucion() {
          let me = this;
          if (me.institucion === '' || me.institucion === null) {
              me.$vs.notify({
                  text: 'Seleccione una institución antes de guardar',
                  color: 'danger',
                  iconPack: 'feather',
                  icon: 'icon-alert-triangle'
              });
              return;
          }
          var formData = new FormData();
          formData.append("institucion", me.institucion.id);
          formData.append("usuario", me.usuario.idusuario);
          this.$http.post(this.$server_url+'asignarInstitucion', formData)
              .then(function (response) {
                  me.popupActive = false;
                  me.$vs.notify({
                      text: 'Institución guardada exitosamente',
                      color: 'success',
                      iconPack: 'feather',
                      icon: 'icon-check'
                  });
              })
              .catch(function (error) {
                  console.log(error);
              })
      },
      //*********NECESIDADES EDUCATIVAS****
      getIfNecesidadEducativa(curso){
        let me = this
        this.$http.get(this.$server_url+'ifAsignadoCurso/'+curso)
          .then(function (res) {
            if(res.data.length > 0){
              me.ifHaveNecesidad = true
            }else{
              me.ifHaveNecesidad = false
            }
          })
          .catch(function (error) {
              console.log(error + ' error');
          })
      },
    },
    components: {
        'v-select': vSelect,
        EncabezadoCurso,
        ToggleVista,
    },
    // vs-popup se mueve a <body>: al salir de la pantalla se quita para que no quede abierto sobre la siguiente
    beforeDestroy() {
        this.$children.forEach(c => { if (c.$options.name === 'VsPopup' && c.$el && c.$el.parentNode) c.$el.parentNode.removeChild(c.$el) })
    },
    watch: {
        // al abrir «Unirme» el foco va al campo; al cerrar (también con la X) se limpia
        activePrompt(v) {
            if (v) setTimeout(() => { const c = this.$refs.campoCodigoCurso; if (c && c.$refs.vsinput) c.$refs.vsinput.focus() }, 150)
            else { this.codigo = ''; this.errorCodigo = '' }
        },
        cursos(lista) {
            this.cargarPendientesPorCurso(lista)
        },
    },
    mounted() {
        // al terminar de traer los cursos se quita el esqueleto
        Promise.resolve(this.$store.dispatch('getTareas')).then(() => { this.cargando = false }).catch(() => { this.cargando = false })
        this.cargarPendientesPorCurso(this.cursos)
        this.linkEvaluacion = localStorage.getItem('evaluacionxLink')
        if (this.linkEvaluacion) {
            this.urlBack = window.location.href
            this.urlV = this.urlBack.split('/')
            this.urlOrigen = this.urlV[0] + '/' + this.urlV[1] + '/' + this.urlV[2]
            this.vectorLink = (this.linkEvaluacion).split('-')
            this.evaluacionUrl()
        }
        this.getInstitucion();
    }
}
</script>

<style lang="css">
.modal-mask {
    position: fixed;
    z-index: 9999;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-color: rgba(0, 0, 0, .5);
    display: table;
    transition: opacity .3s ease;
}

.modal-wrapper {
    display: table-cell;
    vertical-align: middle;
}

.modal-container {
    width: 700px;
    z-index: 999;
    margin: 0px auto;
    padding: 10px;
    background-color: #fff;
    border-radius: 5px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, .33);
    transition: all .3s ease;
    font-family: Helvetica, Arial, sans-serif;
}

.modal-header h3 {
    margin-top: 10px;
    color: #42b983;
}

.modal-body {
    margin: 5px 0;
}

.modal-default-button {
    float: right;
}

/*
 * The following styles are auto-applied to elements with
 * transition="modal" when their visibility is toggled
 * by Vue.js.
 *
 * You can easily play with the modal transition by editing
 * these styles.
 */

.modal-enter {
    opacity: 0;
}

.modal-leave-active {
    opacity: 0;
}

.modal-enter .modal-container,
.modal-leave-active .modal-container {
    -webkit-transform: scale(1.1);
    transform: scale(1.1);
}

.btn-opciones {
    display: inline-block;
    cursor: pointer;
    background-color: rgb(255, 252, 248);
    padding: 5px;
    border: solid 1px rgb(248, 240, 231);
    border-radius: 10px;
}

.btn-opciones:hover {
    background-color: rgb(248, 240, 231);
}
</style>

<style scoped>
/* Solo acomodo (grid/flex/espaciado); el aspecto lo ponen los componentes Vuexy */
.ce-barra { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
.ce-buscar { flex: 1; max-width: 360px; }
.ce-toggle { margin-left: auto; }

.ce-vacio { text-align: center; }
.ce-vacio >>> .vx-card__body { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 40px 16px; }
.ce-vacio-titulo { margin: 0; font-size: 1rem; font-weight: 600; }
.ce-vacio-texto { margin: 0 0 4px; max-width: 420px; font-size: 0.875rem; opacity: 0.75; }

.ce-grid { display: grid; grid-template-columns: 1fr; gap: 20px; margin: 0; padding: 0; list-style: none; }
.ce-grid > li { display: flex; }
.ce-tarjeta { margin: 0; }
.ce-tarjeta >>> .vx-card__body { display: flex; flex-direction: column; gap: 12px; height: 100%; padding: 1.25rem; }
.ce-tarjeta-cab { display: flex; align-items: center; gap: 12px; }
.ce-icono { flex-shrink: 0; }
.ce-tarjeta-texto { flex: 1; min-width: 0; }
.ce-nombre { margin: 0; font-size: 1rem; font-weight: 600; line-height: 1.3; }
.ce-paralelo { font-weight: 500; opacity: 0.7; }
.ce-area { margin: 2px 0 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.8rem; opacity: 0.7; }
.ce-docente { display: flex; align-items: center; gap: 6px; margin: 0; font-size: 0.85rem; opacity: 0.85; }
.ce-estado { min-height: 28px; }
.ce-codigo { width: fit-content; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.ce-fecha { margin: -4px 0 0; font-size: 0.75rem; opacity: 0.6; }
/* en tarjetas: un botón debajo del otro, a todo el ancho y sin partir el texto */
.ce-acciones { display: flex; flex-direction: column; align-items: stretch; gap: 8px; margin-top: auto; padding-top: 4px; }
.ce-acciones .vs-button { width: 100%; white-space: nowrap; }
.ce-btn-ver { flex: 1; }

/* Esqueletos de carga */
.ce-sk { display: block; background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%); background-size: 200% 100%; border-radius: 8px; animation: ce-brillo 1.4s ease-in-out infinite; }
.ce-sk-icono { width: 44px; height: 44px; border-radius: 50%; }
.ce-sk-linea { height: 14px; width: 80%; margin-top: 12px; }
.ce-sk-corta { width: 45%; }
.ce-sk-boton { height: 36px; width: 100%; margin-top: 12px; }
.ce-sk-chip { width: 150px; height: 24px; border-radius: 999px; }
.ce-esqueleto { pointer-events: none; }
@keyframes ce-brillo { from { background-position: 200% 0; } to { background-position: -200% 0; } }
@media (prefers-reduced-motion: reduce) { .ce-sk { animation: none; } }
body.theme-dark .ce-sk { background: linear-gradient(90deg, #1b2252 25%, #262e63 50%, #1b2252 75%); background-size: 200% 100%; }

/* Vista en lista: una fila por curso */
.ce-lista { grid-template-columns: minmax(0, 1fr) !important; gap: 12px; }
.ce-lista .ce-tarjeta >>> .vx-card__body { flex-direction: row; flex-wrap: wrap; align-items: center; gap: 8px 16px; padding: 12px 16px; }
.ce-lista .ce-tarjeta-cab { flex: 1 1 190px; min-width: 0; }
.ce-lista .ce-docente { flex: 0 0 auto; white-space: nowrap; }
.ce-lista .ce-fecha { display: none; }
.ce-lista .ce-acciones { flex: 0 0 auto; flex-direction: row; flex-wrap: wrap; margin: 0 0 0 auto; padding-top: 0; justify-content: flex-end; }
.ce-lista .ce-acciones .vs-button { width: auto; }
.ce-lista .ce-btn-ver { flex: none; }
.ce-lista .ce-esqueleto >>> .vx-card__body { min-height: 68px; }
@media (max-width: 639px) { .ce-lista .ce-acciones { flex: 1 1 100%; } .ce-lista .ce-btn-ver { flex: 1; } }
/* Pantallas anchas: columnas fijas para que las filas queden alineadas (curso · docente · estado · código · acciones) */
@media (min-width: 1440px) {
  .ce-lista .ce-tarjeta >>> .vx-card__body { display: grid; align-items: center; column-gap: 16px; row-gap: 0; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1.1fr) 190px 150px 276px; }
  .ce-lista .ce-tarjeta-cab { grid-column: 1; grid-row: 1; }
  .ce-lista .ce-docente { grid-column: 2; grid-row: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ce-lista .ce-estado { grid-column: 3; grid-row: 1; min-height: 0; }
  .ce-lista .ce-codigo { grid-column: 4; grid-row: 1; justify-self: start; white-space: nowrap; }
  .ce-lista .ce-acciones { grid-column: 5; grid-row: 1; flex-wrap: nowrap; }
  .ce-lista .ce-nombre { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
}
/* Tamaños medianos: el curso arriba y, debajo, docente · estado · código a la izquierda y los botones a la derecha */
@media (min-width: 640px) and (max-width: 1439px) {
  .ce-lista .ce-tarjeta-cab { flex: 1 1 100%; }
  .ce-lista .ce-docente, .ce-lista .ce-estado, .ce-lista .ce-codigo { flex: 0 0 auto; margin: 0; white-space: nowrap; }
  .ce-lista .ce-acciones { flex: 1 1 auto; }
}

/* Ventanas (vs-popup) */
.ce-popup >>> .vs-popup { width: 560px; max-width: calc(100vw - 16px); }
.ce-popup-estrecho >>> .vs-popup { width: 440px; }
.ce-popup-accesos >>> .vs-popup { width: 720px; }
.ce-popup-texto { margin: 0 0 14px; font-size: 0.9rem; opacity: 0.75; }
.ce-popup-botones { display: flex; justify-content: flex-end; gap: 10px; margin-top: 16px; }
.ce-accesos { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
.ce-acceso { margin: 0; }
.ce-acceso >>> .vx-card__body { padding: 1rem 0.75rem; }
.ce-acceso-cuerpo { display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center; }
.ce-acceso-texto { font-size: 0.9rem; font-weight: 600; }
.ce-acceso:hover { transform: translateY(-2px); }

@media (min-width: 640px) { .ce-grid { grid-template-columns: repeat(2, 1fr); } .ce-accesos { grid-template-columns: repeat(3, 1fr); } }
@media (min-width: 1280px) { .ce-grid { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 480px) { .ce-popup-botones { flex-direction: column-reverse; } }
</style>
