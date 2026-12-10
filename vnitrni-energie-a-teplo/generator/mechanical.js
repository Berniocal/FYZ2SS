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
 P1:q('Počáteční potenciální energie','E_{p1}','J',{ask:'počáteční potenciální energii'}),
 P2:q('Koncová potenciální energie','E_{p2}','J',{ask:'koncovou potenciální energii'}),
 loss:q('Celkový úbytek mechanické energie','Q_{\\mathrm{vzniklé}}','J',{question:'Kolik mechanické energie se celkem přeměnilo na vnitřní energii?'}),
 p:q('Podíl pro těleso','p_{\\mathrm{t}}','',{storyUnit:'%',answerUnit:'%',min:.000001,max:1,ask:'podíl pro těleso'}),
 po:q('Podíl pro okolí','p_{\\mathrm{okolí}}','',{storyUnit:'%',answerUnit:'%',min:0,max:1,ask:'podíl pro okolí'}),
 Q:q('Teplo připadající na těleso','Q','J',{question:'Kolik tepla připadne na těleso?',ask:'teplo připadající na těleso'}),
 c:q('Měrná tepelná kapacita tělesa','c','J/(kg·K)',{ask:'měrnou tepelnou kapacitu tělesa'}),
 dT:q('Změna teploty tělesa','\\Delta t','K',{question:'O kolik stupňů se těleso ohřeje?',answerUnit:'°C',ask:'změnu teploty tělesa'})
};
const terms=['K1','P1','K2','P2'], plain={K1:'Eₖ₁',P1:'Eₚ₁',K2:'Eₖ₂',P2:'Eₚ₂'}, inputs={K1:'v1',P1:'h1',K2:'v2',P2:'h2'};
const strengths={K:['K'],P:['P'],B:['P','K'],0:[]};
const school=[
 ['K','0',[[8,0,0,0],[12,0,0,0],[15,0,0,0],[20,0,0,0]],
 ["Puk po střele klouže po vodorovném betonu a třením se zastaví.", "Model vláčku zabrzdí na rovné koleji až do zastavení.", "Prázdný vozík při jízdě po dílně narazí na gumový doraz a zůstane stát."]],
 ['K','K',[[10,5,0,0],[15,5,0,0],[12,8,0,0],[16,12,0,0]],
 ["Hokejový puk přejede z hladkého ledu na drsnější plochu. Zpomalí, ale klouže dál.", "Autíčko na rovné trati přibrzdí. Porovnejte jeho pohyb před brzděním a po něm.", "Po mokrém hřišti klouže gumový míč. Na sušším úseku zpomalí, ale nezastaví se."]],
 ['P','0',[[0,0,6,0],[0,0,10,0],[0,0,15,0],[0,0,22.5,0]],
 ["Kladivo vypadne dělníkovi z lešení. Po dopadu na zem se neodrazí.", "Při opravě střechy se uvolní taška a spadne na trávník, kde zůstane ležet.", "Ze zábradlí spadne ocelový zámek. Dopadne bez odrazu."]],
 ['P','P',[[0,0,5,2],[0,0,12,3],[0,0,18,8],[0,0,25,5]],
 ["Při vykládce se na horní plošině uvolní krabice s nářadím. Sklouzne po žlabu do nižšího patra, kde se zastaví.", "Z vyvýšeného otvoru sklouzne po svahu kus ledu na níže položenou terasu a zastaví se.", "Autíčko se rozjede z klidu po modelové dráze a na níže položeném patře zastaví."]],
 ['P','K',[[0,16,24,0],[0,20,30,0],[0,25,40,0],[0,30,60,0]],
 ["Ze střechy odpadne kus ledu. Porovnejte okamžik, kdy se uvolnil, a okamžik těsně před dopadem.", "Z okna při úklidu vypadne klíč. Sledujte jeho pád jen do okamžiku těsně před dotykem se zemí.", "Cvičný míček pustíme z ochozu. Zajímá nás pohyb od uvolnění až těsně nad zem."]],
 ['K','P',[[12,0,0,4],[10,0,0,2],[15,0,0,8],[20,0,0,15]],
 ["Vozík vjede z podlahy na nájezd a zastaví dřív, než dosáhne vrcholu.", "Míček se po odpalu kutálí do kopce, až se na chvíli zastaví.", "Model vláčku při jízdě z roviny vjede do stoupání a zastaví."]],
 ['P','B',[[0,10,30,20],[0,14,40,24],[0,18,48,25],[0,20,60,25]],
 ["Míč spadne z lávky. Jeho pohyb porovnejte při uvolnění a při průletu kolem zábradlí o patro níže.", "Při zkoušce pustíme z ochozu míč. Druhý údaj odečteme, když míč mine značku na stěně.", "Při pokusu pustíme tenisový míček z balkonu. Druhý stav zachytí kamera pod balkonem ještě před dopadem."]],
 ['K','B',[[12,6,0,3],[16,8,0,5],[20,10,0,8],[15,5,0,6]],
 ["Autíčko vjede z podlahy na rampu. U horní značky ještě jede, ale už pomaleji.", "Míček vyjede z roviny po mírném kopci vzhůru. Porovnejte jeho pohyb na úpatí a u značky výš ve svahu.", "Prázdný vozík vyjíždí ze skladu po nájezdu a zpomaluje. Sledujte ho od podlahy skladu po značku na nájezdu."]],
 ['B','0',[[6,0,3,0],[10,0,5,0],[12,0,4,0],[8,0,10,0]],
 ["Nářadí se po střeše sesune k okapu, spadne a dopadne bez odrazu. Sledujte ho od chvíle, kdy už po střeše klouže.", "Autíčko sjede z police po žlabu a na koberci pod ní zastaví. Na horním konci žlabu už se pohybuje.", "Při opravě okapu spadne uvolněná část nářadí do měkké zeminy. První údaj platí ve chvíli, kdy se nářadí už pohybuje těsně u střechy."]],
 ['B','K',[[8,20,30,0],[10,25,40,0],[15,30,50,0],[12,24,60,0]],
 ["Z lávky hodíme míč šikmo dolů. Jeho pohyb porovnejte při hodu a těsně před dopadem.", "Kus ledu sjede ze střechy a padá dál. Porovnejte okamžik, kdy opustil okap, a okamžik těsně nad zemí.", "Míček sjede po šikmé desce u zábradlí. Druhý údaj platí těsně před tím, než míček dopadne na zem."]],
 ['B','P',[[3,0,6,2],[5,0,12,3],[6,0,15,8],[8,0,20,8]],
 ["Krabice s nářadím už klouže po vykládacím žlabu. Na nižší plošině ji zastaví gumová podložka.", "Autíčko vjede z vyššího patra modelové dráhy do klesání. Na spodní plošině zastaví o doraz.", "Kus ledu se sesouvá ze svahu. Na níže položené terase ho zastaví drsný povrch."]],
 ['B','B',[[8,11,8,3],[10,14,12,4],[12,16,18,8],[15,20,22,10]],
 ["Prázdný vozík sjíždí po drsné rampě. Porovnejte jeho pohyb u horní a dolní značky.", "Krabice klouže po vykládacím žlabu. Ještě za jízdy projede kolem dvou značek v různých výškách.", "Autíčko jede z kopce po modelové trati. Na klesajícím úseku porovnejte stav, kdy míjí první značku, se stavem u druhé značky."]]
];
// Effective sample properties for each scenario, in J/(kg·K) and kg.
const sampleMaterial=[
 [[1600,.16],[500,1.2],[500,12]], // puck, model train, workshop cart
 [[1600,.16],[1400,.3],[1800,.5]], // puck, plastic model car, rubber ball
 [[460,.8],[850,3],[460,.25]], // hammer, clay roof tile, steel padlock
 [[500,15],[2100,2],[1400,.3]], // tool crate, ice, plastic model car
 [[2100,1.2],[460,.05],[1800,.15]], // ice, steel key, practice ball
 [[500,12],[1500,.045],[500,1.2]], // cart, golf ball, model train
 [[1800,.45],[1800,.45],[1800,.058]], // inflated balls, tennis ball
 [[1400,.3],[1800,.45],[500,12]], // plastic model car, ball, cart
 [[460,.8],[1400,.3],[460,.8]], // steel tools, plastic model car, steel tools
 [[1800,.45],[2100,1.2],[1800,.15]], // ball, ice, ball
 [[500,15],[1400,.3],[2100,2]], // tool crate, plastic model car, ice
 [[500,12],[900,3],[1400,.3]] // cart, crate, plastic model car
];
const eq=(title,left,right,extra={})=>({title,left,right,...extra});
const add=a=>a.length>1?['+',...a]:a[0]??0;
const minus=(a,b)=>b.reduce((sum,last)=>['-',sum,last],add(a));
const half=['half'];
const termExpression=k=>k[0]==='K'?['*',half,'m',['^',inputs[k],2]]:['*','m','g',inputs[k]];
const overall='Q_{\\mathrm{vzniklé}}=E_{p1}+E_{k1}-\\left(E_{k2}+E_{p2}\\right)';
const distributed='Q_{\\mathrm{vzniklé}}=E_{p1}+E_{k1}-E_{k2}-E_{p2}';
const heat='Q=m\\cdot c\\cdot \\Delta t';
const bodyShare='Q=p_{\\mathrm{t}}\\cdot Q_{\\mathrm{vzniklé}}';
const shut={K1:'Na začátku je těleso v klidu.',K2:'Na konci je těleso v klidu.',P1:'Počáteční bod je na nulové hladině.',P2:'Koncový bod je na nulové hladině.'};
const raw={
 v1:x=>'Na začátku je jeho rychlost '+x+'.', v2:x=>'Na konci sledovaného úseku má rychlost '+x+'.',
 h1:x=>'Počáteční výška nad nulovou hladinou je '+x+'.',h2:x=>'Koncová výška nad nulovou hladinou je '+x+'.',
 K1:x=>'Na začátku má kinetickou energii '+x+'.',K2:x=>'Na konci má kinetickou energii '+x+'.',
 P1:x=>'Na začátku má vůči nulové hladině potenciální energii '+x+'.',P2:x=>'Na konci má vůči nulové hladině potenciální energii '+x+'.',
 m:x=>'Těleso má hmotnost '+x+'.',c:x=>'Jeho měrná tepelná kapacita je '+x+'.',
 loss:x=>'Mechanická energie tělesa celkem klesne o '+x+'.',
 p:x=>x==='100 %'?'Pro výpočet předpokládejte, že všechen úbytek mechanické energie ohřeje těleso.':'Předpokládejte, že na ohřev tělesa připadne '+x+' z tohoto úbytku.',
 po:x=>'Na ohřev okolí připadne '+x+' z úbytku mechanické energie.',
 Q:x=>'Na ohřev tělesa připadne '+x+' tepla.',dT:x=>'Teplota tělesa stoupne o '+x+'.',g:x=>'Počítejte s tíhovým zrychlením '+x+'.'
};
function create([start,end,rows,stories],typeIndex,shares){
 const a=strengths[start].map(k=>k+'1'),b=(end==='B'?['K','P']:strengths[end]).map(k=>k+'2'),active=[...a,...b],zeros=terms.filter(k=>!active.includes(k)),hasP=active.some(k=>k.startsWith('P'));
 const keys=active.map(k=>inputs[k]);
 const quantities=Object.fromEntries(['m',...keys,...active,...(hasP?['g']:[]),'loss',...(shares?['p','po','Q']:[]),'c','dT'].map(k=>[k,base[k]]));
 const title=a.map(k=>plain[k]).join(' + ')+(b.length?' − '+(b.length>1?'('+b.map(k=>plain[k]).join(' + ')+')':plain[b[0]]):' − 0');
 const termEquations=active.map(k=>eq(base[k].name,k,termExpression(k)));
 // First expand only the energy terms present in the two states, then factor out the same mass.
 const perTerm=k=>k[0]==='K'?['*',half,['^',inputs[k],2]]:['*','g',inputs[k]];
 const perMass=minus(a.map(perTerm),b.map(perTerm));
 const expanded=minus(a.map(termExpression),b.map(termExpression));
 const thermal=['*','m','c','dT'];
 const partition=x=>shares?['*','p',x]:x;
 const result=shares?['*',['/','p','c'],perMass]:['/',perMass,'c'];
 const energyTerms=minus(a,b);
 const temperature=eq('Změna teploty bez znalosti hmotnosti','dT',result,{cost:active.length+(shares?3:2),display:false,balance:true,steps:[
   ...(shares?[{note:'Do vztahu pro ohřev dosadíme část vzniklého tepla, která ohřívá těleso.',left:thermal,right:partition('loss')}]:[]),
   {note:shares?'Za vzniklé teplo dosadíme nenulové členy bilance.':'Ohřev tělesa odpovídá úbytku mechanické energie. Zapíšeme nenulové členy bilance.',left:thermal,right:partition(energyTerms)},
   {note:'Dosadíme vztahy pro kinetickou a potenciální energii.',left:thermal,right:partition(expanded)},
   {note:'Na pravé straně vytkneme hmotnost tělesa.',left:thermal,right:partition(['*','m',perMass])},
   {note:'Obě strany vydělíme hmotností tělesa. Hmotnost se vykrátí, takže ji k výpočtu změny teploty nepotřebujeme.',left:['*','c','dT'],right:partition(perMass)},
   {note:'Obě strany vydělíme měrnou tepelnou kapacitou tělesa.',left:'dT',right:result}
 ]});
 const equations=[temperature,...termEquations,eq('Bilance pro tuto úlohu','loss',energyTerms),
  ...(shares?[
   eq('Podíly pro těleso a okolí dají dohromady jeden celek',['+','p','po'],1),
   eq('Část vzniklého tepla připadá na těleso','Q',partition('loss'))
  ]:[]),
  eq('Energie přijatá tělesem při ohřevu',shares?'Q':'loss',thermal)];

 return {
  id:'balance-'+start+'-'+end,title,quantities,equations,shares,active,zeros, hiddenQuantities:['m'],
  balanceIntro:{equation:overall,distributed,energyTerms,
   zeroFormula:zeros.map(k=>base[k].tex+'=0').join(',\\quad '),
   reason:[...new Set(zeros.map(k=>!hasP&&k[0]==='P'?'Celý sledovaný pohyb je v nulové hladině.':shut[k]))].join(' ')},
  ...(hasP?{constants:{g:10}}:{}),
  sets:shares?[[...keys,'p','c'],active,[...keys,'po','c'],[...active,'p'],['loss','po'],[...keys,'c','dT']]:[[...keys,'c'],active,[...keys,'dT'],[...active.slice(0,-1),'loss']],
  targets:shares?['dT','loss','dT','Q','Q','p']:['dT','loss','c',active.at(-1)],
  sample(i){
   const [vv1,v2,h0,h2]=rows[i%rows.length];
   const v1=start==='P'?0:vv1,h1=start==='K'?0:h0;
   const scene=i%stories.length,[c,m]=sampleMaterial[typeIndex][scene];
   const v={m,g:10,v1,v2,h1,h2,K1:m*v1*v1/2,K2:m*v2*v2/2,P1:m*10*h1,P2:m*10*h2,c};
   const loss=v.K1+v.P1-v.K2-v.P2;
   let Q=loss;
   if(shares){
    const p=[1,.5,.75,.4,.8,.625,.25,.6][(i+typeIndex)%8];
    Object.assign(v,{p,po:1-p});Q*=p;
   }
   Object.assign(v,{loss,Q,dT:Q/(m*c)});
   return {scene,values:Object.fromEntries(Object.keys(quantities).map(k=>[k,v[k]]))};
  },
  story(known,show,i){
   const parts=[stories[i]];
   if(hasP&&(known.includes('h1')||known.includes('h2')))parts.push('Výšky měřte od země nebo podlahy.');
   const air=start==='P'&&(end==='K'||end==='B')||start==='B'&&end==='K';
   if(air)parts.push('Během letu na těleso působí odpor vzduchu.');
   for(const k of Object.keys(raw))if(known.includes(k))parts.push(raw[k](show(k)));
   if(!shares)parts.push('Předpokládejte, že celý úbytek mechanické energie ohřeje těleso.');
   if(shares&&!known.includes('p')&&(known.includes('po')||known.includes('c')||known.includes('dT')||known.includes('Q')))parts.push('Úbytek mechanické energie se v tomto modelu rozdělí mezi těleso a okolí.');
   if(known.includes('c')&&sampleMaterial[typeIndex][i][0]===2100)parts.push('Led při tom netaje.');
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
const initial=tex(add(['P1','K1'].map(termExpression)));
const final=tex(add(['K2','P2'].map(termExpression)));
const full='\\begin{aligned}'
  +tex('loss')+'&='+initial+'\\\\&-\\left('+final+'\\right)\\end{aligned}';
const combined='\\begin{aligned}m\\cdot c\\cdot\\Delta t&=p_{\\mathrm{t}}\\cdot\\Bigl['+initial+'\\\\&\\quad-'+final.replace(' + ',' - ')+'\\Bigr]\\end{aligned}';
const overview=[
 ['Vzniklé teplo z úbytku mechanické energie',overall,true],
 ['Kinetická energie','E_k=\\frac{1}{2}\\cdot m\\cdot v^{2}'],
 ['Potenciální energie','E_p=m\\cdot g\\cdot h'],
 ['Bilance po dosazení obou vzorců',full,true],
 ['Teplo potřebné k ohřátí tělesa',heat]
];
root.HeatMechanicalOverviewWithoutShares=overview;
root.HeatMechanicalOverview=[...overview,
 ['Teplo připadající na těleso',bodyShare],
 ['Po dosazení za obě tepla',combined,true]
];
})(globalThis);
