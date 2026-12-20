'use strict';
const COLORS=['#14213D','#E8A33D','#C9DB3A','#C8473D','#4F8A5B','#7C6BB3','#2F9BB8','#B08968'];
const DEF={shots:['Derecha','Revés','Volea derecha','Volea izquierda','Devolución derecha','Devolución izquierda','Saque 1º','Saque 2º','Smash','Slice de derecha','Slice de revés'],
 RES:['Red','Largo','Ancho','Corto'],SRES:['Red','Largo','Ancho','Entró y perdí el punto'],
 CAUSES:['Posicionamiento','No me moví','No flexioné','Muy enérgico','Sin fuerza','Tarde en el golpe','Nervios'],
 serve1:'Saque 1º',serve2:'Saque 2º',entro:'Entró y perdí el punto'};
const KEY='cambiodelado:data',PREV='cambiodelado:prev',VER='2.1';
const LISTS={shots:'Golpes',RES:'Resultados del error',SRES:'Resultados del saque',CAUSES:'Causas'};
const LADOS=['Derecha','Izquierda'];
const h=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=s=>document.querySelector(s);
const str=(v,n=40)=>typeof v==='string'?v.trim().slice(0,n):'';
const same=(a,b)=>a.toLowerCase()===b.toLowerCase();
function today(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
const fmt=d=>String(d).split('-').reverse().join('-');
const strList=(a,def)=>{if(!Array.isArray(a))return [...def];const o=[];a.forEach(x=>{x=str(x);if(x&&!o.some(y=>same(y,x)))o.push(x)});return o};
function norm(j){
 j=j&&typeof j==='object'?j:{};
 const n={shots:strList(j.shots,DEF.shots),RES:strList(j.RES,DEF.RES),SRES:strList(j.SRES,DEF.SRES),CAUSES:strList(j.CAUSES,DEF.CAUSES),
  serve1:str(j.serve1)||DEF.serve1,serve2:str(j.serve2)||DEF.serve2,entro:str(j.entro)||DEF.entro,matches:[],curId:null,
  lastBackup:Number.isFinite(j.lastBackup)?j.lastBackup:null,seenIntro:!!j.seenIntro,created:Number.isFinite(j.created)?j.created:Date.now()};
 const ids=new Set();
 (Array.isArray(j.matches)?j.matches:[]).forEach(m=>{if(!m||typeof m!=='object')return;
  let id=Number.isFinite(m.id)?m.id:Date.now();while(ids.has(id))id++;ids.add(id);
  const ev=(Array.isArray(m.ev)?m.ev:[]).map(e=>{if(!e||typeof e!=='object')return null;const s=str(e.s);if(!s)return null;const o={s,ok:e.ok?1:0};
   if(!o.ok){const r=str(e.res);if(r)o.res=r;o.c=(Array.isArray(e.c)?e.c:[]).map(x=>str(x)).filter(Boolean).slice(0,2);if(LADOS.includes(e.lado))o.lado=e.lado}return o}).filter(Boolean);
  n.matches.push({id,date:/^\d{4}-\d{2}-\d{2}$/.test(m.date)?m.date:today(),rival:str(m.rival)||'Rival',ev})});
 n.curId=ids.has(j.curId)?j.curId:null;return n}
let D,loadWarn=null;
try{const raw=localStorage.getItem(KEY);let j=null;
 if(raw){try{j=JSON.parse(raw)}catch(e){try{localStorage.setItem(KEY+':corrupto',raw)}catch(_){}loadWarn='Tus datos estaban dañados. Guardé una copia aparte; contáctame para recuperarla.'}}
 D=norm(j)}catch(e){D=norm(null);loadWarn='Este navegador no permite guardar datos. Haz respaldos seguido.'}
let saveWarned=false;
function persist(){try{localStorage.setItem(KEY,JSON.stringify(D));return true}catch(e){if(!saveWarned){saveWarned=true;toast('⚠ No se pudo guardar. Haz un respaldo ahora.',7000)}return false}}
const isS=s=>s===D.serve1||s===D.serve2;
const rs=s=>isS(s)?D.SRES:D.RES;
const curM=()=>D.matches.find(m=>m.id===D.curId)||null;
const lastM=()=>D.matches.slice().sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:b.id-a.id)[0]||null;
const names=evs=>[...D.shots,...new Set(evs.map(e=>e.s).filter(s=>!D.shots.includes(s)))];
const BALLSVG=`<svg width="26" height="26" viewBox="-2 -10 110 110" style="display:block;margin:0 auto 2px"><defs><clipPath id="nb1"><path d="M50 50L50 4A46 46 0 0 1 96 50Z"/></clipPath><clipPath id="nb2"><path d="M50 50L96 50A46 46 0 1 1 50 4Z"/></clipPath></defs><g transform="translate(5 -5)"><g clip-path="url(#nb1)"><circle cx="50" cy="50" r="46" fill="#C9DB3A"/><path d="M14 22C44 36 44 64 14 78M86 22C56 36 56 64 86 78" fill="none" stroke="#fff" stroke-width="7"/></g></g><g clip-path="url(#nb2)"><circle cx="50" cy="50" r="46" fill="#C9DB3A"/><path d="M14 22C44 36 44 64 14 78M86 22C56 36 56 64 86 78" fill="none" stroke="#fff" stroke-width="7"/></g></svg>`;
let tab='reg',scope='all',sheet=null,det=null,pendingRestore=null,toastT=null;
function toast(t,ms=2200){let e=$('#toast');if(e)e.remove();document.body.insertAdjacentHTML('beforeend','<div id="toast"></div>');$('#toast').textContent=t;clearTimeout(toastT);toastT=setTimeout(()=>{const x=$('#toast');if(x)x.remove()},ms)}
function buzz(){try{navigator.vibrate&&navigator.vibrate(15)}catch(e){}}
function render(){
 persist();
 const c=curM();
 $('#sub').textContent=c?`vs ${c.rival} · ${fmt(c.date)}`:'Sin partido activo';
 $('#nav').innerHTML=[['reg','🎾','Registrar'],['hist','📅','Partidos'],['sum','BALL','Resumen'],['cfg','⚙️','Editar']].map(([k,i,t])=>`<button class="${tab==k?'on':''}" data-a="go" data-k="${k}"><span>${i=='BALL'?BALLSVG:i}</span>${t}</button>`).join('');
 ({reg:vReg,hist:vHist,sum:vSum,cfg:vCfg})[tab]();
 const old=$('#sh');if(old)old.remove();
 if(sheet&&tab=='reg')document.body.insertAdjacentHTML('beforeend',sheetHtml());
}
function modal(html){closeModal();document.body.insertAdjacentHTML('beforeend',`<div id="md"><div class="dim" style="z-index:30" data-a="closeModal"></div><div class="sheet" style="z-index:31;border-radius:20px;bottom:auto;top:12vh">${html}</div></div>`)}
function closeModal(){const m=$('#md');if(m)m.remove()}
const btnCancel='<br><br><button class="btn w" data-a="closeModal">Cancelar</button>';
/* ---------- Registrar ---------- */
function vReg(){
 const m=curM();
 if(!m){$('#main').innerHTML=`<div class="card"><h3>Nuevo partido</h3><p style="margin:0 0 4px">Rival</p><input id="rv" maxlength="40" placeholder="Nombre del rival"><p style="margin:10px 0 4px">Fecha</p><input id="dt" type="date" value="${today()}"><br><br><button class="btn a w" style="font-size:19px" data-a="startM">Empezar partido</button></div><p class="note">Tus datos se guardan solo en este teléfono.</p>`+banner();return}
 const c=(s,ok)=>m.ev.filter(e=>e.s==s&&!!e.ok==ok).length;
 $('#main').innerHTML=`<div class="regwrap"><p class="note" style="margin:0">✓ bueno = 1 toque · ✗ malo = elige resultado y hasta 2 causas</p><div class="shots">`+D.shots.map((s,i)=>`<div class="shot"><div class="nm">${h(s)}<small>${c(s,true)} ✓ · ${c(s,false)} ✗</small></div><button class="b g" data-a="good" data-i="${i}" aria-label="${h(s)} bueno">✓</button><button class="b r" data-a="bad" data-i="${i}" aria-label="${h(s)} malo">✗</button></div>`).join('')+
 `</div><div class="ctl"><button class="btn" data-a="undo">↶ Deshacer</button><button class="btn a" style="flex:1" data-a="endM">Terminar partido</button><small style="color:var(--mut)">${m.ev.length} golpes</small></div></div>`;
}
function startM(){const m={id:Date.now(),date:$('#dt').value||today(),rival:str($('#rv').value)||'Rival',ev:[]};D.matches.unshift(m);D.curId=m.id;render()}
function sheetHtml(){
 const s=sheet.s,sv=isS(s);
 return `<div id="sh"><div class="dim" data-a="closeSheet"></div><div class="sheet"><div class="row" style="justify-content:space-between"><b style="font-size:17px">${h(s)} ✗</b><span class="row"><button class="btn a" style="padding:8px 14px;font-size:15px" data-a="saveSheet">Guardar ✓</button><button class="btn sq" data-a="closeSheet" aria-label="Cerrar">✕</button></span></div>
 <div class="sec">1) ¿Cómo salió?${s===D.serve2?' (falta = doble falta)':''}</div>${rs(s).map((r,i)=>`<button class="pill big r ${sheet.res===r?'on':''}" data-a="pickR" data-i="${i}">${h(r)}</button>`).join('')}
 <div class="sec">2) Causas (hasta 2, opcional)</div>${D.CAUSES.map((r,i)=>`<button class="pill big c ${sheet.c.includes(r)?'on':''}" data-a="pickC" data-i="${i}">${h(r)}</button>`).join('')}
 ${sv?`<div class="sec">3) ¿Desde qué lado saqué?</div>${LADOS.map((l,i)=>`<button class="pill big r ${sheet.lado==l?'on':''}" data-a="pickL" data-i="${i}">${l}</button>`).join('')}`:''}
<p class="note" style="margin:8px 0 0">Se guarda solo al elegir resultado + 2 causas${sv?' + lado':''}.</p></div></div>`;
}
function autoSave(){if(sheet.res&&sheet.c.length==2&&(!isS(sheet.s)||sheet.lado))saveSheet();else render()}
function saveSheet(){const m=curM();if(!m||!sheet)return;const e={s:sheet.s,ok:0,c:sheet.c.slice()};if(sheet.res)e.res=sheet.res;if(sheet.lado)e.lado=sheet.lado;m.ev.push(e);sheet=null;buzz();render()}
/* ---------- Partidos ---------- */
function evText(e){return `${h(e.s)} ${e.ok?'✓':'✗'}${e.res?' · '+h(e.res):''}${e.c&&e.c.length?' · '+e.c.map(h).join(', '):''}${e.lado?' · '+h(e.lado):''}`}
function vHist(){
 const c=curM();
 if(det){const m=D.matches.find(x=>x.id==det);if(!m){det=null}else{
  const rows=names(m.ev).map(s=>{const o=m.ev.filter(e=>e.s==s);return{s,g:o.filter(e=>e.ok).length,b:o.filter(e=>!e.ok).length}}).filter(r=>r.g+r.b);
  $('#main').innerHTML=`<div><button class="btn" data-a="backList">← Partidos</button></div><div class="card" style="margin-top:10px"><h3>vs ${h(m.rival)} · ${fmt(m.date)}</h3>${rows.map(r=>`<div class="row" style="justify-content:space-between;padding:4px 0;border-bottom:1px solid #eee"><span>${h(r.s)}</span><span><b style="color:var(--ok)">${r.g} ✓</b> &nbsp; <b style="color:var(--bad)">${r.b} ✗</b></span></div>`).join('')||'Sin golpes registrados.'}</div>
  <div class="card"><h3>Editar partido</h3><p style="margin:0 0 4px">Rival</p><input id="em_r" maxlength="40" value="${h(m.rival)}"><p style="margin:10px 0 4px">Fecha</p><input id="em_d" type="date" value="${h(m.date)}"><br><br><button class="btn a w" data-a="saveMeta" data-id="${m.id}">Guardar cambios</button></div>
  <details class="card"><summary>Golpes registrados (${m.ev.length})</summary>${m.ev.map((e,i)=>({e,i})).reverse().map(({e,i})=>`<div class="item"><span style="flex:1;font-size:14px">${evText(e)}</span><button class="btn sq" data-a="delEv" data-id="${m.id}" data-i="${i}" aria-label="Borrar golpe">✕</button></div>`).join('')||'Ninguno.'}</details>
  ${c&&c.id==m.id?'<p class="note">Este partido sigue abierto en Registrar.</p>':`<button class="btn a w" data-a="reopen" data-id="${m.id}">Reabrir partido</button><br><br><button class="btn bad w" data-a="delM" data-id="${m.id}">Borrar partido</button>`}`;return}}
 if(!D.matches.length){$('#main').innerHTML=banner()+'<div class="card">Aún no hay partidos.</div>';return}
 $('#main').innerHTML=banner()+D.matches.map(m=>{const ok=m.ev.filter(e=>e.ok).length,p=m.ev.length?Math.round(ok/m.ev.length*100):0;
 return `<div class="hist" data-a="openM" data-id="${m.id}"><div><b>vs ${h(m.rival)}</b><br><small style="color:var(--mut)">${fmt(m.date)} · ${m.ev.length} golpes${c&&c.id==m.id?' · en curso':''}</small></div><div style="text-align:right"><b style="font-size:22px;color:${p>=60?'var(--ok)':'var(--bad)'}">${p}%</b><br><small style="color:var(--mut)">aciertos</small></div></div>`}).join('');
}
function days(){return D.lastBackup?Math.floor((Date.now()-D.lastBackup)/864e5):null}
function banner(){const d=days();if(!D.matches.length)return '';if(d!==null&&d<7)return '';return `<div class="card" style="background:#fbe9c8;font-size:14px">${d==null?'Aún no haces un respaldo.':'Hace '+d+' días que no haces un respaldo.'} Tus datos viven solo en este teléfono. <a href="#" data-a="goCfg">Hacer respaldo</a></div>`}
/* ---------- Respaldo ---------- */
if(window.CL_MANT)window.CL_MANT.backup=()=>exportData();
async function exportData(){const prev=D.lastBackup;D.lastBackup=Date.now();const b=new Blob([JSON.stringify({app:'cambiodelado',v:2,data:D})],{type:'application/json'});const r=await CLGuardar.guardar(b,'cambio-de-lado-respaldo-'+today()+'.json',{titulo:'Respaldo Cambio de Lado'});if(r==='cancelado'){D.lastBackup=prev;toast(CLGuardar.mensaje(r),3500);return}persist();toast(CLGuardar.mensaje(r),5000);render()}
function importFile(inp){const f=inp.files[0];inp.value='';if(!f)return;if(f.size>5e6){modal('<h3>Archivo muy grande</h3><button class="btn w" data-a="closeModal">Cerrar</button>');return}
 const r=new FileReader();r.onload=()=>{let j;try{j=JSON.parse(r.result)}catch(e){}
  if(!j||j.app!=='cambiodelado'||!j.data||!Array.isArray(j.data.matches)){modal('<h3>Archivo no válido</h3><p>No es un respaldo de Cambio de Lado.</p><button class="btn w" data-a="closeModal">Cerrar</button>');return}
  pendingRestore=norm(j.data);
  modal(`<h3>Restaurar respaldo</h3><p>Se reemplazarán tus ${D.matches.length} partidos actuales por ${pendingRestore.matches.length} del archivo. Guardo una copia de lo actual por si te arrepientes.</p><button class="btn a w" data-a="doRestore">Restaurar</button>${btnCancel}`)};r.readAsText(f)}
