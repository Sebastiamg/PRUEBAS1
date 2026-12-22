<template>

    <div class="evc evc-root">
        <!---==============MODALES============-->
        <div v-if="popupEvalAleatoria" class="evc-modal-fondo evc-modal-fondo-alto">
            <div class="evc-modal evc-modal-chico" role="dialog" aria-modal="true">
                <div class="evc-modal-cab">
                    <h3 class="evc-modal-titulo">Cargar preguntas aleatorias</h3>
                    <button type="button" class="evc-modal-x" aria-label="Cerrar" @click="popupEvalAleatoria = false"><feather-icon icon="XIcon" svgClasses="w-5 h-5" /></button>
                </div>
                <div class="evc-modal-cuerpo">
            <div class="evc-pop evc-root evc-pop-chico">
                <p class="evc-aviso evc-aviso-ambar">Si modificó las unidades, guarde la evaluación antes de continuar.</p>
                <p class="evc-aviso evc-aviso-azul">Las preguntas aleatorias serán obtenidas únicamente del banco de preguntas de Prolipa.</p>
                <!--validacin si no existe preguntas-->
                <div v-if="ifNoExistePreguntas">
                    <!--validacion si mi institucion tiene evaluacion personalizada-->
                    <p v-if="datosInstitucion.length > 0 && datosInstitucion[0].evaluacion_personalizada == 1" class="evc-aviso evc-aviso-rojo">
                        Su <b>evaluación es personalizada</b>, no hay preguntas asignadas a su institución.
                    </p>
                </div>

                <div class="evc-tabla-caja">
                    <table class="evc-tabla">
                        <thead>
                            <tr>
                                <th>Tipo de pregunta</th>
                                <th class="evc-centro">Puntaje</th>
                                <th class="evc-centro">Disponibles</th>
                                <th class="evc-centro">Cantidad</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="(itemop, indexch) in tipospreguntas" :key="indexch">
                                <td>{{ itemop.label }}</td>
                                <td class="evc-centro">{{ itemop.puntaje }} pts.</td>
                                <td class="evc-centro">{{ itemop.cantidad }}</td>
                                <td class="evc-centro">
                                    <input type="number" min="0" v-model="cantidadesField[indexch]"
                                        @input="contarPuntosIngresados()" class="evc-input evc-input-num" aria-label="Cantidad de preguntas">
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div class="evc-totales">
                    <div class="evc-total">
                        <span>Puntaje preguntas actuales</span>
                        <b class="evc-total-ok">{{ puntajeTotalGrupo }}</b>
                    </div>
                    <div class="evc-total">
                        <span>Puntaje total</span>
                        <b v-if="(puntajeIngresado + puntajeTotalGrupo) <= evaluacion.puntos" class="evc-total-ok">{{ puntajeIngresado + puntajeTotalGrupo }}</b>
                        <b v-else class="evc-total-mal">{{ puntajeIngresado + puntajeTotalGrupo }}</b>
                    </div>
                </div>

                <div class="evc-acciones">
                    <button type="button" class="evc-btn evc-btn-sec" @click="popupEvalAleatoria = false">Cancelar</button>
                    <button type="button" class="evc-btn evc-btn-ok" @click="cargarPreguntasAleatorias()">Generar preguntas</button>
                </div>
            </div>
            </div>
            </div>
        </div>
                <!----modal exportar--------->
        <div v-if="activePrompt" class="evc-modal-fondo evc-modal-fondo-alto">
            <div class="evc-modal evc-modal-chico" role="dialog" aria-modal="true">
                <div class="evc-modal-cab">
                    <h3 class="evc-modal-titulo">Exportar a Excel</h3>
                    <button type="button" class="evc-modal-x" aria-label="Cerrar" @click="activePrompt = false; clearFields()"><feather-icon icon="XIcon" svgClasses="w-4 h-4" /></button>
                </div>
                <div class="evc-modal-cuerpo">
                    <div class="evc-pop evc-root evc-pop-chico">
                <div class="evc-campo">
                    <label class="evc-label" for="evc-export-nombre">Nombre del archivo</label>
                    <input id="evc-export-nombre" v-model="fileName" class="evc-input" type="text" placeholder="Ingrese el nombre del archivo" autocomplete="off">
                </div>
                <div class="evc-campo">
                    <label class="evc-label">Formato</label>
                    <v-select v-model="selectedFormat" :options="formats" />
                </div>
            </div>
                    <div class="evc-acciones evc-acciones-sep">
                        <button type="button" class="evc-btn evc-btn-sec" @click="activePrompt = false; clearFields()">Cancelar</button>
                        <button type="button" class="evc-btn evc-btn-pri" @click="activePrompt = false; exportToExcel()">Exportar</button>
                    </div>
                </div>
            </div>
        </div>
        <!-- Confirmación -->
        <div v-if="confirmacion" class="evc-modal-fondo evc-modal-fondo-alto">
            <div class="evc-modal evc-modal-confirma" role="alertdialog" aria-modal="true" aria-labelledby="evc-confirma-titulo">
                <div class="evc-modal-cab"><h3 id="evc-confirma-titulo" class="evc-modal-titulo">{{ confirmacion.titulo }}</h3></div>
                <div class="evc-modal-cuerpo">
                    <p class="evc-confirma-texto">{{ confirmacion.texto }}</p>
                    <div class="evc-acciones">
                        <button type="button" class="evc-btn evc-btn-sec" @click="resolverConfirmacion(false)">{{ confirmacion.cancelarTexto || 'Cancelar' }}</button>
                        <button type="button" class="evc-btn" :class="confirmacion.peligro ? 'evc-btn-peligro-solido' : 'evc-btn-pri'" @click="resolverConfirmacion(true)">{{ confirmacion.aceptarTexto || 'Aceptar' }}</button>
                    </div>
                </div>
            </div>
        </div>
        <!----fin modal exportar--------->
        <!---==============FIN MODALES============-->

        <!-----===PROCESO====-->
        <!-- Encabezado (en administración, embebido: solo el título del curso) -->
        <encabezado-curso v-if="!modoAdmin" titulo="Evaluaciones" icono="CheckSquareIcon" color="violeta">
            <template slot="subtitulo">
                <template v-if="evaluaciones[0] != null"><b>{{ evaluaciones[0].nombre_curso }}</b> · Aula {{ evaluaciones[0].aula }} · </template>Código {{ setCurso }}
            </template>
        </encabezado-curso>
        <div v-else class="evc-admin-cab">
            <h2 v-if="evaluaciones[0] != null" class="evc-admin-titulo">{{ evaluaciones[0].nombre_curso }} · Aula {{ evaluaciones[0].aula }}</h2>
            <span class="evc-admin-codigo">Código curso: {{ setCurso }}</span>
        </div>

        <!-- Pestañas -->
        <div class="evc-tabs" role="tablist">
            <button type="button" role="tab" class="evc-tab" :class="{ 'evc-tab-activa': tab === 'evaluaciones' }"
                :aria-selected="String(tab === 'evaluaciones')" @click="tab = 'evaluaciones'; getDatosInstitucion(); getEvalDoc()">
                <feather-icon icon="CheckSquareIcon" svgClasses="w-4 h-4" /> Evaluaciones
                <span class="evc-cont">{{ evaluaciones.length }}</span>
            </button>
            <button type="button" role="tab" class="evc-tab" :class="{ 'evc-tab-activa': tab === 'calificaciones' }"
                :aria-selected="String(tab === 'calificaciones')" @click="tab = 'calificaciones'; verCalificaciones()">
                <feather-icon icon="AwardIcon" svgClasses="w-4 h-4" /> Calificaciones
                <span v-if="respuestas.length" class="evc-cont">{{ respuestas.length }}</span>
            </button>
            <button type="button" role="tab" class="evc-tab" :class="{ 'evc-tab-activa': tab === 'estudiantes' }"
                :aria-selected="String(tab === 'estudiantes')" @click="tab = 'estudiantes'">
                <feather-icon icon="UsersIcon" svgClasses="w-4 h-4" /> Lista estudiantes
            </button>
        </div>

        <!--LISTADO DE EVALUACIONES-->
        <section v-show="tab === 'evaluaciones'" role="tabpanel">
            <div class="evc-barra">
                <div class="evc-buscar">
                    <feather-icon icon="SearchIcon" svgClasses="w-4 h-4" class="evc-buscar-icono" />
                    <input v-model="busquedaEval" type="search" class="evc-buscar-input" placeholder="Buscar evaluación…" aria-label="Buscar evaluación">
                </div>
                <span class="evc-espacio"></span>
                <button type="button" class="evc-btn evc-btn-pri"
                    @click="limpiar(); intento = false; tabEdit = 'datos'; popupEditEval = true; agregarActivo = true;">
                    <feather-icon icon="PlusIcon" svgClasses="w-4 h-4" /> Nueva evaluación
                </button>
            </div>

            <p v-if="!evaluaciones.length" class="evc-vacio">
                {{ evaluacionesCargadas ? 'Aún no hay evaluaciones en este curso. Crea la primera con «Nueva evaluación».' : 'Cargando evaluaciones…' }}
            </p>
            <p v-else-if="!evalFiltradas.length" class="evc-vacio">No hay evaluaciones que coincidan con la búsqueda.</p>

            <ul v-else class="evc-grid">
                <li v-for="tr in evalVisibles" :key="tr.id" class="evc-card">
                    <div class="evc-chips">
                        <span class="evc-chip" :class="tr.estado == 1 ? 'evc-chip-verde' : 'evc-chip-gris'">{{ tr.estado == 1 ? 'Activa' : 'Inactiva' }}</span>
                        <span v-if="evalFinalizada(tr)" class="evc-chip evc-chip-ambar">Finalizada</span>
                        <span v-if="tr.tipo_nombre" class="evc-chip evc-chip-violeta">{{ tr.tipo_nombre }}</span>
                    </div>

                    <h3 class="evc-card-titulo">{{ tr.nombre_evaluacion }}</h3>
                    <p class="evc-card-asig">{{ tr.nombreasignatura }}</p>
                    <p v-if="tr.descripcion && String(tr.descripcion).trim()" class="evc-card-desc">{{ tr.descripcion }}</p>

                    <dl class="evc-meta">
                        <div class="evc-meta-item"><dt>Puntos</dt><dd>{{ tr.puntos }}</dd></div>
                        <div class="evc-meta-item"><dt>Duración</dt><dd>{{ tr.duracion }} min</dd></div>
                        <div class="evc-meta-item"><dt>Inicio</dt><dd>{{ fechaCorta(tr.fecha_inicio) }}</dd></div>
                        <div class="evc-meta-item"><dt>Fin</dt><dd>{{ fechaCorta(tr.fecha_fin) }}</dd></div>
                    </dl>

                    <p class="evc-card-nota">
                        <feather-icon :icon="tr.ver_calificaciones == 1 ? 'EyeIcon' : 'EyeOffIcon'" svgClasses="w-4 h-4" />
                        {{ tr.ver_calificaciones == 1 ? 'Los estudiantes pueden ver las respuestas' : 'Los estudiantes no pueden ver las respuestas' }}
                    </p>
                    <div v-if="datosInstitucion.length > 0 && datosInstitucion[0].ifcodigoEvaluacion === 1" class="evc-codigo">
                        <span>Código de evaluación:</span>
                        <b v-if="tr.codigo_evaluacion">{{ tr.codigo_evaluacion }}</b>
                        <span v-else class="evc-codigo-falta">código no configurado</span>
                    </div>

                    <div class="evc-card-acciones">
                        <button type="button" class="evc-btn evc-btn-pri evc-btn-peq" @click="irRevision(tr, 0);">
                            <feather-icon icon="CheckCircleIcon" svgClasses="w-4 h-4" /> Revisar
                        </button>
                        <button type="button" class="evc-btn evc-btn-sec evc-btn-peq" @click="irRevision(tr, 1);">
                            <feather-icon icon="EyeIcon" svgClasses="w-4 h-4" /> Previsualizar
                        </button>
                        <button type="button" class="evc-btn evc-btn-sec evc-btn-peq"
                            @click="agregarActivo = false; intento = false; tabEdit = 'datos'; editarFormulario(tr); popupEditEval = true; id_evaluacion = tr.id;">
                            <feather-icon icon="EditIcon" svgClasses="w-4 h-4" /> Editar
                        </button>
                        <span class="evc-espacio"></span>
                        <button type="button" class="evc-icono" title="Copiar link de evaluación" aria-label="Copiar link de evaluación" @click="copiarLink(tr);">
                            <feather-icon icon="LinkIcon" svgClasses="w-4 h-4" />
                        </button>
                        <button type="button" class="evc-icono evc-icono-peligro" title="Eliminar evaluación" aria-label="Eliminar evaluación" @click="openConfirmEliminar(tr);">
                            <feather-icon icon="TrashIcon" svgClasses="w-4 h-4" />
                        </button>
                    </div>
                </li>
            </ul>

            <div v-if="evalTotalPaginas > 1" class="evc-paginas">
                <button type="button" class="evc-pag" :disabled="evalPagina === 1" @click="paginaEval = evalPagina - 1" aria-label="Página anterior"><feather-icon icon="ChevronLeftIcon" svgClasses="w-4 h-4" /></button>
                <button v-for="p in evalTotalPaginas" :key="p" type="button" class="evc-pag" :class="{ 'evc-pag-activa': p === evalPagina }" @click="paginaEval = p">{{ p }}</button>
                <button type="button" class="evc-pag" :disabled="evalPagina === evalTotalPaginas" @click="paginaEval = evalPagina + 1" aria-label="Página siguiente"><feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" /></button>
            </div>
        </section>

        <!--CALIFICACIONES-->
        <section v-show="tab === 'calificaciones'" role="tabpanel">
            <p v-if="respuestas.length === 0" class="evc-vacio">No existen calificaciones para este curso</p>
            <template v-else>
                <div class="evc-barra">
                    <span class="evc-cantidad">{{ califFiltradas.length }} {{ califFiltradas.length === 1 ? 'estudiante' : 'estudiantes' }}</span>
                    <div class="evc-buscar">
                        <feather-icon icon="SearchIcon" svgClasses="w-4 h-4" class="evc-buscar-icono" />
                        <input v-model="busquedaCalif" type="search" class="evc-buscar-input" placeholder="Buscar estudiante…" aria-label="Buscar estudiante">
                    </div>
                    <span class="evc-espacio"></span>
                    <button type="button" class="evc-btn evc-btn-sec" @click="activePrompt = true">
                        <feather-icon icon="DownloadIcon" svgClasses="w-4 h-4" /> Exportar
                    </button>
                </div>

                <p v-if="!califFiltradas.length" class="evc-vacio">No hay estudiantes que coincidan con la búsqueda.</p>
                <div v-else class="evc-tabla-caja evc-tabla-scroll">
                    <table class="evc-tabla evc-tabla-notas">
                        <thead>
                            <tr>
                                <th class="evc-col-fija">Estudiante</th>
                                <th v-for="col in califColumnas" :key="col" class="evc-centro">Ev{{ col }}</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="(tr, indextr) in califVisibles" :key="indextr">
                                <td class="evc-col-fija evc-estudiante">{{ tr.Estudiante }}</td>
                                <td v-for="col in califColumnas" :key="col" class="evc-centro">
                                    <span v-if="tr.calificaciones[col]" class="evc-nota-celda">
                                        <b>{{ tr.calificaciones[col] }}</b>
                                        <!--boton mostrar detalles-->
                                        <button type="button" class="evc-btn evc-btn-sec evc-btn-mini" @click="verDetalles(tr, col)">
                                            <feather-icon icon="EyeIcon" svgClasses="w-4 h-4" /> Detalles
                                        </button>
                                    </span>
                                    <span v-else class="evc-nota-cero">0</span>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div v-if="califTotalPaginas > 1" class="evc-paginas">
                    <button type="button" class="evc-pag" :disabled="califPagina === 1" @click="paginaCalif = califPagina - 1" aria-label="Página anterior"><feather-icon icon="ChevronLeftIcon" svgClasses="w-4 h-4" /></button>
                    <button v-for="p in califTotalPaginas" :key="p" type="button" class="evc-pag" :class="{ 'evc-pag-activa': p === califPagina }" @click="paginaCalif = p">{{ p }}</button>
                    <button type="button" class="evc-pag" :disabled="califPagina === califTotalPaginas" @click="paginaCalif = califPagina + 1" aria-label="Página siguiente"><feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" /></button>
                </div>
            </template>
        </section>

        <!--LISTA DE ESTUDIANTES-->
        <section v-show="tab === 'estudiantes'" role="tabpanel">
            <estudianteCursoVue :setCurso="setCurso" />
        </section>

        <!--========NUEVOS MODALES==========-->
        <!-- Modal Editar Evaluaciones-->
        <div class="demo-alignment">
            <div v-if="popupEditEval" class="evc-modal-fondo">
            <div class="evc-modal" :class="popupSelecPreg ? 'evc-modal-lista' : 'evc-modal-ancho'" role="dialog" aria-modal="true">
                <div class="evc-modal-cab">
                    <h3 class="evc-modal-titulo">{{ popupSelecPreg ? 'Cargar preguntas del banco · Grupo ' + radios1 : (agregarActivo ? 'Nueva evaluación' : 'Editar evaluación') }}</h3>
                    <button type="button" class="evc-modal-x" aria-label="Cerrar" @click="popupEditEval = false; popupSelecPreg = false"><feather-icon icon="XIcon" svgClasses="w-5 h-5" /></button>
                </div>
                <div class="evc-modal-cuerpo">
                <div class="evc-pop evc-root evc-pop-ancho">
                    <div v-if="!popupSelecPreg" class="evc-tabs" role="tablist">
                        <button type="button" role="tab" class="evc-tab" :class="{ 'evc-tab-activa': tabEdit === 'datos' }" :aria-selected="String(tabEdit === 'datos')" @click="tabEdit = 'datos'">
                            <feather-icon icon="SettingsIcon" svgClasses="w-4 h-4" /> Evaluación
                        </button>
                        <button type="button" role="tab" class="evc-tab" :class="{ 'evc-tab-activa': tabEdit === 'preguntas' }" :aria-selected="String(tabEdit === 'preguntas')" @click="tabEdit = 'preguntas'">
                            <feather-icon icon="HelpCircleIcon" svgClasses="w-4 h-4" /> Preguntas
                            <span v-if="evaluacion.id" class="evc-cont">{{ listaPreguntasEval.length }}</span>
                        </button>
                    </div>

                    <!-- Datos de la evaluación -->
                    <div v-show="tabEdit === 'datos'" class="evc-form">
                        <div class="evc-fila">
                            <div class="evc-campo">
                                <label class="evc-label">Asignatura</label>
                                <input disabled class="evc-input evc-input-bloqueado" type="text" :value="local_nombreasignatura">
                            </div>
                            <div class="evc-campo">
                                <label class="evc-label">Unidades</label>
                                <v-select multiple :closeOnSelect="false" v-model="unidadSelected"
                                    :options="unidades" :dir="$vs.rtl ? 'rtl' : 'ltr'" />
                            </div>
                            <div class="evc-campo">
                                <label class="evc-label">Tipo de evaluación *</label>
                                <v-select :class="{ 'evc-select-error': intento && !tipoevaluacionselect }" v-model="tipoevaluacionselect" :options="tiposeval"
                                    :value="tipoevaluacionselect" :dir="$vs.rtl ? 'rtl' : 'ltr'" />
                            </div>
                            <div class="evc-campo">
                                <label class="evc-label">Cuántos grupos de evaluaciones desea crear *</label>
                                <v-select v-if="agregarActivo === true" :class="{ 'evc-select-error': intento && !grupo_selected }" v-model="grupo_selected"
                                    :options="grupo_opciones" :value="grupo_selected" :dir="$vs.rtl ? 'rtl' : 'ltr'" />
                                <v-select v-else v-model="grupo_selected" :options="grupo_opciones"
                                    :value="grupo_selected" :dir="$vs.rtl ? 'rtl' : 'ltr'"
                                    @input="openConfirmgrupo(evaluacion)" />
                            </div>
                            <div class="evc-campo">
                                <label class="evc-label">Fecha inicio *</label>
                                <flat-pickr class="evc-input" :class="{ 'evc-input-error': intento && !evaluacion.fecha_inicio }" :config="configdateTimePicker"
                                    v-model="evaluacion.fecha_inicio" placeholder="Fecha inicio" />
                            </div>
                            <div class="evc-campo">
                                <label class="evc-label">Fecha fin *</label>
                                <flat-pickr class="evc-input" :class="{ 'evc-input-error': intento && !evaluacion.fecha_fin }" :config="configdateTimePicker"
                                    v-model="evaluacion.fecha_fin" placeholder="Fecha fin" />
                            </div>
                            <div class="evc-campo">
                                <label class="evc-label" for="evc-duracion">Duración (minutos) *</label>
                                <input id="evc-duracion" type="number" class="evc-input" :class="{ 'evc-input-error': intento && evaluacion.duracion === '' }"
                                    v-model="evaluacion.duracion">
                            </div>
                            <div class="evc-campo">
                                <label class="evc-label" for="evc-puntos">Puntos *</label>
                                <input id="evc-puntos" type="number" class="evc-input" :class="{ 'evc-input-error': intento && evaluacion.puntos === '' }"
                                    v-model="evaluacion.puntos">
                            </div>
                            <div class="evc-campo evc-campo-completo">
                                <label class="evc-label" for="evc-nombre">Nombre de Evaluación *</label>
                                <textarea id="evc-nombre" rows="2" class="evc-input evc-textarea" :class="{ 'evc-input-error': intento && !String(evaluacion.nombre_evaluacion || '').trim() }"
                                    v-model="evaluacion.nombre_evaluacion"></textarea>
                            </div>
                            <div class="evc-campo evc-campo-completo">
                                <label class="evc-label" for="evc-descripcion">Descripción</label>
                                <textarea id="evc-descripcion" rows="3" class="evc-input evc-textarea"
                                    v-model="evaluacion.descripcion"></textarea>
                            </div>
                        </div>

                        <div class="evc-opciones">
                            <div class="evc-opcion">
                                <span class="evc-label">Estado</span>
                                <label class="evc-switch">
                                    <input type="checkbox" :checked="evaluacion.estado == true" @change="evaluacion.estado = $event.target.checked">
                                    <span class="evc-switch-pista"></span>
                                    <span class="evc-switch-texto">{{ evaluacion.estado == true ? 'Activa' : 'Inactiva' }}</span>
                                </label>
                            </div>
                            <div class="evc-opcion">
                                <span class="evc-label">Los estudiantes pueden ver calificaciones</span>
                                <div class="evc-segmento">
                                    <label class="evc-radio">
                                        <input type="radio" name="radios1ver_calificaciones" value="1" v-model="evaluacion.ver_calificaciones"><span>Sí</span>
                                    </label>
                                    <label class="evc-radio">
                                        <input type="radio" name="radios1ver_calificaciones" value="0" v-model="evaluacion.ver_calificaciones"><span>No</span>
                                    </label>
                                </div>
                            </div>
                            <div class="evc-opcion" v-if="datosInstitucion.length > 0 && datosInstitucion[0].ifcodigoEvaluacion === 1">
                                <span class="evc-label">Código que debe ingresar el estudiante</span>
                                <b v-if="evaluacion.codigo_evaluacion" class="evc-codigo-grande">{{ evaluacion.codigo_evaluacion }}</b>
                                <span v-else class="evc-codigo-falta">(Guarde para que se genere el código de evaluación)</span>
                            </div>
                        </div>

                        <p v-if="intento && camposIncompletos" class="evc-error" role="alert">Completa los campos marcados en rojo.</p>

                        <div class="evc-acciones evc-acciones-sep">
                            <!--CARGAR PREGUNTAS ALEATORIAS-->
                            <button type="button" v-if="agregarActivo === false" class="evc-btn evc-btn-ambar"
                                @click="verPreguntasxEval(evaluacion.id); puntajeTotalGrupo = 0; popupEvalAleatoria = true">
                                <feather-icon icon="ShuffleIcon" svgClasses="w-4 h-4" /> Cargar preguntas aleatorias
                            </button>
                            <span class="evc-espacio"></span>
                            <button type="button" class="evc-btn evc-btn-sec" @click="popupEditEval = false">Cancelar</button>
                            <button type="button" v-if="agregarActivo === false" class="evc-btn evc-btn-pri"
                                @click="intento = true; editarEvaluacion(evaluacion)">Guardar</button>
                            <template v-else>
                                <button type="button" v-if="guardadoActivo === false" class="evc-btn evc-btn-pri"
                                    @click="intento = true; agregar()">Guardar</button>
                            </template>
                        </div>
                    </div>

                    <!-- Preguntas de la evaluación -->
                    <div v-show="tabEdit === 'preguntas'" class="evc-form">
                        <!-- Banco de preguntas: vista dentro del mismo modal -->
                        <div v-if="popupSelecPreg" class="evc-subvista">
                    <div class="evc-pop evc-root evc-pop-ancho">
                                    <div class="evc-barra">
                                        <button type="button" class="evc-btn evc-btn-sec" @click="popupSelecPreg = false; verPreguntasxEval(evaluacion.id);">
                                            <feather-icon icon="ArrowLeftIcon" svgClasses="w-4 h-4" /> Volver
                                        </button>
                                        <span class="evc-asig"><b>Asignatura:</b> {{ local_nombreasignatura }}</span>
                                        <span class="evc-espacio"></span>
                                        <span v-if="listaPreguntasSel.length" class="evc-chip evc-chip-azul">Cantidad preguntas: {{ listaPreguntasSel.length }}</span>
                                    </div>
                
                                    <div class="evc-filtros">
                                        <div class="evc-campo">
                                            <label class="evc-label">Unidad</label>
                                            <v-select v-model="unidadSelectedFiltrar" :options="unidadesFiltrar"
                                                @input="filtrarPreguntasxUnidad()" :dir="$vs.rtl ? 'rtl' : 'ltr'" />
                                        </div>
                                        <div class="evc-campo">
                                            <label class="evc-label">Tipo de pregunta</label>
                                            <v-select v-model="tipoSelected" :options="tipos" @input="filtrarTipos()"
                                                :dir="$vs.rtl ? 'rtl' : 'ltr'" />
                                        </div>
                                        <div class="evc-campo">
                                            <label class="evc-label">Banco de preguntas</label>
                                            <v-select v-model="bancoSelected" :options="bancos" @input="filtrarBancos()"
                                                :dir="$vs.rtl ? 'rtl' : 'ltr'" />
                                        </div>
                                        <div v-if="listaPreguntasSel.length" class="evc-campo">
                                            <label class="evc-label" for="evc-buscar-sel">Buscar</label>
                                            <div class="evc-buscar evc-buscar-ancho">
                                                <feather-icon icon="SearchIcon" svgClasses="w-4 h-4" class="evc-buscar-icono" />
                                                <input id="evc-buscar-sel" v-model="busquedaPregSel" type="search" class="evc-buscar-input" placeholder="Buscar pregunta…">
                                            </div>
                                        </div>
                                    </div>
                
                                    <template v-if="listaPreguntasSel.length">
                                        <p v-if="!pregSelFiltradas.length" class="evc-vacio">No hay preguntas que coincidan con la búsqueda.</p>
                                        <ul v-else class="evc-lista-preg">
                                            <pregunta-tarjeta v-for="(tr, indextr) in pregSelVisibles" :key="tr.id || indextr" :pregunta="tr">
                                                <button type="button" class="evc-btn evc-btn-ok evc-btn-peq" @click="cargarPregunta(tr, tr)">
                                                    <feather-icon icon="PlusIcon" svgClasses="w-4 h-4" /> Agregar
                                                </button>
                                            </pregunta-tarjeta>
                                        </ul>
                
                                        <div v-if="pregSelTotalPaginas > 1" class="evc-paginas">
                                            <button type="button" class="evc-pag" :disabled="pregSelPagina === 1" @click="paginaPregSel = pregSelPagina - 1" aria-label="Página anterior"><feather-icon icon="ChevronLeftIcon" svgClasses="w-4 h-4" /></button>
                                            <button v-for="p in pregSelTotalPaginas" :key="p" type="button" class="evc-pag" :class="{ 'evc-pag-activa': p === pregSelPagina }" @click="paginaPregSel = p">{{ p }}</button>
                                            <button type="button" class="evc-pag" :disabled="pregSelPagina === pregSelTotalPaginas" @click="paginaPregSel = pregSelPagina + 1" aria-label="Página siguiente"><feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" /></button>
                                        </div>
                                    </template>
                
                                    <template v-else>
                                        <p class="evc-vacio">
                                            <span v-if="unidadSelected === ''">Seleccione una unidad</span>
                                            <span v-else>No existen preguntas para esta unidad.</span>
                                            <br>
                                            <span v-if="tipoSelected === '' && unidadSelected != ''">Seleccione un tipo</span>
                                            <span v-else>No existen preguntas para el tipo seleccionado</span>
                                        </p>
                                    </template>
                                </div>
                        </div>
                        <template v-else>
                        <div v-if="ifNoExistePreguntas && evaluacion.id">
                            <!--validacion si mi institucion tiene evaluacion personalizada-->
                            <p v-if="datosInstitucion.length > 0 && datosInstitucion[0].evaluacion_personalizada == 1" class="evc-aviso evc-aviso-rojo">
                                Su <b>evaluación es personalizada</b>, no hay preguntas asignadas a su institución.
                            </p>
                        </div>

                        <p v-if="evaluacion.id === undefined || evaluacion.id === ''" class="evc-vacio">
                            Debe crear una evaluación antes de cargar preguntas.
                        </p>
                        <template v-else>
                            <!------lista preguntas por evaluacion----->
                            <div class="evc-grupos" role="group" aria-label="Grupo de preguntas">
                                <button v-for="(itemp, indexp) in cant_gruposSelec" :key="indexp" type="button" class="evc-grupo"
                                    :class="{ 'evc-grupo-activo': radios1 === indexp + 1 }"
                                    @click="radios1 = indexp + 1; verPreguntasxEval(evaluacion.id)">
                                    Grupo {{ indexp + 1 }}
                                </button>
                            </div>

                            <div class="evc-barra">
                                <div class="evc-resumen">
                                    <span class="evc-chip evc-chip-verde">Cantidad: {{ listaPreguntasEval.length }}</span>
                                    <span class="evc-chip evc-chip-azul">Puntaje: {{ puntajeTotalGrupo }}<template v-if="evaluacion.puntos !== ''"> / {{ evaluacion.puntos }}</template></span>
                                </div>
                                <div v-if="listaPreguntasEval.length" class="evc-buscar">
                                    <feather-icon icon="SearchIcon" svgClasses="w-4 h-4" class="evc-buscar-icono" />
                                    <input v-model="busquedaPregEval" type="search" class="evc-buscar-input" placeholder="Buscar pregunta…" aria-label="Buscar pregunta">
                                </div>
                                <span class="evc-espacio"></span>
                                <button type="button" class="evc-btn evc-btn-sec"
                                    @click="popupSelecPreg = true; verPreguntas();">
                                    <feather-icon icon="DownloadIcon" svgClasses="w-4 h-4" /> Cargar preguntas
                                </button>
                                <button type="button" class="evc-btn evc-btn-pri" @click="irPreguntas">
                                    <feather-icon icon="PlusIcon" svgClasses="w-4 h-4" /> Crear mis preguntas
                                </button>
                            </div>

                            <p v-if="!listaPreguntasEval.length" class="evc-vacio">Este grupo aún no tiene preguntas. Usa «Cargar preguntas» para agregar del banco o «Crear mis preguntas».</p>
                            <p v-else-if="!pregEvalFiltradas.length" class="evc-vacio">No hay preguntas que coincidan con la búsqueda.</p>
                            <ul v-else class="evc-lista-preg">
                                <pregunta-tarjeta v-for="(tr, indextr) in pregEvalVisibles" :key="tr.id_pre_evas || indextr" :pregunta="tr">
                                    <button type="button" class="evc-btn evc-btn-peligro evc-btn-peq" @click="quitarPregunta(tr, tr.id_pre_evas)">
                                        <feather-icon icon="TrashIcon" svgClasses="w-4 h-4" /> Quitar
                                    </button>
                                </pregunta-tarjeta>
                            </ul>

                            <div v-if="pregEvalTotalPaginas > 1" class="evc-paginas">
                                <button type="button" class="evc-pag" :disabled="pregEvalPagina === 1" @click="paginaPregEval = pregEvalPagina - 1" aria-label="Página anterior"><feather-icon icon="ChevronLeftIcon" svgClasses="w-4 h-4" /></button>
                                <button v-for="p in pregEvalTotalPaginas" :key="p" type="button" class="evc-pag" :class="{ 'evc-pag-activa': p === pregEvalPagina }" @click="paginaPregEval = p">{{ p }}</button>
                                <button type="button" class="evc-pag" :disabled="pregEvalPagina === pregEvalTotalPaginas" @click="paginaPregEval = pregEvalPagina + 1" aria-label="Página siguiente"><feather-icon icon="ChevronRightIcon" svgClasses="w-4 h-4" /></button>
                            </div>
                        </template>
                        </template>
                    </div>
                </div>
                </div>
            </div>
            </div>
        </div>
        <!----fin modal editar--->

        <!-- Crear pregunta: modal aparte, angosto, encima del de la evaluación -->
        <div v-if="popupCrearPreguntas" class="evc-modal-fondo evc-modal-fondo-alto">
            <div class="evc-modal evc-modal-crear" role="dialog" aria-modal="true">
                <div class="evc-modal-cab">
                    <h3 class="evc-modal-titulo">Crear pregunta</h3>
                    <button type="button" class="evc-modal-x" aria-label="Cerrar" @click="cerrarCrearPreguntas"><feather-icon icon="XIcon" svgClasses="w-5 h-5" /></button>
                </div>
                <div class="evc-modal-cuerpo">
                    <crear-preguntas modo-evaluacion @cerrar="cerrarCrearPreguntas" @agregada="verPreguntasxEval(evaluacion.id)" />
                </div>
            </div>
        </div>


        <!--MODAL PARA MOSTRAR LOS DETALLES DE LA CALIFICACION-->
        <div v-if="popupDetalleCalificacion" class="evc-modal-fondo">
            <div class="evc-modal evc-modal-chico" role="dialog" aria-modal="true">
                <div class="evc-modal-cab">
                    <h3 class="evc-modal-titulo">Detalle de calificación</h3>
                    <button type="button" class="evc-modal-x" aria-label="Cerrar" @click="popupDetalleCalificacion = false"><feather-icon icon="XIcon" svgClasses="w-5 h-5" /></button>
                </div>
                <div class="evc-modal-cuerpo">
            <div v-if="popupDetalleCalificacion" class="evc-pop evc-root evc-pop-chico">
                <div v-if="arrayDetalleCalificacion.length > 0">
                    <h4 class="evc-det-nombre">{{ arrayDetalleCalificacion[0].estudiante }}</h4>
                    <dl class="evc-det">
                        <div class="evc-det-fila"><dt>Calificación</dt><dd><b>{{ arrayDetalleCalificacion[0].calificacion }}</b></dd></div>
                        <div class="evc-det-fila"><dt>Cédula</dt><dd>{{ arrayDetalleCalificacion[0].cedula }}</dd></div>
                        <div class="evc-det-fila"><dt>Fecha que realiza la evaluación</dt><dd>{{ arrayDetalleCalificacion[0].fecha_inicio_evaluacion }}</dd></div>
                        <div class="evc-det-fila"><dt>Fecha que finaliza</dt>
                            <dd>{{ arrayDetalleCalificacion[0].fecha_fin_evaluacion !== null ? arrayDetalleCalificacion[0].fecha_fin_evaluacion : (arrayDetalleCalificacion[0].updated_at === arrayDetalleCalificacion[0].fecha_inicio_evaluacion ? 'Evaluación en curso' : arrayDetalleCalificacion[0].updated_at) }}</dd>
                        </div>
                        <div class="evc-det-fila"><dt>Dirección IP</dt><dd>{{ arrayDetalleCalificacion[0].ip }}</dd></div>
                    </dl>
                    <div class="evc-acciones evc-acciones-sep">
                        <button type="button" class="evc-btn evc-btn-sec" @click="popupDetalleCalificacion = false">Cerrar</button>
                        <!--boton para resetear evaluación-->
                        <button type="button" class="evc-btn evc-btn-peligro" @click="confirmResetearEvaluacion(ObjectResetSelected = arrayDetalleCalificacion[0])">
                            <feather-icon icon="RefreshCwIcon" svgClasses="w-4 h-4" /> Resetear evaluación
                        </button>
                    </div>
                </div>
                <p v-else class="evc-vacio">No se encontró datos del estudiante</p>
            </div>
            </div>
            </div>
        </div>
        <!--========FIN NUEVOS MODALES==========-->
    </div>
