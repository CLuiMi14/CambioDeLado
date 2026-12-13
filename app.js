
const COLORS=['#14213D','#E8A33D','#C9DB3A','#C8473D','#4F8A5B','#7C6BB3','#2F9BB8','#B08968'];
const DEF={shots:['Derecha','Revés','Volea derecha','Volea izquierda','Devolución derecha','Devolución izquierda','Saque 1º','Saque 2º','Smash','Slice de derecha','Slice de revés'],
 RES:['Red','Largo','Ancho','Corto'],SRES:['Red','Largo','Ancho','Entró y perdí el punto'],
 CAUSES:['Posicionamiento','No me moví','No flexioné','Muy enérgico','Sin fuerza','Tarde en el golpe','Nervios']};
const KEY='cambiodelado:data';
let D;try{D=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!D||!Array.isArray(D.matches))D={shots:[...DEF.shots],RES:[...DEF.RES],SRES:[...DEF.SRES],CAUSES:[...DEF.CAUSES],matches:[],curId:null,lastBackup:null,seenIntro:false,created:Date.now()};
function persist(){try{localStorage.setItem(KEY,JSON.stringify(D))}catch(e){}}
var shots=D.shots,RES=D.RES,SRES=D.SRES,CAUSES=D.CAUSES,matches=D.matches;
const isS=s=>s.startsWith('Saque');
const rs=s=>isS(s)?SRES:RES;
const BALLSVG=`<svg width="26" height="26" viewBox="-2 -10 110 110" style="display:block;margin:0 auto 2px"><defs><clipPath id="nb1"><path d="M50 50L50 4A46 46 0 0 1 96 50Z"/></clipPath><clipPath id="nb2"><path d="M50 50L96 50A46 46 0 1 1 50 4Z"/></clipPath></defs><g transform="translate(5 -5)"><g clip-path="url(#nb1)"><circle cx="50" cy="50" r="46" fill="#C9DB3A"/><path d="M14 22C44 36 44 64 14 78M86 22C56 36 56 64 86 78" fill="none" stroke="#fff" stroke-width="7"/></g></g><g clip-path="url(#nb2)"><circle cx="50" cy="50" r="46" fill="#C9DB3A"/><path d="M14 22C44 36 44 64 14 78M86 22C56 36 56 64 86 78" fill="none" stroke="#fff" stroke-width="7"/></g></svg>`;
let cur=matches.find(m=>m.id===D.curId)||null,tab='reg',scope='all',sheet=null;
const $=s=>document.querySelector(s);
const esc=s=>s.replace(/'/g,"\\'");
function render(){
 D.curId=cur?cur.id:null;persist();
 $('#sub').textContent=cur?`vs ${cur.rival} · ${cur.date}`:'Sin partido activo';
 $('#nav').innerHTML=[['reg','🎾','Registrar'],['hist','📅','Partidos'],['sum','BALL','Resumen'],['cfg','⚙️','Editar']].map(([k,i,t])=>`<button class="${tab==k?'on':''}" onclick="go('${k}')"><span>${i=='BALL'?BALLSVG:i}</span>${t}</button>`).join('');
 ({reg,hist,sum,cfg})[tab]();
 const old=$('#sh');if(old)old.remove();
 if(sheet&&tab=='reg')document.body.insertAdjacentHTML('beforeend',sheetHtml());
}
function go(t){tab=t;sheet=null;render()}
function reg(){
 if(!cur){$('#main').innerHTML=`<div class="card"><h3>Nuevo partido</h3><p style="margin:0 0 4px">Rival</p><input id="rv" placeholder="Nombre del rival"><p style="margin:10px 0 4px">Fecha</p><input id="dt" type="date" value="${today()}"><br><br><button class="btn a" style="width:100%;font-size:19px" onclick="startM()">Empezar partido</button></div><p class="note">Tus datos se guardan solo en este teléfono.</p>`+banner();return}
 const c=(s,ok)=>cur.ev.filter(e=>e.s==s&&e.ok==ok).length;
 $('#main').innerHTML=`<p class="note" style="margin-top:0">✓ bueno = 1 toque · ✗ malo = elige resultado y hasta 2 causas</p>`+shots.map((s,i)=>`<div class="shot"><div class="nm">${s}<small>${c(s,1)} ✓ · ${c(s,0)} ✗</small></div><button class="b g" onclick="good(${i})">✓</button><button class="b r" onclick="bad(${i})">✗</button></div>`).join('')+
 `<div class="row" style="margin-top:12px"><button class="btn" onclick="cur.ev.pop();render()">↶ Deshacer</button><button class="btn a" style="flex:1" onclick="endM()">Terminar partido</button></div><p class="note">Total: ${cur.ev.length} golpes</p>`;
}
function startM(){const m={id:Date.now(),date:$('#dt').value||today(),rival:$('#rv').value.trim()||'Rival',ev:[]};matches.unshift(m);cur=m;render()}
function endM(){cur=null;tab='sum';scope='last';render()}
function today(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function good(i){cur.ev.push({s:shots[i],ok:1});render()}
function bad(i){sheet={s:shots[i],res:null,c:[],lado:null};render()}
function sheetHtml(){
 const s=sheet.s;
 return `<div id="sh"><div class="dim" onclick="sheet=null;render()"></div><div class="sheet"><div class="row" style="justify-content:space-between"><b style="font-size:17px">${s} ✗</b><span class="row"><button class="btn a" style="padding:8px 14px;font-size:15px" onclick="save()">Guardar ✓</button><span onclick="sheet=null;render()" style="font-size:20px;padding:4px 8px">✕</span></span></div>
 <div class="sec">1) ¿Cómo salió?${isS(s)?' (falta = doble falta si es 2º)':''}</div>${rs(s).map(r=>`<span class="pill big r ${sheet.res==r?'on':''}" onclick="pickR('${esc(r)}')">${r}</span>`).join('')}
 <div class="sec">2) Causas (hasta 2, opcional)</div>${CAUSES.map(r=>`<span class="pill big c ${sheet.c.includes(r)?'on':''}" onclick="pickC('${esc(r)}')">${r}</span>`).join('')}
 ${isS(s)?`<div class="sec">3) ¿Desde qué lado saqué?</div>${['Derecha','Izquierda'].map(l=>`<span class="pill big r ${sheet.lado==l?'on':''}" onclick="sheet.lado='${l}';render()">${l}</span>`).join('')}`:''}
<p class="note" style="margin:8px 0 0">Se guarda solo al elegir resultado + 2 causas.</p></div></div>`;
}
function pickR(r){sheet.res=r;render();if(sheet.c.length==2)save()}
function pickC(c){const a=sheet.c,i=a.indexOf(c);if(i>=0)a.splice(i,1);else{if(a.length==2)a.shift();a.push(c)}render();if(a.length==2&&sheet.res)save()}
function save(){cur.ev.push({s:sheet.s,ok:0,res:sheet.res||undefined,c:sheet.c.slice(),lado:sheet.lado||undefined});sheet=null;render()}
let det=null;
function hist(){
 if(det){const m=matches.find(x=>x.id==det);if(!m){det=null}else{
  const rows=shots.map(s=>{const o=m.ev.filter(e=>e.s==s);return{s,g:o.filter(e=>e.ok).length,b:o.filter(e=>!e.ok).length}}).filter(r=>r.g+r.b);
  $('#main').innerHTML=`<button class="btn" onclick="det=null;render()">← Partidos</button><div class="card" style="margin-top:10px"><h3>vs ${m.rival} · ${m.date}</h3>${rows.map(r=>`<div class="row" style="justify-content:space-between;padding:4px 0;border-bottom:1px solid #eee"><span>${r.s}</span><span><b style="color:var(--ok)">${r.g} ✓</b> &nbsp; <b style="color:var(--bad)">${r.b} ✗</b></span></div>`).join('')||'Sin golpes registrados.'}</div>
  ${cur&&cur.id==m.id?'<p class="note">Este partido sigue abierto en Registrar.</p>':`<button class="btn d" style="background:var(--bad)" onclick="delM(${m.id})">Borrar partido</button>`}`;return}}
 if(!matches.length){$('#main').innerHTML=banner()+'<div class="card">Aún no hay partidos.</div>';return}
 $('#main').innerHTML=banner()+matches.map(m=>{const ok=m.ev.filter(e=>e.ok).length,p=m.ev.length?Math.round(ok/m.ev.length*100):0;
 return `<div class="hist" onclick="det=${m.id};render()"><div><b>vs ${m.rival}</b><br><small style="color:var(--mut)">${m.date} · ${m.ev.length} golpes${cur&&cur.id==m.id?' · en curso':''}</small></div><div style="text-align:right"><b style="font-size:22px;color:${p>=60?'var(--ok)':'var(--bad)'}">${p}%</b><br><small style="color:var(--mut)">aciertos</small></div></div>`}).join('');
}
function delM(id){modal(`<h3>¿Borrar este partido?</h3><p>No se puede deshacer.</p><button class="btn" style="background:var(--bad);width:100%" onclick="doDel(${id})">Sí, borrar</button><br><br><button class="btn" style="width:100%" onclick="closeModal()">Cancelar</button>`)}
function doDel(id){const i=matches.findIndex(m=>m.id==id);if(i>=0)matches.splice(i,1);det=null;closeModal();render()}
function modal(html){closeModal();document.body.insertAdjacentHTML('beforeend',`<div id="md"><div class="dim" style="z-index:30" onclick="closeModal()"></div><div class="sheet" style="z-index:31;border-radius:20px;bottom:auto;top:20vh">${html}</div></div>`)}
function closeModal(){const m=$('#md');if(m)m.remove()}
function days(){return D.lastBackup?Math.floor((Date.now()-D.lastBackup)/864e5):null}
function banner(){const d=days();const n=matches.length;if(!n)return '';if(d!==null&&d<7)return '';return `<div class="card" style="background:#fbe9c8;font-size:14px">${d==null?'Aún no haces un respaldo.':'Hace '+d+' días que no haces un respaldo.'} Tus datos viven solo en este teléfono. <a href="#" onclick="go('cfg');return false">Hacer respaldo</a></div>`}
function exportData(){D.lastBackup=Date.now();persist();const b=new Blob([JSON.stringify({app:'cambiodelado',v:1,data:D})],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='cambio-de-lado-respaldo-'+today()+'.json';document.body.appendChild(a);a.click();a.remove();render()}
function importData(inp){const f=inp.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{let j;try{j=JSON.parse(r.result)}catch(e){}
 if(!j||j.app!=='cambiodelado'||!j.data||!Array.isArray(j.data.matches)){modal('<h3>Archivo no válido</h3><p>No es un respaldo de Cambio de Lado.</p><button class="btn" onclick="closeModal()">Cerrar</button>');return}
 modal(`<h3>Restaurar respaldo</h3><p>Se reemplazarán tus datos actuales por ${j.data.matches.length} partidos del archivo.</p><button class="btn a" style="width:100%" id="rok">Restaurar</button><br><br><button class="btn" style="width:100%" onclick="closeModal()">Cancelar</button>`);
 $('#rok').onclick=()=>{D=j.data;D.lastBackup=Date.now();shots=D.shots;RES=D.RES;SRES=D.SRES;CAUSES=D.CAUSES;matches=D.matches;cur=matches.find(m=>m.id===D.curId)||null;closeModal();render()}};r.readAsText(f)}
function pie(data,size=170){
 const tot=data.reduce((a,d)=>a+d.v,0);if(!tot)return '<p class="note">Sin datos</p>';
 let a=-Math.PI/2,out='';const r=size/2-4,cx=size/2;
 data.forEach((d,i)=>{const ang=d.v/tot*2*Math.PI;if(data.length==1){out+=`<circle cx="${cx}" cy="${cx}" r="${r}" fill="${COLORS[i%8]}"/>`;return}
  const x1=cx+r*Math.cos(a),y1=cx+r*Math.sin(a),x2=cx+r*Math.cos(a+ang),y2=cx+r*Math.sin(a+ang);
  out+=`<path d="M${cx} ${cx}L${x1} ${y1}A${r} ${r} 0 ${ang>Math.PI?1:0} 1 ${x2} ${y2}Z" fill="${COLORS[i%8]}" stroke="#fff" stroke-width="2"/>`;a+=ang});
 return `<div class="row" style="align-items:flex-start"><svg width="${size}" height="${size}" style="flex:none">${out}</svg><div>${data.map((d,i)=>`<div class="leg"><i style="background:${COLORS[i%8]}"></i>${d.k} <b>${Math.round(d.v/tot*100)}%</b></div>`).join('')}</div></div>`;
}
function cnt(arr,f){const m={};arr.forEach(e=>{[].concat(f(e)).forEach(k=>{if(k)m[k]=(m[k]||0)+1})});return Object.entries(m).map(([k,v])=>({k,v})).sort((a,b)=>b.v-a.v)}
function sum(){
 if(!matches.length){$('#main').innerHTML='<div class="card">Aún no hay partidos. Registra el primero en la pestaña Registrar.</div>';return}
 const ev=scope=='all'?matches.flatMap(m=>m.ev):matches[0].ev;
 const bad=ev.filter(e=>!e.ok);
 const eff=shots.map(s=>{const o=ev.filter(e=>e.s==s);return{s,n:o.length,g:o.filter(e=>e.ok).length}}).filter(x=>x.n&&!isS(x.s)).sort((a,b)=>a.g/a.n-b.g/b.n);
 const w=eff[0];
 const sv=n=>{const o=ev.filter(e=>e.s==n);const ent=o.filter(e=>e.ok||e.res=='Entró y perdí el punto');const won=o.filter(e=>e.ok).length;return{n:o.length,ent:ent.length,won}};
 const s1=sv('Saque 1º'),s2=sv('Saque 2º');
 const pc=(a,b)=>b?Math.round(a/b*100)+'%':'–';
 $('#main').innerHTML=`<div class="row" style="justify-content:center;margin-bottom:8px"><span class="pill ${scope=='last'?'on':''}" onclick="scope='last';sum()">Último partido</span><span class="pill ${scope=='all'?'on':''}" onclick="scope='all';sum()">Acumulado</span></div>
 <div class="card"><h3>¿En qué golpes fallo más?</h3>${pie(cnt(bad,e=>e.s))}</div>
 ${w?`<div class="card" style="background:#fbe9c8"><b>💡 Golpe más débil:</b> ${w.s} (${Math.round(w.g/w.n*100)}% de aciertos, ${w.n-w.g} errores de ${w.n}).</div>`:''}
 <div class="card"><h3>¿Por qué fallo? (causas)</h3>${pie(cnt(bad,e=>e.c),150)}</div>
 <div class="card"><h3>¿Cómo salen mis errores?</h3>${pie(cnt(bad,e=>e.res),150)}</div>
 <div class="card"><h3>Dobles faltas por lado</h3>${pie(cnt(ev.filter(e=>e.s=='Saque 2º'&&!e.ok&&e.res!='Entró y perdí el punto'),e=>e.lado),150)}</div>
 <div class="card"><h3>Saque: 1º vs 2º</h3><table style="width:100%;font-size:15px;border-collapse:collapse"><tr style="color:var(--mut)"><td></td><td>1º saque</td><td>2º saque</td></tr>
 <tr><td>% que entra</td><td><b>${pc(s1.ent,s1.n)}</b></td><td><b>${pc(s2.ent,s2.n)}</b></td></tr>
 <tr><td>% puntos ganados</td><td><b>${pc(s1.won,s1.ent)}</b></td><td><b>${pc(s2.won,s2.ent)}</b></td></tr></table>
 <p class="note" style="text-align:left">En saque, ✓ = punto ganado. ✗ = falta (red/largo/ancho) o "entró y perdí el punto".</p></div>
 <div class="card"><h3>Aciertos por golpe</h3>${eff.slice().reverse().map(x=>{const p=Math.round(x.g/x.n*100);return `<div style="margin-bottom:8px"><div class="row" style="justify-content:space-between;font-size:14px"><span>${x.s}</span><b>${p}% <small style="color:var(--mut);font-weight:400">(${x.n})</small></b></div><div class="bar"><div style="width:${p}%;background:var(--ok)"></div><div style="flex:1;background:var(--bad)"></div></div></div>`}).join('')}</div>`;
}
let ro=false;
function mv(key,i,d){const arr=window[key]||eval(key);const j=i+d;if(j<0||j>=arr.length)return;[arr[i],arr[j]]=[arr[j],arr[i]];cfg()}
function lst(title,arr,key){
 if(ro)return `<div class="card"><h3>${title}</h3>${arr.map((s,i)=>`<div class="row" style="padding:5px 0;border-bottom:1px solid #eee"><span style="flex:1;font-size:15px">${s}</span><button class="btn" style="padding:6px 14px" onclick="mv('${key}',${i},-1)">▲</button><button class="btn" style="padding:6px 14px" onclick="mv('${key}',${i},1)">▼</button></div>`).join('')}</div>`;
 return `<div class="card"><h3>${title}</h3>${arr.map((s,i)=>`<span class="pill">${s} <b onclick="${key}.splice(${i},1);cfg()" style="color:var(--bad)">✕</b></span>`).join('')}<div class="row" style="margin-top:8px"><input id="n_${key}" placeholder="Agregar…"><button class="btn a" onclick="const v=$('#n_${key}').value.trim();if(v){${key}.push(v);cfg()}">+</button></div></div>`}
function resetCfg(){shots.splice(0,shots.length,...DEF.shots);RES.splice(0,RES.length,...DEF.RES);SRES.splice(0,SRES.length,...DEF.SRES);CAUSES.splice(0,CAUSES.length,...DEF.CAUSES);closeModal();cfg()}
function cfg(){
 $('#main').innerHTML=`<div class="row" style="margin-bottom:8px"><p class="note" style="text-align:left;flex:1;margin:0">${ro?'Mueve con ▲▼ lo que uses más hacia arriba.':'Todo es editable.'}</p><button class="btn a" onclick="ro=!ro;cfg()">${ro?'Guardar orden ✓':'↕ Reorganizar'}</button></div>`+lst('Golpes',shots,'shots')+lst('Resultados del error',RES,'RES')+lst('Resultados del saque',SRES,'SRES')+lst('Causas',CAUSES,'CAUSES')+
 `<div class="card"><h3>Respaldo</h3><p style="margin:0 0 8px;font-size:14px">${days()==null?'Aún no has hecho un respaldo.':'Último respaldo: hace '+days()+' días.'} Tus datos viven solo en este teléfono; la app te avisa cada semana.</p><button class="btn a" onclick="exportData()">Descargar respaldo</button> <label class="btn" style="display:inline-block">Restaurar<input type="file" accept=".json,application/json" style="display:none" onchange="importData(this)"></label></div><div class="card"><button class="btn" onclick="modal(\'<h3>Restablecer ajustes</h3><p>Vuelve golpes, resultados y causas a los originales. No borra partidos.</p><button class=&quot;btn a&quot; style=&quot;width:100%&quot; onclick=&quot;resetCfg()&quot;>Restablecer</button>\')">Restablecer golpes y causas</button></div>`;
}
render();
if(!D.seenIntro)modal('<h3>Antes de empezar</h3><p style="font-size:14px">Cambio de Lado registra tus golpes para que veas en qué fallas. Tus datos se guardan solo en este teléfono: haz respaldos de vez en cuando (Editar → Respaldo).</p><button class="btn a" style="width:100%" onclick="D.seenIntro=true;persist();closeModal()">Entiendo</button>');
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
