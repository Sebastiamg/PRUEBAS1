#!/usr/bin/env node
/*
  Compara, por rol, la apariencia y los errores del build de Vue CLI y del build de Vite con la MISMA sesion simulada.
  No necesita backend, base de datos ni credenciales: Chrome sirve los dos builds desde disco y toda peticion a la API
  (http://localhost:8000/, valor de PRODUCTION_API_PROLIPA con el que se hicieron los builds) se responde en el navegador:
  `user` y `userInfo` devuelven el usuario del rol, periodoInstitucion devuelve 1 e institucionActiva [{estado:1}] (si no, Main.vue tapa todo con la barra de bloqueo) y el resto devuelve [] (por eso las pantallas salen con tablas vacias).
  Las peticiones a hojas de estilo y scripts de otros hosts (CDN, Google Fonts) se responden vacias (el CDN de Pusher, con un Pusher falso); el resto se aborta.

  Uso:  node tools/vite-compat-check/visual-por-rol.js <carpeta-builds> <build-vuecli> <build-vite> [salida] [rol] [ruta]
        (requiere puppeteer-core, pixelmatch@5 y pngjs, instalados fuera del proyecto: NODE_PATH=<carpeta>/node_modules; Chrome: CHROME_PATH)
  Resultado de referencia (22-dic-2026, 30 rutas de 8 perfiles): 0 de 30 con diferencia de pixeles, de alto de pagina o de texto.
  Los builds deben hacerse con PRODUCTION_API_PROLIPA=http://localhost:8000/ (es el host que este script simula).
  Variable PROBE: expresion JavaScript que se evalua en cada pagina y se imprime (para investigar una diferencia).
  Por cada (rol, ruta): captura de pagina completa (ancho 1366) en cada build, % de pixeles distintos, errores de consola y de pagina de cada
  build y peticiones propias fallidas. Guarda las capturas distintas (> 0,5 %) y un informe JSON en <salida>.
*/
const http=require('http'),fs=require('fs'),path=require('path');
const puppeteer=require('puppeteer-core');const {PNG}=require('pngjs');const pixelmatch=require('pixelmatch');
const [,, B, DIR_CLI, DIR_VITE, OUT0, FILTRO, FILTRO_RUTA]=process.argv; // FILTRO / FILTRO_RUTA: opcionales (rol y ruta, esta sin la barra inicial si el shell la convierte en ruta de Windows)
const OUT=OUT0||path.join(B,'visual-roles');fs.mkdirSync(OUT,{recursive:true});
const API='http://localhost:8000/';
const usuario=(g,extra)=>Object.assign({idusuario:900000+g,id:900000+g,id_group:g,nombres:'Prueba',apellidos:'Rol '+g,name_usuario:'prueba'+g,cedula:'0000000000',email:'prueba@example.com',institucion_idInstitucion:1,idInstitucion:1,change_password:'0',foto_user:null,estado_idEstado:1,nombreInstitucion:'Institucion de prueba',tipo_user:g},extra||{});
const ROLES=[
 {rol:'admin',g:1,rutas:['/home','/perfil','/soporte','/usuarios','/unidadesTemas','/a_periodos','/asis_gerencia/general','/p_pedidos','/reporte/institucion/','/matricula/listado_matriculas','/admin/nuevoDocumento','/capacitaciones_prolipa_admin']},
 {rol:'asesor',g:11,rutas:['/home','/perfil','/asesor/planificaciones']},
 {rol:'docente',g:6,rutas:['/home','/docente/cursos','/docente/libro/desgloselibro','/perfil']},
 {rol:'estudiante',g:4,rutas:['/home','/estudiante/cursos','/estudiante/libros','/perfil']},
 {rol:'director',g:10,rutas:['/home']},
 {rol:'salle-admin',g:12,rutas:['/home']},
 {rol:'facturador',g:22,rutas:['/home','/p_pedidos']},
 {rol:'sin-sesion',g:0,rutas:['/','/restaurar','/ruta-que-no-existe']}
];
function servir(dir,puerto){return new Promise(res=>{const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);let f=path.join(dir,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory())f=path.join(dir,'index.html');const t={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.jpg':'image/jpeg','.json':'application/json','.webp':'image/webp','.ico':'image/x-icon'}[path.extname(f)]||'application/octet-stream';r.writeHead(200,{'content-type':t});fs.createReadStream(f).pipe(r);}).listen(puerto,()=>res(s));});}
const norm=(s)=>String(s).replace(/https?:\/\/localhost:910\d/g,'').replace(/[A-Za-z0-9_-]{8,}\.(js|css)/g,'X.$1').replace(/\?t=\d+/g,'').replace(/\s+/g,' ').slice(0,160);
async function visitar(br,base,esc,ruta){
 const p=await br.newPage();await p.setViewport({width:1366,height:768});
 const errs=[],fall=[];
 if(esc.g)await p.evaluateOnNewDocument((u)=>{localStorage.setItem('usuario',JSON.stringify(u));localStorage.setItem('tk','token-de-prueba');localStorage.setItem('last_activity',String(Date.now()));localStorage.setItem('periodo_id','30');localStorage.setItem('region','2');},usuario(esc.g));
 const origen=new URL(base).origin;
 await p.setRequestInterception(true);
 p.on('request',r=>{const u=r.url(),m=r.method();
  if(u.startsWith(base)||u.startsWith('data:')||u.startsWith('blob:'))return r.continue();
  if(u.startsWith(API)){const cors={'access-control-allow-origin':origen,'access-control-allow-credentials':'true','access-control-allow-headers':'*','access-control-allow-methods':'*'};
   if(m==='OPTIONS')return r.respond({status:204,headers:cors});
   const rel=u.slice(API.length).split('?')[0];
   if(/csrf-cookie/.test(rel))return r.respond({status:204,headers:cors});
   if(m!=='GET')return r.respond({status:200,headers:Object.assign({'content-type':'application/json'},cors),body:'{"status":1,"message":"ok"}'});
   let cuerpo=/^(user|userInfo)$/.test(rel)&&esc.g?JSON.stringify(usuario(esc.g)):(/^user$/.test(rel)?'{"message":"Unauthenticated."}':'[]');
   // sin esto Main.vue muestra la barra de bloqueo (periodo o institucion inactivos) encima de toda la pantalla
   if(rel==='periodoInstitucion')cuerpo='1';
   if(rel==='institucionActiva')cuerpo='[{"estado":1}]';
   return r.respond({status:/^user$/.test(rel)&&!esc.g?401:200,headers:Object.assign({'content-type':'application/json'},cors),body:cuerpo});}
  // hosts externos (CDN, fuentes): se responde vacio para que ningun @import ni script externo bloquee la carga
  const rt=r.resourceType(),ac={'access-control-allow-origin':'*'};
  if(rt==='stylesheet')return r.respond({status:200,contentType:'text/css',headers:ac,body:''});
  if(rt==='script')return r.respond({status:200,contentType:'text/javascript',headers:ac,body:/pusher/i.test(u)?'window.Pusher=function(){this.connection={bind:function(){},state:"connected"};this.subscribe=function(){return{bind:function(){},unbind:function(){}}};this.unsubscribe=function(){};this.disconnect=function(){};};':''});
  return r.abort();});
 p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR|ERR_FAILED|blocked by CORS|WebSocket/i.test(m.text()))errs.push('console: '+norm(m.text()));});
 p.on('pageerror',e=>errs.push('pagina: '+norm(e.message)));
 p.on('requestfailed',r=>{if(r.url().startsWith(base))fall.push(norm(r.url()));});
 await p.goto(base+ruta,{waitUntil:'domcontentloaded',timeout:60000}).catch(e=>errs.push('goto: '+e.message));
 await new Promise(r=>setTimeout(r,5500));
 await p.addStyleTag({content:'*,*:before,*:after{animation:none!important;transition:none!important;caret-color:transparent!important}'}).catch(()=>{});
 await new Promise(r=>setTimeout(r,500));
 const png=await p.screenshot({type:'png',fullPage:true});const alto=await p.evaluate(()=>Math.max(document.documentElement.scrollHeight,document.body?document.body.scrollHeight:0)).catch(()=>-1);const url=p.url().replace(base,'');
 const textoCompleto=await p.evaluate(()=>document.body?document.body.innerText.replace(/\s+/g,' ').trim():'').catch(()=>'');const texto=textoCompleto.length;
 const sonda=process.env.PROBE?await p.evaluate(process.env.PROBE).catch(e=>'ERR '+e.message):null;if(sonda)console.log('   sonda '+(base.slice(-4))+': '+JSON.stringify(sonda).slice(0,900));
 await p.close();return {png,errs:[...new Set(errs)],fall:[...new Set(fall)],url,texto,textoCompleto,alto};}
