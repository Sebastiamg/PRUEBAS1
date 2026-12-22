<template>
  <div>
    <!------ELEGIR TIPO PREGUNTA--------->
    <!-- Crear / editar pregunta: ocupa el lugar del listado -->
    <section v-if="popupTipoPreg" class="pq-inline" aria-labelledby="pq-titulo">
      <button v-if="!modoEvaluacion" type="button" class="pq-volver" @click="popupTipoPreg = false">
        <feather-icon icon="ArrowLeftIcon" svgClasses="w-4 h-4" /> {{ modoEvaluacion ? 'Volver a la evaluación' : 'Volver al listado' }}
      </button>
      <p v-if="modoEvaluacion" class="pq-aviso" :class="{ 'pq-aviso-ok': agregadaEval }">
        <template v-if="agregadaEval"><feather-icon icon="CheckIcon" svgClasses="w-4 h-4" /> Pregunta agregada al <b>Grupo {{ grupoEval }}</b> de la evaluación.</template>
        <template v-else>Al terminar de guardar, esta pregunta se agregará al <b>Grupo {{ grupoEval }}</b> de la evaluación.</template>
      </p>
      <div class="pq-cab pq-cab-inline">
        <h3 id="pq-titulo" class="pq-titulo">{{ titPregTipo || 'Crear pregunta' }}</h3>
        <p v-if="txtPregTipo" class="pq-sub">{{ txtPregTipo }}</p>
      </div>
      <div class="pq-cuerpo pq-cuerpo-inline">
        <div>
          <!-- Tipo de pregunta -->
          <div v-if="editarActivo === false && (usuario.id_group === 1 || usuario.id_group === 5 || usuario.id_group === 6)" class="pq-tipos" role="group" aria-label="Tipo de pregunta">
            <button v-for="t in tiposCrear" :key="t.id" type="button" class="pq-tipo" :class="{ 'pq-tipo-activo': pregTipo === t.id }" :aria-pressed="String(pregTipo === t.id)" @click="elegirTipo(t)">{{ t.nombre }}</button>
            <button v-if="usuario.id_group === 1 || usuario.id_group === 5 || asignaturaSelected.id > 619" type="button" class="pq-tipo pq-tipo-tema" @click="irTemas">+ Crear {{ tema_ambito }}</button>
          </div>
          <vs-tabs alignment="fixed" v-model="activeTab">
              <vs-tab label="Pregunta">
                <div class="vx-row mb-5 mt-4">
                  <!------------SELEC TEMA PREGUNTA-------------------->
                  <div class="vx-col sm:w-1/2 w-full">
                    Asignatura
                    <v-select :options="asignaturas" :reduce="asignaturas => asignaturas" label="label"
                      placeholder="--Seleccione--" class="mb-2" v-model="asignaturaSelected"
                      @input="filtrarPreguntas()" />
                  </div>
                  <div class="vx-col sm:w-1/2 w-full">
                    Unidad
                    <v-select :options="unidades" :reduce="unidades => unidades" label="label"
                      placeholder="--Seleccione--" class="mb-2" v-model="unidadSelected" @input="filtrarPreguntas()" />
                  </div>
                  <div class="vx-col w-full">
                    {{ tema_ambito }}
                    <vx-input-group class="mb-2">
                      <v-select :options="temas" :reduce="temas => temas" label="label" placeholder="Seleccionar tema"
                        clearable v-model="pregunta.tema" @input="verpreguntasxtema()" />
                      <template slot="append">
                        <div class="append-text btn-addon">
                          <vs-button color="primary"
                            v-if="usuario.id_group === 1 || usuario.id_group === 5 || asignaturaSelected.id > 619"
                            @click="$router.push('/temas')">Crear {{ tema_ambito }}</vs-button>
                        </div>
                      </template>
                    </vx-input-group>
                  </div>
                  <!------------FIN SELEC TEMA PREGUNTA-------------------->

                </div>
                <div class="vx-row mb-5">
                  <div class="vx-col w-full">
                    <div class="upload-area-pregunta"
                      style="border: 2px dashed #a8b3cf; border-radius: 12px; padding: 20px; background: linear-gradient(135deg, #f8f9fb 0%, #eef1f5 100%); transition: all 0.3s ease; cursor: pointer;"
                      align="center">
                      <input type="file" name="file1" id="file1" class="inputfile" style="display: none;"
                        v-on:change="mostrarImg(1, 1)">
                      <label for="file1"
                        style="cursor: pointer; color: #6b7280; width: 100%; font-size: 12px; display: flex; flex-direction: column; align-items: center; gap: 8px;"
                        class="font-bold">
                        <i class="fa-solid fa-upload" style="font-size: 24px; color: #a8b3cf;"></i>
                        <span>Click aquí para subir imagen de la pregunta</span>
                        <div style="font-size: 10px; color: #666;">
                          <strong>Solo formatos PNG, JPG - Máximo 1MB</strong>
                        </div>
                      </label>
                      <div
                        v-if="src_imagen_pregunta === '' || src_imagen_pregunta === null || src_imagen_pregunta === 'null'">
                      </div>
                      <div v-else>
                        <img id="img1" class="img-responsive mb-2" v-bind:src="src_imagen_pregunta"
                          style="border-radius: 5px;">
                        <!--button para quitar-->
                        <vs-button @click="quitarImagen()" class="mt-5" color="danger" icon-pack="feather"
                          icon="icon-x">Quitar</vs-button>
                      </div>
                    </div>
                    <!--<div align="center">
                        <vs-button color="danger" type="line" icon-pack="feather" icon="icon-trash" size="small" @click="src_imagen_pregunta = ''"></vs-button>
                    </div>-->
                  </div>
                  <div class="vx-col w-full mt-4">
                    <MathLiveEditor 
                      class="mb-4" 
                      label="Nombre Pregunta" 
                      v-model="pregunta.descripcion" 
                      height="120px"
                      :preview="true"
                      :hideInternalButtons="true"
                    />
                  </div>
                  <div class="vx-col sm:w-full w-full">
                    <ul class="leftx">
                      <li>
                        <vs-radio v-model="pregunta.estado" vs-name="radios1estado" vs-value="1">Activo</vs-radio>
                      </li>
                      <li>
                        <vs-radio v-model="pregunta.estado" vs-name="radios1estado" vs-value="0">Desactivado</vs-radio>
                      </li>
                    </ul>
                  </div>
                  <div class="vx-col sm:w-1/2 w-full">
                    <vs-input disabled v-if="usuario.institucion_idInstitucion != 66" type="number" class="mb-4 w-full"
                      label="Puntaje" placeholder="Puntaje" v-model="pregunta.puntaje_pregunta" />
                    <vs-input v-else disabled type="number" class="mb-4 w-full" label="Puntaje" placeholder="Puntaje"
                      v-model="pregunta.puntaje_pregunta" />
                  </div>
                  <div class="vx-col sm:w-1/2 w-full mb-2" align="right">
                    <div v-if="editarActivo === true">
                      <vs-button class="w-full mt-6" @click="editarPregunta" type="filled">Editar pregunta</vs-button>
                    </div>

                    <div v-else>
                      <vs-button class="w-full mt-6" v-if="guardadoActivo === false" color="success" type="filled"
                        @click="agregar()">Guardar pregunta</vs-button>
                    </div>
                  </div>
                </div>
              </vs-tab>
              <!-------INICIO TAB OPCIONES PREG TIPO 1, 5----->
              <vs-tab label="Opciones" v-if="pregTipo === 1 || pregTipo === 5">
                <div class="vx-col w-full mb-2" style="padding: 10px;">
                  <vs-divider position="left" color="success">Crear opciones</vs-divider>
                  <div class="vx-row mb-2" id="editar">
                    <div class="vx-col w-full mb-1">
                      <div class="upload-area-opcion"
                        style="border: 2px dashed #a8b3cf; border-radius: 12px; padding: 20px; background: linear-gradient(135deg, #f8f9fb 0%, #eef1f5 100%); transition: all 0.3s ease; cursor: pointer;"
                        align="center">
                        <input type="file" name="file2" id="file2" class="inputfile" style="display: none;"
                          v-on:change="mostrarImg(2, 2)">
                        <label for="file2"
                          style="cursor: pointer; color: #6b7280; width: 100%; font-size: 12px; display: flex; flex-direction: column; align-items: center; gap: 8px;"
                          class="font-bold">
                          <i class="fa-solid fa-upload" style="font-size: 24px; color: #a8b3cf;"></i>
                          <span>Click aquí para subir imagen</span>
                          <div style="font-size: 10px; color: #666;">
                            <strong>Solo formatos PNG, JPG - Máximo 1MB</strong>
                          </div>
                        </label>
                        <div
                          v-if="!src_imagen_opcion || src_imagen_opcion === '' || src_imagen_opcion === 'null' || src_imagen_opcion === 'undefined' || src_imagen_opcion.trim() === ''">
                        </div>
                        <img id="img2" style="border-radius: 5px;" class="img-responsive mb-2"
                          v-bind:src="src_imagen_opcion"
                          v-else>
                      </div>

                      <MathLiveEditor 
                        ref="opcionEditor"
                        :key="opcionEditorKey"
                        class="mt-2" 
                        label="Nombre Opción" 
                        v-model="opcion.opcion" 
                        height="100px"
                        :preview="true"
                        :hideInternalButtons="true"
                      />
                      <!--<div align="center">
                          <vs-button color="danger" type="line" icon-pack="feather" icon="icon-trash" size="small" @click="src_imagen_opcion = ''"></vs-button>
                      </div>-->

                      <!-- Input antiguo comentado - ahora se usa MathLiveEditor arriba -->
                      <!-- <vs-textarea class="mt-2" label="Nombre Opción" v-model="opcion.opcion" height="60px" /> -->
                    </div>

                    <div class="vx-row w-full" v-if="pregTipo === 1 || pregTipo === 5">

                      <div class="vx-col sm:w-1/2 w-full" align="center">
                        <vs-switch style="width: 100px;" color="success" class="mt-3 mb-5" v-model="opcion.tipo">
                          <span slot="on">Correcta</span>
                          <span slot="off">Incorrecta</span>
                        </vs-switch>
                      </div>
                      <div class="vx-col sm:w-1/2 w-full mb-1" align="center">
                        <vs-button v-if="editarOpcionActiva === false" color="success" type="flat" icon-pack="feather"
                          icon="icon-plus" @click="cargarOpcion()">Agregar</vs-button>

                        <div v-else class="vx-row">
                          <div class="vx-col w-1/2">
                            <vs-button color="success" class="w-full" type="flat" icon-pack="feather"
                              icon="icon-check" @click="confirmEditarOpcion(opcion)">Guardar</vs-button>
                          </div>
                          <div class="vx-col w-1/2">
                            <vs-button color="danger" class="w-full" type="border" icon-pack="feather"
                              icon="icon-x" @click="cancelarEdicionOpcion()">Cancelar</vs-button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div class="vx-col w-full">
                  <vs-divider position="center" color="primary">Opciones agregadas</vs-divider>

                  <div class="vx-row mb-3" :key="indexitem" v-for="(item, indexitem) in opciones">

                    <div class="vx-col sm:w-1/5 w-full" align="center">
                      <img v-if="item.img_opcion && item.img_opcion.trim() !== '' && item.img_opcion !== 'null' && item.img_opcion !== 'undefined'" style="border-radius: 5px;"
                        v-bind:src="$data_url + 'archivos/img/img_preguntas/' + item.img_opcion" width="100%">
                      <vs-button v-if="item.img_opcion && item.img_opcion.trim() !== '' && item.img_opcion !== 'null' && item.img_opcion !== 'undefined'" @click="quitarImagenOpcion(item)" class="mt-2" color="danger"
                        icon-pack="feather" icon="icon-x" size="small">Quitar imagen</vs-button>
                    </div>
                    <div class="vx-col sm:w-4/5 w-full">
                      <!-- Mostrar opción con fórmulas renderizadas -->
                      <div class="opcion-display" v-html="renderLatex(item.opcion)" style="padding: 10px; border: 1px solid #e0e0e0; border-radius: 5px; min-height: 40px; background: #f9f9f9;"></div>

                      <div class="vx-row" align="center">
                        <div class="vx-col sm:w-1/3 w-full">
                          <vs-switch style="width: 100px;" disabled="true" color="success" class="mt-3 mb-5"
                            v-model="item.tipo">
                            <span slot="on">Correcta</span>
                            <span slot="off">Incorrecta</span>
                          </vs-switch>
                        </div>
                        <div class="vx-col sm:w-1/3 w-full">
                          <vs-button color="primary" type="line" icon-pack="feather" icon="icon-edit-1" size="small"
                            @click="src_imagen_opcion = ''; editarOpcionActiva = true; editarOpcion(item)">Editar</vs-button>
                        </div>
                        <div class="vx-col sm:w-1/3 w-full">
                          <vs-button color="danger" type="line" icon-pack="feather" icon="icon-trash" size="small"
                            @click="quitarOpcion(item)">Eliminar</vs-button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </vs-tab>
              <!-------FIN TAB OPCIONES PREG TIPO 1, 5----->
              <!-------INICIO TAB OPCIONES PREG TIPO 3, 4----->
              <vs-tab label="Respuesta" v-if="pregTipo === 3 || pregTipo === 4">
                <div v-if="pregTipo === 3" class="mt-6">

                  <div v-if="opciones.length > 0">
                    <div class="mb-3" :key="indexitem" v-for="(item, indexitem) in opciones">
                      <label class="radio-option-card">
                        <input 
                          type="radio" 
                          :value="item.opcion" 
                          v-model="opcion.opcion"
                          name="respuesta_vf"
                        />
                        <span class="radio-label">{{ item.opcion }}</span>
                      </label>
                    </div>
                  </div>
                  <div v-else>
                    <div class="mb-4 mt-6">
                      <label class="radio-option-card">
                        <input 
                          type="radio" 
                          value="Verdadero" 
                          v-model="opcion.opcion"
                          name="respuesta_vf"
                        />
                        <span class="radio-label">Verdadero</span>
                      </label>
                    </div>

                    <div class="mb-4">
                      <label class="radio-option-card">
                        <input 
                          type="radio" 
                          value="Falso" 
                          v-model="opcion.opcion"
                          name="respuesta_vf"
                        />
                        <span class="radio-label">Falso</span>
                      </label>
                    </div>
                  </div>
                </div>

                <div v-if="pregTipo === 4" class="mt-6">
                  <div v-if="opciones.length > 0">
                    <div class="mb-3" :key="indexitem" v-for="(item, indexitem) in opciones">
                      <label class="radio-option-card">
                        <input 
                          type="radio" 
                          :value="item.opcion" 
                          v-model="opcion.opcion"
                          name="respuesta_sino"
                        />
                        <span class="radio-label">{{ item.opcion }}</span>
                      </label>
                    </div>
                  </div>
                  <div v-else>
                    <div class="mb-4 mt-6">
                      <label class="radio-option-card">
                        <input 
                          type="radio" 
                          value="Si" 
                          v-model="opcion.opcion"
                          name="respuesta_sino"
                        />
                        <span class="radio-label">Si</span>
                      </label>
                    </div>

                    <div class="mb-4">
                      <label class="radio-option-card">
                        <input 
                          type="radio" 
                          value="No" 
                          v-model="opcion.opcion"
                          name="respuesta_sino"
                        />
                        <span class="radio-label">No</span>
                      </label>
                    </div>
                  </div>
                </div>

                <div class="vx-col w-full mt-6" align="right">
                  <vs-button v-if="editarActivo === true" color="primary" type="filled" icon-pack="feather"
                    icon="icon-edit-1" @click="editarOpcionesDico()">Editar</vs-button>

                  <vs-button v-else color="success" type="filled" @click="cargarOpcionesDico()">Guardar</vs-button>
                </div>
              </vs-tab>
              <!-------FIN TAB OPCIONES PREG TIPO 3, 4----->
              <!-------INICIO TAB OPCIONES PREG CERRADA-------->
              <vs-tab label="Palabras Clave" v-if="pregTipo === 2">
                <div class="vx-row mt-6">
                  <div class="vx-col w-full">
                    <vs-alert :active.sync="active1" closable icon-pack="feather" close-icon="icon-x" class="mb-3">
                      Ejemplo: Forma correcta: <span style="color: green;">24, mayo, 1822</span> - Forma Incorrecta:
                      <span style="color: red;">24 de mayo, 1822 </span>
                    </vs-alert>

                    <div style="color: #1A76FA;" class="mb-4 w-full">Evite usar caracteres especiales como: punto,
                      signos de expresión
                      etc...</div>

                    <vs-textarea class="mb-3" label="Palabras clave de la respuesta"
                      placeholder="Escriba las palabras clave de la respuesta separadas por una coma (,)."
                      v-model="palabras_clave" height="70px" />
                  </div>
                </div>

                <div class="vx-row w-full">
                  <div class="vx-col sm:w-1/2 w-full">
                    <vs-input type="number" class="mb-2 w-full" label="Cantidad de coincidencias"
                      v-model="pregunta.cant_coincidencias" />
                  </div>
                  <div class="vx-col sm:w-1/2 w-full mt-5">
                    <vs-button class="w-full" v-if="editarActivo === true" @click="editarPalabrasclave"
                      type="filled">Editar</vs-button>

                    <vs-button class="w-full" v-else @click="cargarOpcionAbierta" color="success"
                      type="filled">Guardar</vs-button>
                  </div>
                </div>

              </vs-tab>
              <!------FIN TAB OPCION TIPO PREG ABIERTA----->
              <!-------INICIO TAB PREG ABIERTA-------->
              <vs-tab label="Información" v-if="pregTipo === 6">
                <div class="mt-6" align="center">
                  <h4 class="mt-6">Esta pregunta no puede tener respuestas. Debe ser calificada manualmente por el
                    docente.</h4>
                </div>
              </vs-tab>
              <!------FIN TAB OPCION TIPO PREG ABIERTA----->
            </vs-tabs>
        </div>
      </div>
    </section>
    <!-- Confirmación -->
    <div v-if="confirmacion" class="pq-fondo pq-fondo-alto">
      <div class="pq-modal pq-modal-confirma" role="alertdialog" aria-modal="true" aria-labelledby="pq-confirma-titulo">
        <div class="pq-cab"><h3 id="pq-confirma-titulo" class="pq-titulo">{{ confirmacion.titulo }}</h3></div>
        <div class="pq-cuerpo">
          <p class="pq-confirma-texto">{{ confirmacion.texto }}</p>
          <div class="pq-acciones">
            <button type="button" class="pq-btn pq-btn-sec" @click="resolverConfirmacion(false)">Cancelar</button>
            <button type="button" class="pq-btn" :class="confirmacion.peligro ? 'pq-btn-peligro' : 'pq-btn-pri'" @click="resolverConfirmacion(true)">{{ confirmacion.aceptarTexto || 'Aceptar' }}</button>
          </div>
        </div>
      </div>
    </div>
    <!------FIN ELEGIR TIPO PREGUNTA--------->
    <!--LISTADO DE Pregunta-->
    <vx-card v-if="!modoEvaluacion" v-show="!popupTipoPreg">
      <!-- Barra superior -->
      <div class="banco-barra">
        <div>
          <h5 class="banco-titulo">Banco de preguntas</h5>
          <small class="banco-sub">Elija asignatura, unidad y tema para ver y crear preguntas.</small>
        </div>
        <vs-button color="dark" :disabled="!pregunta.tema || !pregunta.tema.id" @click="abrirCrearPregunta()">Crear
          pregunta</vs-button>
      </div>

      <!-- Filtros -->
      <div class="banco-panel">
        <div class="banco-grid" v-if="usuario.id_group == 1">
          <div class="banco-campo">
            <label class="banco-label">Serie</label>
            <v-select :options="arraySeries" :reduce="arraySeries => arraySeries.id_serie" label="nombre_serie"
              placeholder="--Seleccione una serie--" v-model="seriesSelected" @input="filtrarPorSerie()" />
          </div>
          <div class="banco-campo">
            <label class="banco-label">Área</label>
            <v-select :options="arrayAreas" :reduce="arrayAreas => arrayAreas.idarea" label="nombrearea"
              placeholder="--Seleccione un área--" v-model="areasSelected" @input="filtrarPorArea()" />
          </div>
          <div class="banco-campo banco-campo-accion">
            <vs-button color="warning" type="border" icon-pack="feather" icon="icon-x"
              @click="limpiarFiltros()">Limpiar filtros</vs-button>
          </div>
        </div>
        <vs-divider v-if="usuario.id_group == 1" class="banco-divisor" />

        <div class="banco-grid">
          <div class="banco-campo">
            <label class="banco-label">Asignatura</label>
            <v-select :options="asignaturas" :reduce="asignaturas => asignaturas" label="label"
              placeholder="--Seleccione--" v-model="asignaturaSelected" @input="filtrarPreguntas()"
              :disabled="usuario.id_group != 1" />
          </div>
          <div class="banco-campo">
            <label class="banco-label">Unidad</label>
            <v-select :options="unidades" :reduce="unidades => unidades" label="label" placeholder="--Seleccione--"
              v-model="unidadSelected" @input="filtrarPreguntas()" />
          </div>
          <div class="banco-campo">
            <div class="banco-label-fila">
              <label class="banco-label">{{ tema_ambito }}</label>
              <a href="#" class="banco-enlace" @click.prevent="$router.push('/temas')"
                v-if="usuario.id_group === 1 || usuario.id_group === 5 || asignaturaSelected.id > 619">+ Crear
                {{ tema_ambito }}</a>
            </div>
            <v-select :options="temas" :reduce="temas => temas" label="label" placeholder="Seleccionar tema" clearable
              v-model="pregunta.tema" @input="verpreguntasxtema()" />
          </div>
          <div class="banco-campo">
            <label class="banco-label">Banco</label>
            <v-select :options="bancos" :reduce="bancos => bancos" label="label" placeholder="--Seleccione--"
              v-model="bancoSelected" @input="verpreguntasxtema()" />
          </div>
          <div class="banco-campo">
            <label class="banco-label">Tipo de pregunta</label>
            <v-select :options="tipos" :reduce="tipos => tipos" label="label" placeholder="--Todos--"
              v-model="tipoSelected" @input="filtrarTipos()" />
          </div>
        </div>
      </div>

      <!-- Contenido específico según el estado de preguntas -->
      <div v-if="preguntas.items === undefined" class="banco-vacio">
        Seleccione un {{ tema_ambito.toLowerCase() }} para ver sus preguntas.
      </div>
      <div v-else>
        <vs-table stripe v-model="pregSelected" pagination max-items="25" search :data="preguntas.items">
          <template slot="header">
            <small>Cantidad: {{ preguntas.items.length }}</small>
          </template>

          <template slot="thead">
            <vs-th sort-key="pregunta">#</vs-th>
            <vs-th sort-key="pregunta">Pregunta</vs-th>
            <vs-th sort-key="id_tipo_pregunta">Tipo</vs-th>
            <vs-th>Acciones</vs-th>
          </template>

          <template slot-scope="{data}">
            <vs-tr :data="tr" :key="indextr" v-for="(tr, indextr) in data">
              <vs-td>
                <p>{{ tr.id }}</p>
                <b>Editor:</b>
                <p>{{ tr.editor }} </p>
                <b>Fecha creación:</b>
                <p>{{ tr.created_at }}</p>
                <b>Fechas modificación:</b>
                <p>{{ tr.updated_at }}</p>
                <p><span class="badge-estado badge-activo" v-if="tr.estado == '1'">Activo</span></p>
                <p><span class="badge-estado badge-inactivo" v-if="tr.estado == '0'">Desactivado</span></p>
              </vs-td>
              <vs-td :data="data[indextr].descripcion">
                <div v-html="renderLatex(data[indextr].descripcion)"></div>
                <img
                  v-if="data[indextr].img_pregunta != '' && data[indextr].img_pregunta != 'null' && data[indextr].img_pregunta != null"
                  v-bind:src="$data_url + 'archivos/img/img_preguntas/' + data[indextr].img_pregunta"
                  class="img-responsive" width="100px" style="border-radius: 5px;">
                <vs-divider>Opciones</vs-divider>
                <div class="mb-5" :key="indexitem" v-for="(item, indexitem) in data[indextr].opciones">
                  <div style="width: 100%; font-size: 12px; color: #0DCD88;" v-if="item.tipo === 1">Respuesta
                    correcta<br>
                  </div>
                  <div style="width: 100%; font-size: 12px; color: #FD5858;" v-else>Respuesta incorrecta<br></div>
                  <div style="width: 100%" v-html="renderLatex(item.opcion)"></div>
                  <div style="width: 100%"><img
                      v-if="item.img_opcion && item.img_opcion.trim() !== '' && item.img_opcion !== 'null' && item.img_opcion !== 'undefined'"
                      v-bind:src="$data_url + 'archivos/img/img_preguntas/' + item.img_opcion" class="img-responsive"
                      style="border-radius: 5px;" width="100px"></div>
                </div>
                <div v-if="data[indextr].opciones.length == 0">
                  <p class="text-center text-danger">No hay opciones para esta pregunta</p>
                </div>
              </vs-td>

              <vs-td :data="data[indextr].nombre_tipo">
                {{ data[indextr].nombre_tipo }}
              </vs-td>

              <vs-td :data="data[indextr].id" align="center">
                <vs-button
                  v-if="usuario.idusuario === data[indextr].idusuario || usuario.id_group === 1 || usuario.id_group === 5"
                  @click="src_imagen_opcion = ''; src_imagen_pregunta = ''; pregunta.puntaje = 1; popupTipoPreg = true; editarFormulario(data[indextr]);"
                  size="small" style="padding: 7px; width: 80px; font-size: 12px;" color="primary" type="filled"
                  class="m-1">editar</vs-button>

                <vs-button v-if="userRoot" @click="datosEliminar = tr; confirmarEliminarPreg()" size="small"
                  style="padding: 7px; width: 80px; font-size: 12px;" color="danger" type="filled"
                  class="m-1">eliminar</vs-button>

                <vs-button v-if="usuario.id_group === 6" @click="cargarPreguntaEval(data[indextr])" size="small"
                  style="padding: 7px; width: 150px; font-size: 12px;" color="success" type="filled" class="m-1">cargar
                  a evaluación</vs-button>
              </vs-td>

            </vs-tr>
          </template>
        </vs-table>
      </div>
    </vx-card>
  </div>
