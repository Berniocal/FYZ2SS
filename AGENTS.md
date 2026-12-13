# Generátor příkladů

Použij při tvorbě nebo úpravě výukových generátorů Jana Bernarda. Nejprve si otevři jeho aktuální [Trenažér fyziky](https://bernio.cz/trenazer/) a příbuzné počítadlo, například [rovnoměrný pohyb](https://bernio.cz/pocitadla/rovnopohyb.html) nebo [rovnoměrně zrychlený pohyb](https://bernio.cz/pocitadla/nerovpohyb.html). Z nich převezmi to, co funguje: konkrétní slovní situace, krátká čísla, malý počet ovládacích prvků a postup ve vzorcích.

## Zadání
- Než začneš kódovat, připrav pro záložku stručnou kartu: schválené výchozí vztahy a značky, povolené jednotky a velikosti vstupů, volitelná rozšíření s výchozím stavem a aspoň jeden vzor zadání s řešením. Vycházej z poslední schválené verze a ze školního zápisu; pokud Jan dodá vlastní seznam, použij jen jeho výchozí vztahy. Odvozené tvary patří do řešení, ne jako další nevyžádané vzorce do přehledu.
- Jeden souvislý český odstavec, klidně několik vět. Kontext, číselné údaje i otázka patří přímo do textu. Nepřidávej odrážky se známými, seznam značek ani zápis typu „a = …“.
- Piš příklad jako souvislou situaci: uveď aktéra nebo předmět rovnou s příslušnými údaji, sleduj děj v jeho pořadí a na konci polož přímou otázku. Údaje z různých stavů nespojuj jen proto, že jsou vedle sebe v seznamu. Je-li to přirozené, dej rychlost i čas do věty o rozjezdu, nebo hmotnost i teplotu do věty o vložení vzorku. Zkrať opakované názvy a vynech výplň, ale ponech všechny potřebné údaje i předpoklady. Přečti vygenerovaný odstavec nahlas: i při jiném výběru známých musí mít správný rod, vazby a pořadí.
- Střídej různé věrohodné situace, ne jen čísla ve stejné šabloně. Inspiruj se českými učebními příklady, ale texty piš vlastní. Řád čísel a jednotky ověř podle situace. Cílem je zhruba deset skutečně různých scénářů pro každý běžný režim, kde to dává fyzikálně smysl. Nezvyšuj počet jen přejmenováním předmětu. [Schválené sbírky](https://chatgpt.com/space/page_a4a23ae9673c81919bf323f7215045ee) ber pouze jako náměty; nepřebírej z nich znění, obrázky, řešení ani pouhé překlady. Zadání a čísla ověř přímo v generátoru.
- Vybírej zadání také podle skutečného výsledku: hodí se celá čísla, půlky, čtvrtiny, osminy, pětiny, desetiny i dvacetiny (například 0,125, 3,75 nebo 12,4). Nestav úlohy pořád na výsledcích 0,5 nebo 1; střídej náročnost a zachovej vícekrokové příklady. Přirozená přesnost fyzikálních konstant má přednost před zaokrouhlením na hezké číslo. Výsledky musejí skutečně vycházet z údajů v zadání.
- Vstupní údaje mají být fyzikálně přiměřené. Například 18 km/h a 4 s na cyklostezce, 45 otáček za minutu u singlu, stovky otáček za minutu při odstřeďování.

- Jednotku zadání vybírej podle situace: vhodná jsou přirozená celá čísla (obvykle jednotky až stovky) nebo krátká desetinná čísla. U vzdálenosti lze 200 cm, 20 dm či 2 m, ale místo 10 000 cm dej 100 m. Rychlost těles běžně střídej v m/s a km/h, zrychlení nech v m/s². U síly použij N, nebo kN, pokud to odpovídá měřítku. Konstanty a mikroskopické veličiny nech v jejich obvyklé jednotce a použij vědecký zápis. Respektuj specifické výjimky (např. střední kvadratickou rychlost molekul v m/s).

## Výběr veličin
- Automaticky dávej jen nejmenší potřebnou množinu nezávislých známých. Ruční výběr respektuj i při generování další úlohy.
- Jakmile veličinu lze jednoznačně dopočítat, opravdu zakaž její zaškrtávátko, ne pouze zvýrazni. Po odebrání známého údaje přepočítej dostupnost. Například známá obvodová rychlost a čas v rovnoměrném pohybu znamenají, že dráhu už nelze zvolit jako zadanou.
- Nezobrazuj vedle zadání duplicitní seznam dopočitatelných veličin, obecnou hlášku o všech veličinách ani tlačítko pro doplnění minima. Potřebná otázka už je v odstavci zadání.

## Ovládání a řešení
- Jedna hlavní akce „Nový příklad“ a na stránce jen jeden přepínač režimů. Nedávej odkazy na další režim nebo inspirace pod samotný generátor. Volitelné vlastní hodnoty a kontrolu odpovědi nech k dispozici.
- Podrobný postup a vzorce sázej v MathJaxu. Ukaž výchozí vztah, vyjádření hledané veličiny, případný převod, dosazení a výsledek s jednotkou. Neprozrazuj řešení hned.
- Nabídni řešení po veličinách a odvození jednoho vzorce z původních údajů. Podrobné algebraické úpravy jsou výchozí a dají se skrýt; u každé úpravy popiš, co se provede s oběma stranami nebo kam se co dosadí. Neskládej zlomky do sebe ani při dosazování.
- Výsledek zaokrouhli na jedno desetinné místo, pokud zůstanou alespoň dvě platné číslice. Přesné mezivýsledky zapisuj s `=` a bez zbytečných nul (`8`, ne `8,000`; `0,625` zůstává `0,625`). Je-li znovu použitý mezivýsledek skutečně zaokrouhlený, zobraz ho přesněji než výsledek. Interně počítej bez zaokrouhlování; kontrola přijímá zaokrouhlený výsledek uvedený v řešení.
- Přesnou rovnost zapisuj znakem `=`. Zaokrouhlení nebo přibližnou rovnost zapisuj znakem `≐` (v MathJaxu `\doteq`), nikoli dvojitou vlnovkou. Platí také pro dosazení, převody a konstanty.
- Před dosazením převeď hmotnost na kg a objem na m³; v převodech i při dosazování vždy piš jednotky. Hustotu uváděj pouze v kg/m³, hmotnost v kg, objem v m³, látkové množství v mol a počet částic bez jednotky. Výjimky pro výstup jsou molární hmotnost v g/mol a molární objem v l/mol. Při výpočtu v SI z nich dělej kg/mol a m³/mol a převod vysvětli v řešení.
- Před nasazením zkontroluj skutečné zobrazené zadání, blokování dopočitatelných veličin, obnovu výběru po odškrtnutí, oba režimy, vlastní hodnoty a zobrazení na mobilu.

## Vnitřní energie a teplo
- V kalorimetrii přiřaď hmotnost přímo vodě, oleji nebo vzorku, nikdy nádobě či odměrce s obsahem. Kalorimetr charakterizuj tepelnou kapacitou, ne hmotností nádoby. V dalších úlohách pojmenuj součást nebo okamžik přímo; neodkazuj na první či druhý údaj, protože výběr známých se mění.
- V zadání střídej rychlost tělesa v m/s a km/h, měrnou tepelnou kapacitu v J/(kg·K) a kJ/(kg·K); tíhové zrychlení je vždy v m/s². U použité varianty ukaž potřebný převod před dosazením a ověř řešení ze skutečně zadaných hodnot. Generované teploty a teplotní rozdíly vybírej jako přehledné vstupy, zpravidla s nejvýše dvěma desetinnými místy (např. 0,85 K). Stejnou hodnotu dej do zadání, pole i výpočtu; u drobných změn zachovej nenulovou hodnotu a nepřekračuj fyzikální mez. Ruční hodnotu uživatele tímto pravidlem nepřepisuj.
- Rozdělení energie na těleso a okolí je volitelné, výchozí stav je vypnuto. Bez něj není podíl v zadání, dlaždicích, přehledu vzorců ani výpočtu; řeší se idealizovaný případ, kdy celý úbytek mechanické energie ohřeje těleso. S rozšířením ověř i dopočet druhého podílu. Testuj oba stavy a oba způsoby řešení.

Vzor: [Molární veličiny ve FYZ2SS](https://bernio.cz/FYZ2SS/molarni-veliciny/generator/).
