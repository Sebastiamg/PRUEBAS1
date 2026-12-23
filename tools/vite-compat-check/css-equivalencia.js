#!/usr/bin/env node
/*
  Compara los estilos calculados de elementos de prueba (una sonda por cada clase global de Vue CLI) entre un build de
  Vue CLI (con su chunk-common.css cargado) y un build de Vite. Sirve para comprobar que el CSS global que Vue CLI
  aplica a toda la aplicacion tambien llega en Vite (src/assets/css/compat-vue-cli.css, MIGRACION-VITE.md, E5).
  No necesita sesion ni API: usa la pantalla de login de cada build y pone las sondas en el DOM.

  Uso:
    node tools/vite-compat-check/css-equivalencia.js <carpeta-con-los-builds> [carpeta-build-vite]
  donde <carpeta-con-los-builds> contiene:  cli-0/ (salida de `vue-cli-service build --dest ...`) y vite-1/ (o la carpeta
  indicada como segundo argumento, salida de `vite build --outDir ...`).
  Requiere puppeteer-core (no es dependencia del proyecto): instalarlo fuera, por ejemplo `npm i puppeteer-core` en una
  carpeta temporal, y exportar NODE_PATH=<esa carpeta>/node_modules. Chrome: variable CHROME_PATH (por defecto la ruta de Windows).

  Resultado de referencia (22-dic-2026, 19 sondas): sin el archivo de compatibilidad, 15 distintas; con el, 0 distintas.
  No hay sondas de .button-7 ni .disabled-link: css-global-vuecli.js no las incluye a proposito, porque solo las usa el
  componente que las define.
  El tercer argumento es la carpeta del build de Vite y el cuarto la del de Vue CLI (por defecto vite-1 y cli-0).
*/
// chunk-common cargado) y el de Vite (con compat-vue-cli.css en el CSS inicial).
const http=require('http'),fs=require('fs'),path=require('path');
const puppeteer=require('puppeteer-core');
const B=process.argv[2]; // carpeta builds
function servir(dir,puerto){return new Promise(res=>{const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);let f=path.join(dir,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory())f=path.join(dir,'index.html');const ext=path.extname(f);const t={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.jpg':'image/jpeg'}[ext]||'application/octet-stream';r.writeHead(200,{'content-type':t});fs.createReadStream(f).pipe(r);}).listen(puerto,()=>res(s));});}
const PROBES=[
 '<div class="alto"></div>','<div class="alto" style="all:revert"></div>','<table class="tabla"><tr><td>x</td></tr></table>','<table class="tabla1"><tr><td>x</td></tr></table>','<table class="tabla2"><tr><td>x</td></tr></table>',
 '<div class="borde-unidad">x</div>','<div class="asig-select">x</div>','<span class="label_inputs">x</span>','<div class="text">x</div>','<div class="letra2">x</div>',
 '<div class="loading-spinner">x</div>','<div class="informacionformhijo2">x</div>','<a class="enlace">x</a>',
 '<div class="no-print">x</div>','<table class="mi-clase-de-tabla"><tr><td>x</td></tr></table>'];
const PROPS=['display','height','width','margin-top','margin-bottom','margin-left','margin-right','padding-top','padding-left','padding-right','padding-bottom','font-size','color','background-color','border-top-width','border-top-style','border-top-color','border-bottom-width','border-bottom-color','border-collapse','border-radius','cursor','z-index','position','opacity','pointer-events','box-shadow','text-align','table-layout','word-wrap','transition-duration','line-height','font-weight','white-space','vertical-align','text-decoration-line'];
(async()=>{
 const s1=await servir(B+'/'+(process.argv[4]||'cli-0'),9101), s2=await servir(B+'/'+(process.argv[3]||'vite-1'),9102);
 const br=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:'new',args:['--no-sandbox']});
 const medir=async(url,extra)=>{console.log('medir',url,extra?'(con chunk-common)':'');const p=await br.newPage();await p.setViewport({width:1366,height:768});
  await p.setRequestInterception(true);p.on('request',r=>{const u=r.url();if(u.startsWith('http://localhost:910')||u.startsWith('data:'))r.continue();else r.abort();});
  await p.goto(url,{waitUntil:'domcontentloaded',timeout:60000}).catch(e=>console.log('goto',e.message));await new Promise(r=>setTimeout(r,2500));
  if(extra)await p.evaluate(css=>{const s=document.createElement('style');s.textContent=css;document.head.appendChild(s);},fs.readFileSync(extra,'utf8'));
  const out=await p.evaluate((probes,props)=>{const cont=document.createElement('div');cont.id='probe';document.body.appendChild(cont);const res={};
   probes.forEach((h,i)=>{const w=document.createElement('div');w.innerHTML=h;cont.appendChild(w);const els=[w.firstElementChild].concat([...w.querySelectorAll('td')]);
    els.forEach((el,j)=>{const cs=getComputedStyle(el);res[i+':'+(j?'td':el.className||el.tagName)]=props.map(p=>cs.getPropertyValue(p)).join('|');});});return res;},PROBES,PROPS);
  await p.close();return out;};
 const cliCSS=fs.readdirSync(B+'/'+(process.argv[4]||'cli-0')+'/css').find(f=>/^chunk-common/.test(f));
 const cli=await medir('http://localhost:9101/',B+'/'+(process.argv[4]||'cli-0')+'/css/'+cliCSS);
 const cliSin=await medir('http://localhost:9101/');
 const vite=await medir('http://localhost:9102/');
 let iguales=0;const dif=[];for(const k of Object.keys(cli)){if(cli[k]===vite[k])iguales++;else{const a=cli[k].split('|'),b=vite[k].split('|');dif.push(k+': '+PROPS.filter((p,i)=>a[i]!==b[i]).map(p=>p+' cli='+a[PROPS.indexOf(p)]+' vite='+b[PROPS.indexOf(p)]).join('; '));}}
 let sinDif=0;for(const k of Object.keys(cli))if(cli[k]!==cliSin[k])sinDif++;
 console.log('sondas:',Object.keys(cli).length,'| iguales Vue CLI(con chunk-common) vs Vite:',iguales,'| distintas:',dif.length);
 dif.forEach(d=>console.log('  DIF',d));
 console.log('(referencia) sondas que cambian en Vue CLI al cargar chunk-common:',sinDif);
 const vsin=Object.keys(vite).filter(k=>vite[k]!==cliSin[k]).length;console.log('(referencia) sondas de Vite distintas de Vue CLI sin chunk-common:',vsin);
 await br.close();s1.close();s2.close();
})().catch(e=>{console.error('FALLO',e.message);process.exit(1);});
