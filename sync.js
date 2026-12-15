// Sincronización entre dispositivos: un Gist secreto de GitHub, cifrado (AES-256), igual que en Hábitos y Vacaciones.
// Gana la copia más reciente. Si los dos dispositivos han cambiado a la vez, la otra se guarda y se puede recuperar en Ajustes.
const SYNC_KEY='valley_v1_sync',OTRA_KEY='valley_v1_otra',SYNC_FILE='valley-sync.json',SYNC_DESC='Almanaque de la granja: copia cifrada (no borrar ni editar)',ITER=600000,AAD='valley|1';
const te=new TextEncoder(),td=new TextDecoder();
const b64e=u=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)},b64d=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const falla=(tipo,msg)=>Object.assign(new Error(msg),{tipo});

// Deja solo campos conocidos y con el tipo correcto, venga de una copia o de GitHub
function sanea(o){
  if(!o||typeof o!=='object'||!o.cal||typeof o.cal!=='object')return null;
  const num=(v,a,b,d)=>{v=Math.round(+v);return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d},obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{},lista=v=>Array.isArray(v)?v:[];
  const nums=(v,re)=>Object.fromEntries(Object.entries(obj(v)).filter(([k,x])=>re.test(k)&&Number.isFinite(+x)).map(([k,x])=>[k,+x]));
  const r=NUEVA(),c=o.cal,vec=/^[A-Za-z]+$/,tx=v=>String(v).slice(0,80);
  r.t=num(o.t,0,8e15,0);r.money=num(o.money,0,99999999,500);
  r.cal={s:num(c.s,0,3,0),d:num(c.d,1,28,1),y:num(c.y,1,99,1),w:WX[c.w]?c.w:'s',m:WX[c.m]?c.m:''};
  r.ov=nums(o.ov,/^[\w.-]+$/);r.goals=lista(o.goals).filter(g=>D.goals.some(x=>x[0]===g));
  const dn=obj(o.done);if(dn.l)r.done={k:num(dn.k,0,9999,0),l:lista(dn.l).map(tx)};
  const G=obj(o.gift);r.gift={w:num(G.w,0,9999,0),n:nums(G.n,vec),d:nums(G.d,vec),t:nums(G.t,vec)};
  for(const[k,v]of Object.entries(obj(o.ui)))if(/^\w{1,4}$/.test(k))r.ui[k]=Array.isArray(v)?v.map(tx):tx(v);
  const m=obj(o.man);if(Object.keys(m).length){const i=nums(m.inv,/^[\w()]+$/),t=obj(m.tools);r.man={lv:[0,1,2,3,4].map(k=>num(m.lv?.[k],0,10,0)),mine:num(m.mine,0,120,0),bag:num(m.bag,12,36,12),house:num(m.house,0,3,0),b:lista(m.b).map(tx),tools:{Axe:num(t.Axe,0,4,0),Pickaxe:num(t.Pickaxe,0,4,0),Hoe:num(t.Hoe,0,4,0),WateringCan:num(t.WateringCan,0,4,0)},inv:Object.fromEntries(Object.entries(i).filter(([k])=>D.es[k]||D.bes[k.slice(4)])),
    plant:lista(m.plant).filter(p=>p&&D.crops.some(x=>x[0]===p.id)).map(p=>({id:p.id,n:num(p.n,1,9999,1),r:num(p.r,0,99999,0),...(p.g?{g:1}:{})}))}}
  const v=o.save;if(v&&v.cal&&v.inv&&v.fl&&v.tools&&v.bd)r.save=v;
  return r}
const cuando=s=>`${EST[s.cal.s]} ${s.cal.d}, año ${s.cal.y}, ${g(s.money)}`;
const guardaOtra=s=>{try{localStorage.setItem(OTRA_KEY,JSON.stringify(s))}catch{}},leeOtra=()=>{try{return sanea(JSON.parse(localStorage.getItem(OTRA_KEY)))}catch{return null}};
// Pone otra partida, conservando los filtros de pantalla de este dispositivo
function adopta(s){const u=S.ui;S=s;S.ui={...u,fav:s.ui.fav||[],pr:s.ui.pr||'n'};graba();if($('#sh').open)ficha();if(tab!=='aj')draw();else cabecera()}

