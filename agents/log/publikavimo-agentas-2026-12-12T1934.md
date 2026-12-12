# publikavimo-agentas — 2026-12-12T1934

- paleidimas: #858 (manual)
- trukmė: 1220s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ scripts/probe_task_identity.py
│ @@ -24,7 +24,24 @@
│    B2  `accept()` su numeriu įrašo, ir būsena po jo vėl švari;
│    B3  `accept()` be `--apply` disko nekeičia;
│    C1  variantų perstatymas (`rebalance_answers.py`) → nekerta;
│ -  D1  istorinis defektas realus: tikras modulis `e2d18f5` → dabar = įterpimas.
│ +  D1  istorinis defektas realus: tikras modulis `e2d18f5` → dabar = įterpimas
│ +      (sekliame git klone, kuriame tos revizijos nėra, — `PRALEISTA`, žr. žemiau).
│ +
│ +Kodėl D1 turi „PRALEISTA“ šaką (LL-306)
│ +---------------------------------------
│ +D1 įrodymas gyvena **git istorijoje** (`git show e2d18f5:…`), o CI klonas yra
│ +seklus: `.github/workflows/validate.yml` naudoja `actions/checkout@v4` be
│ +`fetch-depth: 0`, tad `git show` grąžina 128. Iki šio pakeitimo zondas CI
│ +kiekvieną kartą baigdavosi `KLAIDA D1 … modulis arba git nėra` (14/15, rc 1),
│ +nors modulis ir įrodymas buvo vietoje. Pasekmė ne „vienas raudonas zondas“:
│ +CI žingsnis yra `for f in scripts/probe_*.py` su `bash -e`, todėl pirmas
│ +kritęs zondas **nutraukia visą ciklą**, o kartu su juo ir visas tolesnis
│ +`validate` žingsnis — 8 vartai (dokumentų skaičiai, programos eilė, agentai,
│ +iliustracijos, pamokos, kalba, garsas, sim registras) nebuvo paleisti nė
│ +karto nuo 2026-12-11. Todėl:
│ +  · revizija pasiekiama → D1 teigia kaip iki šiol;
│ +  · revizijos nėra, bet klonas **sekli** → `PRALEISTA` (neišmatuota, sąžininga);
│ +  · revizijos nėra pilname klone → `KLAIDA` (įrodymas iš tikro dingo).
│
│  Naudojimas:
│      python3 scripts/probe_task_identity.py     # 0 — visi lūkesčiai išsipildė
│ scripts/probe_task_identity.py
│ @@ -63,11 +63,46 @@
│  import check_task_identity as cti  # noqa: E402
│
│  results: list[tuple[str, bool, str]] = []
│ +skipped: list[str] = []
│
│
│  def check(name: str, ok: bool, detail: str = "") -> None:
│      results.append((name, ok, detail))
│      print(f"{'OK    ' if ok else 'KLAIDA'} {name}" + (f" — {detail}" if detail else ""))
│ +
│ +
│ +def skip(name: str, detail: str = "") -> None:
│ +    """Patikra neatlikta — ir tai pasakoma, o ne tyliai įskaitoma kaip sėkmė.
│ +
│ +    Skirtumas nuo `check(..., True)`: praleista patikra nėra įrodyta, todėl
│ +    ji neskaičiuojama bendrame vardiklyje ir visada atspausdinama (LL-37).
│ +    """
│ +    skipped.append(name)
│ +    print(f"PRALEISTA {name}" + (f" — {detail}" if detail else ""))
│ +
│ +
│ +def git_history_state(rev: str) -> tuple[str, str]:
│ +    """Ar `rev` pasiekiama šioje kopijoje: ('ok' | 'shallow' | 'missing', paaiškinimas).
│ +
│ +    `shallow` reiškia: istorijos nėra todėl, kad klonas seklus (CI), o ne
│ +    todėl, kad įrodymas dingo. Šių dviejų atvejų sulieti negalima — pirmas
│ +    yra „neišmatuota“, antras yra klaida (LL-37, LL-306).
│ +    """
│ +    probe = subprocess.run(["git", "rev-parse", "--is-shallow-repository"],
│ +                           cwd=ROOT, capture_output=True, text=True)
│ +    if probe.returncode != 0:
│ +        return "missing", ("git neprieinamas arba tai ne repo: "
│ +                           f"`git rev-parse` rc={probe.returncode}")
│ +    shallow = probe.stdout.strip() == "true"
│ +    have = subprocess.run(["git", "cat-file", "-e", f"{rev}^{{commit}}"],
│ +                          cwd=ROOT, capture_output=True, text=True)
│ +    if have.returncode == 0:
│ +        return "ok", f"revizija {rev} pasiekiama"
│ +    if shallow:
│ +        return "shallow", (f"sekli git kopija (fetch-depth 1) — revizijos {rev} "
│ +                           f"nėra, tad istorinis įrodymas čia nepatikrinamas")
│ +    return "missing", (f"pilname klone revizijos {rev} nėra — įrodymas dingo "
│ +                       f"(`git cat-file` rc={have.returncode})")
│
│
│  def build_repo(base: pathlib.Path) -> pathlib.Path:
│ scripts/probe_task_identity.py
│ @@ -253,19 +253,28 @@
│      # ---------------------------------------------------------------- D1
│      real_mod = (ROOT / "content" / "lt" / "grade-01" / "lietuviu-kalba"
│                  / "07-balsiai-ir-priebalsiai.json")
│ -    ok_d1, detail = False, "modulis arba git nėra"
│ -    if real_mod.exists():
│ +    state, why = git_history_state(EVIDENCE_REV)
│ +    if not real_mod.exists():
│ +        check("D1 istorinis defektas realus (ne išgalvotas pavyzdys)", False,
│ +              f"modulio nebėra: {real_mod.relative_to(ROOT)}")
│ +    elif state == "shallow":
│ +        skip("D1 istorinis defektas realus (ne išgalvotas pavyzdys)", why)
│ +    else:
│ +        ok_d1, detail = False, why
│          blob = subprocess.run(
│ -            ["git", "show",
│ -             "e2d18f5:content/lt/grade-01/lietuviu-kalba/07-balsiai-ir-priebalsiai.json"],
│ +            ["git", "show", f"{EVIDENCE_REV}:{real_mod.relative_to(ROOT)}"],
│              cwd=ROOT, capture_output=True, text=True)
│          if blob.returncode == 0 and blob.stdout:
│              old = cti.module_signatures(json.loads(blob.stdout))
│              new = cti.module_signatures(json.loads(real_mod.read_text(encoding="utf-8")))
│              d = cti.diff_module(old, new)
│              ok_d1 = d["kind"] == "changed" and bool(d["moved"])
│ -            detail = f"e2d18f5 {len(old)} → dabar {len(new)}, kind={d['kind']}, moved={len(d['moved'])}"
│ -    check("D1 istorinis defektas realus (ne išgalvotas pavyzdys)", ok_d1, detail)
│ +            detail = (f"{EVIDENCE_REV} {len(old)} → dabar {len(new)}, "
│ +                      f"kind={d['kind']}, moved={len(d['moved'])}")
│ +        else:
│ +            detail = (f"`git show {EVIDENCE_REV}:…` rc={blob.returncode} — "
│ +                      f"įrodymas neperskaitytas")
│ +        check("D1 istorinis defektas realus (ne išgalvotas pavyzdys)", ok_d1, detail)
│
│      # ---------------------------------------------------------------- E1
│      # Ar `check_published.py` (publikavimo vaidmens vartas) tą patį defektą
│ scripts/probe_task_identity.py
│ @@ -59,6 +59,11 @@
│  HERE = pathlib.Path(__file__).resolve().parent
│  ROO

