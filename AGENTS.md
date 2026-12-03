# Generátor příkladů

Použij při tvorbě nebo úpravě výukových generátorů Jana Bernarda. Nejprve si otevři jeho aktuální [Trenažér fyziky](https://bernio.cz/trenazer/) a příbuzné počítadlo, například [rovnoměrný pohyb](https://bernio.cz/pocitadla/rovnopohyb.html) nebo [rovnoměrně zrychlený pohyb](https://bernio.cz/pocitadla/nerovpohyb.html). Z nich převezmi to, co funguje: konkrétní slovní situace, krátká čísla, malý počet ovládacích prvků a postup ve vzorcích.

## Zadání
- Jeden souvislý český odstavec, klidně několik vět. Kontext, číselné údaje i otázka patří přímo do textu. Nepřidávej odrážky se známými, seznam značek ani zápis typu „a = …“.
- Střídej různé věrohodné situace, ne jen čísla ve stejné šabloně. Inspiruj se českými učebními příklady, ale texty piš vlastní. Řád čísel a jednotky ověř podle situace.
- Vybírej zadání také podle skutečného výsledku: hodí se celá čísla, půlky, čtvrtiny, osminy, pětiny, desetiny i dvacetiny (například 0,125, 3,75 nebo 12,4). Nestav úlohy pořád na výsledcích 0,5 nebo 1; střídej náročnost a zachovej vícekrokové příklady. Přirozená přesnost fyzikálních konstant má přednost před zaokrouhlením na hezké číslo. Výsledky musejí skutečně vycházet z údajů v zadání.
- Vstupní údaje mají být fyzikálně přiměřené. Například 18 km/h a 4 s na cyklostezce, 45 otáček za minutu u singlu, stovky otáček za minutu při odstřeďování.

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

Vzor: [Molární veličiny ve FYZ2SS](https://bernio.cz/FYZ2SS/molarni-veliciny/generator/).
