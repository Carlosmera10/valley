// Ajustes, menú «Más», avisos, instalación y arranque.
const abreDlg=d=>{d.showModal();if(!('CloseWatcher'in window))history.pushState({...history.state,dlg:1},'')};
// Tocar fuera cierra. Atrás, en una ficha, vuelve a la anterior antes de cerrar.
for(const d of document.querySelectorAll('dialog')){d.addEventListener('click',e=>{if(e.target===d)d.close()});d.addEventListener('close',()=>{if(history.state?.dlg)history.back()})}
$('#sh').addEventListener('cancel',e=>{if(pila.length>1&&e.cancelable){e.preventDefault();atras()}});
addEventListener('popstate',()=>{if(!('CloseWatcher'in window))for(const d of document.querySelectorAll('dialog[open]'))d.close()});

let avT=0;function aviso(txt,boton,fn){const a=$('#av');$('#avt').textContent=txt;const b=$('#avb');b.hidden=!boton;b.textContent=boton||'';b.onclick=()=>{a.hidden=true;fn?.()};a.hidden=false;clearTimeout(avT);avT=setTimeout(()=>a.hidden=true,boton?7000:5000)}
// Devuelve la clave del botón elegido o '' si se cierra
const pregunta=(t,x,bt)=>new Promise(ok=>{const d=$('#ask');$('#askt').textContent=t;$('#askx').textContent=x;$('#askb').innerHTML=bt.map(([k,l],i)=>`<button class="b${i?' q':''}" data-ask="${k}">${l}</button>`).join('');d.returnValue='';const fin=()=>{d.removeEventListener('close',fin);ok(d.returnValue)};d.addEventListener('close',fin);abreDlg(d)});
$('#askb').onclick=e=>{const k=e.target.dataset.ask;if(k!==undefined)$('#ask').close(k)};

function abreMas(){const C=crops(),rd=C.filter(c=>c.d===0).reduce((a,c)=>a+c.n,0),px=C.find(c=>c.d>0),fi=D.fish.filter(f=>fishNow(f)&&!fishDone(f[0])).length,B=bundles().filter(b=>b.r<6);
  const X={cu:rd?`${nf(rd)} para cosechar`:px?`Cosecha en ${px.d} ${px.d===1?'día':'días'}`:'Qué plantar hoy',pe:`${fi} salen hoy y te faltan`,cc:`${B.filter(b=>b.done).length} de ${B.length} completos`,mi:S.goals.length?`${S.goals.length} ${S.goals.length===1?'meta':'metas'} en marcha`:'Habilidades, metas y cofres',do:'En qué menú del juego está cada dato',aj:cfg?'Sincronización y copias':'Instalar, sincronizar y copias'};
  $('#masl').innerHTML=TAB.filter(x=>X[x[0]]).map(([k,l])=>`<button data-go="${k}"${k===tab?' aria-current="page"':''}>${ic(k)}<span><b>${l}</b><small>${X[k]}</small></span></button>`).join('');abreDlg($('#mas'))}

// ---------- instalación
let pideInst=null;const instalada=()=>matchMedia('(display-mode:standalone)').matches||navigator.standalone;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();pideInst=e;pintaInst()});
addEventListener('appinstalled',()=>{pideInst=null;pintaInst();aviso('App instalada. Ábrela desde su icono.')});
const noInst=()=>{try{return localStorage.getItem('valley_noinst')}catch{return 1}};
function pintaInst(){$('#inst').hidden=!(pideInst&&!instalada()&&!noInst()&&tab==='hoy');if(tab==='aj'&&$('#ajinst'))$('#ajinst').innerHTML=vistaInst()}
const vistaInst=()=>instalada()?'<p>Ya la tienes instalada en este dispositivo.</p>':pideInst?'<p>Se abre a pantalla completa y funciona sin conexión.</p><button class="b" data-aj="inst">Instalar</button>':'<p><b>Android:</b> en Chrome, menú ⋮, «Añadir a pantalla de inicio» y luego «Instalar».</p><p><b>Ordenador:</b> en Chrome o Edge, icono de instalar a la derecha de la barra de direcciones.</p>';

