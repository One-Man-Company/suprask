---
title: "Nauda ir šaltinis: kodėl vaikas produkta laiko atskiru daiktu"
tipas: fundamentai
temos: [augalų nauda, medis, produktas ir šaltinis, gamtos mokslai, simuliacijos, pradinė mokykla]
amzius: "6-8"
atnaujinta: 2026-12-14
saltiniai: 3
---

# Nauda ir šaltinis: kodėl vaikas produktą laiko atskiru daiktu

## Pagrindinė idėja

Kai daiktas iš ko nors padaromas, vaikas mato **produktą**, o ne **šaltinį**. Lentos turi savo vardą, savo vietą sandėlyje ir savo paskirtį; ąžuolas, iš kurio jos gautos, tame vaizde nebeliko. Todėl medis vaikui lengvai tampa **vienu iš produktų** — mediena — o ne tuo, iš ko visi produktai atsiranda.

Iš to kyla du dalykai, kuriuos modelis privalo atskirti:

1. **Skirtingos naudos turi skirtingus likimus.** Vieną naudą galima paimti ir ji sugrįš (vaisiai, gilės), kitos paimti apskritai negalima (šešėlis, vėsa), o trečią paėmus sunaikinamas pats šaltinis (kamienas). Jei modelis visas tris vadina „naudomis“ ir nieko daugiau nepasako, jis tik pakartoja vaiko nuostatą, kad tai trys lygiaverčiai dalykai.
2. **Šaltinis matomas tik tada, kai jo nebelieka.** Kol medis stovi, visos trys naudos egzistuoja vienu metu, ir jų bendrumo nesimato. Bendrumas tampa matomas tik pašalinus šaltinį — todėl modelis, kuriame vaikas gali nupjauti kamieną ir pamatyti, kas dingo kartu, parodo tai, ko paveikslas neparodo iš principo.

## Ką rodo tyrimai

**Mediena vaikui yra medžio „esmė“.** Rybska, Tunnicliffe ir Sajkowska (2017) prašė 105 septynmečių (pirmos klasės) nupiešti, kas yra medžio viduje. Tarp atsakymų vyravo mediena, o vienas vaikas pasakė: „Medžiai duoda baldus, o baldai daromi iš kamieno medienos.“ Autoriai apibendrina, kad mokiniams atrodė, jog svarbiausia medžio „esmė“ yra jo mediena; kai kurie vaikai dėl to net abejojo, ar medis gyvas — mediena juk negyva, o iš jos daromi baldai. Tai svarbiausia šio įrašo išvada: **produktas ne tik užstoja šaltinį, jis perima jo vietą**.

**Produktas su augalu nesiejamas net tada, kai medžiaga ta pati.** Anderson, Ellis ir Jones (2014) klausė 182 darželinukų ir pirmokų, ar nuotraukoje esantis daiktas yra augalas. 85 % pirmokų nepripažino, kad telefono stulpas daromas iš medžio kamieno, o 87 % nesiejo popieriaus su medžiais; popierių kaip augalą įvardijo 13 % pirmokų. Autoriai tai aiškina tuo, kad kasdieniai produktai programoje su augalais nesiejami: vaikas mokosi augalo dalių, bet ne to, kas iš tų dalių daroma. Vadinasi, ryšio „produktas ← augalas“ negalima laikyti savaime suprantamu — jį reikia parodyti atskirai, ir ne žodžiu, o pasekme.

**Trys skirtingi likimai yra trys skirtingi teiginiai.** Abu šaltiniai rodo, kad vaikas turi konkrečių, bet fragmentiškų žinių apie medį. Todėl modelis, kuris visas naudas sutrauktų į vieną taisyklę („naudą galima imti“ arba „naudą imti negalima“), būtų neteisingas dviem atvejais iš trijų. Naudų likimai modeliuojami atskirai kaip `grizta` / `lieka` / `nebuna` (`research/wiki/grades/01/metodai.md`, M-22), o kiekvieną vaikas patikrina savo veiksmu.

## Ką tai reiškia SUPRASK platformai

