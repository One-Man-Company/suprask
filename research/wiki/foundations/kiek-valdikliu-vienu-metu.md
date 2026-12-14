---
title: "Kiek valdiklių 6–7 metų vaikas valdo vienu metu: taikiniai, parametrai ir darbinė atmintis"
tipas: fundamentai
temos: [darbinė atmintis, valdikliai, sąsaja, kognityvinė apkrova, simuliacijos]
amzius: "6-7"
atnaujinta: 2026-12-14
saltiniai: 5
---

# Kiek valdiklių 6–7 metų vaikas valdo vienu metu

## Klausimas ir kodėl vieno skaičiaus nėra

`guidelines/klausimai.md:7` klausia, kiek interaktyvių elementų 6–7 metų vaikas gali valdyti vienu metu. Platformoje „elementas“ reiškia du skirtingus dalykus: **bakstelimo taikinį** (vienos užduoties dalis: raidžių eilė, būgno langeliai) ir **parametrą** (dydis, kurį vaikas keičia ir kurio būseną turi atsiminti, kol keičia kitą). Pirmasis — vizualios paieškos ir piršto klausimas ([[pirstas-ant-ekrano]]), antrasis — darbinės atminties. Tik antrasis turi tyrimais pagrįstą ribą: trys parametrai viename kadre prašo atsiminti tris būsenas *ir* tikslą.

## Ką rodo tyrimai

**7 metų vaiko talpa — apie 2–3 vienetus.** Cowan, Ricker, Clark, Hinrichs ir Glass (2015), tyrę 6–13 metų vaikus ir studentus, rašo: „ne daugiau kaip 3–5 vienetai suaugusiesiems, priklausomai nuo metodikos, priešingai nei tik apie 2–3 vienetai 7 metų vaikams“ (vertimas mūsų).

**Auga talpa, o ne strategijos.** Cowan (2016) apžvalga tikrina keturis paaiškinimus — žinias, dirgiklių filtravimą, kodavimo ir kartojimo strategijas, šablonų sudarymą — ir nustato, kad kiekvieną jų kontroliavus, talpa vis tiek didėja. Šešiametis neturi „neišmoktos strategijos“, kurios galima išmokyti per vieną modulį: jo talpa realiai mažesnė.

**Struktūra jau suaugusiojo, talpa — ne.** Gathercole, Pickering, Ambridge ir Wearing (2004), ištyrę 4–15 metų vaikus, rado, kad trys darbo atminties komponentai išsiskiria nuo 6 metų, o kiekvieno talpa didėja tiesiškai iki paauglystės.

**Prieštaravimas, kurį reikia užfiksuoti.** Pailian, Libertus, Feigenson ir Halberda (2016) teigia, kad vizualinė talpa artėja prie suaugusiojo jau tarp 6 ir 8 metų, o šių autorių cituojamas Cowan ir kt. (2005) 7–8 metų vaikams nurodo apie 3,5 vieneto — abu daugiau už 2–3. Skirtumas užduotyje (pakeitimo aptikimas vs. sudėtingesnis atsiminimas), ne amžiuje; visi šaltiniai sutaria, kad 6–7 metų talpa **mažesnė už suaugusiojo**. Dizaino išvada nuo tikslaus skaičiaus nepriklauso: tikslas ir dabartinė būsena yra du vienetai prieš bet kurį parametrą, o kai talpa 2–3, dviejų parametrų ir tikslo jau pakanka. Todėl imame griežtesnį skaičių.

**Ko tyrimai nematuoja.** Nė vienas šaltinis neskaičiavo valdiklių ekrane. „2 parametrai“ yra **išvedimas** iš talpos ir užduoties struktūros, ne eksperimentinis radinys apie sąsają; jį reikia patikrinti pilotu (`guidelines/pilotai.md`).

## Ką tai reiškia SUPRASK platformai

