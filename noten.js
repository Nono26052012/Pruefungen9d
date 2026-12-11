/* Noten-Rechner für die Prüfungs-App */
(function(){var st=document.createElement('style');st.textContent="\n.nt-btn{all:unset;box-sizing:border-box;height:44px;padding:0 14px;display:grid;place-content:center;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer;font-weight:600;font-size:15px}\n#nt{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center}\n#nt[hidden]{display:none}\n#nt .nt-s{background:var(--bg);color:var(--ink);width:100%;max-width:760px;max-height:92vh;overflow:auto;border-radius:20px 20px 0 0;padding:20px 20px calc(24px + env(safe-area-inset-bottom))}\n@media (min-width:1000px){#nt{align-items:center}#nt .nt-s{max-width:min(1000px,88vw);border-radius:20px;max-height:90vh;padding:28px 36px}}\n#nt h2{margin:0;font-size:22px}\n#nt .nt-top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}\n#nt .nt-x{all:unset;cursor:pointer;font-size:26px;line-height:1;padding:4px 8px;color:var(--soft)}\n#nt .nt-sum{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:10px}\n#nt .nt-box{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px}\n#nt .nt-box b{display:block;font-size:28px;line-height:1.1}\n#nt .nt-box span{font-size:13px;color:var(--soft)}\n#nt .nt-box.main{border-color:var(--red)}#nt .nt-box.main b{color:var(--red)}\n#nt .nt-hint{font-size:13px;color:var(--soft);margin:6px 0 14px}\n#nt .nt-row{background:var(--card);border:1px solid var(--line);border-radius:14px;margin-bottom:8px}\n#nt .nt-h{display:flex;align-items:center;gap:10px;padding:12px 14px;cursor:pointer;user-select:none;-webkit-user-select:none}\n#nt .nt-n{font-weight:600;flex:1;min-width:0}\n#nt .nt-avg{font-weight:700;font-size:18px;min-width:3.2em;text-align:right}\n#nt .nt-cnt{font-size:12px;color:var(--soft)}\n#nt .chip{all:unset;cursor:pointer;font-size:12px;padding:4px 10px;border-radius:999px;border:1px solid var(--line);color:var(--soft);white-space:nowrap}\n#nt .chip.on{background:var(--red);border-color:var(--red);color:#fff}\n#nt .nt-b{padding:0 14px 14px;border-top:1px solid var(--line)}\n#nt .nt-sec{font-size:13px;color:var(--soft);margin:12px 0 6px}\n#nt .nt-gs{display:flex;flex-wrap:wrap;gap:6px}\n#nt .g{display:inline-flex;align-items:center;gap:6px;padding:5px 6px 5px 10px;border-radius:10px;border:1px solid var(--line);font-weight:600}\n#nt .g small{font-weight:400;color:var(--soft);font-size:11px}\n#nt .g button{all:unset;cursor:pointer;color:var(--soft);padding:0 4px;font-size:16px;line-height:1}\n#nt .nt-add{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:12px}\n#nt .seg{display:inline-flex;border:1px solid var(--line);border-radius:10px;overflow:hidden}\n#nt .seg button{all:unset;cursor:pointer;padding:7px 11px;font-size:14px}\n#nt .seg button.on{background:var(--red);color:#fff}\n#nt .nb{all:unset;cursor:pointer;width:40px;height:40px;display:grid;place-content:center;border-radius:10px;border:1px solid var(--line);font-weight:700;font-size:17px}\n#nt .nb:active{background:var(--red);color:#fff}\n#nt input.lbl{font:inherit;font-size:14px;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--ink);min-width:0;flex:1 1 140px}\n#nt .nt-foot{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:14px}\n#nt .nt-foot input{font:inherit;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--ink)}\n#nt .lnk{all:unset;cursor:pointer;color:var(--red);font-size:14px}\n#nt .nt-calc{font-size:12px;color:var(--soft);margin-top:10px}\n#nt .g .pc{font-size:13px;padding:0 2px}#nt .g .pc.has{color:var(--red)}\n#ntp{position:fixed;inset:0;z-index:66;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center}#ntp[hidden]{display:none}\n#ntp .ps{background:var(--bg);color:var(--ink);width:100%;max-width:760px;max-height:92vh;overflow:auto;border-radius:20px 20px 0 0;padding:18px 18px calc(22px + env(safe-area-inset-bottom))}\n@media (min-width:1000px){#ntp{align-items:center}#ntp .ps{border-radius:20px}}\n#ntp .pt{display:flex;align-items:center;gap:10px}#ntp h3{margin:0;font-size:18px;flex:1}\n#ntp .px{all:unset;cursor:pointer;font-size:26px;line-height:1;padding:4px 8px;color:var(--soft)}\n#ntp .pg{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px;margin:14px 0}\n#ntp .pi{position:relative;border-radius:12px;overflow:hidden;border:1px solid var(--line);background:var(--card);aspect-ratio:3/4}\n#ntp .pi img{width:100%;height:100%;object-fit:cover;display:block;cursor:zoom-in}\n#ntp .pi button{all:unset;cursor:pointer;position:absolute;top:6px;right:6px;width:30px;height:30px;border-radius:50%;background:rgba(0,0,0,.6);color:#fff;display:grid;place-content:center;font-size:18px}\n#ntp .padd{all:unset;box-sizing:border-box;cursor:pointer;width:100%;text-align:center;padding:12px;border-radius:12px;background:var(--red);color:#fff;font-weight:600}\n#ntp .pki{background:var(--card);color:var(--red);border:1.5px solid var(--red);margin-bottom:10px}\n#ntp .pn{font-size:13px;color:var(--soft);margin:10px 0 0}\n#ntz{position:fixed;inset:0;z-index:67;background:#000;display:flex;align-items:center;justify-content:center;cursor:zoom-out}#ntz[hidden]{display:none}#ntz img{max-width:100%;max-height:100%;object-fit:contain}\n";document.head.appendChild(st);
if(!document.getElementById('nt')){var d=document.createElement('div');d.id='nt';d.hidden=true;document.body.appendChild(d);}
['ntp','ntz'].forEach(function(id){if(!document.getElementById(id)){var e=document.createElement('div');e.id=id;e.hidden=true;document.body.appendChild(e);}});})();

