<template>
<div class="vx-col md:w-full w-full mb-base vp">
    <encabezado-curso :titulo="proyectos.nombre || 'Proyecto integrador'" subtitulo="Vista del proyecto" icono="LayersIcon" color="violeta" :regresar-a="regresarA" />

    <!-- Pestañas -->
    <vs-tabs v-model="tabIdx" color="primary" class="vp-tabs" alignment="left">
        <vs-tab v-for="t in pestanasVer" :key="t.valor" :label="t.nombre" icon-pack="feather" :icon="t.icono"></vs-tab>
    </vs-tabs>

    <!-- DATOS -->
    <div v-if="valor == 0" class="vp-panel">
        <div class="vp-fila">
            <vx-card>
                <span class="vp-etiqueta">Nombre</span>
                <p class="vp-valor">{{ proyectos.nombre }}</p>
            </vx-card>
            <vx-card>
                <span class="vp-etiqueta">Descripción</span>
                <p class="vp-valor">{{ proyectos.descripcion }}</p>
            </vx-card>
        </div>
        <div class="vp-fila">
            <vx-card v-if="proyectos.fileEstudiante != '' && proyectos.fileEstudiante !== null">
                <span class="vp-etiqueta">Archivo para el ESTUDIANTE</span>
                <div v-if="proyectos.fileEstudiante.length > 0" class="vp-archivo">
                    <feather-icon icon="PaperclipIcon" svgClasses="w-4 h-4" class="flex-shrink-0" />
                    <span class="vp-archivo-nom">{{ proyectos.fileEstudiante[0].archivo }}</span>
                    <vs-button color="primary" type="border" icon-pack="feather" icon="icon-eye" title="Visualizar" aria-label="Visualizar" @click="visualizar(proyectos.fileEstudiante[0])" />
                    <vs-button color="primary" type="border" icon-pack="feather" icon="icon-download" title="Descargar" aria-label="Descargar" @click="descargaArchivo(proyectos.fileEstudiante[0])" />
                </div>
            </vx-card>
            <vx-card v-if="proyectos.fileDocentes != '' && proyectos.fileDocentes !== null && grupo_usuario != 4">
                <span class="vp-etiqueta">Archivo para el DOCENTE</span>
                <div v-if="proyectos.fileDocentes.length > 0" class="vp-archivo">
                    <feather-icon icon="PaperclipIcon" svgClasses="w-4 h-4" class="flex-shrink-0" />
                    <span class="vp-archivo-nom">{{ proyectos.fileDocentes[0].archivo }}</span>
                    <vs-button color="primary" type="border" icon-pack="feather" icon="icon-eye" title="Visualizar" aria-label="Visualizar" @click="visualizar(proyectos.fileDocentes[0])" />
                    <vs-button color="primary" type="border" icon-pack="feather" icon="icon-download" title="Descargar" aria-label="Descargar" @click="descargaArchivo(proyectos.fileDocentes[0])" />
                </div>
            </vx-card>
        </div>
        <vx-card v-if="grupo_usuario == 1">
            <span class="vp-etiqueta">Asignaturas seleccionadas</span>
            <div v-if="proyectos.asignaturas != undefined" class="vp-chips">
                <vs-chip v-for="(item, index) in proyectos.asignaturas" :key="index" color="success"><feather-icon icon="CheckIcon" svgClasses="w-4 h-4" class="mr-1" /> {{ item.nombreasignatura }}</vs-chip>
            </div>
            <p v-else class="vp-valor">Sin asignaturas</p>
        </vx-card>
    </div>

    <!-- INTRODUCCIÓN … CONCLUSIONES -->
    <div v-if="seccionVer" :key="'s' + valor" class="vp-panel">
        <h4 class="vp-titulo">{{ seccionVer.nombre }}</h4>
        <vx-card v-if="proyectos[seccionVer.archivo] != '' && proyectos[seccionVer.archivo] !== null && proyectos[seccionVer.archivo].length > 0">
            <span class="vp-etiqueta">Archivo</span>
            <div class="vp-archivo">
                <feather-icon icon="PaperclipIcon" svgClasses="w-4 h-4" class="flex-shrink-0" />
                <span class="vp-archivo-nom">{{ proyectos[seccionVer.archivo][0].archivo }}</span>
                <vs-button color="primary" type="border" icon-pack="feather" icon="icon-eye" title="Visualizar" aria-label="Visualizar" @click="visualizar(proyectos[seccionVer.archivo][0])" />
                <vs-button color="primary" type="border" icon-pack="feather" icon="icon-download" title="Descargar" aria-label="Descargar" @click="descargaArchivo(proyectos[seccionVer.archivo][0])" />
            </div>
        </vx-card>
        <vx-card v-if="proyectos[seccionVer.texto]">
            <div class="vp-contenido" v-html="proyectos[seccionVer.texto]"></div>
        </vx-card>
        <vx-card v-else>
            <p class="vp-sin">Esta sección no tiene contenido.</p>
        </vx-card>
    </div>

    <!-- CRÉDITOS -->
    <div v-if="valor == 7" class="vp-panel">
        <h4 class="vp-titulo">Créditos</h4>
        <vx-card v-if="proyectos.creditos">
            <div class="vp-contenido" v-html="proyectos.creditos"></div>
        </vx-card>
        <vx-card v-else>
            <p class="vp-sin">Esta sección no tiene contenido.</p>
        </vx-card>
    </div>

    <!-- Estudiante: responder -->
    <div class="vx-col w-full m-1" v-if="grupo_usuario == 4">
        <vs-button v-if="valor==1" style="display: inline" class="m-1 flotante" @click="responder()" size="medium" icon-pack="feather" icon="icon-edit" color="primary" type="filled">Responder la Introducción</vs-button>
        <vs-button v-if="valor==2" style="display: inline" class="m-1 flotante" @click="responder()" size="medium" icon-pack="feather" icon="icon-edit" color="primary" type="filled">Responder las Tareas</vs-button>
        <vs-button v-if="valor==3" style="display: inline" class="m-1 flotante" @click="responder()" size="medium" icon-pack="feather" icon="icon-edit" color="primary" type="filled">Responder el Proceso</vs-button>
        <vs-button v-if="valor==4" style="display: inline" class="m-1 flotante" @click="responder()" size="medium" icon-pack="feather" icon="icon-edit" color="primary" type="filled">Responder los Recursos</vs-button>
        <vs-button v-if="valor==5" style="display: inline" class="m-1 flotante" @click="responder()" size="medium" icon-pack="feather" icon="icon-edit" color="primary" type="filled">Responder la Evaluación</vs-button>
        <vs-button v-if="valor==6" style="display: inline" class="m-1 flotante" @click="responder()" size="medium" icon-pack="feather" icon="icon-edit" color="primary" type="filled">Responder las Conclusiones</vs-button>
    </div>

    <vs-popup class="vp-popup" fullscreen title="" :active.sync="modalRespuestas">
        <div class="vx-col w-full">
            <b>{{titulo}}:</b> <br>
        </div>
        <vs-button color="primary" type="border" icon-pack="feather" @click="guardar_cerrar()" icon="icon-save">Guardar y cerrar</vs-button>
        <div class="vx-col w-full m-1 mb-base">
            <div v-if="valor==1">
                <div class="vx-col sm:w-1/2 lg:w-1/2 w-full mb-2" align="left" v-if="ocultar_pendiente">
                    <div class="borde-unidad p-3">
                        <div style="font-size: 12px;" class="mb-2">Adjuntar archivo </div>
                        <div v-if="respueta_pry.fileintroduccion != '' && respueta_pry.fileintroduccion !== null " class="m-1">
                            <div v-if="respueta_pry.fileintroduccion.length >0" class="m-1">
                                <p><b>Archivo actual:</b></p>
                                <p>
                                    <label v-if="respueta_pry.fileintroduccion[0].archivo.length < long_name_file"> {{respueta_pry.fileintroduccion[0].archivo}} </label>
                                    <label v-else>
                                        <span v-if="respueta_pry.fileintroduccion[0].archivo.length > (long_name_file+4)">
                                            {{respueta_pry.fileintroduccion[0].archivo.substr(0,long_name_file)}} .... {{respueta_pry.fileintroduccion[0].ext}}
                                        </span>
                                        <span v-else>
                                            {{respueta_pry.fileintroduccion[0].archivo}}
                                        </span>
                                    </label>
                                </p>
                                <p>
                                    <vx-tooltip text="Descargar" position="bottom" style="display: inline-block" color="primary">
                                        <vs-button style="display: inline" class="m-1" @click="descargaArchivo(respueta_pry.fileintroduccion[0])" size="small" icon-pack="feather" icon="icon-arrow-down" color="primary" type="border"></vs-button>
                                    </vx-tooltip>
                                    <vx-tooltip text="Visualizar" position="bottom" style="display: inline-block" color="primary">
                                        <vs-button style="display: inline" class="m-1" @click="visualizar(respueta_pry.fileintroduccion[0])" size="small" icon-pack="feather" icon="icon-eye" color="primary" type="border"></vs-button>
                                    </vx-tooltip>
                                    <vx-tooltip text="Reemplazar archivo" position="bottom" style="display: inline-block" color="danger">
                                        <vs-button style="display: inline" class="m-1" size="small" icon-pack="feather" icon="icon-shuffle" color="danger" type="border" @click="openConfirmEliminar(respueta_pry.fileintroduccion[0],3)"></vs-button>
                                    </vx-tooltip>
                                </p>
                            </div>
                        </div>
                        <div v-else>
                            <template v-if="porcentajeI == 0">
                                <input type="file" id="fileI" ref="fileI" class="vp-file-oculto" v-on:change="introduccionUpload()" />
                                <vs-button color="primary" type="border" icon-pack="feather" icon="icon-upload" @click="elegirArchivo('fileI')">Elegir archivo</vs-button>
                                <small v-if="fileI && fileI.name" class="ml-2">{{ fileI.name }}</small>
                            </template>
                            <div class="v-row text-left" v-if="porcentajeI>0">
                                <vs-progress style="height:25px" :percent="porcentajeI" color="success"> {{porcentajeI}}% </vs-progress>
                            </div><br>
                            <small class="text-danger" v-if="msj1I != '' "> {{msj1I}} <br></small>
                            <small class="text-danger" v-if="msj2I != '' "> {{msj2I}} <br></small>
                            <small>Tamaño máximo: {{limiteMegas}} MB.</small>
                        </div>
                    </div>
                </div>
                <quill-editor class="w-full alto" v-model="respueta_pry.introduccion"></quill-editor>
            </div>
            <div v-if="valor==2">
                <div class="vx-col sm:w-1/2 lg:w-1/2 w-full mb-2" align="left" v-if="ocultar_pendiente">
                    <div class="borde-unidad p-3">
                        <div style="font-size: 12px;" class="mb-2">Adjuntar archivo </div>
                        <div v-if="respueta_pry.filetareas != '' && respueta_pry.filetareas !== null " class="m-1">
                            <div v-if="respueta_pry.filetareas.length >0" class="m-1">
                                <p><b>Archivo actual:</b></p>
                                <p>
                                    <label v-if="respueta_pry.filetareas[0].archivo.length < long_name_file"> {{respueta_pry.filetareas[0].archivo}} </label>
                                    <label v-else>
                                        <span v-if="respueta_pry.filetareas[0].archivo.length > (long_name_file+4)">
                                            {{respueta_pry.filetareas[0].archivo.substr(0,long_name_file)}} .... {{respueta_pry.filetareas[0].ext}}
                                        </span>
                                        <span v-else>
                                            {{respueta_pry.filetareas[0].archivo}}
                                        </span>
                                    </label>
                                </p>
                                <p>
                                    <vx-tooltip text="Descargar" position="bottom" style="display: inline-block" color="primary">
                                        <vs-button style="display: inline" class="m-1" @click="descargaArchivo(respueta_pry.filetareas[0])" size="small" icon-pack="feather" icon="icon-arrow-down" color="primary" type="border"></vs-button>
                                    </vx-tooltip>
                                    <vx-tooltip text="Visualizar" position="bottom" style="display: inline-block" color="primary">
                                        <vs-button style="display: inline" class="m-1" @click="visualizar(respueta_pry.filetareas[0])" size="small" icon-pack="feather" icon="icon-eye" color="primary" type="border"></vs-button>
                                    </vx-tooltip>
                                    <vx-tooltip text="Reemplazar archivo" position="bottom" style="display: inline-block" color="danger">
                                        <vs-button style="display: inline" class="m-1" size="small" icon-pack="feather" icon="icon-shuffle" color="danger" type="border" @click="openConfirmEliminar(respueta_pry.filetareas[0],4)"></vs-button>
                                    </vx-tooltip>
                                </p>
                            </div>
                        </div>
                        <div v-else>
                            <template v-if="porcentajeT == 0">
                                <input type="file" id="fileT" ref="fileT" class="vp-file-oculto" v-on:change="tareaUpload()" />
                                <vs-button color="primary" type="border" icon-pack="feather" icon="icon-upload" @click="elegirArchivo('fileT')">Elegir archivo</vs-button>
                                <small v-if="fileT && fileT.name" class="ml-2">{{ fileT.name }}</small>
                            </template>
                            <div class="v-row text-left" v-if="porcentajeT>0">
                                <vs-progress style="height:25px" :percent="porcentajeT" color="success"> {{porcentajeT}}% </vs-progress>
                            </div><br>
                            <small class="text-danger" v-if="msj1T != '' "> {{msj1T}} <br></small>
                            <small class="text-danger" v-if="msj2T != '' "> {{msj2T}} <br></small>
                            <small>Tamaño máximo: {{limiteMegas}} MB.</small>
                        </div>
                    </div>
                </div>
                <quill-editor class="w-full alto" v-model="respueta_pry.tareas"></quill-editor>
            </div>
            <div v-if="valor==3">
                <div class="vx-col sm:w-1/2 lg:w-1/2 w-full mb-2" align="left" v-if="ocultar_pendiente">
                    <div class="borde-unidad p-3">
                        <div style="font-size: 12px;" class="mb-2">Adjuntar archivo </div>
                        <div v-if="respueta_pry.fileproceso != '' && respueta_pry.fileproceso !== null " class="m-1">
                            <div v-if="respueta_pry.fileproceso.length >0" class="m-1">
                                <p><b>Archivo actual:</b></p>
                                <p>
                                    <label v-if="respueta_pry.fileproceso[0].archivo.length < long_name_file"> {{respueta_pry.fileproceso[0].archivo}} </label>
                                    <label v-else>
                                        <span v-if="respueta_pry.fileproceso[0].archivo.length > (long_name_file+4)">
                                            {{respueta_pry.fileproceso[0].archivo.substr(0,long_name_file)}} .... {{respueta_pry.fileproceso[0].ext}}
                                        </span>
                                        <span v-else>
                                            {{respueta_pry.fileproceso[0].archivo}}
                                        </span>
                                    </label>
                                </p>
                                <p>
                                    <vx-tooltip text="Descargar" position="bottom" style="display: inline-block" color="primary">
                                        <vs-button style="display: inline" class="m-1" @click="descargaArchivo(respueta_pry.fileproceso[0])" size="small" icon-pack="feather" icon="icon-arrow-down" color="primary" type="border"></vs-button>
                                    </vx-tooltip>
                                    <vx-tooltip text="Visualizar" position="bottom" style="display: inline-block" color="primary">
                                        <vs-button style="display: inline" class="m-1" @click="visualizar(respueta_pry.fileproceso[0])" size="small" icon-pack="feather" icon="icon-eye" color="primary" type="border"></vs-button>
                                    </vx-tooltip>
                                    <vx-tooltip text="Reemplazar archivo" position="bottom" style="display: inline-block" color="danger">
                                        <vs-button style="display: inline" class="m-1" size="small" icon-pack="feather" icon="icon-shuffle" color="danger" type="border" @click="openConfirmEliminar(respueta_pry.fileproceso[0],5)"></vs-button>
                                    </vx-tooltip>
                                </p>
                            </div>
                        </div>
                        <div v-else>
                            <template v-if="porcentajeP == 0">
                                <input type="file" id="fileP" ref="fileP" class="vp-file-oculto" v-on:change="procesoUpload()" />
                                <vs-button color="primary" type="border" icon-pack="feather" icon="icon-upload" @click="elegirArchivo('fileP')">Elegir archivo</vs-button>
                                <small v-if="fileP && fileP.name" class="ml-2">{{ fileP.name }}</small>
                            </template>
                            <div class="v-row text-left" v-if="porcentajeP>0">
                                <vs-progress style="height:25px" :percent="porcentajeP" color="success"> {{porcentajeP}}% </vs-progress>
                            </div><br>
                            <small class="text-danger" v-if="msj1P != '' "> {{msj1P}} <br></small>
                            <small class="text-danger" v-if="msj2P != '' "> {{msj2P}} <br></small>
                            <small>Tamaño máximo: {{limiteMegas}} MB.</small>
                        </div>
                    </div>
                </div>
                <quill-editor class="w-full alto" v-model="respueta_pry.proceso"></quill-editor>
            </div>
            <div v-if="valor==4">
                <div class="vx-col sm:w-1/2 lg:w-1/2 w-full mb-2" align="left" v-if="ocultar_pendiente">
                    <div class="borde-unidad p-3">
                        <div style="font-size: 12px;" class="mb-2">Adjuntar archivo </div>
                        <div v-if="respueta_pry.filerecursos != '' && respueta_pry.filerecursos !== null " class="m-1">
                            <div v-if="respueta_pry.filerecursos.length >0" class="m-1">
                                <p><b>Archivo actual:</b></p>
                                <p>
                                    <label v-if="respueta_pry.filerecursos[0].archivo.length < long_name_file"> {{respueta_pry.filerecursos[0].archivo}} </label>
                                    <label v-else>
                                        <span v-if="respueta_pry.filerecursos[0].archivo.length > (long_name_file+4)">
                                            {{respueta_pry.filerecursos[0].archivo.substr(0,long_name_file)}} .... {{respueta_pry.filerecursos[0].ext}}
                                        </span>
                                        <span v-else>
                                            {{respueta_pry.filerecursos[0].archivo}}
                                        </span>
                                    </label>
                                </p>
                                <p>
                                    <vx-tooltip text="Descargar" position="bottom" style="display: inline-block" color="primary">
                                        <vs-button style="display: inline" class="m-1" @click="descargaArchivo(respueta_pry.filerecursos[0])" size="small" icon-pack="feather" icon="icon-arrow-down" color="primary" type="border"></vs-button>
                                    </vx-tooltip>
                                    <vx-tooltip text="Visualizar" position="bottom" style="display: inline-block" color="primary">
                                        <vs-button style="display: inline" class="m-1" @click="visualizar(respueta_pry.filerecursos[0])" size="small" icon-pack="feather" icon="icon-eye" color="primary" type="border"></vs-button>
                                    </vx-tooltip>
                                    <vx-tooltip text="Reemplazar archivo" position="bottom" style="display: inline-block" color="danger">
                                        <vs-button style="display: inline" class="m-1" size="small" icon-pack="feather" icon="icon-shuffle" color="danger" type="border" @click="openConfirmEliminar(respueta_pry.filerecursos[0],6)"></vs-button>
                                    </vx-tooltip>
                                </p>
                            </div>
                        </div>
                        <div v-else>
                            <template v-if="porcentajeR == 0">
                                <input type="file" id="fileR" ref="fileR" class="vp-file-oculto" v-on:change="recursoUpload()" />
                                <vs-button color="primary" type="border" icon-pack="feather" icon="icon-upload" @click="elegirArchivo('fileR')">Elegir archivo</vs-button>
                                <small v-if="fileR && fileR.name" class="ml-2">{{ fileR.name }}</small>
                            </template>
                            <div class="v-row text-left" v-if="porcentajeR>0">
                                <vs-progress style="height:25px" :percent="porcentajeR" color="success"> {{porcentajeR}}% </vs-progress>
                            </div><br>
                            <small class="text-danger" v-if="msj1R != '' "> {{msj1R}} <br></small>
                            <small class="text-danger" v-if="msj2R != '' "> {{msj2R}} <br></small>
                            <small>Tamaño máximo: {{limiteMegas}} MB.</small>
                        </div>
                    </div>
                </div>
                <quill-editor class="w-full alto" v-model="respueta_pry.recursos"></quill-editor>
            </div>
            <div v-if="valor==5">
                <div class="vx-col sm:w-1/2 lg:w-1/2 w-full mb-2" align="left" v-if="ocultar_pendiente">
                    <div class="borde-unidad p-3">
                        <div style="font-size: 12px;" class="mb-2">Adjuntar archivo </div>
                        <div v-if="respueta_pry.filevaluacion != '' && respueta_pry.filevaluacion !== null " class="m-1">
                            <div v-if="respueta_pry.filevaluacion.length >0" class="m-1">
                                <p><b>Archivo actual:</b></p>
                                <p>
                                    <label v-if="respueta_pry.filevaluacion[0].archivo.length < long_name_file"> {{respueta_pry.filevaluacion[0].archivo}} </label>
                                    <label v-else>
                                        <span v-if="respueta_pry.filevaluacion[0].archivo.length > (long_name_file+4)">
                                            {{respueta_pry.filevaluacion[0].archivo.substr(0,long_name_file)}} .... {{respueta_pry.filevaluacion[0].ext}}
                                        </span>
                                        <span v-else>
                                            {{respueta_pry.filevaluacion[0].archivo}}
                                        </span>
                                    </label>
                                </p>
                                <p>
                                    <vx-tooltip text="Descargar" position="bottom" style="display: inline-block" color="primary">
                                        <vs-button style="display: inline" class="m-1" @click="descargaArchivo(respueta_pry.filevaluacion[0])" size="small" icon-pack="feather" icon="icon-arrow-down" color="primary" type="border"></vs-button>
                                    </vx-tooltip>
                                    <vx-tooltip text="Visualizar" position="bottom" style="display: inline-block" color="primary">
                                        <vs-button style="display: inline" class="m-1" @click="visualizar(respueta_pry.filevaluacion[0])" size="small" icon-pack="feather" icon="icon-eye" color="primary" type="border"></vs-button>
                                    </vx-tooltip>
                                    <vx-tooltip text="Reemplazar archivo" position="bottom" style="display: inline-block" color="danger">
                                        <vs-button style="display: inline" class="m-1" size="small" icon-pack="feather" icon="icon-shuffle" color="danger" type="border" @click="openConfirmEliminar(respueta_pry.filevaluacion[0],7)"></vs-button>
                                    </vx-tooltip>
                                </p>
                            </div>
                        </div>
                        <div v-else>
                            <template v-if="porcentajeE == 0">
                                <input type="file" id="fileE" ref="fileE" class="vp-file-oculto" v-on:change="evaluacionUpload()" />
                                <vs-button color="primary" type="border" icon-pack="feather" icon="icon-upload" @click="elegirArchivo('fileE')">Elegir archivo</vs-button>
                                <small v-if="fileE && fileE.name" class="ml-2">{{ fileE.name }}</small>
                            </template>
                            <div class="v-row text-left" v-if="porcentajeE>0">
                                <vs-progress style="height:25px" :percent="porcentajeE" color="success"> {{porcentajeE}}% </vs-progress>
                            </div><br>
                            <small class="text-danger" v-if="msj1E != '' "> {{msj1E}} <br></small>
                            <small class="text-danger" v-if="msj2E != '' "> {{msj2E}} <br></small>
                            <small>Tamaño máximo: {{limiteMegas}} MB.</small>
                        </div>
                    </div>
                </div>
                <quill-editor class="w-full alto" v-model="respueta_pry.evaluacion"></quill-editor>
            </div>
            <div v-if="valor==6">
                <div class="vx-col sm:w-1/2 lg:w-1/2 w-full mb-2" align="left" v-if="ocultar_pendiente">
                    <div class="borde-unidad p-3">
                        <div style="font-size: 12px;" class="mb-2">Adjuntar archivo </div>
                        <div v-if="respueta_pry.fileconclusiones != '' && respueta_pry.fileconclusiones !== null " class="m-1">
                            <div v-if="respueta_pry.fileconclusiones.length >0" class="m-1">
                                <p><b>Archivo actual:</b></p>
                                <p>
                                    <label v-if="respueta_pry.fileconclusiones[0].name.length < long_name_file"> {{respueta_pry.fileconclusiones[0].name}} </label>
                                    <label v-else>
                                        <span v-if="respueta_pry.fileconclusiones[0].name.length > (long_name_file+4)">
                                            {{respueta_pry.fileconclusiones[0].name.substr(0,long_name_file)}} .... {{respueta_pry.fileconclusiones[0].ext}}
                                        </span>
                                        <span v-else>
                                            {{respueta_pry.fileconclusiones[0].name}}
                                        </span>
                                    </label>
                                </p>
                                <p>
                                    <vx-tooltip text="Descargar" position="bottom" style="display: inline-block" color="primary">
                                        <vs-button style="display: inline" class="m-1" @click="descargaArchivo(respueta_pry.fileconclusiones[0])" size="small" icon-pack="feather" icon="icon-arrow-down" color="primary" type="border"></vs-button>
                                    </vx-tooltip>
                                    <vx-tooltip text="Visualizar" position="bottom" style="display: inline-block" color="primary">
                                        <vs-button style="display: inline" class="m-1" @click="visualizar(respueta_pry.fileconclusiones[0])" size="small" icon-pack="feather" icon="icon-eye" color="primary" type="border"></vs-button>
                                    </vx-tooltip>
                                    <vx-tooltip text="Reemplazar archivo" position="bottom" style="display: inline-block" color="danger">
                                        <vs-button style="display: inline" class="m-1" size="small" icon-pack="feather" icon="icon-shuffle" color="danger" type="border" @click="openConfirmEliminar(respueta_pry.fileconclusiones[0],8)"></vs-button>
                                    </vx-tooltip>
                                </p>
                            </div>
                        </div>
                        <div v-else>
                            <template v-if="porcentajeC == 0">
                                <input type="file" id="fileC" ref="fileC" class="vp-file-oculto" v-on:change="conclusionUpload()" />
                                <vs-button color="primary" type="border" icon-pack="feather" icon="icon-upload" @click="elegirArchivo('fileC')">Elegir archivo</vs-button>
                                <small v-if="fileC && fileC.name" class="ml-2">{{ fileC.name }}</small>
                            </template>
                            <div class="v-row text-left" v-if="porcentajeC>0">
                                <vs-progress style="height:25px" :percent="porcentajeC" color="success"> {{porcentajeC}}% </vs-progress>
                            </div><br>
                            <small class="text-danger" v-if="msj1C != '' "> {{msj1C}} <br></small>
                            <small class="text-danger" v-if="msj2C != '' "> {{msj2C}} <br></small>
                            <small>Tamaño máximo: {{limiteMegas}} MB.</small>
                        </div>
                    </div>
                </div>
                <quill-editor class="w-full alto" v-model="respueta_pry.conclusiones"></quill-editor>
            </div>
        </div>
        <vs-button color="primary" type="border" icon-pack="feather" @click="guardar_cerrar()" icon="icon-save">Guardar y cerrar</vs-button>
    </vs-popup>

