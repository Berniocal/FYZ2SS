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
 ["Puk po střele klouže po rovném betonu, až se třením zastaví.", "Model vláčku zabrzdí na rovné koleji až do zastavení.", "Prázdný vozík při jízdě po dílně narazí na gumový doraz a zůstane stát."]],
 ['K','K',[[10,5,0,0],[15,5,0,0],[12,8,0,0],[16,12,0,0]],
 ["Hokejový puk přejede z hladkého ledu na drsnější plochu. Zpomalí, ale klouže dál.", "Autíčko na rovné trati přibrzdí a jede dál.", "Po mokrém hřišti klouže gumový míč. Na sušším úseku zpomalí, ale nezastaví se."]],
 ['P','0',[[0,0,6,0],[0,0,10,0],[0,0,15,0],[0,0,22.5,0]],
 ["Kladivo vypadne dělníkovi z lešení. Po dopadu na zem se neodrazí.", "Při opravě střechy se uvolní taška a spadne na trávník, kde zůstane ležet.", "Ze zábradlí spadne ocelový zámek. Dopadne bez odrazu."]],
 ['P','P',[[0,0,5,2],[0,0,12,3],[0,0,18,8],[0,0,25,5]],
 ["Při vykládce se na horní plošině uvolní krabice s nářadím. Sklouzne po žlabu do nižšího patra, kde se zastaví.", "Z vyvýšeného otvoru sklouzne po svahu kus ledu na níže položenou terasu a zastaví se.", "Autíčko se rozjede z klidu po modelové dráze a na níže položeném patře zastaví."]],
 ['P','K',[[0,16,24,0],[0,20,30,0],[0,25,40,0],[0,30,60,0]],
 ["Ze střechy odpadne kus ledu. Porovnejte okamžik, kdy se uvolnil, a okamžik těsně před dopadem.", "Při úklidu vypadne z okna klíč. Rychlost změříme těsně nad zemí.", "Cvičný míček pustíme z ochozu. Snímač změří jeho rychlost těsně nad zemí."]],
 ['K','P',[[12,0,0,4],[10,0,0,2],[15,0,0,8],[20,0,0,15]],
 ["Vozík vjede z podlahy na nájezd a zastaví dřív, než dosáhne vrcholu.", "Míček se po odpalu kutálí do kopce, až se na chvíli zastaví.", "Model vláčku při jízdě z roviny vjede do stoupání a zastaví."]],
 ['P','B',[[0,10,30,20],[0,14,40,24],[0,18,48,25],[0,20,60,25]],
 ["Z lávky pustíme míč, který pak proletí kolem zábradlí o patro níž.", "Z ochozu pustíme míč. Při pádu mine níže položenou značku na stěně.", "Tenisový míček pustíme z balkonu. Kamerou ho zachytíme pod balkonem ještě před dopadem."]],
 ['K','B',[[12,6,0,3],[16,8,0,5],[20,10,0,8],[15,5,0,6]],
 ["Autíčko vjede z podlahy na rampu. U horní značky ještě jede, ale už pomaleji.", "Míček vyjede z roviny do kopce a ještě za pohybu mine značku ve svahu.", "Prázdný vozík vyjede ze skladu po nájezdu. Kolem značky nahoře projede pomaleji."]],
 ['B','0',[[6,0,3,0],[10,0,5,0],[12,0,4,0],[8,0,10,0]],
 ["Po střeše klouže kus nářadí. Přejede přes okap a po dopadu zůstane ležet.", "Autíčko sjede z police po žlabu a na koberci pod ní zastaví. Na horním konci žlabu už se pohybuje.", "Kus nářadí klouže k okraji střechy. Spadne do měkké zeminy, kde se zastaví."]],
 ['B','K',[[8,20,30,0],[10,25,40,0],[15,30,50,0],[12,24,60,0]],
 ["Z lávky hodíme míč šikmo dolů. Rychlost určíme při hodu i těsně nad zemí.", "Kus ledu sjede ze střechy. Jeho rychlost určíme u okapu a těsně nad zemí.", "Míček sjede po šikmé desce u zábradlí. Porovnejte okamžik, kdy opustí desku, a okamžik těsně před dopadem."]],
 ['B','P',[[3,0,6,2],[5,0,12,3],[6,0,15,8],[8,0,20,8]],
 ["Krabice s nářadím už klouže po vykládacím žlabu. Na nižší plošině ji zastaví gumová podložka.", "Autíčko vjede z vyššího patra modelové dráhy do klesání. Na spodní plošině zastaví o doraz.", "Kus ledu se sesouvá ze svahu. Na níže položené terase ho zastaví drsný povrch."]],
 ['B','B',[[8,11,8,3],[10,14,12,4],[12,16,18,8],[15,20,22,10]],
 ["Prázdný vozík sjíždí po drsné rampě. Projede kolem horní i dolní značky.", "Krabice klouže po vykládacím žlabu. Ještě za jízdy projede kolem dvou značek v různých výškách.", "Autíčko sjíždí po modelové trati. V kopci za jízdy mine dvě značky."]]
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
// Additional settings for the same twelve energy balances. Optional tuple: v₁, v₂, h₁, h₂.
const contexts=[
 [
  ["Tréninkový jezdec na kole na rovině zabrzdí až do zastavení. Uvažujte ohřev kola a jezdce jako celku.",3500,80],
  ["Curlingový kámen se po vypuštění sám zastaví na vodorovném ledě.",790,19,[5,0,0,0]],
  ["Po hladké podlaze v hale se rozjede ocelová deska. Třením se zastaví.",460,12,[4,0,0,0]],
  ["Gumový terč klouže po vodorovné dráze a na hrubé podložce se zastaví.",1600,0.3],
  ["Sáňky na rovném dojezdu za kopcem vjedou do měkkého sněhu a zastaví.",1500,5],
  ["Tréninkový kotouč při hodu sklouzne po umělém povrchu a zastaví.",900,1.5],
  ["Plastová přepravka klouže po podlaze. Po chvíli se třením zastaví.",1750,4,[6,0,0,0]]
 ],
 [
  ["Na rovné dráze zabrzdí zásobovací vozík, ale nezastaví.",500,55,[6,2,0,0]],
  ["Gumový tréninkový míček po podání klouže po vodorovném hřišti a na drsnějším úseku zpomalí.",1800,0.5],
  ["Plastové saně se na rovném dojezdu ve sněhu zpomalí a pokračují dál.",1750,5],
  ["Na sklu klouže po rovině kovový zkušební kotouč. Na pásu s matným povrchem zpomalí.",460,0.6,[6,3,0,0]],
  ["Osobní auto na rovině před křižovatkou přibrzdí, ale dál jede. Pro ohřev uvažujte auto jako celek.",500,1200],
  ["Po vodorovné ledové ploše klouže tréninkový kámen. Na hrubším ledě zpomalí.",790,19,[5,2,0,0]],
  ["Po umělém trávníku klouže gumový kotouč. Na gumové rohoži zpomalí.",1600,0.2]
 ],
 [
  ["Při opravě lampy spadne z plošiny ocelový montážní klíč. V měkké zemi se zastaví.",460,0.7],
  ["Z lešení se uvolní kus cihly. Dopadne na hromadu písku a zůstane ležet.",850,0.6],
  ["Při opravě lodžie vypadne hliníková spojka do trávy. Neodrazí se.",900,0.3],
  ["Z regálu spadne kus nerezové trubky do bedny s pískem a zastaví se.",500,1.3,[0,0,3,0]],
  ["Z ochozu pustíme plastový zkušební blok do síťky u podlahy. Síťka ho zastaví.",1400,1.5],
  ["Na stavbě vypadne z kapsy dělníka ocelová svěrka. Ve štěrku se zastaví.",460,0.4],
  ["V měřicí věži upustíme měděný kotouč na měkkou podložku, na níž zůstane ležet.",390,1.1]
 ],
 [
  ["Dřevěný špalek zůstane po sklouznutí po dřevěném žlabu ležet na nižší lávce.",1700,2,[0,0,7,3]],
  ["Hliníkový díl se uvolní na vyvýšeném podavači. Sjede do záchytného žlabu, kde se zastaví.",900,3,[0,0,4,1]],
  ["Sáňky pustíme z klidu na svahu. V hlubokém sněhu na nižší terase zůstanou stát.",1500,5],
  ["Gumový blok se uvolní v horní části zkušební rampy a na spodní plošině zastaví.",1600,2,[0,0,5,1]],
  ["Ocelová deska z klidu sklouzne po vykládací rampě do zarážky na nižší plošině.",460,12,[0,0,5,2]],
  ["Při montáži sjede plastový kryt z vyššího stanoviště na nižší plošinu a zastaví se.",1400,1.4,[0,0,6,2]],
  ["Břidlicová deska se uvolní na šikmé střeše. Ve žlabu na nižší úrovni zůstane stát.",750,2,[0,0,6,3]]
 ],
 [
  ["Z lávky pustíme gumový míček a změříme jeho rychlost těsně nad zemí.",1800,0.15,[0,12,16,0]],
  ["Na dvoře upustíme z lešení kus plastové trubky. Konečný stav posuzujeme těsně před dopadem.",1400,0.6,[0,13,16,0]],
  ["Z horního okna spadne lehký míč. Kamerou snímáme jeho pád až těsně nad zem.",1800,0.2,[0,12,20,0]],
  ["Z věže spadne šiška. Porovnejte její stav při uvolnění a těsně před dopadem.",1500,0.05,[0,11,25,0]],
  ["Z vysokého skladu upadne plastové víko. Rychlost změříme těsně nad podlahou.",1750,1.5,[0,14,23,0]],
  ["V hale zkusíme pustit otevřený deštník z ochozu. Rychlost změříme těsně nad podlahou.",1400,0.5,[0,7,14,0]],
  ["Z vyhlídky spadne gumový tréninkový disk. Rychlost nasnímáme těsně před dopadem na trávu.",1600,0.2,[0,14,18,0]]
 ],
 [
  ["Sáňky dojedou po rovině k protisvahu. Vyjedou kus do kopce, než se na okamžik zastaví.",1500,5],
  ["Gumový kotouč vyklouzne z rovné dráhy na šikmou desku a zastaví se.",1600,0.5,[8,0,0,2]],
  ["Nákladní vozík přejede ze dvora na rampu bez pohonu a zastaví se dřív než nahoře.",500,25,[8,0,0,2]],
  ["Malý model závodního auta vjede na nakloněnou dráhu. Motor už nezabírá a model zastaví.",1400,0.4,[10,0,0,2]],
  ["Po rovném úseku klouže gumový blok. Na navazující šikmině vyjede vzhůru a zastaví se.",1600,1.2,[8,0,0,2]],
  ["Tréninkový kámen na zkušební dráze přejede z roviny na mírné stoupání a zastaví se.",790,9,[5,0,0,0.8]],
  ["Na konci rovné koleje narazí volně jedoucí model na stoupání. Na chvíli se v něm zastaví.",500,2,[8,0,0,2]]
 ],
 [
  ["Z vršku vysoké tribuny pustíme gumový tréninkový míč, který pak proletí kolem nižšího ochozu.",1800,0.3,[0,10,26,17]],
  ["Z nákladové plošiny spadne plastová bedýnka a mine níže položenou rampu.",1750,0.9,[0,8,15,9]],
  ["V otevřené šachtě pustíme z horní lávky plastové víko. Ještě za pádu mine nižší průzor.",1750,1.2,[0,9,24,16]],
  ["Z lávky pustíme kus ledu. Jeho rychlost snímáme u značky na pilíři nad zemí.",2100,0.8,[0,12,26,16]],
  ["Z ochozu tělocvičny pustíme volejbalový míč. Ještě ve vzduchu mine značku na stěně.",1800,0.27,[0,8,12,7]],
  ["Z horního balkonu vypadne látkový míček. O něco níž prolétne kolem parapetu.",1400,0.12,[0,7,14,9]],
  ["Při pokusu pustíme z vyhlídky šišku. Rychlost změří čidlo ještě vysoko nad zemí.",1500,0.06,[0,9,25,16]]
 ],
 [
  ["Sáňky vjedou z roviny do protisvahu. U značky ve svahu ještě jedou.",1500,5],
  ["Vozík bez pohonu vyjede ze dvora na rampu. Kolem vjezdu do skladu ještě jede.",500,25,[8,4,0,2]],
  ["Model vláčku vyjede z rovné koleje na stoupání bez zapnutého motoru. Mine značku ještě za jízdy.",500,2,[8,4,0,2]],
  ["Gumový tréninkový kotouč klouže z podlahy na šikmou dráhu. U značky se ještě nezastavil.",1600,0.4,[8,3,0,2]],
  ["Dřevěný špalek vyklouzne z rovného stolu na šikmou fošnu a projede kolem značky nad stolem.",1700,1,[7,3,0,1.5]],
  ["Cyklista před kopcem přestane šlapat. U značky ve stoupání ještě jede. Ohřev kola a jezdce uvažujte dohromady.",3500,75],
  ["Ocelový kluzák přejede z rovné dráhy do stoupání. Kolem značky nahoře projede ještě za pohybu.",460,2,[8,4,0,1.5]]
 ],
 [
  ["Přepravka sjede z horní plošiny a dole se zastaví na gumové rohoži. Na začátku už klouže.",1750,3],
  ["Cihla sklouzne přes okraj zásobníku do písku. Začínáme ve chvíli, kdy se cihla už pohybuje.",850,2],
  ["Gumový kotouč klouže z vyššího patra dráhy. Ve spodní záchytné kapse se zastaví.",1600,0.5],
  ["Kus ledu už klouže po střeše. Po dopadu na sníh zůstane ležet.",2100,1.6],
  ["Dřevěná bedýnka klouže po vykládacím žlabu do zarážky u země.",1700,4],
  ["Uvolněná hliníková spojka sklouzne z rampy do písku pod ní. V písku zůstane ležet.",900,1.5],
  ["Tréninkový kluzák sjede ze zvýšené dráhy a zastaví na měkké podložce dole.",1400,2]
 ],
 [
  ["Z vyhlídky hodíme gumový míček dolů. Jeho rychlost změříme ještě těsně nad zemí.",1800,0.2],
  ["Z kovového skluzu vyletí kus plastové trubky. Porovnejte okamžik, kdy opustí skluz, a stav těsně nad zemí.",1400,0.6],
  ["Otevřené plastové víko strhne vítr z vysokého skladu. Porovnejte okamžik, kdy opustilo okraj, a stav těsně nad zemí.",1750,1.5],
  ["Z vyšší lávky hodíme látkový míček směrem k trávníku. Konečný stav posuzujeme těsně před dopadem.",1400,0.12],
  ["Gumový tréninkový disk vyletí z nakloněné dráhy na ochozu. Porovnejte jeho stav při opuštění dráhy a těsně nad podlahou.",1600,0.25,[8,16,20,0]],
  ["Kus ledu opustí okraj střešního skluzu a letí k zemi. Rychlost změříme u okraje a těsně před dopadem.",2100,1.4,[8,17,17,0]],
  ["Ze zkušebního žlabu vyletí lehká gumová koule. Kamerou ji zachytíme těsně před dopadem do písku.",1800,0.3,[7,16,16,0]]
 ],
 [
  ["Dřevěný špalek klouže po žlabu a na nižší lávce narazí do zarážky, která ho zastaví.",1700,1.5],
  ["Sáňky vjedou do klesajícího úseku už rozjeté. V měkkém sněhu na níže položené terase zastaví.",1500,5],
  ["Hliníkový díl klouže z vyššího podavače do nižší sběrné vany, kde zůstane stát.",900,3,[4,0,5,2]],
  ["Gumový kotouč klouže z horní plošiny po šikmé dráze. Na dolní polici zastaví.",1600,0.4,[5,0,5,1]],
  ["Ocelová deska sjíždí po žlabu. Na nižší plošině se opře o zarážku a zastaví se.",460,12,[4,0,6,2]],
  ["Plastová bedýnka už jede po nákladní rampě. Zastaví ji rohož na dolní plošině.",1750,3,[4,0,6,2]],
  ["Kus střešní krytiny klouže po střeše a v níže položeném žlabu zůstane ležet.",850,2,[4,0,8,4]]
 ],
 [
  ["Sáňky sjíždějí po udusaném sněhu. Minou obě značky, aniž by zastavily.",1500,5],
  ["Dřevěný špalek klouže drsným žlabem kolem dvou výškově oddělených značek.",1700,1.5,[5,8,8,4]],
  ["Nepoháněný vozík sjíždí po dlouhé rampě parkovacího domu a mine značku na každém z obou pater.",500,25],
  ["Plastová přepravka klouže po skluzu. Ještě za jízdy mine dvě čidla v různých výškách.",1750,3,[4,7,6,2]],
  ["Po zkušební dráze klesá ocelový kluzák. Rychlost snímáme u horního a dolního čidla.",460,2,[5,8,7,3]],
  ["Gumový kotouč sjíždí po šikmé dráze a projede kolem dvou značek ještě před koncem dráhy.",1600,0.45,[5,7,7,4]],
  ["Kus ledu sjíždí po drsné střeše. Ještě než opustí okap, mine značku nahoře i dole.",2100,1.3,[4,7,8,5]]
 ],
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
 v1:x=>'Zpočátku má rychlost '+x+'.', v2:x=>'Nakonec má rychlost '+x+'.',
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
 const cases=[...stories.map((text,j)=>[text,...sampleMaterial[typeIndex][j]]),...contexts[typeIndex]];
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
   const scene=i%cases.length,[,c,m,matchingRow]=cases[scene];
   const [vv1,v2,h0,h2]=matchingRow??rows[(i+Math.floor(i/cases.length))%rows.length];
   const v1=start==='P'?0:vv1,h1=start==='K'?0:h0;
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
   const [intro,c]=cases[i];
   const parts=[intro],seen=new Set(),has=k=>known.includes(k);
   const take=k=>{seen.add(k);return show(k);};
   if(typeIndex===0&&i===0&&has('v1')){
    parts[0]='Puk po střele klouže po rovném betonu rychlostí '+take('v1')+' a třením se zastaví.';
   }else if(has('v1')&&has('v2')&&!has('h1')&&!has('h2')){
    parts.push('Přitom se rychlost změní z '+take('v1')+' na '+take('v2')+'.');
   }else if(has('h1')||has('h2')){
    const stage=i=>has('h'+i)?'je ve výšce '+take('h'+i)+(has('v'+i)?' a má rychlost '+take('v'+i):''):
     has('v'+i)?'má rychlost '+take('v'+i):'';
    const from=stage(1),to=stage(2);
    if(from&&to)parts.push('Na začátku '+from+', na konci '+to+'.');
    else parts.push((from?'Na začátku ':'Na konci ')+(from||to)+'.');
    if(has('h1')&&has('h2'))parts.push('Obě výšky měřte od stejné úrovně.');
   }
   for(const k of ['m','v1','v2','K1','P1','K2','P2','loss','Q','dT'])if(has(k)&&!seen.has(k))parts.push(raw[k](take(k)));
   const air=start==='P'&&(end==='K'||end==='B')||start==='B'&&end==='K';
   if(air)parts.push('Při letu působí odpor vzduchu.');
   if(c===2100)parts.push('Led při tom netaje.');
   if(!shares)parts.push('Předpokládejte, že se celý úbytek mechanické energie projeví ohřátím tělesa.');
   else if(has('p')&&has('po'))parts.push('Z úbytku mechanické energie připadne '+take('p')+' na těleso a '+take('po')+' na okolí.');
   else if(has('p'))parts.push(raw.p(take('p')));
   else if(has('po'))parts.push(raw.po(take('po')));
   else if(has('c')||has('dT')||has('Q'))parts.push('Část energie ohřeje těleso, zbytek okolí.');
   if(has('c')&&has('g'))parts.push('Počítejte s měrnou tepelnou kapacitou '+take('c')+' a tíhovým zrychlením '+take('g')+'.');
   else if(has('c'))parts.push('Měrná tepelná kapacita tělesa je '+take('c')+'.');
   else if(has('g'))parts.push(raw.g(take('g')));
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
