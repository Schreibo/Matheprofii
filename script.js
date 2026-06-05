'use strict';
// ═══ UTILS ═══
const rnd=(a,b)=>Math.floor(Math.random()*(b-a+1))+a;
const ch=a=>a[Math.floor(Math.random()*a.length)];
const sh=a=>[...a].sort(()=>Math.random()-.5);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

// Smarte MC-Optionen mit typgerechten Störern
function makeMC(correct, n=4, mode='auto'){
  const opts=new Set([String(correct)]);
  const abs=Math.abs(correct);
  const add=v=>{if(String(v)!==String(correct)&&v>=0)opts.add(String(v));};

  if(mode==='zehner'){
    // Nur Zehner als Optionen
    const base=Math.round(correct/10)*10;
    for(let d=-4;d<=4;d++){if(d!==0)add(base+d*10);}
  } else if(mode==='hunderter'){
    const base=Math.round(correct/100)*100;
    for(let d=-4;d<=4;d++){if(d!==0)add(base+d*100);}
  } else if(mode==='tausender'){
    const base=Math.round(correct/1000)*1000;
    for(let d=-4;d<=4;d++){if(d!==0)add(base+d*1000);}
  } else if(mode==='neighbor'){
    [-3,-2,-1,1,2,3,5,-5,10,-10].forEach(d=>add(correct+d));
  } else {
    // auto
    if(abs<=20){[-3,-2,-1,1,2,3].forEach(d=>add(correct+d));}
    else if(abs<=200){
      const z=Math.round(correct/10)*10;
      [-3,-2,-1,1,2,3].forEach(d=>add(z+d*10));
      [-2,-1,1,2].forEach(d=>add(correct+d*5));
    } else if(abs<=2000){
      const h=Math.round(correct/100)*100;
      [-3,-2,-1,1,2,3].forEach(d=>add(h+d*100));
      [-2,-1,1,2].forEach(d=>add(correct+d*50));
    } else {
      const t=Math.round(correct/1000)*1000;
      [-3,-2,-1,1,2,3].forEach(d=>add(t+d*1000));
    }
    // Fallback
    let att=0;
    while(opts.size<n&&att<200){att++;const d=rnd(1,Math.max(3,Math.round(abs*.15)+1))*(Math.random()>.5?1:-1);add(correct+d);}
  }
  return sh([...opts].slice(0,n)).map(Number);
}

// ═══ STORAGE ═══
function loadDB(){try{return JSON.parse(localStorage.getItem('matheStar6')||'null');}catch{return null;}}
function saveDB(){localStorage.setItem('matheStar6',JSON.stringify(DB));}
let DB=loadDB()||{users:{},cur:null};
function curUser(){return DB.cur?DB.users[DB.cur]:null;}
function saveUser(u){DB.users[u.name]=u;saveDB();}
function defUser(name){
  return{name,avatar:ch(['🦊','🐼','🦁','🐸','🐧','🦄','🐙','🦋','🐬','🦅','🐯','🦕']),
    coins:0,totalScore:0,totalCorrect:0,totalAnswered:0,streak:0,bestStreak:0,
    topicStats:{},ownedGames:[],lastDiff:5,gameScores:{}};
}

// ═══ THEMEN & UNTERKATEGORIEN ═══
const CATEGORIES=[
  {id:'zahlen', label:'Zahlen & Stellen', emoji:'🔢', color:'#6c63ff',
   subs:[
    {id:'nachbarzahl',    label:'Vorgänger & Nachfolger'},
    {id:'stellenwert',   label:'Stellenwerte ablesen'},
    {id:'nachbarzehner', label:'Nachbarzehner'},
    {id:'nachbarhunderter',label:'Nachbarhunderter'},
    {id:'nachbartausender',label:'Nachbartausender'},
    {id:'runden',        label:'Runden'},
    {id:'vergleichen',   label:'Zahlen vergleichen & ordnen'},
    {id:'zerlegung',     label:'Zahlen zerlegen'},
   ]},
  {id:'addition', label:'Addition', emoji:'➕', color:'#22c55e',
   subs:[
    {id:'add_kopf',     label:'Kopfrechnen'},
    {id:'add_schrift',  label:'Schriftlich addieren'},
    {id:'add_luecke',   label:'Lückenaufgaben'},
    {id:'add_3sum',     label:'Drei Summanden'},
   ]},
  {id:'subtraktion', label:'Subtraktion', emoji:'➖', color:'#ef4444',
   subs:[
    {id:'sub_kopf',    label:'Kopfrechnen'},
    {id:'sub_schrift', label:'Schriftlich subtrahieren'},
    {id:'sub_luecke',  label:'Lückenaufgaben'},
    {id:'sub_umkehr',  label:'Umkehraufgaben'},
   ]},
  {id:'malrechnen', label:'Einmaleins', emoji:'✖️', color:'#f59e0b',
   subs:[
    {id:'mal_2510',  label:'2er, 5er, 10er Reihe'},
    {id:'mal_alle',  label:'Alle Reihen'},
    {id:'mal_umkehr',label:'Umkehraufgaben'},
    {id:'mal_gross', label:'Zweistellig × Einstellig'},
   ]},
  {id:'division', label:'Division', emoji:'➗', color:'#3b82f6',
   subs:[
    {id:'div_einfach',label:'Einfach teilen'},
    {id:'div_rest',   label:'Division mit Rest'},
    {id:'div_gross',  label:'Größere Zahlen teilen'},
   ]},
  {id:'geometrie', label:'Geometrie', emoji:'📐', color:'#8b5cf6',
   subs:[
    {id:'geo_2d',     label:'Ebene Figuren'},
    {id:'geo_3d',     label:'Körper erkennen & benennen'},
    {id:'geo_umfang', label:'Umfang berechnen'},
    {id:'geo_flaeche',label:'Flächeninhalt berechnen'},
   ]},
  {id:'groessen', label:'Größen & Messen', emoji:'📏', color:'#ec4899',
   subs:[
    {id:'gr_laenge',label:'Längen (km, m, cm, mm)'},
    {id:'gr_gewicht',label:'Gewichte (kg, g)'},
    {id:'gr_volumen',label:'Hohlmaße (l, ml)'},
    {id:'gr_geld',   label:'Geld & Wechselgeld'},
    {id:'gr_zeit',   label:'Zeit & Uhrzeit'},
   ]},
  {id:'sachaufgaben', label:'Sachaufgaben', emoji:'📖', color:'#14b8a6',
   subs:[
    {id:'sa_plus',    label:'Plus und Minus'},
    {id:'sa_mal_div', label:'Mal und Geteilt'},
    {id:'sa_mehrstep',label:'Kettenrechnung (komplex)'},
    {id:'sa_umkehr',  label:'Rückwärts / Überfluss'},
   ]},
  {id:'muster', label:'Muster & Folgen', emoji:'🔄', color:'#f97316',
   subs:[
    {id:'mu_einfach', label:'Einfache Reihen (+/−)'},
    {id:'mu_mittel',  label:'Mittlere Reihen'},
    {id:'mu_komplex', label:'Komplexe Reihen'},
    {id:'mu_paeckchen',label:'Päckchen & Strukturen'},
   ]},
];
const DIFF_LABELS=['','Sehr leicht','Sehr leicht','Leicht','Leicht','Leicht+','Mittel−','Mittel','Mittel+','Fortg.','Fortg.+','Schwer','Schwer+','Sehr schwer','Sehr schwer+','Profi 🔥'];
const TOTAL_Q=10;

// ═══ STATE ═══
let S={
  selectedSubs:[],  // Array von {catId, subId}
  diff:5, questions:[], cur:0,
  correctCount:0, streak:0, bestStreak:0, coinsRound:0,
  answered:false, consCorrect:0, consWrong:0
};

// ═══ SVG HELPERS ═══
function svgW(c,w,h){return`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${c}</svg>`;}
function drawSq(s,filled,col='#6c63ff'){const px=Math.min(66,s*7+8);return svgW(`<rect x="3" y="3" width="${px}" height="${px}" fill="${filled?col+'33':'none'}" stroke="${col}" stroke-width="2.5" rx="3"/><text x="${3+px/2}" y="${px+17}" text-anchor="middle" font-size="11" fill="${col}" font-family="sans-serif">${s} cm</text>`,px+6,px+20);}
function drawRect(l,b,filled,col='#22c55e'){const pw=Math.min(84,l*7+6),ph=Math.min(48,b*7+6);return svgW(`<rect x="3" y="3" width="${pw}" height="${ph}" fill="${filled?col+'33':'none'}" stroke="${col}" stroke-width="2.5" rx="3"/><text x="${3+pw/2}" y="${ph+17}" text-anchor="middle" font-size="10" fill="${col}" font-family="sans-serif">${l} cm</text><text x="${pw+16}" y="${3+ph/2+4}" text-anchor="middle" font-size="10" fill="${col}" font-family="sans-serif">${b} cm</text>`,pw+22,ph+20);}
function drawCirc(r,col='#8b5cf6'){const pr=Math.min(32,r*4+7);return svgW(`<circle cx="46" cy="42" r="${pr}" fill="${col}22" stroke="${col}" stroke-width="2.5"/><line x1="46" y1="42" x2="${46+pr}" y2="42" stroke="${col}" stroke-width="1.5" stroke-dasharray="3,2"/><text x="${46+pr/2}" y="36" text-anchor="middle" font-size="10" fill="${col}" font-family="sans-serif">r=${r}</text>`,92,84);}
function drawPoly(sides){
  const cols=['#6c63ff','#22c55e','#f59e0b','#ef4444','#3b82f6','#ec4899','#14b8a6'];
  const c=cols[sides%cols.length],cx=44,cy=40,r=32;
  const pts=[...Array(sides)].map((_,i)=>{const a=(i/sides)*2*Math.PI-Math.PI/2;return`${(cx+r*Math.cos(a)).toFixed(1)},${(cy+r*Math.sin(a)).toFixed(1)}`;}).join(' ');
  return svgW(`<polygon points="${pts}" fill="${c}33" stroke="${c}" stroke-width="2.5"/>`,88,80);
}
function draw3D(name){
  const b={
    'Würfel':`<rect x="18" y="18" width="42" height="42" fill="#6c63ff22" stroke="#6c63ff" stroke-width="2.5" rx="2"/><polygon points="18,18 40,4 82,4 60,18" fill="#6c63ff33" stroke="#6c63ff" stroke-width="2"/><line x1="60" y1="18" x2="60" y2="60" stroke="#6c63ff" stroke-width="2"/><line x1="82" y1="4" x2="82" y2="46" stroke="#6c63ff" stroke-width="2"/><line x1="82" y1="46" x2="60" y2="60" stroke="#6c63ff" stroke-width="2"/>`,
    'Quader':`<rect x="8" y="22" width="58" height="34" fill="#22c55e22" stroke="#22c55e" stroke-width="2.5" rx="2"/><polygon points="8,22 28,8 86,8 66,22" fill="#22c55e33" stroke="#22c55e" stroke-width="2"/><line x1="66" y1="22" x2="66" y2="56" stroke="#22c55e" stroke-width="2"/><line x1="86" y1="8" x2="86" y2="42" stroke="#22c55e" stroke-width="2"/><line x1="86" y1="42" x2="66" y2="56" stroke="#22c55e" stroke-width="2"/>`,
    'Kugel':`<circle cx="46" cy="38" r="32" fill="#ec489922" stroke="#ec4899" stroke-width="2.5"/><ellipse cx="46" cy="38" rx="32" ry="9" fill="none" stroke="#ec4899" stroke-width="1.5" stroke-dasharray="4,3"/>`,
    'Zylinder':`<ellipse cx="46" cy="14" rx="30" ry="9" fill="#3b82f622" stroke="#3b82f6" stroke-width="2.5"/><ellipse cx="46" cy="58" rx="30" ry="9" fill="#3b82f622" stroke="#3b82f6" stroke-width="2.5"/><line x1="16" y1="14" x2="16" y2="58" stroke="#3b82f6" stroke-width="2.5"/><line x1="76" y1="14" x2="76" y2="58" stroke="#3b82f6" stroke-width="2.5"/>`,
    'Kegel':`<polygon points="46,4 12,68 80,68" fill="#f59e0b22" stroke="#f59e0b" stroke-width="2.5"/><ellipse cx="46" cy="68" rx="34" ry="9" fill="#f59e0b22" stroke="#f59e0b" stroke-width="2"/>`,
    'Pyramide':`<polygon points="46,4 12,68 80,68" fill="#8b5cf622" stroke="#8b5cf6" stroke-width="2"/><polygon points="46,4 80,68 88,48" fill="#8b5cf633" stroke="#8b5cf6" stroke-width="2"/><line x1="46" y1="4" x2="88" y2="48" stroke="#8b5cf6" stroke-width="2"/><line x1="80" y1="68" x2="88" y2="48" stroke="#8b5cf6" stroke-width="2"/>`,
  };
  return svgW(b[name]||b['Würfel'],100,78);
}