// ---------- ajustes
function vistaAjustes(){const ot=!cfg&&clavesOtras().length>0,co=leeOtra(),campo=(id,l,p)=>`<label for="${id}">${l}<input type="password" id="${id}" autocomplete="off" placeholder="${p}"></label>`;
  return`<h2>Ajustes</h2><div class="g2 aj" style="margin-top:14px"><div class="st"><div class="card"><h3>Sincronizar móvil y ordenador</h3><p id="syst" role="status">${esc(textoSync())}</p>
  ${ot?'<div class="aviso"><p>Otra de tus apps ya tiene un token de GitHub en este navegador.</p><button class="b" data-aj="usa">Usar ese token</button></div>':''}
  ${cfg?'<div class="row"><button class="b" data-aj="sync">Sincronizar ahora</button><button class="b q" data-aj="off">Desactivar aquí</button></div><details><summary>Cambiar token o contraseña</summary>':''}
  <div class="campos">${campo('sk','Token de GitHub',cfg?'Guardado':'github_pat_…')}${campo('s1','Contraseña de cifrado',cfg?'Solo si la cambias':'Mínimo 8 caracteres')}${campo('s2','Repite la contraseña','')}<p class="err" id="syer" role="alert"></p><button class="b" data-aj="on">${cfg?'Guardar cambios':'Activar sincronización'}</button></div>${cfg?'</details>':''}
  <details><summary>Cómo conseguir el token</summary><p>Si ya usas la sincronización en Hábitos o Vacaciones, vale el mismo token. Si no, créalo en el ordenador:</p><ol><li>Entra en github.com y pulsa tu foto, arriba a la derecha. Elige <b>Settings</b>.</li><li>Abajo del todo del menú izquierdo: <b>Developer settings</b>.</li><li><b>Personal access tokens</b>, <b>Fine-grained tokens</b>, <b>Generate new token</b>.</li><li>Nombre: «Almanaque». Caducidad: un año. En <b>Repository access</b> deja <b>Public repositories</b>.</li><li>En <b>Permissions</b>, pestaña <b>Account</b>, añade <b>Gists</b> con <b>Read and write</b>. Nada más.</li><li>Pulsa <b>Generate token</b> y cópialo: solo se muestra una vez.</li><li>Pégalo aquí, inventa una contraseña y activa. En el otro dispositivo, repite con el mismo token y la misma contraseña.</li></ol></details>
  <p class="sm dim">Tu partida viaja cifrada a un Gist secreto de tu cuenta. El token se guarda solo en este dispositivo. La contraseña no se guarda: se convierte en una llave que el navegador usa pero no deja copiar.</p></div>
  <div class="card"><h3>Copia de seguridad</h3><p>Guarda todo lo que has apuntado en un archivo.</p><div class="row"><button class="b" data-aj="exp">Guardar copia</button><button class="b q" data-aj="imp">Recuperar copia</button></div>${co?`<div class="aviso"><p>Hay otra partida guardada de una sincronización anterior: ${cuando(co)}.</p><div class="row"><button class="b" data-aj="otra">Usar esa</button><button class="b q" data-aj="tira">Borrarla</button></div></div>`:''}</div></div>
  <div class="st"><div class="card"><h3>Instalar la app</h3><div id="ajinst">${vistaInst()}</div></div>
  <div class="card"><h3>Aspecto</h3><label class="lin">Colores<select id="tema">${[['','Como el móvil'],['light','Claro'],['dark','Oscuro']].map(([v,l])=>`<option value="${v}"${tema()===v?' selected':''}>${l}</option>`).join('')}</select></label></div>
  <div class="card"><h3>Partida</h3><p>En el ordenador puedes cargar el archivo de tu partida en lugar de apuntarlo todo.</p><div class="row"><button class="b q" id="load">Cargar archivo</button><button class="b q" data-aj="cero">Empezar de cero</button></div></div></div></div>`}
