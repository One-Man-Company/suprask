---
title: "Bakstelėjimas ar tempimas: ką rodo 6–7 metų vaiko pirštas"
tipas: fundamentai
temos: [sąsaja, lietimo taikiniai, tempimas, bakstelėjimas, pradinė mokykla]
amzius: "6-7"
atnaujinta: 2026-12-14
saltiniai: 4
---

# Bakstelėjimas ar tempimas: ką rodo 6–7 metų vaiko pirštas

## Klausimas

`guidelines/klausimai.md:13` klausia, ar 1–2 klasei geriau tempimas ar bakstelėjimas, ir ar dabartinis „visur bakstelėjimas“ ko nors neatima. Atsakymas turi du sluoksnius: **ar vaikas gali** atlikti judesį ir **ar judesys prideda** ką nors mokymuisi. Pirmąjį galima išmatuoti; įrašas atsako į jį ir pasako, kada antrasis pateisina papildomą riziką.

## Ką rodo tyrimai

**Vieno piršto tempimas vaikui nėra kliūtis; dviejų pirštų — kliūtis.** Vatavu, Cramariuc ir Schipor (2015) ištyrė 89 vaikus (3–6 m.) ir surinko 2 912 lietimo įrašų. Užduočių įvykdymo dalis: bakstelėjimas **98,7 %**, vieno piršto tempimas ir paleidimas **92,0 %**, dvigubas bakstelėjimas 82,8 %, dviejų pirštų tempimas — **53,7 %**; telefone 90,8 %, planšetėje 72,8 %.

**Skirtumas tarp bakstelėjimo ir tempimo mažėja su amžiumi.** Yadav ir kt. (2021), matavę 30 vaikų (4–10 m.) judesio laiką, rado, kad 4–6 m. vaikams tempimas reikalauja reikšmingai ilgesnio laiko negu bakstelėjimas, o 7–10 m. — jau ne.

**Sunkumas yra tikslumas, o ne pats tempimas.** Nielsen Norman Group testavime (3–12 m., JAV ir Kinija) braukimas ir tempimas buvo lengvi net mažiausiems, bet **tikslus** tempimas (pro koridorių, į konkrečią vietą, kai menkiausias nukrypimas pražudo daiktą) 5-mečiui nepavyko. Ta pati išvada iš kitos pusės: Vatavu ir kt. cituoja Anthony ir kt. (2013) duomenis, kad 7–10 m. vaikai 7 mm taikinio nepataiko beveik 30 % bandymų, o 9 mm taikinio — kas šeštą bandymą iki 17 metų.

**Prieštaravimas, kurį reikia užfiksuoti.** Yadav, Chakraborty ir kt. (2020), ištyrę 90 vaikų, skelbia, kad 7–8 m. vaikams tempimas ir paleidimas pavyksta tik **30 %** atvejų (bakstelėjimas — 83 %), nors Vatavu ir kt. (2015) 5–6 m. vaikams gavo 92 %. Skirtumas ne amžiuje, o matavime: 2020 m. tyrime per 2 minutes reikėjo atlikti judesį ant **keturių** objektų ir suprasti instrukciją, o 2015 m. — atlikti vieną užduotį be laiko spaudos. Abu duomenys teisingi skirtingiems klausimams, bet dizainui naudingesnis 2015 m., nes matavo gebėjimą, o ne instrukcijos supratimą. Trečiasis šaltinis paaiškina, kodėl 30 % vis tiek verta dėmesio: kai tempimo tikslas mažas, vaikas nepataiko ne todėl, kad nemoka tempti.

## Ką tai reiškia SUPRASK platformai

1. **Bakstelėjimas lieka numatytasis veiksmas.** Jis įvykdomas beveik visada (98,7 %), o tempimas — 92 % ir lėčiau; kai veiksmas yra tik priemonė, pigesnis kelias yra teisingas pasirinkimas.
2. **Tempimas leidžiamas tik tada, kai judesio atstumas yra pati sąvoka** (ilgis, kiekis, padėtis), ir visada su bakstelėjimo alternatyva („bakstelėk vietą, kur nori padėti“). Alternatyva nieko nekainuoja, o kiekvieną kartą, kai vaikas nepaleidžia piršto tinkamoje vietoje, jis nepamato modelio pasekmės.
3. **Jokio dviejų pirštų judesio 1 klasėje.** Dviejų pirštų tempimas — 53,7 %, o mastelio keitimas ir sukiojimas dviem pirštais 7–8 m. vaikams — 10–13 %; 4–6 m. vaikai iš septynių bandytų judesių įveikė vidutiniškai 1,4, 7–8 m. — 2,9 (Yadav ir kt., 2020). Mastelį keičia mygtukas.
4. **Tempimo tikslas — ne mažesnis kaip 2 cm ir atlaidus.** Tikslas, į kurį reikia pataikyti per tiksliai, paverčia mokymosi modelį piršto pratimu (NN/G 5-mečio atvejis); paklaida priimama arba „prisegama“, o ne baudžiama.
5. **48 px yra suaugusiojo, o ne vaiko riba.** `assets/css/main.css:47` šiandien nustato `--tap: 48px`, t. y. 12,7 mm (CSS pikas — 1/96 colio). NN/G vaikams rekomenduoja 2 cm × 2 cm — apie 76 px, keturis kartus daugiau už 1 cm suaugusiojo normą. Siūlymas: 1 klasės pirminiams valdikliams ≥ 64 px, o 2 cm — ten, kur telpa (360 px ekrane keturi 76 px mygtukai su tarpais telpa). 48 px lieka absoliutus minimumas antriniams elementams; gairių T5.5 reikalavimas „≥ 48 px“ nepažeidžiamas, nes siūloma griežtesnė vidaus taisyklė.

## Ko šis įrašas nedaro

Jis nepasako, ar tempimas padeda mokytis: tam reikėtų palyginti tą patį modelį dviem valdymo būdais, o nė vienas šaltinis nematuoja 6–7 m. vaikų mokymosi su tempimu — tik judesio įvykdymą. Todėl 2 punktas yra dizaino argumentas, o ne radinys.

## Susieti

- [[interaktyvumo-principai]] — 48 px minimumas, grįžtamasis ryšys
- [[kiek-valdikliu-vienu-metu]] — kiek valdiklių viename kadre
- [[kognityvine-apkrova]] — kodėl papildomas veiksmas kainuoja

## Šaltiniai

1. Vatavu, R.-D., Cramariuc, G., & Schipor, D. M. (2015). Touch interaction for children aged 3 to 6 years: Experimental findings and relationship to motor skills. *International Journal of Human-Computer Studies, 74*, 54–76. https://doi.org/10.1016/j.ijhcs.2014.10.007 (atvira versija: https://mintviz.usv.ro/publications/ijhcs2015.pdf)
2. Yadav, S., Chakraborty, P., Meena, L., Yadav, D., & Mittal, P. (2021). Children's interaction with touchscreen devices: Performance and validity of Fitts' law. *Human Behavior and Emerging Technologies, 3*(5), 1132–1140. https://doi.org/10.1002/hbe2.305
3. Yadav, S., Chakraborty, P., Kaul, A., Pooja, Gupta, B., & Garg, A. (2020). Ability of children to perform touchscreen gestures and follow prompting techniques when using mobile apps. *Clinical and Experimental Pediatrics, 63*(6), 232–236. https://doi.org/10.3345/cep.2019.00997
4. Nielsen Norman Group. Design for kids based on their stage of physical development. https://www.nngroup.com/articles/children-ux-physical-development/
