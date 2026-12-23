<template>
<div class="lb">
    <!-- ===================== MODAL: GENERAR LINK ===================== -->
    <vs-popup class="lb-popup" title="Generar link" :active.sync="popupLinkLibro">
        <div class="lb-sec">
            <div class="lb-sec-titulo"><i class="feather icon-link"></i> Nuevo link</div>
            <div class="lb-grid">
                <div class="lb-campo">
                    <label>Página inicio</label>
                    <input type="number" class="lb-input" v-model="link.pag_ini" />
                </div>
                <div class="lb-campo">
                    <label>Página fin</label>
                    <input type="number" class="lb-input" v-model="link.pag_fin" />
                </div>
                <div class="lb-campo">
                    <label>Fecha inicio</label>
                    <flat-pickr class="lb-input" :config="configdateTimePicker" v-model="link.fecha_inicio" />
                </div>
                <div class="lb-campo">
                    <label>Fecha caducidad</label>
                    <flat-pickr class="lb-input" :config="configdateTimePicker" v-model="link.fecha_caducidad" />
                </div>
            </div>
            <div class="lb-pie-sec">
                <button type="button" class="lb-btn-principal" @click="guardarLink()"><i class="feather icon-save"></i> Guardar link</button>
            </div>
        </div>

        <div class="lb-sec">
            <div class="lb-sec-titulo"><i class="feather icon-list"></i> Links generados</div>
            <vs-table max-items="10" stripe search pagination :data="links" class="lb-tabla-simple" no-data-text="No hay links generados">
                <template slot="thead">
                    <vs-th>#</vs-th>
                    <vs-th>Pág inicio</vs-th>
                    <vs-th>Pág fin</vs-th>
                    <vs-th>Fecha inicio</vs-th>
                    <vs-th>Fecha fin</vs-th>
                    <vs-th>Recurso externo</vs-th>
                    <vs-th>Acciones</vs-th>
                </template>
                <template slot-scope="{data}">
                    <vs-tr :key="indextr" v-for="(tr, indextr) in data">
                        <vs-td> {{indextr+1}} </vs-td>
                        <vs-td> {{data[indextr].pag_ini}} </vs-td>
                        <vs-td> {{data[indextr].pag_fin}} </vs-td>
                        <vs-td> {{data[indextr].fecha_ini}} </vs-td>
                        <vs-td> {{data[indextr].fecha_fin}} </vs-td>
                        <vs-td>
                            <span v-if="tr.recurso_externo == '0'" class="lb-pill lb-pill-gris">No</span>
                            <div v-else>
                                <span class="lb-pill lb-pill-naranja">Sí</span>
                                <div class="lb-nota">Asignado a {{ tr.nombreInstitucion }}</div>
                            </div>
                        </vs-td>
                        <vs-td>
                            <button type="button" class="lb-btn lb-btn-verde lb-btn-inline" @click="copiarLink(data[indextr])"><i class="feather icon-copy"></i> Copiar link</button>
                        </vs-td>
                    </vs-tr>
                </template>
            </vs-table>
        </div>
    </vs-popup>

    <!-- ===================== ENCABEZADO DE LA LISTA ===================== -->
    <div class="lb-toolbar">
        <div class="lb-toolbar-izq">
            <span v-if="arreglosLibros.length > 0" class="lb-contador"><i class="fas fa-book"></i> {{ librosFiltrados.length }} libro{{ librosFiltrados.length === 1 ? '' : 's' }}</span>
        </div>
        <div class="lb-toolbar-der">
            <button type="button" v-if="arreglosLibros.length > 0" class="lb-btn-sec" @click="exportarExcel()"><i class="feather icon-download"></i> Exportar a Excel</button>
            <button type="button" v-if="(permisoRoot || userAdmin)" class="lb-btn-nuevo" @click="limpiar();popupGuardar=true;title='Guardar';getGrupoProducto();listaSeries();"><i class="feather icon-plus"></i> Añadir producto</button>
        </div>
    </div>

    <!-- ===================== FILTRO DE PALABRAS EXCLUIDAS ===================== -->
    <div v-if="arreglosLibros.length > 0" class="libros-filter-row">
        <div class="palabras-excluidas-wrapper">
            <div class="palabras-excluidas-header">
                <div class="palabras-excluidas-label">
                    <i class="feather icon-filter palabras-excluidas-icon"></i>
                    <span>Excluir libros de la lista</span>
                    <span v-if="palabrasExcluidas.length > 0" class="palabras-badge">
                        {{ palabrasExcluidas.length }} activ{{ palabrasExcluidas.length === 1 ? 'a' : 'as' }}
                    </span>
                </div>
                <button
                    v-if="palabrasExcluidas.length > 0"
                    class="palabras-clear-btn"
                    @click="palabrasExcluidas = []"
                    title="Eliminar todos los filtros"
                >
                    <i class="feather icon-trash-2"></i>
                    Limpiar todo
                </button>
            </div>

            <v-select
                multiple
                v-model="palabrasExcluidas"
                taggable
                push-tags
                placeholder="Escriba una palabra y presione Enter para excluir..."
                :noDrop="true"
                class="palabras-excluidas-select"
            />

            <p class="palabras-excluidas-hint">
                <i class="feather icon-info"></i>
                Los libros que contengan las palabras ingresadas serán <strong>ocultados</strong> de la tabla. Escriba y presione <kbd>Enter</kbd> para agregar. Haga clic en la <strong>✕</strong> de cada etiqueta para quitarla individualmente.
            </p>
        </div>
    </div>

    <!-- ===================== TABLA ===================== -->
    <vs-table class="lb-tabla" max-items="20" search pagination :data="librosFiltrados" no-data-text="No hay libros para mostrar">
        <template slot="header">
            <vs-chip color="primary">Cantidad: <b> {{ librosFiltrados.length }}</b></vs-chip>
        </template>
        <template slot="thead">
            <vs-th width="36%">Libro</vs-th>
            <vs-th v-if="doActions == 1" width="24%">Archivos y enlaces</vs-th>
            <vs-th v-if="doActions == 1" width="14%">Portadas</vs-th>
            <vs-th width="10%">Estado</vs-th>
            <vs-th width="16%">Acciones</vs-th>
        </template>
        <template slot-scope="{data}">
            <vs-tr :key="indextr" v-for="(tr, indextr) in data" :class="data[indextr].Estado_idEstado == '1' ? 'lb-fila-activa' : 'lb-fila-inactiva'">
                <!-- Libro -->
                <vs-td>
                    <button v-if="tr.codigo_liquidacion" type="button" class="lb-codigo" title="Clic para copiar el código" @click="copiarCodigo(tr.codigo_liquidacion)">
                        <span>{{ tr.codigo_liquidacion }}</span>
                        <i class="feather icon-copy lb-codigo-copiar"></i>
                    </button>
                    <div v-else class="lb-codigo lb-codigo-vacio">Sin código</div>
                    <div class="lb-libro-nombre">{{ data[indextr].nombrelibro }}</div>
                    <div class="lb-tags">
                        <span v-if="tr.nombre_serie" class="lb-pill lb-pill-azul lb-pill-serie"><i class="fas fa-layer-group"></i> {{ tr.nombre_serie }}</span>
                        <span v-if="data[indextr].serie === '0'" class="lb-pill lb-pill-gris">Sin plus</span>
                        <span v-else class="lb-pill lb-pill-verde"><i class="fas fa-plus-circle"></i> Plus</span>
                    </div>
                    <div class="lb-meta">
                        <div class="lb-kv"><span class="lb-k">Nombre imprimir</span><span class="lb-v">{{ data[indextr].nombre_imprimir }}</span></div>
                        <div class="lb-kv"><span class="lb-k">Descripción</span><span class="lb-v">{{ data[indextr].descripcionlibro }}</span></div>
                        <div class="lb-kv" v-if="tr.folleto_nombre"><span class="lb-k">Folleto</span><span class="lb-v">{{ tr.folleto_nombre }}</span></div>
                        <div class="lb-kv" v-if="tr.libro_plus_nombre"><span class="lb-k">Libro Plus</span><span class="lb-v">{{ tr.libro_plus_nombre }}</span></div>
                        <div class="lb-kv" v-if="tr.codigos_combos"><span class="lb-k">Códigos del combo</span><span class="lb-v lb-mono">{{ tr.codigos_combos }}</span></div>
                        <div class="lb-kv" v-if="tr.codigos_combos_regalado"><span class="lb-k">Combo regalado</span><span class="lb-v lb-mono">{{ tr.codigos_combos_regalado }}</span></div>
                        <div class="lb-kv" v-if="tr.id_pro_codigo_padre"><span class="lb-k">Producto padre</span><span class="lb-v">{{ tr.id_pro_codigo_padre }} - {{ tr.nombre_producto_padre }}</span></div>
                        <div class="lb-kv" v-if="tr.nombre_grupo_v3"><span class="lb-k">Grupo para v3</span><span class="lb-v">{{ tr.nombre_grupo_v3 }}</span></div>
                        <div class="lb-kv"><span class="lb-k">ID Perseo Prolipa 2026</span><span class="lb-v" :class="{ 'lb-falta': !tr.id_perseo_prolipa2026_produccion }">{{ tr.id_perseo_prolipa2026_produccion ? tr.id_perseo_prolipa2026_produccion : 'No tiene' }}</span></div>
                        <div class="lb-kv"><span class="lb-k">ID Perseo Calmed 2026</span><span class="lb-v" :class="{ 'lb-falta': !tr.id_perseo_calmed2026_produccion }">{{ tr.id_perseo_calmed2026_produccion ? tr.id_perseo_calmed2026_produccion : 'No tiene' }}</span></div>
                    </div>
                </vs-td>

                <!-- Archivos y enlaces -->
                <vs-td v-if="doActions == 1">
                    <div class="lb-enlaces">
                        <div class="lb-enlace" :class="{'disabled-link': loadingLibro}" @click="!loadingLibro && datolibro(tr,tr.weblibro)">
                            <i class="fas fa-book-open"></i><span class="lb-k">Weblibro</span>
                            <span v-if="tr.weblibro && tr.weblibro !== 'null'" class="lb-v">{{ tr.weblibro }}</span><span v-else class="lb-falta">No disponible</span>
                        </div>
                        <div class="lb-enlace" :class="{'disabled-link': loadingLibro}" @click="!loadingLibro && datolibro_guia(tr,tr.weblibro_guia)">
                            <i class="fas fa-chalkboard-teacher"></i><span class="lb-k">Weblibro con guía</span>
                            <span v-if="tr.weblibro_guia && tr.weblibro_guia !== 'null'" class="lb-v">{{ tr.weblibro_guia }}</span><span v-else class="lb-falta">No disponible</span>
                        </div>
                        <div class="lb-enlace" v-if="tr.folleto_weblibro" :class="{'disabled-link': loadingLibro}" @click="!loadingLibro && datolibro(tr,tr.folleto_weblibro)">
                            <i class="fas fa-file-alt"></i><span class="lb-k">Weblibro con folleto</span>
                            <span v-if="tr.folleto_weblibro && tr.folleto_weblibro !== 'null'" class="lb-v">{{ tr.folleto_weblibro }}</span><span v-else class="lb-falta">No disponible</span>
                        </div>
                        <div class="lb-enlace" @click="datopdfsinguia(tr.pdfsinguia)">
                            <i class="far fa-file-pdf"></i><span class="lb-k">PDF sin guía</span>
                            <span v-if="tr.pdfsinguia && tr.pdfsinguia !== 'null'" class="lb-v">{{ tr.pdfsinguia }}</span><span v-else class="lb-falta">No disponible</span>
                        </div>
                        <div class="lb-enlace" @click="datopdfconguia(tr.pdfconguia)">
                            <i class="far fa-file-pdf"></i><span class="lb-k">PDF con guía</span>
                            <span v-if="tr.pdfconguia && tr.pdfconguia !== 'null'" class="lb-v">{{ tr.pdfconguia }}</span><span v-else class="lb-falta">No disponible</span>
                        </div>
                        <div class="lb-enlace" @click="datopdfguiadidactica(tr.guiadidactica)">
                            <i class="far fa-file-pdf"></i><span class="lb-k">Guía didáctica</span>
                            <span v-if="tr.guiadidactica && tr.guiadidactica !== 'null'" class="lb-v">{{ tr.guiadidactica }}</span><span v-else class="lb-falta">No disponible</span>
                        </div>
                    </div>
                </vs-td>

                <!-- Portadas -->
                <vs-td v-if="doActions == 1">
                    <div class="lb-portadas">
                        <a class="lb-portada" :class="{'disabled-link': loadingLibro}" @click="!loadingLibro && datolibro(tr,tr.weblibro)">
                            <img v-if="data[indextr].weblibro != null " v-bind:src="$data_url+'archivos/upload/libro/'+data[indextr].weblibro+'/'+tr.portada" alt="Portada sin guía" @error="$event.target.onerror = null; $event.target.src = fileNotFound">
                            <img v-else :src="fileNotFound" alt="No image">
                            <small>Sin guía</small>
                        </a>
                        <a class="lb-portada" :class="{'disabled-link': loadingLibro}" @click="!loadingLibro && datolibro_guia(tr,tr.weblibro_guia)">
                            <img v-if="data[indextr].weblibro_guia != null " v-bind:src="$data_url+'archivos/upload/libro_guia/'+data[indextr].weblibro_guia+'/'+tr.portada" alt="Portada con guía" @error="$event.target.onerror = null; $event.target.src = fileNotFound">
                            <img v-else :src="fileNotFound" alt="No image">
                            <small>Con guía</small>
                        </a>
                        <a class="lb-portada" v-if="tr.folleto_weblibro" :class="{'disabled-link': loadingLibro}" @click="!loadingLibro && datolibro_guia(tr,tr.folleto_weblibro)">
                            <img v-if="data[indextr].folleto_weblibro != null " v-bind:src="$data_url+'archivos/upload/libro_guia/'+data[indextr].folleto_weblibro+'/'+tr.portada" alt="Portada con folleto" @error="$event.target.onerror = null; $event.target.src = fileNotFound">
                            <img v-else :src="fileNotFound" alt="No image">
                            <small>Con folleto</small>
                        </a>
                    </div>
                </vs-td>

                <!-- Estado -->
                <vs-td>
                    <span v-if="data[indextr].Estado_idEstado == '1'" class="lb-estado" style="--c:#28c76f;"><i class="fas fa-check-circle"></i> Activado</span>
                    <span v-else class="lb-estado" style="--c:#ea5455;"><i class="fas fa-ban"></i> Desactivado</span>
                </vs-td>

                <!-- Acciones -->
                <vs-td>
                    <div class="lb-acciones">
                        <button type="button" v-if="doActions == 1" class="lb-btn lb-btn-lila" @click="verLibroSerie(tr)"><i class="fas fa-bookmark"></i> Detalles</button>
                        <template v-if="doActions == 1 && (permisoRoot || userAdmin)">
                            <button type="button" class="lb-btn lb-btn-verde" @click="title='Editar';openModalEditar(data[indextr])"><i class="fas fa-pen"></i> Editar</button>
                            <button type="button" v-if="data[indextr].Estado_idEstado == '1'" class="lb-btn lb-btn-rojo" @click="openConfirm(data[indextr].idlibro)"><i class="fas fa-ban"></i> Desactivar</button>
                            <button type="button" v-else class="lb-btn lb-btn-naranja" @click="openConfirmActivar(data[indextr].idlibro)"><i class="fas fa-redo"></i> Activar</button>
                            <button type="button" class="lb-btn lb-btn-oscuro" @click="idlibro = data[indextr].idlibro; getLinksLibros(); popupLinkLibro=true;"><i class="fas fa-link"></i> Generar link</button>
                        </template>
                        <template v-else>
                            <button type="button" v-if="userAdmin || permisoRoot || usuario.id_group == 27" class="lb-btn lb-btn-lila" @click="$emit('changeLibroSelect',tr)"><i class="fas fa-star"></i> Seleccionar</button>
                        </template>
                    </div>
                </vs-td>
            </vs-tr>
        </template>
    </vs-table>

    <!-- ===================== MODAL: REGISTRO NUEVO PRODUCTO ===================== -->
    <vs-popup class="lb-popup crear" title="Registro nuevo producto" :active.sync="popupGuardar">
        <!-- Producto -->
        <div class="lb-sec">
            <div class="lb-sec-titulo"><i class="fas fa-box"></i> Datos producto</div>
            <div class="lb-grid">
                <div class="lb-campo lb-full">
                    <label>Grupo</label>
                    <v-select :options="Grupos" :reduce="Grupos => Grupos.gru_pro_codigo" label="gru_pro_nombre" class="w-full h-100" placeholder="--Seleccione--" v-model="tabProducto.gru_pro_codigo" />
                    <span v-if="!tabProducto.gru_pro_codigo" class="lb-error">Este campo es obligatorio</span>
                </div>
                <div class="lb-campo">
                    <label>Código del producto</label>
                    <input type="text" class="lb-input lb-mono" maxlength="10" placeholder="Codigo del Producto" v-model="tabProducto.pro_codigo" @input="convertirAMayusculas()" />
                </div>
                <div class="lb-campo">
                    <label>Producto padre</label>
                    <v-select :options="arrayTextosSinCombos" :reduce="arrayTextosSinCombos => arrayTextosSinCombos.pro_codigo" label="pro_codigo_nombre" class="w-full h-100" :class="{ 'input-error': errorPadreGuardar }" placeholder="--Seleccione--" v-model="tabProducto.id_pro_codigo_padre" @input="handlePadreGuardar" />
                    <span v-if="errorPadreGuardar" class="lb-error">Seleccione un producto padre</span>
                    <small class="lb-ayuda">No seleccionar si es un producto padre como manantial lengua 2 (solo si es folleto, cuaderno, guia)</small>
                </div>
                <div class="lb-campo">
                    <label>Grupo para v3</label>
                    <v-select :options="GruposV3" :reduce="GruposV3 => GruposV3.gru_pro_codigo" label="gru_pro_nombre" class="w-full h-100" :class="{ 'input-error': errorGrupoV3Guardar }" placeholder="--Seleccione--" v-model="tabProducto.grupo_codigo_para_v3" @input="handleGrupoV3Guardar" />
                    <span v-if="errorGrupoV3Guardar" class="lb-error">Seleccione un grupo para v3</span>
                </div>
                <div class="lb-campo">
                    <label>Serie</label>
                    <v-select :options="arregloSeries" :reduce="arregloSeries => arregloSeries.id_serie" label="nombre_serie" placeholder="--Seleccione--" class="w-full" v-model="tabProducto.id_serie" />
                    <span v-if="!tabProducto.id_serie" class="lb-error">Este campo es obligatorio</span>
                </div>
                <div class="lb-campo">
                    <label>Nombre</label>
                    <input type="text" class="lb-input" placeholder="Nombre" v-model="tabProducto.pro_nombre" />
                    <span v-if="!tabProducto.pro_nombre || tabProducto.pro_nombre.trim() === ''" class="lb-error">Este campo es obligatorio</span>
                </div>
                <div class="lb-campo">
                    <label>Descripción</label>
                    <input type="text" class="lb-input" placeholder="Descripción" v-model="tabProducto.pro_descripcion" />
                    <span v-if="!tabProducto.pro_descripcion || tabProducto.pro_descripcion.trim() === ''" class="lb-error">Este campo es obligatorio</span>
                </div>
                <div class="lb-campo">
                    <label>IVA *</label>
                    <v-select :options="options1" :reduce="options1 => options1.value" label="text" class="w-full h-100" placeholder="--Seleccione--" v-model="tabProducto.pro_iva" />
                </div>
                <div class="lb-campo">
                    <label>Valor</label>
                    <input type="number" class="lb-input" placeholder="Valor" v-model="tabProducto.pro_valor" @keypress="validarValor" />
                </div>
                <div class="lb-campo">
                    <label>Descuento * <span class="lb-formato">Formato: 0.00</span></label>
                    <input type="number" id="pro-descuento-input" class="lb-input" placeholder="Descuento" v-model="tabProducto.pro_descuento" @keypress="validarDescuento" />
                </div>
                <div class="lb-campo">
                    <label>Costo</label>
                    <input type="number" class="lb-input" placeholder="Costo" v-model="tabProducto.pro_costo" @keypress="validarCosto" />
                </div>
                <div class="lb-campo">
                    <label>Peso</label>
                    <input type="number" class="lb-input" placeholder="Peso" v-model="tabProducto.pro_peso" @keypress="validarPeso" />
                </div>
            </div>
        </div>

        <!-- Bodegas -->
        <div class="lb-sec">
            <div class="lb-sec-titulo"><i class="fas fa-warehouse"></i> Stock por bodega</div>
            <div class="lb-subtitulo">Bodega Prolipa</div>
            <div class="lb-grid">
                <div class="lb-campo">
                    <label>Stock Facturas</label>
                    <input type="number" class="lb-input" placeholder="Stock Facturas" v-model="tabProducto.pro_stock" @keypress="validarStock" />
                </div>
                <div class="lb-campo">
                    <label>Stock Notas</label>
                    <input type="number" class="lb-input" placeholder="Stock Notas" v-model="tabProducto.pro_deposito" @keypress="validarStock" />
                </div>
            </div>
            <div class="lb-subtitulo">Bodega Calmed</div>
            <div class="lb-grid">
                <div class="lb-campo">
                    <label>Stock Facturas</label>
                    <input type="number" class="lb-input" placeholder="Stock Facturas" v-model="tabProducto.pro_stockCalmed" @keypress="validarStock" />
                </div>
                <div class="lb-campo">
                    <label>Stock Notas</label>
                    <input type="number" class="lb-input" placeholder="Stock Notas" v-model="tabProducto.pro_depositoCalmed" @keypress="validarStock" />
                </div>
            </div>
        </div>

        <!-- Datos libro -->
        <div class="lb-sec">
            <div class="lb-sec-titulo"><i class="fas fa-book"></i> Datos libro</div>
            <div class="lb-grid">
                <div class="lb-campo">
                    <label>Nombre</label>
                    <input type="text" class="lb-input lb-bloqueado" v-model="tabProducto.nombrelibro" readonly />
                    <span v-if="tabProducto.nombrelibro" class="lb-ok">Este campo esta lleno por los Datos Producto</span>
                </div>
                <div class="lb-campo">
                    <label>Nombre imprimir</label>
                    <input type="text" class="lb-input" v-model="tabProducto.nombre_imprimir" />
                </div>
                <div class="lb-campo">
                    <label>Descripción</label>
                    <input type="text" class="lb-input lb-bloqueado" placeholder="Descripción" v-model="tabProducto.descripcionlibro" readonly />
                    <span v-if="tabProducto.descripcionlibro" class="lb-ok">Este campo esta lleno por los Datos Producto</span>
                </div>
                <div class="lb-campo">
                    <label>Seleccione la serie</label>
                    <div class="lb-segmento">
                        <button type="button" :class="{ activo: String(tabProducto.serie) === '1' }" @click="tabProducto.serie = '1'">Con plus</button>
                        <button type="button" :class="{ activo: String(tabProducto.serie) === '0' }" @click="tabProducto.serie = '0'">Sin plus</button>
                    </div>
                </div>
                <div class="lb-campo">
                    <label>Web libro</label>
                    <input type="text" class="lb-input" v-model="tabProducto.weblibro" />
                </div>
                <div class="lb-campo">
                    <label>Web libro con guia</label>
                    <input type="text" class="lb-input" v-model="tabProducto.weblibro_guia" />
                </div>
                <div class="lb-campo">
                    <label>Pdf sin guia</label>
                    <input type="text" class="lb-input" v-model="tabProducto.pdfsinguia" />
                </div>
                <div class="lb-campo">
                    <label>Pdf con guia</label>
                    <input type="text" class="lb-input" v-model="tabProducto.pdfconguia" />
                </div>
                <div class="lb-campo">
                    <label>Guia didactica Libro</label>
                    <input type="text" class="lb-input" v-model="tabProducto.guiadidactica" />
                </div>
                <div class="lb-campo">
                    <label>Asignatura</label>
                    <v-select :options="Asignaturas" :reduce="Asignaturas => Asignaturas" label="nombreasignatura" class="w-full" v-model="tabProducto.asignatura_idasignatura" />
                    <span v-if="!tabProducto.asignatura_idasignatura" class="lb-error">Este campo es obligatorio</span>
                </div>
                <div class="lb-campo lb-full">
                    <label>Demo</label>
                    <input type="text" class="lb-input" v-model="tabProducto.demo" />
                </div>
            </div>
            <div class="lb-subtitulo">Portadas</div>
            <div class="lb-grid lb-grid-3">
                <div class="lb-campo">
                    <label>Portada</label>
                    <input type="text" class="lb-input" v-model="tabProducto.portada" />
                </div>
                <div class="lb-campo">
                    <label>Portada (SIERRA)</label>
                    <input type="text" class="lb-input" v-model="tabProducto.s_portada" />
                </div>
                <div class="lb-campo">
                    <label>Portada (COSTA)</label>
                    <input type="text" class="lb-input" v-model="tabProducto.c_portada" />
                </div>
            </div>
        </div>

        <!-- Datos serie -->
        <div class="lb-sec">
            <div class="lb-sec-titulo"><i class="fas fa-layer-group"></i> Datos serie</div>
            <div class="lb-grid">
                <div class="lb-campo">
                    <label>Serie</label>
                    <v-select :options="arregloSeries" :reduce="arregloSeries => arregloSeries.id_serie" label="nombre_serie" class="w-full" v-model="tabProducto.nombre_serie" readonly disabled />
                    <span v-if="tabProducto.nombre_serie" class="lb-ok">Este campo esta lleno por los Datos Producto</span>
                </div>
                <div class="lb-campo">
                    <label>Liquidación</label>
                    <input type="text" class="lb-input lb-bloqueado" v-model="tabProducto.codigo_liquidacion" readonly disabled />
                    <span v-if="tabProducto.codigo_liquidacion" class="lb-ok">Este campo esta lleno por los Datos Producto</span>
                </div>
                <div class="lb-campo">
                    <label>Year</label>
                    <input type="text" class="lb-input" v-model="tabProducto.year" />
                    <span v-if="tabProducto.year" class="lb-ok">Este campo esta lleno por los Datos Producto y es Editable</span>
                </div>
                <div class="lb-campo">
                    <label>Versión</label>
                    <input type="text" class="lb-input" v-model="tabProducto.version2" />
                </div>
            </div>
        </div>

        <!-- Combo -->
        <div class="lb-sec">
            <div class="lb-sec-titulo"><i class="fas fa-gifts"></i> Combo</div>
            <div class="lb-campo">
                <label>¿Es combo?</label>
                <div class="lb-segmento">
                    <button type="button" :class="{ activo: String(tabProducto.ifcombo) === '1' }" @click="tabProducto.ifcombo = '1'">Sí</button>
                    <button type="button" :class="{ activo: String(tabProducto.ifcombo) === '0' }" @click="tabProducto.ifcombo = '0'">No</button>
                </div>
            </div>
            <div v-if="tabProducto.ifcombo == 1" class="lb-grid lb-sep">
                <div class="lb-campo lb-full">
                    <label>Códigos combo (Separa por comas cada código sin espacios)</label>
                    <input type="text" class="lb-input lb-mono" @keydown.space="(event) => event.preventDefault()" v-model="tabProducto.codigos_combos" />
                </div>
                <div class="lb-campo lb-full">
                    <label>Códigos combo regalado (Separa por comas cada código sin espacios)</label>
                    <input type="text" class="lb-input lb-mono" @keydown.space="(event) => event.preventDefault()" v-model="tabProducto.codigos_combos_regalado" />
                    <div v-if="tabProducto.codigos_combos_regalado && tabProducto.codigos_combos" class="lb-chequeo">
                        <span
                            v-for="cod in tabProducto.codigos_combos_regalado.split(',')"
                            :key="cod"
                            :style="{ color: tabProducto.codigos_combos.split(',').includes(cod.trim()) ? 'green' : 'red', marginRight: '6px' }"
                        >
                            <span v-if="cod.trim()">{{ cod.trim() }} {{ tabProducto.codigos_combos.split(',').includes(cod.trim()) ? '✔' : '✘ (no está en combos)' }}</span>
                        </span>
                    </div>
                    <small v-if="validarCodigosRegalados(tabProducto.codigos_combos, tabProducto.codigos_combos_regalado)" class="lb-error">
                        {{ validarCodigosRegalados(tabProducto.codigos_combos, tabProducto.codigos_combos_regalado) }}
                    </small>
                </div>
            </div>
        </div>

        <!-- Folleto y libro plus -->
        <div class="lb-sec">
            <div class="lb-sec-titulo"><i class="fas fa-file-alt"></i> Folleto y libro plus</div>
            <div class="lb-grid">
                <div class="lb-campo">
                    <label>Serie para folleto</label>
                    <v-select :options="arregloSeries" :reduce="arregloSeries => arregloSeries.id_serie" label="nombre_serie" class="w-full" v-model="serieFolletoSelected" @input="f_getFolletoXSerie" />
                </div>
                <div class="lb-campo">
                    <label>Folleto</label>
                    <v-select :options="arrayFolletos" :reduce="arrayFolletos => arrayFolletos.idlibro" label="nombrelibro" class="w-full" v-model="tabProducto.id_folleto" />
                </div>
                <div class="lb-campo">
                    <label>Serie para libro plus</label>
                    <v-select :options="arregloSeries" :reduce="arregloSeries => arregloSeries.id_serie" label="nombre_serie" class="w-full" v-model="serieLibroPlusSelected" @input="f_getLibroPlusXSerie" />
                </div>
                <div class="lb-campo">
                    <label>Seleccione el libro plus</label>
                    <v-select :options="arrayLibroPlus" :reduce="arrayLibroPlus => arrayLibroPlus.idlibro" label="libro_pro_codigo" class="w-full" v-model="tabProducto.id_libro_plus" />
                </div>
            </div>
        </div>

        <div class="lb-pie">
            <button type="button" class="lb-btn-principal" @click="guardarnuevo()"><i class="feather icon-save"></i> {{ title }}</button>
            <button type="button" class="lb-btn-cancelar" @click="popupGuardar = false;">Cancelar</button>
        </div>
    </vs-popup>

    <!-- ===================== MODAL: EDITAR / GUARDAR LIBRO ===================== -->
    <vs-popup class="lb-popup" classContent="popup-example" :title="title+' Libro'" :active.sync="popupGuardarLibro">
        <div class="lb-sec">
            <div class="lb-sec-titulo"><i class="fas fa-book"></i> Datos del libro</div>
            <div class="lb-grid lb-grid-3">
                <div class="lb-campo">
                    <label>Nombre</label>
                    <input type="text" class="lb-input" v-model="libro.nombrelibro" />
                </div>
                <div class="lb-campo">
                    <label>Nombre imprimir</label>
                    <input type="text" class="lb-input" v-model="libro.nombre_imprimir" />
                </div>
                <div class="lb-campo">
                    <label>Descripción</label>
                    <input type="text" class="lb-input" v-model="libro.descripcionlibro" />
                    <span v-if="!libro.descripcionlibro || libro.descripcionlibro.trim() === ''" class="lb-error">Este campo es obligatorio</span>
                </div>
            </div>
        </div>

        <div class="lb-sec">
            <div class="lb-sec-titulo"><i class="fas fa-sitemap"></i> Clasificación</div>
            <div class="lb-grid">
                <div class="lb-campo">
                    <label>Producto padre</label>
                    <v-select :options="arrayTextosSinCombos" :reduce="arrayTextosSinCombos => arrayTextosSinCombos.pro_codigo" label="pro_codigo_nombre" class="w-full h-100" :class="{ 'input-error': errorPadreEditar }" placeholder="--Seleccione--" v-model="libro.id_pro_codigo_padre" @input="handlePadreEditar" />
                    <span v-if="errorPadreEditar" class="lb-error">Seleccione un producto padre</span>
                    <small class="lb-ayuda">No seleccionar si es un producto padre como manantial lengua 2 (solo si es folleto, cuaderno, guia)</small>
                </div>
                <div class="lb-campo">
                    <label>Grupo para v3</label>
                    <v-select :options="GruposV3" :reduce="GruposV3 => GruposV3.gru_pro_codigo" label="gru_pro_nombre" class="w-full h-100" :class="{ 'input-error': errorGrupoV3Editar }" placeholder="--Seleccione--" v-model="libro.grupo_codigo_para_v3" @input="handleGrupoV3Editar" />
                    <span v-if="errorGrupoV3Editar" class="lb-error">Seleccione un grupo para v3</span>
                </div>
                <div class="lb-campo">
                    <label>Seleccione la serie</label>
                    <div class="lb-segmento">
                        <button type="button" :class="{ activo: String(libro.serie) === '1' }" @click="libro.serie = '1'">Con plus</button>
                        <button type="button" :class="{ activo: String(libro.serie) === '0' }" @click="libro.serie = '0'">Sin plus</button>
                    </div>
                </div>
                <div class="lb-campo">
                    <label>Asignatura</label>
                    <v-select :options="Asignaturas" :reduce="Asignaturas => Asignaturas" label="nombreasignatura" class="w-full" v-model="libro.asignatura_idasignatura" />
                    <span v-if="!libro.asignatura_idasignatura" class="lb-error">Este campo es obligatorio</span>
                </div>
            </div>
        </div>

        <div class="lb-sec">
            <div class="lb-sec-titulo"><i class="fas fa-link"></i> Archivos y enlaces</div>
            <div class="lb-grid">
                <div class="lb-campo">
                    <label>Web libro sin guia</label>
                    <input type="text" class="lb-input" v-model="libro.weblibro" />
                </div>
                <div class="lb-campo">
                    <label>Web libro con guia</label>
                    <input type="text" class="lb-input" v-model="libro.weblibro_guia" />
                </div>
                <div class="lb-campo">
                    <label>Pdf sin guia</label>
                    <input type="text" class="lb-input" v-model="libro.pdfsinguia" />
                </div>
                <div class="lb-campo">
                    <label>Pdf con guia</label>
                    <input type="text" class="lb-input" v-model="libro.pdfconguia" />
                </div>
                <div class="lb-campo">
                    <label>Guia didactica Libro</label>
                    <input type="text" class="lb-input" v-model="libro.guiadidactica" />
                </div>
                <div class="lb-campo">
                    <label>Demo</label>
                    <input type="text" class="lb-input" v-model="libro.demo" />
                </div>
            </div>
            <div class="lb-subtitulo">Portadas</div>
            <div class="lb-grid lb-grid-3">
                <div class="lb-campo">
                    <label>Portada</label>
                    <input type="text" class="lb-input" v-model="libro.portada" />
                </div>
                <div class="lb-campo">
                    <label>Portada (SIERRA)</label>
                    <input type="text" class="lb-input" v-model="libro.s_portada" />
                </div>
                <div class="lb-campo">
                    <label>Portada (COSTA)</label>
                    <input type="text" class="lb-input" v-model="libro.c_portada" />
                </div>
            </div>
        </div>

        <div class="lb-sec">
            <div class="lb-sec-titulo"><i class="fas fa-layer-group"></i> Datos serie</div>
            <div class="lb-grid">
                <div class="lb-campo">
                    <label>Serie</label>
                    <v-select :options="arregloSeries" :reduce="arregloSeries => arregloSeries" label="nombre_serie" class="w-full" v-model="serie.nombre_serie" />
                </div>
                <div class="lb-campo">
                    <label>Liquidación</label>
                    <input type="text" class="lb-input" :class="{ 'lb-bloqueado': modoEdicion }" v-model="serie.codigo_liquidacion" :readonly="modoEdicion" />
                </div>
                <div class="lb-campo">
                    <label>Year</label>
                    <input type="text" class="lb-input" v-model="serie.year" />
                </div>
                <div class="lb-campo">
                    <label>Versión</label>
                    <input type="text" class="lb-input" v-model="serie.version2" />
                </div>
            </div>
        </div>

        <div class="lb-sec">
            <div class="lb-sec-titulo"><i class="fas fa-gifts"></i> Combo</div>
            <div class="lb-campo">
                <label>¿Es combo?</label>
                <div class="lb-segmento">
                    <button type="button" :class="{ activo: String(libro.ifcombo) === '1' }" @click="libro.ifcombo = '1'">Sí</button>
                    <button type="button" :class="{ activo: String(libro.ifcombo) === '0' }" @click="libro.ifcombo = '0'">No</button>
                </div>
            </div>
            <div v-if="libro.ifcombo == 1" class="lb-grid lb-sep">
                <div class="lb-campo lb-full">
                    <label>Códigos combo (Separa por comas cada código sin espacios)</label>
                    <input type="text" class="lb-input lb-mono" @keydown.space="(event) => event.preventDefault()" v-model="libro.codigos_combos" />
                </div>
                <div class="lb-campo lb-full">
                    <label>Códigos combo regalado (Separa por comas cada código sin espacios)</label>
                    <input type="text" class="lb-input lb-mono" @keydown.space="(event) => event.preventDefault()" v-model="libro.codigos_combos_regalado" />
                    <div v-if="libro.codigos_combos_regalado && libro.codigos_combos" class="lb-chequeo">
                        <span
                            v-for="cod in libro.codigos_combos_regalado.split(',')"
                            :key="cod"
                            :style="{ color: libro.codigos_combos.split(',').includes(cod.trim()) ? 'green' : 'red', marginRight: '6px' }"
                        >
                            <span v-if="cod.trim()">{{ cod.trim() }} {{ libro.codigos_combos.split(',').includes(cod.trim()) ? '✔' : '✘ (no está en combos)' }}</span>
                        </span>
                    </div>
                    <small v-if="validarCodigosRegalados(libro.codigos_combos, libro.codigos_combos_regalado)" class="lb-error">
                        {{ validarCodigosRegalados(libro.codigos_combos, libro.codigos_combos_regalado) }}
                    </small>
                </div>
            </div>
        </div>

        <div class="lb-sec">
            <div class="lb-sec-titulo"><i class="fas fa-file-alt"></i> Folleto y libro plus</div>
            <div class="lb-grid">
                <div class="lb-campo">
                    <label>Serie para folleto</label>
                    <v-select :options="arregloSeries" :reduce="arregloSeries => arregloSeries.id_serie" label="nombre_serie" class="w-full" v-model="serieFolletoSelected" @input="f_getFolletoXSerie" />
                </div>
                <div class="lb-campo">
                    <label>Folleto</label>
                    <v-select :options="arrayFolletos" :reduce="arrayFolletos => arrayFolletos.idlibro" label="nombrelibro" class="w-full" v-model="libro.id_folleto" />
                </div>
                <div class="lb-campo">
                    <label>Serie para libro plus</label>
                    <v-select :options="arregloSeries" :reduce="arregloSeries => arregloSeries.id_serie" label="nombre_serie" class="w-full" v-model="serieLibroPlusSelected" @input="f_getLibroPlusXSerie" />
                </div>
                <div class="lb-campo">
                    <label>Seleccione el libro plus</label>
                    <v-select :options="arrayLibroPlus" :reduce="arrayLibroPlus => arrayLibroPlus.idlibro" label="libro_pro_codigo" class="w-full" v-model="serie.id_libro_plus" />
                </div>
            </div>
        </div>

        <div class="lb-pie">
            <button type="button" class="lb-btn-principal" @click="guardarLibro()"><i class="feather icon-save"></i> {{ title }}</button>
            <button type="button" class="lb-btn-cancelar" @click="popupGuardarLibro = false;">Cancelar</button>
        </div>
    </vs-popup>

    <!-- ===================== MODAL: LIBRO - SERIE ===================== -->
    <vs-popup class="lb-popup lb-popup-chico holamundo" title="Libro - serie" :active.sync="popupVerSerie">
        <div class="lb-sec">
            <div class="lb-sec-titulo"><i class="fas fa-info-circle"></i> Información libro - serie del libro</div>
            <div class="lb-detalle">
                <div class="lb-detalle-fila"><span>Libro</span><b>{{ lsnombre }}</b></div>
                <div class="lb-detalle-fila"><span>Código liquidación</span><b class="lb-mono">{{ lscodigo_liquidacion }}</b></div>
                <div class="lb-detalle-fila"><span>Año</span><b>{{ lsyear }}</b></div>
                <div class="lb-detalle-fila"><span>Versión</span><b>{{ lsversion }}</b></div>
                <div class="lb-detalle-fila"><span>Inicial</span><b>{{ lsiniciales }}</b></div>
                <div class="lb-detalle-fila"><span>Serie</span><b>{{ lsnombre_serie }}</b></div>
            </div>
        </div>
    </vs-popup>

    <!-- OVERLAY DE CARGA PARA LIBROS -->
    <div v-if="loadingLibro" class="loading-overlay">
        <div class="loading-content">
            <div class="loading-spinner">
                <i class="vs-icon notranslate icon-scale feather icon-book-open" style="font-size: 48px; animation: pulse 1.5s ease-in-out infinite;"></i>
            </div>
            <h3 class="loading-title">Abriendo su libro digital...</h3>
            <p class="loading-subtitle">Por favor espere un momento</p>
            <div class="loading-bar">
                <div class="loading-bar-fill"></div>
            </div>
        </div>
    </div>
