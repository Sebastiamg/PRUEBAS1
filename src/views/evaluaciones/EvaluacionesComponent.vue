<template>

    <div class="evc">
        <!---==============MODALES============-->
        <!-- Cargar preguntas aleatorias -->
        <vs-popup class="evc-popup evc-popup-alto evc-popup-medio" title="Cargar preguntas aleatorias" :active.sync="popupEvalAleatoria">
            <div v-if="popupEvalAleatoria" class="evc-pop">
                <vs-alert color="warning" icon-pack="feather" icon="icon-alert-triangle" :active="true">Si modificó las unidades, guarde la evaluación antes de continuar.</vs-alert>
                <vs-alert color="primary" icon-pack="feather" icon="icon-info" :active="true">Las preguntas aleatorias serán obtenidas únicamente del banco de preguntas de Prolipa.</vs-alert>
                <!--validacin si no existe preguntas-->
                <div v-if="ifNoExistePreguntas">
                    <!--validacion si mi institucion tiene evaluacion personalizada-->
                    <vs-alert v-if="datosInstitucion.length > 0 && datosInstitucion[0].evaluacion_personalizada == 1" color="danger" icon-pack="feather" icon="icon-alert-circle" :active="true">
                        Su <b>evaluación es personalizada</b>, no hay preguntas asignadas a su institución.
                    </vs-alert>
                </div>

                <vs-table :data="tipospreguntas">
                    <template slot="thead">
                        <vs-th>Tipo de pregunta</vs-th>
                        <vs-th>Puntaje</vs-th>
                        <vs-th>Disponibles</vs-th>
                        <vs-th>Cantidad</vs-th>
                    </template>
                    <template slot-scope="{ data }">
                        <vs-tr v-for="(itemop, indexch) in data" :key="indexch" :data="itemop">
                            <vs-td>{{ itemop.label }}</vs-td>
                            <vs-td>{{ itemop.puntaje }} pts.</vs-td>
                            <vs-td>{{ itemop.cantidad }}</vs-td>
                            <vs-td>
                                <vs-input type="number" min="0" v-model="cantidadesField[indexch]" @input="contarPuntosIngresados()" class="evc-num" aria-label="Cantidad de preguntas" />
                            </vs-td>
                        </vs-tr>
                    </template>
                </vs-table>

                <div class="evc-totales">
                    <div class="evc-total">
                        <span>Puntaje preguntas actuales</span>
                        <vs-chip color="success">{{ puntajeTotalGrupo }}</vs-chip>
                    </div>
                    <div class="evc-total">
                        <span>Puntaje total</span>
                        <vs-chip :color="(puntajeIngresado + puntajeTotalGrupo) <= evaluacion.puntos ? 'success' : 'danger'">{{ puntajeIngresado + puntajeTotalGrupo }}</vs-chip>
                    </div>
                </div>

                <div class="evc-acciones">
                    <vs-button type="border" color="primary" @click="popupEvalAleatoria = false">Cancelar</vs-button>
                    <vs-button color="primary" @click="cargarPreguntasAleatorias()">Generar preguntas</vs-button>
                </div>
            </div>
        </vs-popup>

        <!----modal exportar--------->
        <vs-popup class="evc-popup evc-popup-alto evc-popup-chico" title="Exportar a Excel" :active.sync="activePrompt" @close="clearFields()">
            <div v-if="activePrompt" class="evc-pop">
                <vs-input v-model="fileName" class="w-full" label="Nombre del archivo" placeholder="Ingrese el nombre del archivo" autocomplete="off" />
                <div class="evc-campo">
                    <label class="evc-label">Formato</label>
                    <v-select v-model="selectedFormat" :options="formats" />
                </div>
                <div class="evc-acciones">
                    <vs-button type="border" color="primary" @click="activePrompt = false; clearFields()">Cancelar</vs-button>
                    <vs-button color="primary" icon-pack="feather" icon="icon-download" @click="activePrompt = false; exportToExcel()">Exportar</vs-button>
                </div>
            </div>
        </vs-popup>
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
            <vs-chip color="primary">Código curso: {{ setCurso }}</vs-chip>
        </div>

        <!-- Pestañas -->
        <vs-tabs v-model="tabIdx" color="primary" class="evc-tabs">
            <vs-tab :label="'Evaluaciones (' + evaluaciones.length + ')'" icon-pack="feather" icon="icon-check-square" @click="getDatosInstitucion(); getEvalDoc()"></vs-tab>
            <vs-tab :label="'Calificaciones' + (respuestas.length ? ' (' + respuestas.length + ')' : '')" icon-pack="feather" icon="icon-award" @click="verCalificaciones()"></vs-tab>
            <vs-tab label="Lista estudiantes" icon-pack="feather" icon="icon-users"></vs-tab>
        </vs-tabs>

        <!--LISTADO DE EVALUACIONES-->
        <section v-show="tab === 'evaluaciones'">
            <div class="evc-barra">
                <vs-input v-model="busquedaEval" icon-pack="feather" icon="icon-search" class="evc-buscar" placeholder="Buscar evaluación…" aria-label="Buscar evaluación" />
                <span class="evc-espacio"></span>
                <vs-button color="primary" icon-pack="feather" icon="icon-plus"
                    @click="limpiar(); intento = false; tabEdit = 'datos'; popupEditEval = true; agregarActivo = true;">Nueva evaluación</vs-button>
            </div>

            <vx-card v-if="!evaluaciones.length">
                <p class="evc-vacio">
                    {{ evaluacionesCargadas ? 'Aún no hay evaluaciones en este curso. Crea la primera con «Nueva evaluación».' : 'Cargando evaluaciones…' }}
                </p>
            </vx-card>
            <vx-card v-else-if="!evalFiltradas.length">
                <p class="evc-vacio">No hay evaluaciones que coincidan con la búsqueda.</p>
            </vx-card>

            <ul v-else class="evc-grid">
                <li v-for="tr in evalVisibles" :key="tr.id" class="evc-li">
                    <vx-card class="evc-card">
                        <div class="evc-chips">
                            <vs-chip :color="tr.estado == 1 ? 'success' : 'dark'">{{ tr.estado == 1 ? 'Activa' : 'Inactiva' }}</vs-chip>
                            <vs-chip v-if="evalFinalizada(tr)" color="warning">Finalizada</vs-chip>
                            <vs-chip v-if="tr.tipo_nombre" color="primary">{{ tr.tipo_nombre }}</vs-chip>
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
                            <vs-chip v-else color="warning">código no configurado</vs-chip>
                        </div>

                        <div class="evc-card-acciones">
                            <vs-button color="primary" icon-pack="feather" icon="icon-check-circle" @click="irRevision(tr, 0);">Revisar</vs-button>
                            <vs-button type="border" color="primary" icon-pack="feather" icon="icon-eye" @click="irRevision(tr, 1);">Previsualizar</vs-button>
                            <vs-button type="border" color="primary" icon-pack="feather" icon="icon-edit"
                                @click="agregarActivo = false; intento = false; tabEdit = 'datos'; editarFormulario(tr); popupEditEval = true; id_evaluacion = tr.id;">Editar</vs-button>
                            <vs-button class="evc-btn-fin" type="flat" color="primary" icon-pack="feather" icon="icon-link" title="Copiar link de evaluación" aria-label="Copiar link de evaluación" @click="copiarLink(tr);" />
                            <vs-button type="flat" color="danger" icon-pack="feather" icon="icon-trash" title="Eliminar evaluación" aria-label="Eliminar evaluación" @click="openConfirmEliminar(tr);" />
                        </div>
                    </vx-card>
                </li>
            </ul>

            <vs-pagination v-if="evalTotalPaginas > 1" class="evc-paginas" :total="evalTotalPaginas" :value="evalPagina" @input="paginaEval = $event" />
        </section>

        <!--CALIFICACIONES-->
        <section v-show="tab === 'calificaciones'">
            <vx-card v-if="respuestas.length === 0">
                <p class="evc-vacio">No existen calificaciones para este curso</p>
            </vx-card>
            <template v-else>
                <div class="evc-barra">
                    <vs-chip color="primary">{{ califFiltradas.length }} {{ califFiltradas.length === 1 ? 'estudiante' : 'estudiantes' }}</vs-chip>
                    <vs-input v-model="busquedaCalif" icon-pack="feather" icon="icon-search" class="evc-buscar" placeholder="Buscar estudiante…" aria-label="Buscar estudiante" />
                    <span class="evc-espacio"></span>
                    <vs-button type="border" color="primary" icon-pack="feather" icon="icon-download" @click="activePrompt = true">Exportar</vs-button>
                </div>

                <vx-card v-if="!califFiltradas.length">
                    <p class="evc-vacio">No hay estudiantes que coincidan con la búsqueda.</p>
                </vx-card>
                <vx-card v-else class="evc-tabla-card">
                    <vs-table :data="califVisibles" stripe>
                        <template slot="thead">
                            <vs-th>Estudiante</vs-th>
                            <vs-th v-for="col in califColumnas" :key="col">Ev{{ col }}</vs-th>
                        </template>
                        <template slot-scope="{ data }">
                            <vs-tr v-for="(tr, indextr) in data" :key="indextr" :data="tr">
                                <vs-td class="evc-estudiante">{{ tr.Estudiante }}</vs-td>
                                <vs-td v-for="col in califColumnas" :key="col">
                                    <span v-if="tr.calificaciones[col]" class="evc-nota-celda">
                                        <b>{{ tr.calificaciones[col] }}</b>
                                        <!--boton mostrar detalles-->
                                        <vs-button size="small" type="border" color="primary" icon-pack="feather" icon="icon-eye" @click="verDetalles(tr, col)">Detalles</vs-button>
                                    </span>
                                    <span v-else class="evc-nota-cero">0</span>
                                </vs-td>
                            </vs-tr>
                        </template>
                    </vs-table>
                </vx-card>

                <vs-pagination v-if="califTotalPaginas > 1" class="evc-paginas" :total="califTotalPaginas" :value="califPagina" @input="paginaCalif = $event" />
            </template>
        </section>

        <!--LISTA DE ESTUDIANTES-->
        <section v-show="tab === 'estudiantes'">
            <estudianteCursoVue :setCurso="setCurso" />
        </section>

        <!--========NUEVOS MODALES==========-->
        <!-- Modal Editar Evaluaciones-->
        <vs-popup class="evc-popup" :class="{ 'evc-popup-lista': popupSelecPreg }"
            :title="popupSelecPreg ? 'Cargar preguntas del banco · Grupo ' + radios1 : (agregarActivo ? 'Nueva evaluación' : 'Editar evaluación')"
            :active.sync="popupEditEval">
            <div v-if="popupEditEval" class="evc-pop">
                <vs-tabs v-if="!popupSelecPreg" v-model="tabEditIdx" color="primary" class="evc-tabs">
                    <vs-tab label="Evaluación" icon-pack="feather" icon="icon-settings"></vs-tab>
                    <vs-tab :label="'Preguntas' + (evaluacion.id ? ' (' + listaPreguntasEval.length + ')' : '')" icon-pack="feather" icon="icon-help-circle"></vs-tab>
                </vs-tabs>

                <!-- Datos de la evaluación -->
                <div v-show="tabEdit === 'datos'" class="evc-form">
                    <div class="evc-fila">
                        <vs-input disabled class="w-full" label="Asignatura" :value="local_nombreasignatura" />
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
                            <flat-pickr class="w-full" :class="{ 'evc-error-campo': intento && !evaluacion.fecha_inicio }" :config="configdateTimePicker"
                                v-model="evaluacion.fecha_inicio" placeholder="Fecha inicio" />
                        </div>
                        <div class="evc-campo">
                            <label class="evc-label">Fecha fin *</label>
                            <flat-pickr class="w-full" :class="{ 'evc-error-campo': intento && !evaluacion.fecha_fin }" :config="configdateTimePicker"
                                v-model="evaluacion.fecha_fin" placeholder="Fecha fin" />
                        </div>
                        <vs-input type="number" class="w-full" label="Duración (minutos) *" :danger="!!(intento && evaluacion.duracion === '')"
                            v-model="evaluacion.duracion" />
                        <vs-input type="number" class="w-full" label="Puntos *" :danger="!!(intento && evaluacion.puntos === '')"
                            v-model="evaluacion.puntos" />
                        <vs-textarea class="evc-campo-completo" :class="{ 'evc-error-campo': intento && !String(evaluacion.nombre_evaluacion || '').trim() }"
                            label="Nombre de Evaluación *" height="70px" v-model="evaluacion.nombre_evaluacion" />
                        <vs-textarea class="evc-campo-completo" label="Descripción" height="90px" v-model="evaluacion.descripcion" />
                    </div>

                    <div class="evc-opciones">
                        <div class="evc-opcion">
                            <span class="evc-label">Estado</span>
                            <vs-switch color="success" :value="evaluacion.estado == true" @input="evaluacion.estado = $event">
                                <span slot="on">Activa</span>
                                <span slot="off">Inactiva</span>
                            </vs-switch>
                        </div>
                        <div class="evc-opcion">
                            <span class="evc-label">Los estudiantes pueden ver calificaciones</span>
                            <div class="evc-radios">
                                <vs-radio color="primary" vs-name="radios1ver_calificaciones" vs-value="1" v-model="evaluacion.ver_calificaciones">Sí</vs-radio>
                                <vs-radio color="primary" vs-name="radios1ver_calificaciones" vs-value="0" v-model="evaluacion.ver_calificaciones">No</vs-radio>
                            </div>
                        </div>
                        <div class="evc-opcion" v-if="datosInstitucion.length > 0 && datosInstitucion[0].ifcodigoEvaluacion === 1">
                            <span class="evc-label">Código que debe ingresar el estudiante</span>
                            <b v-if="evaluacion.codigo_evaluacion" class="evc-codigo-grande">{{ evaluacion.codigo_evaluacion }}</b>
                            <vs-chip v-else color="warning">(Guarde para que se genere el código de evaluación)</vs-chip>
                        </div>
                    </div>

                    <vs-alert v-if="intento && camposIncompletos" color="danger" icon-pack="feather" icon="icon-alert-circle" :active="true">Completa los campos marcados en rojo.</vs-alert>

                    <div class="evc-acciones">
                        <!--CARGAR PREGUNTAS ALEATORIAS-->
                        <vs-button v-if="agregarActivo === false" type="border" color="warning" icon-pack="feather" icon="icon-shuffle"
                            @click="verPreguntasxEval(evaluacion.id); puntajeTotalGrupo = 0; popupEvalAleatoria = true">Cargar preguntas aleatorias</vs-button>
                        <span class="evc-espacio"></span>
                        <vs-button type="border" color="primary" @click="popupEditEval = false">Cancelar</vs-button>
                        <vs-button v-if="agregarActivo === false" color="primary"
                            @click="intento = true; editarEvaluacion(evaluacion)">Guardar</vs-button>
                        <template v-else>
                            <vs-button v-if="guardadoActivo === false" color="primary"
                                @click="intento = true; agregar()">Guardar</vs-button>
                        </template>
                    </div>
                </div>

                <!-- Preguntas de la evaluación -->
                <div v-show="tabEdit === 'preguntas'" class="evc-form">
                    <!-- Banco de preguntas: vista dentro del mismo modal -->
                    <div v-if="popupSelecPreg" class="evc-form">
                        <div class="evc-barra">
                            <vs-button type="border" color="primary" icon-pack="feather" icon="icon-arrow-left" @click="popupSelecPreg = false; verPreguntasxEval(evaluacion.id);">Volver</vs-button>
                            <span class="evc-asig"><b>Asignatura:</b> {{ local_nombreasignatura }}</span>
                            <span class="evc-espacio"></span>
                            <vs-chip v-if="listaPreguntasSel.length" color="primary">Cantidad preguntas: {{ listaPreguntasSel.length }}</vs-chip>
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
                            <vs-input v-if="listaPreguntasSel.length" v-model="busquedaPregSel" icon-pack="feather" icon="icon-search" class="w-full" label="Buscar" placeholder="Buscar pregunta…" />
                        </div>

                        <template v-if="listaPreguntasSel.length">
                            <vx-card v-if="!pregSelFiltradas.length">
                                <p class="evc-vacio">No hay preguntas que coincidan con la búsqueda.</p>
                            </vx-card>
                            <ul v-else class="evc-lista-preg">
                                <pregunta-tarjeta v-for="(tr, indextr) in pregSelVisibles" :key="tr.id || indextr" :pregunta="tr">
                                    <vs-button color="primary" icon-pack="feather" icon="icon-plus" @click="cargarPregunta(tr, tr)">Agregar</vs-button>
                                </pregunta-tarjeta>
                            </ul>

                            <vs-pagination v-if="pregSelTotalPaginas > 1" class="evc-paginas" :total="pregSelTotalPaginas" :value="pregSelPagina" @input="paginaPregSel = $event" />
                        </template>

                        <template v-else>
                            <vx-card>
                                <p class="evc-vacio">
                                    <span v-if="!unidadSelectedFiltrar || !unidadSelectedFiltrar.id">Seleccione una unidad.</span>
                                    <span v-else>No existen preguntas para esta unidad.</span>
                                    <br>
                                    <span v-if="!tipoSelected && unidadSelectedFiltrar && unidadSelectedFiltrar.id">Seleccione un tipo de pregunta.</span>
                                    <span v-else-if="tipoSelected">No existen preguntas para el tipo seleccionado.</span>
                                </p>
                            </vx-card>
                        </template>
                    </div>
                    <template v-else>
                        <div v-if="ifNoExistePreguntas && evaluacion.id">
                            <!--validacion si mi institucion tiene evaluacion personalizada-->
                            <vs-alert v-if="datosInstitucion.length > 0 && datosInstitucion[0].evaluacion_personalizada == 1" color="danger" icon-pack="feather" icon="icon-alert-circle" :active="true">
                                Su <b>evaluación es personalizada</b>, no hay preguntas asignadas a su institución.
                            </vs-alert>
                        </div>

                        <vx-card v-if="evaluacion.id === undefined || evaluacion.id === ''">
                            <p class="evc-vacio">Debe crear una evaluación antes de cargar preguntas.</p>
                        </vx-card>
                        <template v-else>
                            <!------lista preguntas por evaluacion----->
                            <fila-desplazable class="evc-grupos" aria-label="Grupo de preguntas">
                                <vs-button v-for="(itemp, indexp) in cant_gruposSelec" :key="indexp" color="primary"
                                    :type="radios1 === indexp + 1 ? 'filled' : 'border'" :aria-pressed="String(radios1 === indexp + 1)"
                                    @click="radios1 = indexp + 1; verPreguntasxEval(evaluacion.id)">
                                    Grupo {{ indexp + 1 }}
                                </vs-button>
                            </fila-desplazable>

                            <div class="evc-barra">
                                <div class="evc-resumen">
                                    <vs-chip color="success">Cantidad: {{ listaPreguntasEval.length }}</vs-chip>
                                    <vs-chip color="primary">Puntaje: {{ puntajeTotalGrupo }}<template v-if="evaluacion.puntos !== ''"> / {{ evaluacion.puntos }}</template></vs-chip>
                                </div>
                                <vs-input v-if="listaPreguntasEval.length" v-model="busquedaPregEval" icon-pack="feather" icon="icon-search" class="evc-buscar" placeholder="Buscar pregunta…" aria-label="Buscar pregunta" />
                                <span class="evc-espacio"></span>
                                <div class="evc-barra-btns">
                                    <vs-button type="border" color="primary" icon-pack="feather" icon="icon-download"
                                        @click="popupSelecPreg = true; verPreguntas();">Cargar preguntas</vs-button>
                                    <vs-button color="primary" icon-pack="feather" icon="icon-plus" @click="irPreguntas">Crear mis preguntas</vs-button>
                                </div>
                            </div>

                            <vx-card v-if="!listaPreguntasEval.length">
                                <p class="evc-vacio">Este grupo aún no tiene preguntas. Usa «Cargar preguntas» para agregar del banco o «Crear mis preguntas».</p>
                            </vx-card>
                            <vx-card v-else-if="!pregEvalFiltradas.length">
                                <p class="evc-vacio">No hay preguntas que coincidan con la búsqueda.</p>
                            </vx-card>
                            <ul v-else class="evc-lista-preg">
                                <pregunta-tarjeta v-for="(tr, indextr) in pregEvalVisibles" :key="tr.id_pre_evas || indextr" :pregunta="tr">
                                    <vs-button type="border" color="danger" icon-pack="feather" icon="icon-trash" @click="quitarPregunta(tr, tr.id_pre_evas)">Quitar</vs-button>
                                </pregunta-tarjeta>
                            </ul>

                            <vs-pagination v-if="pregEvalTotalPaginas > 1" class="evc-paginas" :total="pregEvalTotalPaginas" :value="pregEvalPagina" @input="paginaPregEval = $event" />
                        </template>
                    </template>
                </div>
            </div>
        </vs-popup>
        <!----fin modal editar--->

        <!-- Crear pregunta: ventana aparte, encima de la de la evaluación -->
        <vs-popup class="evc-popup evc-popup-alto evc-popup-crear" title="Crear pregunta" :active.sync="popupCrearPreguntas">
            <crear-preguntas v-if="popupCrearPreguntas" modo-evaluacion @cerrar="cerrarCrearPreguntas" @agregada="verPreguntasxEval(evaluacion.id)" />
        </vs-popup>

        <!--MODAL PARA MOSTRAR LOS DETALLES DE LA CALIFICACION-->
        <vs-popup class="evc-popup evc-popup-medio" title="Detalle de calificación" :active.sync="popupDetalleCalificacion">
            <div v-if="popupDetalleCalificacion" class="evc-pop">
                <div v-if="arrayDetalleCalificacion.length > 0">
                    <h4 class="evc-det-nombre">{{ arrayDetalleCalificacion[0].estudiante }}</h4>
                    <vs-list>
                        <vs-list-item title="Calificación" :subtitle="String(arrayDetalleCalificacion[0].calificacion)"></vs-list-item>
                        <vs-list-item title="Cédula" :subtitle="String(arrayDetalleCalificacion[0].cedula)"></vs-list-item>
                        <vs-list-item title="Fecha que realiza la evaluación" :subtitle="String(arrayDetalleCalificacion[0].fecha_inicio_evaluacion)"></vs-list-item>
                        <vs-list-item title="Fecha que finaliza" :subtitle="String(arrayDetalleCalificacion[0].fecha_fin_evaluacion !== null ? arrayDetalleCalificacion[0].fecha_fin_evaluacion : (arrayDetalleCalificacion[0].updated_at === arrayDetalleCalificacion[0].fecha_inicio_evaluacion ? 'Evaluación en curso' : arrayDetalleCalificacion[0].updated_at))"></vs-list-item>
                        <vs-list-item title="Dirección IP" :subtitle="String(arrayDetalleCalificacion[0].ip)"></vs-list-item>
                    </vs-list>
                    <div class="evc-acciones">
                        <vs-button type="border" color="primary" @click="popupDetalleCalificacion = false">Cerrar</vs-button>
                        <!--boton para resetear evaluación-->
                        <vs-button color="danger" icon-pack="feather" icon="icon-refresh-cw" @click="confirmResetearEvaluacion(ObjectResetSelected = arrayDetalleCalificacion[0])">Resetear evaluación</vs-button>
                    </div>
                </div>
                <vx-card v-else>
                    <p class="evc-vacio">No se encontró datos del estudiante</p>
                </vx-card>
            </div>
        </vs-popup>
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
        // índice de las pestañas de Vuexy <-> nombre de pestaña que usa el resto del componente
        tabIdx: {
            get() { return ['evaluaciones', 'calificaciones', 'estudiantes'].indexOf(this.tab) },
            set(i) { this.tab = ['evaluaciones', 'calificaciones', 'estudiantes'][i] || 'evaluaciones' },
        },
        tabEditIdx: {
            get() { return this.tabEdit === 'preguntas' ? 1 : 0 },
            set(i) { this.tabEdit = i === 1 ? 'preguntas' : 'datos' },
        },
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
    beforeDestroy() {
        // vs-popup se mueve al body: se quita para que no quede abierto al navegar
        this.$children.forEach(c => { if (c.$options.name === 'VsPopup' && c.$el && c.$el.parentNode) c.$el.parentNode.removeChild(c.$el) })
    },
    watch: {
        // al cerrar la ventana de la evaluación (también con la X) se sale de la vista del banco
        popupEditEval(v) {
            if (!v && this.popupSelecPreg) this.popupSelecPreg = false
        },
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
        // Confirmación con el diálogo de Vuexy ($vs.dialog)
        pedirConfirmacion(c) {
            this.$vs.dialog({
                type: 'confirm',
                color: c.peligro ? 'danger' : 'primary',
                title: c.titulo,
                text: c.texto,
                acceptText: c.aceptarTexto || 'Aceptar',
                cancelText: c.cancelarTexto || 'Cancelar',
                accept: () => { if (c.aceptar) c.aceptar() },
                cancel: () => { if (c.cancelar) c.cancelar() },
            })
        },
        openConfirmEliminar(item) {
            let me = this;
            me.evalElimin = item
            me.pedirConfirmacion({
                titulo: 'Eliminar evaluación',
                texto: '¿Seguro que quieres eliminar esta evaluación? Esta acción no se puede deshacer.',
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
            me.$vs.dialog({
                type: 'confirm',
                color: 'danger',
                title: 'Quitar pregunta',
                text: '¿Seguro que quieres quitar esta pregunta de la evaluación?',
                acceptText: 'Quitar',
                cancelText: 'Cancelar',
                accept: () => me.confirmarQuitarPregunta(index, id)
            })
        },
        confirmarQuitarPregunta(index, id) {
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
/* Ventanas (vs-popup viajan al body, por eso van sin scoped): solo ancho y apilado */
.evc-popup.con-vs-popup .vs-popup { width: 820px; max-width: calc(100% - 30px); }
.evc-popup-lista.con-vs-popup .vs-popup { width: 960px; }
.evc-popup-medio.con-vs-popup .vs-popup { width: 600px; }
.evc-popup-chico.con-vs-popup .vs-popup { width: 460px; }
.evc-popup-crear.con-vs-popup .vs-popup { width: 680px; }
/* las que se abren encima de otra ventana, y las confirmaciones encima de todas */
.evc-popup-alto.con-vs-popup { z-index: 53100; }
.con-vs-dialog { z-index: 54000; }
/* para que la lista del selector no quede recortada en la ventana pequeña */
.evc-popup-chico.con-vs-popup .vs-popup--content { overflow: visible; }
.evc-popup .vs__dropdown-menu { z-index: 9999; max-height: 280px; }
/* marcas de campo obligatorio vacío (los componentes de Vuexy no traen borde de error fijo) */
.v-select.evc-select-error .vs__dropdown-toggle { border-color: rgba(var(--vs-danger), 1); }
.evc-error-campo.flatpickr-input, .evc-error-campo .vs-textarea { border-color: rgba(var(--vs-danger), 1) !important; }
</style>

<style scoped>
/* Solo acomodo: tarjetas, botones, chips, campos, pestañas, tablas, alertas y ventanas son de Vuexy */
.evc-espacio { flex: 1; }
.evc-admin-cab { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 14px; margin-bottom: 16px; }
.evc-admin-titulo { margin: 0; font-size: 1.2rem; font-weight: 600; }
.evc-tabs { margin-bottom: 16px; }

/* Barra de herramientas */
.evc-barra { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 12px; margin-bottom: 16px; }
.evc-buscar { width: 280px; max-width: 100%; }
.evc-asig { font-size: 0.85rem; opacity: 0.8; }
.evc-resumen { display: flex; flex-wrap: wrap; gap: 6px; }
.evc-vacio { margin: 0; padding: 12px 0; text-align: center; font-size: 0.875rem; line-height: 1.6; opacity: 0.7; }

/* Tarjetas de evaluaciones */
.evc-grid { display: grid; grid-template-columns: 1fr; gap: 14px; margin: 0; padding: 0; list-style: none; }
.evc-li { display: flex; }
.evc-card { width: 100%; margin-bottom: 0; }
.evc-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
.evc-card-titulo { margin: 0 0 4px; font-size: 1.02rem; font-weight: 600; line-height: 1.3; word-break: break-word; }
.evc-card-asig { margin: 0 0 8px; font-size: 0.78rem; font-weight: 600; color: rgba(var(--vs-primary), 1); }
.evc-card-desc { margin: 0 0 10px; font-size: 0.875rem; line-height: 1.45; opacity: 0.8; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; word-break: break-word; }
.evc-meta { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px 12px; margin: 0 0 10px; padding: 10px 12px; background: rgba(var(--vs-primary), 0.06); border-radius: 8px; }
.evc-meta-item { display: flex; flex-direction: column; min-width: 0; }
.evc-meta dt { font-size: 0.68rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.6; }
.evc-meta dd { margin: 0; font-size: 0.85rem; font-weight: 500; }
.evc-card-nota { display: flex; align-items: center; gap: 6px; margin: 0 0 6px; font-size: 0.8rem; opacity: 0.75; }
.evc-codigo { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-bottom: 6px; font-size: 0.82rem; }
.evc-card-acciones { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 12px; padding-top: 12px; border-top: 1px solid rgba(0, 0, 0, 0.08); }
.evc-card-acciones >>> .vs-button-filled, .evc-card-acciones >>> .vs-button-border { padding-left: 14px; padding-right: 14px; }
.evc-card-acciones >>> .evc-btn-fin { margin-left: auto; }
.evc-paginas { margin-top: 18px; }

/* Calificaciones */
.evc-estudiante { min-width: 200px; font-weight: 500; }
.evc-nota-celda { display: inline-flex; align-items: center; gap: 10px; white-space: nowrap; }
.evc-nota-cero { opacity: 0.5; }

/* Contenido de las ventanas */
.evc-pop { display: flex; flex-direction: column; gap: 14px; text-align: left; }
.evc-pop > .evc-tabs { margin-bottom: 0; }
.evc-barra-btns { display: flex; flex-wrap: wrap; gap: 8px; margin-left: auto; }
.evc-form { display: flex; flex-direction: column; gap: 16px; }
.evc-fila { display: grid; grid-template-columns: 1fr; gap: 14px 16px; }
.evc-campo { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.evc-campo-completo { grid-column: 1 / -1; }
.evc-label { font-size: 0.8rem; font-weight: 600; opacity: 0.8; }
/* etiqueta de selects y fechas: igual que la de los vs-input para que el formulario sea parejo */
.evc-campo > .evc-label { font-size: 0.85rem; font-weight: 400; opacity: 0.7; padding-left: 5px; }
.evc-num { width: 96px; }
.evc-opciones { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 16px 40px; padding: 14px 18px; border: 1px solid rgba(0, 0, 0, 0.1); border-radius: 8px; }
.evc-opcion { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
.evc-radios { display: flex; gap: 20px; }
.evc-codigo-grande { font-size: 1.05rem; letter-spacing: 0.06em; color: rgba(var(--vs-success), 1); }
.evc-acciones { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px; }
.evc-totales { display: flex; flex-direction: column; gap: 8px; }
.evc-total { display: flex; align-items: center; justify-content: space-between; font-size: 0.875rem; font-weight: 600; }
.evc-grupos { min-width: 0; }
.evc-lista-preg { display: flex; flex-direction: column; gap: 12px; margin: 0; padding: 0; list-style: none; }
.evc-filtros { display: grid; grid-template-columns: 1fr; gap: 12px; padding: 14px; border: 1px solid rgba(0, 0, 0, 0.1); border-radius: 8px; }
.evc-det-nombre { margin: 0 0 6px; font-size: 1.05rem; font-weight: 600; }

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
    .evc-buscar { width: 100%; }
}
</style>
