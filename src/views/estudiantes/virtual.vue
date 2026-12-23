<template>
<div class="le">
    <EncabezadoCurso titulo="Mis tareas" subtitulo="Revisa lo que tienes pendiente y lo que ya enviaste." icono="ClipboardIcon" color="azul" regresar-a="/estudiante/cursos" />

    <vs-tabs alignment="fixed">
        <vs-tab label="Tareas Pendientes">
            <v-tareasp></v-tareasp>
        </vs-tab>
        <vs-tab label="Tareas Enviadas">
            <v-tarease></v-tarease>
        </vs-tab>
    </vs-tabs>
</div>
</template>

<script>
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
import tareasp from './tareasp'
import tarease from './tarease'
import calificaciones from './calificaciones'
import foro from './foro'
export default {
    components: {
        EncabezadoCurso,
        'v-tareasp': tareasp,
        'v-tarease': tarease,
        'v-calificaciones': calificaciones,
        'v-foro': foro,
    },
    data() {
        return {
            isNavOpen: false,
        }
    },
}
</script>
