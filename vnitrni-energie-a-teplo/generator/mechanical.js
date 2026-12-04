/* School energy balances: idealized mechanical energy loss, not a penetration model. */
(function(root){
'use strict';
const q=(name,tex,unit,more={})=>({name,tex,unit,...more});
const m=q('Hmotnost tělesa','m','kg'), c=q('Měrná tepelná kapacita','c','J/(kg·K)');
const dT=q('Změna teploty tělesa','\\Delta t','K',{question:'O kolik stupňů se těleso ohřeje?',answerUnit:'°C'});
const Q=q('Energie přijatá tělesem','Q','J');
const loss=q('Úbytek kinetické energie','\\Delta E_k','J');
const Ep=q('Počáteční polohová energie','E_p','J');
const Ek=q('Kinetická energie před dopadem','E_k','J');
const Ea=q('Energie ztracená odporem vzduchu','E_{\\mathrm{vz}}','J');
const v0=q('Rychlost před deskou','v_1','m/s'),v1=q('Rychlost za deskou','v_2','m/s'),v=q('Rychlost těsně před dopadem','v','m/s');
const h=q('Výška pádu','h','m'), g=q('Tíhové zrychlení','g','m/s²');
const share=(name,tex)=>q(name,tex,'',{storyUnit:'%',answerUnit:'%',min:0,max:1});
const p=share('Podíl energie pro těleso','p_{\\mathrm{t}}'),pd=share('Podíl energie pro desku','p_{\\mathrm{d}}');
const pg=share('Podíl energie pro podložku','p_{\\mathrm{p}}'),pa=share('Podíl energie pro vzduch','p_{\\mathrm{vz}}');
const eq=(title,left,right,extra={})=>({title,left,right,...extra});
const thermal=eq('Energie přijatá tělesem při ohřevu','Q',['*','m','c','dT']);
const grav=eq('Polohová energie před pádem','Ep',['*','m','g','h']);
const kin=eq('Kinetická energie těsně před dopadem','Ek',['/',['*','m',['^','v',2]],2]);
const positive=(x,keys)=>keys.every(k=>x[k]===undefined||x[k]>0);
function write(known,show,lines,begin,model=''){
 const values=known.map(k=>lines[k]?lines[k](show(k)):'');
 return [begin,...values,model].filter(Boolean).join(' ');
}
const common={m:x=>'Těleso má hmotnost '+x+'.',c:x=>'Jeho měrná tepelná kapacita je '+x+'.',Q:x=>'Na ohřev tělesa připadne '+x+'.',dT:x=>'Teplota tělesa stoupne o '+x+'.',Ep:x=>'Na začátku mělo vůči místu dopadu polohovou energii '+x+'.',h:x=>'Padá z výšky '+x+'.',Ek:x=>'Těsně před dopadem má kinetickou energii '+x+'.',v:x=>'Těsně před dopadem má rychlost '+x+'.',g:x=>'Počítej s tíhovým zrychlením '+x+'.'};
const colRows=[
 [.025,60,20,400,.25],[.04,80,40,400,.4],[.03,50,30,400,.5],[.05,40,20,400,.25],
 [.02,70,30,400,.25],[.035,65,35,400,.4],[.06,50,10,400,.3],[.045,90,30,400,.35]
];
const masses=[.2,.35,.5,.75,1,1.25,1.6,2];
const pass={
 id:'through',title:'Kulička proletí deskou',quantities:{m,v0,v1,loss,p,pd,c,Q,dT},
 equations:[eq('Rozdíl kinetických energií','loss',['/',['*','m',['-',['^','v0',2],['^','v1',2]]],2],{steps:[{note:'Odečteme kinetickou energii po průletu od kinetické energie před průletem.',left:'loss',right:['-',['/',['*','m',['^','v0',2]],2],['/',['*','m',['^','v1',2]],2]]}]}),
 eq('Podíly pro těleso a desku dají dohromady jeden celek',['+','p','pd'],1),eq('Část úbytku energie ohřeje těleso','Q',['*','p','loss']),thermal],
 sets:[['m','v0','v1','p','c'],['m','v0','v1','pd','c'],['m','v0','v1'],['m','loss','pd','c'],['m','Q','c'],['p','loss']],
 targets:['dT','dT','loss','dT','dT','Q'],
 sample(i){
  const [m,v0,v1,c,p]=colRows[i%colRows.length],loss=m*(v0*v0-v1*v1)/2,Q=p*loss;
  return {scene:i%3,values:{m,v0,v1,c,p,pd:1-p,loss,Q,dT:Q/(m*c)}};
 },
 story(known,show,i){
  return write(known,show,{...common,m:x=>'Kulička má hmotnost '+x+'.',v0:x=>'Před průletem deskou má rychlost '+x+'.',v1:x=>'Za deskou má rychlost '+x+'.',loss:x=>'Její kinetická energie přitom klesne o '+x+'.',p:x=>'Z úbytku připadne na ohřev kuličky '+x+'.',pd:x=>'Na ohřev desky připadne '+x+' z tohoto úbytku.'},
  ['Při pokusu proletí kovová kulička měkkou deskou a zpomalí.','Před a za měkkou deskou sledujeme pohyb kovové kuličky.','Kovová kulička při průletu deskou ztratí část kinetické energie.'][i],
  'V tomto modelu uvažujeme jen ohřev kuličky a desky.');
 },
 validate(x){return !positive(x,['m','c','v0','v1','loss','Q','dT'])?'Hmotnost, rychlost, energie a ohřev musejí být kladné.':x.v0!==undefined&&x.v1!==undefined&&x.v0<=x.v1?'Rychlost za deskou musí být menší než rychlost před ní.':null;}
};
const impact={
 id:'impact',title:'Pád a dopad: energie se rozdělí',quantities:{m,h,g,Ep,p,pg,pa,c,Q,dT},constants:{g:10},
 equations:[grav,eq('Rozdělení energie mezi těleso, podložku a vzduch',['+','p','pg','pa'],1),eq('Energie předaná tělesu','Q',['*','p','Ep']),thermal],
 sets:[['m','h','pg','pa','c'],['m','h','p','c'],['m','h','pg','pa'],['m','h'],['m','Ep','p','c'],['Q','Ep']],
 targets:['dT','dT','p','Ep','dT','p'],
 sample(i){
  const heights=[8,12,16,20,25,32,36,48],m=masses[i%8],h=heights[i%8],c=i%3===0?130:400,pg=[.5,.4,.25,.3,.2,.4,.35,.5][i%8],pa=[.1,.1,.15,.2,.1,.2,.15,.1][i%8],p=1-pg-pa,Ep=m*10*h,Q=p*Ep;
  return {scene:i%3,values:{m,h,g:10,c,Ep,pg,pa,p,Q,dT:Q/(m*c)}};
 },
 story(known,show,i){return write(known,show,{...common,p:x=>'Na ohřev samotného tělesa připadne '+x+' původní polohové energie.',pg:x=>'Podložka získá '+x+' původní polohové energie.',pa:x=>'Vzduch získá '+x+' původní polohové energie.'},
 ['Kovové závaží pustíme z klidu. Po dopadu na podložku už se neodrazí.','Kovové těleso se při zkoušce uvolní a po dopadu zůstane ležet.','Ze zkušební věže padá kovové těleso puštěné z klidu. Po dopadu se zastaví.'][i],
 'Pro bilanci počítej i energii předanou vzduchu během pádu. Nepočítáme se zvukem ani s energií trvalé deformace.');},
 validate(x){return (x.pg??0)+(x.pa??0)>1+1e-10?'Podložka a vzduch nemohou dohromady dostat více než 100 %.':null;}
};
const full={
 id:'full',title:'Pád a dopad: všechna energie ohřeje těleso',quantities:{m,h,g,Ep,c,Q,dT},constants:{g:10},
 equations:[grav,eq('Veškerý úbytek mechanické energie ohřeje těleso','Q','Ep'),thermal],
 sets:[['m','h','c'],['m','c','dT'],['m','h'],['m','h','dT']],
 targets:['dT','h','Ep','c'],
 sample(i){
  const m=masses[i%8],c=i%2?400:900,h=[18,25,36,30,27,46,54,60][i%8],Ep=m*10*h;
  return {scene:i%3,values:{m,c,h,g:10,Ep,Q:Ep,dT:Ep/(m*c)}};
 },
 story(known,show,i){return write(known,show,common,
 ['Kovové závaží pustíme z klidu. Dopadne bez odrazu a zastaví se.','Kovový váleček padá z klidu až na podložku, na níž zůstane ležet.','Drobné těleso pustíme a po dopadu ho najdeme v klidu.'][i],
 'Odpor vzduchu zanedbej. Pro výpočet předpokládej, že veškerá původní polohová energie ohřeje jen těleso.');}
};
const drag={
 id:'drag',title:'Pád s odporem vzduchu',quantities:{m,h,g,v,Ep,Ek,Ea,c,Q,dT},constants:{g:10},
 equations:[grav,kin,eq('Úbytek energie způsobený odporem vzduchu','Ea',['-','Ep','Ek']),eq('V modelu ohřeje celý úbytek padající těleso','Q','Ea'),thermal],
 sets:[['m','h','v','c'],['m','h','v'],['Ep','Ek'],['m','h','Ea'],['m','v','Ea','c']],
 targets:['dT','Ea','Ea','v','dT'],
 sample(i){
  const [h,v,c]=[[30,20,400],[40,20,400],[50,20,400],[65,30,400],[55,30,400],[60,30,400],[70,30,400],[80,35,400]][i%8],m=masses[i%8],Ep=m*10*h,Ek=m*v*v/2,Ea=Ep-Ek;
  return {scene:i%3,values:{m,v,c,h,g:10,Ep,Ek,Ea,Q:Ea,dT:Ea/(m*c)}};
 },
 story(known,show,i){return write(known,show,{...common,Ea:x=>'Odporem vzduchu ztratilo '+x+' mechanické energie.'},
 ['Při pokusu pustíme kovové těleso z klidu a sledujeme ho těsně před dopadem.','Při zkušebním pádu těleso uvolníme z klidu. Zajímá nás okamžik těsně před dopadem.','Kovové těleso padá z klidu ve vzduchu. Úlohu řešíme do okamžiku těsně před dopadem.'][i],
 'Pro odhad ohřevu předpokládej, že celý úbytek mechanické energie připadne tělesu; ve skutečnosti se ohřívá také vzduch.');},
 validate(x){return (x.Ea!==undefined&&x.Ea<=0)||(x.Ep!==undefined&&x.Ek!==undefined&&x.Ep<=x.Ek)?'Při pádu z klidu s odporem musí být kinetická energie před dopadem menší než počáteční polohová energie.':null;}
};
root.HeatMechanical=[pass,impact,full,drag];
})(globalThis);