</template>

<script>
import crearPreguntas from './PreguntasComponent.vue'
import flatPickr from 'vue-flatpickr-component'
import 'flatpickr/dist/flatpickr.css';
import Vue from 'vue'
import axios from 'axios'
import vSelect from 'vue-select'
import moment from 'moment'
import VueRouter from 'vue-router'
import $ from 'jquery'
import estudianteCursoVue from '@/views/docentes/components/estudianteCurso.vue'
import EncabezadoCurso from '@/views/docentes/components/EncabezadoCurso.vue'
import PreguntaTarjeta from './PreguntaTarjeta.vue'
import historicoMixin from "@/mixins/historicomix";
import { renderLatex } from '@/utils/renderLatex'
import 'mathlive/mathlive-static.css'
import 'mathlive/mathlive-fonts.css'
import 'katex/dist/katex.min.css'

export default {
    mixins: [historicoMixin],
    props: {
        evaluacionAdmin: {
            type: Object,
            default: null
        },
        nuevaEvaluacionAdmin: {
            type: Object,
            default: null
        }
    },
    data() {
        return {
            fileName: null,
            formats: ['xls', 'xlsx', 'csv', 'txt'],
            cellAutoWidth: true,
            selectedFormat: 'xls',
            activePrompt: false,
            popupGrupos: false,
            evaluaciones: [],
            evaluacion: {
                asignatura: '',
                descripcion: '',
                fecha_inicio: '',
                fecha_fin: '',
                estado: '',
                puntos: '',
                duracion: '',
                ver_calificaciones: '1',
                codigo_evaluacion: "",
                descripcion: '',
                nombre_evaluacion: ''
            },
            preguntas: [], //preguntas disponibles para cada evaluacion
            pregunta: {
                descripcion: '',
                respuesta: '',
                opcion1: '',
                opcion2: '',
                opcion3: ''
            },
            preguntasEvaluaciones: [], //preguntas cargadas a las evaluaciones
            preguntaEvaluacion: {
                descripcion: '',
                respuesta: '',
                opcion1: '',
                opcion2: '',
                opcion3: ''
            },
            preguntasEvaluacionesResponder: [],
            preguntaEvaluacioneResponder: {
                descripcion: '',
                id_tema: '',
                respuesta: '',
                opcion1: '',
                opcion2: '',
                opcion3: '',
                img_pregunta: '',
                img_respuesta: '',
                img_opcion1: '',
                img_opcion2: '',
                img_opcion3: ''
            },
            asignaturas: [],
            asignatura: { id: '', label: '' },
            asignaturaSelected: { id: '', label: '' },
            editarActivo: false,
            date: new Date().toJSON(),
            datetime: null,

            agregarActivo: false,
            popupEditEval: false,
            popupSelecPreg: false,
            popupResolver: false,
            estado_evaluacion: ['inactiva'],
            evalSelected: [],
            pregSelected: [],
            'tableList': [
                'vs-th: Component',
                'vs-tr: Component',
                'vs-td: Component',
                'thread: Slot',
                'tbody: Slot',
                'header: Slot'
            ],
            usuario: [],
            docente: null,
            nombre_docente: null,
            apellido_docente: null,
            active1: true,
            calificaciones: [],
            calificacionesSelected: [],
            evaluacionestabla: [],
            respuestas: [],
            estudiantes: [],
            alumnos: [],
            urlOrigen: '',
            id_evaluacion: '',
            guardadoActivo: false,
            unidadSelectedFiltrar: '',
            unidSelect: [],
            unidadesFiltrar: [],
            unidadSelected: [],
            unidades: [
                { id: "1", label: "Unidad 1" },
                { id: "2", label: "Unidad 2" },
                { id: "3", label: "Unidad 3" },
                { id: "4", label: "Unidad 4" },
                { id: "5", label: "Unidad 5" },
                { id: "6", label: "Unidad 6" }
            ],
            tipoSelected: '',
            tipos: [
                { id: "1", label: "Opción múltiple", }, { id: "2", label: "Respuesta cerrada", }, { id: "3", label: "Verdadero/Falso", }, { id: "5", label: "Selección simple" }, { id: "6", label: "Respuesta abierta" }
            ],
            tiposeval: [],
            tipoevaluacionselect: '',
            grupo_selected: '',
            grupo_opciones: [
                { id: '1', label: '1 grupo' },
                { id: '2', label: '2 grupos' },
                { id: '3', label: '3 grupos' },
                { id: '4', label: '4 grupos' },
                { id: '5', label: '5 grupos' }
            ],
            cant_grupos_select: '',
            radios1: 1,
            grupoEstudianteSelec: '',
            gruposEstudiantes: [
                { id: '1', label: 'Grupo 1' },
                { id: '2', label: 'Grupo 2' },
                { id: '3', label: 'Grupo 3' },
                { id: '4', label: 'Grupo 4' },
                { id: '5', label: 'Grupo 5' }
            ],
            estudiantesEval: [],
            confirmacion: null,
            textoConfirmgrup: '',
            puntajeTotalGrupo: 0,
            popupEvalAleatoria: false,
            tipospreguntas: [],
            configdateTimePicker: {
                enableTime: true,
                // «S» (mayúscula) rellena el cero de los segundos: antes con «s» se veía «10:00:0»
                dateFormat: 'Y-m-d H:i:S'
            },
            bancoSelected: { id: '3', label: 'Ambas' },
            bancos: [
                { id: '1', label: 'Preguntas de Prolipa' },
                { id: '2', label: 'Solo mis preguntas' },
                { id: '3', label: 'Ambas' },
            ],
            cant_gruposSelec: [1],
            cant_preguntast1: 0,
            cant_preguntast2: 0,
            cant_preguntast3: 0,
            cant_preguntast4: 0,
            cant_preguntast5: 0,
            puntajeIngresado: 0,
            tiposPregAl: [1, 2, 3, 5, 6],
            puntajetipo: [1, 2, 0.5, 1, 2],
            cantidadesField: [0, 0, 0, 0, 0],
            indexCantField: 0,
            evalElimin: [],
            activePromptEliminar: false,
            local_idasignatura: '',
            local_nombreasignatura: '',
            popupCrearPreguntas: false,
            arrayDetalleCalificacion: [],
            popupDetalleCalificacion: false,
            ObjectResetSelected: '',
            idEvaluacionReset: '',
            datosInstitucion: [],
            setCurso: '',
            idInstitucionConsulta: '',
            ifNoExistePreguntas: false,
            // --- solo diseño (pestañas, búsquedas y paginación propias) ---
            tab: 'evaluaciones',
            tabEdit: 'datos',
            intento: false,
            evaluacionesCargadas: false,
            busquedaEval: '',
            paginaEval: 1,
            porPaginaEval: 6,
            busquedaCalif: '',
            paginaCalif: 1,
            porPaginaCalif: 25,
            busquedaPregEval: '',
            paginaPregEval: 1,
            busquedaPregSel: '',
            paginaPregSel: 1,
            porPaginaPreg: 10,
        }
    },
    components: {
        'v-select': vSelect,
        'crear-preguntas': crearPreguntas,
        flatPickr,
        estudianteCursoVue,
        EncabezadoCurso,
        PreguntaTarjeta,
    },
    computed: {
        // true cuando la pantalla va embebida en administración (sin encabezado de curso)
        modoAdmin() {
            return Object.keys(this.evaluacionAdmin || {}).length > 0 || Object.keys(this.nuevaEvaluacionAdmin || {}).length > 0
        },
        evalFiltradas() {
            const q = this.normalizar(this.busquedaEval).trim()
            if (!q) return this.evaluaciones
            return this.evaluaciones.filter(e => this.normalizar([e.nombre_evaluacion, e.descripcion, e.tipo_nombre, e.nombreasignatura].join(' ')).includes(q))
        },
        evalTotalPaginas() {
            return Math.max(1, Math.ceil(this.evalFiltradas.length / this.porPaginaEval))
        },
        evalPagina() {
            return Math.min(this.paginaEval, this.evalTotalPaginas)
        },
        evalVisibles() {
            return this.evalFiltradas.slice((this.evalPagina - 1) * this.porPaginaEval, this.evalPagina * this.porPaginaEval)
        },
        califColumnas() {
            return this.respuestas.length ? Object.keys(this.respuestas[0].calificaciones || {}) : []
        },
        califFiltradas() {
            const q = this.normalizar(this.busquedaCalif).trim()
            if (!q) return this.respuestas
            return this.respuestas.filter(r => this.normalizar(r.Estudiante).includes(q))
        },
        califTotalPaginas() {
            return Math.max(1, Math.ceil(this.califFiltradas.length / this.porPaginaCalif))
        },
        califPagina() {
            return Math.min(this.paginaCalif, this.califTotalPaginas)
        },
        califVisibles() {
            return this.califFiltradas.slice((this.califPagina - 1) * this.porPaginaCalif, this.califPagina * this.porPaginaCalif)
        },
        listaPreguntasEval() {
            return (this.preguntasEvaluaciones && this.preguntasEvaluaciones.items) || []
        },
        pregEvalFiltradas() {
            return this.filtrarPreguntasTexto(this.listaPreguntasEval, this.busquedaPregEval)
        },
        pregEvalTotalPaginas() {
            return Math.max(1, Math.ceil(this.pregEvalFiltradas.length / this.porPaginaPreg))
        },
        pregEvalPagina() {
            return Math.min(this.paginaPregEval, this.pregEvalTotalPaginas)
        },
        pregEvalVisibles() {
            return this.pregEvalFiltradas.slice((this.pregEvalPagina - 1) * this.porPaginaPreg, this.pregEvalPagina * this.porPaginaPreg)
        },
        listaPreguntasSel() {
            return (this.preguntas && this.preguntas.items) || []
        },
        pregSelFiltradas() {
            return this.filtrarPreguntasTexto(this.listaPreguntasSel, this.busquedaPregSel)
        },
        pregSelTotalPaginas() {
            return Math.max(1, Math.ceil(this.pregSelFiltradas.length / this.porPaginaPreg))
        },
        pregSelPagina() {
            return Math.min(this.paginaPregSel, this.pregSelTotalPaginas)
        },
        pregSelVisibles() {
            return this.pregSelFiltradas.slice((this.pregSelPagina - 1) * this.porPaginaPreg, this.pregSelPagina * this.porPaginaPreg)
        },
        camposIncompletos() {
            const e = this.evaluacion
            return !String(e.nombre_evaluacion || '').trim() || e.puntos === '' || e.duracion === '' || !e.fecha_inicio || !e.fecha_fin || !this.tipoevaluacionselect || !this.grupo_selected
        },
    },
    watch: {
        busquedaEval() { this.paginaEval = 1 },
        busquedaCalif() { this.paginaCalif = 1 },
        busquedaPregEval() { this.paginaPregEval = 1 },
        busquedaPregSel() { this.paginaPregSel = 1 },
    },
    created() {
        let me = this;
        if (Object.keys(this.nuevaEvaluacionAdmin || {}).length > 0) {
            me.local_idasignatura = this.nuevaEvaluacionAdmin.id_asignatura
            me.local_nombreasignatura = this.nuevaEvaluacionAdmin.nombreasignatura
            localStorage.setItem("codigo", this.nuevaEvaluacionAdmin.codigo_curso);
            me.setCurso = (localStorage.getItem('codigo'));
            // me.usuario = this.nuevaEvaluacionAdmin.id_docente
            me.usuario = JSON.parse(localStorage.getItem("usuarioDocente"))
            me.docente = this.nuevaEvaluacionAdmin.id_docente
            me.nombre_docente = me.usuario.nombres
            me.apellido_docente = me.usuario.apellidos
            me.idInstitucionConsulta = this.nuevaEvaluacionAdmin.institucion_idInstitucion;
            me.getEvalDoc();
            me.f_inicio();
            me.getDatosInstitucion();
            return
        }
        if (Object.keys(this.evaluacionAdmin || {}).length > 0) {
            //edicion de evaluaciones desde el modulo de usuarios desde el administrador
            localStorage.setItem("local_idasignatura", this.evaluacionAdmin.id_asignatura);
            localStorage.setItem("local_nombreasignatura", this.evaluacionAdmin.nombreasignatura);
            me.local_idasignatura = this.evaluacionAdmin.id_asignatura
            me.local_nombreasignatura = this.evaluacionAdmin.nombreasignatura
            localStorage.setItem("codigo", this.evaluacionAdmin.codigo_curso);
            me.setCurso = (localStorage.getItem('codigo'));
            // me.usuario = this.evaluacionAdmin.id_docente
            me.usuario = JSON.parse(localStorage.getItem("usuarioDocente"))
            me.docente = this.evaluacionAdmin.id_docente
            me.nombre_docente = me.usuario.nombres
            me.apellido_docente = me.usuario.apellidos
            me.id_evaluacion = this.evaluacionAdmin.id;
            me.idInstitucionConsulta = this.evaluacionAdmin.institucion_idInstitucion;
            console.log('evaluacionAdmin me.idInstitucionConsulta', me.idInstitucionConsulta)
            me.getEvalDoc();
            me.f_inicio();
            me.getDatosInstitucion();
            return
        }

        me.setCurso = (localStorage.getItem('codigo'));
        me.usuario = JSON.parse(localStorage.getItem('usuario'));
        me.docente = me.usuario.idusuario
        me.nombre_docente = me.usuario.nombres
        me.apellido_docente = me.usuario.apellidos
        var urlBack = window.location.href
        var urlV = urlBack.split('/')
        me.urlOrigen = urlV[0] + '/' + urlV[1] + '/' + urlV[2]

        me.local_idasignatura = localStorage.idasignatura
        me.local_nombreasignatura = localStorage.nombreasignatura

        me.idInstitucionConsulta = me.usuario.institucion_idInstitucion
        me.getEvalDoc();
        me.f_inicio();
        me.getDatosInstitucion();
    },
    methods: {
        renderLatex,
        normalizar(t) {
            return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
        },
        filtrarPreguntasTexto(lista, texto) {
            const q = this.normalizar(texto).trim()
            if (!q) return lista
            return lista.filter(p => this.normalizar([p.nombre_tema, String(p.descripcion || '').replace(/<[^>]*>/g, ' '), p.nombre_tipo, p.clasificacion].join(' ')).includes(q))
        },
        fechaCorta(f) {
            if (!f) return '—'
            const m = moment(f, 'YYYY-MM-DD HH:mm:ss')
            return m.isValid() ? m.format('DD/MM/YYYY HH:mm') : f
        },
        evalFinalizada(e) {
            if (!e.fecha_fin) return false
            const m = moment(e.fecha_fin, 'YYYY-MM-DD HH:mm:ss')
            return m.isValid() && m.isBefore(moment())
        },
        f_inicio() {
            let me = this;
            this.$http.get(this.$server_url + 'asignaturasDoc/' + me.docente)
                .then(res => {
                    me.asignaturas = res.data;
                })
                .catch(function (error) {
                    console.log(error);
                });
            this.$http.get(this.$server_url + 'tipoevaluacion')
                .then(res => {
                    me.tiposeval = res.data
                })
                .catch(function (error) {
                    console.log(error)
                })

        },
        getDatosInstitucion() {
            let me = this;
            //datos institucion
            this.$http.get(this.$server_url + 'cod_evaluacion_institucion/' + me.idInstitucionConsulta)
                .then(res => {
                    me.datosInstitucion = res.data
                })
                .catch(function (error) {
                    console.log(error)
                })
        },
        verDetalles(tr, item) {
            let me = this
            me.idEvaluacionReset = tr.ids[item]
            let idUser = tr.idusuario
            let formData = new FormData();
            formData.append('idEvaluacion', me.idEvaluacionReset);
            formData.append('idUser', idUser);
            me.$vs.loading()
            this.$http.post(this.$server_url + 'detallesCalificaciones', formData)
                .then(res => {
                    me.$vs.loading.close()
                    this.arrayDetalleCalificacion = res.data
                    me.popupDetalleCalificacion = true
                })
                .catch(function (error) {
                    me.$vs.loading.close()
                    console.log(error);
                })
        },
        confirmResetearEvaluacion() {
            let me = this
            me.popupDetalleCalificacion = false
            me.pedirConfirmacion({
                titulo: 'Resetear evaluación',
                texto: '¿Está seguro que desea resetear la evaluación del estudiante ' + me.ObjectResetSelected.estudiante + '?',
                aceptarTexto: 'Sí, resetear',
                peligro: true,
                aceptar: () => me.resetearEvaluacion(me.ObjectResetSelected),
                cancelar: () => { me.popupDetalleCalificacion = true },
            })
        },
        resetearEvaluacion() {
            let me = this
            let formData = new FormData();
            formData.append('id_estudiante', me.ObjectResetSelected.idusuario);
            formData.append('id_evaluacion', me.idEvaluacionReset)
            me.$vs.loading()
            me.$http.post(me.$server_url + 'resetearEvaluacion', formData)
                .then(function (res) {
                    me.$vs.loading.close()
                    if (res.data.status == 0) {
                        me.$vs.notify({
                            text: 'Ocurrio algun error',
                            color: 'danger',
                            iconPack: 'feather'
                        })
                        return
                    }
                    me.popupDetalleCalificacion = false
                    me.verCalificaciones()
                    me.$vs.notify({
                        text: 'Evaluación reseteada correctamente',
                        color: 'success',
                        iconPack: 'feather'
                    })

                })
                .catch(function (error) {
                    console.log(error)
                    me.$vs.loading.close()
                    me.$vs.notify({
                        text: 'Error al resetear la evaluación',
                        color: 'danger',
                        iconPack: 'feather'
                    })
                })

        },
        exportToExcel() {
            let headerTitle = ['Cédula', 'Estudiante'];
            let headerVal = ['Cedula', 'Estudiante'];

            for (let index = 0; index < this.alumnos[0].total.length; index++) {
                headerTitle.push("Evaluación" + index)
                headerVal.push("Evaluacion" + index)
            }

            import('@/vendor/Export2Excel').then(excel => {
                const list = this.respuestas
                const data = this.formatJson(headerVal, list)
                excel.export_json_to_excel({
                    header: headerTitle,
                    data,
                    filename: this.fileName,
                    autoWidth: this.cellAutoWidth,
                    bookType: this.selectedFormat
                })
                this.clearFields()
                this.guardarActivo = '';
                this.generarActivo = ' ';
                this.textAlertCant = '';
                this.cantidad = '';
                this.codigoSelected = [];
            })
        },
        formatJson(filterVal, jsonData) {
            return jsonData.map(v => filterVal.map(j => {
                return v[j]
            }))
        },
        clearFields() {
            this.fileName = ''
            this.cellAutoWidth = true
            this.selectedFormat = 'xls'
        },
        onResize() {
            if (window.innerWidth < 769)
                this.isMobile = true;
            else
                this.isMobile = false;
        },
        getEvalDoc() {
            let me = this
            me.$vs.loading()
            let formData1 = new FormData();
            formData1.append('docente', me.docente);
            formData1.append('codigo', localStorage.codigo);
            me.$http.post(this.$server_url + 'evaluacionesDocente', formData1)
                .then(res => {
                    me.evaluaciones = res.data;
                    me.evaluacionesCargadas = true
                    me.$vs.loading.close()
                    // console.log(me.evaluaciones)
                })
                .catch(function (error) {
                    console.log(error);
                })
        },
        limpiar() {
            this.evaluacion.duracion = '';
            this.evaluacion.ver_calificaciones = 1;
            this.evaluacion.codigo_evaluacion = '';
            this.evaluacion.descripcion = '';
            this.evaluacion.fecha_inicio = '';
            this.evaluacion.fecha_fin = '';
            this.evaluacion.estado = '';
            this.evaluacion.puntos = '';
            this.evaluacion.descripcion = '';
            this.evaluacion.nombre_evaluacion = '';
            this.preguntas = [];
            this.preguntasEvaluaciones = [];
            this.evaluacion.id = '';
            this.guardadoActivo = false;
            this.unidadSelected = [];
            this.grupo_selected = '';
            this.tipoevaluacionselect = '';
            this.radios1 = 1;
            this.puntajeIngresado = 0;
            this.cantidadesField = [0, 0, 0, 0, 0];
            this.id_evaluacion = '';
        },
        agregar() {
            let me = this;
            if(me.evaluacion.nombre_evaluacion.trim() === '') {
                me.$vs.notify({
                    text: 'El nombre de la evaluación no puede estar vacío o contener solo espacios en blanco',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return;
            }

            if (me.evaluacion.puntos === '' || me.evaluacion.duracion === '' || me.tipoevaluacionselect.id === '' || me.grupo_selected.id === '' || me.unidadSelected.id === '') {
                me.$vs.notify({
                    text: 'Debe completar todos los campos antes de guardar',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return;
            }
            if (me.evaluacion.fecha_inicio == "" || me.evaluacion.fecha_inicio == null || me.evaluacion.fecha_inicio == undefined) {
                me.$vs.notify({
                    text: 'Debe seleccionar una fecha de inicio',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return;
            }
            if (me.evaluacion.fecha_fin == "" || me.evaluacion.fecha_fin == null || me.evaluacion.fecha_fin == undefined) {
                me.$vs.notify({
                    text: 'Debe seleccionar una fecha fin',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return;
            }
            if (me.grupo_selected === '' || me.grupo_selected === null || me.grupo_selected === undefined) {
                me.$vs.notify({
                    text: 'Debe seleccionar la cantidad de grupos',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return;
            }
            var idunidades = [];
            for (var i = 0; i < this.unidadSelected.length; i++) {
                idunidades.push(this.unidadSelected[i].id);
            }

            me.$vs.loading()
            let estado;
            if (me.evaluacion.estado == true) {
                estado = 1;
            } else {
                estado = 0;
            }

            let formData = new FormData();
            formData.append('nombre_evaluacion', me.evaluacion.nombre_evaluacion);
            formData.append('asignatura', me.local_idasignatura);
            formData.append('descripcion', me.evaluacion.descripcion || '');
            formData.append('puntos', me.evaluacion.puntos);
            formData.append('duracion', me.evaluacion.duracion);
            formData.append('fecha_inicio', me.evaluacion.fecha_inicio);
            formData.append('fecha_fin', me.evaluacion.fecha_fin);
            formData.append('estado', estado);
            formData.append('docente', me.docente);
            formData.append('codigo', localStorage.codigo);
            formData.append('idtipoeval', me.tipoevaluacionselect.id);
            formData.append('id_grupo_opciones', me.grupo_selected.id);
            formData.append('cant_unidades', idunidades);
            formData.append('ver_calificaciones', me.evaluacion.ver_calificaciones)
            formData.append('codigo_evaluacion', me.evaluacion.codigo_evaluacion)
            me.$http.post(this.$server_url + 'evaluacion', formData)
                .then(res => {
                    me.$vs.loading.close()
                    if(res.data.status == 0){
                        me.$vs.notify({
                            text: res.data.message,
                            color: 'warning',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle',
                            time:7000,
                        })
                        return;
                    }
                    me.getEvalDoc();
                    me.unidSelect = idunidades
                    me.agregarActivo = false
                    me.guardadoActivo = true
                    me.editarActivo = true
                    me.evaluacion.id = res.data.id
                    me.id_evaluacion = res.data.id
                    //me.popupEditEval = false
                    me.cant_gruposSelec = []
                    for (var i = 1; i <= me.grupo_selected.id; i++) {
                        me.cant_gruposSelec.push(i)
                    }
                    me.$vs.notify({
                        text: 'Evaluación guardada exitosamente',
                        color: 'success',
                        iconPack: 'feather',
                        icon: 'icon-check'
                    })
                    me.verTiposPreguntas()
                    //guardar historico
                    let h_idinstitucion = me.idInstitucionConsulta;
                    let h_idusuario = me.usuario.idusuario;
                    let h_idgrupo = me.usuario.id_group;
                    let h_idasignatura = me.local_idasignatura
                    let h_nombreasignatura = me.local_nombreasignatura
                    let h_recursotipo = 21; //21 =evaluaciones
                    let datoHistorico = null
                    me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)

                })
                .catch(function (error) {
                    me.$vs.loading.close()
                    console.log(error + ' agregar');
                })

        },
        pedirConfirmacion(c) {
            this.confirmacion = c
        },
        resolverConfirmacion(ok) {
            const c = this.confirmacion
            this.confirmacion = null
            if (!c) return
            if (ok && c.aceptar) c.aceptar()
            else if (!ok && c.cancelar) c.cancelar()
        },
        openConfirmEliminar(item) {
            let me = this;
            me.evalElimin = item
            me.pedirConfirmacion({
                titulo: 'Eliminar evaluación',
                texto: '¿Está seguro de eliminar esta evaluación? Esta acción no se puede deshacer.',
                aceptarTexto: 'Sí, eliminar',
                peligro: true,
                aceptar: () => me.eliminarEvaluacion(),
            })
        },
        eliminarEvaluacion() {
            let me = this;
            me.$http.get(this.$server_url + `eliminar_evaluacion/${me.evalElimin.id}`).then(res => {
                if (res.data === 0) {
                    me.$vs.notify({
                        text: 'No se puede eliminar esta evaluación porque ya esta siendo utilizada por sus estudiantes.',
                        color: 'warning',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    })
                } else {
                    me.getEvalDoc()
                }
            })
                .catch(function (error) {
                    me.$vs.notify({
                        text: 'No se puede eliminar esta evaluación porque ya esta siendo utilizada por sus estudiantes!' + error,
                        color: 'danger',
                        iconPack: 'feather',
                        icon: 'icon-check'
                    })
                })
        },
        editarFormulario(item) {
            let me = this;
            me.cantidadesField = [0, 0, 0, 0, 0];
            me.radios1 = 1;
            me.asignaturaSelected = { id: item.id_asignatura, label: item.nombreasignatura };
            me.evaluacion.nombre_evaluacion = item.nombre_evaluacion;
            me.evaluacion.descripcion = item.descripcion;
            me.evaluacion.puntos = item.puntos;
            me.evaluacion.fecha_inicio = item.fecha_inicio;
            me.evaluacion.fecha_fin = item.fecha_fin;
            me.evaluacion.duracion = item.duracion;
            me.evaluacion.estado = item.estado;
            me.evaluacion.id = item.id;
            me.evaluacion.ver_calificaciones = item.ver_calificaciones
            me.evaluacion.codigo_evaluacion = item.codigo_evaluacion
            me.tipoevaluacionselect = { id: item.id_tipoeval, label: item.tipo_nombre };
            me.grupo_selected = { id: item.grupos_evaluacion, label: item.grupos_evaluacion + ' grupos' };
            me.cant_gruposSelec = []
            for (var i = 1; i <= me.grupo_selected.id; i++) {
                me.cant_gruposSelec.push(i)
            }
            me.editarActivo = true; //activa el form editar

            me.unidSelect = item.cant_unidades.split(',');
            me.cant_grupos_select = me.grupo_selected.id; //cantidad de grupos o filas de evaluaciones desde la base
            me.unidadSelected = [];
            for (var i = 0; i < me.unidSelect.length; i++) {
                me.unidadSelected.push({ id: me.unidSelect[i], label: 'Unidad ' + me.unidSelect[i] });
            }

            me.verPreguntasxEval(item.id);
            me.verEstudiantesEval();
        },
        openConfirmgrupo(item) {
            let me = this;
            this.popupEditEval = false;
            if (me.grupo_selected.id < me.cant_grupos_select) {
                me.textoConfirmgrup = 'Ha seleccionado un grupo menor de evaluaciones, las preguntas asignadas a los grupos restantes, se ocultarán'
            } else {
                me.textoConfirmgrup = 'Ha seleccionado un grupo mayor de evaluaciones, debe asignar preguntas a los nuevos grupos.';
            }
            me.pedirConfirmacion({
                titulo: 'Cambiar grupos de evaluación',
                texto: me.textoConfirmgrup,
                aceptarTexto: 'Continuar',
                aceptar: () => { me.popupEditEval = true; me.editarEvaluacion() },
                cancelar: () => { me.popupEditEval = true },
            })
        },
        editarEvaluacion(item) {
            let me = this;
            item = me.evaluacion;
            if(me.evaluacion.nombre_evaluacion.trim() === '') {
                me.$vs.notify({
                    text: 'El nombre de la evaluación no puede estar vacío o contener solo espacios en blanco',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return;
            }

            if (me.grupo_selected === '' || me.grupo_selected === null || me.grupo_selected === undefined) {
                me.$vs.notify({
                    text: 'Debe seleccionar la cantidad de grupos',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return;
            }
            if (me.evaluacion.fecha_inicio === '' || me.evaluacion.fecha_fin === '' || me.evaluacion.puntos === '' || me.evaluacion.duracion === '' || me.tipoevaluacionselect === null || me.tipoevaluacionselect === '' || me.grupo_selected.id === '') {
                me.$vs.notify({
                    text: 'Debe completar todos los campos antes de guardar',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return;
            }


            let idunidades = [];
            for (var i = 0; i < this.unidadSelected.length; i++) {
                idunidades.push(this.unidadSelected[i].id);
            }

            me.$vs.loading()
            let estado;
            if (me.evaluacion.estado == true) {
                estado = 1;
            } else {
                estado = 0;
            }

            let descripVal = me.evaluacion.descripcion;
            if (me.evaluacion.descripcion === '' || me.evaluacion.descripcion === null || me.evaluacion.descripcion === 'null') {
                descripVal = ' '
            }

            let formData = new FormData();
            formData.append('id', item.id);
            formData.append('nombre_evaluacion', me.evaluacion.nombre_evaluacion);
            formData.append('asignatura', me.local_idasignatura);
            formData.append('descripcion', descripVal || '');
            formData.append('puntos', me.evaluacion.puntos);
            formData.append('duracion', me.evaluacion.duracion);
            formData.append('fecha_inicio', me.evaluacion.fecha_inicio);
            formData.append('fecha_fin', me.evaluacion.fecha_fin);
            formData.append('estado', estado);
            formData.append('docente', me.docente);
            formData.append('codigo', localStorage.codigo);
            formData.append('idtipoeval', me.tipoevaluacionselect.id);
            formData.append('id_grupo_opciones', me.grupo_selected.id);
            formData.append('cant_unidades', idunidades);
            formData.append('ver_calificaciones', me.evaluacion.ver_calificaciones)
            formData.append('codigo_evaluacion', me.evaluacion.codigo_evaluacion)
            me.$http.post(this.$server_url + 'evaluacion', formData)
            .then(res => {
                if(res.data.status == 0){
                    me.$vs.notify({
                        text: res.data.message,
                        color: 'warning',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle',
                        time:7000,
                    })
                    return;
                }
                const index = me.evaluaciones.findIndex(
                evaluacionBuscar => evaluacionBuscar.id === res.data.id)
                me.evaluacion.codigo_evaluacion = res.data.codigo_evaluacion
                me.evaluacion[index] = res.data;
                me.getEvalDoc();
                me.editarActivo = false; //desactiva el form editar
                //me.popupEditEval = false
                me.cant_gruposSelec = []
                for (var i = 1; i <= me.grupo_selected.id; i++) {
                    me.cant_gruposSelec.push(i)
                }
                me.$vs.loading.close()
                me.$vs.notify({
                    text: 'Evaluación editada exitosamente',
                    color: 'success',
                    iconPack: 'feather',
                    icon: 'icon-check'
                })
                //guardar historico
                let h_idinstitucion = me.idInstitucionConsulta;
                let h_idusuario = me.docente;
                let h_idgrupo = 6;
                let h_idasignatura = me.local_idasignatura
                let h_nombreasignatura = me.local_nombreasignatura
                let h_recursotipo = 21; //21 =evaluaciones
                let datoHistorico = null
                me.saveHistoricoVisitas(h_idinstitucion, h_idusuario, h_idgrupo, h_idasignatura,h_nombreasignatura,  h_recursotipo,datoHistorico)
            })
                .catch(function (error) {
                    console.log(error);
                })
        },
        verPreguntas() {
            let me = this;
            me.preguntas = [];
            // me.id_evaluacion = id;
            me.tipoSelected = '';
            me.$vs.loading()
            me.unidadesFiltrar = [];

            for (var i = 0; i < me.unidadSelected.length; i++) {
                me.unidadesFiltrar.push({ id: me.unidadSelected[i].id, label: 'Unidad ' + me.unidadSelected[i].id });
            }
            me.unidadSelectedFiltrar = { id: me.unidadSelected[0].id, label: 'Unidad ' + me.unidadSelected[0].id }
            me.filtrarPreguntasxUnidad()
        },
        cargarPregunta(item, index) {
            let me = this;
            me.$vs.loading()
            let formData = new FormData();
            formData.append('id_evaluacion', me.evaluacion.id);
            formData.append('id_pregunta', item.id);
            formData.append('grupo', me.radios1);
            me.$http.post(this.$server_url + 'pregEvaluacion', formData)
                .then(res => {


                    me.filtrarBancos()

                    /*if(me.unidadSelectedFiltrar==='' || me.unidadSelectedFiltrar===null || me.unidadSelectedFiltrar.id===undefined){
                        console.log('no hay preguntas para mostrar');
                    }else{
                        if( me.tipoSelected.id === '' || me.tipoSelected === null || me.tipoSelected.id === undefined){
                            me.filtrarPreguntasxUnidad()
                        }else{
                            me.filtrarTipos()
                        }
                    }*/

                    me.verPreguntasxEval(me.evaluacion.id);

                    me.$vs.notify({
                        text: 'Pregunta asignada a esta evaluación',
                        color: 'success',
                        iconPack: 'feather',
                        icon: 'icon-check'
                    })
                })
                .catch(function (error) {
                    console.log(error);
                })
        },
        quitarPregunta(index, id) {
            let me = this;
            me.$vs.loading()
            me.$http.get(this.$server_url + `quitarPregEvaluacion/${id}`).then(() => {
                me.verPreguntasxEval(index.id_evaluacion);
            })
                .catch(function (error) {
                    console.log(error);
                })
        },
        backEndDateFormat: function (date) {
            return moment(date, 'DD/MM/YYYY HH:mm:ss').format('YYYY-MM-DD HH:mm:ss');
        },
        removeItemFromArr(arr, item) {
            const i = arr.indexOf(item)
            arr.splice(i, 1)
        },
        cerrarCrearPreguntas() {
            this.popupCrearPreguntas = false
            this.tabEdit = 'preguntas'
            this.verPreguntasxEval(this.evaluacion.id)
            this.verPreguntas(this.evaluacion.id)
        },
        irPreguntas() {
            if (this.id_evaluacion === '') {
                this.id_evaluacion = 0
            }

            localStorage.id_desde_eval = this.evaluacion.id
            localStorage.grupo_desde_eval = this.radios1
            localStorage.crea_desde_eval = true

            this.popupSelecPreg = false
            this.popupCrearPreguntas = true
            // window.location.href = this.urlOrigen+'/preguntas/'+this.id_evaluacion;
        },
        verCalificaciones() {
            let me = this;
            me.$vs.loading()
            me.$http.get(this.$server_url + `verCalificacionEval/${localStorage.codigo}`)
                .then(response => {
                    me.respuestas = []
                    var respuesta = response.data;
                    me.estudiantes = response.data;

                    if (response.data.length != 0) {
                        me.alumnos = response.data.items;
                        me.alumnos.forEach(element => {
                            var cal = new Object();
                            cal.idusuario = element.usuario_idusuario
                            cal.Cedula = element.cedula
                            cal.Estudiante = element.nombres + " " + element.apellidos
                            cal.calificaciones = new Object();
                            cal.ids = new Object();
                            for (let index = 0; index < element.total.length; index++) {
                                try {
                                    //   console.log("wu",element.calificaciones[index])
                                    if (element.calificaciones[index].calificacion === null) {
                                        element.calificaciones[index].calificacion = 0
                                        cal.calificaciones[index] = element.calificaciones[index].calificacion + '/' + element.calificaciones[index].puntos
                                        cal.ids[index] = element.calificaciones[index].id
                                    } else {
                                        cal.calificaciones[index] = element.calificaciones[index].calificacion + '/' + element.calificaciones[index].puntos
                                        cal.ids[index] = element.calificaciones[index].id
                                    }
                                    eval("cal.Evaluacion" + index + "=" + element.calificaciones[index].calificacion);

                                } catch (error) {
                                    element.calificaciones[index].calificacion = 0
                                    cal.calificaciones[index] = element.calificaciones[index].calificacion + '/' + element.calificaciones[index].puntos
                                    eval("cal.Evaluacion" + index + "=" + 0);
                                }
                            }
                            me.respuestas.push(cal)
                        });
                        // console.log("test",me.respuestas)
                    }
                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    me.$vs.loading.close()
                    console.log(error);
                })

            me.$http.get(this.$server_url + `verEvalCursoExport/${localStorage.codigo}`).then(res => {
                me.evaluacionestabla = res.data;
            })
                .catch(function (error) {
                    console.log(error);
                })

        },
        filtrarPreguntasxUnidad() {
            let me = this;
            if (me.unidadSelectedFiltrar === '' || me.unidadSelectedFiltrar === null || me.unidadSelectedFiltrar.id === undefined) {
                return;
            }
            me.bancoSelected = { id: '3', label: 'Ambas' }

            var tipo;
            if (me.tipoSelected === null || me.tipoSelected === '') {
                tipo = 'null'
            } else {
                tipo = me.tipoSelected.id
            }

            me.$vs.loading()
            const formData = new FormData();
            formData.append('evaluacion', me.id_evaluacion);
            formData.append('unidad', me.unidadSelectedFiltrar.id);
            formData.append('grupo', me.radios1);
            formData.append('tipo', tipo);
            formData.append('idusuario', me.usuario.idusuario)
            formData.append('usuario', me.usuario.idusuario)
            formData.append('id_group', me.usuario.id_group)
            formData.append('institucion_id', me.usuario.institucion_idInstitucion)
            formData.append('preguntasAll', 1)
            this.$http.post(this.$server_url + 'preguntasxunidad', formData).then(res => {
                me.preguntas = res.data;
                // console.log("uwu",me.preguntas)
                me.$vs.loading.close()
            })
                .catch(function (error) {
                    me.$vs.loading.close()
                    console.log(error);
                })

        },
        filtrarTipos() {
            let me = this;
            if (me.unidadSelectedFiltrar === '' || me.unidadSelectedFiltrar === null || me.unidadSelectedFiltrar.id === undefined) {
                return;
            }

            if (me.tipoSelected === '' || me.tipoSelected === null || me.tipoSelected.id === undefined) {
                me.filtrarPreguntasxUnidad()
                return;
            }

            me.$vs.loading()
            const formData = new FormData();
            formData.append('evaluacion', me.id_evaluacion);
            formData.append('unidad', me.unidadSelectedFiltrar.id);
            formData.append('tipo', me.tipoSelected.id);
            formData.append('grupo', me.radios1);
            formData.append('idusuario', me.usuario.idusuario)
            formData.append('usuario', me.usuario.idusuario)
            formData.append('id_group', me.usuario.id_group)
            formData.append('institucion_id', me.usuario.institucion_idInstitucion)
            formData.append('preguntasAll', 1)
            me.$http.post(this.$server_url + 'preguntasxunidad', formData).then(res => {
                // me.$http.post(this.$server_url+'preguntasevaltipounidad', formData).then(res => {
                me.preguntas = res.data;
                // console.log("uwu2",me.preguntas)
                me.bancoSelected = {}
                me.$vs.loading.close()
            })
                .catch(function (error) {
                    console.log(error);
                })

        },
        verPreguntasxEval(id_evaluacion) {
            let me = this;
            me.verTiposPreguntas()
            let formData = new FormData();
            formData.append('evaluacion', id_evaluacion);
            formData.append('grupo', me.radios1);
            me.$vs.loading()
            me.$http.post(this.$server_url + `pregEvaluacionGrupo`, formData).then(res => {
                me.preguntasEvaluaciones = res.data;
                if (me.preguntasEvaluaciones.items === undefined) {
                    console.log('no existen preguntas para el grupo seleccionado');
                } else {
                    me.puntajeTotalGrupo = 0;
                    for (var i = 0; i < me.preguntasEvaluaciones.items.length; i++) {
                        me.puntajeTotalGrupo += me.preguntasEvaluaciones.items[i].puntaje_pregunta;
                    }
                }
                me.$vs.loading.close()
            })
                .catch(function (error) {
                    me.$vs.loading.close()
                    console.log(error + 'verPreguntasxEval');
                })
        },
        verEstudiantesEval() {
            let me = this;
            me.$vs.loading()
            me.$http.get(this.$server_url + `verEstCursoEval/${localStorage.codigo}`).then(res => {
                me.estudiantesEval = res.data;
                me.$vs.loading.close()
            })
                .catch(function (error) {
                    console.log(error);
                })
        },
        asignarGrupoEst(item) {
            let me = this;
            let formData = new FormData();
            formData.append('estudiante', item.idusuario);
            formData.append('grupo', item.grupo);
            formData.append('codigo', localStorage.codigo);
            me.$http.post(this.$server_url + `asignarGrupoEst`, formData).then(res => {
            })
                .catch(function (error) {
                    console.log(error);
                })
        },
        irRevision(item, val) {
            localStorage.removeItem('nombresImprimir')
            localStorage.setItem('id_evalRevisar', item.id);
            localStorage.setItem('previsualizar_eval', val);
            //this.$router.push('/revisarevaluacion')

            window.location.href = this.urlOrigen + '/revisarevaluacion';
        },
        contarPuntosIngresados() {
            let me = this
            me.puntajeIngresado = 0;
            var cantField = 0;
            for (var i = 0; i < me.cantidadesField.length; i++) {
                if (Number.isNaN(parseInt(me.cantidadesField[i]))) {
                    cantField = 0;
                } else {
                    cantField = parseInt(me.cantidadesField[i])
                }
                me.puntajeIngresado += (me.puntajetipo[i] * parseInt(cantField))
            }
        },
        cargarPreguntasAleatorias() {
            let me = this
            me.puntajeIngresado = 0;
            var cantField = 0;
            for (var i = 0; i < me.cantidadesField.length; i++) {

                if (Number.isNaN(parseInt(me.cantidadesField[i]))) {
                    cantField = 0;
                } else {
                    cantField = parseInt(me.cantidadesField[i])
                }
                me.puntajeIngresado += (me.puntajetipo[i] * parseInt(cantField))
            }

            if (me.puntajeIngresado <= 0) {
                return
            }

            if (me.puntajeIngresado > me.evaluacion.puntos || (me.puntajeTotalGrupo + me.puntajeIngresado) > me.evaluacion.puntos) {
                me.$vs.notify({
                    text: 'El puntaje de las preguntas excede al puntaje de esta evaluación',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return
            }

            me.$vs.loading()
            let cantidad = me.cantidadesField
            let unidades = []

            for (var i = 0; i < me.unidadSelected.length; i++) {
                unidades.push(me.unidadSelected[i].id)
            }

            let formData = new FormData();
            formData.append('evaluacion', me.evaluacion.id);
            formData.append('puntos', me.evaluacion.puntos);
            formData.append('grupos', me.grupo_selected.id);
            formData.append('cant_pregs', cantidad);
            formData.append('unidades', unidades);
            formData.append('tipos', me.tiposPregAl);
            formData.append('usuario', me.usuario.idusuario);
            formData.append('id_group', me.usuario.id_group);
            formData.append('institucion_id', me.usuario.institucion_idInstitucion);
            me.$http.post(this.$server_url + `cargarPregsRand`, formData).then(res => {
                me.popupEvalAleatoria = false
                me.verPreguntasxEval(me.evaluacion.id)
                me.$vs.notify({
                    text: 'Preguntas cargadas correctamente',
                    color: 'success',
                    iconPack: 'feather',
                    icon: 'icon-check'
                })
                me.cantidadesField = [0, 0, 0, 0, 0]
                me.puntajeIngresado = 0
                me.$vs.loading.close()
            })
                .catch(function (error) {
                    console.log(error);
                })
        },
        filtrarBancos() {
            let me = this
            if (me.unidadSelectedFiltrar === '' || me.unidadSelectedFiltrar === null || me.unidadSelectedFiltrar.id === undefined) {
                return;
            }

            if (me.bancoSelected === null) {
                var bancoSel = 3
            } else {
                var bancoSel = me.bancoSelected.id;
            }

            switch (bancoSel) {
                case '1':
                    me.filtrarxProlipa()
                    break;
                case '2':
                    me.filtrarxDocente()
                    break;
                default:
                    me.filtrarPreguntasxUnidad()
            }

        },
        filtrarxDocente() {
            let me = this
            me.$vs.loading()
            var tipo;
            if (me.tipoSelected === null || me.tipoSelected === '') {
                tipo = 'null'
            } else {
                tipo = me.tipoSelected.id
            }
            const formData = new FormData();
            formData.append('evaluacion', me.id_evaluacion);
            formData.append('unidad', me.unidadSelectedFiltrar.id);
            formData.append('grupo', me.radios1);
            formData.append('usuario', me.usuario.idusuario);
            formData.append('tipo', tipo);
            formData.append('id_group', me.usuario.id_group);
            formData.append('institucion_id', me.usuario.institucion_idInstitucion);
            formData.append('preguntasDocentes', 1);
            me.$http.post(this.$server_url + 'preguntasxunidad', formData).then(res => {
                // me.$http.post(this.$server_url+'preguntasxbancoDocente', formData).then(res => {
                me.preguntas = res.data
                console.log("uwu3", me.preguntas.items.filter(p => p.id_tema == 41))
                me.$vs.loading.close()
            })
                .catch(function (error) {
                    me.$vs.loading.close()
                    console.log(error);
                })
        },
        filtrarxProlipa() {
            let me = this
            me.$vs.loading()
            var tipo;
            if (me.tipoSelected === null || me.tipoSelected === '') {
                tipo = 'null'
            } else {
                tipo = me.tipoSelected.id
            }
            const formData = new FormData();
            formData.append('evaluacion', me.id_evaluacion);
            formData.append('unidad', me.unidadSelectedFiltrar.id);
            formData.append('usuario', me.usuario.idusuario);
            formData.append('grupo', me.radios1);
            formData.append('tipo', tipo);
            formData.append('id_group', me.usuario.id_group);
            formData.append('institucion_id', me.usuario.institucion_idInstitucion);
            formData.append('preguntasProlipa', 1);
            me.$http.post(this.$server_url + 'preguntasxunidad', formData).then(res => {
                // me.$http.post(this.$server_url+'preguntasxbancoProlipa', formData).then(res => {
                me.preguntas = res.data;
                console.log("uwu4")
                me.$vs.loading.close()
            })
                .catch(function (error) {
                    me.$vs.loading.close()
                    console.log(error);
                })
        },
        copiarLink(item) {
            let me = this
            let date = new Date()
            let fecha_actual = moment(date, 'DD/MM/YYYY HH:mm:ss').format('YYYY-MM-DD HH:mm:ss')

            //if( fecha_actual < item.fecha_inicio || fecha_actual > item.fecha_fin ){
            if (fecha_actual > item.fecha_fin) {
                me.$vs.notify({
                    text: 'Esta evaluación aún no está disponible. Verifique las fechas de inicio y fin.',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return
            }

            if (item.estado != 1) {
                me.$vs.notify({
                    text: 'Esta evaluación está inactiva',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return
            }


            let link = me.urlOrigen + '/responderEvaluacion/' + item.id + '-' + localStorage.codigo + '-' + me.idInstitucionConsulta
            var aux = document.createElement("input");
            aux.setAttribute("value", link);
            document.body.appendChild(aux);
            aux.select();

            try {
                var status = document.execCommand('copy');
                if (!status) {
                    me.$vs.notify({
                        text: 'Error al copiar el link',
                        color: 'warning',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    })
                } else {
                    me.$vs.notify({
                        text: 'Link copiado',
                        color: 'success',
                        iconPack: 'feather',
                        icon: 'icon-check'
                    })
                }
            } catch (err) {
                console.log('No se pudo copiar');
            }

            document.body.removeChild(aux);
        },
        verTiposPreguntas() {
            let me = this
            me.ifNoExistePreguntas = false
            let v_unidades = []
            $.each(me.unidadSelected, function (key, value) {
                v_unidades.push(value.id)
            });

            me.$http.get(this.$server_url + 'tipospreguntas/' + localStorage.idasignatura + '/' + v_unidades + '/' + me.usuario.id_group + '/' + me.usuario.institucion_idInstitucion)
                .then(res => {
                    me.tipospreguntas = res.data

                    // Verifica si todos tienen cantidad igual a 0
                    me.ifNoExistePreguntas = me.tipospreguntas.every(item => item.cantidad == 0)
                })
                .catch(function (error) {
                    console.log(error)
                })
        },
    },
}
</script>

<style>
/* Controles vue-select dentro de Evaluaciones (incluye los de los modales) */
.evc-root .v-select .vs__dropdown-toggle { min-height: 40px; padding: 0 4px 2px; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; transition: border-color 0.15s ease, box-shadow 0.15s ease; }
.evc-root .v-select.vs--open .vs__dropdown-toggle { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.evc-root .v-select .vs__search, .evc-root .v-select .vs__selected { font-size: 0.9rem; color: #0f172a; }
.evc-root .v-select .vs__selected { margin: 4px 4px 0; }
.evc-root .v-select.vs--multiple .vs__selected { padding: 0 8px; color: #0369a1; background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 8px; }
.evc-root .v-select .vs__dropdown-menu { border: 1px solid #e2e8f0; border-radius: 10px; box-shadow: 0 8px 24px rgba(15, 23, 42, 0.12); }
.evc-root .v-select .vs__dropdown-option--highlight { background: #0284c7; }
.evc-root .v-select.evc-select-error .vs__dropdown-toggle { border-color: #ef4444; }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .evc-root .v-select .vs__dropdown-toggle { background: #171e49; border: 1px solid #414561; }
body.theme-dark .evc-root .v-select .vs__search,
body.theme-dark .evc-root .v-select .vs__selected { color: #ebeefd; }
body.theme-dark .evc-root .v-select.vs--multiple .vs__selected { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); border: 1px solid hsla(201,70%,60%,.45); }
body.theme-dark .evc-root .v-select .vs__dropdown-menu { border: 1px solid #414561; }
/* ==== fin modo oscuro ==== */
</style>

<style scoped>
/* ---- Pestañas ---- */
.evc-tabs { display: flex; gap: 4px; margin-bottom: 20px; overflow-x: auto; overflow-y: hidden; border-bottom: 1px solid #e2e8f0; }
/* sin barra de desplazamiento visible (se sigue pudiendo deslizar) */
.evc-tabs { scrollbar-width: none; -ms-overflow-style: none; }
.evc-tabs::-webkit-scrollbar { display: none; }
.evc-tab { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; margin-bottom: -1px; padding: 10px 16px; font-size: 0.9rem; font-weight: 500; color: #64748b; background: none; border: 0; border-bottom: 2px solid transparent; cursor: pointer; transition: color 0.15s ease, border-color 0.15s ease; }
.evc-tab:hover { color: #0f172a; }
.evc-tab-activa { color: #0369a1; border-bottom-color: #0284c7; font-weight: 600; }
.evc-cont { min-width: 20px; padding: 0 7px; font-size: 0.72rem; font-weight: 600; line-height: 18px; text-align: center; color: #475569; background: #f1f5f9; border-radius: 999px; }
.evc-tab-activa .evc-cont { color: #0369a1; background: #e0f2fe; }

/* ---- Cabecera en administración ---- */
.evc-admin-cab { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 14px; margin-bottom: 16px; }
.evc-admin-titulo { margin: 0; font-size: 1.2rem; font-weight: 600; color: #0f172a; }
.evc-admin-codigo { font-size: 0.85rem; color: #64748b; }

/* ---- Barra de herramientas ---- */
.evc-barra { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 12px; margin-bottom: 16px; }
.evc-espacio { flex: 1; }
.evc-cantidad { font-size: 0.85rem; font-weight: 600; color: #64748b; }
.evc-buscar { position: relative; }
.evc-buscar .evc-buscar-icono { position: absolute !important; left: 12px; top: 50%; display: flex; color: #94a3b8; pointer-events: none; transform: translateY(-50%); }
.evc-buscar-input { width: 280px; max-width: 100%; height: 40px; padding: 6px 12px 6px 34px; font-family: inherit; font-size: 0.875rem; color: #0f172a; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; outline: none; transition: border-color 0.15s ease, box-shadow 0.15s ease; }
.evc-buscar-input:focus { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.evc-buscar-ancho .evc-buscar-input { width: 100%; }
.evc-asig { font-size: 0.85rem; color: #475569; }
.evc-resumen { display: flex; flex-wrap: wrap; gap: 6px; }

/* ---- Estados vacíos ---- */
.evc-vacio { margin: 0; padding: 28px 16px; text-align: center; font-size: 0.875rem; line-height: 1.6; color: #64748b; background: #fff; border: 1px dashed #cbd5e1; border-radius: 12px; }

/* ---- Botones ---- */
.evc-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 40px; padding: 0 16px; font-family: inherit; font-size: 0.875rem; font-weight: 500; white-space: nowrap; border: 1px solid transparent; border-radius: 10px; cursor: pointer; transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease; }
.evc-btn-peq { height: 34px; padding: 0 12px; font-size: 0.82rem; }
.evc-btn-mini { height: 28px; padding: 0 9px; font-size: 0.75rem; border-radius: 8px; }
.evc-btn-pri { color: #fff; background: #0284c7; }
.evc-btn-pri:hover { background: #0369a1; }
.evc-btn-sec { color: #334155; background: #fff; border-color: #cbd5e1; }
.evc-btn-sec:hover { color: #0369a1; background: #f0f9ff; border-color: #bae6fd; }
.evc-btn-ok { color: #fff; background: #059669; }
.evc-btn-ok:hover { background: #047857; }
.evc-btn-ambar { color: #b45309; background: #fffbeb; border-color: #fde68a; }
.evc-btn-ambar:hover { background: #fef3c7; }
.evc-btn-peligro { color: #dc2626; background: #fff; border-color: #fecaca; }
.evc-btn-peligro:hover { background: #fef2f2; border-color: #fca5a5; }
.evc-icono { display: grid; place-items: center; width: 34px; height: 34px; color: #475569; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; cursor: pointer; transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease; }
.evc-icono:hover { color: #0369a1; background: #f0f9ff; border-color: #bae6fd; }
.evc-icono-peligro:hover { color: #dc2626; background: #fef2f2; border-color: #fecaca; }

/* ---- Chips ---- */
.evc-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.evc-chip { padding: 2px 10px; font-size: 0.72rem; font-weight: 600; color: #475569; background: #f1f5f9; border-radius: 999px; }
.evc-chip-verde { color: #047857; background: #ecfdf5; }
.evc-chip-gris { color: #64748b; background: #f1f5f9; }
.evc-chip-ambar { color: #b45309; background: #fffbeb; }
.evc-chip-violeta { color: #6d28d9; background: #f5f3ff; }
.evc-chip-azul { color: #0369a1; background: #f0f9ff; }

/* ---- Tarjetas de evaluaciones ---- */
.evc-grid { display: grid; grid-template-columns: 1fr; gap: 14px; margin: 0; padding: 0; list-style: none; }
.evc-card { display: flex; flex-direction: column; gap: 10px; padding: 16px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); }
.evc-card-titulo { margin: 0; font-size: 1.02rem; font-weight: 600; line-height: 1.3; color: #0f172a; word-break: break-word; }
.evc-card-asig { margin: -6px 0 0; font-size: 0.78rem; font-weight: 600; color: #6d28d9; }
.evc-card-desc { margin: 0; font-size: 0.875rem; line-height: 1.45; color: #475569; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; word-break: break-word; }
.evc-meta { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px 12px; margin: 0; padding: 10px 12px; background: #f8fafc; border-radius: 10px; }
.evc-meta-item { display: flex; flex-direction: column; min-width: 0; }
.evc-meta dt { font-size: 0.68rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #94a3b8; }
.evc-meta dd { margin: 0; font-size: 0.85rem; font-weight: 500; color: #0f172a; }
.evc-card-nota { display: flex; align-items: center; gap: 6px; margin: 0; font-size: 0.8rem; color: #64748b; }
.evc-codigo { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 0.82rem; color: #047857; }
.evc-codigo-falta { font-size: 0.82rem; color: #b45309; }
.evc-card-acciones { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: auto; padding-top: 12px; border-top: 1px solid #f1f5f9; }

/* ---- Paginación ---- */
.evc-paginas { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-top: 18px; }
.evc-pag { display: grid; place-items: center; min-width: 34px; height: 34px; padding: 0 8px; font-size: 0.85rem; font-weight: 500; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; cursor: pointer; }
.evc-pag:hover:not(:disabled) { color: #0369a1; border-color: #bae6fd; }
.evc-pag:disabled { opacity: 0.4; cursor: not-allowed; }
.evc-pag-activa, .evc-pag-activa:hover { color: #fff !important; background: #0284c7; border-color: #0284c7 !important; }

/* ---- Tablas ---- */
.evc-tabla-caja { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); overflow: hidden; }
.evc-tabla-scroll { overflow-x: auto; }
.evc-tabla { width: 100%; border-collapse: collapse; font-size: 0.875rem; color: #0f172a; }
.evc-tabla th { padding: 10px 14px; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-align: left; text-transform: uppercase; color: #64748b; background: #f8fafc; border-bottom: 1px solid #e2e8f0; white-space: nowrap; }
.evc-tabla td { padding: 10px 14px; border-bottom: 1px solid #f1f5f9; }
.evc-tabla tbody tr:last-child td { border-bottom: 0; }
.evc-tabla tbody tr:hover td { background: #f8fafc; }
.evc-tabla .evc-centro { text-align: center; }
.evc-tabla-notas th.evc-centro { font-size: 0.8rem; letter-spacing: 0; text-transform: none; }
.evc-tabla-notas .evc-col-fija { position: sticky; left: 0; z-index: 1; background: #fff; box-shadow: 1px 0 0 #e2e8f0; }
.evc-tabla-notas th.evc-col-fija { background: #f8fafc; }
.evc-tabla-notas tbody tr:hover td.evc-col-fija { background: #f8fafc; }
.evc-estudiante { min-width: 200px; font-weight: 500; }
.evc-nota-celda { display: inline-flex; align-items: center; gap: 10px; white-space: nowrap; }
.evc-nota-celda b { color: #0369a1; }
.evc-nota-cero { color: #94a3b8; }

/* ---- Totales (evaluación aleatoria) ---- */
.evc-totales { display: flex; flex-direction: column; gap: 8px; }
.evc-total { display: flex; align-items: center; justify-content: space-between; padding: 8px 14px; font-size: 0.875rem; font-weight: 600; color: #334155; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; }
.evc-total-ok { color: #047857; }
.evc-total-mal { color: #dc2626; }

/* ---- Modales ---- */
.evc-modal-fondo { position: fixed; inset: 0; z-index: 60000; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(15, 23, 42, 0.5); }
.evc-modal-fondo-alto { z-index: 60100; }
.evc-modal { display: flex; flex-direction: column; width: 100%; max-width: 760px; max-height: calc(100vh - 64px); background: #fff; border-radius: 16px; box-shadow: 0 20px 50px rgba(15, 23, 42, 0.25); }
.evc-modal-ancho { max-width: 820px; }
.evc-modal-lista { max-width: 960px; }
.evc-modal-chico { max-width: 600px; }
.evc-subvista { display: flex; flex-direction: column; gap: 14px; }
.evc-volver-eval { align-self: flex-start; }
.evc-subvista .evc-pop { width: 100%; max-width: none; margin: 0; padding: 0; }
.evc-modal-crear { max-width: 680px; }
.evc-modal-xl { max-width: 860px; }
.evc-modal-confirma { max-width: 440px; }
.evc-confirma-texto { margin: 0 0 20px; font-size: 0.95rem; line-height: 1.5; color: #475569; }
.evc-btn-peligro-solido { color: #fff; background: #dc2626; border-color: #dc2626; }
.evc-btn-peligro-solido:hover { background: #b91c1c; border-color: #b91c1c; }
.evc-modal-cab { display: flex; flex-shrink: 0; align-items: center; justify-content: space-between; padding: 18px 24px 8px; }
.evc-modal-titulo { margin: 0; font-size: 1.15rem; font-weight: 600; color: #0f172a; }
.evc-modal-x { display: grid; place-items: center; width: 32px; height: 32px; color: #64748b; background: none; border: 0; border-radius: 8px; cursor: pointer; }
.evc-modal-x:hover { color: #0f172a; background: #f1f5f9; }
.evc-modal-cuerpo { padding: 8px 24px 24px; overflow-y: auto; }
.evc-modal-cuerpo .evc-pop { max-width: none; padding: 0; }
.evc-pop { display: flex; flex-direction: column; gap: 14px; padding: 4px 6px 8px; text-align: left; }
.evc-pop-chico { max-width: 560px; margin: 0 auto; }
.evc-pop-ancho { max-width: 980px; margin: 0 auto; }
.evc-pop .evc-tabs { margin-bottom: 4px; }
.evc-form { display: flex; flex-direction: column; gap: 16px; }
.evc-fila { display: grid; grid-template-columns: 1fr; gap: 14px 16px; }
.evc-campo { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.evc-campo-completo { grid-column: 1 / -1; }
.evc-label { font-size: 0.8rem; font-weight: 600; color: #475569; }
.evc-input { width: 100%; height: 40px; padding: 9px 12px; font-family: inherit; font-size: 0.9rem; color: #0f172a; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; outline: none; transition: border-color 0.15s ease, box-shadow 0.15s ease; }
.evc-input::placeholder { color: #94a3b8; }
.evc-input:focus { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.evc-input-error, .evc-input-error:focus { border-color: #ef4444; }
.evc-input-bloqueado { color: #64748b; background: #f1f5f9; cursor: not-allowed; }
.evc-input-bloqueado:focus { border-color: #cbd5e1; box-shadow: none; }
.evc-input-num { width: 84px; text-align: center; }
.evc-textarea { height: auto; min-height: 40px; resize: vertical; line-height: 1.4; }
.evc-opciones { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 16px 40px; padding: 14px 18px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; }
.evc-opcion { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
.evc-opcion > .evc-switch, .evc-opcion > .evc-segmento { min-height: 38px; }
.evc-codigo-grande { font-size: 1.05rem; letter-spacing: 0.06em; color: #047857; }
.evc-switch { display: inline-flex; align-items: center; gap: 10px; cursor: pointer; }
.evc-switch input { position: absolute; opacity: 0; pointer-events: none; }
.evc-switch-pista { position: relative; width: 42px; height: 24px; background: #cbd5e1; border-radius: 999px; transition: background 0.15s ease; }
.evc-switch-pista::after { content: ''; position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; background: #fff; border-radius: 50%; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.25); transition: transform 0.15s ease; }
.evc-switch input:checked + .evc-switch-pista { background: #059669; }
.evc-switch input:checked + .evc-switch-pista::after { transform: translateX(18px); }
.evc-switch input:focus-visible + .evc-switch-pista { box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.35); }
.evc-switch-texto { min-width: 58px; font-size: 0.875rem; font-weight: 600; color: #334155; }
.evc-segmento { display: inline-flex; align-items: stretch; padding: 3px; background: #e2e8f0; border-radius: 10px; }
.evc-radio { cursor: pointer; }
.evc-radio input { position: absolute; opacity: 0; pointer-events: none; }
.evc-radio span { display: block; min-width: 60px; padding: 6px 18px; text-align: center; font-size: 0.85rem; font-weight: 600; color: #64748b; border-radius: 8px; }
.evc-radio input:checked + span { color: #0369a1; background: #fff; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.12); }
.evc-radio input:focus-visible + span { box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.35); }
.evc-acciones { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px; }
.evc-acciones-sep { margin-top: 4px; padding-top: 14px; border-top: 1px solid #eef2f7; }
.evc-aviso { margin: 0; padding: 10px 12px; font-size: 0.85rem; line-height: 1.4; border: 1px solid transparent; border-radius: 10px; }
.evc-aviso-ambar { color: #b45309; background: #fffbeb; border-color: #fde68a; }
.evc-aviso-azul { color: #0369a1; background: #f0f9ff; border-color: #bae6fd; }
.evc-aviso-rojo { color: #b91c1c; background: #fef2f2; border-color: #fecaca; }
.evc-error { margin: 0; padding: 10px 12px; font-size: 0.85rem; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; border-radius: 10px; }
.evc-grupos { display: flex; flex-wrap: wrap; gap: 6px; }
.evc-grupo { padding: 6px 16px; font-size: 0.85rem; font-weight: 600; color: #475569; background: #fff; border: 1px solid #cbd5e1; border-radius: 999px; cursor: pointer; transition: all 0.15s ease; }
.evc-grupo:hover { color: #0369a1; border-color: #bae6fd; }
.evc-grupo-activo, .evc-grupo-activo:hover { color: #0369a1; background: #f0f9ff; border-color: #0284c7; }
.evc-lista-preg { display: flex; flex-direction: column; gap: 12px; margin: 0; padding: 0; list-style: none; }
.evc-filtros { display: grid; grid-template-columns: 1fr; gap: 12px; padding: 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; }
.evc-det-nombre { margin: 0 0 10px; font-size: 1.05rem; font-weight: 600; color: #0f172a; }
.evc-det { margin: 0; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; }
.evc-det-fila { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 16px; padding: 10px 14px; border-bottom: 1px solid #f1f5f9; }
.evc-det-fila:last-child { border-bottom: 0; }
.evc-det dt { font-size: 0.82rem; font-weight: 600; color: #64748b; }
.evc-det dd { margin: 0; font-size: 0.875rem; color: #0f172a; }

@media (min-width: 700px) {
    .evc-fila { grid-template-columns: repeat(2, 1fr); }
    .evc-filtros { grid-template-columns: repeat(2, 1fr); }
}
@media (min-width: 1100px) {
    .evc-grid { grid-template-columns: repeat(2, 1fr); }
}
@media (min-width: 1600px) {
    .evc-grid { grid-template-columns: repeat(3, 1fr); }
}
@media (max-width: 480px) {
    .evc-buscar, .evc-buscar-input { width: 100%; }
    .evc-btn { flex: 1 1 auto; }
    .evc-card-acciones .evc-btn { flex: 1 1 auto; }
}
/* ==== modo oscuro (generado) ==== */
body.theme-dark .evc-tabs { border-bottom: 1px solid #414561; }
body.theme-dark .evc-tab { color: #c2c6dc; }
body.theme-dark .evc-tab:hover { color: #ebeefd; }
body.theme-dark .evc-tab-activa { color: hsl(201,75%,74%); }
body.theme-dark .evc-cont { color: #c2c6dc; background: #222a5c; }
body.theme-dark .evc-tab-activa .evc-cont { color: hsl(201,75%,74%); background: hsla(204,94%,60%,.16); }
body.theme-dark .evc-admin-titulo { color: #ebeefd; }
body.theme-dark .evc-admin-codigo { color: #c2c6dc; }
body.theme-dark .evc-cantidad { color: #c2c6dc; }
body.theme-dark .evc-buscar .evc-buscar-icono { color: #9aa3c7; }
body.theme-dark .evc-buscar-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .evc-asig { color: #c2c6dc; }
body.theme-dark .evc-vacio { color: #c2c6dc; background: #171e49; border: 1px dashed #414561; }
body.theme-dark .evc-btn-sec { color: #ebeefd; background: #171e49; border-color: #414561; }
body.theme-dark .evc-btn-sec:hover { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); border-color: hsla(201,70%,60%,.45); }
body.theme-dark .evc-btn-ambar { color: hsl(26,75%,74%); background: hsla(48,100%,60%,.16); border-color: hsla(48,70%,60%,.45); }
body.theme-dark .evc-btn-ambar:hover { background: hsla(48,96%,60%,.16); }
body.theme-dark .evc-btn-peligro { color: hsl(0,75%,74%); background: #171e49; border-color: hsla(0,70%,60%,.45); }
body.theme-dark .evc-btn-peligro:hover { background: hsla(0,86%,60%,.16); border-color: hsla(0,70%,60%,.45); }
body.theme-dark .evc-icono { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .evc-icono:hover { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); border-color: hsla(201,70%,60%,.45); }
body.theme-dark .evc-icono-peligro:hover { color: hsl(0,75%,74%); background: hsla(0,86%,60%,.16); border-color: hsla(0,70%,60%,.45); }
body.theme-dark .evc-chip { color: #c2c6dc; background: #222a5c; }
body.theme-dark .evc-chip-verde { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); }
body.theme-dark .evc-chip-gris { color: #c2c6dc; background: #222a5c; }
body.theme-dark .evc-chip-ambar { color: hsl(26,75%,74%); background: hsla(48,100%,60%,.16); }
body.theme-dark .evc-chip-violeta { color: hsl(263,75%,74%); background: hsla(250,100%,60%,.16); }
body.theme-dark .evc-chip-azul { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); }
body.theme-dark .evc-card { background: #171e49; border: 1px solid #414561; }
body.theme-dark .evc-card-titulo { color: #ebeefd; }
body.theme-dark .evc-card-asig { color: hsl(263,75%,74%); }
body.theme-dark .evc-card-desc { color: #c2c6dc; }
body.theme-dark .evc-meta { background: #1b2252; }
body.theme-dark .evc-meta dt { color: #9aa3c7; }
body.theme-dark .evc-meta dd { color: #ebeefd; }
body.theme-dark .evc-card-nota { color: #c2c6dc; }
body.theme-dark .evc-codigo { color: hsl(163,75%,74%); }
body.theme-dark .evc-codigo-falta { color: hsl(26,75%,74%); }
body.theme-dark .evc-card-acciones { border-top: 1px solid #414561; }
body.theme-dark .evc-pag { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .evc-pag:hover:not(:disabled) { color: hsl(201,75%,74%); border-color: hsla(201,70%,60%,.45); }
body.theme-dark .evc-tabla-caja { background: #171e49; border: 1px solid #414561; }
body.theme-dark .evc-tabla { color: #ebeefd; }
body.theme-dark .evc-tabla th { color: #c2c6dc; background: #1b2252; border-bottom: 1px solid #414561; }
body.theme-dark .evc-tabla td { border-bottom: 1px solid #414561; }
body.theme-dark .evc-tabla tbody tr:hover td { background: #1b2252; }
body.theme-dark .evc-tabla-notas .evc-col-fija { background: #171e49; }
body.theme-dark .evc-tabla-notas th.evc-col-fija { background: #1b2252; }
body.theme-dark .evc-tabla-notas tbody tr:hover td.evc-col-fija { background: #1b2252; }
body.theme-dark .evc-nota-celda b { color: hsl(201,75%,74%); }
body.theme-dark .evc-nota-cero { color: #9aa3c7; }
body.theme-dark .evc-total { color: #ebeefd; background: #1b2252; border: 1px solid #414561; }
body.theme-dark .evc-total-ok { color: hsl(163,75%,74%); }
body.theme-dark .evc-total-mal { color: hsl(0,75%,74%); }
body.theme-dark .evc-modal { background: #171e49; }
body.theme-dark .evc-confirma-texto { color: #c2c6dc; }
body.theme-dark .evc-modal-titulo { color: #ebeefd; }
body.theme-dark .evc-modal-x { color: #c2c6dc; }
body.theme-dark .evc-modal-x:hover { color: #ebeefd; background: #222a5c; }
body.theme-dark .evc-label { color: #c2c6dc; }
body.theme-dark .evc-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .evc-input::placeholder { color: #9aa3c7; }
body.theme-dark .evc-input-bloqueado { color: #c2c6dc; background: #222a5c; }
body.theme-dark .evc-input-bloqueado:focus { border-color: #414561; }
body.theme-dark .evc-opciones { background: #1b2252; border: 1px solid #414561; }
body.theme-dark .evc-codigo-grande { color: hsl(163,75%,74%); }
body.theme-dark .evc-switch-pista::after { background: #171e49; }
body.theme-dark .evc-switch-texto { color: #ebeefd; }
body.theme-dark .evc-segmento { background: #222a5c; }
body.theme-dark .evc-radio span { color: #c2c6dc; }
body.theme-dark .evc-radio input:checked + span { color: hsl(201,75%,74%); background: #171e49; }
body.theme-dark .evc-acciones-sep { border-top: 1px solid #414561; }
body.theme-dark .evc-aviso-ambar { color: hsl(26,75%,74%); background: hsla(48,100%,60%,.16); border-color: hsla(48,70%,60%,.45); }
body.theme-dark .evc-aviso-azul { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); border-color: hsla(201,70%,60%,.45); }
body.theme-dark .evc-aviso-rojo { color: hsl(0,75%,74%); background: hsla(0,86%,60%,.16); border-color: hsla(0,70%,60%,.45); }
body.theme-dark .evc-error { color: hsl(0,75%,74%); background: hsla(0,86%,60%,.16); border: 1px solid hsla(0,70%,60%,.45); }
body.theme-dark .evc-grupo { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .evc-grupo:hover { color: hsl(201,75%,74%); border-color: hsla(201,70%,60%,.45); }
body.theme-dark .evc-grupo-activo,
body.theme-dark .evc-grupo-activo:hover { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); }
body.theme-dark .evc-filtros { background: #1b2252; border: 1px solid #414561; }
body.theme-dark .evc-det-nombre { color: #ebeefd; }
body.theme-dark .evc-det { border: 1px solid #414561; }
body.theme-dark .evc-det-fila { border-bottom: 1px solid #414561; }
body.theme-dark .evc-det dt { color: #c2c6dc; }
body.theme-dark .evc-det dd { color: #ebeefd; }
/* ==== fin modo oscuro ==== */
</style>