// ═══ SCHRIFTLICHE ADDITION interaktiv ═══
// Gibt HTML für untereinander-Rechnung zurück + Antwort-Objekt
function buildWrittenAdd(a, b){
  // a + b, Stellen einzeln eingeben, Übertrag unter zweiter Zahl
  const result=a+b;
  const sa=String(a), sb=String(b), sr=String(result);
  const maxLen=Math.max(sa.length,sb.length,sr.length);
  const pad=(s,l)=>s.padStart(l,'0');
  const pa=pad(sa,maxLen), pb=pad(sb,maxLen);

  let html=`<div class="written-wrap" id="written-block">`;
  // Zeile 1: erste Zahl
  html+=`<div class="written-row">`;
  for(let i=0;i<maxLen;i++) html+=`<span class="written-num">${pa[i]}</span>`;
  html+=`</div>`;
  // Zeile 2: Operator + zweite Zahl
  html+=`<div class="written-row"><span class="written-op">+</span>`;
  for(let i=0;i<maxLen;i++) html+=`<span class="written-num">${pb[i]}</span>`;
  html+=`</div>`;
  // Zeile Überträge (unter zweiter Zahl)
  html+=`<div class="written-row"><span style="min-width:18px"></span>`;
  for(let i=0;i<maxLen;i++) html+=`<input class="carry-inp" id="carry-${i}" maxlength="1" inputmode="numeric" placeholder="·" title="Übertrag">`;
  html+=`</div>`;
  // Trennlinie
  html+=`<div class="written-divider"></div>`;
  // Ergebnis-Eingabefelder
  const srPad=pad(sr,maxLen);
  html+=`<div class="written-result-row"><span class="written-op" style="visibility:hidden">+</span>`;
  for(let i=0;i<maxLen;i++) html+=`<input class="digit-inp" id="dig-${i}" maxlength="1" inputmode="numeric" data-correct="${srPad[i]}" tabindex="${i+1}">`;
  html+=`</div></div>`;
  return{html, result, digits:maxLen, correct:sr};
}

function buildWrittenSub(a, b){
  const result=a-b;
  const sa=String(a), sb=String(b), sr=String(result);
  const maxLen=Math.max(sa.length,sb.length);
  const pad=(s,l)=>s.padStart(l,'0');
  const pa=pad(sa,maxLen), pb=pad(sb,maxLen), srPad=pad(String(result),maxLen);

  let html=`<div class="written-wrap" id="written-block">`;
  html+=`<div class="written-row">`;
  for(let i=0;i<maxLen;i++) html+=`<span class="written-num">${pa[i]}</span>`;
  html+=`</div>`;
  html+=`<div class="written-row"><span class="written-op">−</span>`;
  for(let i=0;i<maxLen;i++) html+=`<span class="written-num">${pb[i]}</span>`;
  html+=`</div>`;
  // Borgefelder (unter zweiter Zahl)
  html+=`<div class="written-row"><span style="min-width:18px"></span>`;
  for(let i=0;i<maxLen;i++) html+=`<input class="carry-inp" id="carry-${i}" maxlength="1" inputmode="numeric" placeholder="·" title="Borgen">`;
  html+=`</div>`;
  html+=`<div class="written-divider"></div>`;
  html+=`<div class="written-result-row"><span class="written-op" style="visibility:hidden">−</span>`;
  for(let i=0;i<maxLen;i++) html+=`<input class="digit-inp" id="dig-${i}" maxlength="1" inputmode="numeric" data-correct="${srPad[i]}" tabindex="${i+1}">`;
  html+=`</div></div>`;
  return{html, result, digits:maxLen, correct:String(result)};
}

function setupWrittenInputs(obj, onDone){
  // Auto-Tab zwischen Feldern, Prüfung
  for(let i=0;i<obj.digits;i++){
    const inp=document.getElementById(`dig-${i}`);
    if(!inp)continue;
    inp.addEventListener('input',()=>{
      inp.value=inp.value.replace(/[^0-9]/g,'').slice(-1);
      if(inp.value&&i<obj.digits-1) document.getElementById(`dig-${i+1}`)?.focus();
      // Alle ausgefüllt?
      let allDone=true;
      for(let j=0;j<obj.digits;j++){const f=document.getElementById(`dig-${j}`);if(!f||f.value===''){allDone=false;break;}}
      if(allDone) onDone();
    });
  }
  // Focus erstes Feld
  setTimeout(()=>document.getElementById('dig-0')?.focus(),100);
}

function checkWrittenInputs(obj){
  let allCorrect=true;
  for(let i=0;i<obj.digits;i++){
    const inp=document.getElementById(`dig-${i}`);
    if(!inp)continue;
    const correct=inp.dataset.correct;
    if(inp.value===correct) inp.classList.add('correct');
    else{inp.classList.add('wrong');allCorrect=false;}
  }
  return allCorrect;
}

// ═══ FRAGEN-GENERATOREN ═══

/* ZAHLEN */
function qNachbarzahl(lv){
  const ranges=[[2,20],[10,50],[20,100],[50,200],[100,500],[200,1000],[500,2000],[1000,5000],[2000,10000],[5000,20000],[10000,50000],[20000,100000],[50000,200000],[100000,500000],[200000,1000000]];
  const [lo,hi]=ranges[clamp(lv-1,0,14)];
  const n=rnd(lo,hi);
  const askNext=Math.random()>.5;
  return{q:`Was ist der ${askNext?'Nachfolger':'Vorgänger'} von ${n.toLocaleString('de-DE')}?`,a:n+(askNext?1:-1),type:'mc',mode:'neighbor',topic:'zahlen'};
}
function qStellenwert(lv){
  const stellen=['Einer','Zehner','Hunderter','Tausender','Zehntausender','Hunderttausender'];
  const minDigits=lv<=4?2:lv<=7?3:lv<=10?4:lv<=12?5:6;
  const maxDigits=Math.min(minDigits+1,6);
  const digits=rnd(minDigits,maxDigits);
  const n=rnd(Math.pow(10,digits-1),Math.pow(10,digits)-1);
  const möglicheStellen=stellen.slice(0,digits);
  const stelle=ch(möglicheStellen);
  const pos=stellen.indexOf(stelle);
  const ans=Math.floor(n/Math.pow(10,pos))%10;
  return{q:`Die Zahl ${n.toLocaleString('de-DE')}\n→ Welche Ziffer steht an der ${stelle}stelle?`,a:ans,type:'mc',mode:'neighbor',topic:'zahlen',hint:`Stelle von rechts zählen: ${stelle}`};
}
function qNachbarzehner(lv){
  const ranges=[[12,98],[20,180],[50,490],[100,980],[200,1980],[500,4980],[1000,9980],[2000,19980],[5000,49980],[10000,99980]];
  const [lo,hi]=ranges[clamp(lv-1,0,9)];
  const n=rnd(lo,hi);
  const low=Math.floor(n/10)*10, high=low+10;
  const askLow=Math.random()>.5;
  return{q:`Welcher Nachbarzehner von ${n.toLocaleString('de-DE')} liegt ${askLow?'darunter':'darüber'}?`,a:askLow?low:high,type:'mc',mode:'zehner',topic:'zahlen'};
}
function qNachbarhunderter(lv){
  const ranges=[[120,980],[200,1980],[500,4980],[1000,9980],[2000,19980],[5000,49980],[10000,99980],[20000,199980],[50000,499980],[100000,999980]];
  const [lo,hi]=ranges[clamp(lv-1,0,9)];
  const n=rnd(lo,hi);
  const low=Math.floor(n/100)*100, high=low+100;
  const askLow=Math.random()>.5;
  return{q:`Welcher Nachbarhunderter von ${n.toLocaleString('de-DE')} liegt ${askLow?'darunter':'darüber'}?`,a:askLow?low:high,type:'mc',mode:'hunderter',topic:'zahlen'};
}
function qNachbartausender(lv){
  const ranges=[[1200,9800],[2000,19800],[5000,49800],[10000,99800],[20000,199800],[50000,499800],[100000,999800],[200000,1999800],[500000,4999800],[1000000,9999800]];
  const [lo,hi]=ranges[clamp(lv-1,0,9)];
  const n=rnd(lo,hi);
  const low=Math.floor(n/1000)*1000, high=low+1000;
  const askLow=Math.random()>.5;
  return{q:`Welcher Nachbartausender von ${n.toLocaleString('de-DE')} liegt ${askLow?'darunter':'darüber'}?`,a:askLow?low:high,type:'mc',mode:'tausender',topic:'zahlen'};
}
function qRunden(lv){
  const einheit=lv<=3?10:lv<=6?100:lv<=9?1000:lv<=12?10000:100000;
  const name=einheit===10?'Zehner':einheit===100?'Hunderter':einheit===1000?'Tausender':einheit===10000?'Zehntausender':'Hunderttausender';
  const lo=einheit*2, hi=einheit*90;
  const n=rnd(lo,hi);
  const ans=Math.round(n/einheit)*einheit;
  const mode=einheit===10?'zehner':einheit===100?'hunderter':einheit===1000?'tausender':'auto';
  return{q:`Runde ${n.toLocaleString('de-DE')} auf den nächsten ${name}.`,a:ans,type:'mc',mode,topic:'zahlen'};
}
function qVergleichen(lv){
  const r=lv<=4?[10,99]:lv<=7?[100,999]:lv<=10?[1000,9999]:[10000,99999];
  const a=rnd(r[0],r[1]),b=rnd(r[0],r[1]);
  const nums=sh([a,b,rnd(r[0],r[1]),rnd(r[0],r[1])]);
  const ask=ch(['größte','kleinste']);
  const ans=ask==='größte'?Math.max(...nums):Math.min(...nums);
  return{q:`Welche Zahl ist die ${ask}?\n${nums.map(n=>n.toLocaleString('de-DE')).join(' | ')}`,a:ans,type:'mc',mode:'auto',topic:'zahlen'};
}
function qZerlegung(lv){
  const n=lv<=4?rnd(10,99):lv<=8?rnd(100,999):lv<=11?rnd(1000,9999):rnd(10000,99999);
  const types=[
    ()=>{const z=Math.floor((n%100)/10);return{q:`${n.toLocaleString('de-DE')} → wie viele Zehner gesamt?`,a:Math.floor(n/10),type:'mc',mode:'auto'};},
    ()=>{const h=Math.floor(n/100);return{q:`${n.toLocaleString('de-DE')}\n= ___ H + ___ Z + ___ E\nHunderter?`,a:h%10,type:'mc',mode:'neighbor'};},
    ()=>{const t=Math.floor(n/1000);return{q:`${n.toLocaleString('de-DE')}\nWie viele ganze Tausender?`,a:t,type:'mc',mode:'neighbor'};},
  ];
  const res=ch(types)();
  return{...res,topic:'zahlen'};
}
function generateZahlen(subId,lv){
  switch(subId){
    case 'nachbarzahl':    return qNachbarzahl(lv);
    case 'stellenwert':   return qStellenwert(lv);
    case 'nachbarzehner': return qNachbarzehner(lv);
    case 'nachbarhunderter':return qNachbarhunderter(lv);
    case 'nachbartausender':return qNachbartausender(lv);
    case 'runden':        return qRunden(lv);
    case 'vergleichen':   return qVergleichen(lv);
    case 'zerlegung':     return qZerlegung(lv);
    default:              return qNachbarzahl(lv);
  }
}

