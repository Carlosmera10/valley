// Sincronización entre dispositivos: un Gist secreto de GitHub, cifrado (AES-256), igual que en Hábitos y Vacaciones.
// Gana la copia más reciente. Si los dos dispositivos han cambiado a la vez, la otra se guarda y se puede recuperar en Ajustes.
const SYNC_KEY='valley_v1_sync',OTRA_KEY='valley_v1_otra',SYNC_FILE='valley-sync.json',SYNC_DESC='Almanaque de la granja: copia cifrada (no borrar ni editar)',ITER=600000,AAD='valley|1';
const te=new TextEncoder(),td=new TextDecoder();
const b64e=u=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)},b64d=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const falla=(tipo,msg)=>Object.assign(new Error(msg),{tipo});

const cuando=s=>`${EST[s.cal.s]} ${s.cal.d}, año ${s.cal.y}, ${g(s.money)}`;
const guardaOtra=s=>{try{localStorage.setItem(OTRA_KEY,JSON.stringify(s))}catch{}},leeOtra=()=>{try{return sanea(JSON.parse(localStorage.getItem(OTRA_KEY)))}catch{return null}};
// Pone otra partida, conservando los filtros de pantalla de este dispositivo
function adopta(s){const u=S.ui;S=s;S.ui={...u,fav:s.ui.fav||[],pr:s.ui.pr||'n'};graba();if($('#sh').open)ficha();if(tab!=='aj')draw();else cabecera()}

// Configuración: token y Gist. La contraseña NO se guarda: con ella se crea una llave AES que se guarda en IndexedDB
// marcada como «no extraíble», es decir, el navegador la usa para cifrar pero no deja leerla ni copiarla.
let cfg=null,passTmp='';try{const c=JSON.parse(localStorage.getItem(SYNC_KEY));if(typeof c?.token==='string'){cfg={token:c.token,gist:typeof c.gist==='string'?c.gist:'',base:c.base,ult:c.ult};if(typeof c.pass==='string')passTmp=c.pass}}catch{}
const guardaCfg=()=>{try{cfg?localStorage.setItem(SYNC_KEY,JSON.stringify({token:cfg.token,gist:cfg.gist,base:cfg.base,ult:cfg.ult})):localStorage.removeItem(SYNC_KEY)}catch{}};
const sy={busy:false,otra:false,tm:0,est:cfg?'ok':'off',err:null,halt:false},clave={salt:'',iter:0,k:null};
const idb=(modo,fn)=>new Promise((ok,ko)=>{let q;try{q=indexedDB.open('valley_llave',1)}catch(e){return ko(e)}q.onupgradeneeded=()=>q.result.createObjectStore('k');q.onerror=()=>ko(q.error);q.onsuccess=()=>{const db=q.result,t=db.transaction('k',modo),r=fn(t.objectStore('k'));t.oncomplete=()=>{db.close();ok(r?.result)};t.onerror=t.onabort=()=>{db.close();ko(t.error)}}});
const guardaLlave=()=>idb('readwrite',s=>s.put({salt:clave.salt,iter:clave.iter,k:clave.k},'sync')).catch(()=>{}),borraLlave=()=>idb('readwrite',s=>s.delete('sync')).catch(()=>{});
const listo=idb('readonly',s=>s.get('sync')).then(x=>{if(x?.k instanceof CryptoKey&&!x.k.extractable&&typeof x.salt==='string')Object.assign(clave,{salt:x.salt,iter:+x.iter,k:x.k})}).catch(()=>{});
async function deriva(salt,iter){if(clave.k&&clave.salt===salt&&clave.iter===iter)return clave.k;
  if(!passTmp)throw falla('clave','La copia de GitHub está cifrada con otra llave. Escribe la contraseña de cifrado en «Cambiar token o contraseña».');
  const b=await crypto.subtle.importKey('raw',te.encode(passTmp),'PBKDF2',false,['deriveKey']),k=await crypto.subtle.deriveKey({name:'PBKDF2',salt:b64d(salt),iterations:iter,hash:'SHA-256'},b,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  Object.assign(clave,{salt,iter,k});return k}
async function cifra(txt,salt){salt=salt||clave.salt||b64e(crypto.getRandomValues(new Uint8Array(16)));const iv=crypto.getRandomValues(new Uint8Array(12)),k=await deriva(salt,ITER),ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:te.encode(AAD)},k,te.encode(txt)));return JSON.stringify({app:'valley',v:1,kdf:'PBKDF2-SHA256',iter:ITER,salt,iv:b64e(iv),data:b64e(ct)})}
async function descifra(txt){let e;try{e=JSON.parse(txt)}catch{}if(e?.app!=='valley'||!e.data||typeof e.salt!=='string'||typeof e.iv!=='string')throw falla('formato','Los datos guardados en GitHub no tienen el formato esperado.');if(e.v!==1)throw falla('version','Los datos de GitHub son de una versión más nueva. Cierra y abre la app para actualizarla.');
  const k=await deriva(e.salt,Math.min(5e6,Math.max(1e5,+e.iter||ITER)));let p;try{p=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(e.iv),additionalData:te.encode(AAD)},k,b64d(e.data))}catch{throw falla('clave','La contraseña de cifrado no coincide con la de los datos de GitHub.')}
  let s=null;try{s=sanea(JSON.parse(td.decode(p)))}catch{}if(!s)throw falla('formato','Los datos guardados en GitHub no tienen el formato esperado.');return{s,salt:e.salt}}
