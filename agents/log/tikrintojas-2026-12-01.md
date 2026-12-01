# Tikrintojas — 2026-12-01 (paleidimas #669)

**Defektas rastas ir pataisytas: paslėpti valdikliai buvo matomi ir paspaudžiami.**
Žymių: `LL-285` · pasiūlymas `#69172` (užimtas) · naujas vartas `scripts/check_ui.py` (9 žingsnis) · naujas zondas `scripts/probe_hidden_gate.py` 7/7.

## 1. Tikra komandų išvestis

```
python3 scripts/validate_content.py --grade 1          → Rezultatas: 0 klaidų, 0 įspėjimų  (rc 0)
python3 scripts/validate_content.py --grade 1 --strict → Rezultatas: 0 klaidų, 0 įspėjimų  (rc 0)
python3 scripts/check_audio.py    → ✔ Garsas pilnas: 1599 tekstų (iš jų 8 — tiesioginės api.speak eilutės
                                    simuliacijų kode), 3198 įrašų, visi iš Piper balso, naudojama 3198 iš 3198 mp3.
ffprobe per visus 3198 mp3        → Counter({'22050,1': 3198})      ← kitų dažnių 0
python3 scripts/check_ui.py       → Perskaityta: 12 simuliacijų failų / Rezultatas: 0 klaidų, 0 įspėjimų (rc 0)
python3 scripts/check_language.py --grade 1
                                  → Moduliai: 103 · klaidos: 0 · įspėjimai: 0 · pastabos: 68 · sakinio riba: 10 ž.
python3 scripts/check_registry.py → grade-01: kryptys 9 · index 103 · failai 103 · užduotys 458 (optional 103)
                                    · sim 103 · path 103 · našlaičiai 0 ; PROBLEMŲ: 0 (rc 0)
python3 scripts/check_docs_facts.py → Dokumentų skaičiai: 0 klaidų, 0 įspėjimų
python3 scripts/check_lessons.py  → ✔ Pamokos: 285 įrašai, visi su 4 laukais.
python3 scripts/check_art.py      → ✔ Iliustracijos: 10 simuliacijų failai naudoja art.js, legacy: 1
python3 scripts/check_refs.py      → ✔ Vidaus nuorodos: 27 nuorodų 16 JS failuose ir 2 HTML — visos veda į esantį failą
python3 scripts/curriculum_backlog.py --check → ✔ Padengties eilė suderinta: 47 pozicijų, 0 be modulio
.venv/bin/python scripts/check_view.py --viewports desktop,phone,small
                                  → Patikrinta: 309 (maršrutų: 103 · plotų: 3) · problemos: 0 (rc 0)
scripts/probe_*.py (68 failai)     → PROBE_FAIL=0 of 68
```

HTTP kodai (gyva svetainė, `curl -o /dev/null -w "%{http_code}"`):

```
https://one-man-company.github.io/suprask/                                200
https://one-man-company.github.io/suprask/content/lt/grade-01/index.json   200
https://one-man-company.github.io/suprask/assets/css/main.css             200
```

**0 klaidų** visuose vartuose, trys gyvi adresai — 200/200/200.

## 2. Rastas defektas: `hidden` nepaslepia (LL-285)

Matavau **visus 103 modulius** realiame Chromium @360 ir tikrinau kiekvieną `[hidden]`
elementą: `el.hidden`, `getComputedStyle().display`, `getBoundingClientRect()` ir
`document.elementFromPoint()`.

Prieš:

```
maršrutai: 103 · modulių su matomu hidden elementu: 4
  matematika/04-skaiciu-tiese: 2
      button #sl-minus-ten class="btn secondary" display=flex 92×48  txt „− 10“   clickable=True
      button #sl-plus-ten  class="btn secondary" display=flex 92×48  txt „+ 10“   clickable=True
  technologijos/02-medziagu-bandymas: 2
      button #mb-weigh class="btn secondary" display=flex 124×48 txt „Pasverk“
      button #mb-next  class="btn ghost"     display=flex 193×48 txt „Kitos kaladėlės“
  technologijos/03-lankstymas-ir-karpiniai: 3
      button #lk-cut  class="btn secondary" display=flex 164×48 txt „Įkerpk skylę“  clickable=True
      button #lk-open class="btn secondary" display=flex 158×48 txt „Atverk lapą“
      button #lk-next class="btn ghost"     display=flex 153×48 txt „Kitas lapas“
```

Po (`assets/css/main.css`: `[hidden] { display: none !important; }`):

```
maršrutai: 103 · modulių su matomu hidden elementu: 0
```

