// Limpieza de todo lo que llega de fuera: archivo de partida, copia de seguridad y el propio almacenamiento.
// Solo pasan campos conocidos, con el tipo correcto y textos sin caracteres de HTML.
// Va aparte para que la prueba de seguridad (pruebas/seguridad.py) pueda atacarla directamente.
const texto=v=>String(v??'').replace(/[<>"&`\u0000-\u001f\u007f]/g,'').slice(0,80);
const ID=/^-?[\w().]{1,40}$/,NOMBRE=/^[A-Za-z]{1,30}$/;
function limpiaPartida(v){
  if(!v||typeof v!=='object'||!v.cal||!v.inv||!v.fl||!v.tools||!v.bd)return null;
  const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{},lista=x=>Array.isArray(x)?x.slice(0,5000):[];
  const n=(x,a=0,b=1e9)=>{x=Math.round(+x);return Number.isFinite(x)?Math.min(b,Math.max(a,x)):a};
  const cuenta=(o,re,a,b)=>Object.fromEntries(Object.entries(obj(o)).filter(([k])=>re.test(k)).slice(0,500).map(([k,x])=>[k,n(x,a,b)]));
  const conocido=k=>!!(D.es[k]||k.startsWith('(BC)')&&D.bes[k.slice(4)]);
  const c=obj(v.cal),r={};
  r.inv=Object.fromEntries(Object.entries(obj(v.inv)).filter(([k])=>conocido(k)).map(([k,o])=>{o=obj(o);return[k,{n:n(o.n),q:cuenta(o.q,/^[0-4]$/),w:Object.fromEntries(Object.entries(obj(o.w)).slice(0,50).map(([w,x])=>[texto(w),n(x)]))}]}));
  r.oth=lista(v.oth).slice(0,2000).map(x=>[texto(x?.[0]),texto(x?.[1]),n(x?.[2])]);
  r.crops={};for(const[k,x]of Object.entries(obj(v.crops))){const[id,lb,d]=k.split('|');if(D.es[id])r.crops[id+'|'+texto(lb).replace(/\|/g,'')+'|'+n(d,-1,999)]=n(x)}
  r.mach=Object.fromEntries(Object.entries(obj(v.mach)).filter(([k])=>D.bes[k]).map(([k,x])=>[k,[n(x?.[0]),n(x?.[1])]]));
  r.build=lista(v.build).filter(b=>/^[A-Za-z' ]{1,40}$/.test(b));
  r.tools=cuenta(v.tools,/^(Axe|Pickaxe|Hoe|WateringCan|FishingRod|Pan)$/,0,6);
  r.ver=texto(v.ver);r.name=texto(v.name);r.farm=texto(v.farm);
  r.cal={s:n(c.s,0,3),d:n(c.d,1,28),y:n(c.y,1,999),w:WX[c.w]?c.w:'s',m:WX[c.m]?c.m:''};
  r.luck=Number.isFinite(+v.luck)?Math.max(-1,Math.min(1,+v.luck)):0;
  r.money=n(v.money);r.earned=n(v.earned,0,1e12);r.xp=[0,1,2,3,4].map(i=>n(v.xp?.[i],0,1e6));r.prof=lista(v.prof).map(x=>n(x,0,99));
  r.mine=n(v.mine,0,1e5);r.bag=n(v.bag,0,999);r.house=n(v.house,0,3);r.cave=n(v.cave,0,2);
  r.bun=Object.fromEntries(Object.entries(obj(v.bun)).filter(([k])=>/^\d{1,4}$/.test(k)).map(([k,x])=>[k,lista(x).slice(0,20).map(y=>y?1:0)]));
  r.arr=lista(v.arr).slice(0,10).map(y=>y?1:0);
  r.bd=lista(v.bd).filter(Array.isArray).map(b=>[n(b[0],-1,6),n(b[1],0,999),texto(b[2]),n(b[3],0,99),lista(b[4]).filter(Array.isArray).slice(0,20).filter(x=>ID.test(x[0])).map(x=>[String(x[0]),n(x[1],0,9999),n(x[2],0,4)]),texto(b[5])]).filter(b=>b[0]>=0);
  const FL=['canReadJunimoText','JojaMember','ccCraftsRoom','ccPantry','ccFishTank','ccBoilerRoom','ccVault','ccBulletin','willyBoatFixed','Visited_Island','HasRustyKey','HasSkullKey','HasClubCard','jojaPantry','jojaVault','jojaBoilerRoom','jojaCraftsRoom','jojaFishTank','CF_Fair','CF_Fish','CF_Mines','CF_Sewer','CF_Spouse','CF_Statue','museumComplete'];
  r.fl=lista(v.fl).filter(x=>FL.includes(x));
  r.fr=Object.fromEntries(Object.entries(obj(v.fr)).filter(([k])=>NOMBRE.test(k)).map(([k,x])=>[k,[n(x?.[0],0,1e5),n(x?.[1],0,9),/^\w{0,20}$/.test(x?.[2])?x[2]:'']]));
  r.fish=lista(v.fish).filter(x=>ID.test(x));r.mus=n(v.mus);r.ship=n(v.ship);r.cook=n(v.cook);r.craftN=n(v.craftN);r.when=n(v.when,0,8e15);
  return r}
// Deja solo campos conocidos y con el tipo correcto, venga de una copia o del almacenamiento
function sanea(o){
  if(!o||typeof o!=='object'||!o.cal||typeof o.cal!=='object')return null;
  const num=(v,a,b,d)=>{v=Math.round(+v);return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d},obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{},lista=v=>Array.isArray(v)?v:[];
  const nums=(v,re)=>Object.fromEntries(Object.entries(obj(v)).filter(([k,x])=>re.test(k)&&Number.isFinite(+x)).map(([k,x])=>[k,+x]));
  const r=NUEVA(),c=o.cal,vec=/^[A-Za-z]+$/,tx=texto;
  r.t=num(o.t,0,8e15,0);r.money=num(o.money,0,99999999,500);
  r.cal={s:num(c.s,0,3,0),d:num(c.d,1,28,1),y:num(c.y,1,99,1),w:WX[c.w]?c.w:'s',m:WX[c.m]?c.m:''};
  r.ov=nums(o.ov,/^[\w.-]+$/);r.goals=lista(o.goals).filter(g=>D.goals.some(x=>x[0]===g));
  const dn=obj(o.done);if(dn.l)r.done={k:num(dn.k,0,9999,0),l:lista(dn.l).map(tx)};
  const G=obj(o.gift);r.gift={w:num(G.w,0,9999,0),n:nums(G.n,vec),d:nums(G.d,vec),t:nums(G.t,vec)};
  for(const[k,v]of Object.entries(obj(o.ui)))if(/^\w{1,4}$/.test(k))r.ui[k]=Array.isArray(v)?v.slice(0,200).map(tx):tx(v);
  const m=obj(o.man);if(Object.keys(m).length){const i=nums(m.inv,/^[\w()]+$/),t=obj(m.tools);r.man={lv:[0,1,2,3,4].map(k=>num(m.lv?.[k],0,10,0)),mine:num(m.mine,0,120,0),bag:num(m.bag,12,36,12),house:num(m.house,0,3,0),b:lista(m.b).map(tx),tools:{Axe:num(t.Axe,0,4,0),Pickaxe:num(t.Pickaxe,0,4,0),Hoe:num(t.Hoe,0,4,0),WateringCan:num(t.WateringCan,0,4,0)},inv:Object.fromEntries(Object.entries(i).filter(([k])=>D.es[k]||D.bes[k.slice(4)])),
    plant:lista(m.plant).filter(p=>p&&D.crops.some(x=>x[0]===p.id)).map(p=>({id:p.id,n:num(p.n,1,9999,1),r:num(p.r,0,99999,0),...(p.g?{g:1}:{})}))}}
  r.save=limpiaPartida(o.save);
  return r}
// Estado guardado en este navegador: también se limpia, porque otra app del mismo dominio podría haberlo cambiado
const leeEstado=()=>{try{return sanea(JSON.parse(localStorage.getItem(K)))}catch{return null}};
