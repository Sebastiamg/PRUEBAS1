// Excel (.xlsx) con estilos: colores, bordes, formatos, anchos, celdas combinadas, paneles fijos y filtro.
// La librería xlsx del proyecto no escribe estilos; se arma el archivo a mano con el JSZip que ya trae xlsx.
//
// hojas: [{ nombre, filas: [[celda]], anchos: [n], altos: { fila: alto }, combinar: ['I3:O3'], fijar: 'C5', filtro: 'A21:M90' }]
// celda: null | '' | texto | número | { v, e: estilo }
// estilo: { b, i, sz, color, fill, fmt, h: 'center'|'right', vc: true, wrap: true, borde: true }   (colores ARGB: 'FF1F3864')
import JSZipModulo from 'xlsx/jszip'

// En el webpack del proyecto 'xlsx/jszip' entra por la rama AMD: el módulo queda vacío y la clase se publica en window.JSZipSync
// (index.html también carga xlsx.full desde CDN, que la publica en window.JSZipSync)
function claseZip() {
    const Z = typeof JSZipModulo === 'function' ? JSZipModulo : (typeof window !== 'undefined' && window.JSZipSync)
    if (!Z) throw new Error('JSZip no disponible')
    return Z
}

const BORDE = 'FFBFBFBF'