/* Noten: pro Fach eintragen, Schnitt nach § 28 GSO (Bayern), Gesamtschnitt mit Haupt-/Nebenfach-Gewichtung */
(function(){
var KEY='noten-v1',D=null;try{D=JSON.parse(localStorage.getItem(KEY)||'null');}catch(e){}
var DATA={};try{DATA=JSON.parse(document.getElementById('app-data').textContent);}catch(e){}
var saNum=function(n){return (DATA.exams||[]).filter(function(e){return e.subject===n&&/schulaufgabe/i.test(e.type||'');}).length;};
function defaults(){
  var tt=(DATA.timetable&&DATA.timetable.names)||{},names=[];
  Object.keys(tt).forEach(function(k){var n=tt[k];if(n&&!/übung|uebung|bigband|chor|orchester|intensiv|mod\b|wahl/i.test(n)&&names.indexOf(n)<0)names.push(n);});
  if(names.length>=5&&names.indexOf('Sport')<0)names.push('Sport'); /* Sport steht im Stundenplan nur als Kürzel (Sm) */
  if(names.length<5)names=['Deutsch','Mathematik','Englisch','Latein','Physik','Chemie','Biologie','Informatik','Geschichte','Geographie','Wirtschaft und Recht','Ethik','Musik','Kunst','Sport'];
  (DATA.exams||[]).forEach(function(e){if(names.indexOf(e.subject)<0)names.push(e.subject);});
  /* Religion/Ethik: nur das eigene Fach (Klassen-Version: aus der Einrichtung) */
  var pr=null;try{pr=JSON.parse(localStorage.getItem('klasse-prefs')||'null');}catch(e){}
  var rel=pr&&pr.rel==='rk'?'Kath. Religionslehre':pr&&pr.rel==='ev'?'Ev. Religionslehre':'Ethik';
  names=names.filter(function(n){return !/relig|ethik|^rel$/i.test(n);});names.push(rel);
  return {hw:2,subjects:names.map(function(n){return {n:n,haupt:saNum(n)>0,ratio:'auto',g:[]};})};
}
if(!D||!D.subjects)D=defaults();
/* Religion/Ethik immer passend zur Auswahl in der Einrichtung: falsches Fach ohne Noten wird ersetzt, mit Noten bleibt es stehen */
function fixRel(){try{var pr=JSON.parse(localStorage.getItem('klasse-prefs')||'null');if(!pr||!pr.rel||!D||!D.subjects)return;
  var want=pr.rel==='rk'?'Kath. Religionslehre':pr.rel==='ev'?'Ev. Religionslehre':'Ethik',isRel=function(n){return /relig|ethik|^rel$/i.test(n);};
  if(D.subjects.some(function(s){return s.n===want;}))return;if(D.dsub&&D.dsub[want])return;
  var ix=-1;for(var i=D.subjects.length-1;i>=0;i--){var s=D.subjects[i];if(isRel(s.n)&&!(s.g&&s.g.length)){ix=i;D.subjects.splice(i,1);}}
  var ns={n:want,haupt:false,ratio:'auto',g:[]};if(ix>=0)D.subjects.splice(Math.min(ix,D.subjects.length),0,ns);else D.subjects.push(ns);
  try{localStorage.setItem(KEY,JSON.stringify(D));}catch(e){}}catch(e){}}
fixRel();
/* Sport fehlte bisher in der Liste: einmalig ergänzen (außer man hat es selbst entfernt) */
(function(){try{if(D&&D.subjects&&!D.sportFix){D.sportFix=1;if(!D.subjects.some(function(s){return /^sport/i.test(s.n);})&&!(D.dsub&&D.dsub.Sport))D.subjects.push({n:'Sport',haupt:false,ratio:'auto',g:[],at:Date.now()});try{localStorage.setItem(KEY,JSON.stringify(D));}catch(e){}}}catch(e){}})();
var openIx=-1,draft={t:'gross',w:1};
function save(){try{localStorage.setItem(KEY,JSON.stringify(D));}catch(e){}}
/* immer den neuesten Stand nehmen (das Konto-Abgleichen kann Noten von anderen Geräten ergänzt haben) */
function reload(){try{var x=JSON.parse(localStorage.getItem(KEY)||'null');if(x&&x.subjects)D=x;}catch(e){}fixRel();}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function f2(x){return x==null?'–':x.toFixed(2).replace('.',',');}
function mean(a){var s=0,w=0;a.forEach(function(g){s+=+g.v;w++;});return w?s/w:null;} /* jede Note zählt 1× */
function calc(s){
  /* Schulaufgaben gibt es nur in Hauptfächern: im Nebenfach zählen alle Noten als kleine Leistungsnachweise */
  if(!s.haupt){var K0=mean(s.g);return {G:null,K:K0,r:1,avg:K0};}
  var G=mean(s.g.filter(function(g){return g.t==='gross';})),K=mean(s.g.filter(function(g){return g.t==='klein';}));
  var r=2; /* Schulaufgaben zählen doppelt so viel wie die kleinen Leistungsnachweise */
  var avg=G!=null&&K!=null?(r*G+K)/(r+1):(G!=null?G:K);
  return {G:G,K:K,r:r,avg:avg};
}
function totals(){
  var hs=0,hn=0,ns=0,nn=0;
  D.subjects.forEach(function(s){var a=calc(s).avg;if(a==null)return;if(s.haupt){hs+=a;hn++;}else{ns+=a;nn++;}});
  var H=hn?hs/hn:null,N=nn?ns/nn:null,T=H!=null&&N!=null?(2*H+N)/3:(H!=null?H:N); /* erst Schnitt der Hauptfächer und Schnitt der Nebenfächer, dann 2:1 */
  return {H:H,N:N,T:T,hn:hn,nn:nn};
}
var ov=document.getElementById('nt');
function render(){
  var t=totals(),h='<div class="nt-s" role="dialog" aria-modal="true" aria-label="Noten"><div class="nt-top"><h2>Noten</h2><button class="nt-x" data-a="close" aria-label="Schließen">×</button></div>';
  h+='<div class="nt-sum"><div class="nt-box main"><b>'+f2(t.T)+'</b><span>Gesamtschnitt</span></div><div class="nt-box"><b>'+f2(t.H)+'</b><span>Hauptfächer ('+t.hn+')</span></div><div class="nt-box"><b>'+f2(t.N)+'</b><span>Nebenfächer ('+t.nn+')</span></div></div>';
  h+='<div class="nt-hint">Gesamtschnitt = (2 × Schnitt der Hauptfächer + Schnitt der Nebenfächer) : 3. Tippe auf ein Fach, um Noten einzutragen.</div>';
  D.subjects.forEach(function(s,i){
    var c=calc(s),open=i===openIx;
    h+='<div class="nt-row"><div class="nt-h" data-a="tog" data-i="'+i+'"><span class="nt-n">'+esc(s.n)+'</span><span class="nt-cnt">'+(s.g.length?s.g.length+' Note'+(s.g.length>1?'n':''):'')+'</span><button class="chip'+(s.haupt?' on':'')+'" data-a="haupt" data-i="'+i+'">'+(s.haupt?'Hauptfach':'Nebenfach')+'</button><span class="nt-avg">'+f2(c.avg)+'</span></div>';
    if(open){
      var gl=function(t){return s.g.map(function(g,j){return g.t!==t?'':'<span class="g">'+g.v+(g.l?' <small>'+esc(g.l)+'</small>':'')+'<button class="pc'+(g.p&&g.p.length?' has':'')+'" data-a="pic" data-i="'+i+'" data-j="'+j+'" aria-label="Fotos zur Note" title="Fotos">📷'+(g.p&&g.p.length?g.p.length:'+')+'</button><button data-a="del" data-i="'+i+'" data-j="'+j+'" aria-label="Note löschen">×</button></span>';}).join('');};
      var gg=gl('gross'),kk=gl('klein'),hf=s.haupt,dt=hf?draft.t:'klein';
      h+='<div class="nt-b">'+(hf?'<div class="nt-sec">Schulaufgaben · Schnitt '+f2(c.G)+'</div><div class="nt-gs">'+(gg||'<span class="nt-cnt">noch keine</span>')+'</div>':'');
      h+='<div class="nt-sec">Kleine Leistungsnachweise (Ex, Abfrage, Kurzarbeit, Referat, mündlich) · Schnitt '+f2(c.K)+'</div><div class="nt-gs">'+((hf?kk:gg+kk)||'<span class="nt-cnt">noch keine</span>')+'</div>';
      h+='<div class="nt-add">'+(hf?'<span class="seg"><button data-a="typ" data-t="gross" class="'+(draft.t==='gross'?'on':'')+'">Schulaufgabe</button><button data-a="typ" data-t="klein" class="'+(draft.t==='klein'?'on':'')+'">Klein</button></span>':'')+

        '<input class="lbl" id="ntLbl" placeholder="Notiz, z. B. Ex Kapitel 3 (optional)" maxlength="40"></div><div class="nt-add">'+[1,2,3,4,5,6].map(function(v){return '<button class="nb" data-a="add" data-i="'+i+'" data-v="'+v+'">'+v+'</button>';}).join('')+'</div>';
      var sa=saNum(s.n);
      if(!hf)h+='<div class="nt-calc">Nebenfach: Schulaufgaben gibt es nur in Hauptfächern. Die Fachnote ist der Schnitt der kleinen Leistungsnachweise. Ist das ein Hauptfach, tippe oben auf „Nebenfach“.</div>';
      else{
      h+='<div class="nt-calc">Fachnote = (2 × Schulaufgaben-Schnitt + Schnitt der kleinen Leistungsnachweise) : 3. Jede Note zählt einfach. '+
        'Ohne Schulaufgaben zählt nur der Schnitt der kleinen Leistungsnachweise. Mit 📷 an einer Note kannst du Fotos vom Leistungsnachweis dazulegen.</div>';}
      h+='<div class="nt-foot"><button class="lnk" data-a="rm" data-i="'+i+'">Fach entfernen</button></div></div>';
    }
    h+='</div>';
  });
  h+='<div class="nt-foot"><input id="ntNew" placeholder="Fach hinzufügen" maxlength="30"><button class="chip on" data-a="newsub">Hinzufügen</button></div>';
  h+='<div class="nt-calc">Rechnung: Fachnote = Schulaufgaben-Schnitt und Schnitt der kleinen Leistungsnachweise im Verhältnis 2:1, jede einzelne Note zählt 1×. Nebenfächer haben keine Schulaufgaben. Die Lehrkraft darf im Einzelfall anders gewichten, die Werte hier sind also eine Schätzung. Der Gesamtschnitt ist keine offizielle Zeugnisnote.</div></div>';
  var lbl=document.getElementById('ntLbl'),lv=lbl?lbl.value:'',os=ov.querySelector('.nt-s'),sy=os?os.scrollTop:0;
  ov.innerHTML=h;var l2=document.getElementById('ntLbl');if(l2)l2.value=lv;
  var ns=ov.querySelector('.nt-s');if(ns)ns.scrollTop=sy;
}
function show(){reload();openIx=-1;render();ov.hidden=false;document.body.style.overflow='hidden';}
function hide(){ov.hidden=true;ov.innerHTML='';document.body.style.overflow='';}
ov.addEventListener('click',function(e){
  if(e.target===ov)return hide();
  var b=e.target.closest('[data-a]');if(!b)return;if(b.dataset.a!=='close'&&b.dataset.a!=='tog')reload();var a=b.dataset.a,i=+b.dataset.i,s=D.subjects[i];
  if(a==='close')return hide();
  if(a==='haupt'){e.stopPropagation();s.haupt=!s.haupt;}
  else if(a==='tog'){openIx=openIx===i?-1:i;}
  else if(a==='hw'){D.hw=+b.dataset.w;}
  else if(a==='typ'){draft.t=b.dataset.t;}
  else if(a==='w'){draft.w=+b.dataset.w;}
  else if(a==='ratio'){s.ratio=b.dataset.r;}
  else if(a==='add'){var l=document.getElementById('ntLbl');var tt=s.haupt?draft.t:'klein';s.g.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),v:+b.dataset.v,t:tt,w:tt==='klein'?draft.w:1,l:l&&l.value.trim()||'',d:new Date().toISOString().slice(0,10)});if(l)l.value='';}
  else if(a==='del'){var gd=s.g[+b.dataset.j];if(gd&&gd.p&&gd.p.length&&!b.dataset.sure){b.dataset.sure='1';b.textContent='Note und Fotos löschen?';return;}if(gd&&gd.p)gd.p.forEach(pDel);s.g.splice(+b.dataset.j,1);
    /* gelöschte Note merken, damit sie beim Abgleichen mit anderen Geräten nicht zurückkommt */
    if(gd){D.del=(D.del||[]);D.del.push(s.n+'|'+(gd.id?'i:'+gd.id:JSON.stringify([gd.v,gd.t,gd.d||'',gd.l||''])));if(D.del.length>300)D.del=D.del.slice(-300);}}
  else if(a==='pic'){e.stopPropagation();return pOpen(i,+b.dataset.j);}
  else if(a==='rm'){if(s.g.length&&!b.dataset.sure){b.dataset.sure='1';b.textContent='Wirklich entfernen? Die Noten gehen verloren. Nochmal tippen';return;}s.g.forEach(function(g){(g.p||[]).forEach(pDel);});D.dsub=D.dsub||{};D.dsub[s.n]=Date.now();D.subjects.splice(i,1);openIx=-1;}
  else if(a==='newsub'){var n=document.getElementById('ntNew'),v=n&&n.value.trim();if(!v)return;D.subjects.push({n:v,haupt:false,ratio:'auto',g:[],at:Date.now()});openIx=D.subjects.length-1;}
  save();render();
});