/* ADDITION */
function qAddKopf(lv){
  const pairs=[[1,9,1,9],[5,15,1,9],[10,29,10,19],[20,69,10,29],[50,199,50,99],[100,499,100,299],[200,699,100,399],[300,899,200,499],[500,999,300,499],[1000,4999,100,999],[1000,4999,1000,2999],[2000,7999,1000,3999],[5000,19999,1000,4999],[10000,49999,10000,20000],[50000,299999,50000,200000]];
  const [amin,amax,bmin,bmax]=pairs[clamp(lv-1,0,14)];
  const a=rnd(amin,amax),b=rnd(bmin,bmax);
  return{q:`${a.toLocaleString('de-DE')} + ${b.toLocaleString('de-DE')} = ?`,a:a+b,type:lv<=4?'mc':'input',topic:'addition'};
}
function qAddSchrift(lv){
  const pairs=[[10,99,10,90],[50,199,50,99],[100,499,100,299],[200,699,100,399],[300,899,200,499],[500,999,300,499],[1000,4999,100,999],[1000,4999,1000,2999],[2000,7999,1000,3999],[5000,9999,1000,4999]];
  const [amin,amax,bmin,bmax]=pairs[clamp(lv-1,0,9)];
  const a=rnd(amin,amax),b=rnd(bmin,bmax);
  const w=buildWrittenAdd(a,b);
  return{q:'Berechne schriftlich:',visual:w.html,a:w.result,type:'written-add',writtenObj:w,topic:'addition',hint:'Trage die Ergebnis-Ziffern ein – von rechts nach links!'};
}
function qAddLuecke(lv){
  const pairs=[[5,15,1,9],[10,29,10,19],[20,69,10,29],[50,199,50,99],[100,499,100,299],[200,699,100,399],[300,899,200,499],[500,999,300,499],[1000,4999,100,999],[1000,4999,1000,2999]];
  const [amin,amax,bmin,bmax]=pairs[clamp(lv-1,0,9)];
  const a=rnd(amin,amax),b=rnd(bmin,bmax);
  const askA=Math.random()>.5;
  return{q:askA?`___ + ${b.toLocaleString('de-DE')} = ${(a+b).toLocaleString('de-DE')}`:`${a.toLocaleString('de-DE')} + ___ = ${(a+b).toLocaleString('de-DE')}`,a:askA?a:b,type:'mc',topic:'addition',hint:'Welche Zahl fehlt?'};
}
function qAdd3Sum(lv){
  const pairs=[[1,9,1,9],[5,15,5,15],[10,29,10,29],[20,69,10,29],[50,199,50,99]];
  const [amin,amax,bmin,bmax]=pairs[clamp(lv-1,0,4)];
  const a=rnd(amin,amax),b=rnd(bmin,bmax),c=rnd(bmin,bmax);
  return{q:`${a.toLocaleString('de-DE')} + ${b.toLocaleString('de-DE')} + ${c.toLocaleString('de-DE')} = ?`,a:a+b+c,type:lv<=3?'mc':'input',topic:'addition',hint:'Erst zwei addieren, dann den dritten'};
}
function generateAddition(subId,lv){
  switch(subId){
    case 'add_kopf':   return qAddKopf(lv);
    case 'add_schrift':return qAddSchrift(lv);
    case 'add_luecke': return qAddLuecke(lv);
    case 'add_3sum':   return qAdd3Sum(lv);
    default:           return qAddKopf(lv);
  }
}

/* SUBTRAKTION */
function qSubKopf(lv){
  const pairs=[[3,10,1,3],[10,20,1,9],[20,50,5,19],[30,80,10,29],[60,150,20,59],[100,400,50,99],[200,700,100,199],[400,999,200,399],[600,999,400,599],[1000,5000,500,999],[2000,8000,1000,1999],[5000,20000,2000,4999],[10000,50000,5000,9999],[50000,300000,20000,49999],[100000,500000,50000,99999]];
  const [amin,amax,bmin,bmax]=pairs[clamp(lv-1,0,14)];
  const b=rnd(bmin,bmax),a=rnd(Math.max(amin,b+1),amax+b);
  return{q:`${a.toLocaleString('de-DE')} − ${b.toLocaleString('de-DE')} = ?`,a:a-b,type:lv<=4?'mc':'input',topic:'subtraktion'};
}
function qSubSchrift(lv){
  const pairs=[[10,99,1,50],[50,199,10,80],[100,499,50,199],[200,699,100,299],[300,899,100,399],[500,999,200,499],[1000,4999,100,999],[1000,4999,500,1999],[2000,7999,1000,3999],[5000,9999,1000,4999]];
  const [amin,amax,bmin,bmax]=pairs[clamp(lv-1,0,9)];
  const b=rnd(bmin,Math.min(bmax,amax-1)),a=rnd(Math.max(amin,b+1),amax);
  const w=buildWrittenSub(a,b);
  return{q:'Berechne schriftlich:',visual:w.html,a:w.result,type:'written-sub',writtenObj:w,topic:'subtraktion',hint:'Stelle für Stelle von rechts subtrahieren!'};
}
function qSubLuecke(lv){
  const pairs=[[3,10,1,3],[10,20,1,9],[20,50,5,19],[30,80,10,29],[60,150,20,59],[100,400,50,99],[200,700,100,199],[400,999,200,399],[600,999,400,599],[1000,5000,500,999]];
  const [amin,amax,bmin,bmax]=pairs[clamp(lv-1,0,9)];
  const b=rnd(bmin,bmax),a=rnd(Math.max(amin,b+1),amax+b);
  const askA=Math.random()>.5;
  return{q:askA?`___ − ${b.toLocaleString('de-DE')} = ${(a-b).toLocaleString('de-DE')}`:`${a.toLocaleString('de-DE')} − ___ = ${(a-b).toLocaleString('de-DE')}`,a:askA?a:b,type:'mc',topic:'subtraktion',hint:askA?'Wovon wurde subtrahiert?':'Was wurde abgezogen?'};
}
function qSubUmkehr(lv){
  const pairs=[[3,10,1,3],[10,20,1,9],[20,50,5,19],[30,80,10,29],[60,150,20,59]];
  const [amin,amax,bmin,bmax]=pairs[clamp(lv-1,0,4)];
  const b=rnd(bmin,bmax),a=rnd(Math.max(amin,b+1),amax+b);
  const diff=a-b;
  return{q:`${diff.toLocaleString('de-DE')} + ${b.toLocaleString('de-DE')} = ___ (Umkehraufgabe zu: ${a.toLocaleString('de-DE')} − ${b.toLocaleString('de-DE')})`,a,type:'mc',topic:'subtraktion'};
}
function generateSubtraktion(subId,lv){
  switch(subId){
    case 'sub_kopf':   return qSubKopf(lv);
    case 'sub_schrift':return qSubSchrift(lv);
    case 'sub_luecke': return qSubLuecke(lv);
    case 'sub_umkehr': return qSubUmkehr(lv);
    default:           return qSubKopf(lv);
  }
}

/* EINMALEINS */
const MAL_POOL=[
  ()=>{const r=ch([2,5,10]),c=rnd(1,5);return{q:`${r} × ${c} = ?`,a:r*c,type:'mc',hint:`${r}er-Reihe`};},
  ()=>{const r=ch([2,5,10]),c=rnd(1,10);return{q:`${r*c} ÷ ${r} = ?`,a:c,type:'mc'};},
  ()=>{const r=ch([2,5,10]),c=rnd(1,10);return{q:`${r} × ___ = ${r*c}`,a:c,type:'mc'};},
  ()=>{const r=rnd(2,10),c=rnd(1,5);return{q:`${r} × ${c} = ?`,a:r*c,type:'mc',hint:`${r}er-Reihe`};},
  ()=>{const r=rnd(2,10),c=rnd(1,10);return{q:`${r} × ${c} = ?`,a:r*c,type:'mc'};},
  ()=>{const r=rnd(2,10),c=rnd(1,10);return{q:`${r*c} ÷ ${r} = ?`,a:c,type:'mc'};},
  ()=>{const r=rnd(2,9),c=rnd(2,10);return{q:`${r}×${c}=${r*c} → ${r*10}×${c}=?`,a:r*10*c,type:'mc',hint:'×10-Regel'};},
  ()=>{const r=rnd(2,9),c=rnd(2,10);return{q:`${r}×${c}−${r}=?`,a:r*c-r,type:'mc',hint:`${r}×(${c}−1)`};},
  ()=>{const r=rnd(2,9),c=rnd(2,10);return{q:`${r}×${c}+${r}=?`,a:r*c+r,type:'mc',hint:`${r}×(${c}+1)`};},
  ()=>{const a=rnd(11,30),b=rnd(2,9);return{q:`${a} × ${b} = ?`,a:a*b,type:'input',hint:`${Math.floor(a/10)*10}×${b} + ${a%10}×${b}`};},
  ()=>{const a=rnd(12,50),b=rnd(2,9);return{q:`${a} × ${b} = ?`,a:a*b,type:'input'};},
  ()=>{const a=rnd(20,99),b=rnd(2,5);return{q:`${a} × ${b} = ?`,a:a*b,type:'input'};},
  ()=>{const a=rnd(10,25),b=rnd(11,20);return{q:`${a} × ${b} = ?`,a:a*b,type:'input',hint:`${a}×${Math.floor(b/10)*10}+${a}×${b%10}`};},
  ()=>{const a=rnd(11,20),b=rnd(11,20);return{q:`${a} × ${b} = ?`,a:a*b,type:'input'};},
  ()=>{const a=rnd(2,9),b=rnd(2,9),c=rnd(2,5);return{q:`${a} × ${b} × ${c} = ?`,a:a*b*c,type:'input',hint:'Schritt für Schritt'};},
];
function generateMalrechnen(subId,lv){
  const idx=clamp(lv-1,0,14);
  let res;
  if(subId==='mal_2510') res=ch([MAL_POOL[0],MAL_POOL[1],MAL_POOL[2]])();
  else if(subId==='mal_alle') res=MAL_POOL[clamp(idx,3,8)]();
  else if(subId==='mal_umkehr') res=ch([MAL_POOL[1],MAL_POOL[2],MAL_POOL[5]])();
  else if(subId==='mal_gross') res=MAL_POOL[clamp(idx,9,14)]();
  else res=MAL_POOL[idx]();
  if(res.type==='mc'&&!res.options)res.options=makeMC(res.a,4,'auto');
  return{...res,topic:'malrechnen'};
}

/* DIVISION */
const DIV_POOL=[
  ()=>{const d=ch([2,5,10]),q=rnd(1,5);return{q:`${d*q}÷${d}=?`,a:q,type:'mc'};},
  ()=>{const d=ch([2,5,10]),q=rnd(1,10);return{q:`${d}×___=${d*q}`,a:q,type:'mc'};},
  ()=>{const d=ch([2,5,10]),q=rnd(2,10);return{q:`${d*q}÷${d}=?`,a:q,type:'mc'};},
  ()=>{const d=rnd(2,6),q=rnd(2,8);return{q:`${d*q}÷${d}=?`,a:q,type:'mc'};},
  ()=>{const d=rnd(2,6),q=rnd(2,10);return{q:`___÷${d}=${q}`,a:d*q,type:'mc'};},
  ()=>{const d=rnd(2,9),q=rnd(2,10);return{q:`${d*q}÷${d}=?`,a:q,type:d<=5?'mc':'input'};},
  ()=>{const d=rnd(2,9),q=rnd(2,10),r=rnd(1,d-1);return{q:`${d*q+r}÷${d}=? (welches ganze Ergebnis?)`,a:q,type:'mc',hint:`Rest=${r}`};},
  ()=>{const d=rnd(2,9),q=rnd(5,20);return{q:`${d*q}÷${d}=?`,a:q,type:'input'};},
  ()=>{const d=rnd(2,9),big=rnd(10,50)*d;return{q:`${big}÷${d}=?`,a:big/d,type:'input'};},
  ()=>{const d=rnd(2,9),big=rnd(10,99)*d;return{q:`${big}÷${d}=?`,a:big/d,type:'input'};},
];
function generateDivision(subId,lv){
  const idx=clamp(lv-1,0,9);
  let res;
  if(subId==='div_einfach') res=DIV_POOL[clamp(idx,0,5)]();
  else if(subId==='div_rest') res=DIV_POOL[6]();
  else if(subId==='div_gross') res=DIV_POOL[clamp(idx,7,9)]();
  else res=DIV_POOL[idx]();
  if(res.type==='mc'&&!res.options)res.options=makeMC(res.a,4,'auto');
  return{...res,topic:'division'};
}