let cfg=null;try{const c=JSON.parse(localStorage.getItem(SYNC_KEY));if(c?.token&&c.pass)cfg=c}catch{}
const guardaCfg=()=>{try{cfg?localStorage.setItem(SYNC_KEY,JSON.stringify(cfg)):localStorage.removeItem(SYNC_KEY)}catch{}};
const sy={busy:false,otra:false,tm:0,est:cfg?'ok':'off',err:null,halt:false},clave={id:'',k:null};
async function deriva(pass,salt,iter){const id=pass+'|'+b64e(salt)+'|'+iter;if(clave.id===id)return clave.k;const b=await crypto.subtle.importKey('raw',te.encode(pass),'PBKDF2',false,['deriveKey']);clave.k=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:iter,hash:'SHA-256'},b,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);clave.id=id;return clave.k}
async function cifra(txt,salt64){const salt=salt64?b64d(salt64):crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),k=await deriva(cfg.pass,salt,ITER),ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:te.encode(AAD)},k,te.encode(txt)));return JSON.stringify({app:'valley',v:1,kdf:'PBKDF2-SHA256',iter:ITER,salt:b64e(salt),iv:b64e(iv),data:b64e(ct)})}
async function descifra(txt){let e;try{e=JSON.parse(txt)}catch{}if(e?.app!=='valley'||!e.data)throw falla('formato','Los datos guardados en GitHub no tienen el formato esperado.');if(e.v!==1)throw falla('version','Los datos de GitHub son de una versión más nueva. Cierra y abre la app para actualizarla.');
  const k=await deriva(cfg.pass,b64d(e.salt),Math.min(5e6,+e.iter||ITER));let p;try{p=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(e.iv),additionalData:te.encode(AAD)},k,b64d(e.data))}catch{throw falla('clave','La contraseña de cifrado no coincide con la de los datos de GitHub.')}
  const s=sanea(JSON.parse(td.decode(p)));if(!s)throw falla('formato','Los datos guardados en GitHub no tienen el formato esperado.');return{s,salt:e.salt}}
async function gh(ruta,metodo='GET',body){let r;try{r=await fetch('https://api.github.com'+ruta,{method:metodo,cache:'no-store',headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+cfg.token,...(body?{'Content-Type':'application/json'}:{})},body:body&&JSON.stringify(body)})}catch{throw falla('red','No se ha podido conectar con GitHub.')}
  if(r.ok)return r.json();if(r.status===401)throw falla('token','El token de GitHub no es válido o ha caducado.');if(r.status===429||r.status===403&&r.headers.get('x-ratelimit-remaining')==='0')throw falla('limite','GitHub ha limitado las peticiones.');if(r.status===403)throw falla('permiso','El token no tiene permiso para los Gists («Gists: Read and write»).');if(r.status===404)throw falla('falta','No se encuentra el Gist de sincronización.');throw falla('http',`GitHub ha respondido con un error (${r.status}).`)}
async function busca(){let b=null;for(let p=1;p<=10;p++){const l=await gh(`/gists?per_page=100&page=${p}`);for(const x of l)if(x.files?.[SYNC_FILE]&&(!b||x.created_at<b.created_at))b=x;if(l.length<100)break}return b?.id||''}
async function lee(){if(!cfg.gist)cfg.gist=await busca();if(!cfg.gist)return null;let x;try{x=await gh('/gists/'+encodeURIComponent(cfg.gist))}catch(e){if(e.tipo!=='falta')throw e;cfg.gist='';return null}const f=x.files?.[SYNC_FILE];if(!f)return null;let t=f.content;if(f.truncated||typeof t!=='string'){try{t=await(await fetch(f.raw_url,{cache:'no-store'})).text()}catch{throw falla('red','No se ha podido conectar con GitHub.')}}return descifra(t)}
async function escribe(s,salt){const files={[SYNC_FILE]:{content:await cifra(JSON.stringify(s),salt)}};if(cfg.gist)await gh('/gists/'+encodeURIComponent(cfg.gist),'PATCH',{files});else cfg.gist=(await gh('/gists','POST',{description:SYNC_DESC,public:false,files})).id}
// primera=true: al activar en un dispositivo que ya tiene datos, se pregunta cuál vale
async function ciclo(primera){
  const r=await lee();let usar=r&&r.s.t>S.t;
  if(primera&&r&&S.t>0&&r.s.t!==S.t){const q=await pregunta('¿Qué partida quieres usar?',`En GitHub: ${cuando(r.s)}. En este dispositivo: ${cuando(S)}. La otra se guarda por si la necesitas.`,[['gh','La de GitHub'],['yo','La de este dispositivo']]);if(!q)throw falla('cancelado','Sincronización sin activar.');usar=q==='gh';guardaOtra(usar?S:r.s);if(!usar){S.t=Math.max(Date.now(),r.s.t+1);graba()}}
  else if(r&&cfg.base!=null&&r.s.t!==cfg.base&&S.t!==cfg.base&&r.s.t!==S.t){guardaOtra(usar?S:r.s);aviso('Había cambios en los dos dispositivos. Se queda lo más reciente; lo otro está en Ajustes.')}
  if(usar){adopta(r.s);cfg.base=S.t}
  else if(!r||S.t>r.s.t){const c=JSON.parse(JSON.stringify(S));await escribe(c,r?.salt);cfg.base=c.t}
  else cfg.base=S.t}