// Tras una sincronización correcta, la contraseña escrita se cambia por la llave y se olvida
async function fijaLlave(){if(passTmp&&clave.k){await guardaLlave();passTmp=''}}
async function gh(ruta,metodo='GET',body){let r;try{r=await fetch('https://api.github.com'+ruta,{method:metodo,cache:'no-store',headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+cfg.token,...(body?{'Content-Type':'application/json'}:{})},body:body&&JSON.stringify(body)})}catch{throw falla('red','No se ha podido conectar con GitHub.')}
  if(r.ok)return r.json();if(r.status===401)throw falla('token','El token de GitHub no es válido o ha caducado.');if(r.status===429||r.status===403&&r.headers.get('x-ratelimit-remaining')==='0')throw falla('limite','GitHub ha limitado las peticiones.');if(r.status===403)throw falla('permiso','El token no tiene permiso para los Gists («Gists: Read and write»).');if(r.status===404)throw falla('falta','No se encuentra el Gist de sincronización.');throw falla('http',`GitHub ha respondido con un error (${r.status}).`)}
async function busca(){let b=null;for(let p=1;p<=10;p++){const l=await gh(`/gists?per_page=100&page=${p}`);for(const x of l)if(x.files?.[SYNC_FILE]&&(!b||x.created_at<b.created_at))b=x;if(l.length<100)break}return b?.id||''}
async function lee(){if(!cfg.gist)cfg.gist=await busca();if(!cfg.gist)return null;let x;try{x=await gh('/gists/'+encodeURIComponent(cfg.gist))}catch(e){if(e.tipo!=='falta')throw e;cfg.gist='';return null}const f=x.files?.[SYNC_FILE];if(!f)return null;let t=f.content;if(f.truncated||typeof t!=='string'){if(!/^https:\/\/gist\.githubusercontent\.com\//.test(f.raw_url))throw falla('formato','Los datos guardados en GitHub no tienen el formato esperado.');try{t=await(await fetch(f.raw_url,{cache:'no-store'})).text()}catch{throw falla('red','No se ha podido conectar con GitHub.')}}return descifra(t)}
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
  try{await listo;const run=()=>ciclo(primera);navigator.locks?await navigator.locks.request('valley_sync',run):await run();await fijaLlave();cfg.ult=Date.now();guardaCfg();sy.err=null;pintaSync('ok')}
  catch(e){err=e.tipo?e:falla('raro','Error inesperado al sincronizar.');sy.err=err;sy.halt=['token','clave','permiso','version','formato'].includes(err.tipo);pintaSync('err')}
  sy.busy=false;if(sy.otra){sy.otra=false;programaSync(2000)}return err}
function programaSync(ms=3000){if(!cfg||sy.halt)return;clearTimeout(sy.tm);sy.tm=setTimeout(()=>sincroniza(),ms)}
const textoSync=()=>!cfg?'Desactivada en este dispositivo.':sy.est==='busy'?'Sincronizando…':sy.est==='err'&&sy.err?sy.err.message+(sy.halt?' Corrígelo y pulsa «Sincronizar ahora».':' Se volverá a intentar.'):'Activa.'+(cfg.ult?` Última vez: ${new Date(cfg.ult).toLocaleString('es-ES',{dateStyle:'short',timeStyle:'short'})}.`:'');
function pintaSync(e){sy.est=e;const x=$('#syst');if(x)x.textContent=textoSync();document.body.dataset.sy=e==='err'&&sy.halt?'err':''}
const RE_TOKEN=/^(github_pat_[A-Za-z0-9_]{20,255}|ghp_[A-Za-z0-9]{30,40})$/;
async function activa(token,p1,p2){const ant=cfg,antC={...clave},antP=passTmp;token=token.trim()||ant?.token||'';if(!token)return'Pega el token de GitHub (empieza por github_pat_).';if(!RE_TOKEN.test(token))return'Eso no parece un token de GitHub. Debe empezar por github_pat_ y no llevar espacios.';
  if(!ant||p1||p2||!clave.k&&!passTmp){if(p1.length<8)return'La contraseña de cifrado debe tener al menos 8 caracteres.';if(p1!==p2)return'Las dos contraseñas no coinciden.'}
  cfg={token,gist:ant?.token===token?ant.gist:''};if(p1){passTmp=p1.normalize('NFC');Object.assign(clave,{salt:'',iter:0,k:null})}let e=await sincroniza({fuerza:true,primera:true});
  if(e?.tipo==='clave'&&passTmp&&cfg.gist&&await pregunta('La contraseña no coincide','Ya hay una copia en GitHub con otra contraseña. Si no la recuerdas, puedes sustituirla por la partida de este dispositivo. Lo que solo estuviera allí se pierde.',[['','Probar otra contraseña'],['si','Sustituir la copia']])==='si'){Object.assign(clave,{salt:'',iter:0,k:null});if(!S.t)keep(true);try{const c=JSON.parse(JSON.stringify(S));await escribe(c);await fijaLlave();cfg.base=c.t;cfg.ult=Date.now();guardaCfg();sy.err=null;sy.halt=false;pintaSync('ok');e=null}catch(x){e=x}}
  if(!e)return'';cfg=ant;Object.assign(clave,antC);passTmp=antP;guardaCfg();sy.err=null;sy.halt=false;pintaSync(ant?'ok':'off');return e.message}
function desactiva(){cfg=null;passTmp='';Object.assign(clave,{salt:'',iter:0,k:null});guardaCfg();borraLlave();clearTimeout(sy.tm);sy.halt=false;pintaSync('off')}
// Todas tus apps de carlosmera10.github.io comparten almacenamiento y otra puede tener ya un token de GitHub.
// Para enseñar el botón solo se miran los NOMBRES de las claves; el valor se lee únicamente al pulsar «Usar ese token»,
// y de él se toma solo el token (nunca la contraseña ni nada más).
const clavesOtras=()=>{const r=[];try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k!==SYNC_KEY&&/^[a-z][\w-]{0,40}_sync$/.test(k))r.push(k)}}catch{}return r};
function otroToken(){for(const k of clavesOtras()){try{const t=JSON.parse(localStorage.getItem(k))?.token;if(typeof t==='string'&&RE_TOKEN.test(t))return t}catch{}}return''}
addEventListener('online',()=>sincroniza());
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(cfg&&cfg.base!==S.t)sincroniza()}else programaSync(500)});
setInterval(()=>{if(!document.hidden)sincroniza()},180000);