**Priežastis.** `main.css` `.btn` (162 eil.) turi autorinę `display: inline-flex`, o
naršyklės `[hidden] { display: none }` yra user-agent taisyklė, kuri autoriaus taisyklei
nelygi. `main.css` savo `[hidden]` taisyklės neturėjo (`grep '[hidden]'` → 0). `muzika.js`
tai žinojo (1372, 1795 — papildomas `style.display = "none"`), kiti sim failai — ne.
Nė vienas vartas to nematė: `check_view.py` matuoja slinktį ir taikinius (paslėptam
elementui nieko netinka), `check_ui.py` — CSS taisyklių buvimą, ne pasekmę.

**Ką matė vaikas.** Trumpojoje skaičių tiesėje dešimtukų šuoliai „− 10“ / „+ 10“ buvo
matomi ir paspaudžiami, nors `syncTen()` juos būtent ten slepia; modulyje
`02-medziagu-bandymas` po pirmo bandymo vietoj „Nuleisk į vandenį“ atsirasdavo veikiantis
„Kitos kaladėlės“, kurio modelis dar nepasiūlė.

**Taisymas — šaknis, ne 12 eilučių.** Viena CSS taisyklė dengia visas simuliacijas
(įskaitant inline `style`). `assets/js/**` neliesti.

## 3. Vartas, kuris to nepaleis antrą kartą

`scripts/check_ui.py` 9 žingsnis (be naršyklės, veikia CI): `main.css` privalo turėti
`[hidden]` taisyklę su `display: none !important`; komentarai prieš tikrinimą išimami
(LL-277 — ieškoma taisyklės, ne žodžio).

`scripts/probe_hidden_gate.py` → **7/7**, be tinklo, < 1 s:

```
✔ S1 dabartinis main.css praeina
✔ S2 be [hidden] taisyklės kerta — main.css: nėra `[hidden]` taisyklės (LL-285)
✔ S3 [hidden] be !important kerta — main.css: `[hidden]` be `display: none !important` (LL-285)
✔ S4 !important be display:none kerta
✔ S5 komentaras taisyklės nebeatstoja
✔ S6 tikras repo: rc 0, 0 klaidų, 0 įspėjimų
✔ S7 neigiama kontrolė per main(): be taisyklės rc 1
```

S7 — neigiama kontrolė **per patį vartą**: laikinoje `main.css` kopijoje taisyklės nėra,
ir `check_ui.main()` kerta su `LL-285`. Tai įrodo, kad vartas kerta, o ne tik egzistuoja.

## 4. Kiti patikrinti dalykai (be defektų)

- **`index.json` ↔ moduliai:** 103/103 eilutės, `title`/`subtitle`/`minutes`/`sim` —
  0 nesutapimų.
- **`sim.component` ↔ `SIMS`:** 103/103 registruoti (134 raktai kode, kai kurie bendri).
- **Užduočių schema:** 458 užduotys, 0 nežinomų raktų (nei `task`, nei `concept`,
  nei `sim`, nei `teacher` lygmenyje).
- **Užuominos ir atsakymai:** `hint_leaks_option()` per 458 užduotis — 0 radinių
  (jokia užuomina neužsimena teisingo varianto nei žodžiu, nei linksniu).
- **Dublikatai JSON raktuose** (visas `content/lt/**`) — 0.
- **Dokumentuose deklaruoti skaičiai** (`README`, `ARCHITEKTURA`, wiki) — `check_docs_facts.py` 0/0.

## 5. Nepaliesta / ne mano sprendimas

- `#69706` (kritika/high) — rašybos sąrašas `validate_content.py`. Jo teiginys apie
  „sakei“/„Niekų“ **teisingas** (abi formos tikrai egzistuoja), tad #69436 siūlomas vartas
  būtų raudonas 25 taisyklingiems sakiniams — tai LL-38 šeima. Netaistyta: sprendimas
  priklauso pasiūlymo autoriui, o `docs/KURINIO-STANDARTAS.md:218` teiginį „tikrina
  diakritiką“ reikia arba įgyvendinti, arba išbraukti. Rašoma į klausimus
  (žr. `research/wiki/guidelines/klausimai.md`).
- `#60487` (18 netariamų sim teksto laukų), `#52529` (tuščia pradinė būsena),
  `#55248` (`check_scene_text.py` — naujas įrankis), `#56655` (`agents/run.py`),
  `#60488`, `#69708` — kitų vaidmenų arba turinio sprendimo reikalaujantys darbai.
- Sim teksto dydis < 14 px @360: **87 iš 309** patikrų (buvo 90/279 prie 93 modulių).
  Standartas px ribos neįvardija, tad tai pastaba, ne vartas.
- `check_published.py` → `1 pasenęs kodas: assets/css/main.css repo 38086 B, gyvai 37648 B`
  — tai **šio darbo** failas; publikuoja bėgiklis (ne tikrintojo darbas).

## 6. Būsena

`agents/state.json` → `last_validation` atnaujintas: 0 klaidų, 0 įspėjimų, 103 moduliai,
458 užduotys, 103 sim, 3198 garso įrašai (22050 Hz mono), 0 UI klaidų, `check_view` 309/0,
HTTP 200/200/200.
