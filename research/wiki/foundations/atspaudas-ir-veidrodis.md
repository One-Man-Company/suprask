---
title: "Atspaudas ir veidrodis: kodėl 6–7 metų modeliui reikia skaičiuojamo kriterijaus"
tipas: fundamentai
temos: [dailė, atspaudas, veidrodiškumas, transformacijos, simuliacijos, pradinė mokykla]
amzius: "6-8"
atnaujinta: 2026-12-13
saltiniai: 3
---

# Atspaudas ir veidrodis: kodėl 6–7 metų modeliui reikia skaičiuojamo kriterijaus

## Pagrindinė idėja

Atspaudas nėra antras piešinys. Tai **tas pats dažų sluoksnis**, kuris po prispaudimo atsiduria kitame paviršiuje. Kai atspaudą daro sulenktas lapas, perdavimas vyksta per klostę, todėl rezultatas būna **veidrodinis**: forma atsiranda priešingoje pusėje, tame pačiame atstume nuo klostės, o kraštai, palietę klostę, susijungia.

Iš to kyla modelio problema. Fizinė pasekmė yra dviejų dalių: **perdavimas** (dažai keičia vietą) ir **atspindys** (forma apverčiama). Pirmoji 6–7 metų vaikui pasiekiama, antroji — ne, ir ne todėl, kad ji per sunki apskritai, o todėl, kad veidrodinių atvaizdų skyrimas tuo amžiumi dar nepakankamas. Todėl modelis, kuriame kriterijus yra „ar atspaudas apverstas“, mokytų dalyko, kurio vaikas dar negali patikrinti, o modelis, kuriame kriterijus yra „per kiek žingsnių nuo klostės“, moko **skaičiuojamo** ryšio, kurį vaikas gali pasitikrinti pats.

## Ką rodo tyrimai

**Veidrodinių atvaizdų painiojimas išlieka iki 8–9 metų.** Uehara (2013) tyrė 4, 5 ir 6 metų vaikus, pateikdamas poromis prasmingus ir beprasmius atvaizdus, iš kurių vieni buvo kairės–dešinės, kiti viršaus–apačios veidrodiniai atspindžiai. Vaikai painiojo abiejų rūšių atvaizdus (kairės–dešinės dažniau), o painiojimas buvo didžiausias 4 metų ir **tarp 5 ir 6 metų reikšmingai nesiskyrė**. Prasmingus atvaizdus vaikai skyrė tiksliau negu beprasmius. Išvados platformai dvi: pirma, šešiametis atspaudo apvertimo dar neįvertins, todėl vertinti jo negalima; antra, jei forma turi vardą (širdis, drugelis, raidė), vaikui lengviau pastebėti, kas pasikeitė, negu su abstrakčia dėme.

**Apvertimas yra atskiras įgūdis, kuris vystosi vėliau negu paslinkimas.** Clements ir Sarama erdvinės vizualizacijos trajektorijoje skiria lygmenis, kuriuose vaikas jau naudoja poslinkį ir pasukimą, bet apvertimą atlieka „bandymų ir klaidų“ būdu: *Beginning Slider, Flipper, Turner* lygmenyje vaikas **žino, kad formą reikia apversti, bet apverčia ne ta kryptimi**, o tik vėlesniame (*Slider, Flipper, Turner*) lygmenyje apvertimą atlieka vedamas mentalinio vaizdo. Vadinasi, 6–7 metų vaikas gali **atpažinti**, kad reikia apversti, ir vis tiek nesuprasti, kaip tas apvertimas atrodo. Modelis, kuris prašo nurodyti apvertimo kryptį, tikrina būtent tą dalį, kuri dar nepakankama.

**Atspaudas yra transformacija, ne daiktas.** Abi šios linijos veda prie tos pačios išvados: vaikui reikia ne apibrėžimo („atspaudas — tai…“), o **veiksmo, kurio pasekmė matoma ir išmatuojama**. Todėl modelio matas turi būti dydis, kurį vaikas suskaičiuoja (atstumas iki klostės, tarpas tarp pusių), o ne forma, kurią jis turi atpažinti kaip apverstą.

## Ką tai reiškia SUPRASK platformai