(async()=>{
 const s1=await servir(path.join(B,DIR_CLI),9101),s2=await servir(path.join(B,DIR_VITE),9102);
 const br=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:'new',args:['--no-sandbox']});
 const informe=[];
 for(const esc of ROLES){if(FILTRO&&esc.rol!==FILTRO)continue;
  for(const ruta of esc.rutas){if(FILTRO_RUTA&&ruta!=='/'+FILTRO_RUTA.replace(/^\//,''))continue;
   const a=await visitar(br,'http://localhost:9101',esc,ruta),b=await visitar(br,'http://localhost:9102',esc,ruta);
   const ia=PNG.sync.read(a.png),ib=PNG.sync.read(b.png);let dif=0;
   if(ia.width===ib.width&&ia.height===ib.height){dif=pixelmatch(ia.data,ib.data,null,ia.width,ia.height,{threshold:0.1});}else dif=ia.width*ia.height;
   const pct=+(100*dif/(ia.width*ia.height)).toFixed(2);
   const nom=esc.rol+'_'+ruta.replace(/[^a-z0-9]+/gi,'_');
   if(pct>0.5){fs.writeFileSync(path.join(OUT,nom+'_cli.png'),a.png);fs.writeFileSync(path.join(OUT,nom+'_vite.png'),b.png);}
   const soloVite=b.errs.filter(e=>!a.errs.includes(e)),soloCli=a.errs.filter(e=>!b.errs.includes(e));
   if(a.texto!==b.texto){const pa=a.textoCompleto.split(' '),pb=b.textoCompleto.split(' ');console.log('   TEXTO cli/vite distinto: solo-vite=['+pb.filter(w=>!pa.includes(w)).join(' ').slice(0,300)+'] solo-cli=['+pa.filter(w=>!pb.includes(w)).join(' ').slice(0,300)+']');}
   const fila={rol:esc.rol,ruta,urlFinalCli:a.url,urlFinalVite:b.url,pctDistinto:pct,altoCli:a.alto,altoVite:b.alto,textoCli:a.texto,textoVite:b.texto,erroresCli:a.errs.length,erroresVite:b.errs.length,soloVite,soloCli,fallidasVite:b.fall.length,fallidasCli:a.fall.length};
   informe.push(fila);console.log([esc.rol,ruta,'dif '+pct+'%',(a.alto!==b.alto?'ALTO '+a.alto+'/'+b.alto:''),'url '+(a.url===b.url?'igual':a.url+' vs '+b.url),'err '+a.errs.length+'/'+b.errs.length,soloVite.length?'SOLO-VITE:'+soloVite.length:'',a.fall.length+b.fall.length?'fallidas '+a.fall.length+'/'+b.fall.length:''].filter(Boolean).join(' | '));
  }}
 fs.writeFileSync(path.join(OUT,'informe.json'),JSON.stringify(informe,null,1));
 await br.close();s1.close();s2.close();
 const mal=informe.filter(f=>f.pctDistinto>0.5||f.urlFinalCli!==f.urlFinalVite||f.soloVite.length);
 console.log('TOTAL',informe.length,'| con diferencias:',mal.length);process.exit(0);
})().catch(e=>{console.error('FALLO',e.stack||e.message);process.exit(1);});
