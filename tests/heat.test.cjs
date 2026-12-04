const assert=require('node:assert/strict');
const path='../vnitrni-energie-a-teplo/generator/';
for(const f of ['engine','mechanical','calorimetry','conduction'])require(path+f+'.js');
const E=globalThis.HeatEngine, models=[...HeatMechanical,...HeatCal,HeatConduct];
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
   const show=k=>'<'+k+'>', story=m.story([...set,...Object.keys(m.constants??{})],show,sample.scene);
   for(const k of set)assert(story.includes(show(k)),m.id+' '+k+' '+story);
   assert(!story.includes('\n'));
  }
 }
}
assert.equal(E.rounded(.072941,true),.0729);
assert.equal(E.rounded(.125),.125);
assert.equal(E.rounded(8,true),8);
const pass=models[0],cases=E.plans(pass,['m','v0','v1','p','c']);
assert.equal(cases.dT.cost,3);
assert(E.solve(pass,{m:.025,v0:20,v1:60,p:.25,c:400},cases.dT).error);
console.log(tested+' dopočtů, zpětných dosazení a odvození ověřeno.');
