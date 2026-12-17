# simuliaciju-inzinierius — 2026-12-17T1101

- paleidimas: #967 (manual)
- trukmė: 1164s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ content/lt/grade-01/pasaulio-pazinimas/47-asmens-higiena.json
│ @@ -50,7 +50,7 @@
│        ],
│        "keep": {
│          "start": 0.85,
│ -        "vanduo": 0.73,
│ +        "vanduo": 1,
│          "trynimas": 0.5,
│          "muilas": 0.07
│        },
│ assets/js/sims/pasaulis.js
│ @@ -8391,8 +8391,10 @@
│  /* ------------------------------------------------------------------ */
│  /* Modelio klausimas vienas: ar vien vandens užtenka? Todėl kinta TIK
│     priemonė (vanduo / vanduo ir trynimas / muilas, vanduo ir trynimas), o
│ -   matomas dydis — plėvelės storis ant delnų. Kiekviena priemonė plėvelę
│ -   tik SUMAŽINA (`keep` < 1), todėl ji negali „ataugti“ išbandžius kitą
│ +   matomas dydis — plėvelės storis ant delnų. Priemonė plėvelę arba
│ +   mažina, arba palieka tokią pačią (`keep` ≤ 1): vanduo jos nekeičia
│ +   (`keep` = 1), todėl ekrane nesikeičia nė vienas pikselis, o trynimas
│ +   ir muilas ją mažina. Dėl to plėvelė negali „ataugti“ išbandžius kitą
│     būdą atvirkščia tvarka. Tekstas imamas iš DABARTINĖS plėvelės, ne iš
│     paspausto mygtuko — kitaip sakinys „plėvelė liko“ atsirastų po to, kai
│     jos jau nebėra (LL-17, LL-42).
ĮGYVENDINTA: #121201

Simuliacija: `47-asmens-higiena` (`rankos-ir-muilas`, `assets/js/sims/pasaulis.js`), sim.config modulyje `content/lt/grade-01/pasaulio-pazinimas/47-asmens-higiena.json`.

Klaidinga nuostata, kuri buvo pašalinta
- Simuliacijos parametras `keep.vanduo = 0.73` teigė, kad vien vanduo nuima 27 % riebalų plėvelės: paspaudus „Tik vanduo“ plėvelė krito 0,850 → 0,620, o jos nepermatomumas 0,71 → 0,56. Tuo pačiu ekranas sakė „Vanduo riebalų neima.“, o modulio didžioji idėja ir `teacher.misconceptions` sako, kad po vien vandens plėvelė lieka visa. Modelis prieštaravo savo pačios tekstui.
- Pataisa: `keep.vanduo: 0.73 → 1` (vanduo plėvelės nekeičia; trynimas 0,5 ir muilas 0,07 liko). `pasaulis.js` komentaras atnaujintas: priemonė plėvelę mažina arba palieka tokią pačią (`keep` ≤ 1), vanduo = 1.

Patikra 360 px ekrane (Chromium, tikras serveris 127.0.0.1:8901, `pageerror`/`console.error` 0, `scrollWidth − innerWidth` 0)
- Prieš: START film=0.850 op=0.71 → „Tik vanduo“ film=0.620 op=0.56, readout „Plėvelė beveik visa.“, note „Tu sakei: užteks vien vandens. Vanduo riebalų neima.“
- Po: START film=0.850 op=0.71 → „Tik vanduo“ film=0.850 op=0.71 (nė vienas pikselis nepasikeitė), readout/note tie patys; „Vanduo ir trynimas“ 0.425/0.44; „Muilas, vanduo ir trynimas“ 0.030/0.20, `simDone` įrašytas tik po trečio veiksmo.
- Kitos tvarkos (muilas→trynimas→vanduo ir po „Iš naujo“ trynimas→muilas→vanduo): plėvelė tik mažėja arba nekinta, pabaiga 0.030, `simDone` pasiekiamas abiem atvejais. Taikiniai 360 px: spėjimo 147×56, veiksmų 301×56, „Iš naujo“ 301×48.

Vartai (tikra išvestis)
- `python3 scripts/validate_content.py --grade 1 --strict` → „Rezultatas: 0 klaidų, 0 įspėjimų“ / „✔ Turinys atitinka standartą.“ rc 0
- `python3 scripts/check_ui.py` → „Perskaityta: 12 simuliacijų failų / Rezultatas: 0 klaidų, 0 įspėjimų / ✔ Sąsaja atitinka pagrindines taisykles.“ rc 0
- `.venv/bin/python scripts/check_view.py --base http://127.0.0.1:8901/ --module 47-asmens-higiena --viewports desktop,phone,small --walk 8` → „Patikrinta: 3 … problemos: 0“; „--walk 8: moduliai 3 · būsenos 18 · problemos 0 · praleista 0 / ✔ Kiekviena paspaudyta būsena telpa ir turi tekstą.“ rc 0
- tas pats su `--text-scale 200` → „Tekstas 200 %: patikrinta 3 · problemos: 0“ rc 0
- `.venv/bin/python scripts/check_view.py --base http://127.0.0.1:8901/` (visa 1 klasė, desktop/phone/small) → „✔ Visi moduliai matomi ir telpa visuose plotuose (su Brave skydų blokais).“ rc 0 (tik `sim_font_notes` informacinės pastabos, jų nekeičiau)
- `python3 scripts/check_audio.py` → „✔ Garsas pilnas: 4715 tekstų … 9430 įrašų … naudojama 9430 iš 9430 mp3.“ rc 0 (tekstų nekeičiau, įrašų nereikėjo generuoti)

Pakeisti failai
- `content/lt/grade-01/pasaulio-pazinimas/47-asmens-higiena.json` — `sim.config.keep.vanduo: 0.73 → 1`
- `assets/js/sims/pasaulis.js` — `rankosMuilas` komentaras apie `keep` ≤ 1 ir vandens `keep` = 1 (kodo elgsena nesikeitė)

Pastabos
- Pasiūlymas #121201 `agents/runs.db` yra `blocked` (po nepavykusio kūrėjo #956), todėl bėgiklio uždarymo logika jo neuždarys — palikta kaip yra; kitų pasiūlymų šiame paleidime nepateikiau ir kitų modulių/simuliacijų neliečiau.
- Naujos pamokos nepridėjau: radinys patenka į esamą LL-13 / LL-42 šeimą (modelio parametras ir sakinys turi sutarti), o `research/wiki/guidelines/pamokos.md` ne mano vaidmens failas.

## klaidos

```
session_id: local-5cea30dfc2ed6134fe698694990e387025f74864e33a65455c1f693d2b3701ef
```