const tema=()=>{try{return localStorage.getItem('valley_tema')||''}catch{return''}},ponTema=()=>{const t=tema();t?document.documentElement.dataset.theme=t:delete document.documentElement.dataset.theme};
document.addEventListener('change',e=>{if(e.target.id==='tema'){try{localStorage.setItem('valley_tema',e.target.value)}catch{}ponTema()}if(e.target.id==='copia')importa(e.target.files[0])});
async function importa(f){$('#copia').value='';if(!f)return;if(f.size>5e6)return aviso('Ese archivo es demasiado grande para ser una copia del almanaque.');let s=null;try{const o=JSON.parse(await f.text());s=sanea(o.app==='valley'?o.estado:null)}catch{}if(!s)return aviso('Ese archivo no es una copia del almanaque.');if(await pregunta('¿Recuperar esta copia?',`Sustituye lo que tienes ahora (${cuando(S)}) por la copia: ${cuando(s)}.`,[['si','Recuperar copia'],['','Cancelar']])!=='si')return;const a=S;adopta(s);save();aviso('Copia recuperada.','Deshacer',()=>{S=a;save()})}
async function ajusta(b){const k=b.dataset.aj;if(!k)return;
  if(k==='inst'&&pideInst){const p=pideInst;pideInst=null;p.prompt();await p.userChoice;pintaInst()}
  if(k==='noinst'){try{localStorage.setItem('valley_noinst','1')}catch{}pintaInst()}
  if(k==='usa'){const t=otroToken();if(!t){aviso('No he encontrado un token válido en tus otras apps.');return}$('#sk').value=t;b.parentElement.hidden=true;$('#s1').focus()}
  if(k==='on'){b.disabled=true;$('#syer').textContent='Comprobando…';const m=await activa($('#sk').value,$('#s1').value,$('#s2').value);if(m){b.disabled=false;$('#syer').textContent=m}else{aviso('Sincronización activada.');draw()}}
  if(k==='sync'){await sincroniza({fuerza:true});if(tab==='aj')draw()}
  if(k==='off'&&await pregunta('¿Desactivar aquí?','Se borran el token y la llave de este dispositivo. Tus datos y la copia de GitHub no cambian.',[['si','Desactivar'],['','Cancelar']])==='si'){desactiva();draw()}
  if(k==='exp'){const a=document.createElement('a'),f=new Date();a.href=URL.createObjectURL(new Blob([JSON.stringify({app:'valley',v:1,estado:S})],{type:'application/json'}));a.download=`almanaque-${f.getFullYear()}-${String(f.getMonth()+1).padStart(2,'0')}-${String(f.getDate()).padStart(2,'0')}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000);aviso('Copia guardada en Descargas.')}
  if(k==='imp')$('#copia').click();
  if(k==='otra'){const o=leeOtra();if(o){guardaOtra(S);S=o;save();aviso('Partida recuperada. La anterior queda guardada aquí.')}}
  if(k==='tira'){localStorage.removeItem(OTRA_KEY);draw()}
  if(k==='cero'&&await pregunta('¿Empezar de cero?',`Se borra lo apuntado (${cuando(S)}) y vuelves al 1 de primavera del año 1.${cfg?' También en tus otros dispositivos.':''}`,[['si','Empezar de cero'],['','Cancelar']])==='si'){const a=S;S=NUEVA();save();aviso('Partida nueva.','Deshacer',()=>{S=a;save()})}}

// ---------- arranque
// Si otra web mete el almanaque dentro de un marco (para engañarte con clics), no se muestra
if(window.top!==window.self){document.body.textContent='Abre el almanaque en su propia dirección: carlosmera10.github.io/valley';throw Error('El almanaque no funciona dentro de otra página')}
S=leeEstado()||NUEVA();
ponTema();
{const q=new URLSearchParams(location.search).get('abrir');let k=Object.keys(HASH).find(x=>HASH[x]===q)||deHash();
 // El móvil puede cerrar la app mientras juegas: si vuelves pronto, sigues donde estabas
 if(!k)try{const[t,h]=JSON.parse(localStorage.getItem('valley_tab'));if(HASH[t]&&Date.now()-h<18e5)k=t}catch{}
 tab=k||'hoy';const base=location.pathname;if(tab!=='hoy'&&!history.state?.sub){history.replaceState(null,'',base);history.pushState({sub:1},'','#'+HASH[tab])}else if(q)history.replaceState(history.state,'',base+'#'+HASH[tab]);
 draw();if(q==='objetos')$('#oq')?.focus()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)recuerda()});
document.addEventListener('change',()=>navigator.storage?.persist?.(),{once:true});
pintaSync(cfg?'ok':'off');sincroniza();
if('serviceWorker'in navigator&&/^https?:$/.test(location.protocol)&&!/[?&]nosw\b/.test(location.search))navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});
