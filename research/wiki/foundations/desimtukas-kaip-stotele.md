---
title: "Dešimtukas kaip tarpinė stotelė: kodėl kelias per dešimtuką turi būti matomas"
tipas: fundamentai
temos: [skaičiavimas, dešimtukas, sudėtis, atimtis, simuliacijos, pradinė mokykla]
amzius: "6-8"
atnaujinta: 2026-12-15
saltiniai: 4
---

# Dešimtukas kaip tarpinė stotelė: kodėl kelias per dešimtuką turi būti matomas

## Pagrindinė idėja

Suma, kuri peržengia dešimtį (8 + 5 arba 16 + 7), turi du kelius. Pirmas — skaičiuoti vienetus: 6 + 7 = 13, paskui 10 + 13 = 23. Antras — eiti per **pilną dešimtuką**: 16 + 4 = 20, paskui 20 + 3 = 23. Antras kelias trumpesnis, bet jis neveikia iš savęs: jis laikosi ant vieno **tarpinės stotelės** — dešimtuko (o peržengus dvidešimtį, antro dešimtuko).

Iš to kyla trys dizaino pasekmės:

1. **Trūkstamas kiekis yra perskaitomas, o ne skaičiuojamas.** Dešimtukas su dešimčia langelių parodo, kiek vietų tuščia (10 − 6 = 4), ir būtent tai yra pirmas judesys. Jei vaikas trūkstamo kiekio neįvardija prieš judesį, jis tik žiūri, kaip modelis perkelia dėmes, ir nieko nenumato.
2. **Likutis turi likti matomas.** Antras judesys yra 20 + likutis. Jei modelis likutį paslepia arba perkelia visus dėmenis, atsiranda klaida „po dešimtuko pridedu visą antrą dėmenį“ (10 + 5 = 15 vietoj 13): iš paveikslo jos paneigti negalima, nes paveiksle likučio nėra.
3. **Vienas dešimtukas telpa tik iki 19.** 16 + 7 = 23 negali būti parodytas viename dešimtuke (jis turi 10 langelių ir 9 laisvą vietą šalia). Todėl antrasis programos atvejis reikalauja **antro dešimtuko** — ne dėl gražumo, o todėl, kad aritmetika netelpa į pirmą.

## Ką rodo tyrimai

**Vaikai patys naudoja desimtuką kaip stotelę — bet tik jei jų kalba ar medžiaga tą struktūrą neša.** Fuson ir Kwon (1992) tikrino Korėjos pirmokų (6–7 m.) sudėtį ir atimtį **iki mokymo** su skaičiais, didesniais už 10. Vaikai teisingai išsprendė 95 % sumų iki 10, 85 % sumų nuo 10 iki 18 ir 75 % atimties (mažinamasis 10–18). Beveik du trečdaliai sprendimų, viršijančių 10, buvo **perskirstymo apie dešimtį** arba žinomų faktų būdai. Autoriai pabrėžia, kad vieną jų remia pati kalbos sandara: korėjiečių skaičių vardai nuo 11 iki 18 sako tiesiog „dešimt, dešimt vienas, dešimt du…“. Tai svarbi riba lietuvių platformai: **lietuvių kalboje skaičių vardai dešimties nesako** (vienuolika, dvylika, trylika), todėl dešimties struktūrą vaikui turi nešti modelis, o ne žodis.

**Ką vaikas daro su medžiaga, priklauso nuo to, kokią medžiagą jam duodi.** Klein, Beishuizen ir Treffers (1998) lygino dvi Nyderlandų antros klasės (7–8 m.) programas (N = 275), kuriose abiejose naudotas tuščias skaičių tiesė. Realistinė programa nuo pradžios leido mokiniams rinktis skirtingus sprendimo būdus, o laipsniškoji pirma įtvirtino procedūrą. Pirmosios mokiniai naudojo **daugiau skirtingų sprendimo būdų**, o procedūrinė kompetencija nenukentėjo; autoriai apibendrina, kad tuščia skaičių tiesė yra labai stiprus modelis sudėčiai ir atimčiai iki 100. Išvada platformai: nė vienas kelias neturi būti vienintelis „teisingas“; modelis turi rodyti bent du kelius (per dešimtuką ir per vienetus) ir leisti vaikui rinktis.

**Išmokyta strategija dar nėra suprasta strategija.** Murphy (2004) pokalbis su trimis 8–9 metų vaikais po tiesioginio strategijos mokymo parodė, kad tą pačią išmokytą strategiją skirtingi vaikai naudoja savaip — jų savaiminiai skaičiavimo būdai buvo skirtingi. Autorė vaikų atsakymus nagrinėja konstruktyvistiniu ir dalyvavimo požiūriu ir formuluoja hipotezes, o ne vieną taisyklę. Amžius — 8–9 m., tad tai **ne** 6–7 m. įrodymas; šaltinis čia remia atsargumą: vieno instrukcijos pavyzdžio neužtenka, kad vaikas strategiją suprastų, o jei modelis nepasako, **kodėl** tarpinė stotelė yra būtent dešimtukas, vaikas greičiau kartos žingsnius, o ne supras taisyklę.

## Ką tai reiškia SUPRASK platformai

