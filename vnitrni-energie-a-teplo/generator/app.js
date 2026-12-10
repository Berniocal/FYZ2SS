/* Thermal exercise UI. Model files own the scenarios and equations; the engine owns algebra. */
(function(){
'use strict';
const E=window.HeatEngine,$=id=>document.getElementById(id);
const mechanical=window.HeatMechanical,withoutShares=window.HeatMechanicalWithoutShares,cal=window.HeatCal,cond=window.HeatConduct;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const inline=s=>'\\('+esc(s)+'\\)', eq=s=>'<div class="equation">\\['+esc(s)+'\\]</div>';
const note=s=>'<p>'+s+'</p>';
const cap=s=>s[0].toLocaleUpperCase('cs-CZ')+s.slice(1);
const parse=s=>{const t=String(s).trim().replace(/\s/gu,'').replace('−','-').replace(',','.');return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(t)?Number(t):NaN;};
const niceList=a=>a.length===1?a[0]:a.slice(0,-1).join(', ')+' a '+a.at(-1);
const S=new Map(),unitCycle={energy:0,cal:0,cond:0};let tab='energy',family='mix',calVessel=false,shares=false,m=withoutShares[0],solStyle='steps',mixIndex=0,rt=null;
const energyModel=()=>{const options=shares?mechanical:withoutShares;return family==='mix'?options[mixIndex]:options.find(x=>x.id===family);};
const subs=['#energie','#kalorimetrie','#vodivost'],tabs=['energy','cal','cond'];
const meta=k=>m.quantities[k], symbol=k=>meta(k).tex, caption=k=>inline(symbol(k))+' <span class="pick-name">'+esc(meta(k).name)+'</span>';
function displayUnit(k){
 const {unit,storyUnit}=meta(k);
 if(storyUnit==='%')return '%';
 if(get(m).unitIndex%2===1){
  if(unit==='m/s')return 'km/h';
  if(unit==='J/(kg·K)')return 'kJ/(kg·K)';
 }
 return unit;
}
const resultUnit=k=>meta(k).answerUnit??meta(k).unit;
const toUnit=(x,u)=>x/E.scale(u), fromUnit=(x,u)=>x*E.scale(u);
const show=(x,u,t=false)=>E.f(x,t)+(u?(t?'\\;'+E.utex(u):' '+u):'');
const signed=(a,b)=>E.close(a,b)?'=':'\\doteq ';
const fInput=x=>String(Number(x.toPrecision(12))).replace('.',',');
function math(el){
 const j=window.MathJax;if(!j?.startup?.promise)return;
 j.startup.promise.then(()=>{if(el.isConnected&&j.typesetPromise)return j.typesetPromise([el]);}).catch(()=>{});
}
function insert(el,text){
 window.MathJax?.typesetClear?.([el]);el.innerHTML=text;math(el);
}
const modelKey=model=>model.id+(model.shares===false?':bez-podilu':'');
function get(m){
 const k=modelKey(m);
 if(!S.has(k))S.set(k,{auto:true,known:[...m.sets[0]],sampleIndex:0,setIndex:0,unitIndex:unitCycle[tab],sample:m.sample(0),overrides:{}});
 return S.get(k);
}
function knownNow(){
 const s=get(m);return Object.fromEntries(s.known.map(k=>[k,k in s.overrides?fromUnit(parse(s.overrides[k]),displayUnit(k)):E.schoolGiven(m,k,s.sample)]));
}
function fresh(initial=false){
 const s=get(m);
 if(!initial){s.sampleIndex++;s.unitIndex=unitCycle[tab];s.sample=m.sample(s.sampleIndex);s.overrides={};if(s.auto){s.setIndex=(s.setIndex+1+Math.floor(Math.random()*Math.max(1,m.sets.length-1)))%m.sets.length;s.known=[...m.sets[s.setIndex]];}}
 if(!initial){$('solution').open=false;$('answer-details').open=false;}
 draw();
}
function use(k){
 const state=get(m),known=state.known.filter(x=>x!==k),adding=!state.known.includes(k);
 if(adding)known.push(k);
 for(const x of [...known])if((!adding||x!==k)&&E.plans(m,known.filter(i=>i!==x))[x])known.splice(known.indexOf(x),1);
 state.known=known;state.auto=false;draw();
 requestAnimationFrame(()=>$('var-'+k)?.focus({preventScroll:true}));
}
const shownQuantity=k=>!m.hiddenQuantities?.includes(k);
function picks(){
 const s=get(m),inverse=E.plans(m,s.known);
 const p=Object.keys(m.quantities).filter(k=>shownQuantity(k)&&!(k in (m.constants??{}))).map(k=>{
  const is=s.known.includes(k),plan=inverse[k];
  return '<label data-computed="'+Boolean(plan)+'"><input id="var-'+k+'" type="checkbox" '+(is?'checked':'')+(plan?' disabled aria-description="Veličinu lze dopočítat"':'')+'><span>'+caption(k)+(plan?' <span class="relation-count">('+plan.cost+')</span>':'')+'</span></label>';
 }).join('');
 insert($('pick'),p);
 Object.keys(m.quantities).forEach(k=>$('var-'+k)?.addEventListener('change',()=>use(k)));
 $('auto').checked=s.auto;
 return inverse;
}
function fields(){
 const s=get(m);
 insert($('known-values'),s.known.map(k=>{
  const u=displayUnit(k),a=k in s.overrides?s.overrides[k]:fInput(toUnit(E.schoolGiven(m,k,s.sample),u));
  return '<div class="value"><label for="known-'+k+'">'+caption(k)+'</label><input id="known-'+k+'" type="text" inputmode="decimal" value="'+esc(a)+'"><span class="unit">'+esc(u)+'</span></div>';
 }).join('')||'<p class="muted small">Nejdřív vyberte známé veličiny.</p>');
 s.known.forEach(k=>$('known-'+k).addEventListener('input',e=>{s.overrides[k]=e.target.value;problem(E.plans(m,s.known));}));
}
function equations(){
 const constants=Object.entries(m.constants??{}).map(([k,v])=>inline(symbol(k)+'='+show(v,meta(k).unit,true))).join(', ');
 const chip=(title,formula,wide=false)=>'<div class="formula-chip'+(wide?' formula-wide':'')+'"><strong>'+esc(title)+'</strong>'+eq(formula)+'</div>';
 const list=m.balanceIntro?(m.shares?window.HeatMechanicalOverview:window.HeatMechanicalOverviewWithoutShares).map(args=>chip(...args)):m.equations.filter(e=>e.display!==false).map(e=>{
  const first=e.steps?.[0],math=first?first:{left:e.left,right:e.right};
  return chip(e.title,E.tex(math.left,symbol)+'='+E.tex(math.right,symbol));
 });
 insert($('formula-list'),list.join(''));
 const theory=tab==='cond'?'Ustálené vedení homogenní vrstvou. τ je čas, ΔT je rozdíl teplot povrchů.':tab==='cal'?'Teplo přechází z teplejšího tělesa na chladnější. Změna o 1 K odpovídá změně o 1 °C.':(shares?'Vzniklé teplo se rozdělí mezi těleso a okolí.':'V tomto modelu celý úbytek mechanické energie ohřívá těleso.')+' Změna o 1 K odpovídá změně o 1 °C.';
 insert($('model-note'),'<p class="note">'+esc(theory)+(constants?' Počítejte s '+constants+'.':'')+'</p>');
}
function question(targets){
 if(targets.length===1&&meta(targets[0]).question)return meta(targets[0]).question;
 if(targets.length===1&&targets[0]==='t')return 'Jaká bude výsledná teplota po ustálení?';
 if(targets.length===1&&targets[0]==='Q'&&tab==='cond')return 'Kolik tepla projde sledovanou částí vrstvy?';
 return 'Určete '+niceList(targets.map(k=>esc(meta(k).ask??meta(k).name.toLocaleLowerCase('cs-CZ')).replace(/^hmotnost /,'hmotnost ').replace(/^výsledná teplota/,'výslednou teplotu').replace(/^počáteční teplota/,'počáteční teplotu').replace(/^změna teploty/,'změnu teploty').replace(/^počáteční polohová energie/,'počáteční polohovou energii').replace(/^kinetická energie/,'kinetickou energii').replace(/^energie přijatá /,'energii přijatou ').replace(/^energie ztracená /,'energii ztracenou ').replace(/^měrná tepelná kapacita/,'měrnou tepelnou kapacitu').replace(/^tepelná kapacita/,'tepelnou kapacitu').replace(/^celková tepelná kapacita/,'celkovou tepelnou kapacitu').replace(/^doba /,'dobu ').replace(/^plocha /,'plochu ').replace(/^tloušťka /,'tloušťku ').replace(/^výška /,'výšku ')))+'.';
}
function targets(inverse){
 const s=get(m),keys=Object.keys(inverse).filter(shownQuantity), preferred=(m.targets??[]).filter(k=>inverse[k]), wanted=m.targets?.[s.setIndex];
 if(!keys.length)return [];
 if(s.auto)return [wanted&&inverse[wanted]?wanted:preferred[0]??keys[0]];
 return [...new Set([...preferred,...keys])].slice(0,3);
}
function invalid(text){
 $('problem-note').textContent=text;$('answer-box').hidden=true;$('solution').hidden=true;rt=null;
}
function problem(inverse){
 const s=get(m),given=knownNow();
 $('feedback').textContent='';$('feedback').className='';
 if(Object.entries(given).some(([k,v])=>{
  const bad=!Number.isFinite(v);$('known-'+k)?.setAttribute('aria-invalid',String(bad));return bad;
 })){insert($('problem'),'<p>Výpočet použije hodnoty z levého panelu.</p>');invalid('Doplňte platné číselné hodnoty.');return;}
 const wants=targets(inverse),available={...given,...m.constants};
 const paragraph=m.story([...s.known,...Object.keys(m.constants??{})],k=>show(toUnit(available[k],displayUnit(k)),displayUnit(k)),s.sample.scene);
 insert($('problem'),'<p class="task-text">'+esc(paragraph)+(wants.length?' '+question(wants):'')+'</p>');
 if(!wants.length){invalid('Z vybraných veličin zatím nelze žádnou další určit.');return;}
 const solved=Object.fromEntries(wants.map(k=>[k,E.solve(m,given,inverse[k])]));
 const error=Object.values(solved).find(o=>o.error)?.error;
 if(error){invalid(error);return;}
 rt={given,wants,inverse,solved};$('problem-note').textContent='';$('answer-box').hidden=false;$('solution').hidden=false;
 insert($('answer-fields'),wants.map(k=>'<div class="answer-row"><label for="answer-'+k+'">'+caption(k)+'</label><input id="answer-'+k+'" type="text" inputmode="decimal" autocomplete="off"><span class="unit">'+esc(resultUnit(k))+'</span></div>').join(''));
 if($('solution').open)solution();
}
const line=(l,r)=>eq(E.tex(l,symbol)+'='+E.tex(r,symbol));
function methods(e,verbose){
 let html='';
 if(verbose&&e.e.steps?.length){
  for(const s of e.e.steps)html+=note(esc(s.note))+line(s.left,s.right);
 }else html+=line(e.e.left,e.e.right);
 if(verbose){
  for(const s of e.steps){
   html+=note(esc(s.note)+(s.factor!==undefined?' '+inline(E.tex(E.flat(s.factor),symbol))+'.':''));
   html+=line(s.left,E.flat(s.right));
  }
 }
 return html;
}
function conversions(used,given,seen){
 let html='';
 for(const k of [...new Set(used)]){
  if(!(k in given)||seen.has(k)||displayUnit(k)===meta(k).unit)continue;
  const u=displayUnit(k),v=given[k];seen.add(k);
  html+=note('Pro dosazení zapíšeme '+inline(symbol(k))+' v základním tvaru.')+
   eq(symbol(k)+'='+show(toUnit(v,u),u,true)+'='+(u==='km/h'?'\\frac{'+show(toUnit(v,u),'',true)+'}{3{,}6}\\;'+E.utex(meta(k).unit):show(toUnit(v,u),'',true)+'\\cdot '+show(E.scale(u),meta(k).unit,true))+'='+show(v,meta(k).unit,true));
 }
 return html;
}
function substituted(x,values,k,known){
 const mapper=v=>{const amount=values[v],rounded=v in known||v in (m.constants??{})?amount:E.rounded(amount,true);return show(rounded,meta(v).unit,true);};
 mapper.units=true;
 // Reused intermediate precision is visible; raw solved numbers are used for the final value.
 const approximate=E.refs(x).some(v=>!(v in known)&&!(v in (m.constants??{}))&&!E.close(values[v],E.rounded(values[v],true)));
 return eq(symbol(k)+(approximate?'\\doteq ':'=')+E.tex(x,mapper));
}
function result(x,k,mid=false){
 const u=mid?meta(k).unit:resultUnit(k),after=toUnit(x,u),rounded=E.rounded(after,mid);
 if(!mid&&u!==meta(k).unit){
  return eq(symbol(k)+signed(after,rounded)+show(rounded,u,true));
 }
 return eq(symbol(k)+signed(after,rounded)+show(rounded,u,true));
}
function solution(){
 if(!rt)return;
 const verbose=$('show-algebra').checked,seen=new Set(),done=new Set(),{wants,given,inverse,solved}=rt;
 const html=wants.map(k=>{
  const pl=inverse[k], vals=solved[k].values;
  if(solStyle==='one'){
   let explanation='';
   if(verbose)for(const e of pl.path)explanation+='<div class="step"><strong>'+esc(e.e.title)+'</strong>'+methods(e,true)+(e.steps.length||e.e.steps?.length?'':line(e.k,E.flat(e.expr)))+'</div>';
   const x=E.combine(pl,k,verbose?(e,partial)=>{
    if(e.k!==k)explanation+=note('Do vzorce dosadíme vztah pro '+inline(symbol(e.k))+'.')+line(k,E.flat(partial));
   }:null), math=E.flat(x);
   return '<h3 class="solution-title">'+esc(cap(meta(k).name))+'</h3>'+explanation+'<div class="step">'+note('Jeden vztah ze zadaných veličin a konstant.')+line(k,math)+conversions(E.refs(math),given,seen)+substituted(math,vals,k,given)+result(vals[k],k)+'</div>';
  }
  let out='<h3 class="solution-title">'+esc(cap(meta(k).name))+'</h3>';
  for(const e of pl.path){
   if(done.has(e.k)&&e.k!==k)continue;done.add(e.k);
   const math=E.flat(e.expr);
   out+='<div class="step"><strong>'+esc(e.e.title)+'</strong>'+methods(e,verbose)
    +(e.k===e.e.left&&E.eq(e.e.right,math)&&(!verbose||!e.e.steps?.length)?'':line(e.k,math))
    +conversions(e.uses,given,seen)+substituted(math,vals,e.k,given)+result(vals[e.k],e.k,e.k!==k)+'</div>';
  }
  return out;
 }).join('');
 const intro=m.balanceIntro;
 const usesBalance=m.balanceIntro&&wants.some(k=>inverse[k].path.some(step=>step.e.right===intro.energyTerms||step.e.balance));
 const preface=usesBalance?'<div class="step"><strong>Obecná bilance mechanické energie</strong>'+eq(intro.equation)+note('Roznásobíme minus před závorkou.')+eq(intro.distributed)+(intro.zeroFormula?note(esc(intro.reason))+eq(intro.zeroFormula):'')+'</div>':'';
 insert($('solution-content'),preface+html+'<p class="note">Při výpočtu používáme plnou přesnost. Rovnítko s tečkou označuje zaokrouhlení.</p>');
}
function draw(){
 const inverse=picks();fields();equations();problem(inverse);
 document.querySelectorAll('[data-tab]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.tab===tab)));
 $('family-wrap').hidden=tab!=='energy';$('share-wrap').hidden=tab!=='energy';$('shares').checked=shares;$('vessel-wrap').hidden=tab!=='cal';$('vessel').checked=calVessel;$('family').value=family;
 $('current-family').textContent=tab==='energy'&&family==='mix'?'Právě teď: '+m.title:'';
}
function switchTab(next,hash=true){
 if(!tabs.includes(next))next='energy';
 tab=next;
 m=tab==='energy'?energyModel():tab==='cal'?cal[Number(calVessel)]:cond;
 $('solution').open=false;$('answer-details').open=false;
 if(hash){const h=subs[tabs.indexOf(next)];history.replaceState(null,'',h);}
 fresh(true);
}
$('family').innerHTML='<option value="mix">Střídat typy úloh</option>'+mechanical.map(a=>'<option value="'+a.id+'">'+esc(a.title)+'</option>').join('');
$('family').onchange=e=>{family=e.target.value;switchTab('energy',false);};
$('shares').onchange=e=>{shares=e.target.checked;switchTab('energy',false);};
$('vessel').onchange=e=>{calVessel=e.target.checked;switchTab('cal',false);};
$('generate').onclick=()=>{
 unitCycle[tab]++;
 if(tab==='energy'&&family==='mix'){
  mixIndex=(mixIndex+1)%mechanical.length;m=energyModel();
  $('solution').open=false;$('answer-details').open=false;
  if(!S.has(modelKey(m)))fresh(true);else fresh(false);
 }else fresh(false);
};
$('auto').onchange=e=>{const s=get(m);s.auto=e.target.checked;if(s.auto){s.known=[...m.sets[s.setIndex]];s.overrides={};}draw();};
document.querySelectorAll('[data-tab]').forEach(e=>e.onclick=()=>switchTab(e.dataset.tab));
window.addEventListener('hashchange',()=>switchTab(tabs[subs.indexOf(location.hash)],false));
$('solution').addEventListener('toggle',()=>{if($('solution').open)solution();});
$('show-algebra').onchange=solution;
function setSol(style){
 solStyle=style;$('by-quantity').setAttribute('aria-pressed',String(style==='steps'));$('one-formula').setAttribute('aria-pressed',String(style==='one'));solution();
}
$('by-quantity').onclick=()=>setSol('steps');$('one-formula').onclick=()=>setSol('one');
$('check').onclick=()=>{
 if(!rt)return;
 let passed=0,empty=0;const box=$('feedback');
 for(const k of rt.wants){
  const field=$('answer-'+k),val=parse(field.value),x=toUnit(rt.solved[k].values[k],resultUnit(k));
  if(!Number.isFinite(val))empty++;
  const shown=E.rounded(x);
  const ok=Number.isFinite(val)&&(E.close(val,shown)||Math.abs(val-x)<=.0005*Math.max(Math.abs(x),.0000001));
  field.setAttribute('aria-invalid',String(!ok));if(ok)passed++;
 }
 const correct=passed===rt.wants.length;box.className=correct?'success':'error';
 box.textContent=correct?'Správně.':empty?'Doplňte všechny výsledky jako čísla.':passed?('Správně '+passed+' z '+rt.wants.length+' výsledků. Zkontrolujte označená pole.'):'Zatím to nesedí. Zkontrolujte výpočet a jednotku u políčka.';
};
switchTab(tabs[subs.indexOf(location.hash)],false);
})();