</div>
</template>

<script>
import historicoMixin from "@/mixins/historicomix";
import "quill/dist/quill.core.css";
import "quill/dist/quill.snow.css";
import "quill/dist/quill.bubble.css";
import {
    quillEditor
} from "vue-quill-editor";
import Vue from "vue";
import axios from "axios";
import vSelect from "vue-select";
import "vue-select/dist/vue-select.css";
import Datepicker from "vuejs-datepicker";
import flatPickr from "vue-flatpickr-component";
import "flatpickr/dist/flatpickr.css";
import StarRating from "vue-star-rating";
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
import {
    getIdFromUrl
} from "vue-youtube";
import VueYoutube from "vue-youtube";
Vue.use(VueYoutube);
Vue.use(axios);
export default {
    components: {
        EncabezadoCurso,
        StarRating,
        quillEditor,
        flatPickr,
        'v-select': vSelect,
    },
    mixins: [historicoMixin],
    data() {
        return {
            archivo: {
                'name': ''
            },
            archivodocente: {
                'name': ''
            },
            proyectos_asignaturas: [],
            idusuario: '',
            asignatura: '',
            nombre: '',
            descripcion: '',
            introduccion: '',
            tareas: '',
            proceso: '',
            recursos: '',
            evaluacion: '',
            conclusiones: '',
            creditos: '',
            estado: '',
            edita_local_WQ: '',
            edita: '',
            tipoProy: true,
            valor: 0,
            grupo_usuario: 0,
            id_proyecto: '',
            modalRespuestas: false,
            r_introduccion: '',
            r_tareas: '',
            r_proceso: '',
            r_recursos: '',
            r_evaluacion: '',
            r_conclusiones: '',
            titulo: '',
            // respueta_pry: [],
            id_resp_proyecto: '',
            datos: {
                'user_nombres': '',
                'user_apellidos': '',
                'user_email': '',
                'user_cedula': '',
                'user_idusuario': '',
                'user_name_usuario': '',
                'user_institucion': '',
                'user_grupo': '',
            },
            proyectos: {
                'nombre': '',
                'descripcion': '',
                'archivo': '',
                'archivodocente': '',
                'idusuario': '',
                'asignatura': {},
                'proyectos_asignaturas': [],
                'introduccion': '',
                'tareas': '',
                'proceso': '',
                'recursos': '',
                'evaluacion': '',
                'conclusiones': '',
                'creditos': '',
                'estado': '',
                'grupo_usuario': '',
                'fileIntroduccion': '',
                'fileTarea': '',
                'fileProceso': '',
                'fileRecurso': '',
                'fileEvaluacion': '',
                'fileConclusion': '',
                'asignaturas':'',
                'fileDocentes':'',
                'fileEstudiante':'',
            },
            respueta_pry: {
                'introduccion': '',
                'tareas': '',
                'proceso': '',
                'recursos': '',
                'evaluacion': '',
                'conclusiones': '',
                'fileconclusiones': '',
                'fileintroduccion': '',
                'fileproceso': '',
                'filerecursos': '',
                'filetareas': '',
                'filevaluacion': '',
            },
            long_name_file: 30, //cantidad maxima de caracteres a mostrar en el nombre del archivo
            limiteMegas: 10, //permitir maximo de megas
            bytes: 1048576, //para calculo de megas
            msj1I: '',
            msj2I: '',
            porcentajeI: 0,
            muyPesadoI: false,
            pesoArchivoI: 0,
            no_permitidoI: false,
            fileI: '',

            msj1T: '',
            msj2T: '',
            porcentajeT: 0,
            muyPesadoT: false,
            pesoArchivoT: 0,
            no_permitidoT: false,
            fileT: '',

            msj1P: '',
            msj2P: '',
            porcentajeP: 0,
            muyPesadoP: false,
            pesoArchivoP: 0,
            no_permitidoP: false,
            fileP: '',

            msj1R: '',
            msj2R: '',
            porcentajeR: 0,
            muyPesadoR: false,
            pesoArchivoR: 0,
            no_permitidoR: false,
            fileR: '',

            msj1E: '',
            msj2E: '',
            porcentajeE: 0,
            muyPesadoE: false,
            pesoArchivoE: 0,
            no_permitidoE: false,
            fileE: '',

            msj1C: '',
            msj2C: '',
            porcentajeC: 0,
            muyPesadoC: false,
            pesoArchivoC: 0,
            no_permitidoC: false,
            fileC: '',

            ocultar_pendiente: false,

            mensajePeso: 'El archivo que intenta cargar excede el peso permitido, favor verifique para continuar.',
            mensajeArchivo: 'El tipo de archivo que intenta enviar, no esta permitido, favor verifique',

            miusuario: '',
            webQ: '',
            nombreAsignatura: '',
        }
    },
    // vs-popup se mueve a <body>: al salir de la pantalla se quita para que no quede abierto sobre la siguiente
    beforeDestroy() {
        this.$children.forEach(c => { if (c.$options.name === 'VsPopup' && c.$el && c.$el.parentNode) c.$el.parentNode.removeChild(c.$el) })
    },
    computed: {
        // sección abierta como número para vs-tabs
        tabIdx: {
            get() { return this.valor },
            set(i) { this.valor = i },
        },
        pestanasVer() {
            return [
                { valor: 0, nombre: 'Datos', icono: 'icon-info' },
                { valor: 1, nombre: 'Introducción', icono: 'icon-book-open' },
                { valor: 2, nombre: 'Tareas', icono: 'icon-check-square' },
                { valor: 3, nombre: 'Proceso', icono: 'icon-git-branch' },
                { valor: 4, nombre: 'Recursos', icono: 'icon-folder' },
                { valor: 5, nombre: 'Evaluación', icono: 'icon-award' },
                { valor: 6, nombre: 'Conclusiones', icono: 'icon-flag' },
                { valor: 7, nombre: 'Créditos', icono: 'icon-users' },
            ]
        },
        // Sección de contenido (1 a 6) que se está viendo
        seccionVer() {
            const s = {
                1: { nombre: 'Introducción', texto: 'introduccion', archivo: 'fileIntroduccion' },
                2: { nombre: 'Tareas', texto: 'tareas', archivo: 'fileTarea' },
                3: { nombre: 'Proceso', texto: 'proceso', archivo: 'fileProceso' },
                4: { nombre: 'Recursos', texto: 'recursos', archivo: 'fileRecurso' },
                5: { nombre: 'Evaluación', texto: 'evaluacion', archivo: 'fileEvaluacion' },
                6: { nombre: 'Conclusiones', texto: 'conclusiones', archivo: 'fileConclusion' },
            }
            return s[this.valor] || null
        },
        regresarA() {
            if (this.grupo_usuario == 1) return '/proyectosAdmin2'
            if (this.grupo_usuario == 10) return '/director/institucion/docentes/contenidos/libro/curso/proyectos2'
            return '/docente/proyectos2'
        },
    },
    mounted() {

        this.usuario = JSON.parse(localStorage.getItem('usuario'))
        this.miusuario = this.usuario
        this.grupo_usuario = this.miusuario.id_group
        this.edita = localStorage.getItem('edita'); //edicion del webquest
        this.webQ = JSON.parse(localStorage.getItem('webq'));
        // console.log(  this.webQ)

        // if (this.grupo_usuario == 4) {
        //     this.proyecto = JSON.parse(localStorage.getItem("curso_proyecto"));
        //     // console.log( this.proyecto.codigo )
        //     this.datos.user_nombres = this.miusuario.nombres
        //     this.datos.user_apellidos = this.miusuario.apellidos
        //     this.datos.user_email = this.miusuario.email
        //     this.datos.user_cedula = this.miusuario.cedula
        //     this.datos.user_idusuario = this.miusuario.idusuario
        //     this.datos.user_name_usuario = this.miusuario.name_usuario
        //     this.datos.user_institucion = this.miusuario.institucion_idInstitucion
        //     this.datos.user_grupo = this.miusuario.id_group
        //     this.id_proyecto = this.webQ.idproyecto
        //     this.getProyecto();
        //     this.verificarRespuesta();
        // } else {
        //     }
            this.id_proyecto = this.webQ.id
            this.getProyecto();
    },
    methods: {
        // abre el selector de archivos (el input nativo va oculto detrás del botón de Vuexy)
        elegirArchivo(ref) {
            const el = this.$refs[ref]
            if (el && el.click) el.click()
        },
        getProyecto() {
            let me = this;
            me.$vs.loading()
            this.$http.get(this.$server_url+'proyectos/' + me.webQ.id)
            .then(res => {
                me.$vs.loading.close()
                let datos = res.data.files
                //files
                let fDocente      = []
                let fEstudiante   = []
                let fIntroduccion = []
                let fTarea        = []
                let fProceso      = []
                let fRecurso      = []
                let fEvaluacion   = []
                let fConclusion   = []
                fDocente       =  datos.filter(p => p.tipo == 1)
                fEstudiante    =  datos.filter(p => p.tipo == 2)
                fIntroduccion  =  datos.filter(p => p.tipo == 3)
                fTarea         =  datos.filter(p => p.tipo == 4)
                fProceso       =  datos.filter(p => p.tipo == 5)
                fRecurso       =  datos.filter(p => p.tipo == 6)
                fEvaluacion    =  datos.filter(p => p.tipo == 7)
                fConclusion    =  datos.filter(p => p.tipo == 8)
                me.proyectos.descripcion = res.data.descripcion
                me.proyectos.nombre = res.data.nombre
                me.proyectos.asignaturas = res.data.asignaturas
                //descripcion
                me.proyectos.introduccion  = res.data.introduccion
                me.proyectos.tareas = res.data.tarea 
                me.proyectos.proceso = res.data.proceso 
                me.proyectos.recursos = res.data.recurso
                me.proyectos.evaluacion = res.data.evaluacion
                me.proyectos.conclusiones = res.data.conclusion 
                me.proyectos.creditos = res.data.creditos
                //FILES
                me.proyectos.fileDocentes     = fDocente
                me.proyectos.fileEstudiante   = fEstudiante
                me.proyectos.fileIntroduccion  = fIntroduccion
                me.proyectos.fileTarea         = fTarea
                me.proyectos.fileProceso       = fProceso
                me.proyectos.fileRecurso       = fRecurso
                me.proyectos.fileEvaluacion    = fEvaluacion
                me.proyectos.fileConclusion    = fConclusion
            })
            .catch(e => {
                console.log('no se conecto a los proyectos ' + e)
                me.$vs.loading.close()
            })
        },
        // verificarRespuesta() {
        //     let me = this;
        //     axios.get('https://foro.prolipadigital.com.ec/respuestas-proyectos?idproyecto=' + me.id_proyecto + '&idusuario=' + me.miusuario.idusuario)
        //         .then(function (response) {
        //             me.respueta_pry = response.data[0]
        //             console.log(me.respueta_pry);
        //             me.id_resp_proyecto = me.respueta_pry.id
        //             // me.r_introduccion = me.respueta_pry.introduccion;
        //             // me.r_tareas = me.respueta_pry.tareas;
        //             // me.r_proceso = me.respueta_pry.proceso;
        //             // me.r_recursos = me.respueta_pry.recursos;
        //             // me.r_evaluacion = me.respueta_pry.evaluacion;
        //             // me.r_conclusiones = me.respueta_pry.conclusiones;
        //             // me.r_fileconclusiones = me.respueta_pry.fileconclusiones;
        //             // me.r_fileintroduccion = me.respueta_pry.fileintroduccion;
        //             // me.r_fileproceso = me.respueta_pry.fileproceso;
        //             // me.r_filerecursos = me.respueta_pry.filerecursos;
        //             // me.r_filetareas = me.respueta_pry.filetareas;
        //             // me.r_filevaluacion = me.respueta_pry.filevaluacion;
        //         })
        //         .catch(function (error) {
        //             // console.log(error + ' AUN NO TIENE RESPUESTAS')
        //         })
        // },
        // responder() {
        //     let me = this;
        //     me.modalRespuestas = true;
        //     switch (me.valor) {
        //         case 1:
        //             me.titulo = 'Responder la introducción';
        //             break;
        //         case 2:
        //             me.titulo = 'Responder la tarea';
        //             break;
        //         case 3:
        //             me.titulo = 'Responder el proceso';
        //             break;
        //         case 4:
        //             me.titulo = 'Responder el recurso';
        //             break;
        //         case 5:
        //             me.titulo = 'Responder la evaluación';
        //             break;
        //         default:
        //             me.titulo = 'Responder la conclusion';
        //             break;
        //     }
        // },
        introduccionUpload() {
            this.no_permitidoI = false;
            this.msj1I = '';
            this.msj2I = '';
            this.porcentajeI = 0;
            this.pesoArchivoI = 0;
            this.muyPesadoI = false;
            this.fileI = this.$refs.fileI.files[0];
            // verificar tamaño de archivo
            this.pesoArchivoI = (this.fileI.size / this.bytes).toFixed(2);
            if (this.pesoArchivoI > this.limiteMegas) {
                this.muyPesadoI = true;
                this.msj1I = this.mensajePeso;
            }
            if (this.fileI.type == 'application/x-msdownload') {
                this.no_permitidoI = true;
                this.msj2I = this.mensajeArchivo;
            }
        },
        tareaUpload() {
            this.no_permitidoT = false;
            this.msj1T = '';
            this.msj2T = '';
            this.porcentajeT = 0;
            this.pesoArchivoT = 0;
            this.muyPesadoT = false;
            this.fileT = this.$refs.fileT.files[0];
            // verificar tamaño de archivo
            this.pesoArchivoT = (this.fileT.size / this.bytes).toFixed(2);
            if (this.pesoArchivoT > this.limiteMegas) {
                this.muyPesadoT = true;
                this.msj1T = this.mensajePeso;
            }
            if (this.fileT.type == 'application/x-msdownload') {
                this.no_permitidoT = true;
                this.msj2T = this.mensajeArchivo;
            }
        },
        procesoUpload() {
            this.no_permitidoP = false;
            this.msj1P = '';
            this.msj2P = '';
            this.porcentajeP = 0;
            this.pesoArchivoP = 0;
            this.muyPesadoP = false;
            this.fileP = this.$refs.fileP.files[0];
            // verificar tamaño de archivo
            this.pesoArchivoP = (this.fileP.size / this.bytes).toFixed(2);
            if (this.pesoArchivoP > this.limiteMegas) {
                this.muyPesadoP = true;
                this.msj1P = this.mensajePeso;
            }
            if (this.fileP.type == 'application/x-msdownload') {
                this.no_permitidoP = true;
                this.msj2P = this.mensajeArchivo;
            }
        },
        recursoUpload() {
            this.no_permitidoR = false;
            this.msj1R = '';
            this.msj2R = '';
            this.porcentajeR = 0;
            this.pesoArchivoR = 0;
            this.muyPesadoR = false;
            this.fileR = this.$refs.fileR.files[0];
            // verificar tamaño de archivo
            this.pesoArchivoR = (this.fileR.size / this.bytes).toFixed(2);
            if (this.pesoArchivoR > this.limiteMegas) {
                this.muyPesadoR = true;
                this.msj1R = this.mensajePeso;
            }
            if (this.fileR.type == 'application/x-msdownload') {
                this.no_permitidoR = true;
                this.msj2R = this.mensajeArchivo;
            }
        },
        evaluacionUpload() {
            this.no_permitidoE = false;
            this.msj1E = '';
            this.msj2E = '';
            this.porcentajeE = 0;
            this.pesoArchivoE = 0;
            this.muyPesadoE = false;
            this.fileE = this.$refs.fileE.files[0];
            // verificar tamaño de archivo
            this.pesoArchivoE = (this.fileE.size / this.bytes).toFixed(2);
            if (this.pesoArchivoE > this.limiteMegas) {
                this.muyPesadoE = true;
                this.msj1E = this.mensajePeso;
            }
            if (this.fileE.type == 'application/x-msdownload') {
                this.no_permitidoE = true;
                this.msj2E = this.mensajeArchivo;
            }
        },
        conclusionUpload() {
            this.no_permitidoC = false;
            this.msj1C = '';
            this.msj2C = '';
            this.porcentajeC = 0;
            this.pesoArchivoC = 0;
            this.muyPesadoC = false;
            this.fileC = this.$refs.fileC.files[0];
            // verificar tamaño de archivo
            this.pesoArchivoC = (this.fileC.size / this.bytes).toFixed(2);
            if (this.pesoArchivoC > this.limiteMegas) {
                this.muyPesadoC = true;
                this.msj1C = this.mensajePeso;
            }
            if (this.fileC.type == 'application/x-msdownload') {
                this.no_permitidoC = true;
                this.msj2C = this.mensajeArchivo;
            }
        },
        // guardar_cerrar() {
        //     let me = this;
        //     me.modalRespuestas = false;
        //     // console.log(me.edita_local_WQ.id, me.miusuario.idusuario)

        //     if (me.id_resp_proyecto != '') {
        //         axios.put('https://foro.prolipadigital.com.ec/respuestas-proyectos/' + me.id_resp_proyecto, {
        //                 introduccion: me.respueta_pry.introduccion,
        //                 tareas: me.respueta_pry.tareas,
        //                 proceso: me.respueta_pry.proceso,
        //                 recursos: me.respueta_pry.recursos,
        //                 evaluacion: me.respueta_pry.evaluacion,
        //                 conclusiones: me.respueta_pry.conclusiones,
        //                 datos: me.datos,
        //                 idasignatura: me.webQ.idasignatura,
        //                 curso: me.webQ.curso
        //             })
        //             .then(function (response) {
        //                 me.respueta_pry = response.data
        //                 me.verificarRespuesta();
        //                 // console.log(me.respueta_pry);
        //                 me.$vs.notify({
        //                     text: 'Respuesta editada correctamente',
        //                     color: 'success',
        //                     iconPack: 'feather',
        //                     icon: 'icon-check'
        //                 })
        //             })
        //             .catch(function (error) {
        //                 console.log(error + ' NO SE EDITA')
        //             })

        //     } else {
        //         axios.post("https://foro.prolipadigital.com.ec/respuestas-proyectos", {
        //                 idproyecto: me.id_proyecto,
        //                 idusuario: me.miusuario.idusuario,
        //                 idasignatura: me.webQ.idasignatura,
        //                 introduccion: me.respueta_pry.introduccion,
        //                 tareas: me.respueta_pry.tareas,
        //                 proceso: me.respueta_pry.proceso,
        //                 recursos: me.respueta_pry.recursos,
        //                 evaluacion: me.respueta_pry.evaluacion,
        //                 conclusiones: me.respueta_pry.conclusiones,
        //                 datos: me.datos,
        //                 curso: me.webQ.curso
        //             })
        //             .then(function (response) {
        //                 me.verificarRespuesta();
        //                 me.$vs.notify({
        //                     text: 'Respuesta registrada correctamente',
        //                     color: 'success',
        //                     iconPack: 'feather',
        //                     icon: 'icon-alert-triangle'
        //                 })
        //                 me.$vs.loading.close()
        //             })
        //             .catch(error => {

        //                 me.$vs.loading.close()
        //             })
        //     }
        // },
        descargaArchivo(item) {
            // console.log(item)
            let me = this;
            let h_idinstitucion = me.miusuario.institucion_idInstitucion;
            let h_idusuario = me.miusuario.idusuario;
            let h_idgrupo = me.miusuario.id_group;
            let h_idasignatura = me.proyectos.asignaturas[0].asignatura_id;
            let h_nombreasignatura = me.proyectos.asignaturas[0].nombreasignatura;
            let h_recursotipo = 5; //5 = proyecto
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'descargar',
                'recurso_tipo': 'proyecto',
                'recurso_nombre': me.proyectos.nombre,
                'recurso_detalle': item.archivo,
            }
            // console.log(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico)
            me.historicoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico);
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
            if (this.grupo_usuario == 9) {
                this.$vs.notify({
                    text: 'El archivo no esta disponible en la version DEMO',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return
            }      
            let url2 = this.$data_url+'archivos/proyectos/'+item.url
            window.open(url2) 
            // this.$vs.loading();
            // axios({
            //         url: this.$server_url+'proyectoImagen/' + item.url,
            //         method: 'GET',
            //         responseType: 'blob',
            //     })
            //     .then((response) => {
            //         var fileURL = window.URL.createObjectURL(new Blob([response.data]));
            //         var fileLink = document.createElement('a');

            //         fileLink.href = fileURL;
            //         fileLink.setAttribute('download', item.url);
            //         // fileLink.setAttribute('download', item.archivo + item.ext);
            //         document.body.appendChild(fileLink);

            //         fileLink.click();
            //         this.$vs.notify({
            //             time: 6000,
            //             text: 'El archivo se esta descargando',
            //             color: 'success',
            //             iconPack: 'feather',
            //             icon: 'icon-check'
            //         })
            //         this.$vs.loading.close();
            //     })
            //     .catch(error => {
            //         this.$vs.notify({
            //             text: 'Error en la descarga del archivo',
            //             color: 'warning',
            //             iconPack: 'feather',
            //             icon: 'icon-alert-triangle'
            //         })
            //         this.$vs.loading.close();
            //     })
        },
        visualizar(item) {
            // console.log(item)

            let me = this;
            let h_idinstitucion = me.miusuario.institucion_idInstitucion;
            let h_idusuario = me.miusuario.idusuario;
            let h_idgrupo = me.miusuario.id_group;
            let h_idasignatura = me.proyectos.asignaturas[0].asignaturas_id;
            let h_nombreasignatura = me.proyectos.asignaturas[0].nombreasignatura;
            let h_recursotipo = 5; //5 = proyecto
            let datoHistorico = {
                'user_nombre': me.miusuario.nombres,
                'user_apellido': me.miusuario.apellidos,
                'user_email': me.miusuario.email,
                'user_cedula': me.miusuario.cedula,
                'recurso_accion': 'ver',
                'recurso_tipo': 'proyecto',
                'recurso_nombre': me.proyectos.nombre,
                'recurso_detalle': item.archivo,
            }
            // console.log(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico)
            me.historicoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura, h_nombreasignatura, h_recursotipo, datoHistorico);
            me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
            if (item.url.substr(-3) == "pdf" || item.url.substr(-3) == "png" || item.url.substr(-3) == "jpg" || item.url.substr(-3) == "PNG") {
                window.open(this.$data_url+'archivos/proyectos/' + item.url, '_blank');
            } else if ( item.url.substr(-3) == "doc" || item.url.substr(-3) == "ocx" || item.url.substr(-3) == "xls" || item.url.substr(-3) == "lsx" ) {
                window.open('https://view.officeapps.live.com/op/embed.aspx?src='+this.$data_url+'archivos/proyectos/' + item.url, '_blank');
            }

            // if (item.mime == "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
            //     window.open('https://view.officeapps.live.com/op/embed.aspx?src='+this.$data_url+ 'archivos/proyectos/'+ item.url)
            // } else if (item.mime = "application/pdf") {
            //     if (item.height != null && item.width != null) {
            //         //si tiene alto y ancho, es una imagen
            //         window.open(+this.$data_url + item.url);
            //     } else {
            //         window.open('https://docs.google.com/viewer?url='+this.$data_url+ 'archivos/proyectos/'+ item.url);
            //     }
            // } else {
            //     this.$vs.notify({
            //         text: 'El archivo no puede ser visualizado, por favor proceda con la descarga',
            //         color: 'warning',
            //         iconPack: 'feather',
            //         icon: 'icon-alert-triangle'
            //     })
            // }
        },
        volver() {
            let me = this;
            me.$router.go(-1)
        }

    }
}
</script>