1. **Skaičiavimo modelis stato iš dešimtukų, o ne iš skaičių tiesės.** Tiesė rodo kryptį (judu į dešinę, atimti — į kairę — `04-skaiciu-tiese`), o dešimtukas rodo **sandara**: kiek telpa, kiek tušta, kiek liko. 1 klasėje šie du modeliai nesugeba pakeisti vienas kito.
2. **Vienas dešimtukas — pirmas atvejis, du dešimtukai — antrasis.** `22-sudetis-per-desimti` (8 + 5) turi vieną dešimtuką ir telpa iki 19; `43-dvizenklis-plius-vienazenklis` (16 + 7) reikalauja antro dešimtuko, nes 23 netelpa. Tai yra ta pati taisyklė su kitu vaizdu, o ne nauja tema (T1.2).
3. **Prieš papildymą vaikas įvardija trūkstamą kiekį.** Spėjimo mygtukai (4, o ne auto) paverčia „kiek trūksta“ vaiko teiginiu; po jo modelis tikrina tą teiginį pasekme (LL-15, `simuliacijos-ir-modeliai`).
4. **Likutis lieka ant stalo ir įeina į antrą žingsnį.** Po `16 + 4 = 20` vaikas mato tris dėmes ant stalo ir skaito `20 + 3 = 23`. Jei modelis antro dėmens likučių paslėptų, jis sukurtų būtent tą klaidą, kurią turėjo paneigti.
5. **Simbolis ateina po veiksmo, o ne prieš jį.** Lygybė `16 + 7 = 23` ir skaidinys `16 + 4 = 20, paskui 20 + 3 = 23` pasirodo tada, kai vaikas jau pamatė likutį (P2).
6. **Skaičiavimas po vieną nėra klaida.** Vaikas, kuris skaičiuoja vienetus (6 + 7), tiesiog eina kitu keliu; modelis jo neturi bausti, tik parodyti, kad per dešimtuką judesių mažiau (P3, T5.1).

## Ko šis įrašas nedaro

Jis neįrodo, kad dešimtuko modelis pakeis 6–7 metų lietuvių vaiko skaičiavimo strategiją. Fuson ir Kwon (1992) duomenys yra iš Korėjos pirmokų, kurių kalbos sandara remia dešimties principą; Klein ir kt. (1998) tyrė 7–8 metų mokinius su tuščia skaičių tiese; Murphy (2004) — 8–9 metų vaikus. Nė vienas šaltinis nebuvo rinktas Lietuvos 6–7 metų vaikų imtyje. Ryšys tarp šių radinių ir modelio yra **dizaino argumentas**, kurį reikia tikrinti pilotu (`research/wiki/guidelines/pilotai.md`): ar vaikas po modelio pats pasako „trūksta keturių“, ar tik spaudžia mygtukus.

## Susieti

- [[vienetas-ir-skaicius]] — skaičius rodomas tik su vienetu; čia tas pats: dešimtukas yra vienetas, kuriuo skaičiuojama
- [[dydis-ir-skaicius]] — daiktas neša skaičių; dešimtukas yra daiktas, kurio langeliai neša kiekį
- [[kognityvine-apkrova]] — vienas kintamasis ir matomas tikslas; dešimtukas rodo tikslą (pilnas langelis)
- [[simuliacijos-ir-modeliai]] — modelis turi reikalauti spėjimo prieš veiksmą
- [[sujungti-dydziai]] — tas pats pavojus: modelis, kuris padaro viską pats, atima įrodymą, kad vaikas suprato
- [[../grades/01/metodai]] — M-23, kuriame ši įžvalga pritaikyta 16 + 7 modeliui; M-12 (dviženklis plius dviženklis) yra tas pats pjūvis be peržengimo

## Šaltiniai

1. Fuson, K. C., & Kwon, Y. (1992). Korean children's single-digit addition and subtraction: Numbers structured by ten. *Journal for Research in Mathematics Education, 23*(2), 148–165. https://doi.org/10.2307/749498 — 1 kl. pirmo semestro pabaiga, prieš mokant skaičius > 10: 95 % sumų iki 10, 85 % sumų 10–18, 75 % atimties (10–18); beveik du trečdaliai sprendimų > 10 — perskirstymas apie dešimtį arba žinomi faktai; kalbos vardai „ten, ten one, ten two…“ ir pirštų būdai.
2. Klein, A. S., Beishuizen, M., & Treffers, A. (1998). The empty number line in Dutch second grades: Realistic versus gradual program design. *Journal for Research in Mathematics Education, 29*(4), 443–464. https://doi.org/10.5951/jresematheduc.29.4.0443 (taip pat 10.2307/749861) — N = 275, dvi 2 kl. programos; RPD mokiniai naudojo daugiau skirtingų sprendimo būdų, procedūrinė kompetencija neprastesnė; tuščia skaičių tiesė — stiprus modelis iki 100.
3. Murphy, C. (2004). How do children come to use a taught mental calculation strategy? *Educational Studies in Mathematics, 56*(1), 3–18. https://doi.org/10.1023/B:EDUC.0000028403.25781.79 — trys 8–9 m. vaikai su skirtingais savaiminiais skaičiavimo būdais, kalbinti po tiesioginio strategijos mokymo; atsakymai nagrinėjami konstruktyvistiniu ir dalyvavimo požiūriu, formuluojamos hipotezės apie strategijų didaktiką; amžiaus riba.
4. NŠA (2024). *Pradinio ugdymo bendrųjų programų įgyvendinimo rekomendacijos*, matematika, 1 klasė: „Atliekami sudėties ir atimties veiksmai šimto ribose: vienaženklių skaičių peržengiant dešimtį, dviženklio ir vienaženklio skaičių peržengiant dešimtį, dviženklių skaičių neperžengiant dešimties“ (`sources/pradinio-bp-rekomendacijos-2024.txt:33520–33521`, A1.1 pasiekime `:692–699`).
