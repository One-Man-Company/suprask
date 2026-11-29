ĮGYVENDINTA: #52082, #48400

# Tikrintojas — 2026-11-29 (run 621)

Paleidimo metu žinota:
- HEAD: 34668eb, šaka agent/kurejas-2026-11-29, darbo medis švarus
- modulių indekse: 93 (paskutinė mano patikra run 594 fiksavo 87 — nuo tada +6 moduliai)
- platformos būklė pagal bėgiklį: 93 moduliai, 414 užduočių, 93 sim, 2878 garso failų (100,6 MB)

Laukiama: validate_content, check_audio, check_ui, check_registry, check_view, check_published, HTTP kodai, state.json.

---

# Rezultatas — 2026-11-29 (run 621)

ĮGYVENDINTA: #52082, #48400

**0 klaidų.** Turinys, garsas, sąsaja ir gyva svetainė švarūs. Bet radau du vartus,
kurie buvo žali prie **išmatuoto** defekto — abu `scripts/`, abu turėjo atvirus
pasiūlymus — ir juos pataisiau su neigiamomis kontrolėmis.

## Tikra komandų išvestis

HEAD `34668eb`, šaka `agent/kurejas-2026-11-29`, 93 moduliai.

```
python3 scripts/validate_content.py            → Rezultatas: 0 klaidų, 0 įspėjimų · ✔ Turinys atitinka standartą (rc 0)
python3 scripts/validate_content.py --strict   → Rezultatas: 0 klaidų, 0 įspėjimų (rc 0)
python3 scripts/check_audio.py                 → ✔ Garsas pilnas: 1439 tekstų (iš jų 8 tiesioginės api.speak eilutės), 2878 įrašų, visi iš Piper, naudojama 2878 iš 2878 mp3 (rc 0)
ffprobe per 2878 mp3                           → Counter({'22050,1,64000': 2878}), kitų dažnių 0
python3 scripts/check_ui.py                    → Perskaityta: 12 simuliacijų failų · Rezultatas: 0 klaidų, 0 įspėjimų (rc 0)
python3 scripts/check_registry.py              → index 93 · failai 93 · užduotys 414 (optional 93) · sim 93 · path 93 · našlaičiai 0 · PROBLEMŲ: 0 (rc 0)
python3 scripts/check_registry.py --grade 1    → tas pats, PROBLEMŲ: 0 (rc 0)
python3 scripts/check_language.py --grade 1 --strict → Moduliai: 93 · klaidos: 0 · įspėjimai: 0 · pastabos: 62 · sakinio riba: 10 ž. (error) (rc 0)
.venv/bin/python scripts/check_view.py         → Patikrinta: 279 (maršrutų: 93 · plotų: 3) · problemos: 0 (rc 0)
python3 scripts/check_published.py             → ✔ Repo ir gyva svetainė sutampa …, versija 34668eb8 (rc 0)
python3 scripts/check_published.py --scope     → ✔ Klasės rėmas vientisas (rc 0)
python3 scripts/check_published.py --path-order→ ✔ Maršruto tvarka nepajudėta — 93 žingsnių (rc 0)
python3 scripts/check_docs_facts.py            → Dokumentų skaičiai: 0 klaidų, 0 įspėjimų (rc 0)
python3 scripts/curriculum_backlog.py --check  → ✔ Padengties eilė suderinta: 47 pozicijų, 0 be modulio (rc 0)
python3 scripts/check_lessons.py               → ✔ Pamokos: 253 įrašai, visi su 4 laukais (rc 0)
scripts/probe_*.py (46 failai)                 → PROBE_FAIL=0
```

Trijų gyvos svetainės adresų HTTP kodai:

```
https://one-man-company.github.io/suprask/                                → 200
https://one-man-company.github.io/suprask/content/lt/grade-01/index.json  → 200
https://one-man-company.github.io/suprask/content/lt/grades.json          → 200
```

**0 klaidų.** 200 / 200 / 200.

## Kas pataisyta (mano sritis — vartai, ne turinys)

### 1. `check_language.py` — vartas atmetė natūralų klausimą (#52082, pamoka LL-192)

Klausiamąjį žodį tikrino vienas baltasis sąrašas (`kiek|kur|kaip|kodėl|kuo|kada|…|kas|ar`
+ liepiamosios formos). Jame nebuvo „ką“, „ko“, „kam“, „kokia“, „kuris“ — todėl
`15-nezinomas-zodis` kažkada buvo perrašytas iš „Ką darysi toliau?“ į prastesnį
„Kaip darysi toliau?“ vien tam, kad vartai būtų žali.

Matuota senuoju sąrašu (16 natūralių pirmoko klausimų) — atmetė **10**:

```
Ką darysi toliau?            Ko trūksta piešinyje?         Kam reikia vandens?
Kokia spalva?                Kokį skaičių girdi?            Kokie daiktai telpa į dėžę?
Kurią kortelę rinksies?      Kuris paveikslėlis rodo rytą?  Kelintas tai paveikslėlis?
Su kuo draugauja Lapė?
```