function esc(t) {
    return String(t)
        .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function columna(i) {
    let s = ''
    for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s
    return s
}

function partirRef(ref) {
    const m = /^([A-Z]+)(\d+)$/.exec(ref)
    let c = 0
    for (const ch of m[1]) c = c * 26 + (ch.charCodeAt(0) - 64)
    return { c: c - 1, r: Number(m[2]) - 1 }
}

// Registro de estilos (fuentes, rellenos, formatos y combinaciones) sin duplicados
function crearEstilos() {
    const fuentes = ['{}']
    const rellenos = [null, null]
    const formatos = {}
    const xfs = ['{}']
    const idx = (lista, clave) => { let i = lista.indexOf(clave); if (i < 0) { lista.push(clave); i = lista.length - 1 } return i }
    const fmtId = f => {
        if (!f) return 0
        if (f === '0') return 1
        if (!formatos[f]) formatos[f] = 164 + Object.keys(formatos).length
        return formatos[f]
    }
    return {
        id(e) {
            if (!e) return 0
            const fuente = JSON.stringify({ b: !!e.b, i: !!e.i, sz: e.sz || 11, color: e.color || '' })
            const xf = {
                font: idx(fuentes, fuente === JSON.stringify({ b: false, i: false, sz: 11, color: '' }) ? '{}' : fuente),
                fill: e.fill ? idx(rellenos, e.fill) : 0,
                border: e.borde ? 1 : 0,
                fmt: fmtId(e.fmt),
                h: e.h || '', vc: !!e.vc, wrap: !!e.wrap,
            }
            return idx(xfs, JSON.stringify(xf))
        },
        xml() {
            const fuenteXml = k => {
                const f = k === '{}' ? {} : JSON.parse(k)
                return '<font>' + (f.b ? '<b/>' : '') + (f.i ? '<i/>' : '') + '<sz val="' + (f.sz || 11) + '"/>' +
                    (f.color ? '<color rgb="' + f.color + '"/>' : '') + '<name val="Arial"/><family val="2"/></font>'
            }
            const rellenoXml = (c, i) => i === 0 ? '<fill><patternFill patternType="none"/></fill>'
                : i === 1 ? '<fill><patternFill patternType="gray125"/></fill>'
                    : '<fill><patternFill patternType="solid"><fgColor rgb="' + c + '"/><bgColor indexed="64"/></patternFill></fill>'
            const lado = n => '<' + n + ' style="thin"><color rgb="' + BORDE + '"/></' + n + '>'
            const xfXml = k => {
                const x = k === '{}' ? { font: 0, fill: 0, border: 0, fmt: 0 } : JSON.parse(k)
                const alin = x.h || x.vc || x.wrap
                return '<xf numFmtId="' + x.fmt + '" fontId="' + x.font + '" fillId="' + x.fill + '" borderId="' + x.border + '" xfId="0"' +
                    (x.fmt ? ' applyNumberFormat="1"' : '') + (x.font ? ' applyFont="1"' : '') + (x.fill ? ' applyFill="1"' : '') +
                    (x.border ? ' applyBorder="1"' : '') + (alin ? ' applyAlignment="1"><alignment' + (x.h ? ' horizontal="' + x.h + '"' : '') +
                        (x.vc ? ' vertical="center"' : '') + (x.wrap ? ' wrapText="1"' : '') + '/></xf>' : '/>')
            }
            const nf = Object.keys(formatos)
            return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
                '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
                (nf.length ? '<numFmts count="' + nf.length + '">' + nf.map(f => '<numFmt numFmtId="' + formatos[f] + '" formatCode="' + esc(f) + '"/>').join('') + '</numFmts>' : '') +
                '<fonts count="' + fuentes.length + '">' + fuentes.map(fuenteXml).join('') + '</fonts>' +
                '<fills count="' + rellenos.length + '">' + rellenos.map(rellenoXml).join('') + '</fills>' +
                '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>' + lado('left') + lado('right') + lado('top') + lado('bottom') + '<diagonal/></border></borders>' +
                '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
                '<cellXfs count="' + xfs.length + '">' + xfs.map(xfXml).join('') + '</cellXfs>' +
                '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
                '</styleSheet>'
        },
    }
}

function hojaXml(h, estilos) {
    const filas = h.filas || []
    const anchos = h.anchos || []
    let maxC = anchos.length - 1
    const cuerpo = filas.map((fila, r) => {
        const celdas = (fila || []).map((x, c) => {
            if (x === null || x === undefined || x === '') return ''
            const obj = typeof x === 'object' ? x : { v: x }
            const s = estilos.id(obj.e)
            const ref = columna(c) + (r + 1)
            maxC = Math.max(maxC, c)
            const sAttr = s ? ' s="' + s + '"' : ''
            if (obj.v === null || obj.v === undefined || obj.v === '') return '<c r="' + ref + '"' + sAttr + '/>'
            if (typeof obj.v === 'number' && isFinite(obj.v)) return '<c r="' + ref + '"' + sAttr + '><v>' + obj.v + '</v></c>'
            return '<c r="' + ref + '"' + sAttr + ' t="inlineStr"><is><t xml:space="preserve">' + esc(obj.v) + '</t></is></c>'
        }).join('')
        const alto = h.altos && h.altos[r + 1]
        return '<row r="' + (r + 1) + '"' + (alto ? ' ht="' + alto + '" customHeight="1"' : '') + '>' + celdas + '</row>'
    }).join('')

    let vista = '<sheetView workbookViewId="0"'
    if (h.primera) vista += ' tabSelected="1"'
    if (h.fijar) {
        const { c, r } = partirRef(h.fijar)
        const panel = c > 0 && r > 0 ? 'bottomRight' : (r > 0 ? 'bottomLeft' : 'topRight')
        vista += '><pane' + (c > 0 ? ' xSplit="' + c + '"' : '') + (r > 0 ? ' ySplit="' + r + '"' : '') +
            ' topLeftCell="' + h.fijar + '" activePane="' + panel + '" state="frozen"/><selection pane="' + panel + '" activeCell="' + h.fijar + '" sqref="' + h.fijar + '"/></sheetView>'
    } else {
        vista += '/>'
    }
    const dim = 'A1:' + columna(Math.max(maxC, 0)) + Math.max(filas.length, 1)
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
        (h.filtro ? '<sheetPr filterMode="0"/>' : '') +
        '<dimension ref="' + dim + '"/><sheetViews>' + vista + '</sheetViews><sheetFormatPr defaultRowHeight="15"/>' +
        (anchos.length ? '<cols>' + anchos.map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>').join('') + '</cols>' : '') +
        '<sheetData>' + cuerpo + '</sheetData>' +
        (h.filtro ? '<autoFilter ref="' + h.filtro + '"/>' : '') +
        (h.combinar && h.combinar.length ? '<mergeCells count="' + h.combinar.length + '">' + h.combinar.map(m => '<mergeCell ref="' + m + '"/>').join('') + '</mergeCells>' : '') +
        '<pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/></worksheet>'
}

export function generarExcel(hojas) {
    const estilos = crearEstilos()
    const JSZip = claseZip()
    const zip = new JSZip()
    const hojasXml = hojas.map((h, i) => hojaXml(Object.assign({ primera: i === 0 }, h), estilos))
    zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        hojas.map((h, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('') +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>')
    zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>')
    zip.file('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
        '<bookViews><workbookView/></bookViews><sheets>' +
        hojas.map((h, i) => '<sheet name="' + esc(h.nombre).substring(0, 31) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets>' +
        (hojas.some(h => h.filtro) ? '<definedNames>' + hojas.map((h, i) => h.filtro
            ? '<definedName name="_xlnm._FilterDatabase" localSheetId="' + i + '" hidden="1">\'' + esc(h.nombre) + '\'!' + h.filtro.replace(/([A-Z]+)(\d+)/g, '$$$1$$$2') + '</definedName>' : '').join('') + '</definedNames>' : '') +
        '</workbook>')
    zip.file('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        hojas.map((h, i) => '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') +
        '<Relationship Id="rId' + (hojas.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>')
    hojasXml.forEach((x, i) => zip.file('xl/worksheets/sheet' + (i + 1) + '.xml', x))
    zip.file('xl/styles.xml', estilos.xml())
    return zip.generate({ type: 'uint8array', compression: 'DEFLATE' })
}

export function descargarExcel(hojas, nombreArchivo) {
    const datos = generarExcel(hojas)
    const blob = new Blob([datos], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = nombreArchivo
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
}