/* GEOMETRIE */
const GEO_BODIES=[{name:'Würfel',edges:12,corners:8,faces:6},{name:'Quader',edges:12,corners:8,faces:6},{name:'Kugel',edges:0,corners:0,faces:1},{name:'Zylinder',edges:2,corners:0,faces:3},{name:'Kegel',edges:1,corners:1,faces:2},{name:'Pyramide',edges:8,corners:5,faces:5}];
const GEO_2D=[{name:'Dreieck',s:3},{name:'Viereck',s:4},{name:'Fünfeck',s:5},{name:'Sechseck',s:6},{name:'Achteck',s:8}];
function qGeo2D(lv){
  const f=ch(GEO_2D);
  const type=ch(['ecken','seiten','name']);
  if(type==='name'){
    const opts=sh(GEO_2D.map(g=>g.name)).slice(0,4);
    const safeOpts=opts.includes(f.name)?opts:[f.name,...opts.slice(0,3)];
    return{q:'Wie heißt diese Figur?',a:f.name,type:'mc-text',options:sh(safeOpts),visual:drawPoly(f.s),topic:'geometrie'};
  }
  const ask=type==='ecken'?'Ecken':'Seiten';
  return{q:`Wie viele ${ask} hat diese Figur?`,a:f.s,type:'mc',visual:drawPoly(f.s),topic:'geometrie',hint:'Genau zählen!'};
}
function qGeo3D(lv){
  const b=ch(GEO_BODIES);
  const type=ch(['name','kanten','ecken','flaechen']);
  if(type==='name'){
    const opts=sh(GEO_BODIES.map(g=>g.name)).slice(0,4);
    const safe=opts.includes(b.name)?opts:[b.name,...opts.slice(0,3)];
    return{q:'Wie heißt dieser Körper?',a:b.name,type:'mc-text',options:sh(safe),visual:draw3D(b.name),topic:'geometrie'};
  }
  const ask=type==='kanten'?'Kanten':type==='ecken'?'Ecken':'Flächen';
  const ans=type==='kanten'?b.edges:type==='ecken'?b.corners:b.faces;
  return{q:`Ein ${b.name} hat wie viele ${ask}?`,a:ans,type:'mc',visual:draw3D(b.name),topic:'geometrie',hint:'Stell dir den Körper vor!'};
}
function qGeoUmfang(lv){
  const type=ch(['quadrat','rechteck','dreieck']);
  if(type==='quadrat'){const s=rnd(2,12);return{q:`Quadrat, Seite ${s} cm\nUmfang = ?`,a:4*s,type:lv<=7?'mc':'input',visual:drawSq(s),unit:' cm',topic:'geometrie'};}
  if(type==='rechteck'){const l=rnd(3,12),b=rnd(2,l);return{q:`Rechteck ${l}×${b} cm\nUmfang = ?`,a:2*(l+b),type:lv<=7?'mc':'input',visual:drawRect(l,b),unit:' cm',topic:'geometrie'};}
  const a=rnd(3,8),b2=rnd(3,8),c=rnd(3,8);return{q:`Dreieck: Seiten ${a}, ${b2}, ${c} cm\nUmfang = ?`,a:a+b2+c,type:'input',unit:' cm',topic:'geometrie'};
}
function qGeoFlaeche(lv){
  const type=ch(['quadrat','rechteck','kreis_d']);
  if(type==='quadrat'){const s=rnd(2,9);return{q:`Quadrat, Seite ${s} cm\nFlächeninhalt = ?`,a:s*s,type:lv<=7?'mc':'input',visual:drawSq(s,true),unit:' cm²',topic:'geometrie'};}
  if(type==='rechteck'){const l=rnd(2,10),b=rnd(2,10);return{q:`Rechteck ${l}×${b} cm\nFlächeninhalt = ?`,a:l*b,type:lv<=7?'mc':'input',visual:drawRect(l,b,true),unit:' cm²',topic:'geometrie'};}
  const r=rnd(2,8);return{q:`Kreis, Radius ${r} cm\nDurchmesser = ?`,a:2*r,type:'mc',visual:drawCirc(r),unit:' cm',topic:'geometrie'};
}
function generateGeometrie(subId,lv){
  switch(subId){
    case 'geo_2d':     return qGeo2D(lv);
    case 'geo_3d':     return qGeo3D(lv);
    case 'geo_umfang': return qGeoUmfang(lv);
    case 'geo_flaeche':return qGeoFlaeche(lv);
    default:           return Math.random()>.5?qGeo2D(lv):qGeo3D(lv);
  }
}

/* GRÖßEN – durchgemischt je Level */
// Alle Einheiten kommen bei allen Levels vor, nur Zahlen werden größer/komplexer
function generateGroessen(subId,lv){
  const einfach=lv<=5, mittel=lv<=10;
  const pools={
    gr_laenge:[
      ()=>{const n=einfach?rnd(1,5):rnd(2,15);return{q:`${n} km = ___ m`,a:n*1000,type:'mc'};},
      ()=>{const n=einfach?rnd(1,5):rnd(2,20);return{q:`${n} m = ___ cm`,a:n*100,type:'mc'};},
      ()=>{const n=einfach?rnd(2,10):rnd(5,30);return{q:`${n} cm = ___ mm`,a:n*10,type:einfach?'mc':'input'};},
      ()=>{const n=rnd(1200,9800);return{q:`${n} m = ___ km (ganze) und ___ m\nGanze km?`,a:Math.floor(n/1000),type:'mc'};},
      ()=>{const a=rnd(200,800),b=rnd(100,500);return{q:`${a} cm + ${b} cm = ___ cm`,a:a+b,type:'input'};},
    ],
    gr_gewicht:[
      ()=>{const n=einfach?rnd(1,5):rnd(2,10);return{q:`${n} kg = ___ g`,a:n*1000,type:'mc'};},
      ()=>{const n=rnd(1500,9500);return{q:`${n} g = ___ kg + ___ g\nGanze kg?`,a:Math.floor(n/1000),type:'mc'};},
      ()=>{const a=rnd(1,5)*1000+rnd(100,900),b=rnd(1,4)*1000+rnd(100,900);return{q:`${a} g + ${b} g = ?`,a:a+b,type:'input',unit:' g'};},
      ()=>{const p=rnd(100,500),q=rnd(2,5);return{q:`${q} Pakete à ${p} g\nGesamt = ?`,a:p*q,type:'input',unit:' g'};},
    ],
    gr_volumen:[
      ()=>{const n=einfach?rnd(1,5):rnd(2,8);return{q:`${n} l = ___ ml`,a:n*1000,type:'mc'};},
      ()=>{const a=rnd(2,5)*1000,b=rnd(100,900);return{q:`${a} ml − ${b} ml = ?`,a:a-b,type:'input',unit:' ml'};},
    ],
    gr_geld:[
      ()=>{const preis=rnd(1,5)*100+rnd(10,90);const bez=Math.ceil(preis/100)*100+rnd(1,3)*100;return{q:`Preis: ${(preis/100).toFixed(2)} €\nBezahlt: ${(bez/100).toFixed(2)} €\nWechselgeld?`,a:parseFloat(((bez-preis)/100).toFixed(2)),type:'mc'};},
      ()=>{const st=rnd(2,8),ep=rnd(1,5);return{q:`${st} Stifte à ${ep} €\nGesamtpreis = ?`,a:st*ep,type:einfach?'mc':'input',unit:' €'};},
      ()=>{const g=rnd(3,9)*rnd(2,5),t=rnd(2,5);return{q:`Gesamt: ${g} €\n${t} gleich teure Hefte\n1 Heft kostet?`,a:g/t,type:'mc',unit:' €'};},
    ],
    gr_zeit:[
      ()=>{const h=rnd(7,17),m=ch([0,15,30,45]),plus=ch([15,30,45,60]);const tot=h*60+m+plus;const nh=Math.floor(tot/60)%24,nm=tot%60;const ans=`${nh}:${nm<10?'0'+nm:nm}`;const mk=d=>{const tt=tot+d,hh=Math.floor(tt/60)%24,mm=tt%60;return`${hh}:${mm<10?'0'+mm:mm}`;};const opts=sh([...new Set([ans,mk(-15),mk(15),mk(30)])]).slice(0,4);return{q:`${h}:${m<10?'0'+m:m} Uhr + ${plus} min = ?`,a:ans,type:'mc-text',options:opts};},
      ()=>{const start=8*60+30,endH=rnd(10,14),endM=ch([0,15,30,45]);const end=endH*60+endM;return{q:`Schule: 8:30 Uhr bis ${endH}:${endM<10?'0'+endM:endM} Uhr\nWie viele Minuten?`,a:end-start,type:'input',unit:' min'};},
      ()=>{const h1=rnd(1,3),m1=rnd(0,59),h2=rnd(0,2),m2=rnd(0,59);return{q:`${h1} h ${m1} min + ${h2} h ${m2} min = ___ min?`,a:h1*60+m1+h2*60+m2,type:'input',unit:' min'};},
    ],
  };
  const pool=pools[subId]||pools.gr_laenge;
  const res=ch(pool)();
  if(res.type==='mc'&&!res.options)res.options=makeMC(res.a,4,'auto');
  return{...res,topic:'groessen'};
}

/* SACHAUFGABEN */
const SA_N=['Lena','Max','Mia','Tom','Lisa','Ben','Anna','Leo','Eva','Jan','Finn','Sara','Paul','Nora'];
const SA_I=['Äpfel','Stifte','Bücher','Murmeln','Aufkleber','Kekse','Karten','Bonbons','Münzen','Punkte','Hefte','Radiergummis'];
function generateSachaufgaben(subId,lv){
  const n1=ch(SA_N),n2=ch(SA_N.filter(x=>x!==n1)),it=ch(SA_I);
  const einfach=lv<=5;
  const pools={
    sa_plus:[
      ()=>{const a=rnd(8,25),b=rnd(2,a-1);return{q:`${n1} hat ${a} ${it}. Sie gibt ${b} davon ab.\nWie viele ${it} hat ${n1} jetzt noch?`,a:a-b,type:'mc'};},
      ()=>{const a=rnd(8,25),b=rnd(2,10);return{q:`${n1} hat ${a} ${it} und bekommt ${b} weitere dazu.\nWie viele ${it} hat ${n1} jetzt insgesamt?`,a:a+b,type:'mc'};},
      ()=>{const a=rnd(20,60),b=rnd(10,40),c=rnd(5,15);return{q:`${n1} hat ${a} ${it}, ${n2} hat ${b} ${it}.\nSie kaufen noch ${c} dazu.\nWie viele ${it} haben sie zusammen?`,a:a+b+c,type:'input'};},
      ()=>{const a=rnd(100,400),b=rnd(50,a-10);return{q:`${n1} sammelt ${a} Punkte, ${n2} sammelt ${b} Punkte.\nWie groß ist der Unterschied?`,a:a-b,type:'input'};},
    ],
    sa_mal_div:[
      ()=>{const p=rnd(2,5),q=rnd(2,8);return{q:`Ein Heft kostet ${p} Euro.\n${n1} kauft sich ${q} Hefte.\nWieviel Euro zahlt ${n1} insgesamt?`,a:p*q,type:'mc',unit:' €'};},
      ()=>{const tot=rnd(12,36),grp=ch([2,3,4,6]);return{q:`${tot} ${it} sollen gleichmäßig auf ${grp} Kinder aufgeteilt werden.\nWie viele ${it} bekommt jedes Kind?`,a:Math.floor(tot/grp),type:'mc'};},
      ()=>{const km=rnd(3,15);return{q:`${n1} fährt jeden Tag ${km} km mit dem Fahrrad zur Schule.\nWie viele km fährt ${n1} insgesamt in 5 Tagen?`,a:km*5,type:'input',unit:' km'};},
      ()=>{const e=rnd(5,15),d=rnd(3,7);return{q:`${n1} verdient in ${d} Tagen zusammen ${e*d} Euro.\nWie viel Euro verdient ${n1} an einem einzigen Tag?`,a:e,type:'mc',unit:' €'};},
    ],
    sa_mehrstep:[
      ()=>{const preis=rnd(3,9),anz=rnd(3,8),ges=preis*anz,bez=ges+rnd(1,20);return{q:`${n1} kauft ${anz} Bücher, jedes kostet ${preis} Euro.\nSie bezahlt mit ${bez} Euro.\nWie viel Wechselgeld bekommt ${n1} zurück?`,a:bez-ges,type:'input',unit:' €'};},
      ()=>{const m=rnd(2,6),ph=rnd(2,9),st=rnd(2,8),ps=rnd(1,3);return{q:`${n1} kauft ${m} Hefte à ${ph} Euro und ${st} Stifte à ${ps} Euro.\nWas kostet alles zusammen?`,a:m*ph+st*ps,type:'input',unit:' €'};},
      ()=>{const dist=rnd(400,1500),d=rnd(3,6);return{q:`${n1} läuft jeden Tag ${dist} Meter.\nNach ${d} Tagen hat ${n1} zusammen wie viele Meter zurückgelegt?`,a:dist*d,type:'input',unit:' m'};},
      ()=>{const kg=rnd(2,8),pr=rnd(3,6),rest=rnd(1,kg-1);return{q:`${n1} kauft ${kg} kg Äpfel à ${pr} Euro pro Kilo.\nSie verbraucht ${rest} kg davon.\nWas kosteten die verbrauchten Äpfel?`,a:(kg-rest)*pr,type:'input',unit:' €'};},
    ],
    sa_umkehr:[
      ()=>{const ges=rnd(4,8)*ch([2,3,4]),p=ch([2,3,4]);return{q:`Antwort: Jedes Buch kostet ${ges/p} Euro.\nFrage: ${p} gleich teure Bücher kosten zusammen ${ges} Euro.\n→ Was kostet 1 Buch?`,a:ges/p,type:'mc',unit:' €'};},
      ()=>{const a=rnd(200,500),b=rnd(50,a-50);const diff=a-b;return{q:`${n1} hat ${a} Euro, ${n2} hat nur ${b} Euro.\nWie viel muss ${n1} an ${n2} abgeben,\ndamit beide gleich viel haben?`,a:Math.floor(diff/2),type:'mc',unit:' €'};},
      ()=>{const n=rnd(3,8),total=n*rnd(3,8);const extra=rnd(1,5);return{q:`${n1} hat ${total+extra} ${it}.\nDavon sind ${extra} mehr als ${n2}.\nWie viele ${it} hat ${n2}?`,a:total,type:'mc'};},
      ()=>{const sp=rnd(5,20),d=rnd(4,8);return{q:`${n1} möchte in ${d} Tagen ${sp*d} Euro gespart haben.\nWie viel muss sie jeden Tag zur Seite legen?`,a:sp,type:'mc',unit:' €'};},
    ],
  };
  const pool=pools[subId]||pools.sa_plus;
  const res=ch(pool)();
  if(res.type==='mc'&&!res.options)res.options=makeMC(res.a,4,'auto');
  return{...res,topic:'sachaufgaben'};
}