/* Fotos zu Leistungsnachweisen: bleiben nur auf diesem Gerät (IndexedDB) */
var pdb=null;function pDb(){if(pdb)return pdb;pdb=new Promise(function(res,rej){try{var r=indexedDB.open('noten-fotos',1);r.onupgradeneeded=function(){r.result.createObjectStore('p');};r.onsuccess=function(){res(r.result);};r.onerror=function(){rej(r.error);};}catch(e){rej(e);}});pdb.catch(function(){pdb=null;});return pdb;}
function pTx(mode,fn){return pDb().then(function(db){return new Promise(function(res,rej){var t=db.transaction('p',mode),st=t.objectStore('p'),out=fn(st);t.oncomplete=function(){res(out&&out.result);};t.onerror=function(){rej(t.error);};});});}
function pPut(id,blob){return pTx('readwrite',function(st){st.put(blob,id);});}
function pGet(id){return pTx('readonly',function(st){return st.get(id);});}
/* Fotos einer Note als Blobs holen – notfalls aus den schon angezeigten Bildern */
function pBlobs(g){return Promise.all((g.p||[]).map(function(id){return pGet(id).catch(function(){return null;});})).then(function(bl){bl=bl.filter(Boolean);if(bl.length)return bl;
  return Promise.all(Array.prototype.map.call(pv.querySelectorAll('img[data-k]'),function(im){return im.src?fetch(im.src).then(function(r){return r.blob();}).catch(function(){return null;}):null;})).then(function(x){return x.filter(Boolean);});});}
