<template>
  <div class="dld">
    <div v-if="libros.length > 0">
      <!-- Unidades -->
      <vs-alert v-if="!unidadesLibro.length" active="true" color="primary" icon-pack="feather" icon="icon-info" role="status">Este libro todavía no tiene unidades cargadas. Puedes abrir el libro web completo con el botón «Abrir libro».</vs-alert>
      <ul v-else class="dld-unidades">
        <li v-for="(item, i) in unidadesLibro" :key="i">
          <vx-card class="dld-unidad" role="link" tabindex="0" :aria-label="nombreUnidad(item) + ' ' + item.unidad + ': ' + item.nombre_unidad" @click.native="abrirUnidad(item)" @keydown.native.enter="abrirUnidad(item)">
            <div class="dld-fila">
              <span class="dld-miniatura">
                <feather-icon icon="BookOpenIcon" svgClasses="w-5 h-5" class="dld-miniatura-icono text-primary" />
                <img class="dld-miniatura-img" :src="$data_url+'archivos/upload/libro/'+item.weblibro+'/portadas/unidad'+item.unidad+'.jpg'" alt="" loading="lazy" @error="$event.target.style.display = 'none'">
              </span>
              <span class="dld-unidad-texto">
                <vs-chip color="primary" class="dld-chip">{{ nombreUnidad(item) }} {{ item.unidad }}</vs-chip>
                <span class="dld-unidad-nombre">{{ item.nombre_unidad }}</span>
              </span>
              <feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" class="dld-flecha" />
            </div>
          </vx-card>
        </li>
      </ul>
    </div>
  </div>
</template>