/* MUSTER */
function generateMuster(subId,lv){
  const pools={
    mu_einfach:[
      ()=>{const s=rnd(2,8),st=rnd(2,4);return{q:`${s}, ${s+st}, ${s+2*st}, ___`,a:s+3*st,type:'mc',hint:`immer +${st}`};},
      ()=>{const s=rnd(20,80),st=rnd(3,6);return{q:`${s}, ${s-st}, ${s-2*st}, ___`,a:s-3*st,type:'mc',hint:`immer −${st}`};},
      ()=>{const s=rnd(5,30),st=rnd(2,6);return{q:`${s}, ${s+st}, ___, ${s+3*st}`,a:s+2*st,type:'mc',hint:'Lücke in der Mitte!'};},
      ()=>{const s=rnd(10,90),st=ch([10,20,25,50]);return{q:`${s}, ${s+st}, ${s+2*st}, ___`,a:s+3*st,type:'mc'};},
    ],
    mu_mittel:[
      ()=>{const s=rnd(10,40),p=rnd(3,8),q=rnd(2,5);return{q:`${s}, ${s+p}, ${s+p-q}, ${s+p*2-q}, ___`,a:s+p*2-q*2,type:'mc',hint:`+${p}, −${q}, +${p}, −${q}…`};},
      ()=>{const s=rnd(2,5);return{q:`${s}, ${s*2}, ${s*4}, ___`,a:s*8,type:'mc',hint:'×2 jeweils'};},
      ()=>{const a=rnd(2,8),b=rnd(2,8);return{q:`${a}, ${b}, ${a+b}, ${b+(a+b)}, ___`,a:(a+b)+(b+(a+b)),type:'mc',hint:'Addiere immer die zwei Vorgänger!'};},
      ()=>{const r=rnd(2,9),c=rnd(2,9);return{q:`${r}×${c}=${r*c}\n${r}×${c+1}=${r*(c+1)}\n${r}×${c+2}=?`,a:r*(c+2),type:'mc',hint:'Einmaleins-Päckchen'};},
    ],
    mu_komplex:[
      ()=>{const s=rnd(10,30),p=5,q=rnd(1,3);return{q:`${s}, ${s+p}, ${s+p-q}, ${s+p*2-q}, ${s+p*2-q*2}, ___`,a:s+p*3-q*2,type:'mc',hint:`+${p}, −${q}…`};},
      ()=>{const a=rnd(3,8),b=rnd(3,7),c=rnd(4,9),d=rnd(1,5);return{q:`${a}, ${a+b}, ${a+b-c}, ${a+b-c+d}, ___`,a:a+b-c+d-b,type:'mc',hint:`+${b}, −${c}, +${d}, −${b}…`};},
      ()=>{const n=rnd(3,7);return{q:`${n*n}, ${(n+1)*(n+1)}, ${(n+2)*(n+2)}, ___`,a:(n+3)*(n+3),type:'mc',hint:'Quadratzahlen: 1², 2², 3²…'};},
      ()=>{const s=rnd(2,5),f=3;return{q:`${s}, ${s*f}, ${s*f*f}, ___`,a:s*f*f*f,type:'mc',hint:`×${f} immer`};},
    ],
    mu_paeckchen:[
      ()=>{const b=rnd(2,8),st=rnd(1,5);return{q:`${b}+${b}=${2*b}\n${b+st}+${b+st}=?\n(Muster erkennen)`,a:2*(b+st),type:'mc',hint:'Was ändert sich?'};},
      ()=>{const r=rnd(2,9);return{q:`${r}×10=${r*10}\n${r}×20=${r*20}\n${r}×30=?`,a:r*30,type:'mc',hint:`${r}×3×10`};},
      ()=>{const a=rnd(2,9),b=rnd(2,9);return{q:`${a}+${b}=${a+b}\n${a+1}+${b}=?\n(Päckchen)`,a:a+1+b,type:'mc'};},
      ()=>{const r=rnd(2,9),c=rnd(2,5);return{q:`${r}×${c}=${r*c}\n${r}×${c+1}=${r*(c+1)}\n${r}×${c+2}=?`,a:r*(c+2),type:'mc'};},
    ],
  };
  const pool=pools[subId]||pools.mu_einfach;
  const res=ch(pool)();
  if(res.type==='mc'&&!res.options)res.options=makeMC(res.a,4,'auto');
  return{...res,topic:'muster'};
}

/* HAUPT-GENERATOR */
function generateQ(catId, subId, lv){
  switch(catId){
    case 'zahlen':      return generateZahlen(subId,lv);
    case 'addition':    return generateAddition(subId,lv);
    case 'subtraktion': return generateSubtraktion(subId,lv);
    case 'malrechnen':  return generateMalrechnen(subId,lv);
    case 'division':    return generateDivision(subId,lv);
    case 'geometrie':   return generateGeometrie(subId,lv);
    case 'groessen':    return generateGroessen(subId,lv);
    case 'sachaufgaben':return generateSachaufgaben(subId,lv);
    case 'muster':      return generateMuster(subId,lv);
    default:            return generateAddition('add_kopf',lv);
  }
}

// ═══ LIVE QUESTION GENERATION (einzeln, nicht alle vorab) ═══
function generateNextQuestion(){
  if(!S.selectedSubs.length) return null;
  const sel=ch(S.selectedSubs);
  let q=generateQ(sel.catId, sel.subId, S.diff);
  if(!q) return null;
  if(q.type==='mc'&&!q.options) q.options=makeMC(q.a,4,'auto');
  return q;
}

// ═══ SHOP ═══
const SHOP_ITEMS=[
  {id:'jumper', name:'🐸 Frosch-Sprung',  desc:'Tippe zum Springen! Weiche Hindernissen aus!',cost:5,  gameId:'jumper'},
  {id:'catcher',name:'⭐ Stern-Fangen',   desc:'Bewege den Korb und fange alle Sterne!',      cost:8,  gameId:'catcher'},
  {id:'surfer', name:'🏄 Straßen-Surfer', desc:'Wechsle die Spur, sammle Münzen, weiche aus!',cost:10, gameId:'surfer'},
  {id:'flappy', name:'🚀 Raketen-Flug',   desc:'Tippe zum Fliegen durch Asteroiden-Felder!',  cost:15, gameId:'flappy'},
];

// ═══ MINI-GAMES ═══
let MG={running:false,animId:null,state:{},gid:null};
function startMG(gameId){
  const canvas=document.getElementById('mg-canvas');
  const wrap=document.getElementById('mg-wrap');
  canvas.width=wrap.clientWidth||360;canvas.height=wrap.clientHeight||500;
  const ctx=canvas.getContext('2d');
  MG.running=true;MG.state={score:0,lives:3};MG.gid=gameId;
  document.getElementById('mg-ov').style.display='none';
  document.getElementById('mg-score-hud').textContent='Score: 0';
  document.getElementById('mg-lives-hud').textContent='❤️❤️❤️';
  if(gameId==='jumper')runJumper(ctx,canvas);
  else if(gameId==='catcher')runCatcher(ctx,canvas);
  else if(gameId==='surfer')runSurfer(ctx,canvas);
  else runFlappy(ctx,canvas);
}
function stopMG(msg){
  MG.running=false;cancelAnimationFrame(MG.animId);
  const u=curUser();
  if(u&&MG.gid){
    if(!u.gameScores)u.gameScores={};
    if(MG.state.score>(u.gameScores[MG.gid]||0)){u.gameScores[MG.gid]=MG.state.score;saveUser(u);}
  }
  const ov=document.getElementById('mg-ov');ov.style.display='flex';
  if(msg){document.getElementById('mg-title').textContent='Game Over!';document.getElementById('mg-desc').textContent=msg;document.getElementById('mg-play-btn').textContent='🔄 Nochmal';}
  if(u&&MG.gid){const bd=document.getElementById('mg-best');bd.style.display='block';bd.textContent=`🏆 Dein Rekord: ${u.gameScores&&u.gameScores[MG.gid]||0}`;}
}

function runJumper(ctx,canvas){
  const W=canvas.width,H=canvas.height,GND=H-55;
  let frog={x:60,y:GND-28,vy:0,ground:true};
  let obs=[],frame=0,score=0,lives=3;
  function jump(){if(frog.ground){frog.vy=-12;frog.ground=false;}} // Leichter: weniger Schwerkraft
  function onTap(e){e.preventDefault();jump();}
  canvas.addEventListener('click',onTap);canvas.addEventListener('touchstart',onTap,{passive:false});
  function clean(){canvas.removeEventListener('click',onTap);canvas.removeEventListener('touchstart',onTap);}
  function drawBG(){
    const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#1a1a3e');g.addColorStop(1,'#4a1a7e');
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    ctx.fillStyle='rgba(255,255,255,.5)';
    for(let i=0;i<12;i++){ctx.beginPath();ctx.arc((i*73+frame*.2)%W,(i*41)%GND,1.5,0,Math.PI*2);ctx.fill();}
    ctx.fillStyle='#166534';ctx.fillRect(0,GND,W,H-GND);
    for(let i=0;i<W;i+=18){ctx.fillStyle='#16a34a';ctx.fillRect(i,GND-4,3,5);}
  }
  function tick(){
    if(!MG.running){clean();return;}
    ctx.clearRect(0,0,W,H);drawBG();
    frog.vy+=0.45;frog.y+=frog.vy; // Leichter: 0.45 statt 0.55
    if(frog.y>=GND-28){frog.y=GND-28;frog.vy=0;frog.ground=true;}
    ctx.font='1.8rem serif';ctx.fillText('🐸',frog.x-14,frog.y+14);
    frame++;
    // Leichter: seltener Hindernisse, kleinere Hindernisse
    if(frame%Math.max(65,110-score*2)===0)obs.push({x:W,y:GND-35-rnd(0,15),w:24,h:35+rnd(0,Math.min(40,score*2))});
    obs=obs.filter(o=>o.x>-50);
    let hit=false;
    obs.forEach(o=>{
      o.x-=(2.2+score*.08); // Leichter: langsamer
      const og=ctx.createLinearGradient(o.x,o.y,o.x+o.w,o.y+o.h);og.addColorStop(0,'#dc2626');og.addColorStop(1,'#991b1b');
      ctx.fillStyle=og;ctx.beginPath();ctx.roundRect(o.x,o.y,o.w,o.h,4);ctx.fill();
      ctx.font='.85rem serif';ctx.fillText('🌵',o.x-3,o.y-2);
      // Leichter: etwas größere Kollisionstoleranz-Lücke
      if(frog.x+12>o.x+4&&frog.x-6<o.x+o.w-4&&frog.y+12>o.y+4)hit=true;
    });
    if(hit){lives--;obs=[];document.getElementById('mg-lives-hud').textContent='❤️'.repeat(Math.max(0,lives))+'🖤'.repeat(Math.max(0,3-lives));if(lives<=0){clean();stopMG(`Score: ${score}`);return;}}
    if(frame%30===0){score++;document.getElementById('mg-score-hud').textContent=`⭐ ${score}`;}
    MG.state.score=score;MG.animId=requestAnimationFrame(tick);
  }tick();
}