</div>
</template>


<script>
import Vue from 'vue'
import axios from 'axios'
import vSelect from 'vue-select'
import flatPickr from 'vue-flatpickr-component';
import 'flatpickr/dist/flatpickr.css';
import fileNotFound from '@/assets/images/file-icons/file-not-found.png'
export default {
    data() {
        return {
            fileNotFound,
            Asignaturas: [],
            libroserieArreglo: [],
            activeConfirm: false,
            popupVerSerie: false,
            id: 0,
            idlibro: 0,
            title: '',
            popupGuardarLibro: false,
            popupGuardar: false,
            unidadesLibro: [],
            arregloSeries: [],
            options1: [{
                    text: '--Seleccione--',
                    value: null
                },
                {
                    text: 'Si',
                    value: true
                },
                {
                    text: 'No',
                    value: false
                },
            ],
            Grupos: [],
            GruposV3: [],
            gru_pro_codigo: 0,
            series: [],
            tabProducto: {
                pro_codigo: '',
                gru_pro_codigo: '',
                grupo_codigo_para_v3: '',
                id_pro_codigo_padre: '',
                pro_nombre: '',
                pro_descripcion: '',
                pro_iva: '',
                pro_valor: '',
                pro_descuento: '',
                pro_stock: '',
                pro_stockCalmed: '',
                pro_deposito: '',
                pro_depositoCalmed: '',
                pro_costo: '',
                pro_peso: '',
                pro_estado: '',
                id_serie: '',
                idlibro: '',
                year: '',
                //INFORMACION LIBRO
                nombrelibro: "",
                nombre_imprimir: "",
                descripcionlibro: "",
                serie: '0',
                weblibro: "",
                weblibro_guia: "",
                pdfsinguia: "",
                pdfconguia: "",
                guiadidactica: "",
                asignatura_idasignatura: "",
                demo: '',
                portada: "portada.png",
                //SIERRA LIBROS
                s_weblibro: "",
                s_pdfsinguia: "",
                s_pdfconguia: "",
                s_guiadidactica: "",
                s_portada: "portada.png",
                //COSTA LIBROS
                c_weblibro: "",
                c_pdfsinguia: "",
                c_pdfconguia: "",
                c_guiadidactica: "",
                c_portada: "portada.png",
                codigo_liquidacion: '',
                nombre_serie: '',
                year: '',
                version2: '',
                ifcombo: 0,
                codigos_combos: '',
                codigos_combos_regalado: '',
                id_folleto: '',
                id_libro_plus: ''
            },
            libro: {
                nombrelibro: "",
                nombre_imprimir: "",
                descripcionlibro: "",
                serie: '0',
                weblibro: "",
                weblibro_guia: "",
                pdfsinguia: "",
                pdfconguia: "",
                guiadidactica: "",
                asignatura_idasignatura: "",
                demo: '',
                ifcombo: 0,
                codigos_combos: '',
                codigos_combos_regalado: '',
                id_folleto: '',
                portada: "portada.png",
                //SIERRA LIBROS
                s_weblibro: "",
                s_pdfsinguia: "",
                s_pdfconguia: "",
                s_guiadidactica: "",
                s_portada: "portada.png",
                //COSTA LIBROS
                c_weblibro: "",
                c_pdfsinguia: "",
                c_pdfconguia: "",
                c_guiadidactica: "",
                c_portada: "portada.png",
                grupo_codigo_para_v3: '',
                id_pro_codigo_padre: ''
            },
            serie: {
                nombrelibro: '',
                nombre_serie: '',
                iniciales: '',
                codigo_liquidacion: '',
                nombre: '',
                year: '',
                version2: '',
                id_libro_plus: ''
            },
            //para mostrar lo de libro serie
            lsnombre: "",
            lscodigo_liquidacion: "",
            lsyear: "",
            lsversion: "",
            lsiniciales: "",
            lsnombre_serie: "",
            popupLinkLibro: false,
            mostrarSeleccionSerie: false,
            link: {
                pag_ini: '',
                pag_fin: '',
                fecha_inicio: '',
                fecha_caducidad: '',
            },
            configdateTimePicker: {
                enableTime: true,
                dateFormat: 'Y-m-d H:i:s'
            },
            links: [],
            permisoRoot: false,
            usuario: [],
            modoEdicion: false,
            numeros: 0,
            userAdmin: false,
            errorGrupoV3Guardar: false,
            errorGrupoV3Editar: false,
            errorPadreGuardar: false,
            errorPadreEditar: false,
            //variables folletos
            serieFolletoSelected: '',
            arrayFolletos: [],
            //fin variables folletos
            //variables libro plus
            serieLibroPlusSelected: '',
            arrayLibroPlus: [],
            //fin variables libro plus
            arrayTextosSinCombos: [],
            loadingLibro: false,
            mostrarCombos: true,
            mostrarSoloConFolletos: false,
            palabrasExcluidas: [],
        }
    },
    components: {
        'v-select': vSelect,
        flatPickr
    },
    props: {
        arreglosLibros: {
            type: Array,
            default: [],
        },
        //0 => no tendra botones; 1 => si
        doActions: {
            type: Number,
            default: 1
        }
    },
    computed: {
        tieneCombos() {
            return this.arreglosLibros.some(libro => libro.ifcombo === 1);
        },
        tieneFolletos() {
            return this.arreglosLibros.some(libro => libro.folleto_weblibro != null && libro.folleto_weblibro !== 'null');
        },
        librosFiltrados() {
            let libros = this.arreglosLibros;

            // Filtrar combos
            if (!this.mostrarCombos) {
                libros = libros.filter(libro => libro.ifcombo !== 1);
            }

            // Filtrar solo libros con folleto
            if (this.mostrarSoloConFolletos) {
                libros = libros.filter(libro => libro.folleto_weblibro != null && libro.folleto_weblibro !== 'null');
            }

            // Excluir registros que contengan las palabras especificadas en palabrasExcluidas
            if (this.palabrasExcluidas && this.palabrasExcluidas.length > 0) {
                libros = libros.filter(libro => {
                    // Función para limpiar de acentos y pasar a minúsculas
                    const normalize = (str) => {
                        return String(str || '').normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
                    };
                    // Ponemos todos los valores juntos para buscar en el objeto completo o en sus campos principales
                    const valuesString = normalize(libro.nombrelibro + ' ' + libro.nombre_serie + ' ' + libro.codigo_liquidacion);

                    // Si incluye ALGUNA de las palabras excluidas, lo sacamos del resultado (return false)
                    // El array palabrasExcluidas tiene las palabras que el usuario escribió en el select
                    const hasExcludedWord = this.palabrasExcluidas.some(word => {
                        return valuesString.includes(normalize(word));
                    });

                    return !hasExcludedWord;
                });
            }

            return libros;
        }
    },
    watch: {
        'tabProducto.pro_nombre': function (newVal, oldVal) {
            this.tabProducto.nombrelibro = newVal;
        },
        'tabProducto.pro_descripcion': function (newVal, oldVal) {
            this.tabProducto.descripcionlibro = newVal;
        },
        'tabProducto.id_serie': function (newVal, oldVal) {
            this.tabProducto.nombre_serie = newVal;
        },
        'tabProducto.pro_codigo': function (newVal, oldVal) {
            const numeros = newVal.replace(/\D/g, '');
            this.tabProducto.year = numeros;
            this.tabProducto.codigo_liquidacion = newVal;
        },

        // Notificación al agregar/quitar palabras excluidas
        palabrasExcluidas(newVal, oldVal) {
            // Solo notificar cuando se AGREGA una palabra nueva (el array creció)
            if (newVal.length > oldVal.length) {
                const nuevaPalabra = newVal[newVal.length - 1];
                const normalize = (str) =>
                    String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                const normPalabra = normalize(nuevaPalabra);

                // Contar cuántos libros del arreglo original contienen esa palabra
                const excluidos = this.arreglosLibros.filter(libro => {
                    const campo = normalize(libro.nombrelibro + ' ' + libro.nombre_serie + ' ' + libro.codigo_liquidacion);
                    return campo.includes(normPalabra);
                });

                const total = excluidos.length;
                if (total > 0) {
                    this.$vs.notify({
                        title: `Filtro aplicado: "${nuevaPalabra}"`,
                        text: `Se ${total === 1 ? 'excluyó' : 'excluyeron'} ${total} libro${total === 1 ? '' : 's'} que contienen "${nuevaPalabra}".`,
                        color: 'warning',
                        iconPack: 'feather',
                        icon: 'icon-filter',
                        position: 'top-right',
                        time: 4000
                    });
                } else {
                    this.$vs.notify({
                        title: `Sin coincidencias: "${nuevaPalabra}"`,
                        text: `Ningún libro contiene "${nuevaPalabra}" — el filtro fue agregado pero no ocultó resultados.`,
                        color: 'primary',
                        iconPack: 'feather',
                        icon: 'icon-info',
                        position: 'top-right',
                        time: 3500
                    });
                }
            }
        },
    },
    methods: {
        validarCodigosRegalados(combos, regalados) {
            if (!regalados || regalados.trim() === '') return '';
            const regaladosStr = regalados.trim();
            if (regaladosStr.startsWith(',') || regaladosStr.endsWith(',')) {
                return 'Los códigos combo regalado no pueden empezar ni terminar con coma (,)';
            }
            if (!combos || combos.trim() === '') {
                return 'Debe ingresar códigos en el campo de códigos combo primero';
            }
            const combosBase = combos.split(',').map(c => c.trim()).filter(c => c !== '');
            const regaladosArr = regaladosStr.split(',').map(c => c.trim()).filter(c => c !== '');
            const invalidos = regaladosArr.filter(c => !combosBase.includes(c));
            if (invalidos.length > 0) {
                return 'Todos los códigos regalados deben estar en el campo de códigos combo. Inválidos: ' + invalidos.join(', ');
            }
            return '';
        },
        f_getTextosSinCombos() {
            let me = this;
            this.$http.get(this.$server_url + 'GetProductoXGrupo?grupo_codigo=1&sinCombos=1')
                .then(function (res) {
                    me.arrayTextosSinCombos = res.data;
                })
                .catch(function (error) {
                    console.log(error + ' error');
                })
        },
        validarStock() {
            let stock = this.tabProducto.proStock;
            if (!/^\d+$/.test(stock) || isNaN(stock)) {
                this.tabProducto.proStock = '';
            }
        },
        validarCosto() {
            const costo = this.tabProducto.proCosto;
            if (/^\d/.test(costo)) { // si comienza con un dígito
                if (!/^\d{0,18}(\.\d{1,5})?$/.test(costo)) {
                    this.tabProducto.proCosto = '';
                }
            } else if (/^[,.e]/.test(costo)) { // si comienza con una coma o un punto
                if (!/^([,.]\d{1,5})?$/.test(costo)) {
                    this.tabProducto.proCosto = '';
                }
            } else { // si comienza con cualquier otro caracter
                this.tabProducto.proCosto = '';
            }
        },
        validarPeso() {
            const peso = this.tabProducto.proPeso;
            if (/^\d/.test(peso)) { // si comienza con un dígito
                if (!/^\d{0,15}(\.\d{1,5})?$/.test(peso)) {
                    this.tabProducto.proPeso = '';
                }
            } else if (/^[,.e]/.test(peso)) { // si comienza con una coma o un punto
                if (!/^([,.]\d{1,5})?$/.test(peso)) {
                    this.tabProducto.proPeso = '';
                }
            } else { // si comienza con cualquier otro caracter
                this.tabProducto.proPeso = '';
            }
        },
        handleRadioInput(opcion) {
            // Vacía el array Productos cuando se selecciona la opción 'nombres'
            if (opcion === 'nombres') {
                this.Productos = [];
            } else if (opcion === 'codigopro') {
                this.Productos = [];
            }
        },
        validarDescuento() {
            let descuento = this.tabProducto.pro_descuento;
            // Reemplazar comas por puntos solo si hay comas en la cadena
            if (descuento.includes(',')) {
                descuento = descuento.replace(',', '.');
                this.tabProducto.pro_descuento = descuento;
            }
            // Validar el formato del número
            if (!/^\d{0,14}(\.\d{0,2})?$/.test(descuento)) {
                this.tabProducto.pro_descuento = '';
                console.log("reset");
            }
        },
        validarValor() {
            const valor = this.tabProducto.proValor;
            if (/^\d/.test(valor)) { // si comienza con un dígito
                if (!/^\d{0,18}(\.\d{1,5})?$/.test(valor)) {
                    this.tabProducto.proValor = '';
                }
            } else if (/^[,.e]/.test(valor)) { // si comienza con una coma o un punto
                if (!/^([,.]\d{1,5})?$/.test(valor)) {
                    this.tabProducto.proValor = '';
                }
            } else { // si comienza con cualquier otro caracter
                this.tabProducto.proValor = '';
            }
        },
        getGrupoProducto() {
            let me = this;
            me.$vs.loading()
            this.$http.get(this.$server_url + 'GetGrupoProducto_limitado')
                .then(res => {
                    me.$vs.loading.close()
                    this.Grupos = res.data;
                })
                .catch(err => {
                    console.log(err)
                })
        },
        GetGrupoProducto_limitadov3() {
            let me = this;
            me.$vs.loading()
            this.$http.get(this.$server_url + 'GetGrupoProducto_limitadov3')
                .then(res => {
                    me.$vs.loading.close()
                    this.GruposV3 = res.data;
                })
                .catch(err => {
                    console.log(err)
                })
        },
        convertirAMayusculas() {
            const numerosString = this.tabProducto.pro_codigo.replace(/\D/g, '');
            this.numeros = numerosString ? parseInt(numerosString) : 0; // Asignar el valor a tabProducto.pro_codigo
            // Extraer los números y almacenarlos en la variable 'numeros'
        },
        validarCampoSerie() {
            // Verifica si tabProducto.gru_pro_codigo es 1, 3 o 6
            if (this.tabProducto.gru_pro_codigo === 1 || this.tabProducto.gru_pro_codigo === 3 || this.tabProducto.gru_pro_codigo === 6) {
                // Verifica si el campo de serie está vacío
                if (!this.tabProducto.id_serie) {
                    // El campo está vacío, devuelve false para indicar que la validación falló
                    return false;
                }
            }
            // Si no se cumple la condición, devuelve true automáticamente sin validar el campo de serie
            return true;
        },
        guardarnuevo() {
            let me = this;
            me.modoEdicion = true;
            const usuariorespo = localStorage.getItem("usuario");
            const usuarioObjeto = JSON.parse(usuariorespo);
            let numeros = 0;
            if (this.tabProducto.year) {
                numeros = this.tabProducto.year;
            } else {
                numeros = this.tabProducto.pro_codigo.replace(/\D/g, '');
            }
            if (numeros == 0 || numeros == '') {
                this.tabProducto.year = 0
            } else {
                this.tabProducto.year = numeros;
            }
            //VALIDACION DE CAMPOS NULOS Y VACIOS
            if (me.tabProducto.pro_codigo === '' || me.tabProducto.pro_codigo === null) {
                this.$vs.notify({
                    text: 'Escriba el código del Producto antes de guardar',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                });
                return;
            }
            if (me.tabProducto.gru_pro_codigo === '' || me.tabProducto.gru_pro_codigo === null) {
                this.$vs.notify({
                    text: 'Seleccione el grupo del producto antes de guardar',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                });
                return;
            }
            if (this.tabProducto.grupo_codigo_para_v3 == '' || this.tabProducto.grupo_codigo_para_v3 === null) {
                this.errorGrupoV3Guardar = true;
                this.$forceUpdate();
                this.$nextTick(() => {
                    me.$vs.notify({
                        text: 'Ingrese el grupo código para v3 antes de guardar',
                        color: 'danger',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    });
                });
                return;
            } else {
                this.errorGrupoV3Guardar = false;
            }
            if (this.tabProducto.grupo_codigo_para_v3 != 1 && this.tabProducto.grupo_codigo_para_v3 != 8) {
                if (this.tabProducto.id_pro_codigo_padre == '' || this.tabProducto.id_pro_codigo_padre === null || this.tabProducto.id_pro_codigo_padre == undefined) {
                    this.errorPadreGuardar = true;
                    this.$forceUpdate();
                    this.$nextTick(() => {
                        me.$vs.notify({
                            text: 'Seleccione el producto padre antes de guardar',
                            color: 'danger',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        });
                    });
                    return;
                } else {
                    this.errorPadreGuardar = false;
                }
            }
            if (!me.tabProducto.pro_nombre || me.tabProducto.pro_nombre.trim() === '') {
                me.$vs.notify({
                    text: 'Debe ingresar el nombre del producto antes de guardar',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                });
                return;
            }
            if (this.validarCampoSerie()) {
                console.log('El campo de serie está lleno. Puedes continuar con el guardado.');
            } else {
                me.$vs.notify({
                    text: 'El campo de serie está vacío. No puedes continuar con el guardado.',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                });
                return;
            }
            if (!me.tabProducto.asignatura_idasignatura) {
                me.$vs.notify({
                    text: 'Debe seleccionar una asignatura antes de guardar',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                });
                return;
            }
            if (!me.tabProducto.pro_descripcion || me.tabProducto.pro_descripcion.trim() === '') {
                me.$vs.notify({
                    text: 'Debe ingresar la descripción del producto antes de guardar',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                });
                return;
            }

            // Asegurar que nombrelibro esté lleno con el nombre del producto
            if (!me.tabProducto.nombrelibro || me.tabProducto.nombrelibro.trim() === '') {
                me.tabProducto.nombrelibro = me.tabProducto.pro_nombre;
            }

            // Asegurar que descripcionlibro esté lleno con la descripción del producto
            if (!me.tabProducto.descripcionlibro || me.tabProducto.descripcionlibro.trim() === '') {
                me.tabProducto.descripcionlibro = me.tabProducto.pro_descripcion;
            }

            // VALIDAR STOCK Y DEPÓSITO
            let pro_reservar = 0;

            // Verificación y ajuste de pro_deposito
            if (this.tabProducto.pro_deposito === 0 || this.tabProducto.pro_deposito === '') {
                this.tabProducto.pro_deposito = 0;
            } else {
                this.tabProducto.pro_deposito = parseFloat(this.tabProducto.pro_deposito);
            }

            // Verificación y ajuste de pro_depositoCalmed
            if (this.tabProducto.pro_depositoCalmed === 0 || this.tabProducto.pro_depositoCalmed === '') {
                this.tabProducto.pro_depositoCalmed = 0;
            } else {
                this.tabProducto.pro_depositoCalmed = parseFloat(this.tabProducto.pro_depositoCalmed);
            }

            // Verificación y ajuste de pro_stock
            if (this.tabProducto.pro_stock === 0 || this.tabProducto.pro_stock === '') {
                this.tabProducto.pro_stock = 0;
            } else {
                this.tabProducto.pro_stock = parseFloat(this.tabProducto.pro_stock);
            }

            // Verificación y ajuste de pro_stockCalmed
            if (this.tabProducto.pro_stockCalmed === 0 || this.tabProducto.pro_stockCalmed === '') {
                this.tabProducto.pro_stockCalmed = 0;
            } else {
                this.tabProducto.pro_stockCalmed = parseFloat(this.tabProducto.pro_stockCalmed);
            }

            // Calcular pro_reservar como la suma de todas las variables
            pro_reservar = this.tabProducto.pro_stock +
                this.tabProducto.pro_stockCalmed +
                this.tabProducto.pro_deposito +
                this.tabProducto.pro_depositoCalmed;

            // Limpiar códigos combo si no es combo
            if (me.tabProducto.ifcombo == 0) {
                me.tabProducto.codigos_combos = ""
                me.tabProducto.codigos_combos_regalado = ""
            }

            // Validar que codigos_combos no termine ni empiece con coma
            if (me.tabProducto.ifcombo == 1 && me.tabProducto.codigos_combos && me.tabProducto.codigos_combos.trim() !== '') {
                if (me.tabProducto.codigos_combos.trim().endsWith(',') || me.tabProducto.codigos_combos.trim().startsWith(',')) {
                    me.$vs.notify({text: 'Los códigos combo no pueden empezar ni terminar con coma (,)', color: 'warning', iconPack: 'feather', icon: 'icon-alert-triangle', time: 5000});
                    return;
                }
            }

            // Validar codigos_combos_regalado antes de guardar
            if (me.tabProducto.ifcombo == 1) {
                const errorRegalado = me.validarCodigosRegalados(me.tabProducto.codigos_combos, me.tabProducto.codigos_combos_regalado);
                if (errorRegalado !== '') {
                    me.$vs.notify({
                        text: errorRegalado,
                        color: 'danger',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle',
                        time: 5000
                    });
                    return;
                }
            }

            let datos = {
                "pro_codigo": me.tabProducto.pro_codigo,
                "gru_pro_codigo": me.tabProducto.gru_pro_codigo,
                "grupo_codigo_para_v3": me.tabProducto.grupo_codigo_para_v3,
                "id_serie": me.tabProducto.id_serie,
                "pro_nombre": me.tabProducto.pro_nombre,
                "pro_descripcion": me.tabProducto.pro_descripcion,
                "pro_iva": me.tabProducto.pro_iva,
                "pro_valor": parseFloat(me.tabProducto.pro_valor),
                "pro_descuento": parseFloat(me.tabProducto.pro_descuento),
                "pro_reservar": parseFloat(pro_reservar),
                "pro_stock": parseFloat(this.tabProducto.pro_stock),
                "pro_deposito": parseFloat(this.tabProducto.pro_deposito),
                "pro_stockCalmed": parseFloat(this.tabProducto.pro_stockCalmed),
                "pro_depositoCalmed": parseFloat(this.tabProducto.pro_depositoCalmed),
                "pro_costo": parseFloat(me.tabProducto.pro_costo),
                "pro_peso": parseFloat(me.tabProducto.pro_peso),
                "nombrelibro": me.tabProducto.nombrelibro,
                "nombre_imprimir": me.tabProducto.nombrelibro,
                "descripcionlibro": me.tabProducto.descripcionlibro,
                "serie": me.tabProducto.serie,
                "weblibro": me.tabProducto.weblibro,
                "weblibro_guia": me.tabProducto.weblibro_guia,
                "pdfsinguia": me.tabProducto.pdfsinguia,
                "pdfconguia": me.tabProducto.pdfconguia,
                "guiadidactica": me.tabProducto.guiadidactica,
                "asignatura_idasignatura": me.tabProducto.asignatura_idasignatura.idasignatura,
                "portada": me.tabProducto.portada,
                "demo": me.tabProducto.demo,
                'ifcombo': me.tabProducto.ifcombo,
                'codigos_combos': me.tabProducto.codigos_combos,
                'codigos_combos_regalado': me.tabProducto.codigos_combos_regalado,
                'id_folleto': me.tabProducto.id_folleto,
                'id_libro_plus': me.tabProducto.id_libro_plus || '',
                "id_serie": me.tabProducto.id_serie,
                "codigo_liquidacion": me.tabProducto.codigo_liquidacion,
                "year": parseInt(me.tabProducto.year),
                "version2": me.tabProducto.version2,
                "s_weblibro": me.tabProducto.s_weblibro,
                "s_pdfsinguia": me.tabProducto.s_pdfsinguia,
                "s_pdfconguia": me.tabProducto.s_pdfconguia,
                "s_guiadidactica": me.tabProducto.s_guiadidactica,
                "s_portada": me.tabProducto.s_portada,
                "c_weblibro": me.tabProducto.c_weblibro,
                "c_pdfsinguia": me.tabProducto.c_pdfsinguia,
                "c_pdfconguia": me.tabProducto.c_pdfconguia,
                "c_guiadidactica": me.tabProducto.c_guiadidactica,
                "c_portada": me.tabProducto.c_portada,
                "user_created": usuarioObjeto.idusuario,
                "id_pro_codigo_padre": this.tabProducto.id_pro_codigo_padre,
            }
            me.$vs.loading()
            this.$http.post(this.$server_url + 'Registrar_modificar_producto_libro', datos)
                .then(res => {
                    me.$vs.loading.close()
                    me.popupGuardar = false
                    me.errorGrupoV3Guardar = false
                    me.errorPadreGuardar = false
                    if (res.data.message) {
                        me.$vs.notify({
                            text: res.data.message,
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-user'
                        })
                    } else {
                        me.$vs.notify({
                            text: 'Guardado con éxito',
                            color: 'success',
                            iconPack: 'feather',
                            icon: 'icon-check'
                        });
                    }
                    me.limpiar()
                })
                .catch(function () {
                    me.$vs.loading.close()
                    if (res.data.message) {
                        me.$vs.notify({
                            text: res.data.message,
                            color: 'danger',
                            iconPack: 'feather',
                            icon: 'icon-x'
                        })
                    } else {
                        me.$vs.notify({
                            text: 'Error al guardar el producto',
                            color: 'danger',
                            iconPack: 'feather',
                            icon: 'icon-x'
                        })
                    }
                })
        },
        //para obtener el listado de los usuarios root
        getUserRoot() {
            let me = this;
            this.$http.get(this.$server_url + 'permisos?permiso=yes&usuario_id=' + me.usuario.idusuario)
                .then(function (res) {
                    if (res.data.status == '1') {
                        me.permisoRoot = true
                    } else {
                        me.permisoRoot = false
                    }
                })
                .catch(function (error) {
                    console.log(error + ' error');
                })
        },
        //para obtener el listado de asignaturas
        getAsignaturas() {
            let me = this;
            me.$vs.loading();
            this.$http.get(this.$server_url + 'listaLibro')
                .then(function (res) {
                    me.Asignaturas = res.data.asignatura
                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    console.log(error + ' error');
                    me.$vs.loading.close()
                })
        },
        //lista de series para usar en el select
        listaSeries() {
            let me = this
            this.$http.get(this.$server_url + `libroserie`).then(res => {
                    me.arregloSeries = res.data.serieslista;
                })
                .catch(function (error) {
                    console.log(error)
                })
        },
        //para ver el libro digital
        async datolibro(data, url) {
            let me = this;
            if (me.loadingLibro) return;

            me.loadingLibro = true;
            let region = localStorage.region
            try {
                const response = await this.$http.get(this.$server_url + 'menu_unidades_libros/' + data.idlibro + '/' + region);
                me.unidadesLibro = response.data;

                localStorage.url = url;
                for (let index = 0; index < me.unidadesLibro.length; index++) {
                    if (index == 0) {
                        localStorage.pag_inicio = me.unidadesLibro[index].pag_inicio
                    }
                    localStorage.pag_fin = me.unidadesLibro[index].pag_fin
                }
                localStorage.vistalibro = 'por_unidad'

                let route = this.$router.resolve({
                    path: '/admin/libro/desgloselibro'
                });
                window.open(route.href, '_blank');

                // Pequeño delay antes de ocultar el overlay para mejor UX
                setTimeout(() => {
                    me.loadingLibro = false;
                }, 500);
            } catch (error) {
                console.error('Error al cargar unidades del libro:', error);
                me.loadingLibro = false;
                me.$vs.notify({
                    text: 'Error al cargar el libro',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                });
            }
        },
        async datolibro_guia(data, url) {
            let me = this;
            if (me.loadingLibro) return;

            me.loadingLibro = true;
            let region = localStorage.region;

            try {
                const response = await this.$http.get(
                    this.$server_url + 'menu_unidades_libros_guia/' + data.idlibro + '/' + region
                );
                me.unidadesLibro = response.data;
                // Guardar URL
                localStorage.url = url;
                // Buscar menor pag_inicio_guia y mayor pag_fin_guia
                let minInicio = null;
                let maxFin = null;
                for (let i = 0; i < me.unidadesLibro.length; i++) {
                    let u = me.unidadesLibro[i];

                    if (u.pag_inicio_guia != null) {
                        if (minInicio === null || u.pag_inicio_guia < minInicio) {
                            minInicio = u.pag_inicio_guia;
                        }
                    }
                    if (u.pag_fin_guia != null) {
                        if (maxFin === null || u.pag_fin_guia > maxFin) {
                            maxFin = u.pag_fin_guia;
                        }
                    }
                }
                if (minInicio !== null) {
                    localStorage.pag_inicio = minInicio;
                }
                if (maxFin !== null) {
                    localStorage.pag_fin = maxFin;
                }
                localStorage.vistalibro = 'por_unidad_guia';
                // Abrir desglose del libro en nueva pestaña
                let route = this.$router.resolve({
                    path: '/admin/libro/desgloselibro'
                });
                window.open(route.href, '_blank');
                // Pequeño delay antes de ocultar el overlay para mejor UX
                setTimeout(() => {
                    me.loadingLibro = false;
                }, 500);
            } catch (error) {
                console.error('Error al cargar unidades del libro con guía:', error);
                me.loadingLibro = false;
                me.$vs.notify({
                    text: 'Error al cargar el libro con guía',
                    color: 'danger',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                });
            }
        },
        //para ver el libro sin guia en el admin
        datopdfsinguia(url) {
            let me = this
            if (url === null || url === 'null') {
                me.$vs.notify({
                    text: 'El PDF sin guía aun no está disponible',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return
            }
            localStorage.pdfsinguia = url;
            let route = this.$router.resolve({
                path: '/admin/libro/pdfsinguia'
            });
            window.open(route.href, '_blank');
        },
        //para ver el libro con guia en el admin
        datopdfconguia(url) {
            let me = this
            if (url === null || url === 'null') {
                me.$vs.notify({
                    text: 'El PDF con guía aun no está disponible',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return
            }
            localStorage.url_guia = url;
            let route = this.$router.resolve({
                path: '/docente/libro/pdfconguia'
            });
            window.open(route.href, '_blank');
        },
        datopdfguiadidactica(url) {
            let me = this
            if (url === null || url === 'null') {
                me.$vs.notify({
                    text: 'La guía didáctica aun no está disponible',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-alert-triangle'
                })
                return
            }
            localStorage.url_guiadid = url;
            let route = this.$router.resolve({
                path: '/docente/libro/pdfguiadidactica'
            });
            window.open(route.href, '_blank');
        },
        //para eliminar el libro
        eliminarLibro() {
            let me = this;
            let formData = new FormData();
            formData.append('idlibro', me.idlibro);
            me.$vs.loading()
            this.$http.post(this.$server_url + 'eliminarLibro', formData)
                .then(res => {
                    me.$vs.loading.close()
                    me.$vs.notify({
                        text: 'Libro desactivado con exito',
                        color: 'success',
                        iconPack: 'feather',
                        icon: 'icon-check'
                    })
                    me.$emit('recharge', true)
                })
        },
        //para activar el libro
        activarLibro() {
            let me = this;
            let formData = new FormData();
            formData.append('idlibro', me.idlibro);
            me.$vs.loading()
            this.$http.post(this.$server_url + 'activarLibro', formData)
                .then(res => {
                    me.$vs.loading.close()
                    me.$vs.notify({
                        text: 'Libro Activado con exito',
                        color: 'success',
                        iconPack: 'feather',
                        icon: 'icon-check'
                    })
                    me.$emit('recharge', true)
                })
        },
        //para abrir el popup de confimacion para eliminar
        openConfirm(idlibro) {
            this.idlibro = idlibro;
            this.$vs.dialog({
                type: 'confirm',
                color: 'danger',
                title: `Confirmación`,
                text: '¿Seguro que quieres desactivar este libro?',
                acceptText: 'Aceptar',
                cancelText: 'Cancelar',
                accept: this.eliminarLibro
            })
        },
        openConfirmActivar(idlibro) {
            this.idlibro = idlibro;
            this.$vs.dialog({
                type: 'confirm',
                color: 'danger',
                title: `Confirmación`,
                text: '¿Seguro que quieres activar este libro?',
                acceptText: 'Aceptar',
                cancelText: 'Cancelar',
                accept: this.activarLibro
            })
        },
        //para guardar las areas
        guardarLibro() {
            let me = this;
            if (me.libro.grupo_codigo_para_v3 == '' || me.libro.grupo_codigo_para_v3 === null) {
                this.errorGrupoV3Editar = true;
                this.$forceUpdate();
                this.$nextTick(() => {
                    me.$vs.notify({
                        text: 'Ingrese el grupo para v3 antes de guardar',
                        color: 'danger',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    })
                });
                return;
            } else {
                this.errorGrupoV3Editar = false;
            }
            if (this.libro.grupo_codigo_para_v3 != 1 && this.libro.grupo_codigo_para_v3 != 8) {
                if (this.libro.id_pro_codigo_padre == '' || this.libro.id_pro_codigo_padre === null || this.libro.id_pro_codigo_padre == undefined) {
                    this.errorPadreEditar = true;
                    this.$forceUpdate();
                    this.$nextTick(() => {
                        me.$vs.notify({
                            text: 'Seleccione el producto padre antes de guardar',
                            color: 'danger',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        });
                    });
                    return;
                } else {
                    this.errorPadreEditar = false;
                }
            }
            if (me.libro.nombrelibro === '' || me.libro.serie == '' || me.serie.year == '') {
                this.$vs.notify({
                    text: 'Debe completar todos los campos antes de guardar',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-check'
                })
                return;
            }
            if (me.libro.nombre_imprimir == "") {
                this.$vs.notify({
                    text: 'Debe ingresar el nombre del libro para imprimir',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-check'
                })
                return;
            }
            if (!me.libro.asignatura_idasignatura) {
                this.$vs.notify({
                    text: 'Debe seleccionar una asignatura antes de guardar',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-check'
                })
                return;
            }
            if (!me.libro.descripcionlibro || me.libro.descripcionlibro.trim() === '') {
                this.$vs.notify({
                    text: 'Debe ingresar la descripción del libro antes de guardar',
                    color: 'warning',
                    iconPack: 'feather',
                    icon: 'icon-check'
                })
                return;
            }
            if (me.libro.ifcombo == 0) {
                me.libro.codigos_combos = ""
                me.libro.codigos_combos_regalado = ""
            }
            if (me.libro.codigos_combos === "" || me.libro.codigos_combos) {} else {
                //no se puede pasar mas de 500 caracteres
                if (me.libro.codigos_combos.length > 500) {
                    this.$vs.notify({
                        text: 'No se puede ingresar mas de 500 caracteres en el campo de codigos combos',
                        color: 'warning',
                        iconPack: 'feather',
                        icon: 'icon-check'
                    })
                    return;
                }
            }
            // Validar que codigos_combos no termine ni empiece con coma
            if (me.libro.ifcombo == 1 && me.libro.codigos_combos && me.libro.codigos_combos.trim() !== '') {
                if (me.libro.codigos_combos.trim().endsWith(',') || me.libro.codigos_combos.trim().startsWith(',')) {
                    me.$vs.notify({text: 'Los códigos combo no pueden empezar ni terminar con coma (,)', color: 'warning', iconPack: 'feather', icon: 'icon-alert-triangle', time: 5000});
                    return;
                }
            }

            // Validar codigos_combos_regalado antes de guardar
            if (me.libro.ifcombo == 1) {
                const errorRegalado = me.validarCodigosRegalados(me.libro.codigos_combos, me.libro.codigos_combos_regalado);
                if (errorRegalado !== '') {
                    me.$vs.notify({
                        text: errorRegalado,
                        color: 'danger',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle',
                        time: 5000
                    });
                    return;
                }
            }
            let formData = new FormData();
            formData.append('idlibro', me.id);
            formData.append('nombrelibro', me.libro.nombrelibro);
            formData.append('nombre_imprimir', me.libro.nombre_imprimir)
            formData.append('descripcionlibro', me.libro.descripcionlibro);
            formData.append('serie', me.libro.serie);
            formData.append('weblibro', me.libro.weblibro);
            formData.append('weblibro_guia', me.libro.weblibro_guia);
            formData.append('pdfsinguia', me.libro.pdfsinguia);
            formData.append('pdfconguia', me.libro.pdfconguia);
            formData.append('guiadidactica', me.libro.guiadidactica);
            formData.append('asignatura_idasignatura', me.libro.asignatura_idasignatura.idasignatura);
            formData.append('portada', me.libro.portada);
            formData.append('demo', me.libro.demo)
            formData.append('ifcombo', me.libro.ifcombo);
            formData.append('codigos_combos', me.libro.codigos_combos || '');
            formData.append('codigos_combos_regalado', me.libro.codigos_combos_regalado || '');
            formData.append('id_folleto', me.libro.id_folleto);
            //para guardar la serie
            formData.append('id_serie', me.serie.nombre_serie.id_serie);
            formData.append('codigo_liquidacion', me.serie.codigo_liquidacion);
            formData.append('year', me.serie.year);
            formData.append('version2', me.serie.version2);
            formData.append('id_libro_plus', me.serie.id_libro_plus || '');
            //PRODUCTO
            formData.append('grupo_codigo_para_v3', me.libro.grupo_codigo_para_v3);
            formData.append('id_pro_codigo_padre', me.libro.id_pro_codigo_padre || '');
            me.$vs.loading()
            this.$http.post(this.$server_url + 'guardarLibro', formData)
            .then(function (res) {
                me.$vs.loading.close()
                if (res.data.status == 1) {
                    me.$vs.notify({
                        text: res.data.message,
                        color: 'primary',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    })
                    me.popupGuardarLibro = false
                    me.errorGrupoV3Editar = false
                    me.errorPadreEditar = false
                    if (me.id == 0) {
                        me.$emit('nuevoLibro', me.libro.nombrelibro)
                    } else {
                        me.$emit('recharge', true)
                    }
                    me.limpiar()
                }else{
                    me.$vs.notify({
                        text: res.data.message,
                        color: 'danger',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle',
                        time: 7000
                    })
                }
            })
            .catch(function (error) {
                console.log(error)
                me.$vs.loading.close()
            })
        },
        //para editar los campos
        openModalEditar(data = {}) {
            let me = this;
            me.serieFolletoSelected = '';
            me.serieLibroPlusSelected = '';
            me.arrayFolletos = [];
            me.arrayLibroPlus = [];
            // Resetear errores
            me.errorGrupoV3Editar = false;
            me.errorPadreEditar = false;
            //llenar la data en los campos
            me.id = data.idlibro;
            me.libro.nombrelibro = data.nombrelibro;
            me.libro.nombre_imprimir = data.nombre_imprimir
            me.libro.descripcionlibro = data.descripcionlibro;
            me.libro.serie = data.serie;
            me.libro.weblibro = data.weblibro;
            me.libro.weblibro_guia = data.weblibro_guia;
            me.libro.pdfsinguia = data.pdfsinguia;
            me.libro.pdfconguia = data.pdfconguia;
            me.libro.portada = data.portada;
            if (data.guiadidactica == null || data.guiadidactica == "null" || data.guiadidactica == "0") {
                me.libro.guiadidactica = "";
            } else {
                me.libro.guiadidactica = data.guiadidactica;
            }
            if (data.year == null || data.year == "null" || data.year == "0") {
                me.serie.year = "";
            } else {
                me.serie.year = data.year;
            }
            if (data.version == null || data.version == "null" || data.version == "0") {
                me.serie.version2 = "";
            } else {
                me.serie.version2 = data.version;
            }
            me.libro.asignatura_idasignatura = {
                idasignatura: data.asignatura_idasignatura,
                nombreasignatura: data.asignatura
            };
            //para  editar la tabla serie
            me.serie.nombre_serie = {
                id_serie: data.id_serie,
                nombre_serie: data.nombre_serie
            };
            me.serie.codigo_liquidacion = data.codigo_liquidacion;
            me.serie.id_libro_plus = data.id_libro_plus
            //DATOS LIBRO SIERRA
            me.libro.s_weblibro = data.s_weblibro
            me.libro.s_pdfsinguia = data.s_pdfsinguia
            me.libro.s_pdfconguia = data.s_pdfconguia
            me.libro.s_guiadidactica = data.s_guiadidactica
            me.libro.s_portada = data.s_portada
            me.libro.demo = data.demo
            me.libro.ifcombo = data.ifcombo
            me.libro.id_folleto = data.id_folleto
            //DATOS LIBRO COSTA
            me.libro.c_weblibro = data.c_weblibro
            me.libro.c_pdfsinguia = data.c_pdfsinguia
            me.libro.c_pdfconguia = data.c_pdfconguia
            me.libro.c_guiadidactica = data.c_guiadidactica
            me.libro.c_portada = data.c_portada
            // producto
            me.libro.codigos_combos = data.codigos_combos
            me.libro.codigos_combos_regalado = data.codigos_combos_regalado
            me.libro.grupo_codigo_para_v3 = data.grupo_codigo_para_v3
            me.libro.id_pro_codigo_padre = data.id_pro_codigo_padre || ''
            me.popupGuardarLibro = true;
            me.modoEdicion = true;

            // Cargar folletos si existe folleto_id_serie
            if (data.folleto_id_serie) {
                me.serieFolletoSelected = data.folleto_id_serie;
                me.f_getFolletoXSerie(false); // false = no limpiar folleto en edición
            }
            // Cargar libro plus si existe libro_plus_id_serie
            if (data.libro_plus_id_serie) {
                me.serieLibroPlusSelected = data.libro_plus_id_serie;
                me.f_getLibroPlusXSerie(false); // false = no limpiar libro plus en edición
            }
        },
        //para ver el libro serie especifico
        verLibroSerie(data = {}) {
            let me = this;
            me.popupVerSerie = true
            me.$vs.loading();
            this.$http.get(this.$server_url + 'verLibroSerie?idlibro=' + data.idlibro)
                .then(res => {
                    me.lsiniciales = res.data[0].iniciales;
                    me.lsnombre = res.data[0].nombre
                    me.lscodigo_liquidacion = res.data[0].codigo_liquidacion
                    me.lsyear = res.data[0].year
                    me.lsversion = res.data[0].version
                    me.lsnombre_serie = res.data[0].nombre_serie
                    me.$vs.loading.close();
                })
                .catch(function (error) {
                    console.log(error)
                    me.$vs.loading.close();
                })
        },
        //para limpiar los campos
        limpiar() {
            let me = this;
            me.id = 0
            me.libro.nombrelibro = "";
            me.libro.nombre_imprimir = "";
            me.libro.descripcionlibro = "";
            me.libro.weblibro = "";
            me.libro.weblibro_guia = "";
            me.libro.pdfsinguia = "";
            me.libro.pdfconguia = "";
            me.libro.guiadidactica = "";
            me.libro.serie = "0";
            me.libro.asignatura_idasignatura = "";
            me.libro.portada = "portada.png"
            me.libro.demo = ""
            me.libro.ifcombo = 0
            me.libro.codigos_combos = ""
            me.libro.codigos_combos_regalado = ""
            me.libro.grupo_codigo_para_v3 = ""
            me.libro.id_pro_codigo_padre = ""
            me.libro.id_folleto = ""
            //para limpiar la tabla serie
            me.serie.nombre_serie = "";
            me.serie.iniciales = "";
            me.serie.codigo_liquidacion = "";
            me.serie.year = "";
            me.serie.version2 = "";
            me.serie.id_libro_plus = "";
            //DATOS LIBRO SIERRA
            me.libro.s_weblibro = ""
            me.libro.s_pdfsinguia = ""
            me.libro.s_pdfconguia = ""
            me.libro.s_guiadidactica = ""
            me.libro.s_portada = "portada.png"
            //DATOS LIBRO COSTA
            me.libro.c_weblibro = ""
            me.libro.c_pdfsinguia = ""
            me.libro.c_pdfconguia = ""
            me.libro.c_guiadidactica = ""
            me.libro.c_portada = "portada.png"
            me.tabProducto.pro_codigo = ""
            me.tabProducto.gru_pro_codigo = ""
            me.tabProducto.grupo_codigo_para_v3 = ""
            me.tabProducto.id_pro_codigo_padre = ""
            me.tabProducto.pro_costo = null
            me.tabProducto.pro_descripcion = ""
            me.tabProducto.pro_descuento = ""
            me.tabProducto.pro_iva = null
            me.tabProducto.pro_nombre = ""
            me.tabProducto.pro_peso = ""
            me.tabProducto.pro_stock = ""
            me.tabProducto.pro_deposito = ""
            me.tabProducto.pro_stockCalmed = ""
            me.tabProducto.pro_depositoCalmed = ""
            me.tabProducto.pro_valor = ""
            // Resetear errores
            me.errorGrupoV3Guardar = false
            me.errorGrupoV3Editar = false
            me.errorPadreGuardar = false
            me.errorPadreEditar = false
            me.tabProducto.id_serie = ""
            me.tabProducto.nombre_imprimir = "";
            me.tabProducto.descripcionlibro = "";
            me.tabProducto.weblibro = "";
            me.tabProducto.weblibro_guia = "";
            me.tabProducto.pdfsinguia = "";
            me.tabProducto.pdfconguia = "";
            me.tabProducto.guiadidactica = "";
            me.tabProducto.serie = "0";
            me.tabProducto.asignatura_idasignatura = "";
            me.tabProducto.portada = "portada.png"
            me.tabProducto.demo = ""
            me.tabProducto.s_weblibro = ""
            me.tabProducto.s_pdfsinguia = ""
            me.tabProducto.s_pdfconguia = ""
            me.tabProducto.s_guiadidactica = ""
            me.tabProducto.s_portada = "portada.png"
            me.tabProducto.c_weblibro = ""
            me.tabProducto.c_pdfsinguia = ""
            me.tabProducto.c_pdfconguia = ""
            me.tabProducto.c_guiadidactica = ""
            me.tabProducto.c_portada = "portada.png"
            me.tabProducto.version2 = ""
            me.tabProducto.ifcombo = 0
            me.tabProducto.codigos_combos = ""
            me.tabProducto.codigos_combos_regalado = ""
            me.tabProducto.id_folleto = ""
            me.tabProducto.id_libro_plus = ""
            //limpiar folletos
            me.serieFolletoSelected = ""
            me.arrayFolletos = []
            // limpiar libro plus
            me.serieLibroPlusSelected = ""
            me.arrayLibroPlus = []
        },
        getLinksLibros() {
            let me = this
            me.$vs.loading();
            me.$http.get(this.$server_url + 'get_links_libro/' + me.idlibro)
                .then(res => {
                    me.links = res.data
                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    me.$vs.loading.close()
                })
        },
        guardarLink() {
            let me = this
            me.$vs.loading();
            let formData = new FormData();
            formData.append('id_libro', me.idlibro);
            formData.append('pag_ini', me.link.pag_ini);
            formData.append('pag_fin', me.link.pag_fin);
            formData.append('fecha_ini', me.link.fecha_inicio);
            formData.append('fecha_fin', me.link.fecha_caducidad);
            me.$http.post(this.$server_url + 'guardar_link_libro', formData)
                .then(res => {
                    me.getLinksLibros();
                    me.$vs.loading.close()
                    me.$vs.notify({
                        text: 'Link guardado con éxito',
                        color: 'success',
                        iconPack: 'feather',
                        icon: 'icon-check'
                    })
                })
                .catch(function (error) {
                    me.$vs.loading.close()
                })
        },
        copiarCodigo(codigo) {
            let me = this
            const avisar = (ok) => {
                me.$vs.notify({
                    text: ok ? 'Código copiado: ' + codigo : 'No se pudo copiar el código',
                    color: ok ? 'success' : 'warning',
                    iconPack: 'feather',
                    icon: ok ? 'icon-check' : 'icon-alert-triangle'
                })
            }
            if (navigator.clipboard && window.isSecureContext) {
                navigator.clipboard.writeText(codigo).then(() => avisar(true)).catch(() => avisar(false))
                return
            }
            const aux = document.createElement('input')
            aux.setAttribute('value', codigo)
            document.body.appendChild(aux)
            aux.select()
            let ok = false
            try { ok = document.execCommand('copy') } catch (e) { ok = false }
            document.body.removeChild(aux)
            avisar(ok)
        },
        copiarLink(item) {
            let me = this
            let host = location.protocol + '//' + location.hostname + ':' + location.port
            let ruta = host + '/libro_free/' + item.pag_ini + '4.3' + item.pag_fin + '4.3' + item.fecha_ini + '4.3' + item.fecha_fin + '4.3' + item.weblibro
            var aux = document.createElement("input");
            console.log('ruta', ruta)
            aux.setAttribute("value", ruta);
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
        handleGrupoV3Guardar(selectedItem) {
            // Resetear el error cuando se selecciona un valor
            if (selectedItem !== null && selectedItem !== '') {
                this.errorGrupoV3Guardar = false;
            }
        },
        handleGrupoV3Editar(selectedItem) {
            // Resetear el error cuando se selecciona un valor
            if (selectedItem !== null && selectedItem !== '') {
                this.errorGrupoV3Editar = false;
            }
        },
        handlePadreGuardar(selectedItem) {
            // Resetear el error cuando se selecciona un valor
            if (selectedItem !== null && selectedItem !== '') {
                this.errorPadreGuardar = false;
            }
        },
        handlePadreEditar(selectedItem) {
            // Resetear el error cuando se selecciona un valor
            if (selectedItem !== null && selectedItem !== '') {
                this.errorPadreEditar = false;
            }
        },
        f_getFolletoXSerie(limpiarFolleto = true) {
            let me = this
            me.$vs.loading();

            // Limpiar selección de folleto al cambiar de serie solo si no es edición
            if (limpiarFolleto) {
                me.tabProducto.id_folleto = '';
                me.libro.id_folleto = '';
            }
            const params = {
                id_serie: me.serieFolletoSelected
            }
            me.$http.get(this.$server_url + 'librosPorSerie', {
                    params
                })
                .then(res => {
                    me.arrayFolletos = res.data.filter(libro =>
                        libro.nombrelibro.toLowerCase().includes('folleto')
                    );

                    // Mostrar mensaje si no se encontraron folletos
                    if (me.arrayFolletos.length === 0) {
                        me.$vs.notify({
                            text: 'No se encontraron folletos para la serie seleccionada',
                            color: 'warning',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        });
                    }

                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    me.$vs.loading.close()
                    me.$vs.notify({
                        text: 'Error al cargar los folletos',
                        color: 'danger',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    });
                })
        },
        f_getLibroPlusXSerie(limpiarPlus = true) {
            let me = this
            me.$vs.loading();

            // Limpiar selección de libro plus al cambiar de serie solo si no es edición
            if (limpiarPlus) {
                me.tabProducto.id_libro_plus = '';
                me.serie.id_libro_plus = '';
            }

            const params = {
                id_serie: me.serieLibroPlusSelected
            }
            me.$http.get(this.$server_url + 'librosPorSerie', {
                    params
                })
                .then(res => {
                    me.arrayLibroPlus = res.data.filter(libro =>
                        libro.nombrelibro.toLowerCase().includes('plus')
                    );

                    // Mostrar mensaje si no se encontraron libros plus
                    if (me.arrayLibroPlus.length === 0) {
                        me.$vs.notify({
                            text: 'No se encontraron libros plus para la serie seleccionada',
                            color: 'warning',
                            iconPack: 'feather',
                            icon: 'icon-alert-triangle'
                        });
                    }

                    me.$vs.loading.close()
                })
                .catch(function (error) {
                    me.$vs.loading.close()
                    me.$vs.notify({
                        text: 'Error al cargar los libros plus',
                        color: 'danger',
                        iconPack: 'feather',
                        icon: 'icon-alert-triangle'
                    });
                })
        },
        exportarExcel() {
            import('@/vendor/Export2Excel').then(excel => {
                const tHeader = ['Libro', 'Nombre Imprimir', 'Descripción', 'Serie', 'Código', 'Weblibro', 'Sin Guía', 'Con Guía', 'Guía Didáctica', 'Estado'];
                const filterVal = ['nombrelibro', 'nombre_imprimir', 'descripcionlibro', 'nombre_serie', 'codigo_liquidacion', 'weblibro', 'pdfsinguia', 'pdfconguia', 'guiadidactica', 'estado'];

                const data = this.arreglosLibros.map(libro => {
                    return {
                        nombrelibro: libro.nombrelibro || '',
                        nombre_imprimir: libro.nombre_imprimir || '',
                        descripcionlibro: libro.descripcionlibro || '',
                        nombre_serie: libro.nombre_serie || '',
                        codigo_liquidacion: libro.codigo_liquidacion || '',
                        weblibro: libro.weblibro || 'No disponible',
                        pdfsinguia: libro.pdfsinguia || 'No disponible',
                        pdfconguia: libro.pdfconguia || 'No disponible',
                        guiadidactica: libro.guiadidactica || 'No disponible',
                        estado: libro.Estado_idEstado == '1' ? 'Activado' : 'Desactivado'
                    };
                });

                const list = data.map(v => filterVal.map(j => v[j]));
                const fecha = new Date().toISOString().slice(0, 10);

                excel.export_json_to_excel({
                    header: tHeader,
                    data: list,
                    filename: `Libros_${fecha}`,
                    autoWidth: true,
                    bookType: 'xlsx'
                });

                this.$vs.notify({
                    title: 'Exportación exitosa',
                    text: 'Los datos se han exportado correctamente',
                    color: 'success',
                    icon: 'icon-check'
                });
            }).catch(error => {
                console.error('Error al exportar:', error);
                this.$vs.notify({
                    title: 'Error',
                    text: 'No se pudo exportar el archivo',
                    color: 'danger',
                    icon: 'icon-alert-triangle'
                });
            });
        },
    },
    created() {
        this.usuario = JSON.parse(localStorage.getItem("usuario"))
        this.getAsignaturas();
        this.listaSeries();
        localStorage.vistalibro = 'todo'
        this.getUserRoot()
    },
    mounted() {
        let me = this
        if (me.usuario.id_group == 1) {
            me.userAdmin = true
        } else {
            me.userAdmin = false
        }
        me.GetGrupoProducto_limitadov3()
        me.f_getTextosSinCombos()
    },
}
</script>

<style>
.enlace {
    cursor: pointer;
    transition: 1s ease all;
    margin-top: 20px !important;
}

.enlace:hover {
    text-decoration: underline;
    color: #63B8EC;
}

.input-error {
    border: 2px solid red !important;
}

.input-error /deep/ .vs__control {
    border-color: red !important;
    box-shadow: 0 0 5px rgba(255, 0, 0, 0.3) !important;
}

.input-error /deep/ .vs__dropdown-toggle {
    border: 2px solid red !important;
    box-shadow: 0 0 5px rgba(255, 0, 0, 0.3) !important;
}

/* Loading Overlay Styles */
.loading-overlay {
    position: fixed !important;
    top: 0 !important;
    left: 0 !important;
    width: 100vw !important;
    height: 100vh !important;
    background-color: rgba(0, 0, 0, 0.85) !important;
    display: flex !important;
    justify-content: center !important;
    align-items: center !important;
    z-index: 999999 !important;
    backdrop-filter: blur(5px);
}

.loading-content {
    background: linear-gradient(135deg, #046AE7 0%, #0553b8 100%);
    border-radius: 20px;
    padding: 50px 60px;
    text-align: center;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
    max-width: 500px;
    animation: fadeInScale 0.3s ease-out;
}

.loading-spinner {
    margin-bottom: 25px;
    color: #fff;
}

.loading-title {
    color: #fff;
    font-size: 28px;
    font-weight: 700;
    margin-bottom: 10px;
    text-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.loading-subtitle {
    color: rgba(255, 255, 255, 0.9);
    font-size: 16px;
    margin-bottom: 30px;
}

.loading-bar {
    width: 100%;
    height: 6px;
    background-color: rgba(255, 255, 255, 0.3);
    border-radius: 10px;
    overflow: hidden;
}

.loading-bar-fill {
    height: 100%;
    background: linear-gradient(90deg, #fff, rgba(255, 255, 255, 0.7), #fff);
    background-size: 200% 100%;
    animation: shimmer 1.5s infinite;
    border-radius: 10px;
}

.disabled-link {
    opacity: 0.5;
    cursor: not-allowed !important;
    pointer-events: none;
}

@keyframes fadeInScale {
    from {
        opacity: 0;
        transform: scale(0.9);
    }

    to {
        opacity: 1;
        transform: scale(1);
    }
}

@keyframes pulse {

    0%,
    100% {
        opacity: 1;
        transform: scale(1);
    }

    50% {
        opacity: 0.7;
        transform: scale(1.1);
    }
}

@keyframes shimmer {
    0% {
        background-position: -200% 0;
    }

    100% {
        background-position: 200% 0;
    }
}

@keyframes spin {
    0% {
        transform: rotate(0deg);
    }

    100% {
        transform: rotate(360deg);
    }
}

/* ========================================
   TOOLBAR DE LIBROS
   ======================================== */

.libros-toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    padding: 6px 0 4px 0;
    border-bottom: 1px solid rgba(0,0,0,0.06);
    margin-bottom: 10px;
}

.libros-toolbar .toolbar-btn {
    margin: 0 !important;
}

/* Fila que contiene el filtro */
.libros-filter-row {
    padding-bottom: 8px;
}

/* ========================================
   FILTRO PALABRAS EXCLUIDAS
   ======================================== */

.palabras-excluidas-wrapper {
    width: 100%;
    max-width: 600px;
    background: rgba(255, 255, 255, 0.03);
    border: 1.5px solid rgba(4, 106, 231, 0.25);
    border-radius: 10px;
    padding: 10px 12px 8px 12px;
    margin-bottom: 8px;
    transition: border-color 0.25s ease, box-shadow 0.25s ease;
}

.palabras-excluidas-wrapper:focus-within {
    border-color: rgba(4, 106, 231, 0.6);
    box-shadow: 0 0 0 3px rgba(4, 106, 231, 0.1);
}

/* --- Header row --- */
.palabras-excluidas-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 6px;
    gap: 8px;
}

.palabras-excluidas-label {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 11.5px;
    font-weight: 600;
    color: #626262;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    user-select: none;
}

.palabras-excluidas-icon {
    font-size: 13px;
    color: #046AE7;
}

/* Badge contador */
.palabras-badge {
    display: inline-flex;
    align-items: center;
    background: linear-gradient(135deg, #046AE7, #4d9bf0);
    color: #fff;
    font-size: 10px;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 20px;
    letter-spacing: 0.02em;
    animation: badgePop 0.2s ease;
}

@keyframes badgePop {
    from { transform: scale(0.7); opacity: 0; }
    to   { transform: scale(1);   opacity: 1; }
}

/* Botón limpiar todo */
.palabras-clear-btn {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    background: none;
    border: 1px solid rgba(234, 84, 85, 0.4);
    color: #ea5455;
    font-size: 11px;
    font-weight: 600;
    padding: 3px 9px;
    border-radius: 6px;
    cursor: pointer;
    transition: background 0.2s, color 0.2s, border-color 0.2s, transform 0.15s;
    white-space: nowrap;
}

.palabras-clear-btn:hover {
    background: #ea5455;
    color: #fff;
    border-color: #ea5455;
    transform: translateY(-1px);
}

.palabras-clear-btn:active {
    transform: translateY(0);
}

.palabras-clear-btn i {
    font-size: 12px;
}

/* Select overrides */
.palabras-excluidas-select .vs__dropdown-toggle {
    border: none !important;
    border-bottom: 1.5px solid rgba(4, 106, 231, 0.3) !important;
    border-radius: 0 !important;
    padding: 0 2px 2px 2px !important;
    background: transparent !important;
    box-shadow: none !important;
    transition: border-color 0.2s;
}

.palabras-excluidas-select .vs__dropdown-toggle:hover {
    border-bottom-color: rgba(4, 106, 231, 0.7) !important;
}

.palabras-excluidas-select .vs__selected {
    background: linear-gradient(135deg, #046AE7, #4d9bf0) !important;
    color: #fff !important;
    border: none !important;
    border-radius: 5px !important;
    font-size: 11.5px !important;
    padding: 2px 6px !important;
    margin: 2px 3px !important;
}

.palabras-excluidas-select .vs__deselect svg {
    fill: rgba(255,255,255,0.85) !important;
}

.palabras-excluidas-select .vs__search::placeholder {
    color: #aaa;
    font-size: 12px;
}

.palabras-excluidas-select .vs__search {
    font-size: 12px;
}

/* Hint de ayuda */
.palabras-excluidas-hint {
    margin: 6px 0 0 0;
    font-size: 12.5px;
    color: #888;
    line-height: 1.6;
    display: block;
    background: rgba(4, 106, 231, 0.05);
    border-radius: 5px;
    padding: 5px 8px;
}

.palabras-excluidas-hint i {
    font-size: 12px;
    color: #046AE7;
    display: inline-block;
    vertical-align: middle;
    margin-right: 3px;
}

.palabras-excluidas-hint kbd {
    display: inline-block;
    background: #e6f0fd;
    color: #0553b8;
    border: 1px solid #b3d1f9;
    border-radius: 3px;
    padding: 0 4px;
    font-size: 10px;
    font-family: monospace;
    line-height: 1.5;
}

</style>

<style>
/* ============================================================
   Libros: lista y modales (mismo patron visual que Movimientos, Pre-facturas y Empresas)
   Sin scoped: los popups de Vuesax se mueven al body.
   ============================================================ */
.lb, .lb-popup {
    --lb-primario: #046AE7;
    --lb-primario-suave: #e6f0fd;
    --lb-borde: #e8eaf1;
    --lb-texto: #2c3e50;
    --lb-muted: #8a91a5;
}

/* Barra superior de la lista */
.lb-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    margin-bottom: 14px;
}
.lb-toolbar-der { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }
.lb-contador {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 7px 16px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 800;
    color: var(--lb-primario);
    background: var(--lb-primario-suave);
    border: 1px solid #c3dafb;
}
.lb-btn-nuevo, .lb-btn-sec, .lb-btn-principal, .lb-btn-cancelar {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 10px 20px;
    border: none;
    border-radius: 10px;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
    transition: transform .1s, box-shadow .15s, background .15s;
}
.lb-btn-nuevo, .lb-btn-principal {
    color: #fff;
    background: #28c76f;
    box-shadow: 0 6px 16px rgba(40, 199, 111, .3);
}
.lb-btn-nuevo:hover, .lb-btn-principal:hover { transform: translateY(-1px); box-shadow: 0 8px 18px rgba(40, 199, 111, .38); }
.lb-btn-sec {
    color: #1f9d57;
    background: #e5f8ed;
    border: 1px solid #bfe8cf;
}
.lb-btn-sec:hover { transform: translateY(-1px); box-shadow: 0 4px 10px rgba(34, 41, 47, .14); }
.lb-btn-cancelar {
    color: #d97706;
    background: #fff4e5;
    border: 1px solid #fadcb0;
}
.lb-btn-cancelar:hover { background: #ffe9c9; }

/* Tabla: filas tipo tarjeta */
.lb-tabla .vs-table--tbody-table {
    border-collapse: separate;
    border-spacing: 0 12px;
}
.lb-tabla .vs-table--thead th,
.lb-tabla .vs-table--thead .vs-table--thead-th {
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: .06em;
    color: var(--lb-muted);
}
.lb-tabla .vs-table--tbody-table tbody tr { box-shadow: none; background: transparent; }
.lb-tabla .vs-table--tbody-table tbody tr td {
    background: #ffffff;
    border-top: 1px solid var(--lb-borde);
    border-bottom: 1px solid var(--lb-borde);
    padding: 14px 12px;
    vertical-align: top;
}
.lb-tabla .vs-table--tbody-table tbody tr td:first-child {
    border-left: 4px solid #046AE7;
    border-top-left-radius: 12px;
    border-bottom-left-radius: 12px;
}
.lb-tabla .vs-table--tbody-table tbody tr td:last-child {
    border-right: 1px solid var(--lb-borde);
    border-top-right-radius: 12px;
    border-bottom-right-radius: 12px;
}
.lb-tabla .vs-table--tbody-table tbody tr:hover td { background: #f6f9fe; }
.lb-tabla tr.lb-fila-activa td:first-child { border-left-color: #28c76f; }
.lb-tabla tr.lb-fila-inactiva td:first-child { border-left-color: #ea5455; }
.lb-tabla tr.lb-fila-inactiva td { opacity: .8; }

/* Libro */
.lb-codigo {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
    padding: 4px 12px;
    border: 1px solid #c3dafb;
    border-radius: 8px;
    font-family: Consolas, Menlo, monospace;
    font-size: 13px;
    font-weight: 800;
    letter-spacing: .03em;
    color: #046AE7;
    background: #eef5fe;
    cursor: pointer;
    transition: background .15s, border-color .15s, box-shadow .15s;
}
.lb-codigo:hover { background: #dbe9fc; border-color: #9cc3f2; box-shadow: 0 2px 8px rgba(4, 106, 231, .2); }
.lb-codigo:active { background: #c3dafb; }
.lb-codigo-copiar { font-size: 12px; opacity: .45; transition: opacity .15s; }
.lb-codigo:hover .lb-codigo-copiar { opacity: 1; }
.lb-codigo-vacio { color: #8a91a5; background: #f3f4f8; border-color: #e8eaf1; font-weight: 700; cursor: default; }
.lb-pill-serie { font-size: 11px; padding: 3px 12px; }
.lb-libro-nombre { font-size: 14px; font-weight: 800; line-height: 1.3; color: var(--lb-texto); }
.lb-tags { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0 10px; }
.lb-pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3px 10px;
    border-radius: 999px;
    font-size: 10.5px;
    font-weight: 700;
    line-height: 1.4;
}
.lb-pill-gris { color: #6b7280; background: #f3f4f8; }
.lb-pill-verde { color: #fff; background: #15803d; }
.lb-pill-lila { color: var(--lb-primario); background: var(--lb-primario-suave); }
.lb-pill-azul { color: #fff; background: #046AE7; }
.lb-pill-naranja { color: #fff; background: #c2570c; }
.lb-meta { display: flex; flex-direction: column; gap: 4px; }
.lb-kv {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 6px;
    padding: 4px 0;
    border-bottom: 1px dashed #eceef5;
    font-size: 12.5px;
    line-height: 1.4;
}
.lb-meta .lb-kv:last-child { border-bottom: none; }
.lb-k {
    font-size: 10.5px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: .04em;
    color: #6b84a8;
}
.lb-enlace .lb-k { white-space: nowrap; }
.lb-v { color: #1b2433; font-weight: 600; word-break: break-word; }
.lb-mono { font-family: Consolas, Menlo, monospace; font-size: 12px; }
.lb-falta { color: #d12e2e; font-weight: 600; font-size: 12px; }

/* Archivos y enlaces */
.lb-enlaces { display: flex; flex-direction: column; gap: 6px; }
.lb-enlace {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 6px;
    padding: 6px 10px;
    border: 1px solid var(--lb-borde);
    border-radius: 9px;
    background: #fbfbfe;
    font-size: 12px;
    cursor: pointer;
    transition: border-color .15s, background .15s;
}
.lb-enlace:hover { border-color: #046AE7; background: var(--lb-primario-suave); }
.lb-enlace i { width: 14px; text-align: center; color: #a3a9bd; font-size: 11px; }
.lb-enlace .lb-v { color: #3b6fd8; }

/* Portadas */
.lb-portadas { display: flex; flex-wrap: wrap; gap: 10px; }
.lb-portada { display: flex; flex-direction: column; align-items: center; gap: 4px; cursor: pointer; }
.lb-portada img {
    width: 56px;
    height: 76px;
    object-fit: cover;
    border: 1px solid var(--lb-borde);
    border-radius: 8px;
    background: #fff;
    box-shadow: 0 2px 8px rgba(34, 41, 47, .1);
    transition: transform .1s, box-shadow .15s;
}
.lb-portada:hover img { transform: translateY(-2px); box-shadow: 0 6px 14px rgba(34, 41, 47, .18); }
.lb-portada small { font-size: 10px; font-weight: 700; color: var(--lb-muted); }

/* Estado */
.lb-estado {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 12px;
    border-radius: 999px;
    font-size: 11.5px;
    font-weight: 700;
    color: var(--c);
    background: #fff;
    border: 1px solid var(--c);
}

/* Acciones */
.lb-acciones { display: flex; flex-direction: column; gap: 7px; min-width: 130px; }
.lb-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    width: 100%;
    padding: 8px 12px;
    border: 1px solid transparent;
    border-radius: 9px;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
    transition: transform .1s, box-shadow .15s, background .15s;
}
.lb-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 10px rgba(34, 41, 47, .14); }
.lb-btn-inline { width: auto; display: inline-flex; }
.lb-btn-verde { background: #e5f8ed; color: #1f9d57; border-color: #bfe8cf; }
.lb-btn-lila { background: var(--lb-primario-suave); color: var(--lb-primario); border-color: #c3dafb; }
.lb-btn-naranja { background: #fff4e5; color: #d97706; border-color: #fadcb0; }
.lb-btn-rojo { background: #fff; color: #d12e2e; border-color: #f3c0c0; }
.lb-btn-rojo:hover { background: #fde8e8; }
.lb-btn-oscuro { background: #f3f4f8; color: #2c3e50; border-color: #e0e3ec; }
.lb-nota { margin-top: 4px; font-size: 11px; color: var(--lb-muted); }

/* ---------- Modales ---------- */
.lb-popup .vs-popup {
    width: 1000px;
    max-width: 96vw;
    border-radius: 16px;
    overflow: visible;
}
.lb-popup.lb-popup-chico .vs-popup { width: 520px; }
.lb-popup .vs-popup--header {
    position: relative;
    min-height: 52px;
    padding-right: 60px;
    border-radius: 16px 16px 0 0;
    background: #046AE7;
}
.lb-popup .vs-popup--title { width: 100%; }
.lb-popup .vs-popup--title h3 { color: #fff; font-weight: 800; font-size: 16px; }
.lb-popup .vs-popup--close {
    position: absolute !important;
    top: 50% !important;
    right: 14px !important;
    transform: translateY(-50%) !important;
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    background: #fff;
    color: #046AE7;
    box-shadow: 0 2px 8px rgba(0, 0, 0, .25);
    cursor: pointer;
    z-index: 5;
    transition: background .15s, transform .15s;
}
.lb-popup .vs-popup--close:hover { background: #fde8e8; color: #d12e2e; transform: translateY(-50%) scale(1.08) !important; }
.lb-popup .vs-popup--content {
    max-height: 78vh;
    padding: 18px 20px;
    border-radius: 0 0 16px 16px;
    background: #f7f7fb;
}

/* Secciones tipo tarjeta */
.lb-sec {
    margin-bottom: 14px;
    padding: 16px 18px;
    background: #fff;
    border: 1px solid var(--lb-borde);
    border-radius: 14px;
    box-shadow: 0 4px 18px rgba(34, 41, 47, .05);
}
.lb-sec-titulo {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 14px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--lb-borde);
    font-size: 12px;
    font-weight: 800;
    letter-spacing: .06em;
    text-transform: uppercase;
    color: var(--lb-primario);
}
.lb-subtitulo {
    margin: 14px 0 10px;
    font-size: 11px;
    font-weight: 800;
    letter-spacing: .05em;
    text-transform: uppercase;
    color: var(--lb-muted);
}
.lb-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 16px; }
.lb-grid-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.lb-full { grid-column: 1 / -1; }
.lb-sep { margin-top: 14px; }
.lb-campo label {
    display: block;
    margin-bottom: 5px;
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: .05em;
    text-transform: uppercase;
    color: var(--lb-muted);
}
.lb-formato { text-transform: none; letter-spacing: 0; font-weight: 500; margin-left: 6px; }
.lb-input {
    width: 100%;
    height: 42px;
    padding: 0 14px;
    font-size: 13px;
    color: var(--lb-texto);
    border: 1px solid #e0e3ec;
    border-radius: 10px;
    background: #fbfbfe;
    outline: none;
    transition: border-color .15s, box-shadow .15s, background .15s;
}
.lb-input:focus {
    border-color: #046AE7;
    box-shadow: 0 0 0 3px rgba(4, 106, 231, .15);
    background: #fff;
}
.lb-bloqueado { background: #f1f2f7; color: #6b7280; cursor: not-allowed; }
.lb-popup .vs__dropdown-toggle {
    min-height: 42px;
    border: 1px solid #e0e3ec;
    border-radius: 10px;
    background: #fbfbfe;
}
.lb-error { display: block; margin-top: 4px; font-size: 11.5px; color: #d12e2e; }
.lb-ok { display: block; margin-top: 4px; font-size: 11.5px; color: #1f9d57; }
.lb-ayuda { display: block; margin-top: 4px; font-size: 11px; color: #d12e2e; }
.lb-chequeo { margin-top: 6px; font-size: 11.5px; }
.lb-segmento { display: inline-flex; padding: 4px; gap: 4px; background: #f3f4f8; border-radius: 999px; }
.lb-segmento button {
    padding: 8px 18px;
    border: none;
    border-radius: 999px;
    background: transparent;
    font-size: 12px;
    font-weight: 700;
    color: #6b7280;
    cursor: pointer;
    transition: background .15s, color .15s, box-shadow .15s;
}
.lb-segmento button:hover { color: var(--lb-primario); }
.lb-segmento button.activo { background: #fff; color: var(--lb-primario); box-shadow: 0 2px 8px rgba(34, 41, 47, .12); }
.lb-pie-sec { display: flex; justify-content: flex-end; margin-top: 14px; }
.lb-pie { display: flex; justify-content: center; gap: 12px; padding: 6px 0 4px; }

/* Detalle libro - serie */
.lb-detalle { display: flex; flex-direction: column; }
.lb-detalle-fila {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    padding: 10px 2px;
    border-bottom: 1px solid var(--lb-borde);
    font-size: 13px;
}
.lb-detalle-fila:last-child { border-bottom: none; }
.lb-detalle-fila span { color: var(--lb-muted); font-weight: 600; }
.lb-detalle-fila b { color: var(--lb-texto); text-align: right; }

@media (max-width: 768px) {
    .lb-grid, .lb-grid-3 { grid-template-columns: 1fr; }
}
</style>
