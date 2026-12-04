/* Bernio: vedení tepla ustáleným způsobem homogenní rovinnou vrstvou. */
(function(root){
'use strict';
const quantities={
 Q:{name:'prošlé teplo',tex:'Q',unit:'J'},
 lambda:{name:'součinitel tepelné vodivosti',tex:'\\lambda',unit:'W/(m·K)'},
 S:{name:'plocha vrstvy',tex:'S',unit:'m²'},
 tau:{name:'doba vedení tepla',tex:'\\tau',unit:'s'},
 dT:{name:'rozdíl teplot povrchů',tex:'\\Delta T',unit:'K'},
 d:{name:'tloušťka vrstvy',tex:'d',unit:'m'}
};
const keys=Object.keys(quantities);
const presets=[
 {intro:'Při zkoušce chladicího boxu sledujeme vedení tepla přes polystyrenovou desku ve víku.', rows:[
  [.04,.5,300,20,.04],[.04,.5,450,15,.05],[.04,.75,600,25,.05],[.035,.5,600,20,.07],
  [.04,.8,420,15,.06],[.04,.6,600,30,.08],[.04,.75,480,10,.06],[.035,.8,240,15,.07]
 ]},
 {intro:'Ve školní dílně měříme, kolik tepla projde napříč vlákny smrkovou deskou.', rows:[
  [.12,.4,240,15,.024],[.15,.5,360,12,.03],[.12,.6,300,20,.02],[.15,.8,240,15,.025],
  [.12,.75,180,10,.018],[.15,.6,480,25,.03],[.12,1,360,14,.028],[.15,.5,420,18,.03]
 ]},
 {intro:'V laboratoři sledujeme přenos tepla přes jednu tabulku skla mezi vyhřívanou a chlazenou deskou.', rows:[
  [.8,.08,120,5,.008],[.8,.12,180,8,.01],[.75,.15,240,10,.006],[.8,.1,150,12,.006],
  [.8,.2,180,6,.008],[.75,.12,240,9,.009],[.8,.15,240,7,.01],[.75,.18,120,8,.006]
 ]},
 {intro:'Při zkoušce betonového panelu sledujeme teplo procházející vybranou částí panelu mezi dvěma jeho povrchy.', rows:[
  [1.25,1.2,300,20,.15],[1.25,.8,600,15,.2],[1.25,1,480,25,.25],[1.5,1.2,360,18,.18],
  [1.25,.6,600,20,.15],[1.5,1.5,300,22,.24],[1.25,1.2,480,15,.2],[1.5,.75,450,20,.18]
 ]}
];
function sample(i=0){
 const n=Math.max(0,Math.trunc(Number(i)||0));
 const scene=n%presets.length,p=presets[scene];
 const [lambda,S,tau,dT,d]=p.rows[Math.floor(n/presets.length)%p.rows.length];
 const Q=Number((lambda*S*tau*dT/d).toFixed(5));
 return {values:{Q,lambda,S,tau,dT,d},scene};
}
function story(known,show,scene){
 const p=presets[Number(scene)]??presets[0];
 const has=k=>known.includes(k);
 const parts=[p.intro];
 if(has('S')&&has('d'))parts.push('Sledovaná část má plochu '+show('S')+' a vrstva je silná '+show('d')+'.');
 else if(has('S'))parts.push('Sledujeme část o ploše '+show('S')+'.');
 else if(has('d'))parts.push('Vrstva je silná '+show('d')+'.');
 if(has('lambda'))parts.push('Součinitel tepelné vodivosti materiálu je '+show('lambda')+'.');
 if(has('dT'))parts.push('Teploty obou povrchů se po celou dobu liší o '+show('dT')+'.');
 else parts.push('Teploty na obou površích se během měření nemění.');
 if(has('tau')&&has('Q'))parts.push('Za '+show('tau')+' touto částí prošlo '+show('Q')+' tepla.');
 else if(has('tau'))parts.push('Měření trvá '+show('tau')+'.');
 else if(has('Q'))parts.push('Touto částí prošlo celkem '+show('Q')+' tepla.');
 return parts.join(' ');
}
function validate(vals){
 for(const k of keys)if(k in vals&&(!Number.isFinite(vals[k])||vals[k]<=0)){
  return k==='dT'?'Teplý povrch musí mít vyšší teplotu než chladný.':'Pro tento příklad zadej všechny veličiny kladné.';
 }
 return null;
}
root.HeatConduct={
 id:'conduct',title:'Tepelná vodivost',quantities,
 equations:[{left:'Q',right:['/',['*','lambda','S','tau','dT'],'d'],title:'Teplo vedené homogenní vrstvou při stálém rozdílu teplot povrchů'}],
 sample,story,
 sets:keys.map(k=>keys.filter(x=>x!==k)),targets:keys,validate
};
})(globalThis);