… PRALEISTA 8421 SIMBOLIŲ IŠ 26421 (įrankių išklotinės) — visa ataskaita: agents/work/publikavimo-agentas/00858/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

zinimas/40-as-ir-mano-seima.json` → **200** · kontrolė `matematika/99-nera.json` → **404** (matavimas dar skiria 200 nuo 404). `pages.yml`: 5 paskutiniai paleidimai `completed/success` (naujausias `48988076374`, 1 min, prie `999fc684`).
│ +- **Rastas ir ištaisytas CI raudonumas — `Tikrinti turinį` raudonas prie `999fc684` (ir prie `48929735547`, `48985467217`).** `gh run view 48988076357 --log-failed` → vienintelė priežastis: `KLAIDA D1 istorinis defektas realus … modulis arba git nėra` iš `scripts/probe_task_identity.py`, **14/15**, rc 1. D1 lygina tikrą modulį su revizija `e2d18f5`, t. y. `git show e2d18f5:content/…json`, o CI klonas seklus (`actions/checkout@v4` be `fetch-depth: 0`) — `git show` grąžina 128. Lokaliai pilna istorija, todėl zondas žalias (15/15) ir „visi praėjo“ buvo teisinga tik toje mašinoje. Kadangi žingsnis yra `for f in scripts/probe_*.py` su `bash -e`, pirmas kritęs zondas nutraukia ciklą ir **8 tolesnius `validate` žingsnius** (dokumentų skaičiai, programos eilė, agentai, iliustracijos, pamokos, kalba, garsas, sim registras). Taisymas sutarties laikymusi, ne apeinant: `git_history_state()` atskiria „sekli kopija“ nuo „įrodymo nebėra“, ir D1 atsako `PRALEISTA … sekli git kopija (fetch-depth 1)` + rc 0, o pilname klone be tos revizijos — `KLAIDA` + rc 1 (LL-303, 2 punktas; naujos pamokos nepridėta, nes taisyklė jau užrašyta).
│ +- **Taisymo patikra trimis būsenomis (ne vienu paleidimu):** pilna kopija → **15/15**, rc 0 · seklus klonas (`git clone --depth 1 --no-local file://…`, `is-shallow-repository true`) → **14/14 (+1 praleista)**, rc 0 · tas pats klonas be `.git/shallow` (`is-shallow-repository false`, revizijos vis dar nėra) → **KLAIDA D1 … `git show` rc=128**, **14/15**, rc 1. Trečia būsena įrodo, kad `PRALEISTA` nėra bendras „viską praleisti“ jungiklis.
│ +- **Visas CI zondų ciklas CI sąlygomis:** `bash -e -c 'for f in scripts/probe_*.py; do python3 "$f"; done'` (sistemos python be `playwright`, kaip runner'yje) → **82 zondai, rc 0**, nė vieno kritusio (`grep KLAIDA` randa tik 4 eilutes, ir visos yra zondų pačių neigiamų kontrolių išvestis: `NEIŠSTUMTA … KLAIDA — 3 moduliai`, `main.css: nėra [hidden]`).
│ +- **Pasiūlymas likusiai grandinės daliai:** `agents/proposals/2026-12-12-publikavimo-agentas-zondu-ciklas-nesustoja.json` (struktura/high, target `.github/workflows/validate.yml`) — ciklas turi bėgti per visus zondus ir grąžinti suvestinę (`rc=0 … || { echo "KRITO: $f"; rc=1; }; done; exit $rc`), nes per tris paleidimus kaltininkas buvo vis kitas zondas (`probe_ll299_flex_etikete`, `probe_palette_gate`, `probe_task_identity`), o pasekmė ta pati. Workflow failas ne publikavimo vaidmens sritis, tad teikiama kaip pasiūlymas.
│ +- **Vartai šiame bėgime:** `validate_content.py --grade 1 --strict` **0 klaidų, 0 įspėjimų** (rc 0) · `check_agents.py` rc 0 (15 vaidmenų, 1 senas įspėjimas apie 23 sisteminius pasiūlymus) · `check_docs_facts.py` **0/0**, „Sutampa su failais“ · `check_published.py --path-order` rc 0 · `--scope` rc 0 · `probe_path_order.py` **40/40** · `probe_check_published.py` **15/15** · `py_compile` OK.
│ +- **Skaičiai:** modulių **108**, užduočių **482**, simuliacijų **108**, garso įrašų **8454** (351,5 MB) — nepakito; šis bėgimas turinio nelietė.
│ +- **Failai:** `scripts/probe_task_identity.py`, `agents/proposals/2026-12-12-publikavimo-agentas-zondu-ciklas-nesustoja.json` (naujas), šis įrašas. `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/workflows/**`, `agents/run.py` — **neliesti**; joks modulio ID nepernumeruotas, nieko nešalinta, jokio `git push` (bėgiklio darbas).
│
│  ## 2026-12-12 (16:51) — Publikavimo patikra #857: sutampa 108/108 · gyva svetainė 108/108 @360 be konsolės klaidų · CI raudonumas ištaisytas (`probe_palette_gate` absoliutus kelias)
│
│ research/wiki/changelog.md
│ @@ -8,7 +8,7 @@
│  - **Seka:** `path_order_steps 108`, `path_unpinned []`, `path_reordered []`, `path_inserted_midsequence []`, bazė `scripts/known_path_order.json` (2026-12-01T22:42:43+02:00) — nė vieno modulio nereikėjo nei prirašyti į `path.json`, nei perstatyti; vaiko „Tęsk nuo čia“ žingsnis nepajudėtas. Vienintelis dingęs ID `03-sakinio-tvarka → 03-sakinio-zodziai` (`resolved true`, `alias_ok true`, migracija P1–P8 visi `ok`).
│  - **Garsas:** **8454/8454** — pasiekiami, dydis = `Content-Length`, vardo maišas = baitų maišas IR priekis = teksto maišas; `missing/empty/unreachable` **0**. **Kodas:** svetainės rėmas **19** failų, kodo nuorodos su `?v=` **3/3**, JS importai su `?v=` **25/25**, `shell_version_unstamped []`, `shell_version_values ["999fc684"]` — **viena** reikšmė, tad svetainė nemišri ir vaikas negauna pusiau seno CSS/JS iš GitHub Pages tarpinės atminties. Publikuojamų failų aprėptis **8586**, `unmeasured []`.
│  - **HTTP (realios užklausos, realūs moduliai):** `content/lt/grade-01/matematika/04-skaiciu-tiese.json` → **200** · `content/lt/grade-01/lietuviu-kalba/17-kalbos-srautas.json` → **200** · `content/lt/grade-01/pasaulio-pazinimas/40-as-ir-mano-seima.json` → **200** · kontrolė `matematika/99-nera.json` → **404** (matavimas dar skiria 200 nuo 404). `pages.yml`: 5 paskutiniai paleidimai `completed/success` (naujausias `48988076374`, 1 min, prie `999fc684`).
│ -- **Rastas ir ištaisytas CI raudonumas — `Tikrinti turinį` raudonas prie `999fc684` (ir prie `48929735547`, `48985467217`).** `gh run view 48988076357 --log-failed` → vienintelė priežastis: `KLAIDA D1 istorinis defektas realus … modulis arba git nėra` iš `scripts/probe_task_identity.py`, **14/15**, rc 1. D1 lygina tikrą modulį su revizija `e2d18f5`, t. y. `git show e2d18f5:content/…json`, o CI klonas seklus (`actions/checkout@v4` be `fetch-depth: 0`) — `git show` grąžina 128. Lokaliai pilna istorija, todėl zondas žalias (15/15) ir „visi praėjo“ buvo teisinga tik toje mašinoje. Kadangi žingsnis yra `for f in scripts/probe_*.py` su `bash -e`, pirmas kritęs zondas nutraukia ciklą ir **8 tolesnius `validate` žingsnius** (dokumentų skaičiai, programos eilė, agentai, iliustracijos, pamokos, kalba, garsas, sim registras). Taisymas sutarties laikymusi, ne apeinant: `git_history_state()` atskiria „sekli kopija“ nuo „įrodymo nebėra“, ir D1 atsako `PRALEISTA … sekli git kopija (fetch-depth 1)` + rc 0, o pilname klone be tos revizijos — `KLAIDA` + rc 1 (LL-303, 2 punktas; naujos pamokos nepridėta, nes taisyklė jau užrašyta).
│ +- **Rastas ir ištaisytas CI raudonumas — `Tikrinti turinį` raudonas prie `999fc684` (o prieš tai — prie `48985467217` ir `48929735547`, kiekvieną kartą su kitu kaltininku).** `gh run view 48988076357 --log-failed` → vienintelė priežastis: `KLAIDA D1 istorinis defektas realus … modulis arba git nėra` iš `scripts/probe_task_identity.py`, **14/15**, rc 1. D1 lygina tikrą modulį su revizija `e2d18f5`, t. y. `git show e2d18f5:content/…json`, o CI klonas seklus (`actions/checkout@v4` be `fetch-depth: 0`) — `git show` grąžina 128. Lokaliai pilna istorija, todėl zondas žalias (15/15) ir „visi praėjo“ buvo teisinga tik toje mašinoje. Kadangi žingsnis yra `for f in scripts/probe_*.py` su `bash -e`, pirmas kritęs zondas nutraukia ciklą ir **8 tolesnius `validate` žingsnius** (dokumentų skaičiai, programos eilė, agentai, iliustracijos, pamokos, kalba, garsas, sim registras). Taisymas sutarties laikymusi, ne apeinant: `git_history_state()` atskiria „sekli kopija“ nuo „įrodymo nebėra“, ir D1 atsako `PRALEISTA … sekli git kopija (fetch-depth 1)` + rc 0, o pilname klone be tos revizijos — `KLAIDA` + rc 1 (LL-303, 2 punktas; naujos pamokos nepridėta, nes taisyklė jau užrašyta).
│  - **Taisymo patikra trimis būsenomis (ne vienu paleidimu):** pilna kopija → **15/15**, rc 0 · seklus klonas (`git clone --depth 1 --no-local file://…`, `is-shallow-repository true`) → **14/14 (+1 praleista)**, rc 0 · tas pats klonas be `.git/shallow` (`is-shallow-repository false`, revizijos vis dar nėra) → **KLAIDA D1 … `git show` rc=128**, **14/15**, rc 1. Trečia būsena įrodo, kad `PRALEISTA` nėra bendras „viską praleisti“ jungiklis.
│  - **Visas CI zondų ciklas CI sąlygomis:** `bash -e -c 'for f in scripts/probe_*.py; do python3 "$f"; done'` (sistemos python be `playwright`, kaip runner'yje) → **82 zondai, rc 0**, nė vieno kritusio (`grep KLAIDA` randa tik 4 eilutes, ir visos yra zondų pačių neigiamų kontrolių išvestis: `NEIŠSTUMTA … KLAIDA — 3 moduliai`, `main.css: nėra [hidden]`).
│  - **Pasiūlymas likusiai grandinės daliai:** `agents/proposals/2026-12-12-publikavimo-agentas-zondu-ciklas-nesustoja.json` (struktura/high, target `.github/workflows/validate.yml`) — ciklas turi bėgti per visus zondus ir grąžinti suvestinę (`rc=0 … || { echo "KRITO: $f"; rc=1; }; done; exit $rc`), nes per tris paleidimus kaltininkas buvo vis kitas zondas (`probe_ll299_flex_etikete`, `probe_palette_gate`, `probe_task_identity`), o pasekmė ta pati. Workflow failas ne publikavimo vaidmens sritis, tad teikiama kaip pasiūlymas.
**Paskelbimo patikra #858 — sprendimas: `sutampa`**

KĄ IŠMATAVAU

  check_published.py (numatytasis režimas, baitai + visas garsas), rc 0:
    Repozitorija 108 / Paskelbta 108 (grade-01: repo 108, gyvai 108)
    neišstumta: unpushed_commits 0, behind_commits 0, deploy_pending false
    gyva = repo versija 999fc684; missing_on_live/hidden_locally/not_in_path/orphan — visi []
    seka: 108 žingsnių, path_unpinned [] · path_reordered [] · path_inserted_midsequence []
    garsas 8454/8454 pasiekiami, dydis = Content-Length, vardų maišas = baitų = teksto maišas
    kodas 19 failų, ?v= 3/3, JS importai 25/25, shell_version_values ["999fc684"] (viena — svetainė nemišri)
    aprėptis 8586 publikuojami failai, unmeasured []

  HTTP (realūs moduliai):
    200  content/lt/grade-01/matematika/04-skaiciu-tiese.json
    200  content/lt/grade-01/lietuviu-kalba/17-kalbos-srautas.json
    200  content/lt/grade-01/pasaulio-pazinimas/40-as-ir-mano-seima.json
    (kontrolė matematika/99-nera.json → 404 — matavimas skiria 200 nuo 404)

KĄ PAKEIČIAU

1. scripts/probe_task_identity.py — vienintelė priežastis, kodėl CI „Tikrinti turinį" buvo raudonas prie 999fc684 (ir prie dviejų ankstesnių paleidimų). Zondo D1 įrodymas yra `git show e2d18f5:…`, o CI klonas seklus (actions/checkout be fetch-depth) → rc 128, 14/15, rc 1. Lokaliai pilna istorija, todėl zondas žalias ir „visi praėjo" buvo teisinga tik toje mašinoje. Dabar `git_history_state()` atskiria tris būsenas: revizija yra → D1 teigia kaip iki šiol; revizijos nėra, bet klonas seklus → PRALEISTA + rc 0; revizijos nėra pilname klone → KLAIDA + rc 1.

2. agents/proposals/2026-12-12-publikavimo-agentas-zondu-ciklas-nesustoja.json (struktura/high, target .github/workflows/validate.yml) — workflow failas ne mano sritis, tad grandinės dalis teikiama pasiūlymu: ciklas su `bash -e` sustoja ties pirmu kritusiu zondu ir nuslepia 8 tolesnius validate žingsnius (dokumentų skaičiai, programos eilė, agentai, iliustracijos, pamokos, kalba, garsas, sim registras). Per tris paleidimus kaltininkas buvo vis kitas zondas, o pasekmė ta pati.

3. research/wiki/changelog.md — įrašas su visais išmatuotais skaičiais.

PATIKRA
  Taisymas trimis būsenomis, ne vienu paleidimu:
    pilna kopija → 15/15, rc 0
    seklus klonas (git clone --depth 1 --no-local, is-shallow true) → 14/14 (+1 praleista), rc 0
    tas pats klonas be .git/shallow (is-shallow false, revizijos vis dar nėra) → KLAIDA D1 rc=128, 14/15, rc 1
  Visas CI zondų ciklas CI sąlygomis (sistemos python be playwright): 82 zondai, rc 0
  validate_content --grade 1 --strict 0/0 rc 0 · check_agents rc 0 (1 senas įspėjimas) · check_docs_facts 0/0 · --path-order rc 0 · --scope rc 0 · probe_path_order 40/40 · probe_check_published 15/15 · paleista ir iš /tmp (LL-304 taisyklė)

Naujos pamokos nepridėjau: tai ne naujas defekto tipas, o jau užrašytos LL-303 (2 punktas: „jei bazinio commit'o nėra — pasakoma ir kontrolė neįskaitoma") neįgyvendinimas zonde, kuris parašytas anksčiau už taisyklę.

Nedariau `git push`, neliečiau content/, assets/, docs/, AGENTS.md, .github/, agents/run.py. Joks modulio ID nepernumeruotas, nieko nešalinta.

## klaidos

```
session_id: local-e6857e66260b57cac65b1987175c522bd07470415dc61007462112ceb9726afc
```