</template>
<script>
import flatPickr from 'vue-flatpickr-component';
import 'flatpickr/dist/flatpickr.css';
import Vue from 'vue'
import axios from 'axios'
import vSelect from 'vue-select'
import moment from 'moment'
import $ from 'jquery'
import MathLiveEditor from '@/components/MathLiveEditor.vue'
import { renderLatex } from '@/utils/renderLatex'
import PreguntaTarjeta from './PreguntaTarjeta.vue'
import 'mathlive/mathlive-static.css'
import 'mathlive/mathlive-fonts.css'
import 'katex/dist/katex.min.css'
import {
  mapState
} from "vuex";
var img_preg_old = '', img_opcion_old = '';
export default {
  props: {
    // Crear una pregunta para una evaluación: sin listado, directo al formulario
    modoEvaluacion: { type: Boolean, default: false },
  },
  data() {
    return {
      asignaturas: [],
      asignaturasOriginal: [], // Array temporal para guardar las asignaturas originales
      asignatura: { id: '', label: '' },
      preguntas: [],
      pregunta: { descripcion: '', tema: { id: '', label: '' }, respuesta: '', opcion1: '', opcion2: '', opcion3: '', img_pregunta: '', img_respuesta: '', img_opcion1: '', img_opcion2: '', img_opcion3: '', puntaje_pregunta: '', estado: 1 },
      temas: [],
      tema: { id: '', label: '', id_asignatura: '', unidad: '' },
      temaSelected: { id: '', label: '' },
      opcion: { id_opcion_pregunta: '', id_pregunta: '', opcion: '', img_opcion: '', tipo: '' },
      opciones: [],
      editarActivo: false,
      popupAddPreg: false,
      popupEditPreg: false,
      popupTipoPreg: false,
      popupAddPregVarOp: false,
      pregSelected: [],
      pregTipo: 1,
      activeTab: 0, // Controla el tab activo (0 = Pregunta, 1 = Opciones/Respuesta/etc)
      confirmacion: null,
      agregadaEval: false,
      agregandoEval: false,
      grupoEval: '',
      busquedaLista: '',
      paginaLista: 1,
      tiposCrear: [
        { id: 5, nombre: 'Selección simple', puntaje: 1 },
        { id: 1, nombre: 'Opción múltiple', puntaje: 1 },
        { id: 3, nombre: 'Verdadero/Falso', puntaje: 0.5 },
        { id: 2, nombre: 'Pregunta cerrada', puntaje: 2 },
        { id: 6, nombre: 'Pregunta abierta', puntaje: 2 },
      ],
      titPregTipo: '',
      txtPregTipo: '',
      active1: true,
      tipo_opcion: '',
      cargarOpcionActivo: false,
      guardadoActivo: false,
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

      id_preguntaActiva: '',
      editarOpcionActiva: false,
      opcionEditorKey: 0, // Key para forzar re-renderizado del MathLiveEditor
      src_imagen_pregunta: '',
      src_imagen_opcion: '',
      palabras_clave: '',
      id_opcion_tipo234: '',
      urlOrigen: '',
      url: '',
      id_pregunta_creada: null,
      opcionselecradio: '',
      asignaturaSelected: '',
      unidadSelected: '',
      unidades: [
        { id: "1", label: "Unidad 1", }, { id: "2", label: "Unidad 2", }, { id: "3", label: "Unidad 3", }, { id: "4", label: "Unidad 4", }, { id: "5", label: "Unidad 5", }, { id: "6", label: "Unidad 6", }, { id: "7", label: "Unidad 7", }, { id: "8", label: "Unidad 8", }
      ],
      tipoSelected: '',
      tipos: [
        { id: "1", label: "Opción múltiple", }, { id: "2", label: "Respuesta cerrada", }, { id: "3", label: "Verdadero/Falso", }, { id: "5", label: "Selección simple" }, { id: "6", label: "Respuesta abierta" }
      ],
      datosEliminar: [],
      idPregEliminar: '',
      bancoSelected: { id: '3', label: 'Ambas' },
      bancos: [
        { id: '1', label: 'Preguntas de Prolipa' },
        { id: '2', label: 'Solo mis preguntas' },
        { id: '3', label: 'Ambas' },
      ],
      tema_ambito: 'Tema',
      arrayQuestions: [],
      srcPreguntaAQuitar: '',
      arraySeries: [],
      arrayAreas: [],
      seriesSelected: '',
      areasSelected: '',
    }
  },
  components: {
    'v-select': vSelect,
    flatPickr,
    MathLiveEditor,
    PreguntaTarjeta
  },
  created() {
    let me = this;
    me.$vs.loading()
    me.usuario = JSON.parse(localStorage.getItem('usuario'));
    me.docente = me.usuario.idusuario
    me.url = location.pathname.split('/');
    var urlBack = window.location.href
    var urlV = urlBack.split('/')
    me.urlOrigen = urlV[0] + '/' + urlV[1] + '/' + urlV[2] + '/temas'
    if (me.url[2] === undefined) {
      this.$http.get(this.$server_url + 'asignaturasDoc/0').then(res => {
        me.asignaturas = res.data;
        me.asignaturasOriginal = [...res.data]; // Guardar copia del array original
        me.$vs.loading.close()
      })
    } else {
      this.$http.get(this.$server_url + 'asignaturasDoc/' + me.docente).then(res => {
        me.asignaturas = res.data;
        me.asignaturasOriginal = [...res.data]; // Guardar copia del array original
        me.$vs.loading.close()
      })
    }

    me.asignaturaSelected = { id: localStorage.idasignatura, label: localStorage.nombreasignatura }
  },
  mounted() {
    let me = this
    me.cargarDatosIniciales()
    if (me.modoEvaluacion) {
      me.grupoEval = localStorage.grupo_desde_eval || ''
      me.pregTipo = 1
      me.limpiar()
      me.popupTipoPreg = true
    }
  },
  computed: {
    ...mapState(['userRoot']),
    listaTodas() {
      return this.preguntas && this.preguntas.items ? this.preguntas.items : []
    },
    listaFiltrada() {
      const norm = (t) => String(t || '').replace(/<[^>]*>/g, ' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      const q = norm(this.busquedaLista).trim()
      if (!q) return this.listaTodas
      return this.listaTodas.filter(p => norm(p.id + ' ' + p.descripcion + ' ' + p.nombre_tema + ' ' + p.nombre_tipo).indexOf(q) >= 0)
    },
    totalPaginasLista() {
      return Math.max(1, Math.ceil(this.listaFiltrada.length / 10))
    },
    listaVisible() {
      const i = (this.paginaLista - 1) * 10
      return this.listaFiltrada.slice(i, i + 10)
    },
  },
  watch: {
    preguntas() { this.paginaLista = 1 },
    busquedaLista() { this.paginaLista = 1 },
    // Resetear el tab activo cuando se cierra el popup
    popupTipoPreg(newVal) {
      if (!newVal && this.modoEvaluacion) this.$emit('cerrar')
      // El formulario ocupa el lugar del listado: se vuelve al inicio de la vista
      this.$nextTick(() => {
        const c = this.$el && this.$el.closest ? this.$el.closest('.evc-modal-cuerpo') : null
        if (c) c.scrollTop = 0
        else window.scrollTo(0, 0)
      })
      if (!newVal) {
        // Cuando el popup se cierra, resetear al primer tab (Pregunta)
        this.activeTab = 0;
      }
    },
    // Limpiar el campo de opción cuando se cambia al tab de opciones
    activeTab(newVal) {
      if (newVal === 1) {
        // Si cambia al tab de Opciones/Respuesta (índice 1)
        
        // Para preguntas tipo 3 (V/F) o tipo 4 (Si/No), asignar la opción correcta
        if ((this.pregTipo === 3 || this.pregTipo === 4) && this.opciones.length > 0 && this.editarActivo) {
          // Buscar la opción correcta
          const opcionCorrecta = this.opciones.find(opt => opt.tipo == 1);
          if (opcionCorrecta) {
            // Usar múltiples $nextTick y setTimeout para asegurar renderizado completo
            this.$nextTick(() => {
              setTimeout(() => {
                this.opcion.opcion = opcionCorrecta.opcion;
                console.log('Tab Respuesta activado - Opción seleccionada:', opcionCorrecta.opcion);
                
                // Forzar actualización del DOM
                this.$forceUpdate();
              }, 200);
            });
          }
        } else if (this.pregTipo === 1 || this.pregTipo === 5) {
          // Para opciones múltiples, limpiar el campo
          this.opcion.opcion = '';
          this.src_imagen_opcion = '';
          this.editarOpcionActiva = false;
          // Incrementar la key para forzar re-renderizado del MathLiveEditor
          this.opcionEditorKey++;
        }
      }
    }
  },
  methods: {
    onResize() {
      if (window.innerWidth < 769)
        this.isMobile = true;
      else
        this.isMobile = false;
    },
    renderLatex,
    async f_series() {
      let me = this;
      try {
        const res = await this.$http.get(this.$server_url + 'series');
        this.arraySeries = res.data.filter(p => p.id_serie != '19' && p.ser_estado == '1'); // Excluir serie 19
        return res.data;
      } catch (error) {
        console.error('Error cargando series:', error);
        throw error;
      }
    },
    async f_areas() {
      let me = this;
      try {
        const res = await this.$http.get(this.$server_url + 'areas');
          me.arrayAreas = res.data.area.filter(a => a.estado == '1' && !a.nombrearea.includes('Combo'));
        return res.data;
      } catch (error) {
        console.error('Error cargandas:', error);
        throw error;
      }
    },
    // Método para filtrar asignaturas por serie
    filtrarPorSerie() {
      let me = this;
      // Guardar en localStorage cuando se selecciona una serie
      if (me.seriesSelected && me.seriesSelected !== '') {
        localStorage.setItem('setBancoPreguntaSerie', me.seriesSelected);
      } else {
        localStorage.removeItem('setBancoPreguntaSerie');
      }
      me.aplicarFiltrosCombinados();
    },
    // Método para filtrar asignaturas por área
    filtrarPorArea() {
      let me = this;
      // Guardar en localStorage cuando se selecciona un área
      if (me.areasSelected && me.areasSelected !== '') {
        localStorage.setItem('setBancoPreguntaArea', me.areasSelected);
      } else {
        localStorage.removeItem('setBancoPreguntaArea');
      }
      me.aplicarFiltrosCombinados();
    },
    // Método para aplicar filtros combinados (serie Y/O área)
    aplicarFiltrosCombinados() {
      let me = this;
      let asignaturasFiltradas = [...me.asignaturasOriginal];

      // Aplicar filtro por serie si está seleccionada
      if (me.seriesSelected && me.seriesSelected !== '') {
        asignaturasFiltradas = asignaturasFiltradas.filter(asignatura =>
          asignatura.id_serie == me.seriesSelected
        );
      }

      // Aplicar filtro por área si está seleccionada (combinado con serie si ambos están seleccionados)
      if (me.areasSelected && me.areasSelected !== '') {
        asignaturasFiltradas = asignaturasFiltradas.filter(asignatura =>
          asignatura.area_idarea == me.areasSelected
        );
      }

      // Si no hay filtros seleccionados, mostrar todas las asignaturas originales
      if ((!me.seriesSelected || me.seriesSelected === '') && (!me.areasSelected || me.areasSelected === '')) {
        asignaturasFiltradas = [...me.asignaturasOriginal];
      }

      // Aplicar el filtro
      me.asignaturas = asignaturasFiltradas;

      // Limpiar selección de asignatura actual
      me.asignaturaSelected = '';
      me.filtrarPreguntas();
    },
    // Método para limpiar solo los filtros de serie y área
    abrirCrearPregunta() {
      this.popupTipoPreg = true;
      this.id_preguntaActiva = '';
      this.editarOpcionActiva = false;
      this.editarActivo = false;
      this.pregTipo = 1;
      this.limpiar();
    },
    limpiarFiltros() {
      let me = this;
      // Limpiar las selecciones de filtros
      me.seriesSelected = '';
      me.areasSelected = '';
      // Limpiar localStorage
      localStorage.removeItem('setBancoPreguntaSerie');
      localStorage.removeItem('setBancoPreguntaArea');
      // Restaurar el array original de asignaturas
      me.asignaturas = [...me.asignaturasOriginal];
      // NO limpiar la asignatura seleccionada - mantener la selección actual
      // Actualizar vista de preguntas
      me.filtrarPreguntas();
    },
    // Método para cargar datos iniciales y luego filtros desde localStorage
    async cargarDatosIniciales() {
      let me = this;

      try {
        // Cargar series y áreas en paralelo
        await Promise.all([
          me.f_series(),
          me.f_areas()
        ]);

        // Esperar un poco más para asegurar que los datos estén completamente cargados
        setTimeout(() => {
          me.cargarFiltrosDesdeLocalStorage();
        }, 300);

      } catch (error) {
        console.error('Error cargando datos iniciales:', error);
      }
    },

    // Método para cargar filtros desde localStorage al inicializar
    cargarFiltrosDesdeLocalStorage() {
      let me = this;

      // Verificar si existe serie guardada en localStorage
      const serieGuardada = localStorage.getItem('setBancoPreguntaSerie');
      if (serieGuardada && serieGuardada !== '' && me.arraySeries.length > 0) {
        // Convertir a entero para comparación correcta
        const serieId = parseInt(serieGuardada);
        // Buscar el objeto completo de la serie en el array
        const serieEncontrada = me.arraySeries.find(serie => serie.id_serie === serieId);
        if (serieEncontrada) {
          me.seriesSelected = serieId; // Asignar el ID como entero para que funcione el v-select
        }
      }

      // Verificar si existe área guardada en localStorage
      const areaGuardada = localStorage.getItem('setBancoPreguntaArea');
      if (areaGuardada && areaGuardada !== '' && me.arrayAreas.length > 0) {
        // Convertir a entero para comparación correcta
        const areaId = parseInt(areaGuardada);
        // Buscar el objeto completo del área en el array
        const areaEncontrada = me.arrayAreas.find(area => area.idarea === areaId);
        if (areaEncontrada) {
          me.areasSelected = areaId; // Asignar el ID como entero para que funcione el v-select
        }
      }

      // Si hay filtros guardados, aplicarlos
      if ((serieGuardada && me.arraySeries.length > 0) || (areaGuardada && me.arrayAreas.length > 0)) {
        me.aplicarFiltrosCombinados();
      }
    },
    limpiar() {
      this.agregadaEval = false;
      this.agregandoEval = false;
      this.guardadoActivo = false;
      this.opciones = [];
      this.pregunta.descripcion = '';
      this.pregunta.puntaje_pregunta = '';
      //this.pregunta.tema = '';
      this.pregunta.opcion = '';
      this.opcion.opcion = '';
      this.opcion.tipo = '';
      this.src_imagen_pregunta = '';
      this.srcPreguntaAQuitar = '';
      this.src_imagen_opcion = '';
      this.editarActivo = false;
      this.palabras_clave = '';
      this.id_preguntaActiva = '';
      this.editarOpcionActiva = false;
      this.pregunta.cant_coincidencias = '';
      this.pregunta.puntaje_pregunta = 1;
      this.pregunta.estado = 1;
      switch (this.pregTipo) {
        case 1:
          this.titPregTipo = 'Crear pregunta de opción múltiple.';
          this.txtPregTipo = 'Esta pregunta puede tener una o varias opciones correctas. Las opciones pueden contener: solo texto, solo imágenes o ambas.';
          break;
        case 2:
          this.titPregTipo = 'Crear pregunta cerrada';
          this.txtPregTipo = 'Esta pregunta debe ser respondida de forma escrita. La respuesta correcta debe contener palabras clave para poder comparar con la respuesta del estudiante.';
          break;
        case 3:
          this.titPregTipo = 'Crear pregunta de Verdadero o Falso';
          this.txtPregTipo = 'Esta pregunta debe tener dos opciones, una correcta y otra incorrecta.';
          break;
        case 4:
          this.titPregTipo = 'Crear pregunta de tipo dicotómica (Si o No)';
          this.txtPregTipo = 'Esta pregunta debe tener dos opciones, una correcta y otra incorrecta.';
          break;
        case 5:
          this.titPregTipo = 'Crear pregunta de selección simple';
          this.txtPregTipo = 'Esta pregunta puede tener solo una opción correcta. Las opciones pueden contener: solo texto, solo imágenes o ambas.';
          break;
        default:
          this.titPregTipo = 'Crear pregunta abierta';
          this.txtPregTipo = 'Esta pregunta no tiene una respuesta. Es una pregunta de opinión que se deberá calificar manualmente.';
          break;
      }
    },
    addTypeQuestion() {
      switch (this.pregTipo) {
        case 1:
          this.titPregTipo = 'Crear pregunta de opción múltiple.';
          this.txtPregTipo = 'Esta pregunta puede tener una o varias opciones correctas. Las opciones pueden contener: solo texto, solo imágenes o ambas.';
          break;
        case 2:
          this.titPregTipo = 'Crear pregunta cerrada';
          this.txtPregTipo = 'Esta pregunta debe ser respondida de forma escrita. La respuesta correcta debe contener palabras clave para poder comparar con la respuesta del estudiante.';
          break;
        case 3:
          this.titPregTipo = 'Crear pregunta de Verdadero o Falso';
          this.txtPregTipo = 'Esta pregunta debe tener dos opciones, una correcta y otra incorrecta.';
          break;
        case 4:
          this.titPregTipo = 'Crear pregunta de tipo dicotómica (Si o No)';
          this.txtPregTipo = 'Esta pregunta debe tener dos opciones, una correcta y otra incorrecta.';
          break;
        case 5:
          this.titPregTipo = 'Crear pregunta de selección simple';
          this.txtPregTipo = 'Esta pregunta puede tener solo una opción correcta. Las opciones pueden contener: solo texto, solo imágenes o ambas.';
          break;
        default:
          this.titPregTipo = 'Crear pregunta abierta';
          this.txtPregTipo = 'Esta pregunta no tiene una respuesta. Es una pregunta de opinión que se deberá calificar manualmente.';
          break;
      }
    },
    agregar() {
      let me = this;
      if (me.pregunta.descripcion.trim() === '' || me.pregunta.tema === '' || me.pregunta.tema === undefined || me.pregunta.tema === null || this.pregunta.puntaje_pregunta === '' || me.pregunta.puntaje_pregunta === undefined) {
        me.$vs.notify({
          text: 'Debe completar todos los campos antes de guardar',
          color: 'warning',
          iconPack: 'feather',
          icon: 'icon-check'
        })
        return;
      }

      if (me.pregunta.tema.id === '') {
        me.$vs.notify({
          text: 'Seleccione un ' + me.tema_ambito + ' antes de guardar',
          color: 'warning',
          iconPack: 'feather',
          icon: 'icon-check'
        })
        return;
      }

      me.$vs.loading()
      let fileImgPreg
      fileImgPreg = document.getElementById("file1").files[0];
      me.pregunta.file1 = fileImgPreg;

      const formData = new FormData();
      formData.append('descripcion', me.pregunta.descripcion);
      formData.append('tema', me.pregunta.tema.id);
      formData.append('img_pregunta', fileImgPreg);
      formData.append('id_tipo_pregunta', me.pregTipo);
      formData.append('puntaje_pregunta', me.pregunta.puntaje_pregunta);
      formData.append('idusuario', me.usuario.idusuario);
      formData.append('estado', me.pregunta.estado);
      formData.append('grupo_user', me.usuario.id_group);
      axios.post(this.$data_url + 'api/pregunta', formData)
        .then(res => {
          me.guardadoActivo = true;
          me.id_preguntaActiva = res.data.id;
          if (me.pregTipo === 6) me.agregarAEvaluacion()
          me.filtrarTipos()
          me.$vs.notify({
            text: 'Pregunta creada exitosamente',
            color: 'success',
            iconPack: 'feather',
            icon: 'icon-check'
          })
        })
        .catch(function (error) {
          console.log(error + ': error al crear pregunta');
        })


    },
    cargarOpcion() {
      let me = this;
      if (me.id_preguntaActiva === '') {
        me.$vs.notify({
          text: 'Debe crear una pregunta antes de cargar las opciones.',
          color: 'warning',
          iconPack: 'feather',
          icon: 'icon-check'
        })
      } else {
        me.$vs.loading()

        const formData = new FormData();

        let fileImgPreg = document.getElementById("file2").files[0];
        let tipo = 0;
        if (me.opcion.tipo === true) {
          tipo = 1;
        }
        formData.append('opcion', me.opcion.opcion);
        formData.append('id_pregunta', me.id_preguntaActiva);
        formData.append('img_opcion', fileImgPreg);
        formData.append('tipo', tipo);
        formData.append('cant_coincidencias', 0);

        axios.post(this.$data_url + 'api/cargarOpcion', formData)
          .then(res => {
            me.opciones = res.data;
            me.msgExito('cargada');
            
            // Esperar 2 segundos antes de limpiar para que el usuario vea el resultado
            setTimeout(() => {
              me.opcion.opcion = '';
              me.opcion.tipo = '';
              me.src_imagen_opcion = '';
              document.getElementById("file2").value = '';
              me.opcionEditorKey++; // Forzar re-renderizado del editor
              // Resetear el editor después de que se re-renderice
              me.$nextTick(() => {
                if (me.$refs.opcionEditor) {
                  me.$refs.opcionEditor.resetEditor();
                }
              });
            }, 2000); // 2 segundos de delay
          })
          .catch(function (error) {
            console.log(error);
          })
      }
    },
    cargarOpcionAbierta() {
      let me = this;
      if (me.pregunta.cant_coincidencias === '' || me.pregunta.cant_coincidencias === undefined || me.pregunta.cant_coincidencias < 0) {
        me.$vs.notify({
          text: 'Ingrese la cantidad de coincidencias de palabras clave.',
          color: 'warning',
          iconPack: 'feather',
          icon: 'icon-check'
        })
        return
      }

      if (me.id_preguntaActiva === '') {
        me.$vs.notify({
          text: 'Debe crear una pregunta antes de cargar las opciones.',
          color: 'warning',
          iconPack: 'feather',
          icon: 'icon-check'
        })
      } else {
        me.$vs.loading()
        let tipo = 1;
        let palabrasV = me.palabras_clave.replace(/ /gi, '')
        const formData = new FormData();
        formData.append('opcion', palabrasV);
        formData.append('id_pregunta', me.id_preguntaActiva);
        formData.append('img_opcion', null);
        formData.append('tipo', tipo);
        formData.append('cant_coincidencias', parseInt(me.pregunta.cant_coincidencias));
        this.$http.post(this.$server_url + 'cargarOpcion', formData)
          .then(res => {
            me.opciones = res.data;
            me.opcion.opcion = '';
            me.opcion.tipo = '';
            me.src_imagen_opcion = '';
            me.msgExito('guardada');
          })
          .catch(function (error) {
            console.log(error);
          })
      }
    },
    cargarOpcionesDico() {
      let me = this;
      if (me.id_preguntaActiva === '') {
        me.$vs.notify({
          text: 'Debe crear una pregunta antes de cargar las opciones.',
          color: 'warning',
          iconPack: 'feather',
          icon: 'icon-check'
        })
      } else {
        me.$vs.loading()
        const formData = new FormData();
        formData.append('opcion', me.opcion.opcion);
        formData.append('id_pregunta', me.id_preguntaActiva);
        formData.append('img_opcion', null);
        formData.append('tipo', 1);
        formData.append('cant_coincidencias', 0);
        this.$http.post(this.$server_url + 'cargarOpcionDico', formData)
          .then(res => {
            me.opcion.opcion = '';
            me.opcion.tipo = '';
            me.src_imagen_opcion = '';
            me.msgExito('guardada');
          })
          .catch(function (error) {
            console.log(error);
          })
      }
    },
    confirmEditarOpcion(item) {
      let me = this;
      me.editarOpcionActiva = false;

      let fileImgOpcion;
      fileImgOpcion = document.getElementById("file2").files[0];

      if (fileImgOpcion === undefined) {
        fileImgOpcion = item.img_opcion;
      }

      let tipo = 0;
      if (me.opcion.tipo === true || me.opcion.tipo === 1) {
        tipo = 1;
      }

      const formData = new FormData();
      formData.append('opcion', me.opcion.opcion);
      formData.append('tipo', tipo);
      formData.append('img_opcion', fileImgOpcion);
      formData.append('img_opcion_old', img_opcion_old);
      formData.append('id_opcion_pregunta', item.id_opcion_pregunta);
      formData.append('id_pregunta', item.id_pregunta);
      formData.append('cant_coincidencias', 0);
      axios.post(this.$data_url + 'api/editarOpcion', formData).
        then(res => {
          me.opciones = res.data;
          me.msgExito('cargada');
          
          // Esperar 2 segundos antes de limpiar para que el usuario vea el resultado
          setTimeout(() => {
            me.editarOpcionActiva = false;
            me.opcion.opcion = '';
            me.opcion.tipo = '';
            me.opcion.id_opcion_pregunta = '';
            me.opcion.id_pregunta = '';
            me.src_imagen_opcion = '';
            document.getElementById("file2").value = '';
            me.opcionEditorKey++; // Forzar re-renderizado del editor
            // Resetear el editor después de que se re-renderice
            me.$nextTick(() => {
              if (me.$refs.opcionEditor) {
                me.$refs.opcionEditor.resetEditor();
              }
            });
          }, 2000); // 2 segundos de delay
        })
        .catch(function (error) {
          console.log(error);
        })
    },
    cancelarEdicionOpcion() {
      let me = this;
      me.editarOpcionActiva = false;
      me.opcion.opcion = '';
      me.opcion.tipo = '';
      me.opcion.id_opcion_pregunta = '';
      me.opcion.id_pregunta = '';
      me.src_imagen_opcion = '';
      document.getElementById("file2").value = '';
      me.opcionEditorKey++; // Forzar re-renderizado del editor
      // Resetear el editor después de que se re-renderice
      me.$nextTick(() => {
        if (me.$refs.opcionEditor) {
          me.$refs.opcionEditor.resetEditor();
        }
      });
    },
    editarOpcion(item) {
      let me = this;
      location.href = '#editar'
      me.opcion.opcion = '';
      document.getElementById("file2").value = '';

      me.opcion.opcion = item.opcion;
      me.opcion.tipo = item.tipo;
      me.opcion.id_opcion_pregunta = item.id_opcion_pregunta;
      me.opcion.id_pregunta = item.id_pregunta;

      img_opcion_old = item.img_opcion;
      // Solo mostrar imagen si existe y no es vacía o null
      if (item.img_opcion && item.img_opcion != '' && item.img_opcion != 'null') {
        me.src_imagen_opcion = this.$data_url + 'archivos/img/img_preguntas/' + item.img_opcion;
      } else {
        me.src_imagen_opcion = '';
      }
    },
    editarOpcionesDico() {
      let me = this;
      me.$vs.loading()
      const formData = new FormData();
      formData.append('opcion', me.opcion.opcion);
      formData.append('id_pregunta', me.id_preguntaActiva);
      formData.append('img_opcion', null);
      formData.append('tipo', 1);
      formData.append('id_opcion', 1);
      formData.append('cant_coincidencias', 0);

      this.$http.post(this.$server_url + 'cargarOpcionDico', formData)
        .then(res => {
          me.msgExito('editada');
        })
        .catch(function (error) {
          console.log(error);
        })
    },
    confirmarEliminarPreg() {
      this.pedirConfirmacion({
        titulo: 'Eliminar pregunta',
        texto: '¿Está seguro de eliminar esta pregunta? Esta acción no se puede deshacer.',
        aceptarTexto: 'Sí, eliminar',
        peligro: true,
        aceptar: () => this.eliminarPregunta(),
      })
    },
    eliminarPregunta() {
      let me = this;
      axios.get(this.$data_url + 'api/eliminarPregunta?id=' + me.datosEliminar.id)
        .then(res => {
          // this.$http.get(this.$server_url+`eliminarPregunta/`+me.datosEliminar.id).then(() => {
          if (res.data.status == 0) {
            me.$vs.notify({
              text: res.data.message,
              color: 'warning',
              iconPack: 'feather',
              icon: 'icon-check',
              time: 4000
            })
            return;
          }
          me.filtrarTipos();

          /*this.$http.get(this.$server_url+'preguntasDocente/'+me.usuario.idusuario).then(res => {
              me.preguntas = res.data;
              me.$vs.loading.close()
          })
          .catch(function (error) {
              console.log(error + ': error al eliminar pregunta');
          })*/
        })
        .catch(function (error) {
          alert(error + 'NO SE PUEDE ELIMINAR ESTA PREGUNTA, YA QUE SE ESTÁ UTILIZANDO EN UNA EVALUACIÓN.');
        })
    },
    quitarOpcion(item) {
      let me = this;
      me.$vs.loading()
      this.$http.get(this.$server_url + 'quitarOpcion/' + item.id_opcion_pregunta)
        .then(res => {
          me.removeItemFromArr(me.opciones, item)
          me.$vs.loading.close()
        })
        .catch(function (error) {
          console.log(error);
        })
    },
    editarFormulario(item) {
      let me = this;
      me.limpiar();
      me.pregTipo = item.id_tipo_pregunta;
      me.addTypeQuestion();
      me.id_preguntaActiva = item.id;
      me.temaSelected = { id: item.id_tema, label: item.nombre_tema };
      me.pregunta.descripcion = item.descripcion;
      me.pregunta.tema = { id: item.id_tema, label: item.nombre_tema };
      me.pregunta.id = item.id;
      me.pregunta.img_pregunta = item.img_pregunta;
      me.pregunta.puntaje_pregunta = item.puntaje_pregunta;
      me.pregunta.estado = item.estado
      img_preg_old = item.img_pregunta;
      me.srcPreguntaAQuitar = item.img_pregunta;
      // Solo mostrar imagen si existe y no es null
      if (item.img_pregunta != '' && item.img_pregunta != null && item.img_pregunta != 'null') { 
        me.src_imagen_pregunta = this.$data_url + 'archivos/img/img_preguntas/' + item.img_pregunta; 
      } else {
        me.src_imagen_pregunta = '';
      }
      me.editarActivo = true;
      ///mostrar opciones
      this.$http.get(this.$server_url + 'verOpciones/' + item.id)
        .then(res => {
          if (res.data.length > 0) {
            me.opciones = res.data;
            me.palabras_clave = res.data[0].opcion;
            me.id_opcion_tipo234 = res.data[0].id_opcion_pregunta;
            me.pregunta.cant_coincidencias = res.data[0].cant_coincidencias;
            
            // Para preguntas tipo 3 (Verdadero/Falso) y tipo 4 (Si/No), NO asignar aquí
            // La asignación se hará cuando el usuario cambie al tab "Respuesta"
            // Esto se maneja en el watcher de activeTab
            if (item.id_tipo_pregunta !== 3 && item.id_tipo_pregunta !== 4) {
              me.opcion.opcion = res.data[0].opcion;
            }
          }
        })
        .catch(function (error) {
          console.log(error);
        })
    },
    quitarImagen() {
      let me = this;
      me.src_imagen_pregunta = '';
      document.getElementById("file1").value = ''
      img_preg_old = '';
    },
    editarPregunta() {
      let me = this;
      if (me.pregunta.estado == "" || me.pregunta.estado == null || me.pregunta.estado == undefined) {
        me.$vs.notify({
          text: 'Debe seleccionar un estado para la pregunta',
          color: 'warning',
          iconPack: 'feather',
          icon: 'icon-check'
        })
        return;
      }
      if (me.pregunta.descripcion.trim() === '' || me.pregunta.tema === '' || me.pregunta.tema === undefined || me.pregunta.tema === null || me.pregunta.puntaje_pregunta === '' || me.pregunta.puntaje_pregunta === undefined) {
        me.$vs.notify({
          text: 'Debe completar todos los campos antes de guardar',
          color: 'warning',
          iconPack: 'feather',
          icon: 'icon-check'
        })
        return;
      }

      me.$vs.loading()
      let fileImgPreg;
      const formData = new FormData();
      fileImgPreg = document.getElementById("file1").files[0];
      if (fileImgPreg === undefined) {
        // fileImgPreg = me.pregunta.img_pregunta;
        formData.append('img_pregunta', "");
      } else {
        formData.append('img_pregunta', fileImgPreg);
      }
      formData.append('descripcion', me.pregunta.descripcion);
      formData.append('tema', me.pregunta.tema.id);
      // formData.append('img_pregunta', fileImgPreg);
      formData.append('img_pregunta_old', img_preg_old);
      formData.append('id', me.pregunta.id);
      formData.append('puntaje_pregunta', me.pregunta.puntaje_pregunta);
      formData.append('idusuario', me.usuario.idusuario);
      formData.append('estado', me.pregunta.estado);
      formData.append('srcPreguntaAQuitar', me.srcPreguntaAQuitar);
      axios.post(this.$data_url + 'api/pregunta', formData).then(res => {
        document.getElementById("file1").value = ''
        me.msgExito('editada');
        me.srcPreguntaAQuitar = '';
      })
        .catch(function (error) {
          console.log(error);
        })
    },
    mostrarImg(file, img) {
      let me = this;

      var archivo = document.getElementById("file" + file).files[0];

      // Validar si se seleccionó un archivo
      if (!archivo) {
        return;
      }

      // Validar tipo de archivo (solo PNG y JPG)
      const tiposPermitidos = ['image/png', 'image/jpg', 'image/jpeg'];
      if (!tiposPermitidos.includes(archivo.type)) {
        me.$vs.notify({
          text: 'Solo se permiten archivos PNG y JPG',
          color: 'danger',
          iconPack: 'feather',
          icon: 'icon-x'
        });
        // Limpiar el input y la imagen mostrada
        document.getElementById("file" + file).value = '';
        me.limpiarImagenError(file);
        return;
      }

      // Validar tamaño del archivo (máximo 1MB = 1048576 bytes)
      const maxSize = 1048576; // 1MB en bytes
      if (archivo.size > maxSize) {
        me.$vs.notify({
          text: 'La imagen no puede superar 1MB de tamaño',
          color: 'danger',
          iconPack: 'feather',
          icon: 'icon-x'
        });
        // Limpiar el input y la imagen mostrada
        document.getElementById("file" + file).value = '';
        me.limpiarImagenError(file);
        return;
      }

      // Si pasa todas las validaciones, mostrar la imagen
      var reader = new FileReader();
      if (me) {
        reader.readAsDataURL(archivo);
        reader.onloadend = function () {
          // Verificar si el elemento img existe antes de asignar src
          const imgElement = document.getElementById("img" + img);
          if (imgElement) {
            imgElement.src = reader.result;
            imgElement.style.display = 'block';
          }

          // Asignar la imagen según el tipo
          if (file === 1) {
            me.src_imagen_pregunta = reader.result;
          } else if (file === 2) {
            me.src_imagen_opcion = reader.result;
          }

          // Notificación de éxito
          me.$vs.notify({
            text: 'Imagen cargada correctamente',
            color: 'success',
            iconPack: 'feather',
            icon: 'icon-check'
          });
        }
      }
    },
    // Método para limpiar imagen cuando hay errores de validación
    limpiarImagenError(file) {
      let me = this;
      if (file === 1) {
        // Limpiar imagen de pregunta
        me.src_imagen_pregunta = '';
        const imgElement = document.getElementById("img1");
        if (imgElement) {
          imgElement.src = '';
          imgElement.style.display = 'none';
        }
      } else if (file === 2) {
        // Limpiar imagen de opción
        me.src_imagen_opcion = '';
        const imgElement = document.getElementById("img2");
        if (imgElement) {
          imgElement.src = '';
          imgElement.style.display = 'none';
        }
      }
    },
    // Método para quitar imagen de una opción específica
    quitarImagenOpcion(item) {
      let me = this;
      me.pedirConfirmacion({
        titulo: 'Quitar imagen',
        texto: '¿Está seguro de quitar la imagen de esta opción?',
        aceptarTexto: 'Sí, quitar',
        peligro: true,
        aceptar: () => {
          item.img_opcion = '';
          me.$vs.notify({
            text: 'Imagen eliminada correctamente',
            color: 'success',
            iconPack: 'feather',
            icon: 'icon-check'
          });
        },
      });
    },
    removeItemFromArr(arr, item) {
      const i = arr.indexOf(item)
      arr.splice(i, 1)
    },
    editarPalabrasclave() {
      let me = this;
      if (me.pregunta.cant_coincidencias === '' || me.pregunta.cant_coincidencias === undefined || me.pregunta.cant_coincidencias < 0) {
        me.$vs.notify({
          text: 'Ingrese la cantidad de coincidencias de palabras clave.',
          color: 'warning',
          iconPack: 'feather',
          icon: 'icon-check'
        })
        return
      }
      var cantCoin = parseInt(me.pregunta.cant_coincidencias)
      if (me.id_opcion_tipo234 != '') {
        me.$vs.loading()
        let palabrasV = me.palabras_clave.replace(/ /gi, '')
        const formData = new FormData();
        formData.append('opcion', palabrasV);
        formData.append('tipo', 1);
        formData.append('img_opcion', '');
        formData.append('img_opcion_old', '');
        formData.append('id_opcion_pregunta', me.id_opcion_tipo234);
        formData.append('id_pregunta', me.pregunta.id);
        formData.append('cant_coincidencias', cantCoin);

        this.$http.post(this.$server_url + 'editarOpcion', formData).
          then(res => {
            me.opciones = res.data;
            me.editarOpcionActiva = false;
            me.opcion.opcion = '';
            me.opcion.tipo = '';
            me.src_imagen_opcion = '';
            me.msgExito('editada');
          })
          .catch(function (error) {
            console.log(error);
          })
      } else {
        me.cargarOpcionAbierta()
      }
    },
    // En modo evaluación, la pregunta se agrega al grupo cuando ya tiene sus opciones (o es abierta)
    agregarAEvaluacion() {
      if (!this.modoEvaluacion || this.agregadaEval || this.agregandoEval || !this.id_preguntaActiva) return
      this.agregandoEval = true
      this.cargarPreguntaEval({ id: this.id_preguntaActiva })
    },
    msgExito(tipo_msg) {
      let me = this;
      me.agregarAEvaluacion()
      me.preguntas = []
      var tipobanco;
      if (me.bancoSelected === null || me.bancoSelected === '') {
        tipobanco = 'todos'
      } else {
        if (me.bancoSelected.id === '3') {
          tipobanco = 'todos'
        }
        if (me.bancoSelected.id === '1') {
          tipobanco = 'prolipa'
        }

        if (me.bancoSelected.id === '2') {
          tipobanco = 'docente'
        }
      }
      me.tipoSelected = '';
      const formData = new FormData();
      formData.append('id', me.pregunta.tema.id);
      formData.append('tipobanco', tipobanco);
      formData.append('usuario', me.usuario.idusuario);
      formData.append('id_group', me.usuario.id_group)
      formData.append('institucion_id', me.usuario.institucion_idInstitucion)
      var url = ""
      if (me.usuario.id_group == 6) {
        url = 'preguntas_x_tema_Docente'
      } else {
        url = 'preguntasxtema'
      }
      this.$http.post(this.$server_url + url, formData).then(res => {
        let datos = res.data
        if (datos.items) {
          if (datos.items.length > 0) {
            if (me.usuario.id_group == 6) {
              me.preguntas = { items: datos.items.filter(item => item.estado == 1) };
            }
            else { me.preguntas = res.data; }
          }
        }
        me.editarActivo = false;
        if (tipo_msg != 'cargada') {
          me.popupTipoPreg = false;
        }
        me.$vs.loading.close()
        me.$vs.notify({
          text: 'Pregunta ' + tipo_msg + ' exitosamente',
          color: 'success',
          iconPack: 'feather',
          icon: 'icon-check'
        })
      })
        .catch(function (error) {
          console.log(error);
        })

    },
    verpreguntasxtema() {
      let me = this;
      me.preguntas = []
      me.arrayQuestions = []
      if (me.pregunta.tema.id === undefined || me.pregunta.tema.id === null || me.pregunta.tema.id === '' || me.pregunta.tema === '') {
        return;
      }

      var tipobanco;
      if (me.bancoSelected === null || me.bancoSelected === '') {
        tipobanco = 'todos'
      } else {
        if (me.bancoSelected.id === '3') {
          tipobanco = 'todos'
        }
        if (me.bancoSelected.id === '1') {
          tipobanco = 'prolipa'
        }

        if (me.bancoSelected.id === '2') {
          tipobanco = 'docente'
        }
      }
      me.$vs.loading()
      me.tipoSelected = '';
      const formData = new FormData();
      formData.append('id', me.pregunta.tema.id);
      formData.append('tipobanco', tipobanco);
      formData.append('usuario', me.usuario.idusuario);
      formData.append('id_group', me.usuario.id_group)
      formData.append('institucion_id', me.usuario.institucion_idInstitucion)
      var url = ""
      if (me.usuario.id_group == 6) {
        url = 'preguntas_x_tema_Docente'
      } else {
        url = 'preguntasxtema'
      }
      this.$http.post(this.$server_url + url, formData)
        // this.$http.post(this.$server_url+'preguntasxtema', formData)
        .then(res => {
          me.$vs.loading.close()
          let datos = res.data
          me.arrayQuestions = datos
          if (datos.items) {
            if (datos.items.length > 0) {
              if (me.usuario.id_group == 6) {
                me.preguntas = { items: datos.items.filter(item => item.estado == 1) };
              }
              else { me.preguntas = res.data; }
            }
          }
        })
        .catch(function (error) {
          me.$vs.loading.close()
          console.log(error);
          me.$vs.notify({
            text: 'Hubo problemas con preguntas para este tema',
            color: 'warning',
            iconPack: 'feather',
            icon: 'icon-check'
          })
        })
    },
    abrirCrear() {
      this.popupTipoPreg = true
      this.id_preguntaActiva = ''
      this.editarOpcionActiva = false
      this.editarActivo = false
      this.pregTipo = 1
      this.limpiar()
    },
    abrirEditar(item) {
      this.src_imagen_opcion = ''
      this.src_imagen_pregunta = ''
      this.pregunta.puntaje = 1
      this.popupTipoPreg = true
      this.editarFormulario(item)
    },
    pedirConfirmacion(c) {
      this.confirmacion = c
    },
    resolverConfirmacion(ok) {
      const c = this.confirmacion
      this.confirmacion = null
      if (c && ok && c.aceptar) c.aceptar()
    },
    elegirTipo(t) {
      this.pregTipo = t.id
      this.limpiar()
      this.pregunta.puntaje_pregunta = t.puntaje
    },
    irTemas() {
      let me = this;
      me.popupTipoPreg = false;
      window.location.href = me.urlOrigen;
    },
    filtrarPreguntas() {
      let me = this;
      me.preguntas = []
      me.preguntas.id = ''

      // Limpiar temas cuando cambia la asignatura
      me.temas = []
      me.pregunta.tema = { id: '', label: '' }

      if (me.asignaturaSelected.id === undefined) {
        me.$vs.notify({
          text: 'Seleccione una asignatura antes de filtrar por Unidades',
          color: 'warning',
          iconPack: 'feather',
          icon: 'icon-check'
        })
        return;
      }

      if (me.asignaturaSelected.id === 113 || me.asignaturaSelected.id === 114 || me.asignaturaSelected.id === 115) {
        me.tema_ambito = 'Ámbito'
      } else {
        me.tema_ambito = 'Tema'
      }

      if (me.unidadSelected.id === undefined) {
        return;
      }
      me.$vs.loading()
      const formData = new FormData();
      formData.append('asignatura', me.asignaturaSelected.id);
      formData.append('unidad', me.unidadSelected.id);

      this.$http.post(this.$server_url + 'temasignunidad', formData).then(res => {
        let datos = res.data
        if (me.usuario.id_group == 6) {
          me.temas = datos.filter(p => p.tipo_tema == 0);
          me.temas = me.temas.filter(p => !p.nombre_tema.startsWith("0."));
        }
        else { me.temas = datos }
        me.$vs.loading.close()
      })
        .catch(function (error) {
          console.log(error);
        })

    },
    filtrarTipos() {
      let me = this;
      if (me.pregunta.tema.id === '') {
        return;
      }
      if (me.tipoSelected === null || me.tipoSelected === undefined || me.tipoSelected === '' || me.tipoSelected === 'null') {
        me.verpreguntasxtema()
      } else {
        me.preguntas = []
        me.preguntas = { items: me.arrayQuestions.items.filter(item => item.id_tipo_pregunta == me.tipoSelected.id) };
        // var tipobanco;
        // if( me.bancoSelected===null || me.bancoSelected==='' ){
        //     tipobanco ='todos'
        // }else{
        //     if( me.bancoSelected.id==='3'){
        //         tipobanco = 'todos'
        //     }
        //     if(me.bancoSelected.id==='1'){
        //         tipobanco = 'prolipa'
        //     }
        //     if(me.bancoSelected.id==='2'){
        //         tipobanco = 'docente'
        //     }
        // }
        // me.$vs.loading()
        // const formData = new FormData();
        // formData.append('tema',             me.pregunta.tema.id);
        // formData.append('tipo',             me.tipoSelected.id);
        // formData.append('usuario',          me.usuario.idusuario);
        // formData.append('tipobanco',        tipobanco);
        // formData.append('id_group',         me.usuario.id_group)
        // formData.append('institucion_id',   me.usuario.institucion_idInstitucion)
        // this.$http.post(this.$server_url+'preguntastipo', formData).then(res => {
        //     me.preguntas = res.data;
        //     me.$vs.loading.close()
        // })
        // .catch(function (error) {
        //     console.log(error);
        // })
      }
    },
    cargarPreguntaEval(item) {
      let me = this;
      me.$vs.loading()
      let formData = new FormData();
      formData.append('id_evaluacion', localStorage.id_desde_eval);
      formData.append('id_pregunta', item.id);
      formData.append('grupo', localStorage.grupo_desde_eval);
      me.$http.post(this.$server_url + 'pregEvaluacion', formData)
        .then(res => {
          let msg = 'Pregunta cargada correctamente'
          if (res.data == 0) {
            msg = 'No puede cargar más de una vez la misma pregunta'
          }
          me.$vs.loading.close()
          me.$vs.notify({
            text: msg,
            color: 'success',
            iconPack: 'feather',
            icon: 'icon-check'
          })
          // En modo evaluación la franja solo pasa a verde cuando el servidor confirmó
          me.agregandoEval = false
          if (me.modoEvaluacion) me.agregadaEval = true
          me.$emit('agregada')
        })
        .catch(function (error) {
          me.$vs.loading.close()
          me.agregandoEval = false
          me.$vs.notify({
            text: 'No se pudo agregar la pregunta a la evaluación. Cárgala desde el banco con «Cargar preguntas».',
            color: 'danger',
            iconPack: 'feather',
            icon: 'icon-alert-triangle'
          })
          console.log(error);
        })
    }
  }
}
</script>
<style>
/* Controles vue-select del listado de preguntas */
.pl .v-select .vs__dropdown-toggle { min-height: 40px; padding: 0 4px 2px; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; transition: border-color 0.15s ease, box-shadow 0.15s ease; }
.pl .v-select.vs--open .vs__dropdown-toggle { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.pl .v-select .vs__search, .pl .v-select .vs__selected { font-size: 0.9rem; color: #0f172a; }
.pl .v-select .vs__selected { margin: 4px 4px 0; }
.pl .v-select .vs__dropdown-menu { border: 1px solid #e2e8f0; border-radius: 10px; box-shadow: 0 8px 24px rgba(15, 23, 42, 0.12); }
.pl .v-select .vs__dropdown-option--highlight { background: #0284c7; }
/* ==== modo oscuro (generado) ==== */
body.theme-dark .pl .v-select .vs__dropdown-toggle { background: #171e49; border: 1px solid #414561; }
body.theme-dark .pl .v-select .vs__search,
body.theme-dark .pl .v-select .vs__selected { color: #ebeefd; }
body.theme-dark .pl .v-select .vs__dropdown-menu { border: 1px solid #414561; }
/* ==== fin modo oscuro ==== */
</style>

<style scoped>
.radio-option-card {
  display: flex;
  align-items: center;
  padding: 15px 20px;
  background: white;
  border: 2px solid #e5e8ed;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  margin-bottom: 10px;
}

.radio-option-card:hover {
  border-color: #4CAF50;
  background: #f8fdf9;
}

.radio-option-card input[type="radio"] {
  width: 20px;
  height: 20px;
  margin-right: 12px;
  cursor: pointer;
  accent-color: #4CAF50;
}

.radio-option-card input[type="radio"]:checked + .radio-label {
  color: #4CAF50;
  font-weight: 600;
}

.radio-label {
  font-size: 16px;
  color: #374151;
  cursor: pointer;
  user-select: none;
}

.banco-barra {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;
}

.banco-titulo {
  margin: 0;
  font-weight: 600;
}

.banco-sub {
  color: #6b7280;
}

.banco-panel {
  border: 1px solid #e5e8ed;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 20px;
}

.banco-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  align-items: end;
}

.banco-grid + .banco-grid {
  margin-top: 0;
}

.banco-campo {
  min-width: 0;
}

.banco-campo-accion {
  display: flex;
  align-items: flex-end;
}

.banco-label {
  display: block;
  margin-bottom: 6px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.4px;
  text-transform: uppercase;
  color: #6b7280;
}

.banco-label-fila {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.banco-enlace {
  font-size: 12px;
  font-weight: 600;
}

.banco-divisor {
  margin: 14px 0;
}

.banco-vacio {
  padding: 40px 0;
  text-align: center;
  color: #6b7280;
}

.badge-estado {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 4px;
  font-size: 12px;
  color: #fff;
}

.badge-activo {
  background: #28c76f;
}

.badge-inactivo {
  background: #ea5455;
}

@media (max-width: 900px) {
  .banco-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .banco-barra {
    flex-direction: column;
    align-items: stretch;
  }
}

/* ---- Modal: crear pregunta ---- */
.pq-fondo { position: fixed; inset: 0; z-index: 60200; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(15, 23, 42, 0.5); }
.pq-modal { display: flex; flex-direction: column; width: 100%; max-width: 900px; max-height: calc(100vh - 64px); background: #fff; border-radius: 16px; box-shadow: 0 20px 50px rgba(15, 23, 42, 0.25); }
.pq-cab { display: flex; flex-shrink: 0; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 18px 24px 8px; }
.pq-cab-texto { min-width: 0; }
.pq-titulo { margin: 0; font-size: 1.15rem; font-weight: 600; color: #0f172a; }
.pq-sub { margin: 4px 0 0; font-size: 0.85rem; line-height: 1.4; color: #64748b; }
.pq-x { flex-shrink: 0; display: grid; place-items: center; width: 32px; height: 32px; color: #64748b; background: none; border: 0; border-radius: 8px; cursor: pointer; }
.pq-x:hover { color: #0f172a; background: #f1f5f9; }
.pq-cuerpo { padding: 8px 24px 24px; overflow-y: auto; }
.pq-tipos { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; padding-bottom: 16px; border-bottom: 1px solid #eef2f7; }
.pq-tipo { padding: 7px 14px; font-family: inherit; font-size: 0.85rem; font-weight: 500; color: #475569; background: #fff; border: 1px solid #cbd5e1; border-radius: 999px; cursor: pointer; transition: all 0.15s ease; }
.pq-tipo:hover { color: #0369a1; border-color: #7dd3fc; background: #f0f9ff; }
.pq-tipo-activo { color: #fff; background: #0284c7; border-color: #0284c7; }
.pq-tipo-activo:hover { color: #fff; background: #0369a1; border-color: #0369a1; }
.pq-inline { display: flex; flex-direction: column; gap: 4px; }
.pq-aviso { display: flex; align-items: center; gap: 6px; margin: 0 0 8px; padding: 8px 12px; font-size: 0.85rem; color: #0369a1; background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 10px; }
.pq-aviso-ok { color: #047857; background: #ecfdf5; border-color: #a7f3d0; }
.pq-volver { align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; margin-bottom: 8px; padding: 6px 14px 6px 10px; font-family: inherit; font-size: 0.85rem; font-weight: 500; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 999px; cursor: pointer; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06); }
.pq-volver:hover { color: #0369a1; background: #f0f9ff; border-color: #bae6fd; }
.pq-cab-inline { display: block; padding: 0; margin-bottom: 12px; }
.pq-cuerpo-inline { padding: 0; overflow: visible; }
.pq-fondo-alto { z-index: 60300; }
.pq-modal-confirma { max-width: 440px; }
.pq-confirma-texto { margin: 0 0 20px; font-size: 0.95rem; line-height: 1.5; color: #475569; }
.pq-acciones { display: flex; justify-content: flex-end; gap: 8px; }
.pq-btn { padding: 9px 18px; font-family: inherit; font-size: 0.875rem; font-weight: 500; border: 1px solid transparent; border-radius: 10px; cursor: pointer; }
.pq-btn-sec { color: #334155; background: #fff; border-color: #cbd5e1; }
.pq-btn-sec:hover { background: #f8fafc; }
.pq-btn-pri { color: #fff; background: #0284c7; }
.pq-btn-pri:hover { background: #0369a1; }
.pq-btn-peligro { color: #fff; background: #dc2626; }
.pq-btn-peligro:hover { background: #b91c1c; }
.pq-tipo-tema { margin-left: auto; color: #0369a1; border-style: dashed; }

/* ---- Listado del banco de preguntas ---- */
.pl-admin { display: grid; grid-template-columns: 1fr; gap: 12px; align-items: end; margin-bottom: 16px; padding: 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; }
.pl-filtros { display: grid; grid-template-columns: 1fr; gap: 14px 16px; margin-bottom: 16px; }
.pl-campo { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.pl-campo-ancho { grid-column: 1 / -1; }
.pl-label { font-size: 0.8rem; font-weight: 600; color: #475569; }
.pl-tema { display: flex; flex-wrap: wrap; align-items: stretch; gap: 8px; }
.pl-tema-select { flex: 1; min-width: 12rem; }
.pl-barra { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 12px; margin-bottom: 14px; padding-top: 14px; border-top: 1px solid #eef2f7; }
.pl-cantidad { font-size: 0.85rem; font-weight: 600; color: #475569; }
.pl-espacio { flex: 1; }
.pl-buscar { position: relative; }
.pl-buscar .pl-buscar-icono { position: absolute !important; left: 12px; top: 50%; transform: translateY(-50%); display: flex; color: #94a3b8; pointer-events: none; }
.pl-buscar-input { width: 230px; max-width: 100%; height: 38px; padding: 8px 12px 8px 34px; font-family: inherit; font-size: 0.875rem; color: #0f172a; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; outline: none; }
.pl-buscar-input:focus { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2); }
.pl-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 9px 16px; font-family: inherit; font-size: 0.875rem; font-weight: 500; border: 1px solid transparent; border-radius: 10px; cursor: pointer; transition: background 0.15s ease; }
.pl-btn-peq { padding: 6px 12px; font-size: 0.8rem; }
.pl-btn-pri { color: #fff; background: #0284c7; }
.pl-btn-pri:hover { background: #0369a1; }
.pl-btn-sec { color: #334155; background: #fff; border-color: #cbd5e1; }
.pl-btn-sec:hover { background: #f8fafc; }
.pl-btn-peligro { color: #dc2626; background: #fff; border-color: #fecaca; }
.pl-btn-peligro:hover { background: #fef2f2; }
.pl-btn-ok { color: #fff; background: #059669; }
.pl-btn-ok:hover { background: #047857; }
.pl-vacio { margin: 0; padding: 28px 16px; text-align: center; font-size: 0.9rem; color: #64748b; background: #fff; border: 1px dashed #cbd5e1; border-radius: 14px; }
.pl-lista { display: flex; flex-direction: column; gap: 12px; margin: 0; padding: 0; list-style: none; }
.pl-meta { display: flex; flex: 1; flex-wrap: wrap; align-items: center; gap: 4px 12px; min-width: 0; font-size: 0.75rem; color: #64748b; }
.pl-estado { padding: 1px 9px; font-weight: 600; border-radius: 999px; }
.pl-estado-ok { color: #047857; background: #ecfdf5; }
.pl-estado-mal { color: #b91c1c; background: #fef2f2; }
.pl-paginas { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 6px; margin-top: 16px; }
.pl-pag { min-width: 34px; height: 34px; padding: 0 8px; display: inline-grid; place-items: center; font-size: 0.85rem; color: #475569; background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; cursor: pointer; }
.pl-pag:hover:not(:disabled) { background: #f0f9ff; border-color: #bae6fd; }
.pl-pag:disabled { opacity: 0.4; cursor: not-allowed; }
.pl-pag-activa { color: #fff; background: #0284c7; border-color: #0284c7; }
@media (min-width: 640px) {
  .pl-filtros { grid-template-columns: repeat(2, 1fr); }
  .pl-admin { grid-template-columns: 1fr 1fr auto; }
}
/* ==== modo oscuro (generado) ==== */
body.theme-dark .radio-option-card { background: #171e49; border: 2px solid #414561; }
body.theme-dark .radio-option-card:hover { background: hsla(132,56%,60%,.16); }
body.theme-dark .radio-option-card input[type="radio"]:checked + .radio-label { color: hsl(122,75%,74%); }
body.theme-dark .radio-label { color: #ebeefd; }
body.theme-dark .banco-sub { color: #c2c6dc; }
body.theme-dark .banco-panel { border: 1px solid #414561; }
body.theme-dark .banco-label { color: #c2c6dc; }
body.theme-dark .banco-vacio { color: #c2c6dc; }
body.theme-dark .pq-modal { background: #171e49; }
body.theme-dark .pq-titulo { color: #ebeefd; }
body.theme-dark .pq-sub { color: #c2c6dc; }
body.theme-dark .pq-x { color: #c2c6dc; }
body.theme-dark .pq-x:hover { color: #ebeefd; background: #222a5c; }
body.theme-dark .pq-tipos { border-bottom: 1px solid #414561; }
body.theme-dark .pq-tipo { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .pq-tipo:hover { color: hsl(201,75%,74%); border-color: hsla(199,70%,60%,.45); background: hsla(204,100%,60%,.16); }
body.theme-dark .pq-aviso { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); border: 1px solid hsla(201,70%,60%,.45); }
body.theme-dark .pq-aviso-ok { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); border-color: hsla(152,70%,60%,.45); }
body.theme-dark .pq-volver { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .pq-volver:hover { color: hsl(201,75%,74%); background: hsla(204,100%,60%,.16); border-color: hsla(201,70%,60%,.45); }
body.theme-dark .pq-confirma-texto { color: #c2c6dc; }
body.theme-dark .pq-btn-sec { color: #ebeefd; background: #171e49; border-color: #414561; }
body.theme-dark .pq-btn-sec:hover { background: #1b2252; }
body.theme-dark .pq-tipo-tema { color: hsl(201,75%,74%); }
body.theme-dark .pl-admin { background: #1b2252; border: 1px solid #414561; }
body.theme-dark .pl-label { color: #c2c6dc; }
body.theme-dark .pl-barra { border-top: 1px solid #414561; }
body.theme-dark .pl-cantidad { color: #c2c6dc; }
body.theme-dark .pl-buscar .pl-buscar-icono { color: #9aa3c7; }
body.theme-dark .pl-buscar-input { color: #ebeefd; background: #171e49; border: 1px solid #414561; }
body.theme-dark .pl-btn-sec { color: #ebeefd; background: #171e49; border-color: #414561; }
body.theme-dark .pl-btn-sec:hover { background: #1b2252; }
body.theme-dark .pl-btn-peligro { color: hsl(0,75%,74%); background: #171e49; border-color: hsla(0,70%,60%,.45); }
body.theme-dark .pl-btn-peligro:hover { background: hsla(0,86%,60%,.16); }
body.theme-dark .pl-vacio { color: #c2c6dc; background: #171e49; border: 1px dashed #414561; }
body.theme-dark .pl-meta { color: #c2c6dc; }
body.theme-dark .pl-estado-ok { color: hsl(163,75%,74%); background: hsla(152,81%,60%,.16); }
body.theme-dark .pl-estado-mal { color: hsl(0,75%,74%); background: hsla(0,86%,60%,.16); }
body.theme-dark .pl-pag { color: #c2c6dc; background: #171e49; border: 1px solid #414561; }
body.theme-dark .pl-pag:hover:not(:disabled) { background: hsla(204,100%,60%,.16); border-color: hsla(201,70%,60%,.45); }
/* ==== fin modo oscuro ==== */
</style>