function runCatcher(ctx,canvas){
  const W=canvas.width,H=canvas.height;
  let bx=W/2,stars=[],frame=0,score=0,lives=3,tx=W/2;
  function onM(e){e.preventDefault();const r=canvas.getBoundingClientRect();tx=(e.touches?e.touches[0].clientX:e.clientX)-r.left;}
  canvas.addEventListener('mousemove',onM);canvas.addEventListener('touchmove',onM,{passive:false});
  function clean(){canvas.removeEventListener('mousemove',onM);canvas.removeEventListener('touchmove',onM);}
  function tick(){
    if(!MG.running){clean();return;}
    ctx.clearRect(0,0,W,H);
    const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0f172a');g.addColorStop(1,'#1e1b4b');
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    for(let i=0;i<20;i++){ctx.fillStyle=`rgba(255,255,200,.${Math.floor(Math.random()*4+1)})`;ctx.beginPath();ctx.arc((i*67+5)%W,(i*43+7)%H,1.5,0,Math.PI*2);ctx.fill();}
    frame++;bx+=(tx-bx)*.18;
    // Basket größer = leichter!
    const bw=80;
    ctx.fillStyle='#d97706';ctx.beginPath();ctx.roundRect(bx-bw/2,H-48,bw,28,8);ctx.fill();
    ctx.strokeStyle='#fbbf24';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(bx-bw/2,H-48,bw,28,8);ctx.stroke();
    ctx.font='1.4rem serif';ctx.fillText('🧺',bx-17,H-16);
    // Langsamer fallende Sterne
    if(frame%55===0)stars.push({x:rnd(20,W-20),y:-18,speed:1.5+score*.1,e:ch(['⭐','🌟','💎','✨','🏆'])});
    const gone=[];
    stars.forEach(s=>{s.y+=s.speed;ctx.shadowBlur=8;ctx.shadowColor='rgba(255,220,0,.6)';ctx.font='1.4rem serif';ctx.fillText(s.e,s.x-10,s.y+10);ctx.shadowBlur=0;if(s.y>H-56&&Math.abs(s.x-bx)<bw/2+12){gone.push(s);score++;spawnConfetti(bx,H-50,5);}else if(s.y>H+10){gone.push(s);lives--;document.getElementById('mg-lives-hud').textContent='❤️'.repeat(Math.max(0,lives))+'🖤'.repeat(Math.max(0,3-lives));if(lives<=0){clean();stopMG(`${score} Sterne gefangen!`);return;}}});
    stars=stars.filter(s=>!gone.includes(s));
    document.getElementById('mg-score-hud').textContent=`⭐ ${score}`;MG.state.score=score;MG.animId=requestAnimationFrame(tick);
  }tick();
}

// SUBWAY SURFER Style
function runSurfer(ctx,canvas){
  const W=canvas.width,H=canvas.height;
  const LANES=[W/4,W/2,W*3/4];
  let lane=1,targetLane=1,playerX=LANES[1];
  let obs=[],coins=[],frame=0,score=0,lives=3,dead=false;
  let swipeStartX=null;

  function swipeTo(dir){
    if(dir<0&&targetLane>0)targetLane--;
    else if(dir>0&&targetLane<2)targetLane++;
  }
  function onTS(e){e.preventDefault();swipeStartX=e.touches[0].clientX;}
  function onTE(e){e.preventDefault();if(swipeStartX===null)return;const dx=e.changedTouches[0].clientX-swipeStartX;if(Math.abs(dx)>30)swipeTo(dx>0?1:-1);swipeStartX=null;}
  function onKey(e){if(e.key==='ArrowLeft')swipeTo(-1);else if(e.key==='ArrowRight')swipeTo(1);}
  canvas.addEventListener('touchstart',onTS,{passive:false});
  canvas.addEventListener('touchend',onTE,{passive:false});
  document.addEventListener('keydown',onKey);
  // Left/Right tap zones
  function onTap(e){e.preventDefault();const r=canvas.getBoundingClientRect();const x=(e.touches?e.touches[0].clientX:e.clientX)-r.left;swipeTo(x<W/2?-1:1);}
  canvas.addEventListener('click',onTap);

  function clean(){canvas.removeEventListener('touchstart',onTS);canvas.removeEventListener('touchend',onTE);document.removeEventListener('keydown',onKey);canvas.removeEventListener('click',onTap);}

  // Draw road
  function drawRoad(){
    ctx.fillStyle='#374151';ctx.fillRect(0,0,W,H);
    // Sky top
    const sky=ctx.createLinearGradient(0,0,0,H*.3);sky.addColorStop(0,'#0f0c29');sky.addColorStop(1,'#374151');
    ctx.fillStyle=sky;ctx.fillRect(0,0,W,H*.3);
    // Road lines
    ctx.strokeStyle='rgba(255,255,255,.25)';ctx.lineWidth=3;ctx.setLineDash([30,20]);
    [W/4,W/2,W*3/4].forEach(x=>{ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();});
    ctx.setLineDash([]);
    // Side lines
    ctx.strokeStyle='#f59e0b';ctx.lineWidth=4;ctx.setLineDash([]);
    [W*.08,W*.92].forEach(x=>{ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();});
    // Horizon/perspective effect
    ctx.fillStyle='rgba(59,130,246,.1)';ctx.fillRect(0,0,W,H*.3);
  }

  function tick(){
    if(!MG.running){clean();return;}
    ctx.clearRect(0,0,W,H);
    drawRoad();
    frame++;

    // Smooth lane switch
    playerX+=(LANES[targetLane]-playerX)*.18;

    // Player
    const py=H-80;
    ctx.font='2rem serif';ctx.fillText('🏃',playerX-16,py);

    // Spawn obstacles (leichter: größere Lücken)
    if(frame%Math.max(70,120-score*3)===0){
      const l=rnd(0,2);
      obs.push({lane:l,y:-40,h:50,done:false});
    }
    // Spawn coins
    if(frame%45===0){
      const l=rnd(0,2);
      coins.push({lane:l,y:-20,collected:false});
    }

    // Move & draw obstacles
    const ospeed=3+score*.08;
    obs=obs.filter(o=>o.y<H+60);
    obs.forEach(o=>{
      o.y+=ospeed;
      const ox=LANES[o.lane];
      ctx.font='2rem serif';ctx.fillText('🚧',ox-16,o.y);
      // Collision
      if(!dead&&Math.abs(ox-playerX)<28&&Math.abs(o.y-py)<36){
        dead=true;lives--;
        document.getElementById('mg-lives-hud').textContent='❤️'.repeat(Math.max(0,lives))+'🖤'.repeat(Math.max(0,3-lives));
        setTimeout(()=>{dead=false;},800);
        obs=[];
        if(lives<=0){clean();stopMG(`Score: ${score}`);return;}
      }
    });

    // Move & draw coins
    coins=coins.filter(c=>c.y<H+30&&!c.collected);
    coins.forEach(c=>{
      c.y+=ospeed;
      const cx=LANES[c.lane];
      ctx.font='1.3rem serif';ctx.fillText('🪙',cx-12,c.y);
      if(!c.collected&&Math.abs(cx-playerX)<28&&Math.abs(c.y-py)<28){
        c.collected=true;score++;spawnConfetti(cx,c.y,4);
      }
    });

    if(dead){ctx.fillStyle='rgba(239,68,68,.3)';ctx.fillRect(0,0,W,H);}

    // HUD
    document.getElementById('mg-score-hud').textContent=`🪙 ${score}`;
    MG.state.score=score;

    // Score+speed info
    if(frame%120===0&&score>0)showToast(`⚡ Speed +!`,1000);

    MG.animId=requestAnimationFrame(tick);
  }
  // Tap-Hinweis
  ctx.fillStyle='rgba(255,255,255,.8)';ctx.font='bold 14px sans-serif';ctx.textAlign='center';
  ctx.fillText('← Tippe links/rechts zum Spurwechseln →',W/2,H-20);
  ctx.textAlign='left';
  tick();
}

function runFlappy(ctx,canvas){
  const W=canvas.width,H=canvas.height;
  let ry=H/2,vy=0,pipes=[],frame=0,score=0;
  function thrust(){vy=-7;} // Leichter
  function onTap(e){e.preventDefault();thrust();}
  canvas.addEventListener('click',onTap);canvas.addEventListener('touchstart',onTap,{passive:false});
  function clean(){canvas.removeEventListener('click',onTap);canvas.removeEventListener('touchstart',onTap);}
  function tick(){
    if(!MG.running){clean();return;}
    ctx.clearRect(0,0,W,H);
    const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0f0c29');g.addColorStop(.5,'#24204a');g.addColorStop(1,'#0d1b4b');
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    for(let i=0;i<30;i++){ctx.fillStyle=`rgba(255,255,200,.${Math.floor(Math.random()*3+1)})`;ctx.beginPath();ctx.arc((i*67+5)%W,(i*43+3)%H,1,0,Math.PI*2);ctx.fill();}
    frame++;vy+=0.28;ry+=vy; // Leichter: 0.28 statt 0.32
    if(ry<0||ry>H-18){clean();stopMG(`Crash! Score: ${score}`);return;}
    ctx.save();ctx.translate(70,ry);ctx.rotate(clamp(vy*.05,-.4,.4));ctx.shadowBlur=12;ctx.shadowColor='rgba(239,68,68,.7)';ctx.font='1.5rem serif';ctx.fillText('🚀',-12,10);ctx.shadowBlur=0;ctx.restore();
    // Größere Lücke = leichter
    if(frame%90===0){const gap=135,top=rnd(55,H-gap-55);pipes.push({x:W,top,bot:top+gap,done:false});}
    pipes=pipes.filter(p=>p.x>-38);
    let hit=false;
    pipes.forEach(p=>{
      p.x-=(2+score*.04); // Leichter: langsamer
      const pg=ctx.createLinearGradient(p.x-14,0,p.x+14,0);pg.addColorStop(0,'#374151');pg.addColorStop(1,'#4b5563');
      ctx.fillStyle=pg;ctx.beginPath();ctx.roundRect(p.x-14,0,28,p.top,4);ctx.fill();ctx.beginPath();ctx.roundRect(p.x-14,p.bot,28,H-p.bot,4);ctx.fill();
      ctx.fillStyle='rgba(255,255,255,.15)';ctx.fillRect(p.x-10,0,4,p.top);ctx.fillRect(p.x-10,p.bot,4,H-p.bot);
      ctx.font='1.1rem serif';ctx.fillText('☄️',p.x-10,p.top-4);ctx.fillText('☄️',p.x-10,p.bot+16);
      if(70+7>p.x-14&&70-7<p.x+14&&(ry-7<p.top||ry+7>p.bot))hit=true;
      if(!p.done&&p.x<70){p.done=true;score++;}
    });
    if(hit){clean();stopMG(`Crash! Score: ${score}`);return;}
    document.getElementById('mg-score-hud').textContent=`🚀 ${score}`;MG.state.score=score;MG.animId=requestAnimationFrame(tick);
  }tick();
}

