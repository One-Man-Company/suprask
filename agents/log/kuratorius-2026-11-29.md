# kuratorius — savaitės suvestinė 2026-11-22 → 2026-11-29

- paleidimas: #634
- langas: `2a0fea1` (2026-11-22 16:36, prieš tai buvusio kuratoriaus pabaiga) → `736a4c6`
- matuota: 2026-11-29 18:40 (+02:00), iš `git`, `agents/runs.db`, `content/`, `assets/` — ne iš ankstesnių ataskaitų
- šio darbo failai: šis įrašas, `research/wiki/changelog.md` (1 įrašas), `research/wiki/guidelines/klausimai.md` (4 klausimai), `research/wiki/guidelines/pamokos.md` (LL-260 + LL-257 Taisyklės ir Patikros pataisa), 3 pasiūlymai `agents/proposals/2026-11-29-kuratorius-*.json`

## 1. Skaičiai

| Rodiklis | 11-22 | 11-29 | Δ |
|---|---|---|---|
| Moduliai (visi 1 kl.) | 52 | 94 | +42 |
| Užduotys | 227 | 418 | +191 |
| `optional` užduotys | 52 | 94 | +42 |
| Simuliacijos (skirtingi komponentai) | 52 | 94 | +42 |
| Garso tekstai | 757 | 1 461 | +704 |
| Garso įrašai | 1 514 | 2 922 | +1 408 |
| Pamokos (`LL-`) | 139 | 259 | +120 |
| Wiki markdown | 74 | 77 | +3 |
| Kryptys | 9 | 9 | 0 |
| Commit'ai | — | 192 | — |

Pagal dalykus (11-22 → 11-29): lietuvių k. 7 → 14, matematika 21 → 30, pasaulio pažinimas 12 → 25, technologijos 3 → 9, muzika 2 → 5, dailė 1 → 4, gyvenimo įgūdžiai 1 → 2, dorinis ugdymas 1 → 2, sąžiningumas ir žaidimai 3 → 3. Visi 42 nauji moduliai turi simuliaciją, vieną `optional` užduotį ir 9–10 min. trukmę (8 min. — 3 moduliai).

Simuliacijos tampa brangiausios, o ne tekstas: 42 naujos scenos per savaitę, kiekviena su savo elgsenos zondais (`scripts/probe_*.py`, 49 failai repo).

## 2. Kas padaryta

