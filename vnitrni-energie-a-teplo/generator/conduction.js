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
 {intro:'Víko chladicího boxu je z polystyrenu. Teplo prochází přes víko z okolí dovnitř.', rows:[
  [.04,.5,300,20,.04],[.04,.5,450,15,.05],[.04,.75,600,25,.05],[.035,.5,600,20,.07],
  [.04,.8,420,15,.06],[.04,.6,600,30,.08],[.04,.75,480,10,.06],[.035,.8,240,15,.07]
 ]},
 {intro:'Dvířka zahradního domku tvoří smrková deska. Teplo jí prochází napříč vlákny.', rows:[
  [.12,.4,240,15,.024],[.15,.5,360,12,.03],[.12,.6,300,20,.02],[.15,.8,240,15,.025],
  [.12,.75,180,10,.018],[.15,.6,480,25,.03],[.12,1,360,14,.028],[.15,.5,420,18,.03]
 ]},
 {intro:'V dílně zkoušejí tabulku skla. Z jedné strany ji zahřívají a z druhé chladí.', rows:[
  [.8,.08,120,5,.008],[.8,.12,180,8,.01],[.75,.15,240,10,.006],[.8,.1,150,12,.006],
  [.8,.2,180,6,.008],[.75,.12,240,9,.009],[.8,.15,240,7,.01],[.75,.18,120,8,.006]
 ]},
 {intro:'V zimě prochází teplo z garáže ven přes betonový panel.', rows:[
  [1.25,1.2,300,20,.15],[1.25,.8,600,15,.2],[1.25,1,480,25,.25],[1.5,1.2,360,18,.18],
  [1.25,.6,600,20,.15],[1.5,1.5,300,22,.24],[1.25,1.2,480,15,.2],[1.5,.75,450,20,.18]
 ]},
 {intro:'Při mrazu uniká teplo z podkroví přes desku z minerální vaty.',rows:[[.04,2,900,20,.12],[.04,3,600,15,.1],[.036,2.5,1200,18,.15]]},
 {intro:'Z hrnku odchází teplo i dnem. Keramické dno pro tento výpočet berte jako rovnou desku.',rows:[[1.2,.004,120,10,.006],[1.2,.005,60,12,.008],[1.5,.006,90,8,.006]]},
 {intro:'Teplo z vyhřívané desky prochází korkovou podložkou položenou na stole.',rows:[[.05,.2,180,12,.01],[.05,.3,240,15,.015],[.04,.15,300,10,.012]]},
 {intro:'Na pracovní desce leží plochý kus gumy. Zespodu ho ohřívá topná deska, shora ho chladíme.',rows:[[.15,.12,240,8,.012],[.18,.2,120,10,.01],[.15,.1,300,12,.015]]},
 {intro:'Dvě části pece odděluje šamotová deska. Jedna část je teplejší než druhá.',rows:[[1,.4,300,50,.05],[1.2,.5,240,60,.06],[1,.3,420,40,.07]]},
 {intro:'Ve stěně mrazicí skříně je vrstva tvrzené izolační pěny.',rows:[[.025,1.2,600,30,.06],[.025,1,900,36,.075],[.028,.8,600,32,.08]]}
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
 const parts=[p.intro],duration=has('tau')?'za '+show('tau'):'';
 if(has('S')&&has('d'))parts.push('Vrstva, kterou prochází teplo, má plochu '+show('S')+' a tloušťku '+show('d')+'.');
 else if(has('S'))parts.push('Teplo prochází plochou '+show('S')+'.');
 else if(has('d'))parts.push('Vrstva má tloušťku '+show('d')+'.');
 if(has('lambda'))parts.push('Součinitel tepelné vodivosti je '+show('lambda')+'.');
 if(has('dT')&&has('Q')){
  parts.push('Při stálém rozdílu teplot povrchů '+show('dT')+' prošlo vrstvou '+(duration?duration+' ':'')+show('Q')+' tepla.');
 }else{
  if(has('dT'))parts.push('Teploty obou povrchů vrstvy se'+(duration?' po dobu '+show('tau'):' během měření')+' liší o '+show('dT')+'.');
  else if(has('Q'))parts.push('Vrstvou prošlo '+(duration?duration+' ':'')+show('Q')+' tepla. Teploty obou povrchů vrstvy jsou stálé.');
  else parts.push(duration?'Teploty obou povrchů vrstvy se po dobu '+show('tau')+' nemění.':'Teploty obou povrchů vrstvy jsou stálé.');
 }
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