// ═══ UI HELPERS ═══
function showScreen(id){
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  document.getElementById('screen-'+id).classList.add('active');
  document.getElementById('hd-home').style.display=['game','shop','stats','minigame'].includes(id)?'block':'none';
}
function updateHeader(){
  const u=curUser();if(!u)return;
  document.getElementById('hd-coins').textContent=u.coins;
  document.getElementById('hd-streak').textContent=u.streak;
  document.getElementById('hd-uname').textContent=`${u.avatar} ${u.name}`;
  document.getElementById('shop-coins-prev').textContent=`🪙 ${u.coins}`;
}
function showToast(msg,dur=2200){
  const t=document.getElementById('toast');t.textContent=msg;t.classList.add('show');
  setTimeout(()=>t.classList.remove('show'),dur);
}
function spawnConfetti(x,y,n){
  n=n||18;const cols=['#6c63ff','#ff6584','#22c55e','#f59e0b','#3b82f6','#f97316'];
  for(let i=0;i<n;i++){
    const el=document.createElement('div');el.className='cf';
    el.style.cssText=`left:${x-20+Math.random()*40}px;top:${y}px;background:${ch(cols)};width:${5+Math.random()*6}px;height:${5+Math.random()*6}px;animation-duration:${.65+Math.random()*.8}s;animation-delay:${Math.random()*.2}s`;
    document.body.appendChild(el);setTimeout(()=>el.remove(),2000);
  }
}
function syncDiff(v){
  S.diff=v;
  document.getElementById('diff-slider').value=v;
  document.getElementById('diff-val').textContent=`Stufe ${v} – ${DIFF_LABELS[v]}`;
  document.getElementById('dl-slider').value=v;
  document.getElementById('dl-val').textContent=v;
  document.getElementById('fb-diff-sl').value=v;
  document.getElementById('fb-diff-num').textContent=v;
  const u=curUser();if(u){u.lastDiff=v;saveUser(u);}
}
// ═══ ADAPTIVE DIFFICULTY: 2 richtig → schwerer, 2 falsch → leichter ═══
function adaptDiff(correct){
  if(correct){
    S.consCorrect++;S.consWrong=0;
    if(S.consCorrect>=2){  // ← 2 statt 3!
      syncDiff(Math.min(15,S.diff+1));
      S.consCorrect=0;
      showToast('🔥 Schwieriger!',1500);
    }
  } else {
    S.consWrong++;S.consCorrect=0;
    if(S.consWrong>=2){  // ← 2 statt 2 (war schon 2, gut!)
      syncDiff(Math.max(1,S.diff-1));
      S.consWrong=0;
      showToast('😊 Leichter!',1500);
    }
  }
}

// ═══ RANGLISTE ═══
function buildRangliste(id){
  const c=document.getElementById(id);if(!c)return;
  const users=Object.values(DB.users).sort((a,b)=>b.totalScore-a.totalScore).slice(0,8);
  const me=DB.cur;
  const medals=['🥇','🥈','🥉'];
  c.innerHTML=`<h3>🏆 Rangliste</h3>${users.length?users.map((u,i)=>`
    <div class="rl-row" style="${u.name===me?'background:#ede9fe;border-radius:8px':''}">
      <span class="rl-rank">${medals[i]||i+1}</span>
      <span style="font-size:1rem">${u.avatar}</span>
      <span class="rl-name">${u.name}${u.name===me?' 👈':''}</span>
      <span class="rl-score">⭐ ${u.totalScore} · 🪙 ${u.coins}</span>
    </div>`).join(''):'<p style="color:var(--muted);font-size:.75rem;padding:8px 0">Noch keine Einträge!</p>'}`;
}

// ═══ LOGIN ═══
function renderLogin(){
  const ul=document.getElementById('user-list');ul.innerHTML='';
  const users=Object.values(DB.users).sort((a,b)=>b.totalScore-a.totalScore);
  if(!users.length){ul.innerHTML='<p style="color:var(--muted);font-size:.75rem;text-align:center;padding:6px">Noch kein Profil – lege jetzt eines an! 👇</p>';return;}
  users.forEach(u=>{
    const btn=document.createElement('button');btn.className='u-btn';
    btn.innerHTML=`<div class="u-av">${u.avatar}</div><div><div class="u-name">${u.name}</div><div class="u-stats">⭐ ${u.totalScore} · 🪙 ${u.coins} · ${u.totalAnswered} Aufg.</div></div>`;
    btn.onclick=()=>loginUser(u.name);ul.appendChild(btn);
  });
}
function loginUser(name){
  if(!DB.users[name])DB.users[name]=defUser(name);
  DB.cur=name;saveDB();
  document.getElementById('menu-name').textContent=DB.users[name].name;
  syncDiff(DB.users[name].lastDiff||5);updateHeader();showScreen('menu');
}
document.getElementById('nu-btn').onclick=function(){
  const inp=document.getElementById('nu-inp');const name=inp.value.trim();
  if(!name){showToast('Bitte Namen eingeben! 😊');return;}
  if(!DB.users[name])DB.users[name]=defUser(name);
  inp.value='';renderLogin();loginUser(name);
};
document.getElementById('nu-inp').addEventListener('keydown',e=>{if(e.key==='Enter')document.getElementById('nu-btn').click();});

// ═══ MENU – aufklappbare Kategorien ═══
function buildCatList(){
  const container=document.getElementById('cat-list');container.innerHTML='';
  CATEGORIES.forEach(cat=>{
    const wrap=document.createElement('div');wrap.className='cat-wrap';
    // Hauptbutton
    const main=document.createElement('button');main.className='cat-main';main.dataset.id=cat.id;
    main.innerHTML=`<span class="cat-em">${cat.emoji}</span>
      <span><b class="cat-label">${cat.label}</b><span class="cat-sub-label">${cat.subs.map(s=>s.label).slice(0,2).join(' · ')}…</span></span>
      <span class="cat-arrow">▼</span>`;
    main.onclick=()=>toggleCat(cat.id,main,panel);
    // Unterpanel
    const panel=document.createElement('div');panel.className='sub-panel';panel.id=`panel-${cat.id}`;
    cat.subs.forEach(sub=>{
      const btn=document.createElement('button');btn.className='sub-btn';btn.dataset.sub=sub.id;btn.dataset.cat=cat.id;
      btn.textContent=sub.label;
      btn.onclick=()=>toggleSub(cat.id,sub.id,btn,main);
      panel.appendChild(btn);
    });
    wrap.append(main,panel);container.appendChild(wrap);
  });
}
function toggleCat(catId,mainBtn,panel){
  const isOpen=panel.classList.contains('open');
  // Close all others
  document.querySelectorAll('.sub-panel.open').forEach(p=>{p.classList.remove('open');});
  document.querySelectorAll('.cat-main.open').forEach(b=>{b.classList.remove('open');});
  if(!isOpen){panel.classList.add('open');mainBtn.classList.add('open');}
}
function toggleSub(catId,subId,btn,mainBtn){
  S.selectedSubs=[{catId,subId}];
  document.querySelectorAll('.sub-btn').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  S.diff=4;
  S.cur=0;S.correctCount=0;S.streak=0;S.bestStreak=0;S.coinsRound=0;S.consCorrect=0;S.consWrong=0;S.answered=false;
  showScreen('game');
  renderQuestion();
}


document.getElementById('diff-slider').addEventListener('input',function(){syncDiff(+this.value);});
document.getElementById('dl-slider').addEventListener('input',function(){syncDiff(+this.value);});
document.getElementById('fb-diff-sl').addEventListener('input',function(){syncDiff(+this.value);});

document.getElementById('start-btn').onclick=function(){
  S.cur=0;S.correctCount=0;S.streak=0;S.bestStreak=0;S.coinsRound=0;S.consCorrect=0;S.consWrong=0;S.answered=false;
  showScreen('game');renderQuestion();
};
document.getElementById('hd-home').onclick=function(){if(MG.running)stopMG();showScreen('menu');};

// ═══ GAME ═══
let currentQ=null;
function renderQuestion(){
  currentQ=generateNextQuestion();
  if(!currentQ){showResult();return;}
  S.answered=false;
  document.getElementById('prog-fill').style.width=(S.cur/TOTAL_Q*100)+'%';
  document.getElementById('q-num').textContent=S.cur+1;
  document.getElementById('q-tot').textContent=TOTAL_Q;
  document.getElementById('q-cor').textContent=S.correctCount;
  document.getElementById('diff-btns').style.display='none';

  const cat=CATEGORIES.find(c=>c.id===currentQ.topic)||CATEGORIES[0];
  const chip=document.getElementById('q-chip');
  chip.textContent=`${cat.emoji} ${cat.label}`;chip.style.background=cat.color+'22';chip.style.color=cat.color;

  const vis=document.getElementById('q-visual');
  if(currentQ.visual){vis.innerHTML=currentQ.visual;vis.style.display='flex';}
  else{vis.innerHTML='';vis.style.display='none';}

  document.getElementById('q-text').innerHTML=currentQ.q.replace(/\n/g,'<br>');
  document.getElementById('q-hint').textContent=currentQ.hint?`💡 ${currentQ.hint}`:'';

  const card=document.getElementById('q-card');card.style.animation='none';void card.offsetWidth;card.style.animation='';
  renderAnswer(currentQ);
}

function renderAnswer(q){
  const area=document.getElementById('ans-area');area.innerHTML='';

  if(q.type==='written-add'||q.type==='written-sub'){
    // Das visual enthält bereits das Eingabe-HTML, also nochmal neu rendern
    const w=q.writtenObj;
    document.getElementById('q-visual').innerHTML=w.html;
    document.getElementById('q-visual').style.display='flex';
    // Confirm-Button
    const confirmBtn=document.createElement('button');confirmBtn.className='sub-btn';confirmBtn.style='margin-top:8px';confirmBtn.textContent='✓ Prüfen';
    area.appendChild(confirmBtn);
    // Setup inputs
    setupWrittenInputs(w,()=>{});
    confirmBtn.addEventListener('click',()=>{
      if(S.answered)return;
      S.answered=true;
      const correct=checkWrittenInputs(w);
      confirmBtn.disabled=true;
      handleResult(correct,confirmBtn,q);
    });
    return;
  }

  if(q.type==='mc'||q.type==='mc-text'){
    const grid=document.createElement('div');grid.className='mc-grid';
    (q.options||[]).forEach(opt=>{
      const btn=document.createElement('button');btn.className='mc-btn';
      btn.textContent=String(opt)+(q.unit||'');
      btn.addEventListener('click',()=>checkMC(btn,opt,q));grid.appendChild(btn);
    });
    area.appendChild(grid);
  } else {
    const row=document.createElement('div');row.className='inp-row';
    const inp=document.createElement('input');inp.type='text';inp.id='ans-inp';inp.className='ans-inp';inp.placeholder='?';inp.inputMode='numeric';inp.autocomplete='off';
    inp.addEventListener('keydown',e=>{if(e.key==='Enter')submitInput(q);});
    const sub=document.createElement('button');sub.className='sub-btn';sub.textContent='✓';sub.addEventListener('click',()=>submitInput(q));
    row.append(inp,sub);area.appendChild(row);
    const np=document.createElement('div');np.className='numpad';
    [7,8,9,4,5,6,1,2,3].forEach(n=>{const b=document.createElement('button');b.className='np-btn';b.textContent=n;b.addEventListener('click',()=>{inp.value=(inp.value||'')+n;});np.appendChild(b);});
    const b0=document.createElement('button');b0.className='np-btn';b0.textContent='0';b0.addEventListener('click',()=>{inp.value=(inp.value||'')+'0';});
    const bd=document.createElement('button');bd.className='np-btn np-del';bd.textContent='⌫';bd.addEventListener('click',()=>{inp.value=inp.value.slice(0,-1);});
    const bok=document.createElement('button');bok.className='np-btn np-ok';bok.textContent='✓ OK';bok.addEventListener('click',()=>submitInput(q));
    np.append(b0,bd,bok);area.appendChild(np);
    setTimeout(()=>inp.focus(),80);
  }
}

function checkMC(btn,chosen,q){
  if(S.answered)return;S.answered=true;
  const correct=String(q.a)===String(chosen)||(typeof q.a==='number'&&Number(chosen)===q.a);
  btn.classList.add(correct?'correct':'wrong');
  if(!correct)document.querySelectorAll('.mc-btn').forEach(b=>{if(String(b.textContent.replace(q.unit||'','').trim())===String(q.a))b.classList.add('correct');});
  document.querySelectorAll('.mc-btn').forEach(b=>b.disabled=true);
  handleResult(correct,btn,q);
}
function submitInput(q){
  if(S.answered)return;
  const inp=document.getElementById('ans-inp');if(!inp)return;
  const raw=inp.value.trim();const val=parseFloat(raw.replace(',','.'));
  if(raw===''||isNaN(val)){inp.classList.add('wrong');setTimeout(()=>inp.classList.remove('wrong'),380);return;}
  S.answered=true;
  const correct=Math.abs(val-q.a)<0.05;
  inp.classList.add(correct?'correct':'wrong');inp.disabled=true;
  const sub=document.querySelector('.sub-btn');if(sub)sub.disabled=true;
  document.querySelectorAll('.np-btn').forEach(b=>b.disabled=true);
  handleResult(correct,inp,q);
}