1. **Produktas ir šaltinis rodomi tame pačiame kadre.** Jei modelyje pasirodo lentos, tame pačiame vaizde turi būti matoma, iš ko jos gautos — kitaip modelis kartoja tą patį atskyrimą, kurį turėjo paneigti.
2. **Viena nauda — vienas likimas, išvestas iš konfigūracijos.** Likimas negali būti įrašytas komponente atskirai nuo `config`: jei sakinys sako „vėl yra“, o paveiksle nieko nėra, vaikas gauna du prieštaraujančius liudijimus (LL-33, LL-21).
3. **Skirtingi likimai, o ne dvejetainė taisyklė.** „Atsinaujina / neatsinaujina“ priverstų šešėlį vadinti atsinaujinančiu. Šešėlio negalima paimti — tai trečia būsena, ne antra.
4. **Šaltinio pašalinimas yra bandymas, o ne bausmė.** Nupjovimas nevertinamas ir nekomentuojamas morališkai; parodoma, kas dingo kartu (P3, T5.1). Grįžtant atgal būsena atstatoma, todėl vaikas gali kartoti.
5. **Kirtimo pasekmė pasakoma tiksliai.** Iš kelmo gali ataugti ūgliai (atžalynas), todėl teiginys yra „medžio nebėra“, o ne „kelmas negyvas“. Supaprastinimas įvardijamas, o ne slepiamas.
6. **Jokių kiekių.** 6–7 metų vaikui nauda yra kokybinė: „yra / nėra“, o ne „kiek“. Skaičiai tame pačiame modulyje reikštų antrą sąvoką (T1.2).

## Ko šis įrašas nedaro

Jis neįrodo, kad vienas modelis pakeis nuostatą „mediena = medis“. Rybska ir kt. (2017) tyrė **vidinę** medžio sandarą piešiniuose, o ne naudos supratimą; Anderson ir kt. (2014) klausė apie daiktą kaip augalą, o ne apie naudos šaltinį. Ryšys tarp jų ir mūsų modelio yra **dizaino argumentas**, o ne eksperimentinis radinys, ir jį reikia tikrinti pilotu (`research/wiki/guidelines/pilotai.md`). Abiejų tyrimų imtys — JAV ir Lenkijos mokyklos, todėl Lietuvos 6–7 metų vaikų duomenų neturime. Įrašas taip pat nesprendžia, ar vaikui reikia žodžio „atžalynas“: modelyje jo nėra, jis lieka mokytojo blokui.

## Susieti

- [[kilme-ir-grandine]] — ta pati problema kitu pjūviu: daikto kelias atgal į gamtą, kur parduotuvė užstoja mišką
- [[pozymis-ir-dydis]] — tas pats modelis: ryškus požymis (dydis, produktas) užstoja apibrėžiantįjį (stiebas, šaltinis)
- [[simuliacijos-ir-modeliai]] — modelis rodo pasekmę, kurios paveikslas neparodo
- [[nera-ir-neirodyta]] — gimininga: tai, ko nėra, galima parodyti tik pašalinus tai, kas yra
- [[../grades/01/metodai]] — M-22, kuriame ši įžvalga pritaikyta ąžuolo modeliui

## Šaltiniai

1. Rybska, E., Tunnicliffe, S. D., & Sajkowska, Z. A. (2017). Children's ideas about the internal structure of trees: cross-age studies. *Journal of Biological Education, 51*(4), 375–390. https://doi.org/10.1080/00219266.2016.1257500 — imtis: 57 penkiamečiai, 105 septynmečiai ir 83 dešimtmečiai; vaikai piešė medžio vidų ir įvardijo, ką nupiešė; medienos kaip „esmės“ išvada ir vaiko citata apie baldus — diskusijos dalis.
2. Anderson, J. L., Ellis, J. P., & Jones, A. M. (2014). Understanding early elementary children's conceptual knowledge of plant structure and function through drawings. *CBE—Life Sciences Education, 13*(3), 375–386. https://doi.org/10.1187/cbe.13-12-0230 — 182 darželinukai ir pirmokai (K–1); telefono stulpo ir popieriaus siejimas su augalu — Results ir Table 6.
3. NŠA (2024). *Pradinio ugdymo bendrųjų programų įgyvendinimo rekomendacijos*, gamtos mokslai, 1 klasė: „…Aptariama augalų nauda žmonėms“ (`sources/pradinio-bp-rekomendacijos-2024.txt:39580–39581`), ta pati formuluotė 1–2 kl. integracijos lentelėje (`:12435–12436`).
