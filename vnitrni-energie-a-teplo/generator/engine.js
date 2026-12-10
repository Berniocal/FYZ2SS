/* Expression trees, dimensional display and minimal plans. All quantities are stored in the model's declared units. */
(function(root){
'use strict';
const arr=Array.isArray,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const nary=(op,xs)=>xs.length===0?(op==='*'?1:0):xs.length===1?xs[0]:[op,...xs];
const prod=(...xs)=>nary('*',xs.flatMap(x=>arr(x)&&x[0]==='*'?x.slice(1):[x]).filter(x=>x!==1));
const add=(...xs)=>nary('+',xs.flatMap(x=>arr(x)&&x[0]==='+'?x.slice(1):[x]).filter(x=>x!==0));
function refs(x){return typeof x==='string'?[x]:arr(x)?x.slice(1).flatMap(refs):[];}
const count=(x,k)=>refs(x).filter(t=>t===k).length;
const sub=(x,k,v)=>x===k?v:arr(x)?[x[0],...x.slice(1).map(z=>sub(z,k,v))]:x;
function value(x,v){
 if(typeof x==='number')return x;
 if(typeof x==='string')return v[x];
 const [op,...src]=x, a=src.map(t=>value(t,v));
 switch(op){case 'half':return 1/2;case '+':return a.reduce((p,q)=>p+q,0);case '-':return a[0]-a[1];case '*':return a.reduce((p,q)=>p*q,1);case '/':return a[0]/a[1];case '^':return a[0]**a[1];case 'sqrt':return Math.sqrt(a[0]);default:return NaN;}
}
const factors=x=>arr(x)&&x[0]==='*'?x.slice(1):x===1?[]:[x];
function cancel(n,d){
 let a=factors(n), b=factors(d);
 a=a.filter(x=>{const i=b.findIndex(y=>eq(x,y));if(i<0)return true;b.splice(i,1);return false;});
 if(a.length>=2)a=a.filter((x,i)=>a.findIndex(y=>eq(x,y))===i).flatMap(x=>{const k=a.filter(y=>eq(x,y)).length;return [k===1?x:['^',x,k]]});
 return [prod(...a),prod(...b)];
}
function part(x){
 if(!arr(x))return [x,1];
 const [op,...a]=x, d=a.map(part);
 if(op==='*')return cancel(prod(...d.map(t=>t[0])),prod(...d.map(t=>t[1])));
 if(op==='/')return cancel(prod(d[0][0],d[1][1]),prod(d[0][1],d[1][0]));
 if(op==='+'||op==='-'){
  let [n,den]=d[0];
  for(let i=1;i<d.length;i++){
   const [m,b]=d[i];if(eq(den,b))n=op==='+'?add(n,m):['-',n,m];
   else{
    const [denRed,bRed]=cancel(den,b);
    n=op==='+'?add(prod(n,bRed),prod(m,denRed)):['-',prod(n,bRed),prod(m,denRed)];
    den=prod(den,bRed);
   }
  }
  return cancel(n,den);
 }
 // Keeping a single fraction under a square root or a power is valid, but never nest one in another.
 if(op==='sqrt'&&d[0][1]!==1)return cancel(['sqrt',d[0][0]],['sqrt',d[0][1]]);
 if(op==='^'&&a[1]===2&&arr(a[0])&&a[0][0]==='sqrt')return part(a[0][1]);
 if(op==='^'&&typeof a[1]==='number'&&d[0][1]!==1)return cancel(['^',d[0][0],a[1]],['^',d[0][1],a[1]]);
 return [[op,...a.map(flat)],1];
}
function flat(x){const [n,d]=part(x);return d===1?n:['/',n,d];}
function isolate(e,k){
 if(count(e.left,k)+count(e.right,k)!==1)return null;
 let l=e.left,r=e.right,steps=[];
 const record=(note,factor)=>steps.push({note,factor,left:l,right:r});
 if(!count(l,k)){[l,r]=[r,l];record('Prohodíme strany, aby byla hledaná veličina vlevo.');}
 for(let i=0;l!==k&&i<64;i++){
  if(!arr(l))return null;
  const [op,...args]=l,idx=args.findIndex(a=>count(a,k)),term=args[idx],other=args.filter((_,j)=>j!==idx);
  if(idx<0)return null;
  l=term;
  if(op==='+'){let f=add(...other);r=['-',r,f];record('Od obou stran odečteme',f);}
  else if(op==='-'&&idx===0){r=add(r,other[0]);record('K oběma stranám přičteme',other[0]);}
  else if(op==='-'&&idx===1){const orig=r;r=['-',other[0],r];record('Přičteme hledaný člen k oběma stranám a od obou stran odečteme',orig);}
  else if(op==='*'){let f=prod(...other);r=['/',r,f];record('Obě strany vydělíme výrazem',f);}
  else if(op==='/'&&idx===0){r=prod(r,other[0]);record('Obě strany vynásobíme výrazem',other[0]);}
  else if(op==='/'&&idx===1){const orig=r;r=['/',other[0],r];record('Vynásobíme obě strany jmenovatelem, pak obě vydělíme výrazem',orig);}
  else if(op==='^'&&idx===0&&other[0]===2){r=['sqrt',r];record('Obě strany odmocníme. Bereme nezápornou hodnotu.');}
  else if(op==='sqrt'){r=['^',r,2];record('Obě strany umocníme na druhou.');}
  else return null;
 }
 return l===k?{k,expr:r,steps}:null;
}
const configs=new WeakMap();
function config(m){
 if(configs.has(m))return configs.get(m);
 const keys=Object.keys(m.quantities),bits=Object.fromEntries(keys.map((k,i)=>[k,1<<i]));
 const mask=keys=>keys.reduce((a,k)=>a|(bits[k]??0),0),constant=m.constants??{};
 const base=mask(Object.keys(constant)),edges=[];
 m.equations.forEach((e,i)=>{
  for(const k of keys){if(k in constant)continue;const d=isolate(e,k);if(!d)continue;
   const uses=[...new Set(refs(d.expr))];
   if(uses.some(x=>!bits[x])||uses.includes(k))continue;
   edges.push({...d,e,index:i,uses,need:mask(uses),bit:bits[k],cost:e.cost??1});
  }
 });
 const cfg={keys,bits,mask,base,edges,constant};configs.set(m,cfg);return cfg;
}
function plans(m,known){
 const c=config(m),start=c.mask(known)|c.base,limit=c.keys.length, out={},q=[[{mask:start,path:[],cost:0}]],seen=new Set();
 for(let cost=0;cost<q.length;cost++){
  for(const s of q[cost]??[]){
   if(seen.has(s.mask))continue;seen.add(s.mask);
   if(s.path.length&&!out[s.path.at(-1).k])out[s.path.at(-1).k]=s;
   if(Object.keys(out).length+known.length+Object.keys(c.constant).length>=limit)break;
   for(const e of c.edges)if(!(s.mask&e.bit)&&(s.mask&e.need)===e.need){
    const mask=s.mask|e.bit,delay=cost+e.cost;
    if(!seen.has(mask))(q[delay]??=[]).push({mask,path:[...s.path,e],cost:delay});
   }
  }
  if(Object.keys(out).length+known.length+Object.keys(c.constant).length>=limit)break;
 }
 return out;
}
function bound(m,k,x){
 const d=m.quantities[k];
 const min=d.min??(d.unit==='°C'?-273.15:0),max=d.max??Infinity;
 if(!Number.isFinite(x)||x<min-1e-10||x>max+1e-10||(!('min' in d)&&min===0&&x<=0))return d.name+' má nepřípustnou hodnotu.';
 return null;
}
function solve(m,given,plan){
 const values={...m.constants,...given};
 for(const [k,v] of Object.entries(values)){const error=bound(m,k,v);if(error)return {error};}
 let error=m.validate?.(values);if(error)return {error};
 for(const e of plan.path){
  const n=value(e.expr,values);
  error=bound(m,e.k,n);if(error)return {error};
  values[e.k]=n;
  error=m.validate?.(values);if(error)return {error};
 }
 return {values};
}
function combine(plan,k,onStep){
 let x=k;
 for(const e of [...plan.path].reverse()){
  if(!count(x,e.k))continue;
  x=sub(x,e.k,e.expr);
  onStep?.(e,x);
 }
 return x;
}
const decimal=(x,n)=>Number(x.toFixed(n));
function schoolGiven(model,k,sample){
 const raw=sample.values[k],u=model.quantities[k].unit;
 if(u!=='°C'&&u!=='K')return raw;
 const v=sample.values;
 // If the warm-up is given, it cannot imply more heat than the mechanical loss.
 const max=model.balanceIntro&&k==='dT'?v.loss/(v.m*v.c):Infinity;
 for(let digits=2;digits<=7;digits++){
  const step=10**digits, x=decimal(raw,digits);
  const given=x>max+1e-12?Math.floor(max*step+1e-10)/step:x;
  if(given!==0||raw===0)return given;
 }
 return raw;
}
const close=(a,b)=>Math.abs(a-b)<=1e-12*Math.max(Math.abs(a),Math.abs(b),1e-12);
function rounded(x,mid=false){
 if(!Number.isFinite(x)||x===0)return x;
 // Exact, readable quarters, eighths etc. take precedence over approximate formatting.
 if(Math.abs(x)>=.001&&close(x,decimal(x,3)))return decimal(x,3);
 if(mid){
  if(Math.abs(x)>=1)return decimal(x,3);
  const a=decimal(x,3),b=Number(x.toPrecision(3));return Math.abs(x)>=.1?a:b;
 }
 if(Math.abs(x)>=1)return decimal(x,1);
 return Number(x.toPrecision(2));
}
function f(x,tex=false){
 let a=Number(x.toPrecision(12)); 
 if(a===0)return '0';
 const small=Math.abs(a)<.00001||Math.abs(a)>=1e8;
 if(small){const [m,e]=a.toExponential().split('e');return tex?m.replace('.','{,}')+'\\cdot 10^{'+Number(e)+'}':m.replace('.',',')+' × 10^'+Number(e);}
 const s=Intl.NumberFormat('cs-CZ',{useGrouping:false,maximumFractionDigits:12}).format(a);
 return tex?s.replace(',','{,}'):s;
}
const units={'':'','%':'\\%','°C':'{}^\\circ\\mathrm{C}','m²':'\\mathrm{m^2}','m/s²':'\\mathrm{m/s^2}','J/(kg·K)':'\\mathrm{J/(kg\\cdot K)}','kJ/(kg·K)':'\\mathrm{kJ/(kg\\cdot K)}','W/(m·K)':'\\mathrm{W/(m\\cdot K)}'};
const utex=u=>units[u]??'\\mathrm{'+u+'}';
function tex(x,fmt=String,prec=0,inFraction=false){
 if(!arr(x))return typeof x==='string'?fmt(x):f(x,true);
 const [op,...a]=x;
 if(op==='half')return inFraction?'0{,}5':'\\frac{1}{2}';
 if(op==='/')return '\\frac{'+tex(a[0],fmt,0,true)+'}{'+tex(a[1],fmt,0,true)+'}';
 if(op==='sqrt')return '\\sqrt{'+tex(a[0],fmt,0,inFraction)+'}';
 if(op==='^'){
  const base=typeof a[0]==='string'&&!fmt.units||typeof a[0]==='number'&&a[0]>=0?tex(a[0],fmt,0,inFraction):'\\left('+tex(a[0],fmt,0,inFraction)+'\\right)';
  return base+'^{'+tex(a[1],fmt,0,inFraction)+'}';
 }
 const p=op==='*'?2:1,join=op==='*'?'\\cdot ':op==='+'?' + ':' - ';
 const s=a.map((t,i)=>tex(t,fmt,p+(op==='-'&&i===1?1:0),inFraction)).join(join);
 return p<prec?'\\left('+s+'\\right)':s;
}
function effUnit(q){return q.storyUnit==='%'?'%':q.unit;}
function scale(u){return ({'%':.01,g:.001,cm:.01,dm:.1,'km/h':1/3.6,'kJ/(kg·K)':1000})[u]??1;}
root.HeatEngine={plans,config,solve,combine,tex,utex,flat,refs,value,rounded,close,f,effUnit,scale,isolate,eq,schoolGiven};
})(globalThis);