function pMsg(t){var m=pv.querySelector('.pn');if(m){m.textContent=t;m.style.color='var(--red)';}}
function nextExam(sub){var t=new Date().toISOString().slice(0,10);return (DATA.exams||[]).filter(function(e){return e.subject===sub&&e.date>=t;}).sort(function(a,b){return a.date<b.date?-1:1;})[0]||null;}
var nSample=null;function getS(){if(nSample)return Promise.resolve(nSample);try{return window.claude&&claude.use?claude.use('sample').then(function(s){nSample=s;return s;}):Promise.resolve(null);}catch(e){return Promise.resolve(null);}}
function pDel(id){pTx('readwrite',function(st){st.delete(id);}).catch(function(){});}
function pShrink(file){return new Promise(function(res,rej){var u=URL.createObjectURL(file),im=new Image();im.onload=function(){var M=1800,k=Math.min(1,M/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(function(b){b?res(b):rej(new Error('blob'));},'image/jpeg',.82);};im.onerror=function(){URL.revokeObjectURL(u);rej(new Error('img'));};im.src=u;});}
var pv=document.getElementById('ntp'),pz=document.getElementById('ntz'),pCur=null,pUrls=[];
function pFree(){pUrls.forEach(function(u){URL.revokeObjectURL(u);});pUrls=[];}
function pRender(msg){
  var s=D.subjects[pCur.i],g=s&&s.g[pCur.j];if(!g)return pClose();var ids=g.p||[];
  pv.innerHTML='<div class="ps" role="dialog" aria-modal="true" aria-label="Fotos"><div class="pt"><h3>'+esc(s.n)+' · Note '+g.v+(g.l?' · '+esc(g.l):'')+'</h3><button class="px" data-p="close" aria-label="Schließen">×</button></div>'+
    '<div class="pg">'+ids.map(function(id,k){return '<div class="pi"><img data-p="zoom" data-k="'+k+'" alt="Foto '+(k+1)+'"><button data-p="rm" data-k="'+k+'" aria-label="Foto löschen">×</button></div>';}).join('')+'</div>'+
    (ids.length?'':'<p class="pn" style="margin:0 0 14px">Noch keine Fotos. Fotografiere zum Beispiel die korrigierte Ex oder Schulaufgabe.</p>')+
    (ids.length&&!(window.claude && window.claude.web)?'<button class="padd pki" data-p="prep">📝 Damit für die nächste Prüfung üben</button>':'')+(ids.length&&window.KI?'<button class="padd pki" data-p="ki">🤖 Frag die KI zu diesem Leistungsnachweis</button>':'')+'<button class="padd" data-p="add">📷 Foto aufnehmen oder auswählen</button><input type="file" accept="image/*" multiple hidden id="ntpf">'+
    '<p class="pn">'+(msg?esc(msg)+' ':'')+'Die Fotos bleiben nur auf diesem Gerät und sind für niemanden sonst sichtbar.</p></div>';
  pFree();pv.querySelectorAll('img[data-k]').forEach(function(im){var id=ids[+im.dataset.k];pGet(id).then(function(b){if(b){var u=URL.createObjectURL(b);pUrls.push(u);im.src=u;}}).catch(function(){});});
}
function pOpen(i,j){pCur={i:i,j:j};pRender();pv.hidden=false;}
function pClose(){pv.hidden=true;pv.innerHTML='';pFree();pz.hidden=true;pz.innerHTML='';render();}
/* Übungstest für die nächste Prüfung aus den Fotos des Leistungsnachweises */
function pPrep(b,g){
  var s0=D.subjects[pCur.i],nx=nextExam(s0.n),lab=b.textContent;b.dataset.busy='1';b.textContent='Fotos werden geladen …';
  var fail=function(t){delete b.dataset.busy;b.textContent=lab;pMsg(t);};
  Promise.all([pBlobs(g),getS()]).then(function(r){var bl=r[0],sm=r[1];
    if(!sm)return fail('Das geht nur in der Claude-App, wenn die KI erlaubt ist.');
    if(!bl.length)return fail('Die Fotos konnten nicht geladen werden. Füge sie nochmal hinzu.');
    if(!window.PT||!PT.run)return fail('Die Übungs-Funktion ist gerade nicht geladen. Lade die App neu.');
    return (sm.limits?sm.limits().catch(function(){return null;}):Promise.resolve(null)).then(function(lim){
      if(!lim||!lim.images)return fail('Auf diesem Gerät kann die App keine Fotos an die KI schicken. Versuch es in der Claude-App auf einem anderen Gerät oder im Browser auf claude.ai.');
      b.textContent='Claude erstellt deinen Übungstest … (15–60 Sekunden)';
      var prompt='Ein Schüler der 9. Klasse (bayerisches Gymnasium) hat Fotos seines korrigierten Leistungsnachweises angehängt. Fach: '+s0.n+'. Art: '+(g.t==='gross'?'Schulaufgabe':'kleiner Leistungsnachweis')+', Note '+g.v+(g.l?', Notiz: '+g.l:'')+'.\n'+
        (nx?'Die nächste Prüfung in diesem Fach: '+(nx.type||'Prüfung')+' am '+nx.date+(nx.topics&&nx.topics.length?' – Themen laut Übersicht: '+nx.topics.slice(0,12).map(function(x){return typeof x==='string'?x:(x.t||x.title||'');}).join('; '):'')+'.\n':'')+
        'Lies Aufgaben, Antworten und Korrekturen auf den Fotos genau. Erstelle daraus eine Vorbereitung für die nächste Prüfung: Was lief gut, welche Fehler wurden gemacht und wie vermeidet man sie, und neue Übungsaufgaben im Stil dieser Prüfung – vor allem zu den Fehlern, aber mit neuen Zahlen bzw. Beispielen (nicht dieselben Aufgaben).\n'+
        'Gib NUR JSON zurück: {"good":["1–3 kurze Sätze, was gut war"],"mistakes":[{"what":"Fehler kurz","fix":"so macht man es richtig"}],"questions":[10–14 Aufgaben, gemischt: {"type":"mc","q":"…","o":["A","B","C","D"],"a":0,"why":"…"} | {"type":"tf","s":"Aussage","a":true,"why":"…"} | {"type":"gap","pre":"…","ans":"1–3 Wörter oder Zahl","post":"…","why":"…"}]}\n'+
        'Deutsch (bei Englisch/Latein dürfen Aufgaben in der Sprache sein). Formeln mit echten Hoch-/Tiefzeichen. Wenn etwas auf den Fotos nicht lesbar ist, lass es weg.';
      return sm.json(prompt,{images:bl.slice(0,lim.images.maxCount||5),modelTier:'default'}).then(function(d){
        var items=[];(d&&d.questions||[]).forEach(function(q,i){
          if(q.type==='mc'&&q.o&&q.o.length>=2&&q.a>=0&&q.a<q.o.length)items.push({k:'mc',id:'n'+i,q:q.q,o:q.o,a:q.a,why:q.why});
          else if(q.type==='tf'&&q.s)items.push({k:'tf',id:'n'+i,q:'',ans:q.s,a:!!q.a,right:'',why:q.why});
          else if(q.type==='gap'&&q.ans)items.push({k:'gap',id:'n'+i,pre:q.pre||'',post:q.post||'',ans:String(q.ans),alt:[],why:q.why});});
        if(!items.length)return fail('Claude konnte aus den Fotos keinen Test machen. Sind die Fotos gut lesbar?');
        var after='<div class="wd-imp"><h4>Das lief gut</h4><ul>'+(d.good||[]).map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul></div><div class="wd-imp"><h4>Deine Fehler – und wie es richtig geht</h4><ul>'+(d.mistakes||[]).map(function(m){return '<li><b>'+esc(m.what||'')+'</b> – '+esc(m.fix||'')+'</li>';}).join('')+'</ul></div>';
        delete b.dataset.busy;b.textContent=lab;pClose();hide();
        PT.run('Übung für '+(nx?'die nächste '+(nx.type||'Prüfung'):'die nächste Prüfung')+' · '+s0.n,items,after);
      });
    });
  }).catch(function(e){fail(e&&e.code==='not_granted'?'Die KI ist nicht erlaubt. Tippe auf Erlauben, wenn die Claude-App fragt.':e&&e.code==='rate_limited'?'Gerade zu viele Anfragen – versuch es in ein paar Minuten nochmal.':'Das hat nicht geklappt'+(e&&e.code?' ('+e.code+')':'')+' – versuch es nochmal.');});
}
pv.addEventListener('click',function(e){
  if(e.target===pv)return pClose();var b=e.target.closest('[data-p]');if(!b)return;var a=b.dataset.p,g=D.subjects[pCur.i].g[pCur.j];
  if(a==='close')return pClose();
  if(a==='add'){document.getElementById('ntpf').click();return;}
  if(a==='prep'){if(b.dataset.busy)return;return pPrep(b,g);}
  if(a==='ki'){var s0=D.subjects[pCur.i];b.textContent='Fotos werden geladen …';pBlobs(g).then(function(bl){b.textContent='🤖 Frag die KI zu diesem Leistungsnachweis';if(!window.KI)return pMsg('Die KI ist hier nicht verfügbar – öffne die App in der Claude-App.');if(!bl.length)return pMsg('Die Fotos konnten nicht geladen werden. Füge sie nochmal hinzu.');
    KI.open(s0.n,'Fach: '+s0.n+'\nArt: '+(g.t==='gross'?'Schulaufgabe':'Kleiner Leistungsnachweis')+'\nNote: '+g.v+(g.l?'\nNotiz: '+g.l:'')+(g.d?'\nEingetragen am: '+g.d:''),bl);});return;}
  if(a==='zoom'){if(b.src){pz.innerHTML='<img alt="" src="'+b.src+'">';pz.hidden=false;}return;}
  if(a==='rm'){if(!b.dataset.sure){b.dataset.sure='1';b.textContent='?';b.setAttribute('aria-label','Nochmal tippen zum Löschen');return;}var id=g.p.splice(+b.dataset.k,1)[0];pDel(id);save();pRender();}
});
pv.addEventListener('change',function(e){
  if(e.target.id!=='ntpf')return;var fs=Array.prototype.slice.call(e.target.files||[]);if(!fs.length)return;var g=D.subjects[pCur.i].g[pCur.j];g.p=g.p||[];
  var bt=pv.querySelector('.padd');if(bt)bt.textContent='Wird gespeichert …';
  Promise.all(fs.map(function(f){return pShrink(f).then(function(bl){var id='p'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);return pPut(id,bl).then(function(){return id;});}).catch(function(){return null;});})).then(function(ids){
    var ok=ids.filter(Boolean);ok.forEach(function(id){g.p.push(id);});save();pRender(ok.length<fs.length?'Ein Foto konnte nicht gespeichert werden.':'');
  });
});
pz.addEventListener('click',function(){pz.hidden=true;pz.innerHTML='';});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!pz.hidden){e.stopImmediatePropagation();pz.hidden=true;pz.innerHTML='';}else if(e.key==='Escape'&&!pv.hidden){e.stopImmediatePropagation();pClose();}},true);
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!ov.hidden)hide();});
function addBtn(){var gear=document.getElementById('gear');if(!gear||document.getElementById('ntOpen'))return;
  var b=document.createElement('button');b.type='button';b.id='ntOpen';b.className='nt-btn';b.textContent='Noten';b.addEventListener('click',show);gear.parentNode.insertBefore(b,gear);}
addBtn();new MutationObserver(addBtn).observe(document.body,{childList:true,subtree:true});
})();