function doRestore(){try{localStorage.setItem(PREV,JSON.stringify(D))}catch(e){closeModal();toast('No pude guardar la copia previa. No restauré nada.',5000);return}
 D=pendingRestore;pendingRestore=null;D.lastBackup=Date.now();sheet=null;det=null;closeModal();render();toast('Respaldo restaurado')}
function hasPrev(){try{return !!localStorage.getItem(PREV)}catch(e){return false}}
function doUndoRestore(){try{const j=norm(JSON.parse(localStorage.getItem(PREV)));localStorage.removeItem(PREV);D=j;sheet=null;det=null;closeModal();render();toast('Datos anteriores recuperados')}catch(e){closeModal();toast('No se pudo recuperar')}}
/* ---------- Resumen ---------- */
function pie(data,size=170){
 const tot=data.reduce((a,d)=>a+d.v,0);if(!tot)return '<p class="note">Sin datos</p>';
 let a=-Math.PI/2,out='';const r=size/2-4,cx=size/2;
 data.forEach((d,i)=>{const ang=d.v/tot*2*Math.PI;if(data.length==1){out+=`<circle cx="${cx}" cy="${cx}" r="${r}" fill="${COLORS[i%8]}"/>`;return}
  const x1=cx+r*Math.cos(a),y1=cx+r*Math.sin(a),x2=cx+r*Math.cos(a+ang),y2=cx+r*Math.sin(a+ang);
  out+=`<path d="M${cx} ${cx}L${x1} ${y1}A${r} ${r} 0 ${ang>Math.PI?1:0} 1 ${x2} ${y2}Z" fill="${COLORS[i%8]}" stroke="#fff" stroke-width="2"/>`;a+=ang});
 return `<div class="row" style="align-items:flex-start"><svg width="${size}" height="${size}" style="flex:none">${out}</svg><div>${data.map((d,i)=>`<div class="leg"><i style="background:${COLORS[i%8]}"></i>${h(d.k)} <b>${Math.round(d.v/tot*100)}%</b></div>`).join('')}</div></div>`;
}
function cnt(arr,f){const m={};arr.forEach(e=>{[].concat(f(e)).forEach(k=>{if(k)m[k]=(m[k]||0)+1})});return Object.entries(m).map(([k,v])=>({k,v})).sort((a,b)=>b.v-a.v)}
function vSum(){
 if(!D.matches.length){$('#main').innerHTML='<div class="card">Aún no hay partidos. Registra el primero en la pestaña Registrar.</div>';return}
 const lm=lastM();
 const ev=scope=='all'?D.matches.flatMap(m=>m.ev):lm.ev;
 const bad=ev.filter(e=>!e.ok);
 const eff=names(ev).map(s=>{const o=ev.filter(e=>e.s==s);return{s,n:o.length,g:o.filter(e=>e.ok).length}}).filter(x=>x.n&&!isS(x.s)).sort((a,b)=>a.g/a.n-b.g/b.n);
 const w=eff[0];
 const sv=n=>{const o=ev.filter(e=>e.s==n);const ent=o.filter(e=>e.ok||e.res==D.entro);return{n:o.length,ent:ent.length,won:o.filter(e=>e.ok).length}};
 const s1=sv(D.serve1),s2=sv(D.serve2);
 const pc=(a,b)=>b?Math.round(a/b*100)+'%':'–';
 $('#main').innerHTML=`<div class="row" style="justify-content:center;margin-bottom:8px"><button class="pill ${scope=='last'?'on':''}" data-a="scope" data-k="last">Último partido</button><button class="pill ${scope=='all'?'on':''}" data-a="scope" data-k="all">Acumulado</button></div>
 ${scope=='last'?`<p class="note" style="margin-top:0">vs ${h(lm.rival)} · ${fmt(lm.date)}</p>`:''}
 <div class="cards2"><div class="card"><h3>¿En qué golpes fallo más?</h3>${pie(cnt(bad,e=>e.s))}</div>
 ${w?`<div class="card" style="background:#fbe9c8"><b>💡 Golpe más débil:</b> ${h(w.s)} (${Math.round(w.g/w.n*100)}% de aciertos, ${w.n-w.g} errores de ${w.n}).</div>`:''}
 <div class="card"><h3>¿Por qué fallo? (causas)</h3>${pie(cnt(bad,e=>e.c),150)}</div>
 <div class="card"><h3>¿Cómo salen mis errores?</h3>${pie(cnt(bad,e=>e.res),150)}</div>
 <div class="card"><h3>Dobles faltas por lado</h3>${pie(cnt(ev.filter(e=>e.s==D.serve2&&!e.ok&&e.res&&e.res!=D.entro),e=>e.lado),150)}</div>
 <div class="card"><h3>Saque: 1º vs 2º</h3><table style="width:100%;font-size:15px;border-collapse:collapse"><tr style="color:var(--mut)"><td></td><td>1º saque</td><td>2º saque</td></tr>
 <tr><td>% que entra</td><td><b>${pc(s1.ent,s1.n)}</b></td><td><b>${pc(s2.ent,s2.n)}</b></td></tr>
 <tr><td>% puntos ganados</td><td><b>${pc(s1.won,s1.ent)}</b></td><td><b>${pc(s2.won,s2.ent)}</b></td></tr></table>
 <p class="note" style="text-align:left">En saque, ✓ = punto ganado. ✗ = falta (red/largo/ancho) o "${h(D.entro)}".</p></div>
 <div class="card"><h3>Aciertos por golpe</h3>${eff.slice().reverse().map(x=>{const p=Math.round(x.g/x.n*100);return `<div style="margin-bottom:8px"><div class="row" style="justify-content:space-between;font-size:14px"><span>${h(x.s)}</span><b>${p}% <small style="color:var(--mut);font-weight:400">(${x.n})</small></b></div><div class="bar"><div style="width:${p}%;background:var(--ok)"></div><div style="flex:1;background:var(--bad)"></div></div></div>`}).join('')}</div></div>`;
}
/* ---------- Editar ---------- */
function vCfg(){
 const lst=(k)=>{const arr=D[k];return `<details class="card" open><summary>${LISTS[k]}</summary>${arr.map((s,i)=>`<div class="item"><button class="nm" data-a="rename" data-k="${k}" data-i="${i}" aria-label="Renombrar ${h(s)}">${h(s)}${(k=='shots'&&isS(s))?' <small style="color:var(--mut)">(saque)</small>':''} <small style="color:var(--mut)">✎</small></button><button class="btn sq" data-a="mv" data-k="${k}" data-i="${i}" data-d="-1" aria-label="Subir">▲</button><button class="btn sq" data-a="mv" data-k="${k}" data-i="${i}" data-d="1" aria-label="Bajar">▼</button><button class="btn sq" style="color:var(--bad)" data-a="delItem" data-k="${k}" data-i="${i}" aria-label="Borrar">✕</button></div>`).join('')}<div class="row" style="margin-top:8px"><input id="n_${k}" maxlength="40" placeholder="Agregar…"><button class="btn a" data-a="addItem" data-k="${k}">+</button></div></details>`};
 $('#main').innerHTML=`<p class="note" style="text-align:left;margin:0 0 8px">Toca un nombre para cambiarlo. Todo es editable.</p><div class="cards2">`+Object.keys(LISTS).map(lst).join('')+
 `<div class="card"><h3>Respaldo</h3><p style="margin:0 0 8px;font-size:14px">${days()==null?'Aún no has hecho un respaldo.':'Último respaldo: hace '+days()+' días.'} Tus datos viven solo en este teléfono; la app te avisa cada semana.</p><button class="btn a" data-a="export">Descargar respaldo</button> <label class="btn" style="display:inline-block">Restaurar<input id="imp" type="file" accept=".json,application/json,.txt,text/plain" style="display:none"></label>${hasPrev()?'<br><br><button class="btn w" data-a="undoRestore">↶ Deshacer última restauración</button>':''}</div><div class="card"><button class="btn w" data-a="reset">Restablecer golpes y causas</button></div><div id="clm-host"></div></div>`;
}
function dupe(k,v,skip){return D[k].some((x,i)=>i!==skip&&same(x,v))}
function renameApply(k,old,v){
 if(k=='shots'){D.matches.forEach(m=>m.ev.forEach(e=>{if(e.s===old)e.s=v}));if(D.serve1===old)D.serve1=v;if(D.serve2===old)D.serve2=v}
 else if(k=='RES')D.matches.forEach(m=>m.ev.forEach(e=>{if(e.res===old&&!isS(e.s))e.res=v}));
 else if(k=='SRES'){D.matches.forEach(m=>m.ev.forEach(e=>{if(e.res===old&&isS(e.s))e.res=v}));if(D.entro===old)D.entro=v}
 else if(k=='CAUSES')D.matches.forEach(m=>m.ev.forEach(e=>{if(e.c)e.c=e.c.map(x=>x===old?v:x)}));
}
/* ---------- Acciones ---------- */
const A={
 go:d=>{tab=d.k;sheet=null;if(tab!='hist')det=null;render()},
 goCfg:()=>{tab='cfg';render()},
 startM,
 good:d=>{const m=curM();if(!m)return;m.ev.push({s:D.shots[+d.i],ok:1});buzz();render()},
 bad:d=>{sheet={s:D.shots[+d.i],res:null,c:[],lado:null};render()},
 undo:()=>{const m=curM();if(!m||!m.ev.length)return;const e=m.ev.pop();render();toast('Deshecho: '+e.s+(e.ok?' ✓':' ✗'))},
 endM:()=>{const m=curM();if(!m)return;modal(m.ev.length?`<h3>¿Terminar el partido?</h3><p>Podrás reabrirlo desde Partidos.</p><button class="btn a w" data-a="endOK">Sí, terminar</button>${btnCancel}`:`<h3>Partido sin golpes</h3><p>Si terminas ahora, se descarta.</p><button class="btn a w" data-a="endOK">Descartar y terminar</button>${btnCancel}`)},
 endOK:()=>{const m=curM();if(m&&!m.ev.length)D.matches=D.matches.filter(x=>x!==m);D.curId=null;closeModal();tab=D.matches.length?'sum':'reg';scope='last';render()},
 closeModal,
 closeSheet:()=>{sheet=null;render()},
 pickR:d=>{sheet.res=rs(sheet.s)[+d.i];autoSave()},
 pickC:d=>{const c=D.CAUSES[+d.i],a=sheet.c,i=a.indexOf(c);if(i>=0)a.splice(i,1);else{if(a.length==2)a.shift();a.push(c)}autoSave()},
 pickL:d=>{sheet.lado=LADOS[+d.i];autoSave()},
 saveSheet,
 openM:d=>{det=+d.id;render()},
 backList:()=>{det=null;render()},
 saveMeta:d=>{const m=D.matches.find(x=>x.id==d.id);if(!m)return;m.rival=str($('#em_r').value)||'Rival';const dt=$('#em_d').value;if(/^\d{4}-\d{2}-\d{2}$/.test(dt))m.date=dt;render();toast('Guardado')},
 delEv:d=>{const m=D.matches.find(x=>x.id==d.id);if(!m)return;m.ev.splice(+d.i,1);render();toast('Golpe borrado')},
 reopen:d=>{D.curId=+d.id;det=null;tab='reg';render()},
 delM:d=>modal(`<h3>¿Borrar este partido?</h3><p>No se puede deshacer.</p><button class="btn bad w" data-a="doDel" data-id="${+d.id}">Sí, borrar</button>${btnCancel}`),
 doDel:d=>{D.matches=D.matches.filter(m=>m.id!=d.id);det=null;closeModal();render()},
 scope:d=>{scope=d.k;render()},
 export:exportData,
 doRestore,
 undoRestore:()=>modal(`<h3>Deshacer restauración</h3><p>Vuelves a los datos que tenías antes de restaurar. Lo actual se reemplaza.</p><button class="btn a w" data-a="doUndoRestore">Recuperar</button>${btnCancel}`),
 doUndoRestore,
 rename:d=>{modal(`<h3>Cambiar nombre</h3><input id="rn" maxlength="40" value="${h(D[d.k][+d.i])}"><br><br><button class="btn a w" data-a="doRename" data-k="${d.k}" data-i="${+d.i}">Guardar</button>${btnCancel}`);const e=$('#rn');if(e)e.select()},
 doRename:d=>{const v=str($('#rn').value);if(!v)return;if(dupe(d.k,v,+d.i)){toast('Ya existe ese nombre');return}const old=D[d.k][+d.i];D[d.k][+d.i]=v;renameApply(d.k,old,v);closeModal();render()},
 mv:d=>{const arr=D[d.k],i=+d.i,j=i+ +d.d;if(j<0||j>=arr.length)return;[arr[i],arr[j]]=[arr[j],arr[i]];render()},
 addItem:d=>{const e=$('#n_'+d.k),v=str(e.value);if(!v)return;if(dupe(d.k,v,-1)){toast('Ya existe ese nombre');return}D[d.k].push(v);render()},
 delItem:d=>modal(`<h3>¿Quitar "${h(D[d.k][+d.i])}"?</h3><p>Los partidos ya guardados conservan sus datos.</p><button class="btn bad w" data-a="doDelItem" data-k="${d.k}" data-i="${+d.i}">Sí, quitar</button>${btnCancel}`),
 doDelItem:d=>{D[d.k].splice(+d.i,1);closeModal();render()},
 reset:()=>modal(`<h3>Restablecer ajustes</h3><p>Vuelve golpes, resultados y causas a los originales. No borra partidos.</p><button class="btn a w" data-a="doReset">Restablecer</button>${btnCancel}`),
 doReset:()=>{D.shots=[...DEF.shots];D.RES=[...DEF.RES];D.SRES=[...DEF.SRES];D.CAUSES=[...DEF.CAUSES];D.serve1=DEF.serve1;D.serve2=DEF.serve2;D.entro=DEF.entro;closeModal();render()},
 introOK:()=>{D.seenIntro=true;closeModal();render()},
 info:()=>modal(`<h3>🎾 Cambio de Lado · v${VER}</h3><p style="font-size:14px;margin:0 0 6px"><b>Para qué sirve:</b> registras cada golpe en los cambios de lado y ves en qué fallas.</p><p style="font-size:14px;margin:0 0 6px"><b>Cómo se usa:</b> ✓ bueno = 1 toque. ✗ malo = elige resultado y hasta 2 causas. En saque, ✓ = punto ganado.</p><p style="font-size:14px;margin:0 0 6px"><b>Tus datos:</b> quedan solo en este teléfono. Haz respaldo en Editar → Respaldo; la app avisa cada semana.</p><p style="font-size:14px;margin:0 0 10px"><b>Editar:</b> toca cualquier nombre para cambiarlo; ▲▼ ordena.</p><button class="btn a w" data-a="closeModal">Cerrar</button>`)
};
document.addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(!t)return;const f=A[t.dataset.a];if(!f)return;if(t.tagName=='A')e.preventDefault();f(t.dataset,t,e)});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='imp')importFile(e.target)});
render();
if(loadWarn)modal(`<h3>Aviso</h3><p style="font-size:14px">${h(loadWarn)}</p><button class="btn a w" data-a="closeModal">Entiendo</button>`);
else if(!D.seenIntro)modal('<h3>Antes de empezar</h3><p style="font-size:14px">Cambio de Lado registra tus golpes para que veas en qué fallas. Tus datos se guardan solo en este teléfono: haz respaldos de vez en cuando (Editar → Respaldo).</p><button class="btn a w" data-a="introOK">Entiendo</button>');
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