async function sincroniza({fuerza,primera}={}){
  if(!cfg||sy.halt&&!fuerza)return null;if(sy.busy){sy.otra=true;return null}
  sy.busy=true;sy.halt=false;pintaSync('busy');let err=null;
  try{const run=()=>ciclo(primera);navigator.locks?await navigator.locks.request('valley_sync',run):await run();cfg.ult=Date.now();guardaCfg();sy.err=null;pintaSync('ok')}
  catch(e){err=e.tipo?e:falla('raro','Error inesperado al sincronizar.');sy.err=err;sy.halt=['token','clave','permiso','version','formato'].includes(err.tipo);pintaSync('err')}
  sy.busy=false;if(sy.otra){sy.otra=false;programaSync(2000)}return err}
function programaSync(ms=3000){if(!cfg||sy.halt)return;clearTimeout(sy.tm);sy.tm=setTimeout(()=>sincroniza(),ms)}
const textoSync=()=>!cfg?'Desactivada en este dispositivo.':sy.est==='busy'?'Sincronizando…':sy.est==='err'&&sy.err?sy.err.message+(sy.halt?' Corrígelo y pulsa «Sincronizar ahora».':' Se volverá a intentar.'):'Activa.'+(cfg.ult?` Última vez: ${new Date(cfg.ult).toLocaleString('es-ES',{dateStyle:'short',timeStyle:'short'})}.`:'');
function pintaSync(e){sy.est=e;const x=$('#syst');if(x)x.textContent=textoSync();document.body.dataset.sy=e==='err'&&sy.halt?'err':''}
async function activa(token,p1,p2){const ant=cfg;token=token.trim()||ant?.token||'';if(!token)return'Pega el token de GitHub (empieza por github_pat_).';if(!ant||p1||p2){if(p1.length<8)return'La contraseña de cifrado debe tener al menos 8 caracteres.';if(p1!==p2)return'Las dos contraseñas no coinciden.'}
  cfg={token,pass:(p1||ant.pass).normalize('NFC'),gist:ant?.token===token?ant.gist:''};clave.id='';let e=await sincroniza({fuerza:true,primera:true});
  if(e?.tipo==='clave'&&cfg.gist&&await pregunta('La contraseña no coincide','Ya hay una copia en GitHub con otra contraseña. Si no la recuerdas, puedes sustituirla por la partida de este dispositivo. Lo que solo estuviera allí se pierde.',[['','Probar otra contraseña'],['si','Sustituir la copia']])==='si'){clave.id='';if(!S.t)keep(true);try{const c=JSON.parse(JSON.stringify(S));await escribe(c);cfg.base=c.t;cfg.ult=Date.now();guardaCfg();sy.err=null;sy.halt=false;pintaSync('ok');e=null}catch(x){e=x}}
  if(!e)return'';cfg=ant;guardaCfg();sy.err=null;sy.halt=false;pintaSync(ant?'ok':'off');return e.message}
// Todas tus apps de carlosmera10.github.io comparten almacenamiento: se puede reutilizar el token de otra
function otroToken(){try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k===SYNC_KEY||!/_sync$/.test(k))continue;const c=JSON.parse(localStorage.getItem(k));if(typeof c?.token==='string'&&/^(github_pat_|ghp_)/.test(c.token))return c.token}}catch{}return''}
addEventListener('online',()=>sincroniza());
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(cfg&&cfg.base!==S.t)sincroniza()}else programaSync(500)});
setInterval(()=>{if(!document.hidden)sincroniza()},180000);
