(function(){
'use strict';
const G=window.Gas,M=G.modes,V=G.V,S=String.raw,$=id=>document.getElementById(id);
const state=M.map(m=>({family:'mix',flags:{},lastFamily:null,goal:m.families[0].goals[0],keys:[],auto:true}));
let tab=Math.max(0,M.findIndex(m=>location.hash==='#'+m.id)),current=null,mode='steps',settingFamily=null;
const inline=t=>S`\(${t}\)`,block=t=>S`<div class="equation">\[${t}\]</div>`,num=G.num;
const fmt=(x,u='')=>G.numberTex(x)+S`${u?'\\,'+G.unit(u):''}`;
const escape=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
let queued=false;
function math(){
 if(queued)return;
 queued=true;
 requestAnimationFrame(async()=>{queued=false;const mj=window.MathJax;if(mj?.typesetPromise){try{await mj.typesetPromise();}catch(e){console.warn(e);}}});
}
window.addEventListener('load',math);
function validFamilies(goal){const s=state[tab];return M[tab].families.filter(f=>G.available(f,goal,s.flags));}
function allFamilies(){const s=state[tab];return validFamilies().filter(f=>s.family==='mix'||s.family===f.id);}
function choices(f,goal){return G.choices(f,goal);}
function familyForNew(){
 const s=state[tab], eligible=allFamilies().filter(f=>f.goals.includes(s.goal));
 if(!eligible.length)return null;
 if(!s.auto){return settingFamily&&eligible.includes(settingFamily)?settingFamily:eligible[0];}
 const combined=eligible.filter(f=>f.flag);
 const simple=eligible.filter(f=>!f.flag);
 const pool=combined.length&&simple.length?(Math.random()<0.45?combined:simple):eligible;
 const novel=pool.filter(x=>x!==settingFamily);
 return G.random(novel.length?novel:pool);
}
function options(el,rows,selected){
 el.replaceChildren(...rows.map(([value,name])=>{const o=new Option(name,value);o.selected=value===selected;return o;}));
}
function populate(){
 const m=M[tab],s=state[tab], families=validFamilies();
 if(s.family!=='mix'&&!families.some(f=>f.id===s.family))s.family='mix';
 $('tabs').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===tab)));
 options($('family'),[['mix','Střídat typy úloh'],...families.map(f=>[f.id,f.label])],s.family);
 const gs=[...new Set(allFamilies().flatMap(f=>f.goals))];
 if(!gs.includes(s.goal))s.goal=gs[0];
 options($('goal'),gs.map(k=>[k,V[k][1]]),s.goal);
 $('additions').replaceChildren(...(m.flags??[]).map(([id,label])=>{
  const l=document.createElement('label'),c=document.createElement('input');l.className='auto-option';c.type='checkbox';c.checked=Boolean(s.flags[id]);c.dataset.flag=id;
  l.append(c,document.createTextNode(label));c.onchange=()=>{s.flags[id]=c.checked;settingFamily=null;s.keys=[];populate();generate();};return l;
 }));
 const cards=new Set(m.cards);for(const f of families)if(f.flag)f.r.forEach(id=>cards.add(id));
 const special=tab===0?[S`k=1{,}380\,649\cdot10^{-23}\,\mathrm{J\,K^{-1}}\qquad k=\frac{R}{N_A}`]:tab===4?[S`\eta=1-\frac{Q_2}{Q_1}`]:[];
 $('formula-list').innerHTML=[...cards].map(id=>'<div>'+block(G.rules[id].law)+'</div>').concat(special.map(x=>'<div class="formula-wide">'+block(x)+'</div>')).join('');
 $('model-note').textContent=m.note;
 $('auto').checked=s.auto;math();
}
function renderKnown(){
 const f=settingFamily,s=state[tab];if(!f)return;
 const possible=choices(f,s.goal);
 const relevant=G.variables(f).filter(k=>k!==s.goal);
 const fkeys=s.keys;
 $('pick').replaceChildren(...relevant.map(k=>{
  const l=document.createElement('label'),i=document.createElement('input');
  i.type='checkbox';i.checked=fkeys.includes(k);i.value=k;
  const derived=!i.checked&&G.solve(f,fkeys,k)!==null;
  const incompatible=!i.checked&&!possible.some(a=>a.includes(k)&&fkeys.every(x=>a.includes(x)));
  i.disabled=derived||incompatible;
  l.dataset.computed=String(i.disabled);if(i.disabled)l.title=derived?'Veličinu už lze ze zvolených známých dopočítat.':'V této kombinaci ji nelze zadat nezávisle.';
  const txt=document.createElement('span');txt.className='symbol';txt.textContent=inline(V[k][0]);
  const name=document.createElement('span');name.className='pick-name';name.textContent=V[k][1];
  l.append(i,txt,name);
  i.onchange=()=>{
   s.auto=false;$('auto').checked=false;
   s.keys=i.checked?[...s.keys,k]:s.keys.filter(x=>x!==k);
   const exact=possible.find(a=>a.length===s.keys.length&&a.every(k=>s.keys.includes(k)));
   if(exact)generate(false);
   else{renderKnown();clear('Vyber zbývající nezávislé známé veličiny.');}
  };
  return l;
 }));
 renderInputs();
 math();
}
function renderInputs(){
 const s=state[tab],os=current?.inputs??[];
 $('known-values').replaceChildren(...s.keys.map(k=>{
  const row=document.createElement('div'),l=document.createElement('label'),i=document.createElement('input'),u=document.createElement('span');
  const o=os.find(v=>v.key===k);
  row.className='value';l.htmlFor=i.id='input-'+k;l.textContent=inline(V[k][0]);i.type='text';i.inputMode='decimal';i.value=o?num(o.x,'exact'):'';u.className='unit';u.textContent=o?.unit??V[k][2];row.append(l,i,u);return row;
 }));
 $('apply').disabled=!current;
}
const names={dusík:['dusík','dusíku'],kyslík:['kyslík','kyslíku'],helium:['helium','helia'],argon:['argon','argonu'],vzduch:['vzduch','vzduchu']};
const structures=['Pracujeme s plynem ve školní laboratoři.','V laboratorní nádobě je zkoumaný vzorek plynu.','Při laboratorním měření sledujeme uzavřený vzorek plynu.','Při práci s plynem používáme školní model ideálního plynu.'];
const choiceText={
 isot:['Plyn v uzavřené stříkačce mění objem tak pomalu, že si udržuje stejnou teplotu.','V nádobě s pohyblivým pístem drží vodní lázeň teplotu plynu stálou.'],
 isob:['Plyn v uzavřeném válci s volným zatíženým pístem mění teplotu při stálém tlaku.','Válcem s lehce pohyblivým zatíženým pístem necháme plyn ohřát nebo ochladit při stálém tlaku.'],
 isoc:['Uzavřený plyn v pevné nádobě mění teplotu; objem nádoby se nemění.','V tuhé baňce s tlakovým čidlem sledujeme změnu stavu uzavřeného plynu.'],
 adia:['V tepelně izolovaném válci měníme objem plynu plynulým pohybem pístu. Děj považujeme za vratný adiabatický.','V modelu pístové komory prochází uzavřený plyn vratnou adiabatickou změnou bez výměny tepla s okolím.'],
 general:['Plyn zůstává uzavřený ve válci s pohyblivým pístem. Současně se mění jeho tlak, objem i teplota.','Při pokusu měníme stav stejného množství plynu uzavřeného ve válci.']};
