(function(){
'use strict';
const G=window.Gas,M=G.modes,V=G.V,S=String.raw,$=id=>document.getElementById(id);
const state=M.map(()=>({flags:{},condition:'isot',keys:[],auto:true,autoGoal:false,preview:null,lastGoal:null}));
let tab=Math.max(0,M.findIndex(m=>location.hash==='#'+m.id)),current=null,mode='steps';
const inline=t=>S`\(${t}\)`,block=t=>S`<div class="equation">\[${t}\]</div>`,num=G.num;
const fmt=(x,u='')=>G.numberTex(x)+(u?S`\,${G.unit(u)}`:'');
const escape=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
let queued=false;
function math(){
 if(queued)return;
 queued=true;
 requestAnimationFrame(async()=>{queued=false;const mj=window.MathJax;if(mj?.typesetPromise){try{await mj.typesetPromise();}catch(e){console.warn(e);}}});
}
window.addEventListener('load',math);
const conditions=[['isot','Izotermický'],['isob','Izobarický'],['isoc','Izochorický'],['adia','Adiabatický'],['general','Obecný']];
const tileOrder=[
 ['T','v','m0','M','E'],
 ['p','rho','v','Nv','m0','N','V','m','T','M'],
 ['p','V','T','n','N','m','M','rho','v','m0'],
 ['p1','p2','V1','V2','T1','T2','kap','n'],
 ['W','p','dv','Q1','Q2','eta','Th','Tc','ec']
];
function model(keys,preview){
 const s=state[tab];let r=[],id=preview||'';
 if(tab===0)r=['speed','mass0','thermal','energy'];
 if(tab===1)r=['pRho','pMicro','density','concentration','microDensity',...(s.flags.speed?['speed','mass0']:[])];
 if(tab===2)r=['mol','particles','mass','amount','count','density',...(s.flags.pressure?['pRho','pMicro','concentration','microDensity']:[]),...(s.flags.speed?['speed','mass0']:[])];
 if(tab===3){
  id=s.condition==='adia'?'adiaP':s.condition;
  r=s.condition==='adia'?['adiaP','adiaT','general']:[id];
  if(s.flags.start)r.push('start',...(s.condition==='isot'?['startIsotherm']:s.condition==='isob'?['startIsobar']:s.condition==='isoc'?['startIsochor']:[]));
 }
 if(tab===4){
  r=['work','heat','eta','etaFromHeat','carnot'];
  id=keys.some(k=>k==='p'||k==='dv')||id==='work'?'work':'heat';
 }
 return {id,r,compare:false};
}
function tiles(){
 const s=state[tab];
 const f=model(s.keys,s.preview);
 const vars=new Set(G.variables(f));
 return [...tileOrder[tab].filter(k=>vars.has(k)),...[...vars].filter(k=>!tileOrder[tab].includes(k))];
}
function routeData(f,keys){
 const goals=[],steps=[],done=new Set();
 for(const k of tiles()){
  if(keys.includes(k))continue;
  const path=G.solve(f,keys,k);
  if(!path?.length)continue;
  goals.push(k);
  path.forEach(r=>{if(!done.has(r.out)){done.add(r.out);steps.push(r);}});
 }
 return {goals,steps};
}
function populate(){
 const m=M[tab],s=state[tab];
 $('tabs').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===tab)));
 $('conditions').hidden=tab!==3;
 $('processes').replaceChildren(...(tab===3?conditions.map(([id,label])=>{
  const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.process=id;b.setAttribute('aria-pressed',String(s.condition===id));
  b.onclick=()=>{s.condition=id;s.preview=null;const allowed=tiles();s.keys=s.keys.filter(k=>allowed.includes(k));s.keys=minimal(s.keys);populate();generate();};return b;
 }):[]));
 $('additions').replaceChildren(...(m.flags??[]).map(([id,label])=>{
  const l=document.createElement('label'),c=document.createElement('input');l.className='auto-option';c.type='checkbox';c.checked=Boolean(s.flags[id]);c.dataset.flag=id;
  l.append(c,document.createTextNode(label));c.onchange=()=>{
   s.flags[id]=c.checked;s.preview=null;
   const allowed=tiles();s.keys=s.keys.filter(k=>allowed.includes(k));s.keys=minimal(s.keys);populate();generate();
  };return l;
 }));
 let cards=new Set(m.cards);
 if(tab===3)cards=new Set([...(s.condition==='adia'?['adiaP','adiaT','general']:[s.condition]),...(s.flags.start?['start']:[])]);
 else for(const f of m.families)if(f.flag&&G.available(f,null,s.flags))f.r.forEach(id=>cards.add(id));
 if(tab===2&&s.flags.pressure)cards.add('pMicro');
 if(tab===2&&s.flags.speed)cards.add('speed');
 const seenLaws=new Set();
 $('formula-list').innerHTML=[...cards].map(id=>{
  const law=G.rules[id].law;if(seenLaws.has(law))return '';seenLaws.add(law);
  return '<div'+(id==='etaFromHeat'?' class="formula-wide"':'')+'>'+block(law)+'</div>';
 }).join('');
 $('model-note').textContent=m.note;$('auto').checked=s.auto;$('auto-goal').checked=s.autoGoal;math();
}
function minimal(keys,keep){
 const s=state[tab],out=[...keys];
 for(const k of keys){
  const others=out.filter(x=>x!==k);
  if(k!==keep&&G.solve(model(others,s.preview),others,k)?.length)out.splice(out.indexOf(k),1);
 }
 return out;
}
function renderKnown(focus){
 const s=state[tab],f=model(s.keys,s.preview);
 const chosen=new Set(s.keys);
 $('pick').replaceChildren(...tiles().map(k=>{
  const label=document.createElement('label'),input=document.createElement('input'),body=document.createElement('span');
  const selected=chosen.has(k),path=selected?null:G.solve(f,s.keys,k);
  const count=path?.length??0;
  label.dataset.computed=String(count>0);label.title=count?'Počet vztahů potřebných k dopočítání: '+count:V[k][1];
  input.type='checkbox';input.id='var-'+k;input.dataset.key=k;input.checked=selected;input.disabled=Boolean(count);
  if(count)input.setAttribute('aria-description','Veličinu lze dopočítat, počet vztahů: '+count);
  const symbol=document.createElement('span');symbol.className='symbol';symbol.textContent=inline(V[k][0]);
  const name=document.createElement('span');name.className='pick-name';name.textContent=' '+V[k][1];
  body.append(symbol,name);
  if(count){const badge=document.createElement('span');badge.className='relation-count';badge.textContent='('+count+')';body.append(badge);}
  label.append(input,body);
  input.onchange=()=>{
   s.auto=false;s.preview=null;$('auto').checked=false;
   s.keys=input.checked?minimal([...s.keys,k],k):s.keys.filter(x=>x!==k);
   generate(k,false);
  };
  return label;
 }));
 renderInputs();
 if(focus){const b=$('var-'+focus);if(b&&!b.disabled)b.focus({preventScroll:true});}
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
const structures={
 rychlost:['V tlakové nádobě sledujeme pohyb molekul plynu.','Plyn v kovové baňce se ustálil na teplotě vodní lázně.','Na cvičné aparatuře zjišťujeme, jak rychle se pohybují částice plynu v uzavřené nádobě.','Zkoumáme plyn v zásobníku u laboratorní vývěvy.'],
 tlak:['Při zkoušce těsnosti sledujeme tlak plynu v ocelové nádobě.','Čidlo je připojené k uzavřenému zásobníku na zkušební stolici.','Na demonstračním zařízení zkoumáme, jak tlak plynu souvisí s pohybem molekul.','V dílně zkoumáme plyn v tlakové nádobě.'],
 rovnice:['Na zkušební stolici je uzavřený ocelový válec s plynem.','Servisní technik zjišťuje stav plynu v zásobníku.','V demonstrační sestavě je plyn uzavřený v nádobě s tlakovým čidlem.','Laborant má k dispozici uzavřenou nádobu se vzorkem plynu.']
};
const choiceText={
 isot:['Plyn v uzavřené stříkačce mění objem tak pomalu, že si udržuje stejnou teplotu.','V nádobě s pohyblivým pístem drží vodní lázeň teplotu plynu stálou.'],
 isob:['Plyn v uzavřeném válci s volným zatíženým pístem mění teplotu při stálém tlaku.','Válcem s lehce pohyblivým zatíženým pístem necháme plyn ohřát nebo ochladit při stálém tlaku.'],
 isoc:['Uzavřený plyn v pevné nádobě mění teplotu; objem nádoby se nemění.','V tuhé baňce s tlakovým čidlem sledujeme změnu stavu uzavřeného plynu.'],
 adia:['V tepelně izolovaném válci měníme objem plynu plynulým pohybem pístu. Děj považujeme za vratný adiabatický.','V modelu pístové komory prochází uzavřený plyn vratnou adiabatickou změnou bez výměny tepla s okolím.'],
 general:['Plyn zůstává uzavřený ve válci s pohyblivým pístem. Současně se mění jeho tlak, objem i teplota.','Při pokusu měníme stav stejného množství plynu uzavřeného ve válci.']};
const clauses={
 T:x=>'plyn má teplotu '+x,p:x=>'jeho absolutní tlak je '+x,V:x=>'nádoba má objem '+x,m:x=>'hmotnost plynu je '+x,m0:x=>'jedna částice má hmotnost '+x,M:x=>'molární hmotnost plynu je '+x,
 rho:x=>'hustota plynu je '+x,v:x=>'střední kvadratická rychlost částic je '+x,E:x=>'střední kinetická energie jedné částice je '+x,n:x=>'látkové množství plynu je '+x,N:x=>'ve vzorku je '+x+' částic',Nv:x=>'počet částic připadající na jednotku objemu je '+x,
 p1:x=>'na začátku je absolutní tlak '+x,p2:x=>'na konci je absolutní tlak '+x,V1:x=>'počáteční objem je '+x,V2:x=>'konečný objem je '+x,T1:x=>'počáteční teplota je '+x,T2:x=>'konečná teplota je '+x,kap:x=>'Poissonova konstanta je '+x,
 W:x=>'plyn vykoná práci '+x,dv:x=>'objem se zvětší o '+x,Q1:x=>'stroj přijme teplo '+x,Q2:x=>'stroj odevzdá chladiči teplo '+x,eta:x=>'skutečná účinnost je '+x,ec:x=>'Carnotova účinnost je '+x,Th:x=>'ohřívač má teplotu '+x,Tc:x=>'chladič má teplotu '+x
};
const asks={T:'Jakou teplotu má plyn?',v:'Jaká je střední kvadratická rychlost částic?',p:'Jaký je absolutní tlak plynu?',N:'Kolik částic je ve vzorku?',E:'Jak velká je střední kinetická energie částice?',n:'Jaké je látkové množství plynu?',W:'Jakou práci plyn vykoná?',eta:'Jaká je skutečná účinnost?',ec:'Jaká je Carnotova účinnost?'};
const proper=s=>s[0].toLocaleUpperCase('cs')+s.slice(1);
function story(c){
 const {f,sc,inputs,goals}=c,kind=M[tab].id;
 const goal=goals[0];
 let intro;
 if(kind==='deje'){
  const item=choiceText[(/adia/i.test(f.id)?'adia':/isob/i.test(f.id)?'isob':/isoc/i.test(f.id)?'isoc':f.id)]??choiceText.general;
  intro=item[sc.variant%2];
 }else if(kind==='stroje'){
  intro=f.id==='work'?'Plyn ve školním válci se při stálém tlaku rozpíná a zvedá zatížený píst.':['U modelového tepelného stroje sledujeme jeden celý pracovní cyklus.','Při vyhodnocení školního modelu tepelného stroje počítáme s hodnotami za jeden cyklus.'][sc.variant%2];
 }else{
  const [nom,gen]=names[sc.gas];
  const masses=inputs.filter(o=>o.key==='M'||o.key==='m0');
  const specific=masses.length>0&&masses.every(o=>same(o.si,G.classroomInput(o.key,sc.values[o.key],sc.variant).si))&&!['M','m0'].includes(goal);
  intro=specific?['Ve školní laboratoři je v nádobě '+nom+'.','Při měření zkoumáme vzorek '+gen+'.','Pro školní pokus máme v nádobě '+nom+'.','V uzavřené laboratorní nádobě sledujeme vlastnosti '+gen+'.'][sc.variant]:structures[kind][sc.variant];
 }
 const sentences=[];
 for(let i=0;i<inputs.length;i+=2){
  const seg=inputs.slice(i,i+2).map(o=>clauses[o.key](inline(fmt(num(o.x,'exact'),o.unit))));
  sentences.push(proper(seg.join(' a '))+'.');
 }
 const accusative=k=>({v:'střední kvadratickou rychlost',E:'střední kinetickou energii',eta:'skutečnou účinnost',ec:'Carnotovu účinnost',W:'práci vykonanou plynem'})[k]??V[k][1].replace(/teplota$/, 'teplotu').replace(/konstanta$/, 'konstantu').replace(/^hustota plynu$/, 'hustotu plynu');
 const items=goals.map(accusative);
 const q=goals.length===1?(asks[goal]??('Urči '+items[0]+'.')):'Urči '+items.slice(0,-1).join(', ')+' a '+items.at(-1)+'.';
 return intro+' '+sentences.join(' ')+' '+q;
}
function setNote(t=''){ $('problem-note').textContent=t;}
function clear(t){
 current=null;$('problem').innerHTML='';$('solution').hidden=$('answer-box').hidden=true;$('apply').disabled=true;setNote(t);
}
function renderTask(){
 const c=current;if(!c)return;
 $('problem').innerHTML='<p class="task-text">'+story(c)+'</p>';
 $('answer-rows').replaceChildren(...c.goals.map(k=>{
  const row=document.createElement('div');row.className='answer-row';
  const l=document.createElement('label'),i=document.createElement('input'),u=document.createElement('span');
  i.id='answer-'+k;i.inputMode='decimal';i.type='text';l.htmlFor=i.id;l.textContent=proper(G.V[k][1]);u.className='unit';u.textContent=G.V[k][2];
  row.append(l,i,u);return row;
 }));
 $('feedback').textContent='';
 $('solution').hidden=$('answer-box').hidden=false;
 $('solution').open=$('answer-box').open=false;
 renderSolution();math();
}
function autoSeed(baseOnly=false){
 const s=state[tab];
 let families=M[tab].families.filter(f=>G.available(f,null,s.flags));
 if(tab===3)families=families.filter(f=>s.condition==='adia'?/adia/i.test(f.id):f.id===s.condition||f.id==='startIsob'&&s.condition==='isob'||f.id==='startIsoch'&&s.condition==='isoc');
 let mixed=families.filter(f=>f.flag),base=families.filter(f=>!f.flag);
 let pool=baseOnly&&base.length?base:mixed.length&&base.length?(Math.random()<0.45?mixed:base):families;
 const others=pool.filter(x=>x.id!==s.preview);
 if(others.length)pool=others;
 const f=G.random(pool),goal=G.random(f.goals),chosen=G.random(G.choices(f,goal));
 s.preview=f.id;
 s.keys=minimal(chosen);
 if(f.compare)return ['eta','ec'];
 return [goal];
}
function scenario(f){
 const s=state[tab];
 const sc=G.scene(f,M[tab]),v=sc.values;
 if(tab===1&&s.keys.length===2&&s.keys.every(k=>['p','rho','v'].includes(k))){
  const [rho,speed]=G.random([[.6,500],[.75,600],[.9,600],[1.2,500],[1.25,600],[1.5,400],[.5,600],[1.6,450],[1.2,550]]);
  v.rho=rho;v.v=speed;v.p=rho*speed**2/3;
 }
 if(tab===4){
  v.W=v.p*v.dv;
  v.eta=Math.min(.3,.75*v.ec);
  v.Q1=v.W/v.eta;v.Q2=v.Q1-v.W;
 }
 if(tab===3&&s.condition==='general'&&Math.abs(v.p1-v.p2)<1){
  v.T2*=1.08;v.p2=v.p1*v.V1*v.T2/(v.T1*v.V2);
 }
 return sc;
}
function tidiness(k,y){
 const x=Math.abs(y);
 const distance=(v,unit)=>Math.abs(v/unit-Math.round(v/unit));
 if(k==='v')return distance(x,5);
 if(k==='rho')return distance(x,x<.5?.05:.1);
 if(k==='M')return distance(x*1000,.5);
 if(k==='eta'||k==='ec')return distance(x*100,1);
 if(['p','p1','p2'].includes(k))return distance(x/1000,1)/2;
 if(['T','T1','T2','Th','Tc','W','Q1','Q2'].includes(k))return distance(x,1)/2;
 if(['V','V1','V2','dv'].includes(k))return distance(x*1000,.25)/2;
 if(k==='n')return distance(x,.025)/2;
 return 0;
}
function selectGoals(possible,preferred=[]){
 const s=state[tab];
 if(!s.autoGoal||!possible.length)return possible;
 const fresh=possible.filter(k=>k!==s.lastGoal);
 const pool=fresh.length?fresh:possible;
 const target=preferred.length===1&&pool.includes(preferred[0])?preferred[0]:G.random(pool);
 s.lastGoal=target;
 return [target];
}
function generate(focus,reseed=true,baseOnly=false){
 const s=state[tab];
 const preferred=s.auto&&reseed?autoSeed(baseOnly):[];
 let f=model(s.keys,s.preview);
 let routes=routeData(f,s.keys);
 const usedKeys=targets=>new Set(targets.flatMap(k=>G.solve(f,s.keys,k).flatMap(r=>r.deps)));
 const processRules=new Set(['isot','isob','isoc','adiaP','adiaT','general']);
 const processGoals=tab===3&&s.auto&&s.autoGoal&&reseed
  ?routes.goals.filter(k=>G.solve(f,s.keys,k).some(r=>processRules.has(r.id))):[];
 const candidates=processGoals.length?processGoals:routes.goals;
 const fullyUsed=s.auto&&s.autoGoal?candidates.filter(k=>{const used=usedKeys([k]);return s.keys.every(key=>used.has(key));}):[];
 const goals=selectGoals(fullyUsed.length?fullyUsed:candidates,preferred);
 if(s.auto&&reseed&&goals.length){
  // The random question may be easier than the seed recipe anticipated.
  // Remove only unused automatically chosen givens, never a user's selection.
  const relevant=usedKeys(goals);
  s.keys=s.keys.filter(k=>relevant.has(k));
  f=model(s.keys,s.preview);
  routes=routeData(f,s.keys);
 }
 const {steps}=routes;
 if(tab===3&&s.auto&&reseed&&!baseOnly){
  const available=new Set([...s.keys,...routes.goals]);
  if(!['p','V','T'].some(k=>available.has(k+'1')&&available.has(k+'2')))return generate(focus,true,true);
 }
 if(!goals.length){
  clear(s.keys.length?'Zatím není co jednoznačně dopočítat. Vyber ještě další známou veličinu.':'Klikni na dlaždice veličin, které mají být zadané.');renderKnown(focus);return;
 }
 let best=null,score=Infinity,error='Z těchto hodnot se nepodařilo sestavit úlohu.';
 for(let i=0;i<36;i++){
  const sc=scenario(f),inputs=s.keys.map(k=>G.classroomInput(k,sc.values[k],sc.variant));
  try{
   const values=G.calculate(f,goals[0],inputs,steps);
   if('eta' in values&&'ec' in values&&values.eta>values.ec)throw new Error('Účinnost stroje překračuje Carnotovu mez.');
   if(tab===3&&['p','V','T'].every(k=>!Number.isFinite(values[k+'1'])||!Number.isFinite(values[k+'2'])||same(values[k+'1'],values[k+'2'])))continue;
   const signature=JSON.stringify(inputs.map(o=>[o.key,o.x,o.unit]));
   const points=goals.reduce((sum,k)=>sum+tidiness(k,values[k]),0)/goals.length+(signature===s.previousExample?1:0);
   if(points<score){score=points;best={f,sc,inputs,steps,values,goals,signature};}
   if(score<.025)break;
  }catch(e){error=e.message;}
 }
 if(!best){clear(error);renderKnown(focus);return;}
 current=best;s.previousExample=best.signature;
 setNote();renderKnown(focus);renderTask();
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
function isolation(r,seen){
 const l=V[r.out][0],math=G.tex,x=math(r.expr);
 const explain=(caption,equation)=>'<p>'+caption+'</p>'+block(equation);
 let html=seen.has(r.law)?'':explain('Vyjdeme ze vztahu:',r.law);
 seen.add(r.law);
 if(r.algebra){
  const direct={mass0:'m0',density:'rho',concentration:'Nv',amount:'n',eta:'eta',work:'W',microDensity:'rho',count:'N'};
  if(direct[r.id]===r.out)return html+'<p>Hledaná veličina '+inline(l)+' už je vyjádřená přímo.</p>';
  const {left,right,power,factor,normalize}=r.algebra,from=math(left),to=math(right);
  if((normalize||r.id==='mass0'||r.id==='eta')&&from+'='+to!==r.law){
   const why=r.id==='speed'?'Porovnáme obě vyjádření střední energie a rovnici vynásobíme dvěma.':
    r.id==='thermal'?'Použijeme vztah energie a teploty a obě strany vynásobíme dvěma.':
    r.id==='energy'?'Použijeme vztah energie a rychlosti a obě strany vynásobíme dvěma.':
    r.id==='pRho'||r.id==='pMicro'?'Zlomek odstraníme vynásobením obou stran třemi.':
    'Obě strany vynásobíme výrazem '+inline(({mass:'M_m',amount:'M_m',mass0:'N_A',eta:'Q_1',density:'V',concentration:'V',general:'T_1T_2',isob:'T_1T_2',isoc:'T_1T_2'})[r.id])+', aby v rovnici nezůstal zlomek.';
   html+=explain(why,from+'='+to);
  }
  const isolated=power>1?l+'^{'+power+'}':l,rightSide=power>1?math(r.expr.args[0]):x;
  if(factor!==1)html+=explain('Obě strany vydělíme výrazem '+inline(math(factor))+', aby hledaná veličina zůstala sama.',isolated+'='+rightSide);
  else if(power>1)html+=explain('Přečteme si samostatně druhou mocninu hledané veličiny.',isolated+'='+rightSide);
  else html+=explain('Hledaná veličina už je samostatně, vztah jen zapíšeme obvyklým způsobem.',l+'='+x);
  if(power>1)html+=explain('Obě strany odmocníme a vezmeme kladnou hodnotu, protože počítáme velikost.',l+'='+x);
  return html;
 }
 const eq=(description,expression)=>explain(description,expression);
 if(r.id==='heat'){
  if(r.out==='Q1')return html+eq('K oběma stranám přičteme odevzdané teplo '+inline('Q_2')+'.',l+'='+x);
  if(r.out==='Q2')return html+eq('Přičteme '+inline('Q_2')+' k oběma stranám.', 'W+Q_2=Q_1')+eq('Od obou stran odečteme práci '+inline('W')+'.',l+'='+x);
 }
 if(r.id==='etaFromHeat'||r.id==='carnot'){
  const fromHeat=r.id==='etaFromHeat',eta=fromHeat?'\\eta':'\\eta_{\\max}',numerator=fromHeat?'Q_2':'T_2',denominator=fromHeat?'Q_1':'T_1';
  if(r.out==='Q1'||r.out==='Q2'||r.out==='Th'||r.out==='Tc'){
   html+=eq('Převedeme účinnost a zlomek na opačné strany rovnice.', '1-'+eta+'=\\frac{'+numerator+'}{'+denominator+'}');
   html+=eq('Obě strany vynásobíme veličinou '+inline(denominator)+'.',denominator+'(1-'+eta+')='+numerator);
   if(r.out==='Q1'||r.out==='Th')return html+eq('Obě strany vydělíme výrazem '+inline('1-'+eta)+'.',l+'='+x);
   return html+eq('Hledanou veličinu zapíšeme na levou stranu.',l+'='+x);
  }
 }
 if(r.id==='adiaP'||r.id==='adiaT'){
  const thermal=r.id==='adiaT',base=thermal?'T':'p',exponent=thermal?'\\kappa-1':'\\kappa',first=r.out.endsWith('1')?'1':'2',other=first==='1'?'2':'1';
  const power=k=>'V_'+k+'^{'+exponent+'}';
  if(r.out[0]==='V'){
   html+=eq('Obě strany vydělíme veličinou '+inline(base+'_'+first)+', aby na jedné straně zůstala jen mocnina hledaného objemu.',power(first)+'='+power(other)+'\\cdot\\frac{'+base+'_'+other+'}{'+base+'_'+first+'}');
   return html+eq('Obě strany umocníme na převrácenou hodnotu exponentu a upravíme součin.',l+'='+x);
  }
  return html+eq('Obě strany vydělíme výrazem '+inline(power(first))+'. Obě mocniny objemu pak spojíme do poměru.',l+'='+x);
 }
 return html+eq('Pro výpočet použijeme vztah vyjádřený pro '+inline(l)+'.',l+'='+x);
}
function solutionFor(c,goal,allSteps){
 const own=allSteps??G.solve(c.f,c.inputs.map(x=>x.key),goal);
 const algebra=$('show-algebra').checked, tree={};
 let html='';
 const converted=new Set(),seenLaws=new Set(),temp=Object.fromEntries(c.inputs.map(o=>[o.key,o.si]));
 let reusedRoundedValue=false;
 function convert(k){const o=c.inputs.find(i=>i.key===k);if(!o||converted.has(k))return '';converted.add(k);return conversion(o);}
 own.forEach(r=>tree[r.out]=r);
 if(mode==='steps'){
  for(const [i,r] of own.entries()){
   const k=r.out,l=V[k][0],result=c.values[k],q=c.goals.includes(k);
   const expanded=G.tex(r.expr,temp);
   const approximate=r.deps.some(x=>x in tree&&!same(temp[x],c.values[x]));
   if(approximate)reusedRoundedValue=true;
   html+='<div class="step"><p><strong>'+ (i+1)+'. '+proper(V[k][1])+'</strong></p>';
   html+=algebra?isolation(r,seenLaws):block(l+'='+G.tex(r.expr));
   const conversions=r.deps.map(convert).join('');
   if(conversions)html+=(algebra?'<p>Převedeme potřebné jednotky před dosazením:</p>':'')+conversions;
   if(algebra)html+='<p>Dosadíme známé hodnoty a vypočteme '+inline(l)+':</p>';
   html+=block(l+(approximate?S`\doteq`:'=')+expanded)+block(l+outcome(k,result,q));
   html+='</div>';
   temp[k]=G.inputNumber(num(result,'normal'));
  }
 }else{
  const expr=G.simplifyMonomial(G.expand(tree[goal].expr,tree)),l=V[goal][0];
  html+='<div class="step"><p><strong>'+proper(V[goal][1])+'</strong></p>';
  if(algebra){
   html+=own.map(r=>isolation(r,seenLaws)).join('');
   if(own.length>1){
    const symbols=own.slice(0,-1).map(r=>inline(V[r.out][0]));
    html+='<p>Do vztahu pro '+inline(l)+' dosadíme vyjádření veličin '+symbols.join(', ')+' a výraz upravíme:</p>';
   }
  }
  if(!algebra||own.length>1)html+=block(l+'='+G.tex(expr));
  const conversions=c.inputs.map(o=>convert(o.key)).join('');
  if(conversions)html+=(algebra?'<p>Převedeme potřebné jednotky:</p>':'')+conversions;
  if(algebra)html+='<p>Do výsledného vztahu dosadíme zadané hodnoty:</p>';
  html+=block(l+'='+G.tex(expr,temp))+block(l+outcome(goal,c.values[goal],true))+'</div>';
 }
 if(reusedRoundedValue)html+='<p class="small muted">Mezivýsledky jsou pro čtení zaokrouhlené. V dalším výpočtu používáme plnou přesnost.</p>';
 return html;
}
function renderSolution(){
 if(!current)return;
 const c=current;
 const tree=new Map();
 for(const goal of c.goals)for(const r of G.solve(c.f,c.inputs.map(x=>x.key),goal))if(!tree.has(r.out))tree.set(r.out,r);
 let html=mode==='steps'?solutionFor(c,c.goals[0],[...tree.values()]):c.goals.map(goal=>solutionFor(c,goal)).join('');
 if(c.goals.includes('eta')&&c.goals.includes('ec'))html+='<p class="note">Skutečná účinnost nepřevyšuje Carnotovu mez pro dané teploty.</p>';
 $('solution-content').innerHTML=html;math();
}
$('tabs').replaceChildren(...M.map((m,i)=>{
 const b=document.createElement('button');b.type='button';b.textContent=m.label;b.dataset.tab=m.id;
 b.onclick=()=>{tab=i;history.replaceState(null,'','#'+m.id);populate();generate(null,state[tab].keys.length===0);};
 return b;
}));
$('generate').onclick=()=>generate();
$('auto').onchange=()=>{const s=state[tab];s.auto=$('auto').checked;if(s.auto)generate();};
$('auto-goal').onchange=()=>{
 state[tab].autoGoal=$('auto-goal').checked;
 if(!current)return;
 const possible=routeData(current.f,current.inputs.map(o=>o.key)).goals;
 current={...current,goals:selectGoals(possible)};
 if(!$('solution').hidden)renderTask();
};
$('apply').onclick=()=>{
 if(!current)return;
 const c=current,inputs=c.inputs.map(o=>{const x=G.inputNumber($('input-'+o.key).value);return {...o,x,si:x*o.scale+o.offset};});
 try{const values=G.calculate(c.f,c.goals[0],inputs,c.steps);
 if('eta' in values&&'ec' in values&&values.eta>values.ec)throw new Error('Účinnost stroje překračuje Carnotovu mez.');
 current={...c,inputs,values};setNote();renderTask();}
 catch(e){setNote(e.message);$('answer-box').hidden=$('solution').hidden=true;}
};
$('check').onclick=()=>{
 if(!current)return;
 const checks=current.goals.map(k=>{
  const i=$('answer-'+k),a=G.inputNumber(i.value),y=G.output(k,current.values[k]),rounded=G.inputNumber(num(y,'final'));
  const ok=Number.isFinite(a)&&Math.abs(a-y)<=Math.max(Math.abs(rounded-y)*1.01,Math.abs(y)*0.00055);
  i.setAttribute('aria-invalid',String(i.value.trim()&&!ok?true:false));
  return {typed:i.value.trim()!=='',ok};
 });
 const matched=checks.filter(x=>x.ok).length,entered=checks.filter(x=>x.typed).length;
 $('feedback').textContent=!entered?'Zadej alespoň jeden výsledek.':matched===checks.length?'Správně.':matched+' správně z '+entered+' zadaných výsledků.';
 $('feedback').className=matched===checks.length?'success':'error';
};
function changeView(m){
 mode=m;$('by-quantity').setAttribute('aria-pressed',String(m==='steps'));$('one-formula').setAttribute('aria-pressed',String(m!=='steps'));renderSolution();
}
$('by-quantity').onclick=()=>changeView('steps');$('one-formula').onclick=()=>changeView('formula');$('show-algebra').onchange=renderSolution;
populate();generate();
})();
