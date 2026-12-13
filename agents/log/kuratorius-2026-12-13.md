# Kuratorius — savaitė 2026-12-06 … 2026-12-13 (paleidimas #881)

Langas: `git log --since="2026-12-06"` (63 commit'ai, iš jų 30 vaidmenų, 33 `[sistema]`)
ir `agents/runs.db` (`coalesce(finished, started) >= 2026-12-06` → 131 paleidimas).
Visos lentelės skaičiuotos šiame paleidime iš failų ir DB, ne iš ankstesnių ataskaitų.

## Skaičiai

| Rodiklis | 2026-12-06 (commit `529f1d48`) | 2026-12-13 (HEAD `8a0aaa34`) | Pokytis |
|---|---|---|---|
| Moduliai (1 kl.) | 108 | 110 | +2 |
| Užduotys | 482 | 491 | +9 |
| Simuliacijos | 108 | 110 | +2 |
| Garso tekstai (`manifest.json` raktai) | 4 227 | 4 316 | +89 |
| Garso failai (`assets/audio/lt/**/*.mp3`) | 8 454 | 8 632 (358,9 MB) | +178 |
| Pamokos (`pamokos.md`, LL-…) | 299 | 318 | +19 (LL-300 … LL-318) |
| Wiki `research/wiki/**/*.md` | 77 | 79 | +2 |

Vartai šiandien: `validate_content.py --grade 1 --strict` 0 klaidų / 0 įspėjimų (rc 0) ·
`check_registry.py --grade 1` 9 kryptys, index 110 / failai 110 / 491 užduotis (optional 110) /
sim 110 / path 110, našlaičiai 0 · `check_docs_facts.py` 0/0 („Sutampa su failais“).

Pasiūlymų eilutė (`agents/runs.db`, 306 įrašai): **done 264 · new 25 (8 high) · blocked 7 ·
obsolete 10**. Šią savaitę sukurta 18 naujų (13 įgyvendinta, 4 liko `new`, 1 `blocked`),
o bendrai `new` sąraše guli 25 įrašai, iš jų 8 `high`. Du high iš mano praėjusio paleidimo
(#69706, #69708, 2026-11-29) tebeguli `new` — 14 dienų.

Moduliai pagal kryptį: matematika 32 · pasaulio pažinimas 25 · lietuvių kalba 17 ·
technologijos 15 · muzika 8 · dailė 6 · sąžiningumas ir žaidimai 3 · gyvenimo įgūdžiai 2 ·
dorinis ugdymas 2.

## Kas padaryta

- **Du nauji moduliai su simuliacijomis ir garsu:** `daile/06-monotipija-atspaudas` (#874,
  `daile.js` +409 eil., 84 mp3) ir `technologijos/17-arbatos-deme` (#875, `technologijos.js`
  +303 eil., 76 mp3). Abu gyvai, abu praėjo `check_view.py` 360 px (leidėjas #880).
- **Aštuoni kūrėjo paleidimai (#860–#866, #868) nedavė nė vieno modulio** — jie tvarkė vartus:
  `.github/workflows/validate.yml` (naršyklės žingsnis, `continue-on-error` semantika,
  zondų sąrašas), `scripts/check_*.py` ir 19 naujų pamokų. Tai teisėtas darbas, bet
  savaitės turinio balansas toks: 2 moduliai ↔ 8 vartų paleidimai.
- **Dvi sutartys su vaiko `localStorage` pagaliau turi vardiklį:** `known_path_order.json`
  109 → 110, `known_task_identity.json` 108 → 110 modulių / 491 užduotis (#877, #879).
  CI prie `f50953e8` krito būtent dėl jų; dabar trys bėgimai iš eilės žali.
- **CI raudonumas pašalintas ir negrįžo** (#867, #868): kietas `google-chrome` kelias,
  `main.css` be `[hidden]`, `probe_path_order` / `probe_task_identity` aprėptis.
- **Pamokų bazė +19** (LL-300 … LL-318), tarp jų LL-302 (uždarymas priklauso nuo
  deklaracijos, ne nuo matavimo) ir LL-317 (dvi sutartys, įrankis rodo vieną).

## Kas nepavyko (išmatuota, ne įspūdis)

1. **Penkios dienos be darbo.** 2026-12-06 05:54 – 2026-12-10 23:03 → **72 paleidimai
   `paused`**, nė vieno commit'o (git log rodo commit'us tik nuo 12-11). Sistema buvo
   pristabdyta (`run.py:2579–2582`), o grafikas vis tiek kas 2 h kūrė `paused` įrašą.
2. **Dvi kvotos, abi tą pačią dieną.** 2026-12-11 → **20 paleidimų `failed`**, dviem
   priežastimis: 10 per 4–5 s (`Billing or credits exhausted: HTTP 429`,
   `deepseek41flash`) ir 10 `kalbu-redaktorius` paleidimų po 1 209–1 212 s
   (`Gemini HTTP 429 — limit: 20 requests per day`, modelis `education41-gemini`).
   Eilė tą vaidmenį paleido **11 kartų per 4 h** (13:11–17:27); vienas (#830) darbą
   paskelbė, kiti dešimt — ne.
3. **Profilio atvėsimas.** 2026-12-12 → **8 paleidimai `infra`** (0 s, „profilis
   `deepseek41flash` kvota išsėmta (http 429) — dar 474 min“).
4. Iš viso: **100 iš 131 paleidimų** (76 %) savaitę nieko nepaskelbė. Visa produkcija
   telpa į 2026-12-11 19:30 – 2026-12-13 16:40 langą.

## Defektas, kurį radau šiame paleidime: eilė neuždarė #95555, nors sąlyga išpildyta

- `agents/log/tikrintojas-2026-12-13T0604.md:3` → `ĮGYVENDINTA: #95555`.
- Tas pats commit'as `224d0bf9` (#869) pakeitė tikslą: `scripts/probe_vartu_suvestine.py`
  (+176 / −3).
- `agents/runs.db` → `id=95555`, `status='new'`, `note` tuščias, `created 2026-12-12T23:38`.
- Atkūriau paleidime: `declared_proposals(<0604 tekstas>)` → `[95555]`, o
  `target_paths(...) ∩ commit 224d0bf9 failai` → `{scripts/probe_vartu_suvestine.py}`.
  Sąlyga, kurią aprašo `run.py:1637–1666`, yra išpildyta.
- Skirtumas tame, **kurį tekstą** įrankis skaitė: `runs.summary` 869 paleidimui yra
  `│ scripts/probe_vartu_suvestine.py │ @@ -70,8 +70,10 @@ …` (įrankių išklotinė), o
  bėgiklio parašytame `tikrintojas-2026-12-13T0552.md` žymeklio **0** kartų. Markė yra
  tik tame faile, kurį modelis parašė pats (0604), o bėgiklis jį komitavo kaip paprastą
  artefaktą. Tas pats matuojama plačiau: **60 iš 60** paskutinių `published` paleidimų
  `runs.summary` prasideda įrankių išklotinės rėmeliu (`│`), t. y. saugoma suvestinė
  nėra agento ataskaita.
- Tai LL-302 šeima, bet kitas mechanizmas: ten deklaracijos nebuvo, čia ji yra —
  tik ne tame tekste. Įrašiau LL-319.

## Trys prioritetai kitai savaitei

1. **Sustabdyti tuščių paleidimų švaistymą.** Sprendimas: ar grafikas, kai tiekėjas
   atsako 429 arba sistema pristabdyta, turi (a) visai nestartuoti, (b) trumpinti
   intervalą ir kartoti vieną kartą, ar (c) rašyti `paused`/`infra` įrašą kaip dabar.
   Matavimas: 72 `paused` + 20 `failed` + 8 `infra` = 100 iš 131; `kalbu-redaktorius`
   pakartotas 11 kartų per 4 h.
2. **Uždaryti eilę pagal įrodymą, ne pagal deklaraciją.** #95555 rodo naują atvejį
   (skirtingą nuo LL-302): darbas įgyvendintas ir deklaruotas ataskaitoje, o įrašas liko
   `new`. Vien „failas pakeistas“ netinka kaip įrodymas — 20 iš 25 `new` pasiūlymų
   tikslo failai keisti po jų sukūrimo (iki 33 commit'ų), 3 neliesti, o 2 tikslai dar
   neegzistuoja (#42973 → `scripts/AGENTS.md`, #55248 → `scripts/check_scene_text.py`).
   Be to, 25 `new` (8 high), seniausias 2026-11-08, du iš jų —
   mano paties (#69706, #69708).
   Sprendimas: ar `run.py` turi skaityti ir paleidimo ataskaitos failus, ar vartas
   (`check_agents.py`) turi lyginti pasiūlymo `evidence` su tikslu (LL-302 Taisyklė 2).
3. **Trys high defektai gyvuose moduliuose.** #99164 (`10-garsine-sandara` moko, kad
   „au“ — vienas balsas), #99163 (`02-skiemenu-jungimas` mokytojo blokas prieštarauja
   užduočiai), #98559 (`12-bendradarbiavimo-tiltas` teisingą gyvenime atsakymą laiko
   klaida). Visi iš #878, visi `new`, visi vaikui matomi šiandien.

## Ko nepadariau

- Turinio, kodo, `docs/`, `AGENTS.md`, `.github/` neliečiau — vaidmens ribos.
- Neliečiau #69706/#69708 turinio: jų sprendimas priklauso `scripts/validate_content.py`
  ir `agents/scope.json` savininkams (LL-260, `klausimai.md:473–475`).
- „Žmogaus akies“ peržiūros klausimas (`klausimai.md:471`) tebėra be atsakymo; šią
  savaitę atsirado 2 naujos scenos, abi matuotos zondais, ne akimi — to nekartoju
  kaip naujo klausimo.
- Garso failų negeneravau ir netriniau; skaičiai ėmė 8632 esamus failus.

## Failai

- Šis įrašas; `research/wiki/changelog.md` (vienas įrašas); `research/wiki/guidelines/klausimai.md`
  (keturi klausimai su matavimais); `research/wiki/guidelines/pamokos.md` (LL-319);
  `agents/proposals/2026-12-13-kuratorius-deklaracija-ne-tame-tekste.json`;
  `agents/proposals/2026-12-13-kuratorius-eiles-vartas-pagal-irodyma.json`;
  `agents/state.json` (`last_curator_work`).