const clauses={
 T:x=>'plyn má teplotu '+x,v1:x=>'počáteční střední kvadratická rychlost je '+x,v2:x=>'konečná střední kvadratická rychlost je '+x,p:x=>'jeho absolutní tlak je '+x,V:x=>'nádoba má objem '+x,m:x=>'hmotnost plynu je '+x,m0:x=>'jedna částice má hmotnost '+x,M:x=>'molární hmotnost plynu je '+x,
 rho:x=>'hustota plynu je '+x,v:x=>'střední kvadratická rychlost částic je '+x,E:x=>'střední kinetická energie jedné částice je '+x,n:x=>'látkové množství plynu je '+x,N:x=>'ve vzorku je '+x+' částic',Nv:x=>'počet částic připadající na jednotku objemu je '+x,
 p1:x=>'na začátku je absolutní tlak '+x,p2:x=>'na konci je absolutní tlak '+x,V1:x=>'počáteční objem je '+x,V2:x=>'konečný objem je '+x,T1:x=>'počáteční teplota je '+x,T2:x=>'konečná teplota je '+x,kap:x=>'Poissonova konstanta je '+x,
 W:x=>'plyn vykoná práci '+x,dv:x=>settingFamily?.graph?'rozdíl krajních objemů je '+x:'objem se zvětší o '+x,dp:x=>'rozdíl horního a dolního tlaku je '+x,Q1:x=>'stroj přijme teplo '+x,Q2:x=>'stroj odevzdá chladiči teplo '+x,eta:x=>'skutečná účinnost je '+x,ec:x=>'Carnotova účinnost je '+x,Th:x=>'ohřívač má teplotu '+x,Tc:x=>'chladič má teplotu '+x
};
const asks={T:'Jakou teplotu má plyn?',v:'Jaká je střední kvadratická rychlost částic?',p:'Jaký je absolutní tlak plynu?',N:'Kolik částic je ve vzorku?',E:'Jak velká je střední kinetická energie částice?',n:'Jaké je látkové množství plynu?',W:'Jakou práci plyn vykoná?',eta:'Jaká je skutečná účinnost?',ec:'Jaká je Carnotova účinnost?'};
const proper=s=>s[0].toLocaleUpperCase('cs')+s.slice(1);
function story(c){
 const {f,sc,inputs,goal}=c,kind=M[tab].id;
 let intro;
 if(kind==='deje'){
  const item=choiceText[(/adia/i.test(f.id)?'adia':/isob/i.test(f.id)?'isob':/isoc/i.test(f.id)?'isoc':f.id)]??choiceText.general;
  intro=item[sc.variant%2];
 }else if(kind==='stroje'){
  intro=f.graph?'Modelový tepelný stroj prochází ve směru hodinových ručiček obdélníkovým cyklem v p–V diagramu.':f.id==='work'?'Plyn ve školním válci se při stálém tlaku rozpíná a zvedá zatížený píst.':['U modelového tepelného stroje sledujeme jeden celý pracovní cyklus.','Při vyhodnocení školního modelu tepelného stroje počítáme s hodnotami za jeden cyklus.'][sc.variant%2];
 }else if(f.id==='speedRatio'){
  intro='U stejného plynu porovnáváme rychlosti částic při dvou různých teplotách.';
 }else{
  const [nom,gen]=names[sc.gas];
  const specific=inputs.some(o=>o.key==='M'||o.key==='m0')&&!['M','m0'].includes(goal);
  intro=specific?['Ve školní laboratoři je v nádobě '+nom+'.','Při měření zkoumáme vzorek '+gen+'.','Pro školní pokus máme v nádobě '+nom+'.','V uzavřené laboratorní nádobě sledujeme vlastnosti '+gen+'.'][sc.variant]:structures[sc.variant];
 }
 const sentences=[];
 for(let i=0;i<inputs.length;i+=2){
  const seg=inputs.slice(i,i+2).map(o=>clauses[o.key](inline(fmt(num(o.x,'exact'),o.unit))));
  sentences.push(proper(seg.join(' a '))+'.');
 }
 const q=f.compare?'Jaká je skutečná účinnost stroje a jaká je jeho Carnotova mez?':asks[goal]??('Urči '+V[goal][1].replace(/teplota$/, 'teplotu').replace(/konstanta$/, 'konstantu').replace(/^hustota plynu$/, 'hustotu plynu')+'.');
 return intro+' '+sentences.join(' ')+' '+q;
}
function graph(c){
 if(!c.f.graph)return '';
 return '<svg class="graph" width="370" height="185" viewBox="0 0 310 165" role="img" aria-label="Obdélníkový cyklus v souřadnicích tlak a objem; průchod po směru hodinových ručiček"><defs><marker id="arrow" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="currentColor"/></marker></defs><path d="M30 132H280M30 132V19" fill="none" stroke="currentColor" marker-end="url(#arrow)"/><text x="284" y="137" fill="currentColor">V</text><text x="17" y="25" fill="currentColor">p</text><path d="M69 106V44H236V106Z" fill="var(--soft)" stroke="var(--blue)" stroke-width="2"/><path d="M120 44H165M236 61V91M175 106H133M69 94V63" fill="none" stroke="currentColor" marker-end="url(#arrow)"/><text x="146" y="122" fill="currentColor">ΔV</text><text x="247" y="78" fill="currentColor">Δp</text></svg>';
}
function setNote(t=''){ $('problem-note').textContent=t;}
function clear(t){
 current=null;$('problem').innerHTML='';$('figure').innerHTML='';$('solution').hidden=$('answer-box').hidden=true;$('apply').disabled=true;setNote(t);
}
function renderTask(){
 const c=current;if(!c)return;
 $('problem').innerHTML='<p class="task-text">'+story(c)+'</p>';$('figure').innerHTML=graph(c);
 $('answer-unit').textContent=G.V[c.goal][2];$('answer-label').textContent=proper(G.V[c.goal][1]);$('answer').value='';$('feedback').textContent='';
 // A comparison still computes both values; the answer field checks the quantity currently selected.
 $('solution').hidden=$('answer-box').hidden=false;
 $('solution').open=$('answer-box').open=false;
 renderSolution();math();
}
function generate(newFamily=true){
 const s=state[tab];const f=newFamily?familyForNew():settingFamily;
 if(!f){clear('Pro tuto volbu není dostupný typ úlohy.');return;}
 settingFamily=f;s.lastFamily=f;
 const options=choices(f,s.goal);
 let keys=options.find(a=>a.length===s.keys.length&&a.every(k=>s.keys.includes(k)));
 if(s.auto||!keys)keys=G.random(options);
 if(!keys){clear('Zvolenou veličinu nelze v tomto typu spočítat.');return;}
 s.keys=[...keys];
 const steps=G.infer(f,keys,s.goal);
 for(let i=0;i<60;i++){
  const sc=G.scene(f,M[tab]),inputs=keys.map(k=>G.display(k,sc.values[k],sc.variant));
  try{
   const values=G.calculate(f,s.goal,inputs,steps);
   current={f,sc,inputs,steps,values,goal:s.goal};
   setNote();renderKnown();renderTask();return;
  }catch(e){if(i===59){clear(e.message);renderKnown();}}
 }
}
function conversion(o){
 if(o.unit===G.idUnit(o.key))return '';
 const l=V[o.key][0],orig=fmt(num(o.x,'exact'),o.unit),dest=fmt(num(o.si,'exact'),G.idUnit(o.key));
 if(o.offset)return block(S`${l}=${orig}+273{,}15\,\mathrm K=${dest}`.replace(S`${orig}+273{,}15\,\mathrm K`,S`(${G.numberTex(num(o.x,'exact'))}+273{,}15)\,\mathrm K`));
 if(o.unit==='%')return block(S`${l}=\frac{${G.numberTex(num(o.x,'exact'))}}{100}=${dest}`);
 const target=G.unit(G.idUnit(o.key));
 if(o.scale===.001)return block(S`${l}=${G.numberTex(num(o.x,'exact'))}\cdot 10^{-3}\,${target}=${dest}`);
 if(o.scale===1000)return block(S`${l}=${G.numberTex(num(o.x,'exact'))}\cdot 10^3\,${target}=${dest}`);
 return '';
}
function same(x,y){return Math.abs(x-y)<=Math.max(Math.abs(x),Math.abs(y),1e-300)*5e-13;}
function outcome(k,val,final){
 const y=final?G.output(k,val):val, n=num(y,final?'final':'normal'), sign=same(G.inputNumber(n),y)?'=':S`\doteq`, unit=final?G.outgoingTex(k):G.unit(G.idUnit(k));
 return sign+G.numberTex(n)+(unit?S`\,${unit}`:'');
}
function solutionFor(c,goal){
 const own=G.solve(c.f,c.inputs.map(x=>x.key),goal);
 const algebra=$('show-algebra').checked, tree={};
 let html='';
 const converted=new Set(),temp=Object.fromEntries(c.inputs.map(o=>[o.key,o.si]));
 function convert(k){const o=c.inputs.find(i=>i.key===k);if(!o||converted.has(k))return '';converted.add(k);return conversion(o);}
 own.forEach(r=>tree[r.out]=r);
 if(mode==='steps'){
  for(const [i,r] of own.entries()){
   const k=r.out,l=V[k][0],result=c.values[k],q=k===goal;
   const expanded=G.tex(r.expr,temp);
   const approximate=r.deps.some(x=>x in tree&&!same(G.inputNumber(num(temp[x],'exact')),temp[x]));
   html+='<div class="step"><p><strong>'+ (i+1)+'. '+proper(V[k][1])+'</strong></p>';
   if(algebra)html+=block(r.law);
   html+=block(l+'='+G.tex(r.expr))+r.deps.map(convert).join('')+block(l+(approximate?S`\doteq`:'=')+expanded)+block(l+outcome(k,result,q))+'</div>';
   temp[k]=result;
  }
 }else{
  const expr=G.simplifyMonomial(G.expand(tree[goal].expr,tree)),l=V[goal][0];
  html+='<div class="step"><p><strong>'+proper(V[goal][1])+'</strong></p>';
  if(algebra)html+=own.map(s=>block(s.law)+block(V[s.out][0]+'='+G.tex(s.expr))).join('');
  html+=block(l+'='+G.tex(expr))+c.inputs.map(o=>convert(o.key)).join('')+block(l+'='+G.tex(expr,temp))+block(l+outcome(goal,c.values[goal],true))+'</div>';
 }
 return html;
}
function renderSolution(){
 if(!current)return;
 let html=solutionFor(current,current.goal);
 if(current.f.compare){const other=current.goal==='eta'?'ec':'eta';html+=solutionFor(current,other)+'<p class="note">Skutečná účinnost nepřevyšuje Carnotovu mez pro dané teploty.</p>';}
 $('solution-content').innerHTML=html;math();
}
$('tabs').replaceChildren(...M.map((m,i)=>{
 const b=document.createElement('button');b.type='button';b.textContent=m.label;b.dataset.tab=m.id;
 b.onclick=()=>{tab=i;settingFamily=state[tab].lastFamily;history.replaceState(null,'','#'+m.id);populate();generate();};
 return b;
}));
$('family').onchange=()=>{const s=state[tab];s.family=$('family').value;s.keys=[];settingFamily=null;populate();generate();};
$('goal').onchange=()=>{const s=state[tab];s.goal=$('goal').value;s.keys=s.keys.filter(k=>k!==s.goal);settingFamily=null;generate();};
$('generate').onclick=()=>generate();
$('auto').onchange=()=>{state[tab].auto=$('auto').checked;if(state[tab].auto)generate();};
$('apply').onclick=()=>{
 if(!current)return;
 const c=current,inputs=c.inputs.map(o=>{const x=G.inputNumber($('input-'+o.key).value);return {...o,x,si:x*o.scale+o.offset};});
 try{current={...c,inputs,values:G.calculate(c.f,c.goal,inputs,c.steps)};setNote();renderTask();}
 catch(e){setNote(e.message);$('answer-box').hidden=$('solution').hidden=true;}
};
$('check').onclick=()=>{
 if(!current)return;
 const answer=G.inputNumber($('answer').value),y=G.output(current.goal,current.values[current.goal]), rounded=G.inputNumber(num(y,'final'));
 const tolerance=Math.max(Math.abs(rounded-y)*1.01,Math.abs(y)*0.00055);
 const ok=Number.isFinite(answer)&&Math.abs(answer-y)<=tolerance;
 $('feedback').textContent=ok?'Správně.':Number.isFinite(answer)?'Výsledek nesedí. Zkontroluj vztah, dosazení a jednotku.':'Zadej číslo, například 1,25 nebo 1,25e-3.';
 $('feedback').className=ok?'success':'error';
};
function changeView(m){
 mode=m;$('by-quantity').setAttribute('aria-pressed',String(m==='steps'));$('one-formula').setAttribute('aria-pressed',String(m!=='steps'));renderSolution();
}
$('by-quantity').onclick=()=>changeView('steps');$('one-formula').onclick=()=>changeView('formula');$('show-algebra').onchange=renderSolution;
populate();generate();
})();
