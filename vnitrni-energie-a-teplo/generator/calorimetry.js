/* Calorimetry: ideal thermal balance, with or without the vessel. */
(function(root){
'use strict';
const q=(name,tex,unit,storyUnit)=>({name,tex,unit,...(storyUnit?{storyUnit}:{})});
const common={
 mh:q('hmotnost teplejšího tělesa','m_1','kg','g'),
 ch:q('měrná tepelná kapacita teplejšího tělesa','c_1','J/(kg·K)'),
 th:q('počáteční teplota teplejšího tělesa','t_1','°C'),
 mc:q('hmotnost chladnější kapaliny','m_2','kg','g'),
 cc:q('měrná tepelná kapacita chladnější kapaliny','c_2','J/(kg·K)'),
 tc:q('počáteční teplota chladnější kapaliny','t_2','°C'),
 t:q('výsledná teplota','t','°C'),
 dh:q('ochlazení teplejšího tělesa','\\Delta t_1','°C'),
 dc:q('ohřátí chladnější kapaliny','\\Delta t_2','°C'),
 heat:q('teplo odevzdané teplejším tělesem','Q_1','J')
};
const heatVessel={
 Ck:q('tepelná kapacita kalorimetru','C_k','J/K'),
 Ql:q('teplo přijaté kapalinou','Q_2','J'),
 Qk:q('teplo přijaté kalorimetrem','Q_k','J')
};
const eq=(title,left,right,extra)=>({title,left,right,...extra});
const E={
 p:(...a)=>['+',...a],
 m:(...a)=>['*',...a],
 d:(a,b)=>['-',a,b],
 over:(a,b)=>['/',a,b],
};
const variants=[
 {subject:'ocelový váleček',object:'zahřátý ocelový váleček',genitive:'ocelového válečku',liquid:'voda',liqGen:'vody',topic:'Ponoříme',mh:.28,ch:450,mc:.12,cc:4200,Ck:126},
 {subject:'hliníkový hranol',object:'horký hliníkový hranol',genitive:'hliníkového hranolu',liquid:'voda',liqGen:'vody',topic:'Po vyjmutí z lázně vložíme',mh:.20,ch:900,mc:.15,cc:4200,Ck:90},
 {subject:'měděný váleček',object:'nahřátý měděný váleček',genitive:'měděného válečku',liquid:'rostlinný olej',liqGen:'rostlinného oleje',topic:'Vložíme',mh:.40,ch:390,mc:.234,cc:2000,Ck:78},
 {subject:'mosazné závaží',gender:'n',object:'nahřáté mosazné závaží',genitive:'mosazného závaží',liquid:'olej',liqGen:'oleje',topic:'Z vyhřáté lázně přeneseme',mh:.25,ch:380,mc:.190,cc:2000,Ck:95},
 {subject:'kus keramiky',object:'teplý kus keramiky',genitive:'kusu keramiky',liquid:'voda',liqGen:'vody',topic:'Po vyjmutí z pece ponoříme',mh:.25,ch:840,mc:.15,cc:4200,Ck:105},
 {subject:'ocelová matice',gender:'f',object:'horkou ocelovou matici',genitive:'ocelové matice',liquid:'olej',liqGen:'oleje',topic:'Při zkoušce ochlazování ponoříme',mh:.30,ch:460,mc:.207,cc:2000,Ck:69},
 {subject:'teplejší voda',gender:'f',object:'teplou vodu',genitive:'teplejší vody',liquid:'chladnější voda',liqGen:'chladnější vody',withLiquid:'chladnější vodou',topic:'Z konvice přilijeme',mh:.15,ch:4200,mc:.30,cc:4200,Ck:126},
 {subject:'skleněná kulička',gender:'f',object:'nahřátou skleněnou kuličku',genitive:'skleněné kuličky',liquid:'voda',liqGen:'vody',topic:'Kleštěmi vložíme',mh:.25,ch:840,mc:.10,cc:4200,Ck:105},
 {subject:'teplejší olej',object:'teplý rostlinný olej',genitive:'teplejšího oleje',liquid:'chladnější olej',liqGen:'chladnějšího oleje',withLiquid:'chladnějším olejem stejného druhu',topic:'Z odměrky přelijeme',mh:.20,ch:2000,mc:.30,cc:2000,Ck:100},
 {subject:'hliníková objímka',gender:'f',object:'zahřátou hliníkovou objímku',genitive:'hliníkové objímky',liquid:'voda',liqGen:'vody',topic:'Ponoříme',mh:.28,ch:900,mc:.18,cc:4200,Ck:126}
];
const tcValues=[16,18,19.5,20,21,22.5,23,24];
const riseValues=[5,6.5,8,9,9.5,10,11.5,12];
const near=x=>Number(x.toFixed(9));
const how=(note,left,right)=>({note,left,right});
function create(vessel){
 const hot=E.m('mh','ch'), liquid=E.m('mc','cc'), heatIn=vessel?E.p(liquid,'Ck'):liquid;
 const dh=E.d('th','t'),dc=E.d('t','tc');
 const warm=E.m(hot,dh), cold=vessel?E.p(E.m(liquid,dc),E.m('Ck',dc)):E.m(liquid,dc);
 const initial=E.p(E.m(hot,'th'),E.m(heatIn,'tc'));
 const total=vessel?E.p(hot,liquid,'Ck'):E.p(hot,liquid);
 const expandedCold=vessel?E.p(E.d(E.m(liquid,'t'),E.m(liquid,'tc')),E.d(E.m('Ck','t'),E.m('Ck','tc'))):E.d(E.m(liquid,'t'),E.m(liquid,'tc'));
 const expandedWarm=E.d(E.m(hot,'th'),E.m(hot,'t'));
 const movedLeft=vessel?E.p(E.m(hot,'th'),E.m(liquid,'tc'),E.m('Ck','tc')):initial;
 const movedRight=vessel?E.p(E.m(hot,'t'),E.m(liquid,'t'),E.m('Ck','t')):E.p(E.m(hot,'t'),E.m(liquid,'t'));
 const law=vessel?'Odevzdané teplo se rovná součtu tepla přijatého kapalinou a kalorimetrem.':'Odevzdané teplo se rovná teplu přijatému kapalinou.';
 const finalT=E.over(movedLeft,total);
 const equations=[
  eq('Kalorimetrická rovnice',warm,cold),
  eq('Výsledná teplota z kalorimetrické rovnice','t',finalT,{display:false,steps:[
    how(law,warm,cold),
    how('Na obou stranách roznásobíme závorky.',expandedWarm,expandedCold),
    how('K oběma stranám přičteme členy, které jsou na některé straně se záporným znaménkem.',movedLeft,movedRight),
    how('Na pravé straně vytkneme výslednou teplotu.',movedLeft,E.m(total,'t')),
    how('Obě strany vydělíme výrazem v závorce.','t',finalT)
  ]}),
  eq('Teplejší těleso chladne','dh',dh),
  eq('Chladnější kapalina se ohřívá','dc',dc),
  eq('Teplo odevzdané teplejším tělesem','heat',E.m(hot,'dh')),
  eq(vessel?'Totéž teplo přijme kapalina i kalorimetr dohromady':'Totéž teplo přijme chladnější kapalina','heat',
   vessel?E.p(E.m(liquid,'dc'),E.m('Ck','dc')):E.m(liquid,'dc')),
  ...(vessel?[
   eq('Teplo přijaté kapalinou','Ql',E.m(liquid,'dc')),
   eq('Teplo přijaté kalorimetrem','Qk',E.m('Ck','dc')),
   eq('Odevzdané teplo je součtem přijatých tepel','heat',E.p('Ql','Qk'))
  ]:[])
 ];
 const orig=['mh','ch','th','mc','cc','tc'];
 const withC=xs=>vessel?[...xs,'Ck']:xs;
 const sets=[
  withC(orig),
  withC(['mh','th','mc','cc','tc','t']),
  withC(['ch','th','mc','cc','tc','t']),
  withC(['mh','ch','th','cc','tc','t']),
  withC(['mh','ch','mc','cc','tc','t']),
  withC(['mh','ch','th','mc','tc','t']),
  withC(['mh','ch','th','mc','cc','t']),
  ...(vessel?[[...orig,'t']]:[]),
  ['mh','ch','th','t'],
  withC(['mc','cc','t','tc'])
 ];
 function sample(index=0){
  const i=Math.abs(Math.trunc(index)||0),scene=i%variants.length, v=variants[scene], j=Math.floor(i/variants.length);
  const tc=tcValues[(scene+j*3)%tcValues.length];
  const dc=riseValues[(scene*3+j)%riseValues.length];
  const h=near(v.mh*v.ch),l=near(v.mc*v.cc),k=l+(vessel?v.Ck:0);
  const dh=near(k*dc/h),t=near(tc+dc),th=near(t+dh),heat=near(k*dc);
  const values={mh:v.mh,ch:v.ch,mc:v.mc,cc:v.cc,tc,th,t,dh,dc,heat};
  if(vessel)Object.assign(values,{Ck:v.Ck,Ql:near(l*dc),Qk:near(v.Ck*dc)});
  return {values,scene};
 }
 function story(known,show,scene){
  const s=variants[scene]??variants[0],has=k=>known.includes(k),parts=[];
  const place=vessel?'kalorimetru':'dobře izolované nádoby';
  const inPlace=vessel?'v kalorimetru':'v nádobě';
  const liquid=s.withLiquid??(s.liquid==='voda'?'vodou':s.liquid==='rostlinný olej'?'rostlinným olejem':'olejem');
  const cap=word=>word[0].toLocaleUpperCase('cs-CZ')+word.slice(1);
  const isWater=s.liquid.endsWith('voda');
  const hotVerb=(neutral,feminine,masculine)=>s.gender==='f'?feminine:s.gender==='n'?neutral:masculine;
  const at=(m,t)=>has(m)&&has(t)?' o hmotnosti '+show(m)+' a teplotě '+show(t):
   has(m)?' o hmotnosti '+show(m):has(t)?' o teplotě '+show(t):'';
  parts.push(s.topic+' '+s.object+at('mh','th')+' do '+place+' s '+liquid+'.');
  const coldData=[];
  if(has('mc'))coldData.push('hmotnost '+show('mc'));
  if(has('tc'))coldData.push('počáteční teplotu '+show('tc'));
  if(coldData.length)parts.push(cap(s.liquid)+' '+inPlace+' má '+coldData.join(' a ')+'.');
  if(has('t'))parts.push('Po ustálení je výsledná teplota '+show('t')+'.');
  const other={
   dh:x=>cap(s.subject)+' se '+hotVerb('ochladilo','ochladila','ochladil')+' o '+x+'.',
   dc:x=>cap(s.liquid)+' se '+(isWater?'ohřála':'ohřál')+' o '+x+'.',
   heat:x=>cap(s.subject)+' '+hotVerb('odevzdalo','odevzdala','odevzdal')+' '+x+' tepla.',
   Ql:x=>cap(s.liquid)+' '+(isWater?'přijala':'přijal')+' '+x+' tepla.',
   Qk:x=>'Samotný kalorimetr přijal '+x+' tepla.'
  };
  for(const [key,line] of Object.entries(other))if(has(key))parts.push(line(show(key)));
  if(has('ch')&&has('cc')){
   parts.push('Měrná tepelná kapacita '+s.genitive+' je '+show('ch')+', u '+s.liqGen+' je to '+show('cc')+'.');
  }else if(has('ch'))parts.push('Měrná tepelná kapacita '+s.genitive+' je '+show('ch')+'.');
  else if(has('cc'))parts.push('Měrná tepelná kapacita '+s.liqGen+' je '+show('cc')+'.');
  if(vessel){
   const cold=s.liquid;
   parts.push(has('Ck')?'Kalorimetr má tepelnou kapacitu '+show('Ck')+' a na začátku stejnou teplotu jako '+cold+'.':
    'Kalorimetr má na začátku stejnou teplotu jako '+cold+'.');
   parts.push('Únik tepla do okolí zanedbejte.');
  }else parts.push('Ohřev nádoby i únik tepla do okolí zanedbejte.');
  return parts.join(' ');
 }
 function validate(v){
  const has=k=>v[k]!==undefined;
  const fail=(a,b)=>has(a)&&has(b)&&v[a]<=v[b];
  for(const k of Object.keys({...common,...(vessel?heatVessel:{})})){
    if(!has(k))continue;
    if(!Number.isFinite(v[k]))return 'Zadejte konečnou číselnou hodnotu.';
    if(['th','tc','t'].includes(k)?v[k]<=-273.15:v[k]<=0)
      return ['th','tc','t'].includes(k)?'Teplota musí být vyšší než −273,15 °C.':'Hmotnosti, kapacity, teplo i teplotní rozdíly musí být kladné.';
  }
  if(fail('th','tc')||fail('th','t')||fail('t','tc'))return 'Výsledná teplota musí ležet mezi oběma počátečními teplotami.';
  return null;
 }
 return {id:vessel?'cal-vessel':'cal',title:vessel?'S kalorimetrem':'Bez započtení kalorimetru',
  quantities:{...common,...(vessel?heatVessel:{})}, equations,sample,story,sets,
  targets:['t','ch','mh','mc',...(vessel?['Ck','Qk']:[]),'heat','th','tc','cc'],validate};
}
root.HeatCal=[create(false),create(true)];
})(globalThis);