1. **Viename kadre — ne daugiau kaip 2 judinami parametrai.** Trečias dydis gali būti rodomas, bet ne keičiamas; jei jį reikia keisti, tai atskiras žingsnis. `kognityvine-apkrova.md` sako „vienas kintamasis“ — teisinga kryptis, bet per griežta ten, kur antras parametras yra tos pačios sąvokos priešprieša (kairė/dešinė, daugiau/mažiau): tokia pora atmintyje užima mažiau negu du nepriklausomi dydžiai.
2. **Tikslo negalima laikyti vaiko galvoje.** `api.readout` rodo dabartinę būseną ir tikslą; ekrane esantis tikslas į talpą neskaičiuojamas, todėl trečias parametras įmanomas tik tada, kai tikslas rodomas nuolat.
3. **Taikinių skaičius nėra šios taisyklės dalis.** 2026-12-14 zondas (naršyklė, 360 × 640, matomi `button`, `a`, `input`, `select` elementai `#sim-stage` ir `#sim-controls` srityse įkėlus modulį) matavo visus **110** 1 klasės modulių, klaidų 0: mediana **6** taikiniai, didžiausias **19** (`muzika/02-ritmas-ir-perkusija`, 16 būgno langelių), daugiau kaip 3 — **95 iš 110**. Tai ne defektų sąrašas (12 garsų plytelių yra viena užduotis su 12 variantų, ne 12 parametrų), bet įrodo, kad taisyklė „ne daugiau kaip 3 elementai“ matuotų ne tą dalyką.
4. **Vartai turi atskirti abi klases.** Zondas, skaičiuojantis tik taikinius, nepasako, kiek jų yra parametrai, o kol tokio matavimo nėra, autorius sprendžia iš akies — tai užduotis `scripts/` ir standarto savininkui.

## Ko šis įrašas nedaro

Jis neįrodo, kad būtent du parametrai yra riba (tai išvedimas), ir nesprendžia nei pasirinkimų skaičiaus ([[pirstas-ant-ekrano]]), nei laiko ([[modulio-ritmas-ir-demesys]]).

## Susieti

- [[kognityvine-apkrova]] — kodėl mažiau elementų geriau, pavyzdžių efektas
- [[pirstas-ant-ekrano]] — bakstelėjimas, tempimas ir taikinio dydis
- [[interaktyvumo-principai]] — sąsajos taisyklės, kurių laikomės
- [[modulio-ritmas-ir-demesys]] — kiek laiko vaikas išlaiko dėmesį
- [[simuliacijos-ir-modeliai]] — kodėl modelis, o ne iliustracija

## Šaltiniai

1. Cowan, N., Ricker, T. J., Clark, K. M., Hinrichs, G. A., & Glass, B. A. (2015). Knowledge cannot explain the developmental growth of working memory capacity. *Developmental Science, 18*(1), 132–145. https://doi.org/10.1111/desc.12197 (pilnas tekstas: https://pmc.ncbi.nlm.nih.gov/articles/PMC4270959/)
2. Cowan, N. (2016). Working memory maturation: Can we get at the essence of cognitive growth? *Perspectives on Psychological Science, 11*(2), 239–264. https://doi.org/10.1177/1745691615621279
3. Gathercole, S. E., Pickering, S. J., Ambridge, B., & Wearing, H. (2004). The structure of working memory from 4 to 15 years of age. *Developmental Psychology, 40*(2), 177–190. https://doi.org/10.1037/0012-1649.40.2.177
4. Pailian, H., Libertus, M. E., Feigenson, L., & Halberda, J. (2016). Visual working memory capacity increases between ages 3 and 8 years, controlling for gains in attention, perception, and executive control. *Attention, Perception, & Psychophysics, 78*(6), 1556–1573. https://doi.org/10.3758/s13414-016-1140-5
5. Cowan, N., Elliott, E. M., Saults, J. S., Morey, C. C., Mattox, S., Hismjatullina, A., & Conway, A. R. A. (2005). On the capacity of attention: Its estimation and its role in working memory and cognitive aptitudes. *Cognitive Psychology, 51*(1), 42–100. https://doi.org/10.1016/j.cogpsych.2004.12.001