<style>
.ql-editor,
.ql-blank {
    min-height: 170px !important;
}

.flotante {
    position: fixed;
    bottom: 30px;
    right: 80px;
    transition: all 300ms ease 0ms;
    box-shadow: 0px 8px 15px rgba(0, 0, 0, 0.1);
    z-index: 10;
}

/* La ventana de respuesta se cierra con «Guardar y cerrar» (sin la X) */
.vp-popup .vs-popup--close {
    display: none;
}

.borde-unidad {
    border: 1px dashed #ccc;
    padding: 6px;
    cursor: pointer;
}
</style>

<style scoped>
/* Solo acomodo; los controles son Vuexy */
.vp-tabs { margin-bottom: 16px; }
.vp-panel { display: flex; flex-direction: column; gap: 14px; }
.vp-panel .vx-card { margin-bottom: 0; }
.vp-titulo { margin: 0; }
.vp-fila { display: grid; grid-template-columns: 1fr; gap: 14px; }
.vp-fila:empty { display: none; }
.vp-etiqueta { display: block; margin-bottom: 6px; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.6; }
.vp-valor { margin: 0; font-size: 0.95rem; line-height: 1.5; word-break: break-word; white-space: pre-line; }
.vp-archivo { display: flex; align-items: center; gap: 8px; padding: 8px 10px; border: 1px solid rgba(128, 128, 128, 0.25); border-radius: 6px; }
.vp-archivo-nom { flex: 1; min-width: 0; font-size: 0.85rem; font-weight: 500; word-break: break-all; }
.vp-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.vp-contenido { overflow-wrap: anywhere; font-size: 0.95rem; line-height: 1.6; }
.vp-contenido img { max-width: 100%; height: auto; }
.vp-sin { margin: 0; padding: 12px 8px; text-align: center; font-size: 0.875rem; opacity: 0.7; }
.vp-file-oculto { display: none; }
@media (min-width: 768px) { .vp-fila { grid-template-columns: repeat(2, 1fr); } }
</style>

<style>
/* Contenido HTML del editor (viñetas, títulos, enlaces) */
.vp .vp-contenido ul { margin: 0.5em 0; padding-left: 1.5em; list-style: disc; }
.vp .vp-contenido ol { margin: 0.5em 0; padding-left: 1.5em; list-style: decimal; }
.vp .vp-contenido h1, .vp .vp-contenido h2, .vp .vp-contenido h3 { margin: 0.6em 0 0.3em; font-weight: 600; line-height: 1.25; }
.vp .vp-contenido h1 { font-size: 1.5rem; }
.vp .vp-contenido h2 { font-size: 1.25rem; }
.vp .vp-contenido h3 { font-size: 1.1rem; }
.vp .vp-contenido p { margin: 0.4em 0; }
.vp { padding-bottom: 72px; }
.vp .vp-contenido a { color: rgb(var(--vs-primary)); text-decoration: underline; }
.vp .vp-contenido blockquote { margin: 0.6em 0; padding-left: 12px; opacity: 0.85; border-left: 3px solid rgba(128, 128, 128, 0.4); }
</style>