Pakeista: trys signalai (`Q_START` — klausiamasis sakinio pradžioje, `Q_ANY` — bet kur
kamiene, jei sakinys baigiasi „?“, `ACTION` — liepiamoji forma) ir viena funkcija
`has_question_signal()`. Po pataisos 0 iš 16; teiginiai („Tai yra piešinys.“,
„Žinau, ką jis daro.“, „Obuolys raudonas.“) vis dar pranešami. Visi 93 moduliai —
0 naujų įspėjimų, tad pataisa nieko nepalietė turinio.

### 2. `check_registry.py` — neskelbiamos klasės moduliai buvo „PROBLEMŲ: 0“ (#48400)

Įrankis eina per visus `content/lt/grade-*/index.json`, tad neskelbiamą klasę mato ir
išspausdina. Matuota laikiname repo su `content/lt/grade-02/` (1 modulis, savo
`index.json` ir `path.json`):

```
grade-02: kryptys 1 · index 1 · failai 1 · užduotys 1 (optional 1) · sim 0 · path 1 · našlaičiai 0
PROBLEMŲ: 0
RC = 0
```

Pasekmė: PR su naujos klasės katalogu praeidavo visus vartus (`validate_content.py` eina
tik per `status: live`), `pages.yml` nukopijuoja visą `content/`, tad moduliai svetainėje
yra, o naršyklė jų niekada neprašo (`app.js` rodo tik `status: live`) — vaikas jų
nepasieks. Pataisyta: `declared_grades()` skaito `content/lt/grades.json`; katalogas,
kurio sąraše visai nėra, yra klaida su modulių skaičiumi ir sprendimu; sugadintas
`grades.json` → rc 2. `planned` klasė lieka deklaruota (ne klaida) — ruošiamas turinys
yra deklaracija (LL-18: taisyklinga būsena negali būti baudžiama).

## Du nauji vartai (be tinklo, įsijungia į CI `probe_*.py` ciklą)

```
python3 scripts/probe_klausiamasis.py   → 27/27 lūkesnių išsipildė (rc 0)
python3 scripts/probe_registry_remas.py → 7/7 lūkesnių išsipildė (rc 0)
```

Kiekvienas turi **neigiamą kontrolę**, kuri įrodo, kad defektas buvo realus, o ne kad
naujas kodas gražiai atrodo:

- `probe_klausiamasis` A1: senasis regex atmetė 10 iš 16;
- `probe_registry_remas` B3: su senuoju `declared_grades()` ta pati būsena — rc 0, su nauju — rc 1.

## Žurnalas

- `research/wiki/guidelines/pamokos.md` — LL-192 pažymėta **uždaryta** (jos teiginys
  „neigiama kontrolė šiandien rodo, kad pirmasis vis dar pranešamas“ tapo neteisingas —
  būtent tai ir buvo defektas); nauja pamoka **LL-253** „Vartas, kuris matuoja failų
  buvimą, o skelbia vaiko kelią“ (Simptomas / Priežastis / Taisyklė / Patikra).
  `check_lessons.py` → 253 įrašai, visi su 4 laukais.
- `research/wiki/changelog.md` — įrašas „Tikrinimas #621“.
- `agents/state.json` `last_validation` — run 621, 93 moduliai, visi skaičiai aukščiau.

## Nepaliesta — ir kodėl

- **Sim teksto dydis @360 px:** 90 iš 279 patikrų < 14 px (žemiausi 8,6
  `12-bendradarbiavimo-tiltas` „Tu“, 9,2 `22-medziai-krumai-zoles` „0“, 9,7
  `19-simto-skaiciu-lentele` „100“). Pastaba, ne vartas: `docs/` px ribos neįvardija,
  o raudoni vartai 90 modulių be pataisymo moko juos apeiti. Issue #3 tebegalioja.
- **#60487** (18 rodomų, bet netariamų `10-gyvunu-grupes` laukų: `place`, `trait`,
  `winter`). Sprendimas yra turinio/UX (`generate_audio.py` raktų sąrašas), ne patikros.
- **#49670, #52529, #55248, #55247** — reikalauja naujo varto ar standarto sprendimo;
  #56655 (`push_backlog()` be vartų) ir #56416 (`check_refs.py` adreso atžvilgiu) —
  bėgiko/publikavimo sritis.
- **Turinio defektai** (#60737, #60736, #59756, #59753) — kūrėjui; pedagoginės prasmės
  netaisau.
- **Naujų GitHub issue nekelta:** turinio klaidų 0, o abu šios dienos defektai buvo
  `scripts/` ir jau turėjo pasiūlymus su numeriais — juos įgyvendinau, o ne kūriau antrą
  bilietą.

**Baigtis:** 0 klaidų · 200 / 200 / 200 · `state.json` atnaujintas.