<script>
import historicoMixin from "@/mixins/historicomix";
export default{
  mixins:[historicoMixin],
  data(){
    return{
      usuario:[],
      miusuario: '',
      grupo_usuario: '',
    }
  },
  props:{
    unidadesLibro:{
      type:Array,
      default:function(){
        return []
      }
    },
    libros:{
      type:Array,
      default:function(){
        return []
      }
    },
  },
  created(){
    let me = this
    me.usuario = JSON.parse(localStorage.getItem('usuario'));
    me.miusuario = me.usuario;
    me.grupo_usuario = me.miusuario.id_group;
  },
  methods:{
    nombreUnidad(item){
      return (item.txt_nombre_unidad == '' || item.txt_nombre_unidad == 'null' || item.txt_nombre_unidad === null) ? 'Unidad' : item.txt_nombre_unidad
    },
    abrirUnidad(item){
      this.datosStorage(this.libros[0])
      this.iractividades(item)
    },
    datosStorage(url){
      let me = this
      localStorage.nombrelibroSelec = url.nombrelibro
      localStorage.carpetaLibroSelec = url.weblibro
    },
    datolibro(url) {
      let me = this;
      localStorage.url = url.weblibro;
      for (let index = 0; index < me.unidadesLibro.length; index++) {
          if (index == 0) {
              localStorage.pag_inicio = me.unidadesLibro[index].pag_inicio
          }
          localStorage.pag_fin = me.unidadesLibro[index].pag_fin

      }
      let h_idinstitucion = me.miusuario.institucion_idInstitucion;
      let h_idusuario = me.miusuario.idusuario;
      let h_idgrupo = me.miusuario.id_group;
      let h_idasignatura = url.idasignatura
      let h_nombreasignatura = url.nombreasignatura
      let h_recursotipo = 1; //1 = libro
      let datoHistorico = {
          'user_nombre': me.miusuario.nombres,
          'user_apellido': me.miusuario.apellidos,
          'user_email': me.miusuario.email,
          'user_cedula': me.miusuario.cedula,
          'recurso_accion': 'ver',
          'recurso_tipo': 'libro',
          'recurso_nombre': url.nombrelibro,
          'recurso_detalle': 'libro completo',
      }
      // console.log(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo,datoHistorico)
      me.historicoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico);
      me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
      localStorage.vistalibro = 'por_unidad'
      // this.$router.push('/docente/libro/digital');
      let route = this.$router.resolve({
          path: '/docente/libro/digital'
      });

      window.open(route.href, '_blank');
    },
    datolibro_guia(url) {
      let me = this;
      // Guardar la carpeta de weblibro_guia para que digital.vue la use
      localStorage.url_guiaweb = url.weblibro_guia;
      localStorage.url = url.weblibro_guia; // También actualizar url principal

      // Calcular el rango de paginas de la guia a partir de ESTE componente
      // (me.unidadesLibro es el prop recibido: son las unidades del folleto
      // cuando este componente se renderiza dentro de la seccion "Folletos",
      // o las del libro grande cuando se renderiza en la seccion "Libro").
      // Antes esto se dejaba en manos de un calculo global hecho en
      // desgloselibro.vue para el LIBRO GRANDE, y ese mismo localStorage se
      // reusaba aqui sin recalcular -> al abrir la guia de un folleto se
      // terminaba usando el rango de paginas del libro grande completo.
      let minPagInicioGuia = null
      let maxPagFinGuia = null
      let hasGuiaPages = false

      for (let i = 0; i < me.unidadesLibro.length; i++) {
          const unidad = me.unidadesLibro[i]

          if (unidad.pag_inicio_guia !== null && unidad.pag_inicio_guia !== 'null' &&
              unidad.pag_fin_guia !== null && unidad.pag_fin_guia !== 'null') {
              hasGuiaPages = true

              if (minPagInicioGuia === null || unidad.pag_inicio_guia < minPagInicioGuia) {
                  minPagInicioGuia = unidad.pag_inicio_guia
              }
              if (maxPagFinGuia === null || unidad.pag_fin_guia > maxPagFinGuia) {
                  maxPagFinGuia = unidad.pag_fin_guia
              }
          }
      }

      if (!hasGuiaPages && me.unidadesLibro.length > 0) {
          minPagInicioGuia = me.unidadesLibro[0].pag_inicio
          for (let i = 0; i < me.unidadesLibro.length; i++) {
              maxPagFinGuia = me.unidadesLibro[i].pag_fin
          }
      }

      localStorage.pag_inicio_guia = minPagInicioGuia
      localStorage.pag_fin_guia = maxPagFinGuia

      let h_idinstitucion = me.miusuario.institucion_idInstitucion;
      let h_idusuario = me.miusuario.idusuario;
      let h_idgrupo = me.miusuario.id_group;
      let h_idasignatura = url.idasignatura
      let h_nombreasignatura = url.nombreasignatura
      let h_recursotipo = 1; //1 = libro
      let datoHistorico = {
          'user_nombre': me.miusuario.nombres,
          'user_apellido': me.miusuario.apellidos,
          'user_email': me.miusuario.email,
          'user_cedula': me.miusuario.cedula,
          'recurso_accion': 'ver',
          'recurso_tipo': 'libro con guía',
          'recurso_nombre': url.nombrelibro,
          'recurso_detalle': 'libro completo con guía',
      }
      me.historicoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico);
      me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
      localStorage.vistalibro = 'por_unidad_guia'
      let route = this.$router.resolve({
          path: '/docente/libro/digital'
      });

      window.open(route.href, '_blank');
    },
    datopdfconguia(url) {
      let me = this
      // console.log(url)
      // return
      if (me.grupo_usuario == 9) {
          this.$vs.notify({
              text: 'El archivo no esta disponible en la version DEMO',
              color: 'warning',
              iconPack: 'feather',
              icon: 'icon-alert-triangle'
          })
          return
      }
      if (url.pdfconguia === null || url.pdfconguia === 'null') {
          me.$vs.notify({
              text: 'El PDF con guía aun no está disponible',
              color: 'warning',
              iconPack: 'feather',
              icon: 'icon-alert-triangle'
          })
          return
      }
      let h_idinstitucion = me.miusuario.institucion_idInstitucion;
      let h_idusuario = me.miusuario.idusuario;
      let h_idgrupo = me.miusuario.id_group;
      let h_idasignatura = url.idasignatura
      let h_nombreasignatura = url.nombreasignatura
      let h_recursotipo = 12; //12 = pdf con guia
      let datoHistorico = {
          'user_nombre': me.miusuario.nombres,
          'user_apellido': me.miusuario.apellidos,
          'user_email': me.miusuario.email,
          'user_cedula': me.miusuario.cedula,
          'recurso_accion': 'ver',
          'recurso_tipo': 'pdf con guia',
          'recurso_nombre': url.pdfconguia,
          'recurso_detalle': 'libro pdf guia',
      }
      // console.log(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo,datoHistorico)
      me.historicoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico);
      me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
      localStorage.url_guia = url.pdfconguia;
      window.open('/docente/libro/pdfconguia', '_blank');
    },
    datopdfguiadidactica(url) {
      let me = this
      if (me.grupo_usuario == 9) {
        this.$vs.notify({
            text: 'El archivo no esta disponible en la version DEMO',
            color: 'warning',
            iconPack: 'feather',
            icon: 'icon-alert-triangle'
        })
        return
      }
      if (url.guiadidactica === null || url.guiadidactica === 'null') {
        me.$vs.notify({
            text: 'La guía didáctica aun no está disponible',
            color: 'warning',
            iconPack: 'feather',
            icon: 'icon-alert-triangle'
        })
        return
      }

      let h_idinstitucion = me.miusuario.institucion_idInstitucion;
      let h_idusuario = me.miusuario.idusuario;
      let h_idgrupo = me.miusuario.id_group;
      let h_idasignatura = url.idasignatura
      let h_nombreasignatura = url.nombreasignatura
      let h_recursotipo = 14; //12 = guia didactica
      let datoHistorico = {
          'user_nombre': me.miusuario.nombres,
          'user_apellido': me.miusuario.apellidos,
          'user_email': me.miusuario.email,
          'user_cedula': me.miusuario.cedula,
          'recurso_accion': 'ver',
          'recurso_tipo': 'guia didactica',
          'recurso_nombre': url.guiadidactica,
          'recurso_detalle': '',
      }
      // console.log(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo,datoHistorico)
      me.historicoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico);
      me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
      localStorage.url_guiadid = url.guiadidactica;
      window.open('/docente/libro/pdfguiadidactica', '_blank');
    },
    iractividades(item) {
      let me = this;
      localStorage.url = item.weblibro
      // Guardar también weblibro_guia si existe para uso en unidades
      if (me.libros && me.libros.length > 0 && me.libros[0].weblibro_guia) {
        localStorage.url_guiaweb = me.libros[0].weblibro_guia
      }
      localStorage.indexUnidad = item.unidad
      localStorage.nombreUnidad = item.nombre_unidad
      localStorage.txtNombreUnidad = item.txt_nombre_unidad
      localStorage.valUnidad = item.unidad
      localStorage.idUnidad = item.id_unidad_libro
      localStorage.pag_inicio = item.pag_inicio
      localStorage.pag_fin = item.pag_fin
      localStorage.pag_inicio_guia = item.pag_inicio_guia
      localStorage.pag_fin_guia = item.pag_fin_guia

      let h_idinstitucion = me.miusuario.institucion_idInstitucion;
      let h_idusuario = me.miusuario.idusuario;
      let h_idgrupo = me.miusuario.id_group;
      let h_idasignatura = localStorage.idasignatura
      let h_nombreasignatura = localStorage.nombreasignatura
      let h_recursotipo = 1; //1 = libro
      let datoHistorico = {
          'user_nombre': me.miusuario.nombres,
          'user_apellido': me.miusuario.apellidos,
          'user_email': me.miusuario.email,
          'user_cedula': me.miusuario.cedula,
          'recurso_accion': 'ver',
          'recurso_tipo': 'libro unidad',
          'recurso_nombre': 'unidad ' + item.unidad,
          'recurso_detalle': item.nombre_unidad,
      }
      // console.log(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo,datoHistorico)
      me.historicoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico);
      me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
      if (this.grupo_usuario == 10) {
          // perfil director
          this.$router.push('/director/institucion/docentes/contenidos/libro/unidad');
      }
      if (this.grupo_usuario == 16){
          this.$router.push('/colegios/docente/libro/desgloseunidad');
      }
      else {
          this.$router.push('/docente/libro/desgloseunidad');
      }
    },
  }
}
</script>
<style scoped>
/* Solo acomodo (grid/flex); el aspecto lo ponen vx-card, vs-chip y vs-alert */
.dld-unidades { display: grid; grid-template-columns: 1fr; gap: 16px; margin: 0; padding: 0; list-style: none; }
.dld-unidades > li { min-width: 0; }
.dld-unidad { height: 100%; margin-bottom: 0; cursor: pointer; }
.dld-fila { display: flex; align-items: center; gap: 12px; }
.dld-miniatura { position: relative; flex-shrink: 0; display: grid; place-items: center; width: 56px; height: 56px; overflow: hidden; border-radius: 8px; background: rgba(var(--vs-primary), 0.1); }
.dld-miniatura .dld-miniatura-icono { position: absolute !important; }
.dld-miniatura-img { position: relative; width: 100%; height: 100%; object-fit: cover; }
.dld-unidad-texto { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 4px; }
.dld-chip { margin: 0; }
.dld-unidad-nombre { display: -webkit-box; overflow: hidden; font-weight: 500; line-height: 1.35; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.dld-flecha { flex-shrink: 0; opacity: 0.5; }
@media (min-width: 640px) { .dld-unidades { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1280px) { .dld-unidades { grid-template-columns: repeat(3, 1fr); } }
</style>