const CORR=['Fantastisch! 🎉','Super! ⭐','Richtig! 🌟','Klasse! 🏆','Perfekt! 💎','Ja! 🎯','Genial! 🚀','Hammer! 🔥','Wow! 😍'];
const WRONG=['Fast! Weiter üben! 💪','Nicht ganz! 😊','Übung macht Meister! 📚','Nächste Chance! 🌈'];

function handleResult(correct,el,q){
  const u=curUser();if(!u)return;
  adaptDiff(correct); // ← LIVE während der 10 Fragen!
  const bonus=S.diff<=3?1:S.diff<=7?2:S.diff<=11?3:S.diff<=14?4:5;
  if(correct){
    S.correctCount++;S.streak++;if(S.streak>S.bestStreak)S.bestStreak=S.streak;
    const sb=S.streak>=5?3:S.streak>=3?1:0;const coins=bonus+sb;
    S.coinsRound+=coins;u.coins+=coins;u.totalScore+=bonus;u.totalCorrect++;
    u.streak=S.streak;if(S.streak>u.bestStreak)u.bestStreak=S.streak;
    if(!u.topicStats[q.topic])u.topicStats[q.topic]={c:0,w:0};u.topicStats[q.topic].c++;
  } else {
    S.streak=0;u.streak=0;
    if(!u.topicStats[q.topic])u.topicStats[q.topic]={c:0,w:0};u.topicStats[q.topic].w++;
  }
  u.totalAnswered++;saveUser(u);updateHeader();
  if(correct){const rect=el.getBoundingClientRect();spawnConfetti(rect.left+rect.width/2,rect.top,14);}
  setTimeout(()=>showFeedback(correct,q,bonus),270);
  setTimeout(()=>document.getElementById('diff-btns').style.display='flex',300);
}

function showFeedback(correct,q,coins){
  document.getElementById('fb-ic').textContent=correct?ch(['🎉','⭐','🏆','🌟','🎯','💎']):ch(['😊','💪','🌈','📚']);
  document.getElementById('fb-title').textContent=correct?ch(CORR):ch(WRONG);
  document.getElementById('fb-msg').textContent=correct?(S.streak>=5?`🔥 ${S.streak}er-Streak!`:`Stufe ${S.diff} – ${DIFF_LABELS[S.diff]}`):'Beim nächsten Mal!';
  document.getElementById('fb-ca').textContent=correct?'':`✏️ Richtige Antwort: ${q.a}${q.unit||''}`;
  const fc=document.getElementById('fb-coins');
  if(correct){fc.textContent=`+${coins} 🪙`;fc.style.display='inline-flex';}else{fc.style.display='none';}
  document.getElementById('fb-ov').classList.add('show');
}
document.getElementById('fb-next').addEventListener('click',()=>{
  document.getElementById('fb-ov').classList.remove('show');
  S.cur++;if(S.cur>=TOTAL_Q)showResult();else renderQuestion();
});
document.getElementById('btn-easier').onclick=()=>{syncDiff(Math.max(1,S.diff-1));S.consCorrect=0;S.consWrong=0;showToast('😊 Einfacher!',1500);};
document.getElementById('btn-harder').onclick=()=>{syncDiff(Math.min(15,S.diff+1));S.consCorrect=0;S.consWrong=0;showToast('🔥 Schwieriger!',1500);};

// ═══ RESULT ═══
function showResult(){
  const pct=S.correctCount/TOTAL_Q;
  let emoji,title,sub;
  if(pct===1){emoji='🏆';title='Perfekt! Alles richtig!';sub='Du bist ein echter MatheStar! 🌟';}
  else if(pct>=.8){emoji='🌟';title='Fantastisch!';sub='Fast alles richtig!';}
  else if(pct>=.6){emoji='😊';title='Gut gemacht!';sub='Du wirst immer besser!';}
  else if(pct>=.4){emoji='💪';title='Weiter üben!';sub='Du schaffst das!';}
  else{emoji='📚';title='Üben macht Meister!';sub='Schau nochmal ins Buch!';}
  document.getElementById('re-em').textContent=emoji;
  document.getElementById('re-title').textContent=title;
  document.getElementById('re-sub').textContent=sub;
  document.getElementById('re-stars').textContent=pct===1?'⭐⭐⭐':pct>=.6?'⭐⭐':'⭐';
  document.getElementById('rs-c').textContent=S.correctCount;
  document.getElementById('rs-t').textContent=TOTAL_Q;
  document.getElementById('rs-s').textContent=S.bestStreak;
  document.getElementById('rs-co').textContent=S.coinsRound;
  showScreen('result');
  if(pct>=.6)for(let i=0;i<4;i++)setTimeout(()=>spawnConfetti(window.innerWidth/2+(Math.random()-.5)*200,70+Math.random()*100,16),i*180);
}
document.getElementById('btn-again').onclick=()=>{S.cur=0;S.correctCount=0;S.streak=0;S.bestStreak=0;S.coinsRound=0;S.consCorrect=0;S.consWrong=0;showScreen('game');renderQuestion();};
document.getElementById('btn-menu-res').onclick=()=>showScreen('menu');
document.getElementById('btn-shop-res').onclick=()=>{buildShop();showScreen('shop');};

// ═══ SHOP ═══
function buildShop(){
  const u=curUser();if(!u)return;
  document.getElementById('shop-coins-disp').textContent=u.coins;
  const grid=document.getElementById('shop-grid');grid.innerHTML='';
  SHOP_ITEMS.forEach(item=>{
    const owned=u.ownedGames.includes(item.id);
    const canBuy=!owned&&u.coins>=item.cost;
    const div=document.createElement('div');
    div.className='shop-item'+(owned?' owned':item.cost>=12?' featured':'');
    div.innerHTML=`${owned?'<div class="owned-badge">✓</div>':''}
      <span class="si-icon">${item.name.split(' ')[0]}</span>
      <div class="si-name">${item.name.slice(3)}</div>
      <div class="si-desc">${item.desc}</div>
      <div class="si-cost">${owned?'✓ Gekauft':'🪙 '+item.cost+' Münzen'}</div>
      ${u.gameScores&&u.gameScores[item.gameId]?`<div style="font-size:.6rem;color:var(--muted);margin-bottom:4px">🏆 Rekord: ${u.gameScores[item.gameId]}</div>`:''}
      <button class="si-btn ${owned?'play':canBuy?'buy':'lock'}">${owned?'▶ Spielen':canBuy?'🛒 Kaufen':'🔒 '+item.cost+' 🪙'}</button>`;
    div.querySelector('.si-btn').onclick=()=>{if(owned)launchGame(item.gameId);else if(canBuy)buyGame(item);else showToast(`Noch ${item.cost-u.coins} 🪙 fehlen!`);};
    grid.appendChild(div);
  });
  buildRangliste('shop-rl');
}
function buyGame(item){
  const u=curUser();if(!u)return;
  u.coins-=item.cost;u.ownedGames.push(item.id);saveUser(u);updateHeader();
  showToast(`🎮 ${item.name} freigeschaltet!`);spawnConfetti(window.innerWidth/2,200,28);buildShop();
}
function launchGame(gameId){
  showScreen('minigame');
  const info=SHOP_ITEMS.find(x=>x.gameId===gameId);
  document.getElementById('mg-title').textContent=info?info.name:'Mini-Spiel';
  document.getElementById('mg-desc').textContent=info?info.desc:'';
  document.getElementById('mg-play-btn').textContent='▶ Spielen';
  document.getElementById('mg-ov').style.display='flex';
  const u=curUser();const bd=document.getElementById('mg-best');
  if(u&&u.gameScores&&u.gameScores[gameId]){bd.style.display='block';bd.textContent=`🏆 Dein Rekord: ${u.gameScores[gameId]}`;}
  else bd.style.display='none';
  document.getElementById('mg-play-btn').onclick=()=>startMG(gameId);
  document.getElementById('mg-back-btn').onclick=()=>{stopMG();showScreen('shop');buildShop();};
}
document.getElementById('shop-btn').onclick=()=>{buildShop();showScreen('shop');};
document.getElementById('shop-back').onclick=()=>showScreen('menu');

// ═══ STATS ═══
function buildStats(){
  const u=curUser();if(!u)return;
  document.getElementById('stats-ttl').textContent=`📊 ${u.avatar} ${u.name}`;
  const bc=document.getElementById('bar-chart');bc.innerHTML='';
  const tC={zahlen:'#6c63ff',addition:'#22c55e',subtraktion:'#ef4444',malrechnen:'#f59e0b',division:'#3b82f6',geometrie:'#8b5cf6',groessen:'#ec4899',sachaufgaben:'#14b8a6',muster:'#f97316'};
  let hasData=false;
  CATEGORIES.forEach(cat=>{
    const st=u.topicStats[cat.id]||{c:0,w:0};const tot=st.c+st.w;if(!tot)return;
    hasData=true;const pct=Math.round(st.c/tot*100);
    const row=document.createElement('div');row.className='bc-row';
    row.innerHTML=`<span class="bc-lbl">${cat.emoji} ${cat.label.split(' ')[0]}</span>
      <div class="bc-bar-wrap"><div class="bc-bar" style="background:${tC[cat.id]||'#6c63ff'}" data-pct="${pct}"></div></div>
      <span class="bc-pct">${pct}%</span>`;bc.appendChild(row);
  });
  if(!hasData)bc.innerHTML='<p style="color:var(--muted);font-size:.74rem;text-align:center;padding:8px">Noch keine Daten – löse erst Aufgaben! 😊</p>';
  requestAnimationFrame(()=>document.querySelectorAll('.bc-bar[data-pct]').forEach(b=>b.style.width=b.dataset.pct+'%'));
  const correct=u.totalCorrect,wrong=u.totalAnswered-u.totalCorrect,tot=correct+wrong||1;
  const canvas=document.getElementById('donut-canvas');const ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,100,100);
  let start=-Math.PI/2;
  [{v:correct,col:'#22c55e'},{v:wrong,col:'#ef4444'}].forEach(sl=>{
    if(!sl.v)return;const ang=(sl.v/tot)*2*Math.PI;
    ctx.beginPath();ctx.moveTo(50,50);ctx.arc(50,50,42,start,start+ang);ctx.closePath();
    ctx.fillStyle=sl.col;ctx.fill();start+=ang;
  });
  ctx.beginPath();ctx.arc(50,50,24,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();
  ctx.fillStyle='#1e293b';ctx.font='bold 10px sans-serif';ctx.textAlign='center';ctx.fillText(`${Math.round(correct/tot*100)}%`,50,54);
  document.getElementById('donut-leg').innerHTML=`
    <div class="dl-item"><div class="dl-dot" style="background:#22c55e"></div>Richtig: ${correct}</div>
    <div class="dl-item"><div class="dl-dot" style="background:#ef4444"></div>Falsch: ${wrong}</div>
    <div class="dl-item"><div class="dl-dot" style="background:#f59e0b"></div>Best-Streak: ${u.bestStreak}</div>
    <div class="dl-item"><div class="dl-dot" style="background:#6c63ff"></div>Münzen: ${u.coins}</div>`;
  buildRangliste('stats-rl');
}
document.getElementById('stats-btn').onclick=()=>{buildStats();showScreen('stats');};
document.getElementById('stats-back').onclick=()=>showScreen('menu');

// ═══ PARTICLES ═══
function createParticles(){
  const c=document.getElementById('particles');
  const cols=['#6c63ff','#ff6584','#22c55e','#f59e0b','#3b82f6'];
  for(let i=0;i<14;i++){
    const el=document.createElement('div');el.className='ptcl';
    const sz=14+Math.random()*46;
    el.style.cssText=`width:${sz}px;height:${sz}px;left:${Math.random()*100}%;background:${ch(cols)};animation-duration:${10+Math.random()*14}s;animation-delay:-${Math.random()*14}s`;
    c.appendChild(el);
  }
}

// ═══ INIT ═══
createParticles();
buildCatList();
renderLogin();
if(DB.cur&&DB.users[DB.cur])loginUser(DB.cur);