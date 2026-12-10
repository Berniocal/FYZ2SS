/* Energy balances by the nonzero terms at the two observed states. */
(function(root){
'use strict';
const q=(name,tex,unit,more={})=>({name,tex,unit,...more});
const base={
 m:q('Hmotnost tělesa','m','kg',{ask:'hmotnost tělesa'}),
 v1:q('Počáteční rychlost','v_1','m/s',{ask:'počáteční rychlost'}),
 v2:q('Koncová rychlost','v_2','m/s',{ask:'koncovou rychlost'}),
 h1:q('Počáteční výška','h_1','m',{ask:'počáteční výšku'}),
 h2:q('Koncová výška','h_2','m',{ask:'koncovou výšku'}),
 g:q('Tíhové zrychlení','g','m/s²'),
 K1:q('Počáteční kinetická energie','E_{k1}','J',{ask:'počáteční kinetickou energii'}),
 K2:q('Koncová kinetická energie','E_{k2}','J',{ask:'koncovou kinetickou energii'}),
 P1:q('Počáteční polohová energie','E_{p1}','J',{ask:'počáteční polohovou energii'}),
 P2:q('Koncová polohová energie','E_{p2}','J',{ask:'koncovou polohovou energii'}),
 loss:q('Celkový úbytek mechanické energie','Q_{\\mathrm{vzniklé}}','J',{question:'Kolik mechanické energie se celkem přeměnilo na vnitřní energii?'}),
 p:q('Podíl pro těleso','p_{\\mathrm{t}}','',{storyUnit:'%',answerUnit:'%',min:.000001,max:1,ask:'podíl pro těleso'}),
 po:q('Podíl pro okolí','p_{\\mathrm{okolí}}','',{storyUnit:'%',answerUnit:'%',min:0,max:1,ask:'podíl pro okolí'}),
 Q:q('Teplo připadající na těleso','Q','J',{question:'Kolik tepla připadne na těleso?',ask:'teplo připadající na těleso'}),
 c:q('Měrná tepelná kapacita tělesa','c','J/(kg·K)',{ask:'měrnou tepelnou kapacitu tělesa'}),
 dT:q('Změna teploty tělesa','\\Delta t','K',{question:'O kolik stupňů se těleso ohřeje?',answerUnit:'°C',ask:'změnu teploty tělesa'})
};
const terms=['K1','P1','K2','P2'], plain={K1:'Eₖ₁',P1:'Eₚ₁',K2:'Eₖ₂',P2:'Eₚ₂'}, inputs={K1:'v1',P1:'h1',K2:'v2',P2:'h2'};
const strengths={K:['K'],P:['P'],B:['K','P'],0:[]};
const school=[
 ['K','0',[[8,0,0,0],[12,0,0,0],[15,0,0,0],[20,0,0,0]],
 ['Kovový váleček klouže po vodorovné desce. Třením zpomalí, až se zastaví.','Závaží se pohybuje po vodorovném stole a zabrzdí o třecí podložku.','Kovový jezdec se po vodorovné dráze rozjede a na drsné části zastaví.']],
 ['K','K',[[10,5,0,0],[15,5,0,0],[12,8,0,0],[16,12,0,0]],
 ['Kovový jezdec přejede drsný úsek vodorovné dráhy a za ním se ještě pohybuje.','Kovový váleček klouže po vodorovné desce. Sledujeme jeho rychlost na začátku a na konci drsného úseku.','Kovové závaží na vodorovné dráze přibrzdí měkká podložka, ale nezastaví se.']],
 ['P','0',[[0,0,6,0],[0,0,10,0],[0,0,15,0],[0,0,22.5,0]],
 ['Kovové závaží pustíme z klidu. Dopadne bez odrazu a zůstane ležet.','Ze zkušební věže upustíme kovový váleček. Po nárazu do podložky se už nepohybuje.','Kovový díl se uvolní ze závěsu. Na měkkou podložku dopadne bez odrazu.']],
 ['P','P',[[0,0,5,2],[0,0,12,3],[0,0,18,8],[0,0,25,5]],
 ['Kovový jezdec se z klidu sklouzne po rampě a na jejím drsném úseku zastaví ještě nad zemí.','Kovové závaží pustíme z klidu po skluzu. Na spodní plošině nad zemí ho zastaví tření.','Blok se z klidu sklouzne z vyšší plošiny na nižší. Na jejím drsném povrchu se zastaví.']],
 ['P','K',[[0,16,24,0],[0,20,30,0],[0,25,40,0],[0,30,60,0]],
 ['Kovové těleso pustíme z klidu z věže. Sledujeme ho těsně před dopadem, takže náraz do bilance nepatří.','Kovové závaží pustíme z klidu. Druhé měření provedeme, když je těsně u země.','Při zkoušce pádu uvolníme kovový váleček z klidu a změříme rychlost těsně před dopadem.']],
 ['K','P',[[12,0,0,4],[10,0,0,2],[15,0,0,8],[20,0,0,15]],
 ['Kovový jezdec vyjede z úrovně podlahy na drsnou rampu a zastaví, než dojede na vrchol.','Kovové závaží vyšleme po šikmé vodicí liště vzhůru. Třením zpomaluje, až se na okamžik zastaví.','Kovový váleček se z úrovně podlahy pohybuje do kopce po vodicí liště. Zajímá nás okamžik, kdy se ještě před návratem zastaví.']],
 ['P','B',[[0,10,30,20],[0,14,40,24],[0,18,48,25],[0,20,60,25]],
 ['Kovový váleček pustíme z věže z klidu. Druhé měření provedeme ještě během pádu, kus nad zemí.','Na zkušební věži uvolníme kovové závaží a sledujeme ho nejprve při uvolnění a potom při průletu kolem níže položeného čidla.','Kovové těleso padá z klidu. Pro bilanci použijeme okamžik vypuštění a okamžik, kdy je stále několik metrů nad zemí.']],
 ['K','B',[[12,6,0,3],[16,8,0,5],[20,10,0,8],[15,5,0,7]],
 ['Kovový jezdec vyjede po rampě z úrovně podlahy. Na vyšší značce se stále pohybuje, ale pomaleji.','Kovový váleček se pohybuje z úrovně podlahy po šikmé liště vzhůru. Druhý stav sledujeme, dokud ještě stoupá.','Kovové závaží vyšleme nahoru po drsné šikmé dráze. Zajímá nás okamžik, kdy projede kolem výše položeného čidla.']],
 ['B','0',[[6,0,3,0],[10,0,5,0],[12,0,4,0],[8,0,10,0]],
 ['Kovový jezdec už na horní plošině klouže. Sjede dolů a na drsné podložce u podlahy se zastaví.','Kovové těleso vyšleme z vyvýšené plošiny směrem dolů. Po dopadu na měkkou podložku se neodrazí.','Kovový váleček se už pohybuje na vyvýšené části dráhy. U podlahy ho zastaví třecí doraz.']],
 ['B','K',[[8,20,30,0],[10,25,40,0],[15,30,50,0],[12,24,60,0]],
 ['Z vyvýšené plošiny vrhneme kovové těleso směrem dolů. Porovnáme okamžik vrhu a okamžik těsně před dopadem.','Kovový váleček opustí konec skluzu nad zemí s nenulovou rychlostí. Sledujeme ho znovu těsně před dopadem.','Kovové závaží už na začátku pádu má určitou rychlost. Podruhé ho měříme těsně nad zemí.']],
 ['B','P',[[3,0,5,2],[5,0,12,3],[6,0,15,8],[8,0,20,8]],
 ['Kovový jezdec je na rampě už v pohybu. Na drsném úseku níž po rampě zastaví ještě nad podlahou.','Kovové závaží klouže z vyšší plošiny po žlabu. Třecí brzda na nižší plošině je zastaví.','Kovový váleček sjíždí po dráze z vyššího patra. Třením se zastaví na plošině nad zemí.']],
 ['B','B',[[8,12,8,3],[10,15,12,4],[12,16,18,8],[15,20,22,10]],
 ['Kovový jezdec klouže po rampě, na níž působí tření. Porovnáme jeho pohyb u dvou značek v různých výškách.','Kovové závaží se pohybuje po šikmém skluzu. Sledujeme je na dvou místech mezi horní plošinou a zemí.','Kovový váleček se při zkoušce pohybuje po drsné nakloněné dráze. Zajímá nás bilance mezi horním a dolním čidlem.']]
];
const eq=(title,left,right,extra={})=>({title,left,right,...extra});
const add=a=>a.length>1?['+',...a]:a[0]??0;
const minus=(a,b)=>b.length?['-',add(a),add(b)]:add(a);
const half=['half'];
const termExpression=k=>k[0]==='K'?['*',half,'m',['^',inputs[k],2]]:['*','m','g',inputs[k]];
// Shared by all task types; keep the two states on separate lines on narrow displays.
const overview=[
 ['Úbytek mechanické energie','Q_{\\mathrm{vzniklé}}=E_{k1}+E_{p1}-\\left(E_{k2}+E_{p2}\\right)',true],
 ['Kinetická energie','E_k=\\frac{1}{2}\\cdot m\\cdot v^{2}'],
 ['Polohová energie','E_p=m\\cdot g\\cdot h'],
 ['Teplo připadající na těleso','Q=p_{\\mathrm{t}}\\cdot Q_{\\mathrm{vzniklé}}'],
 ['Teplo potřebné k ohřátí tělesa','Q=m\\cdot c\\cdot \\Delta t'],
 ['Podíl pro těleso a okolí','p_{\\mathrm{t}}+p_{\\mathrm{okolí}}=1']
];
const shut={K1:'Na začátku je těleso v klidu.',K2:'Na konci je těleso v klidu.',P1:'Počáteční bod je na nulové hladině.',P2:'Koncový bod je na nulové hladině.'};
const raw={
 v1:x=>'Na začátku je jeho rychlost '+x+'.', v2:x=>'Na konci sledovaného úseku má rychlost '+x+'.',
 h1:x=>'Počáteční výška nad nulovou hladinou je '+x+'.',h2:x=>'Koncová výška nad nulovou hladinou je '+x+'.',
 K1:x=>'Na začátku má kinetickou energii '+x+'.',K2:x=>'Na konci má kinetickou energii '+x+'.',
 P1:x=>'Na začátku má vůči nulové hladině polohovou energii '+x+'.',P2:x=>'Na konci má vůči nulové hladině polohovou energii '+x+'.',
 m:x=>'Těleso má hmotnost '+x+'.',c:x=>'Jeho měrná tepelná kapacita je '+x+'.',
 loss:x=>'Mechanická energie tělesa celkem klesne o '+x+'.',
 p:x=>x==='100 %'?'Pro výpočet předpokládejte, že všechen úbytek mechanické energie ohřeje těleso.':'Předpokládejte, že na ohřev tělesa připadne '+x+' z tohoto úbytku.',
 po:x=>'Na ohřev okolí připadne '+x+' z úbytku mechanické energie.',
 Q:x=>'Na ohřev tělesa připadne '+x+' tepla.',dT:x=>'Teplota tělesa stoupne o '+x+'.',g:x=>'Počítejte s tíhovým zrychlením '+x+'.'
};
function create([start,end,rows,stories],typeIndex,shares){
 const a=strengths[start].map(k=>k+'1'),b=strengths[end].map(k=>k+'2'),active=[...a,...b],zeros=terms.filter(k=>!active.includes(k)),hasP=active.some(k=>k.startsWith('P'));
 const keys=active.map(k=>inputs[k]);
 const quantities=Object.fromEntries(['m',...keys,...active,...(hasP?['g']:[]),'loss',...(shares?['p','po']:[]),'Q','c','dT'].map(k=>[k,base[k]]));
 const title=a.map(k=>plain[k]).join(' + ')+(b.length?' − '+(b.length>1?'('+b.map(k=>plain[k]).join(' + ')+')':plain[b[0]]):' − 0');
 const termEquations=active.map(k=>eq(base[k].name,k,termExpression(k)));
 // First expand only the energy terms present in the two states, then factor out the same mass.
 const perTerm=k=>k[0]==='K'?['*',half,['^',inputs[k],2]]:['*','g',inputs[k]];
 const perMass=minus(a.map(perTerm),b.map(perTerm));
 const expanded=minus(a.map(termExpression),b.map(termExpression));
 const thermal=['*','m','c','dT'];
 const partition=x=>shares?['*','p',x]:x;
 const result=shares?['*',['/','p','c'],perMass]:['/',perMass,'c'];
 const temperature=eq('Změna teploty bez znalosti hmotnosti','dT',result,{cost:active.length+(shares?3:2),display:false,balance:true,steps:[
   {note:'Teplo připadající na těleso dosadíme do vztahu pro jeho ohřev.',left:thermal,right:partition('loss')},
   {note:'Za úbytek mechanické energie dosadíme jen nenulové členy obou stavů.',left:thermal,right:partition(minus(a,b))},
   {note:'Dosadíme vztahy pro kinetickou a polohovou energii podle toho, které členy v bilanci zůstaly.',left:thermal,right:partition(expanded)},
   {note:'Ze všech členů na pravé straně vytkneme stejnou hmotnost tělesa.',left:thermal,right:partition(['*','m',perMass])},
   {note:'Obě strany vydělíme hmotností tělesa. Hmotnost se vykrátí, takže ji k výpočtu změny teploty nepotřebujeme.',left:['*','c','dT'],right:partition(perMass)},
   {note:'Obě strany vydělíme měrnou tepelnou kapacitou tělesa.',left:'dT',right:result}
 ]});
 const equations=[temperature,...termEquations,eq('Bilance pro tuto úlohu','loss',minus(a,b)),
  ...(shares?[eq('Podíly pro těleso a okolí dají dohromady jeden celek',['+','p','po'],1)]:[]),
  eq(shares?'Část vzniklého tepla připadá na těleso':'Všechen úbytek mechanické energie připadá na těleso','Q',partition('loss')),
  eq('Energie přijatá tělesem při ohřevu','Q',['*','m','c','dT'])];
 return {
  id:'balance-'+start+'-'+end,title,quantities,equations,shares,active,zeros, hiddenQuantities:['m'],
  balanceIntro:{equation:overview[0][1],
   zeroFormula:zeros.map(k=>base[k].tex+'=0').join(',\\quad '),
   reason:[...new Set(zeros.map(k=>!hasP&&k[0]==='P'?'Celý sledovaný pohyb je v nulové hladině.':shut[k]))].join(' ')},
  ...(hasP?{constants:{g:10}}:{}),
  sets:shares?[[...keys,'p','c'],active,[...keys,'po','c'],[...active,'p'],['loss','po'],[...keys,'c','dT']]:[[...keys,'c'],active,[...keys,'dT'],[...active.slice(0,-1),'Q']],
  targets:shares?['dT','loss','dT','Q','Q','p']:['dT','loss','c',active.at(-1)],
  sample(i){
   const [vv1,v2,h0,h2]=rows[i%rows.length];
   const v1=start==='P'?0:vv1,h1=start==='K'?0:h0;
   const j=i%8,m=[.25,.4,.75,1.2,.35,.5,1.25,1.6][j],c=[400,450,400,500,450,400,500,400][j];
   const v={m,g:10,v1,v2,h1,h2,K1:m*v1*v1/2,K2:m*v2*v2/2,P1:m*10*h1,P2:m*10*h2,c};
   const loss=v.K1+v.P1-v.K2-v.P2;
   let Q=loss;
   if(shares){
    const p=[1,.5,.75,.4,.8,.625,.25,.6][(i+typeIndex)%8];
    Object.assign(v,{p,po:1-p});Q*=p;
   }
   Object.assign(v,{loss,Q,dT:Q/(m*c)});
   return {scene:i%stories.length,values:Object.fromEntries(Object.keys(quantities).map(k=>[k,v[k]]))};
  },
  story(known,show,i){
   const parts=[stories[i]];
   if(hasP)parts.push('Polohovou energii počítejte vzhledem k úrovni země nebo podlahy.');
   const air=start==='P'&&(end==='K'||end==='B')||start==='B'&&end==='K';
   if(air)parts.push('Během letu na těleso působí odpor vzduchu.');
   if(start==='K'&&end==='K'||start==='K'&&end==='0')parts.push('Za nulovou hladinu polohové energie zvolíme úroveň vodorovné dráhy.');
   for(const k of Object.keys(raw))if(known.includes(k))parts.push(raw[k](show(k)));
   if(!shares)parts.push('Pro výpočet předpokládejte, že celý úbytek mechanické energie ohřeje těleso.');
   if(shares&&air&&known.includes('p')&&show('p')==='100 %')parts.push('Ve skutečnosti se ohřívá i okolní vzduch.');
   if(shares&&!known.includes('p')&&(known.includes('po')||known.includes('c')||known.includes('dT')||known.includes('Q')))parts.push('Úbytek mechanické energie se v tomto modelu rozdělí mezi těleso a okolí.');
   return parts.join(' ');
  },
  validate(v){
   const e=(k)=>!active.includes(k)?0:v[k]??(
    k[0]==='K'&&v.m>0&&v[inputs[k]]>0?v.m*v[inputs[k]]**2/2:
    k[0]==='P'&&v.m>0&&v[inputs[k]]>0?v.m*v.g*v[inputs[k]]:undefined);
   const x=terms.map(e);
   const specific=terms.map(k=>!active.includes(k)?0:Number.isFinite(v[inputs[k]])?(k[0]==='K'?v[inputs[k]]**2/2:v.g*v[inputs[k]]):undefined);
   const nonPositive=x=>x.every(Number.isFinite)&&x[0]+x[1]<=x[2]+x[3];
   if(nonPositive(x)||nonPositive(specific))return 'Konečná mechanická energie musí být menší než počáteční.';
   if(start==='P'&&end==='B'||start==='P'&&end==='P'||start==='B'&&end==='P'||start==='B'&&end==='B'){
    if(v.h1!==undefined&&v.h2!==undefined&&v.h1<=v.h2||x[1]!==undefined&&x[3]!==undefined&&x[1]<=x[3])return 'V tomto příkladu musí být koncová výška menší než počáteční.';
   }
   if(start==='K'&&end==='B'&&v.v1!==undefined&&v.v2!==undefined&&v.v1<=v.v2)return 'Při výjezdu do kopce musí těleso zpomalit.';
   return null;
  }
 };
}
root.HeatMechanical=school.map((x,i)=>create(x,i,true));
root.HeatMechanicalWithoutShares=school.map((x,i)=>create(x,i,false));
const tex=k=>root.HeatEngine.tex(k,key=>base[key].tex);
const initial=tex(add(terms.slice(0,2).map(termExpression)));
const final=tex(add(terms.slice(2).map(termExpression)));
root.HeatMechanicalOverview=[...overview,
 ['Bilance po dosazení obou vzorců',
  '\\begin{gathered}Q_{\\mathrm{vzniklé}}='+initial+'\\\\-\\left('+final+'\\right)\\end{gathered}',true]
];
root.HeatMechanicalOverviewWithoutShares=root.HeatMechanicalOverview
 .filter((_,i)=>i!==5)
 .map((row,i)=>i===3?[row[0],'Q=Q_{\\mathrm{vzniklé}}']:row);
})(globalThis);