1. **Kriterijus — skaičiuojamas dydis, ne forma.** Jei modelio pasekmė yra apverstas vaizdas (atspaudas, atspindys, sulenkto lapo karpinys), modelio teiginys turi būti apie tai, ką vaikas gali suskaičiuoti: atstumą, tarpą, žingsnių skaičių, susijungusių pusių skaičių. Veidrodiškumas gali būti rodomas ir įvardijamas, bet nevertinamas.
2. **Abi pusės viename kadre.** Perdavimo negalima parodyti viename vaizde: reikia matyti ir tą pusę, kur dažai buvo, ir tą, kur jie atsidūrė. Jei modelis rodo tik rezultatą, vaikas negali atskirti „dažai persikėlė“ nuo „nupiešta iš naujo“.
3. **Vieta išvedama, o ne įrašoma.** Atspaudo vieta turi būti apskaičiuojama iš veiksmo (`printFlat = 2 * fold − paintFlat`, tarpas `= 2 * steps * step`), o ne įrašyta konfigūracijoje. Kitaip sakinys „atstumas nepakinta“ gali išsiskirti su paveikslu, ir niekas to nepastebės (LL-33, LL-25 šeima).
4. **Prasminga forma, o ne abstrakti dėmė.** Uehara (2013) rodo, kad prasmingus atvaizdus vaikai skiria tiksliau. Tačiau forma turi turėti **tiesų kraštą**, kuriuo remiasi į klostę — kitaip atstumas vėl tampa suaugusiojo sprendimu.
5. **Apibendrinimas turi būti paneigtas atskirai.** Sėkmingas bandymas su sulenktu lapu vaikui duoda taisyklę „atspaudas visada kitoje pusėje“. Ji teisinga tik todėl, kad lapas buvo perlenktas; pėda ant grindų lieka toje vietoje, kur žengei. Todėl perkėlimo užduotis su nepalenktu paviršiumi yra privaloma, o ne papildoma.
6. **Apvertimas — ne 1 klasės sąvoka.** Simetrija 1 klasės matematikos programoje nemokoma (`research/wiki/curriculum/matematika-1-klase.md` — „simetrij“ 0 atvejų), o dailėje 1–2 klasei užtenka „atspaudų“ kaip grafikos rūšies. Jei modelis imtų tikrinti veidrodiškumą, jis mokytų vyresnės klasės sąvokos ir užgožtų perdavimą (LL-23 šeima).

## Ko šis įrašas nedaro

Jis neįrodo, kad būtent toks modelis padidina atspaudo supratimą: Uehara (2013) tyrė atvaizdų skyrimą, o ne atspaudo technikos mokymą; Clements ir Sarama trajektorija aprašo erdvines transformacijas, o ne spaudos meną. Ryšys tarp jų yra **dizaino argumentas**, ne eksperimentinis radinys, ir jį reikia patikrinti pilotu (`research/wiki/guidelines/pilotai.md`). Jis taip pat nesprendžia, ar 6–7 metų vaikui reikia žodžio „monotipija“: modelyje vartojamas „atspaudas“, o technikos pavadinimas lieka mokytojo blokui.

## Susieti

- [[forma-ir-spalva]] — ta pati šeima: formos tapatybė fiksuojama mechaniškai, kad teiginys būtų tikrinamas
- [[simuliacijos-ir-modeliai]] — modelis rodo tai, ką vaikas gali patikrinti, o ne tai, ką autorius žino
- [[iliuzija-ir-faktas]] — matas parenkamas pagal tai, ką vaikas suskaičiuoja
- [[pozymis-ir-dydis]] — tas pats principas: pasirinkti požymį, kuris skiria, o ne kuris pirmas krinta į akis
- [[nera-ir-neirodyta]] — gimininga problema: tai, ko negalima parodyti, negalima ir vertinti
- [[../grades/01/metodai]] — M-21, kuriame ši įžvalga pritaikyta atspaudo modeliui

## Šaltiniai

1. Uehara, I. (2013). Left-Right and Up-Down Mirror Image Confusion in 4-, 5- and 6-Year-Olds. *Psychology, 4*(10), 736–740. https://doi.org/10.4236/psych.2013.410104
2. Clements, D. H., & Sarama, J. (2017/2019). *Learning and Teaching with Learning Trajectories* — Spatial Visualization: Beginning Slider, Flipper, Turner. https://www.learningtrajectories.org/math/spatial-visualization-and-imagery/slider-flipper-turner — vaikas žino, kad formą reikia apversti, bet apverčia ne ta kryptimi; tikslus apvertimas ateina vėlesniame lygmenyje.
3. NŠA (2024). *Pradinio ugdymo bendrųjų programų įgyvendinimo rekomendacijos*, dailė, 1–2 kl. reikšminiai žodžiai („Grafika dailės rūšis: piešiniai, atspaudai ir dailios raidės“; „Tapyba … monotipija“) ir pasiekimai A2, B1 (`sources/pradinio-bp-rekomendacijos-2024.txt:2701–2706`, `:13581`, `:13584`).
