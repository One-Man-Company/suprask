# sistemos-architektas — 2026-12-18T2022

- paleidimas: #998 (manual)
- trukmė: 1003s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ agents/db.py
│ @@ -190,7 +190,18 @@
│
│
│  def upsert_proposals(files: list[pathlib.Path]) -> int:
│ -    """Nuskaito agents/proposals/*.json ir įrašo į DB (idempotentiškai)."""
│ +    """Nuskaito agents/proposals/*.json ir įrašo į DB (idempotentiškai).
│ +
│ +    `ON CONFLICT` atnaujina turinį, bet būseną keičia KRYPTINGAI: failo
│ +    `"status": "new"` niekada nepanaikina DB `done` / `blocked` / `obsolete`
│ +    (triage ir publikavimo sprendimai turi išlikti). Tačiau aiškiai faile
│ +    įrašyta galutinė būsena (`done`, `obsolete`, `blocked`) pažymi dar `new`
│ +    esantį įrašą — kaip žadama agents/README.md. Anksčiau `upsert_proposals()`
│ +    ignoravo VISAS failo būsenas: #41652 buvo įgyvendintas #484 ir jo failas
│ +    pažymėtas `done`, bet DB liko `new`, todėl eilė 25 dienas kartojo jį kaip
│ +    neatliktą darbą (LL-101). Atgal (terminalus → `new`) būsena niekada
│ +    negrįžta — žmogaus atblokavimas per `queue_repair` yra atskiras veiksmas.
│ +    """
│      count = 0
│      with connect() as conn:
│          for f in files:
│ @@ -204,10 +215,22 @@
│                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
│                     ON CONFLICT(file) DO UPDATE SET
│                       title=excluded.title, body=excluded.body, target=excluded.target,
│ -                     priority=excluded.priority, evidence=excluded.evidence
│ -                   -- „status“ SAMONINGAI neperrašomas: pasiūlymo failas visada sako
│ -                   -- „new“, o tikroji būsena (done / blocked / obsolete) gyvena DB.
│ -                   -- Anksčiau ši eilutė grąžindavo įgyvendintus pasiūlymus į eilę.""",
│ +                     priority=excluded.priority, evidence=excluded.evidence,
│ +                     status=CASE
│ +                       WHEN status = 'new'
│ +                            AND excluded.status IN ('done', 'obsolete', 'blocked')
│ +                       THEN excluded.status
│ +                       ELSE status
│ +                     END,
│ +                     note=CASE
│ +                       WHEN status = 'new'
│ +                            AND excluded.status IN ('done', 'obsolete', 'blocked')
│ +                            AND (note IS NULL OR note = '')
│ +                       THEN 'būsena iš pasiūlymo failo: ' || excluded.status
│ +                       ELSE note
│ +                     END
│ +                   -- „status“ iš failo perrašomas TIK kryptingai: šabloninis
│ +                   -- `new` niekada neatidaro jau uždaryto įrašo.""",
│                  (
│                      rel,
│                      data.get("role"),
│ agents/README.md
│ @@ -64,7 +64,7 @@
│
│  `system_report.py` rodo `exhausted` atskira kolona `talpa`: paleidimas prarastas (todėl įskaičiuojamas į „nenaud.“), bet priežastis yra biudžetas, o ne tuščias darbas.
│
│ -Užraktai: kiekvienas vaidmuo turi savo `.run.<vaidmuo>.lock`, todėl kūrėjo eilė neblokuoja kitų agentų; git operacijos (commit + merge + push) serializuojamos atskiru `.git.lock`. Du skirtingi vaidmenys vis tiek dirba viename darbiniame kataloge, todėl prieš paleidimą bėgiklis sutvarko paliktus pakeitimus (`[sistema]` commit'as).
│ +Užraktai: visi vaidmenys dalijasi vienu rašymo užraktu `.run.lock`, kuris laikomas visą paleidimą ir perduodamas atėjimo tvarka (`agents/.wait/`); antrasis vaidmuo laukia, o ne praleidžia savo lango, iki kol paleidžiamas laikytojas baigia arba pasiekia keitimų tašką (žr. `docs/AGENTU-SISTEMA.md` „Rašymo užraktas“). Kūrėjo eilė dirba po vieną pasiūlymą atskirame paleidime, todėl tarp jų užraktas atleidžiamas kitiems. Git operacijos (commit + merge + push) serializuojamos atskiru `.git.lock`. Du skirtingi vaidmenys vis tiek dirba viename darbiniame kataloge, todėl prieš paleidimą bėgiklis sutvarko paliktus pakeitimus (`[sistema]` commit'as).
│
│  ## Pasiūlymai
│
│ docs/AGENTU-SISTEMA.md
│ @@ -1,6 +1,6 @@
│  # Agentų sistema
│
│ -Dvylika vaidmenų, kurie kasdien vysto SUPRASK: randa temų, kuria metodus, rašo modulius, tobulina simuliacijas ir tikrina rezultatą. Šis dokumentas aprašo, **kaip darbas patenka į svetainę** ir kaip diagnozuoti, kai nepatenka.
│ +Penkiolika vaidmenų, kurie kasdien vysto SUPRASK: randa temų, kuria metodus, rašo modulius, tobulina simuliacijas ir tikrina rezultatą. Šis dokumentas aprašo, **kaip darbas patenka į svetainę** ir kaip diagnozuoti, kai nepatenka.
│
│  ## Grandinė
│
│ docs/AGENTU-SISTEMA.md
│ @@ -81,9 +81,12 @@
│     720 minučių vienam paleidimui (12 h, `TimeoutStartSec` 13 h).
│
│  **Laikas parinktas pagal kitus agentus:** ideatorius siūlo 07:10, metodininkas prideda metodus
│ -08:20, o kūrėjas pradeda 09:00 — eilė jau pripildyta ir su metodais. Kūrėjas dirba iki 12 h, bet
│ -turi **savo užraktą** (`.run.kurejas.lock`), todėl sim inžinierius (11:00), dizaineris (12:30) ir
│ -kritikas (14:00) nebelieka užblokuoti. Git operacijos serializuojamos atskiru `.git.lock`.
│ +08:20, o kūrėjas pradeda 09:00 — eilė jau pripildyta ir su metodais. Kūrėjas dirba eilės režimu:
│ +kiekvienas pasiūlymas — atskiras paleidimas, po jo bendras rašymo užraktas (`.run.lock`)
│ +atleidžiamas, o laukiantys vaidmenys (sim inžinierius 11:00, dizaineris 12:30, kritikas 14:00)
│ +imami atėjimo tvarka (FIFO) ir nelieka praleisti. Ypatingo „savo užrakto“ vaidmeniui
│ +nebėra — `.run.<vaidmuo>.lock` failai likę tik istoriškai. Git operacijos serializuojamos
│ +atskiru `.git.lock`.
│
│  Todėl per dieną apdorojama iki 8 pasiūlymų, o ne vienas, ir eilė gali išsekti. Kai eilė tuščia,
│  paleidimas baigiasi — kitas tikrina vėl pagal grafiką (09:30).
│ scripts/probe_proposal_file_status.py
│ @@ -0,0 +1,155 @@
│ +#!/usr/bin/env python3
│ +"""Zondas `db.upsert_proposals()` kryptingam būsenos atnaujinimui.
│ +
│ +Kodėl šis failas egzistuoja
│ +---------------------------
│ +`agents/README.md` žadėjo: „Jei nori, kad būsena pasikeistų iš failo, įrašyk ją
│ +aiškiai (`done`, `blocked`, `obsolete`).“ O `agents/db.py::upsert_proposals()`
│ +`ON CONFLICT` ignoravo VISAS failo būsenas. Todėl #41652 b

… PRALEISTA 3010 SIMBOLIŲ IŠ 21010 (įrankių išklotinės) — visa ataskaita: agents/work/sistemos-architektas/00998/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)


│ @@ -2391,3 +2391,10 @@
│  - **Taisyklė:** kai kriterijaus ar išvados sakinyje kalbama apie pastebėtus žmones, rašyti šalutinį pažyminį **„žmonės, kuriuos sutikai“** — veiksmažodis lieka su asmeniu, valdymas matomas, reikšmė vienareikšmė. Vaikams skirtuose teiginiuose vengti kitų dūreikšmių dalyvių, kurių viena reikšmė kasdienė (pvz., „sutikti“, „pasirinkti“).
│  - **Patikra:** `grep -n "sutikti žmonės\|sutiktų žmonių" content/lt/grade-01/lietuviu-kalba/04-kaip-zmones-sveikinasi.json` → po pataisos 0 radinių (šiandien 6 JSON laukus pakeitė 3 grupės × `seen`/`most`); `python3 scripts/validate_content.py --grade 1` 0/0; `python3 scripts/check_language.py --grade 1` 0/0; sim kodo likę 2 lankai (`calba.js:762,770`) — atviras pasiūlymas `2026-12-18-kalbu-redaktorius-sutikti-zmones-sim-kode.json`.
│
│ +## LL-337 — Sutartis aprašyta README, o `upsert` jos nevykdo: `done` failas lieka `new` eilėje
│ +
│ +- **Simptomas:** 2026-12-18 (paleidimas #998) `agents/proposals/2026-11-23-publikavimo-agentas-path-tvarka.json` jau nuo 2026-11-23 (`#484`) turi `"status": "done"` ir evidence eilutę „ĮGYVENDINTA paleidime #484“, o `scripts/check_published.py` turi `path_reordered`, `path_inserted_midsequence`, `path_order_checked`. Vis dėlto `agents/runs.db` rodė `#41652 status='new'`, `system_report.py` skaičiavo jį tarp 20 sisteminių pasiūlymų, o `check_agents.py` — tarp laukiančių >3 d. Eilė 25 dienas siūlė atliktą darbą.
│ +- **Priežastis:** `agents/README.md:87` žadėjo: „Jei nori, kad būsena pasikeistų iš failo, įrašyk ją aiškiai (`done`, `blocked`, `obsolete`).“ Tuo pačiu `agents/db.py::upsert_proposals()` `ON CONFLICT` atnaujino tik `title/body/target/priority/evidence`, o `status` sąmoningai praleido — vadinasi, dokumentuota failo būsenos kryptis neveikė nė vienam įrašui. Tai LL-21 šeima (skaičius/dokumentas, kurio niekas neperskaičiuoja) ir LL-37 atvirkštinė pusė: sutartis buvo tyli, nes jos vykdymas buvo paliktas žmogui, o ne kodui.
│ +- **Taisyklė:** (1) Kiekvienas dokumente aprašytas laukas, kurį modelis gali pakeisti, turi vieną vykdomą kelią kode ir zondą abiem kryptimis. (2) `upsert_proposals()` failo būseną taiko TIK kryptingai: `new → done/obsolete/blocked` pažymima, terminalus `done/blocked/obsolete` nėra atidaromas šabloniniu `"new"` iš failo, o `note` neprarandamas. (3) Įgyvendintas, bet neuždarytas pasiūlymas uždaromas su įrodymu (`queue_repair.py --prove ID=REGEX --apply`), o ne paliekamas eilėje kaip neatliktas darbas.
│ +- **Patikra:** `python3 scripts/probe_proposal_file_status.py` → 11/11 (S1 `new`; S2 `new → done` ir `note`; S3 failas vėl `new` — DB lieka `done`; S4 DB `blocked` — failas `done` neperrašo; S5 `obsolete`; S7 blogas JSON); `python3 scripts/queue_repair.py --prove "41652=path_reordered" --apply` → `#41652 → done` (šablonas rastas `scripts/check_published.py`, failas keistas po prašymo); `db.upsert_proposals()` per visus failus → `new` 22 → 21, `done` 305, pakeitimų 0; `check_agents.py` įspėjimų sisteminiai >3 d. 17 → 16, rc 0.
│ +
│ agents/system-journal.md
│ @@ -1285,3 +1285,17 @@
│  - **Kodėl:** tai ta pati aklumo šeima kaip LL-55 / #38781: matuoklis matė `documentElement.scrollWidth`, o `min-width:0` + `overflow-wrap:anywhere` pašalina slinktį ir tuo pačiu sulaužo žodį, todėl mįslė „0 problemų“ būdavo melas. Nors tai diagnostika, ne vartas, — kitaip žodžio lūžimas lieka nematomas net ir `--text-scale` režime, kuris būtent tam ir skirtas.
│  - **Patikra:** `scripts/probe_view_broken_word.py` **13/13** rc 0; `check_view.py --base <vietinis> --module 06-drabuziu-prieziura --viewports small --text-scale 200 --json` rc 0, `scaled_broken_words` grąžino 1 įrašą (`count` 12, `button.choice`, „Suknelė“); `py_compile` OK; `check_agents.py` rc 0 (įspėjimų 2: sisteminiai >3 d. 18 ir #55248/#42973 tikslas dar nesukurtas); `check_lessons.py` 333; `check_docs_facts.py` 0/0; `system_report.py` po: 154 paleidimai, pasiūlymai 347 — done 297 / new 24 / blocked 16, sisteminių eilė 19, visos šešios patikros ✔ (agentai su tuo pačiu įspėjimu). `ROLES` neliestas → `gen_timers.py` nereikėjo; dashboard neliestas.
│  - **Neišspręsta sąmoningai:** #5342 (worktree izoliacija po 39 d.) — daugiapakopis (`.venv` ir `assets/audio` worktree neturi, keičiasi visų 15 vaidmenų paleidimas ir publikavimas), aklas perrašymas būtų blogesnis už eilės laukimą; #24171 — jo siūlomas sąrašas atmeta taisyklingas formas (#69706 tai įrodė), todėl neimtas; #69708 (`scope.json`) ir #42973 (`AGENTS.md`) — žmogaus sprendimas; #69436/#69706 — reikia lietuvių kalbos formų šaltinio sprendimo; #44331/#55247/#60488/#128894 — dokumentų normos, reikia turinio savininko patvirtinimo; likę vartų pjūviai (#41652, #43545, #45721, #47138, #47553, #49670, #60487) — atskiri darbai. Ataskaitoje matuota, bet neliesta: kalbu-redaktorius 92 % failed (13 paleidimų, 10 failed) — providerio žlugimai, ne vaidmens klaida; `.choice` žodžių lūžimas 200 % režime (12 `06-drabuziu-prieziura`, tikėtina, ir kituose moduliuose) — turinio/CSS sritis, ne architekto; `content/`, `assets/js/sims/`, `agents/scope.json`, šaknies `AGENTS.md` neliesti.
│ +
│ +## 2026-12-18 20:32
│ +
│ +- **Mačiau:** `system_report.py` (prieš): 153 paleidimai / 7 d.; pasiūlymai 352 — new 22, done 304, blocked 16, obsolete 10; sisteminių pasiūlymų eilė 20, seniausias #5342 (40 d., worktree izoliacija — daugiapakopis), po jo #24171 (kalbos formų sąrašas, prieštarauja #69706), #41652 (25 d.), #42973 (24 d.). Patikrinus DB: `#41652` (`2026-11-23-publikavimo-agentas-path-tvarka.json`) dar `new`, nors jo failas jau nuo 2026-11-23 (#484) turi `"status": "done"` ir evidence „ĮGYVENDINTA paleidime #484“, o `scripts/check_published.py` turi `path_reordered`/`path_inserted_midsequence`/`path_order_checked`. Priežastis: `agents/db.py::upsert_proposals()` `ON CONFLICT` metu `status` apskritai neatnaujindavo, nors `agents/README.md` žadėjo, kad aiškiai faile įrašyta `done`/`blocked`/`obsolete` būsena persiduoda į DB. Taip pat `agents/README.md:67` ir `docs/AGENTU-SISTEMA.md:3,85` klaidingai aprašė po vieną kiekvieno vaidmens užraktą (`.run.<vaidmuo>.lock`), nors `run.py` laiko bendrą `.run.lock` su FIFO laukimu, ir skelbė dvylika vaidmenų, kai `agents/roles/` turi 15 (#136404, #136405).
│ +- **Keičiau:**
│ +  - `agents/db.py` — `upsert_proposals()` dabar taiko failo būseną TIK kryptingai: DB `new` + failas `done`/`obsolete`/`blocked` → būsena pakeičiama ir `note` užpildomas (jei tuščias), bet terminali DB būsena niekada neatidaroma šabloniniu `"new"` iš failo. Tai atkuria README sutartį ir užkerta kelią #41652 šeimai (LL-337).
│ +  - `scripts/probe_proposal_file_status.py` (naujas) — 11 lūkesčių laikinoje DB: S1 `new`; S2 `new → done` + `note`; S3 failas vėl `new` — DB lieka `done`; S4 DB `blocked` + failas `done` — lieka `blocked` ir `note`; S5 `obsolete`; S6 `title`; S7 blogas JSON neįrašytas.
│ +  - `agents/runs.db` — `python3 scripts/queue_repair.py --prove "41652=path_reordered" --apply` → `#41652 → done` su note „įrodyta, kad jau yra: scripts/check_published.py (path_reordered) — darbas padarytas kitame commite“.
│ +  - `agents/README.md:67` — užraktų aprašymas pakeistas bendru `.run.lock` + FIFO eile (`agents/.wait/`) ir atskiru `.git.lock` (atitinka `run.py` ir `docs/AGENTU-SISTEMA.md`); kūrėjo eilė dirba po vieną pasiūlymą atskirame paleidime.
│ +  - `docs/AGENTU-SISTEMA.md` — „Dvylika vaidmenų“ → „Penkiolika vaidmenų“; kūrėjo „savo užrakto“ sakinys pakeistas eilės režimo + FIFO tiesa; `.run.<vaidmuo>.lock` įvardytas istoriniu likučiu.
│ +  - `research/wiki/guidelines/pamokos.md` — LL-337 (dokumentuota failo būsenos sutartis, kurios `upsert` nevykdė).
│ +- **Kodėl:** tai ta pati LL-21 / LL-37 / LL-101 šeima — dokumentuota sutartis gyvavo žodžiais, o kodas jos nevykdė, todėl jau įgyvendintas darbas 25 dienas liko `new` eilėje, `system_report.py` rodė jį tarp sisteminių, o `check_agents.py` skaičiavo įspėjimą. Dokumentai apie užraktus ir vaidmenų skaičių prieštaravo `run.py` ir `agents/roles/` (kritikos #136404/#136405); sutvarkyti kartu, nes tai ta pati „dokumentas ≠ kodas“ klasė.
│ +- **Patikra:** `scripts/probe_proposal_file_status.py` **11/11** rc 0; `queue_repair.py --prove ... --apply` → `#41652 → done`; `db.upsert_proposals()` per visus failus → `new` 22 → 21, `done` 305, pakeitimų 0; `py_compile` OK; `check_agents.py` rc 0 (įspėjimai 2: sisteminiai >3 d. 16 ir #55248/#42973 tikslas dar nesukurtas); `check_lessons.py` 337; `check_docs_facts.py` 0/0; `validate_content.py --grade 1` 0/0; `check_ui.py` ✔; `system_report.py` po: 153 paleidimai / 7 d., pasiūlymai 352 — done 305, new 21, blocked 16, obsolete 10, sisteminių eilė **20 → 19** (po deklaracijų #136404/#136405 uždarymo liks 19 new / 17 sisteminių). `ROLES` neliestas → `gen_timers.py` nereikėjo; dashboard neliestas.
│ +- **Neišspręsta sąmoningai:** **#5342** (worktree izoliacija, 40 d.) — daugiapakopis (`.venv` ir `assets/audio` worktree neturi, keičiasi visų 15 vaidmenų paleidimas ir publikavimas), aklas perrašymas blogesnis už eilės laukimą; **#24171** — siūlomas sąrašas atmeta taisyklingas formas (#69706); **#42973** — reikia sukurti 7 vaikų `AGENTS.md` failus, atskiras Dox pjūvis (pretendavo tik `scripts/AGENTS.md`); **#69708** (`scope.json`) — žmogaus sprendimas; **#69436/#69706** — lietuvių kalbos formų šaltinio sprendimas; **#44331/#55247/#60488/#128894** — dokumentų normos; likę vartų pjūviai (#43545, #45721, #47138, #47553, #49670, #60487, #55248) — atskiri darbai. `content/`, `assets/js/sims/`, `agents/scope.json`, šaknies `AGENTS.md` neliesti.
ĮGYVENDINTA: #41652, #136404, #136405

Mačiau (prieš): 153 paleidimai / 7 d.; pasiūlymai 352 — new 22, done 304, blocked 16, obsolete 10; sisteminių pasiūlymų eilė 20, seniausias #5342 (40 d.). DB rodė #41652 `new` net buvus jo failą `done` nuo #484 ir įgyvendintą `scripts/check_published.py` greta `path_reordered` ir `path_order_checked`; dvylika vaidmenų ir savų užraktų šiuose dokumentuose, kai `run.py` laiko bendrą `.run.lock` su FIFO eile ir `agents/roles/` turi 15 vaidmenų.

Keičiau:
- `agents/db.py` — `upsert_proposals()` dabar taiko failo būseną tik kryptingai: `new → done/obsolete/blocked` pažymima ir `note` užpildomas (jei tuščias), o terminalios DB būsenos šabloninis `"new"` neatidaro.
- `scripts/probe_proposal_file_status.py` (naujas) — 11 lūkesnių abiem kryptimis laikinoje DB.
- `agents/runs.db` — `queue_repair.py --prove "41652=path_reordered" --apply` → #41652 `done` su įrodymu.
- `agents/README.md` — užraktų aprašymas atitinka `run.py` (bendras `.run.lock`, FIFO `.wait/`, atskiras `.git.lock`).
- `docs/AGENTU-SISTEMA.md` — „Penkiolika vaidmenų“; kūrėjo „savo užrakto“ sakinys pakeistas eilės režimo ir FIFO tiesa.
- `agents/system-journal.md` — šio paleidimo Mačiau/Keičiau/Kodėl/Patikra įrašas.
- `research/wiki/guidelines/pamokos.md` — LL-337.

Patikra:
- `probe_proposal_file_status.py` — 11/11, rc 0.
- `db.upsert_proposals()` per visus failus — pakeitimų 0, new 22 → 21, done 305.
- `check_agents.py` rc 0 (įspėjimai 2: sisteminiai >3 d. 16 ir #55248/#42973 tikslas); `check_lessons.py` 337; `check_docs_facts.py` 0/0; `validate_content.py --grade 1` 0/0; `check_language.py --grade 1 --strict` 0/0 (75 pastabos); `check_audio.py`, `check_art.py`, `check_ui.py` ✔.
- `system_report.py` po: 153 paleidimai / 7 d.; pasiūlymai 352 — done 305, new 21, blocked 16, obsolete 10; sisteminių eilė **20 → 19**. `ROLES` neliestas → `gen_timers.py` nereikėjo; dashboard neliestas.

Neišspręsta sąmoningai: #5342 (worktree izoliacija, 40 d.) — daugiapakopis, keičia visų 15 vaidmenų paleidimą ir publikavimą; #24171 — siūlomas sąrašas atmeta taisyklingas formas (#69706); #42973 — reikia sukurti 7 vaikų `AGENTS.md` failus, atskiras Dox pjūvis; #69708 (`scope.json`) — žmogaus sprendimas; #69436/#69706 — lietuvių kalbos formų šaltinio sprendimas; #44331/#55247/#60488/#128894 — dokumentų normos; likę vartų pjūviai (#43545, #45721, #47138, #47553, #49670, #60487, #55248) — atskiri darbai. `content/`, `assets/js/sims/`, `agents/scope.json`, šaknies `AGENTS.md` neliesti.

## klaidos

```
session_id: local-75f0ee12a249e203211ce767bd76b04b44d601b15cdd3e26e5361f8255ba8318
```
