const assert=require('node:assert/strict');
const path='../vnitrni-energie-a-teplo/generator/';
for(const f of ['engine','mechanical','calorimetry','conduction'])require(path+f+'.js');
const E=globalThis.HeatEngine, models=[...HeatMechanical,...HeatMechanicalWithoutShares,...HeatCal,HeatConduct];
let tested=0;
for(const m of models){
 for(let i=0;i<60;i++){
  const sample=m.sample(i),v=sample.values;
  for(const eq of m.equations){
   for(const e of [eq,...(eq.steps??[])]){
    const a=E.value(e.left,v),b=E.value(e.right,v);
    assert(Math.abs(a-b)<1e-7*Math.max(1,Math.abs(b)),m.id+' '+i+' '+eq.title+' '+a+' '+b);
   }
  }
  for(const set of m.sets){
   const given=Object.fromEntries(set.map(k=>[k,v[k]])),plans=E.plans(m,set);
   assert(Object.keys(plans).length>0,m.id+' '+set);
   for(const k of set)assert(!E.plans(m,set.filter(x=>x!==k))[k],m.id+' má nadbytečný vstup '+k);
   for(const [k,p] of Object.entries(plans)){
    const ans=E.solve(m,given,p);
    assert(!ans.error,m.id+' '+k+' '+set+' '+ans.error);
    assert(Math.abs(ans.values[k]-v[k])<1e-7*Math.max(1,Math.abs(v[k])),m.id+' '+i+' '+k);
    const raw=E.combine(p,k),flat=E.flat(raw),comp=E.value(flat,{...m.constants,...given});
    assert(Math.abs(comp-v[k])<1e-7*Math.max(1,Math.abs(v[k])),m.id+' '+i+' '+k+' '+JSON.stringify(flat));
    assert(E.refs(flat).every(x=>x in given||x in (m.constants??{})),m.id+' '+k);
    tested++;
   }
   const shownGiven=Object.fromEntries(set.map(k=>[k,E.schoolGiven(m,k,sample)]));
   for(const k of set.filter(k=>['K','°C'].includes(m.quantities[k].unit))){
    assert(E.close(shownGiven[k],Number(shownGiven[k].toFixed(Math.abs(shownGiven[k])<.01?5:2))),m.id+' příliš dlouhá zadaná teplota '+k);
    if(m.balanceIntro&&k==='dT')assert(shownGiven[k]>0&&shownGiven[k]<=v.loss/(v.m*v.c)+1e-12);
   }
   for(const [k,plan] of Object.entries(plans)){
    const solved=E.solve(m,shownGiven,plan);
    assert(!solved.error,m.id+' '+i+' '+k+' zobrazené vstupy '+JSON.stringify(shownGiven)+' '+solved.error);
    const value=E.value(E.flat(E.combine(plan,k)),{...m.constants,...shownGiven});
    assert(E.close(solved.values[k],value)||Math.abs(solved.values[k]-value)<1e-8);
   }
   const show=k=>'<'+k+'>', story=m.story([...set,...Object.keys(m.constants??{})],show,sample.scene);
   for(const k of set)assert(story.includes(show(k)),m.id+' '+k+' '+story);
   assert(!story.includes('\n'));
  }
 }
}
assert.equal(E.rounded(.072941,true),.0729);
assert.equal(E.rounded(.125),.125);
assert.equal(E.rounded(8,true),8);
assert.equal(HeatMechanical.length,12);
assert.equal(new Set(HeatMechanical.map(m=>m.title)).size,12);
const overview=globalThis.HeatMechanicalOverview.map(entry=>entry[1]);
assert.deepEqual(HeatMechanicalOverviewWithoutShares,HeatMechanicalOverview.slice(0,5));
assert(HeatMechanicalOverview[2][0].includes('Potenciální'));
assert(overview[5].includes('p_{'));
assert(overview[6].includes('v_2'));
assert(!overview.some(x=>x.startsWith('Q=Q_')||x.endsWith('=1')));
assert.equal(overview[1],'E_k=\\frac{1}{2}\\cdot m\\cdot v^{2}');
assert.equal(overview[2],'E_p=m\\cdot g\\cdot h');
assert(overview[0].includes('E_{p1}+E_{k1}-\\left(E_{k2}+E_{p2}\\right)'));
assert.match(overview[3],/h_1.*v_1.*-\\left\(.*v_2.*h_2/);

for(const m of HeatMechanical){
 const a=m.sample(0);
 assert.equal(m.active.length+m.zeros.length,4);
 const balance=m.equations.find(e=>e.left==="loss");
 assert.deepEqual(E.refs(balance.right),m.active);
 assert.equal(m.balanceIntro.equation,overview[0]);
 assert.equal(new Set(Array.from({length:10},(_,i)=>m.story([],String,m.sample(i).scene))).size,10,m.id);
 for(let i=0;i<60;i++){
  const {values:v}=m.sample(i);
  const energy=k=>v[k]??0;
  assert(v.loss>0);
  assert(E.close(v.loss,energy('K1')+energy('P1')-energy('K2')-energy('P2')));
  for(const k of m.zeros)assert(!(k in a.values)&&m.balanceIntro.zeroFormula.includes('=0'));
 }
}
for(const m of HeatMechanical){
 for(const i of [0,2]){
  const set=m.sets[i],v=m.sample(0).values,known=Object.fromEntries(set.map(k=>[k,v[k]]));
  assert(!set.includes('m')&&!m.story(set,k=>'<'+k+'>',0).includes('hmotnost'),m.id);
  const plans=E.plans(m,set);
  assert(plans.dT&&!plans.loss&&!plans.Q,m.id);
  const formula=E.flat(E.combine(plans.dT,'dT'));
  assert(!E.refs(formula).includes('m')&&E.close(E.value(formula,{...m.constants,...known}),v.dT),m.id);
  const derivation=plans.dT.path.find(s=>s.e.balance).e.steps;
  assert(derivation.some(s=>s.note.includes('vykrátí')));
 }
 assert.deepEqual(m.hiddenQuantities,['m']);
 for(const [i,set] of m.sets.entries()){
  assert(!set.includes('m')&&!m.story(set,k=>'<'+k+'>',0).includes('hmotnost'),m.id);
  assert(E.plans(m,set)[m.targets[i]],m.id+' '+i);
 }
 for(const e of m.equations.filter(e=>e.left==='K1'||e.left==='K2')){
  const tex=E.tex(e.right,k=>m.quantities[k].tex);
  assert.equal(tex,'\\frac{1}{2}\\cdot m\\cdot v_'+e.left[1]+'^{2}');
  assert.equal(E.tex(E.flat(e.right),k=>m.quantities[k].tex),tex);
 }
}
const sceneCap=(model,scene)=>HeatMechanicalWithoutShares[model].sample(scene).values.c;
assert.equal(sceneCap(0,0),1600); // rubber hockey puck
assert.equal(sceneCap(2,1),850); // clay tile
assert.equal(sceneCap(2,2),460); // steel padlock
assert.equal(sceneCap(3,1),2100); // ice
assert.equal(sceneCap(6,2),1800); // tennis ball
const kk=HeatMechanical.find(m=>m.id==='balance-K-K');
const keys=['m','v1','v2','p','c'],cases=E.plans(kk,keys);
assert.equal(cases.dT.cost,5);
assert(E.solve(kk,{m:.25,v1:4,v2:8,p:.25,c:400},cases.dT).error);
const fall=HeatMechanical.find(m=>m.id==='balance-P-K');
const dropped={h1:40,v2:20,p:.5,c:400};
assert.equal(E.solve(fall,dropped,E.plans(fall,Object.keys(dropped)).dT).values.dT,.25);
for(const m of [...HeatCal,HeatConduct])assert.equal(new Set(Array.from({length:10},(_,i)=>m.story([],String,m.sample(i).scene))).size,10,m.id);
for(const [i,m] of HeatCal.entries()){
 const cap=Object.values(m.quantities).filter(q=>q.unit==='J/K').map(q=>q.tex);
 for(const k of ['th','tc','t','dh','dc'])assert.equal(m.quantities[k].unit,'°C');
 assert.deepEqual(cap,i?['C_k']:[]);
 const law=m.equations[0],latex=x=>E.tex(x,k=>m.quantities[k].tex);
 assert.equal(latex(law.left),'m_1\\cdot c_1\\cdot \\left(t_1 - t\\right)');
 assert.equal(latex(law.right),'m_2\\cdot c_2\\cdot \\left(t - t_2\\right)'+(i?' + C_k\\cdot \\left(t - t_2\\right)':''));
 const coldSubjects=['Voda','Voda','Rostlinný olej','Olej','Voda','Olej','Chladnější voda','Voda','Chladnější olej','Voda'];
 const place=i?'v kalorimetru':'v nádobě';
 for(const [scene,subject] of coldSubjects.entries()){
  for(let mask=0;mask<16;mask++){
   const known=['mh','th','mc','tc'].filter((_,bit)=>mask&(1<<bit));
   if(i)known.push('Ck');
   const show=k=>'<'+k+'>',story=m.story(known,show,scene);
   const coldInputs=[];
   if(known.includes('mc'))coldInputs.push('hmotnost <mc>');
   if(known.includes('tc'))coldInputs.push('počáteční teplotu <tc>');
   if(coldInputs.length)assert(story.includes(subject+' '+place+' má '+coldInputs.join(' a ')+'.'),story);
   assert.equal(story.split('<mc>').length-1,Number(known.includes('mc')),story);
   assert.equal(story.split('<mh>').length-1,Number(known.includes('mh')),story);
   if(i)assert(story.includes('Kalorimetr má tepelnou kapacitu <Ck>'),story);
   else assert(!story.includes('kapacitu kalorimetru')&&!story.includes('<Ck>'),story);
   if(scene===6&&known.includes('mh'))assert(story.includes('Z konvice přilijeme teplou vodu o hmotnosti <mh>'),story);
   if(scene===8&&known.includes('mh'))assert(story.includes('Z odměrky přelijeme teplý rostlinný olej o hmotnosti <mh>'),story);
  }
 }
 const example=m.story(['mc'],()=> '0,19 kg',0);
 assert(example.includes('Voda '+place+' má hmotnost 0,19 kg.'),example);
 assert(!example.includes('tepelnou kapacitu 0,19 kg'),example);
}
for(const m of HeatMechanical)for(let scene=0;scene<10;scene++){
 assert(!/(první|druhý) údaj/i.test(m.story([],String,scene)),m.id+' '+scene);
}
assert(HeatConduct.story(['S','d','tau','dT'],k=>'<'+k+'>',0).includes('Teploty obou povrchů vrstvy se po dobu <tau> liší o <dT>.'));
for(const m of HeatMechanicalWithoutShares){
 assert.equal(m.shares,false);
 assert(!('p' in m.quantities)&&!('po' in m.quantities));
 assert(m.equations.every(e=>!['p','po'].some(k=>E.refs(e.left).includes(k)||E.refs(e.right).includes(k))));
 for(let i=0;i<60;i++){
  const v=m.sample(i).values;
  assert(!('Q' in v));
  assert(!('p' in v)&&!('po' in v));
  assert(E.close(v.dT,v.loss/(v.m*v.c)));
  for(const [j,set] of m.sets.entries()){
   assert(E.plans(m,set)[m.targets[j]]);
   assert(!set.includes('m')&&!set.includes('p')&&!set.includes('po'));
   assert(!m.story(set,k=>'<'+k+'>',0).includes('podíl'));
  }
 }
}
assert.equal(HeatMechanicalWithoutShares.length,HeatMechanical.length);
const warming=HeatMechanicalWithoutShares[0];
assert.equal(E.schoolGiven(warming,'dT',{values:{dT:0.853333333333,m:1,c:450,loss:384}}),.85);
assert.equal(E.schoolGiven(warming,'dT',{values:{dT:.096,m:1,c:400,loss:38.4}}),.09);
assert.equal(E.schoolGiven(warming,'dT',{values:{dT:.0051,m:1,c:400,loss:2.04}}),.005);
assert.equal(E.scale('km/h')*72,20);
assert.equal(E.scale('kJ/(kg·K)')*.45,450);
assert(HeatMechanicalOverviewWithoutShares.every(([label,form])=>!label.includes('Podíl')&&!form.includes('p_{')));
console.log(tested+' dopočtů, zpětných dosazení a odvození ověřeno.');
