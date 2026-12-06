const assert=require('node:assert/strict');
const G=require('./engine.js');
const flags={speed:true,pressure:true,start:true};
let ran=0,combos=0;
const e=(f,g,values)=>{const a=Object.keys(values);return G.calculate(f,g,a.map(key=>({key,si:values[key]})),G.infer(f,a,g))[g];};
const f=id=>G.modes.flatMap(m=>m.families).find(f=>f.id===id);
const close=(a,b,tol=1e-10)=>assert.ok(Math.abs(a-b)<=Math.max(Math.abs(a),Math.abs(b),1e-300)*tol,[a,b].join(' / '));
for(const m of G.modes) for(const recipe of m.families) for(const t of recipe.goals){
 assert.equal(G.available(recipe,t,{}),!recipe.flag);
 assert.equal(G.available(recipe,t,flags),true);
 const cs=G.choices(recipe,t);assert.ok(cs.length,recipe.id+' '+t);
 for(const known of cs){
  const steps=G.infer(recipe,known,t);
  assert.ok(steps?.length,recipe.id+' '+t+' '+known);
  for(const id of recipe.require??[])assert.ok(steps.some(q=>q.id===id),recipe.id+' '+t+' '+id);
  if(steps.length>1)combos++;
  for(let n=0;n<45;n++){
   const s=G.scene(recipe,m);
   const inputs=known.map(k=>G.display(k,s.values[k],s.variant));
   const computed=G.calculate(recipe,t,inputs,steps);
   const tree=Object.fromEntries(steps.map(r=>[r.out,r]));
   const kinds=steps.map(r=>r.id);
   assert.ok(Number.isFinite(computed[t]),[recipe.id,t,kinds]);
   close(computed[t],s.values[t],0.0015);
   assert.ok(G.tex(G.simplifyMonomial(G.expand(tree[t].expr,tree))));
   ++ran;
  }
 }
}
close(e(f('isot'),'p2',{p1:100000,V1:.024,V2:.016}),150000);
close(e(f('isob'),'V2',{V1:.02,T1:300,T2:360}),.024);
close(e(f('isoc'),'p2',{p1:100000,T1:300,T2:360}),120000);
close(e(f('adiaP'),'p2',{p1:100000,V1:.02,V2:.01,kap:1.4}),100000*2**1.4);
close(e(f('adiaT'),'T2',{T1:300,V1:.02,V2:.01,kap:1.4}),300*2**.4);
close(e(f('rho'),'p',{rho:1.2,v:500}),100000);
close(e(f('mol'),'p',{n:.5,T:300,V:.012}),.5*300*G.constants.R/.012);
close(e(f('carnot'),'ec',{Th:600,Tc:300}),.5);
close(e(f('work'),'W',{p:100000,dv:.002}),200);
close(e(f('eta'),'eta',{Q1:800,Q2:600}),.25);
assert.equal(G.solve(f('eta'),['Q1','Q2'],'eta').length,1);
assert.deepEqual(G.modes[2].cards,['mol','particles','mass']);
assert.deepEqual(G.modes[4].cards,['work','carnot','etaFromHeat']);
assert.ok(!G.rules.area&&!G.rules.gasRho&&!G.V.dp);
assert.equal(G.classroomInput('rho',.15773,0).x,.15);
assert.equal(G.classroomInput('v',512.37,0).x,510);
assert.equal(G.classroomInput('v',1223.37,0).x,1225);
assert.equal(G.classroomInput('V',.004126,1).x,.00425);
assert.equal(G.classroomInput('T',300,0).si,300.15);
assert.equal(G.inputNumber('1,25e-3'),.00125);assert.ok(isNaN(G.inputNumber('')));
assert.throws(()=>e(f('carnot'),'ec',{Th:300,Tc:600}));
assert.throws(()=>e(f('heat'),'W',{Q1:100,Q2:200}));
assert.throws(()=>e(f('thermal'),'v',{m0:0,T:300}));
assert.deepEqual(G.modes[0].cards,['speed','mass0']);
assert.equal(G.V.M[0],'M_m');
assert.equal(G.rules.thermal.law,G.rules.speed.law);
assert.equal(G.rules.energy.law,G.rules.speed.law);
assert.ok(!G.rules.speedM&&!G.rules.speedRatio&&!G.rules.speedRatioDirect);
const kinetic={r:['speed','mass0','thermal','energy']};
assert.deepEqual(G.solve(kinetic,['T','M'],'v').map(r=>r.id),['mass0','speed']);
assert.deepEqual(G.solve(kinetic,['T','M'],'E').map(r=>r.id),['thermal']);
assert.equal(G.solve(kinetic,['T'],'v'),null);
close(e(kinetic,'v',{T:300,M:.028}),Math.sqrt(3*G.constants.k*300/(.028/G.constants.NA)));

console.log(ran+' checks, '+combos+' multi-relation input combinations');
