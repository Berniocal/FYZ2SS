/* Equation graph and physically consistent scenario families. Values are in SI. */
(function(root){
'use strict';
const S=String.raw,K=1.380649e-23,NA=6.02214076e23,R=K*NA;
const V={
 T:['T','termodynamická teplota','K'],v:['v_k','střední kvadratická rychlost','m/s'],m0:['m_0','hmotnost jedné částice','kg'],E:['E_0','střední kinetická energie','J'],
 p:['p','absolutní tlak','Pa'],V:['V','objem','m³'],N:['N','počet částic',''],n:['n','látkové množství','mol'],m:['m','hmotnost plynu','kg'],M:['M','molární hmotnost','g/mol'],rho:[S`\rho`,'hustota plynu','kg/m³'],Nv:['N_V','počet částic v jednotkovém objemu','m⁻³'],
 v1:['v_{k1}','počáteční střední kvadratická rychlost','m/s'],v2:['v_{k2}','konečná střední kvadratická rychlost','m/s'],p1:['p_1','počáteční absolutní tlak','Pa'],p2:['p_2','konečný absolutní tlak','Pa'],V1:['V_1','počáteční objem','m³'],V2:['V_2','konečný objem','m³'],T1:['T_1','počáteční teplota','K'],T2:['T_2','konečná teplota','K'],kap:[S`\kappa`,'Poissonova konstanta',''],
 W:['W','práce vykonaná plynem','J'],dv:[S`\Delta V`,'změna objemu','m³'],dp:[S`\Delta p`,'rozdíl tlaků','Pa'],Q1:['Q_1','přijaté teplo','J'],Q2:['Q_2','odevzdané teplo','J'],eta:[S`\eta`,'skutečná účinnost','%'],ec:[S`\eta_{\max}`,'Carnotova účinnost','%'],Th:['T_1','teplota ohřívače','K'],Tc:['T_2','teplota chladiče','K']};
const constants={k:K,R,NA,three:3,two:2,half:0.5,third:1/3,one:1};
const constTex={k:'k',R:'R',NA:'N_A',three:'3',two:'2',half:S`\frac12`,third:S`\frac13`,one:'1'};
const expr=(op,...args)=>({op,args}),mul=(...a)=>expr('*',...a), div=(a,b)=>expr('/',a,b), pow=(a,b)=>expr('^',a,b), sub=(a,b)=>expr('-',a,b), add=(a,b)=>expr('+',a,b);
const rules={};
function mono(id,law,c,L,coefs={}) {
 const all=Object.entries(L);
 rules[id]={law, routes:all.map(([k,a])=>{
  const parts=[[],[]]; const push=(x,e)=>{if(Math.abs(e)>1e-10)parts[e>0?0:1].push(Math.abs(e)===1?x:pow(x,Math.abs(e)))};
  if(c==='third')push('three',-1/a);else if(c==='half')push('two',-1/a);else if(c!==1)push(c,1/a);
  [...Object.entries(coefs),...all.filter(([j])=>j!==k)].forEach(([j,b])=>push(j,-b/a));
  // Put a common square/cube root around the whole ratio instead of around every factor.
  let E;
  if(Math.abs(a)>1 && Math.abs(a)%1===0) {
   const p=[[],[]]; const push2=(x,e)=>{if(e)p[e>0?0:1].push(Math.abs(e)===1?x:pow(x,Math.abs(e)))};
   if(c==='third')push2('three',-Math.sign(a));else if(c==='half')push2('two',-Math.sign(a));else if(c!==1)push2(c,Math.sign(a));
   [...Object.entries(coefs),...all.filter(([j])=>j!==k)].forEach(([j,b])=>push2(j,-b/Math.sign(a)));
   E=pow(fraction(p),1/Math.abs(a));
  } else E=fraction(parts);
  return {out:k,expr:E,law,id};
 })};
}
function fraction(parts){const prod=a=>a.length===1?a[0]:a.length?mul(...a):1;return parts[1].length?div(prod(parts[0]),prod(parts[1])):prod(parts[0]);}
function custom(id,law,forms){rules[id]={law,routes:Object.entries(forms).map(([out,exp])=>({out,expr:exp,law,id}))}}
mono('speed',S`\frac12m_0v_k^2=\frac32kT`,'three',{m0:1,v:2,T:-1},{k:-1});
mono('speedM',S`Mv_k^2=3RT`,'three',{M:1,v:2,T:-1},{R:-1});
mono('speedRatio',S`\frac{v_{k1}^2}{T_1}=\frac{v_{k2}^2}{T_2}`,1,{v1:2,T2:1,v2:-2,T1:-1});
mono('mass0',S`m_0=\frac{M}{N_A}`,1,{m0:1,M:-1},{NA:1});
mono('thermal',S`E_0=\frac32kT`,1.5,{E:1,T:-1},{k:-1});
mono('energy',S`E_0=\frac12m_0v_k^2`,'half',{E:1,m0:-1,v:-2});
mono('pRho',S`p=\frac13\rho v_k^2`,'third',{p:1,rho:-1,v:-2});
mono('pMicro',S`p=\frac13N_Vm_0v_k^2`,'third',{p:1,Nv:-1,m0:-1,v:-2});
mono('concentration',S`N_V=\frac{N}{V}`,1,{Nv:1,V:1,N:-1});
mono('density',S`\rho=\frac mV`,1,{rho:1,V:1,m:-1});
mono('mol',S`pV=nRT`,1,{p:1,V:1,n:-1,T:-1},{R:-1});
mono('particles',S`pV=NkT`,1,{p:1,V:1,N:-1,T:-1},{k:-1});
mono('mass',S`pV=\frac mM RT`,1,{p:1,V:1,m:-1,T:-1,M:1},{R:-1});
mono('gasRho',S`p=\frac{\rho RT}{M}`,1,{p:1,rho:-1,T:-1,M:1},{R:-1});
mono('amount',S`n=\frac{m}{M}`,1,{n:1,M:1,m:-1});
mono('count',S`N=nN_A`,1,{N:1,n:-1},{NA:-1});
mono('general',S`\frac{p_1 V_1}{T_1}=\frac{p_2 V_2}{T_2}`,1,{p1:1,V1:1,T2:1,p2:-1,V2:-1,T1:-1});
mono('isot',S`T_1=T_2\qquad p_1V_1=p_2V_2`,1,{p1:1,V1:1,p2:-1,V2:-1});
mono('isob',S`p_1=p_2\qquad \frac{V_1}{T_1}=\frac{V_2}{T_2}`,1,{V1:1,T2:1,V2:-1,T1:-1});
mono('isoc',S`V_1=V_2\qquad \frac{p_1}{T_1}=\frac{p_2}{T_2}`,1,{p1:1,T2:1,p2:-1,T1:-1});
const pair=(a,b,base)=>({
[a+'2']:mul(a+'1',pow(div('V1','V2'),base)),
[a+'1']:mul(a+'2',pow(div('V2','V1'),base)),
V2:mul('V1',pow(div(a+'1',a+'2'),div(1,base))),
V1:mul('V2',pow(div(a+'2',a+'1'),div(1,base)))});
custom('adiaP',S`p_1V_1^\kappa=p_2V_2^\kappa`,pair('p','V','kap'));
custom('adiaT',S`T_1V_1^{\kappa-1}=T_2V_2^{\kappa-1}`,pair('T','V',sub('kap',1)));
mono('start',S`p_1V_1=nRT_1`,1,{p1:1,V1:1,n:-1,T1:-1},{R:-1});
mono('speedRatioDirect',S`\frac{v_k^2}{T}=\frac{v_{k2}^2}{T_2}`,1,{v:2,T2:1,v2:-2,T:-1});
mono('microDensity',S`\rho=N_Vm_0`,1,{rho:1,Nv:-1,m0:-1});
mono('startIsotherm',S`T_2=T_1\qquad p_2V_2=nRT_1`,1,{p2:1,V2:1,n:-1,T1:-1},{R:-1});
mono('startIsobar',S`p_2=p_1\qquad p_1V_2=nRT_2`,1,{p1:1,V2:1,n:-1,T2:-1},{R:-1});
mono('startIsochor',S`V_2=V_1\qquad p_2V_1=nRT_2`,1,{p2:1,V1:1,n:-1,T2:-1},{R:-1});
mono('work',S`W=p\,\Delta V`,1,{W:1,p:-1,dv:-1});
mono('area',S`W=\Delta p\,\Delta V`,1,{W:1,dp:-1,dv:-1});
custom('heat',S`W=Q_1-Q_2`,{W:sub('Q1','Q2'),Q1:add('W','Q2'),Q2:sub('Q1','W')});
mono('eta',S`\eta=\frac W{Q_1}`,1,{eta:1,Q1:1,W:-1});
custom('carnot',S`\eta_{\max}=1-\frac{T_2}{T_1}`,{ec:sub(1,div('Tc','Th')),Th:div('Tc',sub(1,'ec')),Tc:mul('Th',sub(1,'ec'))});
const family=(id,label,r,goals,flag='',extra={})=>({id,label,r,goals,flag,...extra});
const modes=[
{id:'rychlost',label:'Střední kvadratická rychlost',cards:['speed','speedM','thermal','mass0','speedRatio'],note:'Při vyšší teplotě roste střední kvadratická rychlost jako odmocnina z teploty v kelvinech. Při stejné teplotě jsou lehčí částice rychlejší.',families:[
 family('thermal','Rychlost a teplota',['speed'],['v','T','m0']),
 family('molSpeed','Rychlost z molární hmotnosti',['speedM'],['v','T','M']),
 family('speedRatio','Porovnání rychlostí při dvou teplotách',['speedRatio'],['v2','v1','T2','T1']),
 family('energy','Střední kinetická energie',['thermal','energy'],['E','T','v']),
 family('particleSpeed','Hmotnost částice a její rychlost',['speed','mass0'],['v','T'], '',{require:['mass0']})]},
{id:'tlak',label:'Tlak plynu',cards:['pRho','pMicro','density','concentration'],note:'Tlak vzniká nárazy částic na stěny. Hustota plynu a počet částic v metru krychlovém jsou dvě různé veličiny.',flags:[['speed','Přidávat výpočet střední kvadratické rychlosti']],families:[
 family('rho','Tlak a hustota',['pRho'],['p','rho','v']),
 family('micro','Tlak a počet částic',['pMicro','concentration'],['p','Nv','N','V','v']),
 family('rhoMass','Tlak s dopočtem hustoty',['pRho','density'],['p','m','V'], '',{require:['density']}),
 family('pressureSpeed','Tlak s výpočtem rychlosti',['pRho','speedM'],['p','T','rho'],'speed',{require:['pRho','speedM']})]},
{id:'rovnice',label:'Stavová rovnice',cards:['mol','particles','mass','gasRho'],note:'Používej absolutní tlak a termodynamickou teplotu. Zadané °C se před dosazením přepočítají na K.',flags:[['pressure','Přidávat výpočet tlaku z pohybu molekul'],['speed','Přidávat výpočet střední kvadratické rychlosti']],families:[
 family('mol','Přes látkové množství',['mol'],['n','p','V','T']),
 family('particles','Přes počet částic',['particles'],['p','V','N','T']),
 family('mass','Přes hmotnost a molární hmotnost',['mass'],['p','V','m','M','T']),
 family('gasRho','Přes hustotu',['gasRho'],['p','rho','M','T']),
 family('withPressure','Stav a tlak z pohybu molekul',['mol','pRho'],['n','V','T','rho'],'pressure',{require:['mol','pRho']}),
 family('withSpeed','Stav a rychlost molekul',['mol','speedM'],['v','n','V','M','p'],'speed',{require:['mol','speedM']}),
 family('full','Stav, tlak a rychlost',['mol','pRho','speedM'],['n','V','M','rho'],'pressure speed',{require:['mol','pRho','speedM'],seeds:{n:[['rho','p','M','V']],V:[['rho','p','M','n']],M:[['rho','p','V','n']],rho:[['p','M','V','n']]}})]},
{id:'deje',label:'Děje v plynu',cards:['general','isot','isob','isoc','adiaP','adiaT'],note:'Uvažujeme stejné množství plynu. U vratné adiabaty je Q = 0 a platí Poissonovy vztahy; samotné Q = 0 k jejich použití nestačí.',flags:[['start','Přidávat výpočet výchozího stavu ze stavové rovnice']],families:[
 family('isot','Izotermický děj',['isot'],['p2','p1','V1','V2']),
 family('isob','Izobarický děj',['isob'],['V1','V2','T1','T2']),
 family('isoc','Izochorický děj',['isoc'],['p1','p2','T1','T2']),
 family('adiaP','Adiabatický děj: tlak a objem',['adiaP'],['p1','p2','V1','V2']),
 family('adiaT','Adiabatický děj: teplota a objem',['adiaT'],['T1','T2','V1','V2']),
 family('general','Obecná změna stavu',['general'],['p1','p2','V1','V2','T1','T2']),
 family('startIsob','Výchozí stav a izobarický děj',['start','isob'],['V2','T2'],'start',{require:['start','isob']}),
 family('startIsoch','Výchozí stav a izochorický děj',['start','isoc'],['p2','T2'],'start',{require:['start','isoc']}),
 family('startAdia','Výchozí stav a adiabatický děj',['start','adiaP'],['p2','V2'],'start',{require:['start','adiaP']})]},
{id:'stroje',label:'Práce plynu a tepelný stroj',cards:['work','area','heat','eta','carnot'],note:'Q₁ a Q₂ jsou kladné velikosti přijatého a odevzdaného tepla. Poměr teplot určuje ideální horní mez, ne automaticky skutečnou účinnost.',families:[
 family('work','Práce při stálém tlaku',['work'],['W','p','dv']),
 family('area','Práce z p–V diagramu',['area'],['W','dp','dv'],'',{graph:true}),
 family('heat','Energetická bilance stroje',['heat'],['W','Q1','Q2']),
 family('eta','Skutečná účinnost',['eta','heat'],['eta','W','Q1','Q2']),
 family('carnot','Carnotova účinnost',['carnot'],['ec','Th','Tc']),
 family('cycle','Práce z diagramu a účinnost',['area','eta'],['eta'],'',{require:['area','eta'],graph:true}),
 family('compare','Srovnání skutečné a Carnotovy účinnosti',['heat','eta','carnot'],['eta','ec'],'',{compare:true})]}];

function deps(e){
 if(typeof e==='string')return e in constants?[]:[e];
 if(typeof e==='number')return [];
 return [...new Set(e.args.flatMap(deps))];
}
Object.values(rules).forEach(rule=>rule.routes.forEach(r=>r.deps=deps(r.expr)));
function value(e,known){
 if(typeof e==='string')return e in constants?constants[e]:known[e];
 if(typeof e==='number')return e;
 const a=e.args.map(x=>value(x,known));
 return e.op==='*'?a.reduce((x,y)=>x*y,1):e.op==='/'?a[0]/a[1]:e.op==='^'?a[0]**a[1]:e.op==='-'?a[0]-a[1]:a[0]+a[1];
}
function routeList(f){return f.r.flatMap(id=>rules[id].routes)}
function variables(f){return [...new Set(routeList(f).flatMap(r=>[r.out,...r.deps]))]}
function solve(f,keys,target){ // breadth-first on explicitly selected knowns; all inputs are independent.
 const known=new Set(keys),path=new Map();
 for(let repeat=true;repeat;){
  repeat=false;
  for(const r of routeList(f)) if(!known.has(r.out)&&r.deps.every(x=>known.has(x))){path.set(r.out,r);known.add(r.out);repeat=true;}
 }
 const steps=[],used=new Set();
 const walk=k=>{const r=path.get(k);if(r&&!used.has(k)){used.add(k);r.deps.forEach(walk);steps.push(r);}};
 if(!known.has(target))return null;
 walk(target);
 return steps;
}
function infer(f,keys,goal){
 if(f.compare){
  const wanted=[goal,goal==='eta'?'ec':'eta'];const a=solve(f,keys,wanted[0]),b=solve(f,keys,wanted[1]);
  return a&&b?[...a,...b]:null;
 }
 return solve(f,keys,goal);
}
function available(f,goals,flags){return (!f.flag||f.flag.split(' ').every(k=>flags[k]))&&(!goals||f.goals.includes(goals));}
function choices(f,goal){
 if(f.seeds?.[goal])return f.seeds[goal];
 const vars=variables(f).filter(k=>k!==goal&&(!f.compare||!['eta','ec'].includes(k))); const out=[];
 for(let mask=1;mask<2**vars.length;mask++){
  const a=vars.filter((_,i)=>mask&(1<<i));
  if(out.some(b=>b.every(x=>a.includes(x))))continue;
  const s=infer(f,a,goal);
  if(s?.length&&(f.require??[]).every(x=>s.some(r=>r.id===x)))out.push(a);
 }
 return out;
}
const Czech=new Intl.NumberFormat('cs-CZ',{useGrouping:false,maximumFractionDigits:10});
function num(n,kind='normal'){
 if(!Number.isFinite(n))return '–';
 if(n===0)return '0';
 const abs=Math.abs(n);
 if(abs>=1e7||abs<0.0001){const [a,b]=n.toExponential(kind==='exact'?8:kind==='final'?3:4).split('e');return Czech.format(Number(a))+'e'+Number(b);}
 const digits=kind==='exact'?10:kind==='final'?(abs>=1?1:Math.max(3,2-Math.floor(Math.log10(abs)))):Math.max(5,4-Math.floor(Math.log10(abs)));
 return Czech.format(Number(n.toFixed(Math.min(digits,10))));
}
const showUnit=k=>V[k][2];
function output(k,x){return k==='eta'||k==='ec'?100*x:k==='M'?1000*x:x;}
function outgoingTex(k){return k==='M'?'\\mathrm{g\\,mol^{-1}}':k==='eta'||k==='ec'?'\\%':unitTex[showUnit(k)]||'';}
const unitTex={'m/s':S`\mathrm{m\,s^{-1}}`,'kg/m³':S`\mathrm{kg\,m^{-3}}`,'m⁻³':S`\mathrm{m^{-3}}`,'m³':S`\mathrm{m^3}`,'kg/mol':S`\mathrm{kg\,mol^{-1}}`,'°C':S`{}^\circ\mathrm C`,'%':S`\%`};
function unit(s){return unitTex[s]??(s?S`\mathrm{${s}}`:'');}
function numberTex(s){const p=String(s).split('e');return p[0].replace(',', '{,}')+(p.length>1?S`\cdot10^{${p[1]}}`:'');}
const idUnit=k=>k==='M'?'kg/mol':(k==='eta'||k==='ec'?'':showUnit(k));
const prec={'+':1,'-':1,'*':2,'/':2,'^':3};
function tex(e,known,level=0){
 if(typeof e==='number'){if(e===1.5)return S`\frac32`;return numberTex(e);}
 if(typeof e==='string'){
  if(!known)return V[e]?.[0]??constTex[e];
  if(e in constants){
   if(['three','two','one','third','half'].includes(e))return constTex[e];
   const u=e==='k'?S`\mathrm{J\,K^{-1}}`:e==='R'?S`\mathrm{J\,mol^{-1}\,K^{-1}}`:S`\mathrm{mol^{-1}}`;
   return numberTex(num(constants[e],'exact'))+S`\,${u}`;
  }
  return numberTex(num(known[e],'exact'))+(idUnit(e)?S`\,${unit(idUnit(e))}`:'');
 }
 const [a,b]=e.args, op=e.op;
 const t=(arg,p=0)=>tex(arg,known,p);
 let s;
 if(op==='/')return S`\frac{${t(a)}}{${t(b)}}`;
 if(op==='^'){
  if(typeof b==='number'&&b<1&&Number.isInteger(1/b))return b===0.5?S`\sqrt{${t(a)}}`:S`\sqrt[${1/b}]{${t(a)}}`;
  const base=(known&&typeof a==='string'&&idUnit(a))||(a&&typeof a==='object')?S`\left(${t(a)}\right)`:t(a);
  const exp=b?.op==='/'? t(b.args[0])+S`/(${t(b.args[1])})`:t(b);
  return S`${base}^{${exp}}`;
 }
 if(op==='*')s=e.args.map(x=>t(x,2)).join(S`\cdot `);
 else s=t(a,1)+(op==='-'?' - ':' + ')+t(b,op==='-'?2:1);
 return prec[op]<level?S`\left(${s}\right)`:s;
}
function expand(exp,tree){
 if(typeof exp==='string'&&tree[exp])return expand(tree[exp].expr,tree);
 if(typeof exp==='object')return expr(exp.op,...exp.args.map(x=>expand(x,tree)));
 return exp;
}
function simplifyMonomial(e){
 const factors=new Map();let fixed=1;
 function scan(x,d){
  if(typeof x==='string'){factors.set(x,(factors.get(x)||0)+d);return true;}
  if(typeof x==='number'){fixed*=x**d;return true;}
  if(x.op==='*')return x.args.every(a=>scan(a,d));
  if(x.op==='/')return scan(x.args[0],d)&&scan(x.args[1],-d);
  if(x.op==='^'&&typeof x.args[1]==='number')return scan(x.args[0],d*x.args[1]);
  return false;
 }
 if(!scan(e,1))return e;
 for(const [a,b] of [['three','third'],['two','half']]){
  const n=(factors.get(a)||0)-(factors.get(b)||0);factors.delete(a);factors.delete(b);if(n)factors.set(a,n);
 }
 const entries=[...factors].filter(([,n])=>Math.abs(n)>1e-9);
 const onlyHalf=entries.length&&entries.every(([,n])=>Math.abs(n*2-Math.round(n*2))<1e-8)&&entries.some(([,n])=>!Number.isInteger(n));
 const rootPower=onlyHalf?2:1;const sides=[[],[]];
 if(Math.abs(fixed-1)>1e-9)sides[0].push(fixed**rootPower);
 entries.forEach(([a,b])=>{const p=Math.abs(b*rootPower);sides[b>0?0:1].push(p===1?a:pow(a,p));});
 const res=fraction(sides);return onlyHalf?pow(res,0.5):res;
}
const pool=['dusík','kyslík','helium','argon','vzduch'],mass=[.028,.032,.004,.040,.029];
function random(a){return a[Math.floor(Math.random()*a.length)]}
const pick=values=>random(values);
function scene(f,mode){
 const g=pick([0,1,2,3,4]), M=mass[g],m0=M/NA,T=pick([280,288,295,300,305,320,350,375,400]),p=pick([90,96,100,105,110,120,125,140,150])*1000,volume=pick([0.002,0.003,0.004,0.005,0.006,0.012,0.02,0.024,0.032]),n=p*volume/(R*T),m=n*M,kap=g===2||g===3?5/3:1.4;
 const W=pick([120,150,180,200,225,250,280,300]),Th=pick([550,600,650,700,750,800]),Tc=pick([285,300,315,325,350]),Q1=W/pick([.2,.25,.3,.32,.35,.375,.4].filter(e=>e<1-Tc/Th-.02));
 const p1=p,V1=volume,T1=T;
 let p2=p1,V2=V1,T2=T1;
 const rat=pick([.625,.75,.8,1.2,1.25,1.5,1.6]);
 if(f.id==='general'){V2=V1*rat;T2=T1*pick([.9,1.1,1.2,1.25]);p2=p1*V1*T2/(T1*V2);}
 else if(f.id==='isot'){V2=V1*rat;p2=p1/rat;}
 else if(/isob/i.test(f.id)){V2=V1*rat;T2=T1*rat;}
 else if(/isoc/i.test(f.id)){p2=p1*rat;T2=T1*rat;}
 else {V2=V1*rat;p2=p1/rat**kap;T2=T1/rat**(kap-1);}
 const dv=pick([0.0015,0.002,0.0025,0.003,0.004]),dp=pick([50000,60000,80000,100000,120000]);
 return {gas:pool[g],variant:pick([0,1,2,3]), values:{M,m0,T,p,V:volume,n,m,N:n*NA,Nv:n*NA/volume,rho:m/volume,v:Math.sqrt(3*R*T/M),v1:Math.sqrt(3*R*T1/M),v2:Math.sqrt(3*R*T2/M),E:1.5*K*T,p1,V1,T1,p2,V2,T2,kap,Th,Tc,
  dv,dp,W:f.graph?dp*dv:f.id==='work'?p*dv:W,Q1:f.id==='cycle'?dp*dv/.25:Q1,Q2:Q1-W,eta:f.id==='cycle'?.25:W/Q1,ec:1-Tc/Th}};
}
function display(k,val,style){
 let u=showUnit(k),a=val,scale=1,offset=0;
 if(k==='M'){u='g/mol';scale=.001;}
 else if(['p','p1','p2','dp'].includes(k)&&style%3!==2){u='kPa';scale=1000;}
 else if(['V','V1','V2','dv'].includes(k)&&style%3!==1){u='l';scale=.001;}
 else if(['T','T1','T2','Th','Tc'].includes(k)&&style%3===0){u='°C';offset=273.15;}
 else if(k==='eta'||k==='ec'){u='%';scale=.01;}
 a=(val-offset)/scale;
 const significant=['m0','N','Nv','E'].includes(k)?5:k==='kap'?6:5;
 const x=Number(a.toPrecision(significant));
 return {key:k,x,unit:u,scale,offset,si:x*scale+offset};
}
function calculate(f,goal,inputs,steps){
 const k=Object.fromEntries(inputs.map(x=>[x.key,x.si]));
 for(const [a,b] of [['Q1','Q2'],['Th','Tc']]){
  if(a in k&&b in k&&k[a]<=k[b])throw new Error(V[a][1]+' musí být větší než '+V[b][1]+'.');
 }
 for(const o of inputs){
  if(!Number.isFinite(o.si)||o.si<=0||(o.key==='kap'&&o.si<=1)||(['eta','ec'].includes(o.key)&&o.si>=1))throw new Error('Zkontroluj hodnotu veličiny „'+V[o.key][1]+'“: musí být fyzikálně přípustná.');
 }
 for(const step of steps){
  const x=value(step.expr,k);
  if(!Number.isFinite(x)||x<=0||(['eta','ec'].includes(step.out)&&x>=1))throw new Error('Z těchto hodnot nevychází fyzikálně přípustný výsledek.');
  k[step.out]=x;
 }
 if(f.compare&&k.eta>k.ec+1e-9)throw new Error('Skutečná účinnost nesmí překročit Carnotovu mez.');
 return k;
}
const inputNumber=s=>{const t=String(s).trim().replace(/\s/g,'').replace(',','.');return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(t)?Number(t):NaN;};
const api={V,constants,rules,modes,variables,available,choices,solve,infer,scene,display,calculate,output,num,tex,expand,simplifyMonomial,unit,numberTex,outgoingTex,idUnit,inputNumber,random};
if(typeof module!=='undefined')module.exports=api;else root.Gas=api;
})(typeof globalThis==='undefined'?this:globalThis);
