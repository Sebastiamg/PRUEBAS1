#!/usr/bin/env node
/*
  Compara como se pintan las 5 pantallas con `white-space: pre-line|pre-wrap` (MIGRACION-VITE.md, "Diferencia detectada en
  Firefox: espacios en blanco") compiladas con las dos configuraciones de plantilla:
    - Vue CLI (vue-loader 15):   { preserveWhitespace: false }   (el texto conserva sus saltos de linea y sangria)
    - Vite (@vitejs/plugin-vue2): { whitespace: 'condense' }      (los espacios y saltos se condensan a uno)
  Usa el HTML exacto de cada plantilla (con el CSS de su archivo) y datos de prueba con saltos de linea. No necesita sesion.
  Uso: node tools/vite-compat-check/espacios-blanco.js node_modules/vue/dist/vue.js <carpeta-de-salida>
  (requiere puppeteer-core, pixelmatch@5 y pngjs fuera del proyecto: NODE_PATH=<carpeta>/node_modules; Chrome: CHROME_PATH)
  Resultado de referencia (22-dic-2026): en los 15 casos (5 pantallas x 3 textos) Vue CLI deja 1 o 2 lineas en blanco de mas
  (y la sangria de la plantilla con pre-wrap); Vite pinta el texto sin ellas.
*/
const fs=require('fs'),path=require('path');
const puppeteer=require('puppeteer-core');const {PNG}=require('pngjs');const pixelmatch=require('pixelmatch');
const [,,VUEJS,OUT]=process.argv;fs.mkdirSync(OUT,{recursive:true});
const TEXTOS={
 corto:'Observación breve de una sola línea',
 multi:'Primera línea del texto.\nSegunda línea, con más palabras para comprobar el ajuste automático cuando el texto es largo y no cabe en el ancho.\n\nTercera línea, después de una línea en blanco.\n   Cuarta línea con sangría.',
 largo:'Una observación larga escrita sin saltos de línea, que se extiende por varias líneas visuales dentro del contenedor porque no cabe en el ancho disponible, para ver si el ajuste de línea cambia entre una configuración y otra.'
};
const CASOS=[
 {id:'Home.vue: observación del admin (pre-line)',css:'',html:`<div style="padding: 20px; background: #f8fafc; border-top: 1px solid #e2e8f0; max-height: 200px; overflow-y: auto;">
                    <p
                      style="margin: 0; line-height: 1.7; color: #374151; white-space: pre-line; font-size: 14px; word-wrap: break-word;">
                      {{ t }}
                    </p>
                  </div>`,ancho:520},
 {id:'ResponderEncuesta.vue: enunciado de la pregunta (pre-line)',css:'.pregunta-enunciado{font-size:1.25rem;line-height:1.55;margin-bottom:26px;color:#1f2937;font-weight:600;white-space:pre-line}.requerido{color:#c00}',html:`<div class="pregunta-enunciado">
          {{ t }}
          <span v-if="true" class="requerido">*</span>
        </div>`,ancho:640},
 {id:'compra_orden_trabajo.vue: observación (pre-line)',css:'',html:`<div style="max-height: 150px; overflow-y: auto; white-space: pre-line;">
                            {{ t }}
                        </div>`,ancho:400},
 {id:'Visualizar_Fichero_Para_Copiar.vue: observación del fichero (pre-wrap)',css:'.observation-text{font-size:14px;line-height:1.6;color:#4a5568;white-space:pre-wrap}',html:`<div class="observation-text">
                        {{ t }}
                    </div>`,ancho:520},
 {id:'preFacturas.vue: motivo de anulación (pre-wrap)',css:'.p-3{padding:.75rem}.border-l-4{border-left:4px solid #f87171}.rounded{border-radius:.25rem}.text-sm{font-size:.875rem}.text-gray-700{color:#374151}',html:`<div class="p-3 border-l-4 border-red-400 rounded bg-white text-sm text-gray-700" style="white-space:pre-wrap;">
                        {{ t }}
                    </div>`,ancho:480}
];
(async()=>{
 const br=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:'new',args:['--no-sandbox']});
 const vueSrc=fs.readFileSync(VUEJS,'utf8');const filas=[];
 for(const c of CASOS){for(const [tn,texto] of Object.entries(TEXTOS)){
  const res={};
  for(const modo of ['cli','vite']){
   const p=await br.newPage();await p.setViewport({width:900,height:600});
   await p.setContent('<!doctype html><html><head><meta charset="utf-8"><style>body{margin:16px;font-family:Arial,sans-serif;background:#fff}#raiz{width:'+c.ancho+'px;outline:1px dotted #bbb}'+c.css+'</style></head><body><div id="app"></div></body></html>');
   await p.addScriptTag({content:vueSrc});
   res[modo]=await p.evaluate((html,modo,texto)=>{const opts=modo==='cli'?{preserveWhitespace:false}:{whitespace:'condense'};
    const r=Vue.compile('<div id="raiz">'+html+'</div>',opts);
    new Vue({el:'#app',data:{t:texto},render:r.render,staticRenderFns:r.staticRenderFns});
    const el=document.getElementById('raiz');const b=el.getBoundingClientRect();
    const hojas=[...el.querySelectorAll('*')].filter(e=>/pre/.test(getComputedStyle(e).whiteSpace));const e0=hojas[0]||el;const bb=e0.getBoundingClientRect();
    return {alto:Math.round(b.height*100)/100,altoTexto:Math.round(bb.height*100)/100,lineas:Math.round(bb.height/parseFloat(getComputedStyle(e0).lineHeight==='normal'?parseFloat(getComputedStyle(e0).fontSize)*1.2:getComputedStyle(e0).lineHeight)*10)/10,inner:e0.innerText.length,html:e0.innerHTML.replace(/\s+/g,' ').slice(0,60)};},c.html,modo,texto);
   res[modo].png=await (await p.$('#raiz')).screenshot({type:'png'});await p.close();
  }
  const a=PNG.sync.read(res.cli.png),b=PNG.sync.read(res.vite.png);let dif=0;
  if(a.width===b.width&&a.height===b.height)dif=pixelmatch(a.data,b.data,null,a.width,a.height,{threshold:0.1});else dif=-1;
  const nom=c.id.split(':')[0].replace(/[^a-z0-9]+/gi,'_')+'_'+tn;
  if(dif!==0){fs.writeFileSync(path.join(OUT,nom+'_cli.png'),res.cli.png);fs.writeFileSync(path.join(OUT,nom+'_vite.png'),res.vite.png);}
  filas.push({caso:c.id,texto:tn,altoCli:res.cli.alto,altoVite:res.vite.alto,pixelesDistintos:dif,lineasCli:res.cli.lineas,lineasVite:res.vite.lineas});
  console.log([c.id.split(':')[0],tn,'alto cli '+res.cli.alto+' / vite '+res.vite.alto,dif===0?'IGUAL':(dif<0?'tamaños distintos':dif+' px distintos')].join(' | '));
 }}
 fs.writeFileSync(path.join(OUT,'informe.json'),JSON.stringify(filas,null,1));await br.close();
})().catch(e=>{console.error('FALLO',e.stack||e.message);process.exit(1);});