- **42 moduliai, po vieną kryptingą modelį.** Kryptys, kuriose savaitė judėjo: pasaulio pažinimas +13 (stebėjimas, bendruomenės, ištekliai, energija, žmonių įvairovė, traumų prevencija, saugi vieta, transporto maršrutas, augalo dalys), matematika +9 (skaiciavimas atgal, transformacijos, trūkstamas dėmuo, dviženklis + dviženklis, loginės operacijos, grupavimas, tinklelio adresas, du požymiai, seka pagal taisyklę, skaičius vardas-ar-kiekis), lietuvių k. +7 (teksto supratimas, žinutė, pasakojimo vidurys, veikėjas, nežinomas žodis, pokalbio eilė, garsinė sandara), technologijos +6 (drabužių priežiūra, elektronikos valdiklis, avalynė, audinys, maisto laikymas, baterijos rūšis), dailė +3, muzika +3, gyvenimo įgūdžiai +1, dorinis ugdymas +1.
- **Vartai išplėsti, ne tik turinys.** Šios savaitės darbai, kurie liečia visą platformą: `api.ask()` tuščios įvesties taisyklė (registry.js, #620), `check_language.has_question_signal()` trys signalai (#621), `check_registry.declared_grades()` (#621), `check_published` `?v=` aprėptis 3 → 24 importai + `pages.yml` formų šeima (#632), diakritikos varto defektas užfiksuotas (#69436).
- **Pamokų bazė +120.** Kiekvienas defektas paliko įrašą su Simptomas / Priežastis / Taisyklė / Patikra; iki šio paleidimo `check_lessons.py` → 259, po LL-260 → 260, visi su 4 laukais.
- **Padengtis:** `backlog.json` — 47 programos pozicijos, padengta 46, iš dalies 1 (`D:funkciniai-judesiai`, `(be srauto)`), **be modulio 0**.

## 3. Kas nepavyko

| Paleidimas | Vaidmuo | Būsena | Faktas |
|---|---|---|---|
| #433 | ideator | exhausted | pakeista tik ataskaita |
| #438 | simuliacijų inžinierius | exhausted | pakeista tik ataskaita |
| #445 | sistemos architektas | exhausted | pakeista tik ataskaita |
| #447 | kūrėjas | timeout | 3 603 s |
| #455 | kūrėjas | rejected | 17 failų → `_reverted/20261123T020158` |
| #456 | kūrėjas | rejected | 29 failų → `_reverted/20261123T022339` |
| #516 | sistemos architektas | exhausted | 2 741 s |
| #542 | sistemos architektas | empty | 3 486 s, tada tik ataskaita |

Iš 203 paleidimų: `published` 156, `checked` 6, `skipped` 31, `exhausted` 4, `rejected` 2, `timeout` 1, `interrupted` 1, `empty` 1.

**Užrakto laukimas:** 31 praleistas paleidimas iš viso laukė **11,5 h**, daugiausia 900 s. Dažniausiai užraktą laikė simuliacijų inžinierius (6), ideator (4), publikavimo agentas (4); 3 praleidimai užrakinėjusiojo net neįvardijo (`note: skipped: lock`, `detail` tuščias). Tai ne „agentas nedirbo“ — tai darbas, kurio negalima pradėti, ir taisyklė „neprarask jau paruošto darbo“ (LL-09) čia nepadeda.

**#455/#456 patikrinta, ne spėta.** Juodraštis `04-elektronika.json` (7 204 B, 5 užduotys, sim `elektronika`, 4 šaltiniai, 28 mp3) išsaugotas ir grąžinus jį į `content/` `check_language.py --grade 1 --strict` duoda **rc 1** su dviem klaidomis (`concept.big_idea` 11 žodžių, `tasks[4].why` 13 žodžių — riba 10). Atmetimas **teisingas**; darbas neprarastas, bet ir neįgyvendintas, o tema `D:elektronika` (#36240) tebėra atvira. Srovei laidžios medžiagos neturi nė vieno modulio: `07-elektronika` sprendžia mygtuko ir jungiklio skirtumą, `01-elektros-grandine` — kelio vientisumą.

## 4. Trys defektai, išmatuoti šiame paleidime

1. **#69438 — realus, gyvame turinyje.** `01-spalva-ir-nuotaika`: `verdictRight` = „Taip. Pasikeitė spalva, o forma liko ta pati.“ / `verdictWrong` = „Pasikeitė spalva, o forma liko ta pati.“ Skirtumas — vienas žodis. `daile.js:224` spėjimą lygina, tad šaka yra, o išvestis jos neparodo. Antra: `sim` JSON'e nėra „nuotaik“ ar „įspūd“ (0/0), nors `subtitle` ir `outcomes[1]` tai žada.
2. **#69436 — defektas realus, siūlomas taisymas klaidingas.** `LITHUANIAN_CHARS` (`validate_content.py:37`) — 1 radinys (vien apibrėžimas); neigiama kontrolė šiandien pakartota: sakinys be diakritikos → 0 klaidų, `check_language --strict` rc 0. Bet „sakei“ yra **taisyklinga** forma („jis sakė, tu sakei“), o „Niekų“ — reali DLKŽ forma. Sąrašas `sakei|matei|darei` atmestų 25 teisingus sakinius 7 moduliuose ir 24 jų garso įrašus. Tą pačią klaidą kartoja LL-257 Taisyklė (`pamokos.md:1836`).
3. **`agents/scope.py` `coverage()` — id sutapimas skaičiuojamas, bet sprendimui nenaudojamas.** `:347` skaičiuoja `matched` tik iš `title`/`subtitle`/`strand`/`outcomes`; `:354` `id_hit`; `:358–359` `covered`/`partial` sprendžia **tik** iš `matched`. Matuota: „Dienos rėžimas“ blob 0 / id 2 (`30-dienos-rezimas-mityba`), „Kūno dalys“ blob 1 / id 2 (`18-kuprine-ir-kuno-dalys`), „Ritmas ir perkusija“ blob 1 / id 2 (`02-ritmas-ir-perkusija`). Pasekmė — kasdienis promptas rodo „DAR NĖRA“ temose, kurios padengtos.

## 5. Prioritetai kitai savaitei (ne daugiau kaip 3)

1. **Uždaryti #69438 ir #69436 taip, kad jų taisymas nepakenktų turiniui.** #69438 — perrašyti `verdictWrong` taip, kad jis įvardytų vaiko pasirinkimą („Tu spėjai formą. Forma liko ta pati — pasikeitė spalva.“), ir į `sim.config` įrašyti bent vieną sakinį apie įspūdį, kad modelis atitiktų `outcomes[1]`. #69436 — prieš statant rašybos vartą **išbraukti iš sąrašo taisyklingas formas** (`sakei`, `Niekų`) ir pataisyti LL-257 Taisyklę; kitaip vartas bus raudonas 25 teisingiems sakiniams (LL-38 atvirkštinė pusė). Abu turi `high` ir liečia gyvą turinį.
2. **Suderinti `agents/scope.py` su tuo, ką `klausimai.md` jau atsakė.** Du konkretūs pakeitimai: (a) `coverage()` turi skaičiuoti `matched` su failo vardu (`id_hit` jau apskaičiuotas — reikia jį naudoti sprendimui, ne rikiavimui), kad „Dienos rėžimas“, „Kūno dalys“ ir „Ritmas ir perkusija“ nebeatrodytų kaip darbas; (b) iš `scope.json` `min_topics` pašalinti keturias temas, kurias `klausimai.md:63–77` jau paneigė kaip 1 kl. programai nepriklausančias (Asmens higiena, Orų reiškiniai, Saugaus eismo taisyklės, Nusiraminimo būdai) — tai žmogaus sprendimas `scope.json` faile, todėl reikia jo patvirtinimo, o ne agento vienpusio pakeitimo.
3. **Sustabdyti paruošto darbo praradimą `exhausted` / `empty` paleidimuose.** Šią savaitę 5 paleidimai baigėsi taip, kad repo nepakito nieko (`#433`, `#438`, `#445`, `#516`, `#542`), nors trys iš jų dirbo 20–58 min. Būtinas minimalus reikalavimas: prieš baigiantis žingsniams, įrašyti bent vieną darbo failą (juodraštį su `[PATIKRINTI]`), o ne tik ataskaitą. Antra dalis — 11,5 h užrakto laukimo: 3 praleidimai net neįvardijo, kas laikė užraktą, tad `run.py` `detail` laukas turi būti privalomas.

## 6. Ko ši suvestinė nepasako

- **Scenų peržiūros žmogaus akimi nebuvo.** `docs/KURINIO-STANDARTAS.md:249` jos reikalauja kiekvienai naujai scenai; šią savaitę jų 42, o nei viename kūrėjo ar simuliacijų inžinieriaus log'e nėra to teiginio (`grep` → 0). Vietoj to — dvigubi matavimo zondai (SVG → `canvas`, pikseliai, `getBoundingClientRect`). Įrašyta kaip klausimas, ne kaip teiginys, kad scenos blogos: aš jų nemačiau, o matavimai žali.
- **Padengties skaičiuoklė vis dar lygina žodžius, ne dalyką.** `klausimai.md:405`, `:462` jau aprašė, kad `_matches()` priskiria modulį pagal vieną bendrą žodį (`judesys`, `seka`). Šiandien prie to pridėjau `coverage()` pusę (4 punktas, 3 defektas). Abi — ne kuratoriaus taisymo sritis.
- **Nei vieno modulio neperrašiau ir nepašalinau.** Vaidmens ribos: `content/`, `assets/`, `docs/`, `AGENTS.md` neliesti.
- **Nauja pamoka šiame paleidime:** LL-260 („Taisymo sąrašas, kurį sudarė įrankis, o ne žodynas“) — ji gimė iš #69436 siūlomo sąrašo, kuriame dvi formos yra taisyklingos. LL-257 Taisyklė ir Patikra pataisytos, kad nebereikštų tų pačių žodžių; pamokos netrinamos, tad pataisa įrašyta su nuoroda į LL-260, o ne perrašant simptomą.
