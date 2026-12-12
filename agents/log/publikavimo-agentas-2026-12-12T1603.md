# publikavimo-agentas — 2026-12-12T1603

- paleidimas: #856 (manual)
- trukmė: 1398s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ agents/run.py
│ @@ -2227,6 +2227,35 @@
│
│
│
│ +def backlog_changes() -> list[str]:
│ +    """Failai, kuriuos keičia laukiantys (`origin/main..HEAD`) commit'ai."""
│ +    out = git("diff", "--name-only", "origin/main..HEAD").stdout
│ +    return [line.strip() for line in out.splitlines() if line.strip()]
│ +
│ +
│ +def backlog_gate(files: list[str]) -> tuple[bool, str]:
│ +    """Ar laukiantis backlog'as praeitų turinio vartus (prieš `push` į `main`).
│ +
│ +    #56655: anksčiau `push_backlog()` tiesiog `push`'indavo — jei kuris nors
│ +    paleidimas buvo atmestas jau PO to, kai modelis sukomitavo, arba commit'as
│ +    liko iš nutrūkusio paleidimo, jis vis tiek atsidurdavo `main` ir gyvoje
│ +    svetainėje be jokio validatoriaus. Tai LL-10/LL-211 šeima: „paskelbta“
│ +    turi reikšti „praėjo vartus“, o ne „buvo git istorijoje“.
│ +
│ +    Vartai paleidžiami TIK tam, ką tikrai išstums šis `push` (failų sąrašas iš
│ +    `origin/main..HEAD`), ir **nemutuoja** darbo medžio: garso taisymas
│ +    (`allow_audio_repair=True`) sugeneruotų mp3, kurių niekas nesukomituotų,
│ +    tad `push` vis tiek iškeliautų be jų. Trūkstamas garsas čia yra kliūtis,
│ +    ne automatinė taisyklė — apie jį turi spręsti žmogus arba kūrusysis
│ +    vaidmuo.
│ +    """
│ +    ok, report = run_checks(files, allow_audio_repair=False)
│ +    if ok:
│ +        return True, report
│ +    failed = [line for line in report.splitlines() if "KLAIDA" in line or "NEPAVYKO" in line]
│ +    return False, " | ".join(failed)[:400] or report[:400]
│ +
│ +
│  def push_backlog() -> str:
│      """Išstumia tai, kas jau sucommituota, bet dar nepasiekė `main`.
│
│ @@ -2237,6 +2266,16 @@
│      pending = [c for c in git("rev-list", "origin/main..HEAD").stdout.split() if c]
│      if not pending:
│          return "backlog'o nėra"
│ +    # Vartai prieš merge: krentant vartams darbo medis lieka toks, koks buvo,
│ +    # tad nepavykęs paleidimas nepalieka pusiau sujungtos šakos.
│ +    files = backlog_changes()
│ +    passed, report = backlog_gate(files)
│ +    if not passed:
│ +        subjects = git("log", "--format=%h %s", "-3", "origin/main..HEAD").stdout.strip()
│ +        return (f"NEIŠSTUMTA: {len(pending)} commit'ų nepraėjo turinio vartų "
│ +                f"({len(files)} failų) — {report}. Laukia: "
│ +                f"{subjects.replace(chr(10), '; ')[:300]}. Sprendžia žmogus arba "
│ +                f"kūrusysis vaidmuo, o ne publikavimas.")
│      merge = git("merge", "--no-edit", "origin/main")
│      if merge.returncode != 0:
│          conflicts = [c for c in git("diff", "--name-only", "--diff-filter=U").stdout.split() if c]
│ profiles/deepseek41flash/cache/scratch/probe_push_gate.py
│ @@ -0,0 +1,52 @@
│ +#!/usr/bin/env python3
│ +"""Zondas #56655: ar push_backlog() tikrai laiko vartus prieš push.
│ +
│ +Tikrina tris dalykus:
│ +  A. backlog_changes() grąžina realų failų sąrašą iš origin/main..HEAD;
│ +  B. backlog_gate() su docs-only sąrašu sako „validatoriai nereikalingi“ (žalias);
│ +  C. kai vartai krenta, push_backlog() NEkviečia `git push` ir grąžina
│ +     „NEIŠSTUMTA“ su priežastimi (neigiamas zondas, LL-10 šeima).
│ +"""
│ +import importlib.util
│ +import sys
│ +from pathlib import Path
│ +from unittest import mock
│ +
│ +ROOT = Path("/home/zoltanas/workspace/suprask")
│ +spec = importlib.util.spec_from_file_location("suprask_run", ROOT / "agents/run.py")
│ +run = importlib.util.module_from_spec(spec)
│ +sys.modules["suprask_run"] = run
│ +spec.loader.exec_module(run)
│ +
│ +print("A. backlog_changes()")
│ +files = run.backlog_changes()
│ +print(f"   failų: {len(files)}; pirmi 3: {files[:3]}")
│ +
│ +print("B. backlog_gate(docs-only)")
│ +ok, report = run.backlog_gate(["research/wiki/changelog.md"])
│ +print(f"   ok={ok} report={report[:120]}")
│ +
│ +print("C. neigiamas zondas: vartai krenta")
│ +calls = []
│ +real_git = run.git
│ +
│ +
│ +def spy_git(*args, timeout=180):
│ +    calls.append(args)
│ +    return real_git(*args, timeout=timeout)
│ +
│ +
│ +with mock.patch.object(run, "git", spy_git), \
│ +     mock.patch.object(run, "run_checks", lambda files, allow_audio_repair=True: (False, "turinys: KLAIDA — 3 moduliai")), \
│ +     mock.patch.object(run, "backlog_changes", lambda: ["content/lt/grade-01/matematika/99-x.json"]):
│ +    msg = run.push_backlog()
│ +
│ +pushed = [c for c in calls if c and c[0] == "push"]
│ +merged = [c for c in calls if c and c[0] == "merge"]
│ +print(f"   pranešimas: {msg[:220]}")
│ +print(f"   git push kvietimų: {len(pushed)} (turi būti 0)")
│ +print(f"   git merge kvietimų: {len(merged)} (turi būti 0)")
│ +assert len(pushed) == 0, "push įvyko, nors vartai krito"
│ +assert len(merged) == 0, "merge įvyko prieš vartus"
│ +assert msg.startswith("NEIŠSTUMTA"), msg
│ +print("   ✔ vartai krito — push ir merge neįvyko, priežastis įvardyta")
│ /home/zoltanas/.hermes/profiles/deepseek41flash/cache/scratch/probe_push_gate.py
│ @@ -13,6 +13,7 @@
│  from unittest import mock
│
│  ROOT = Path("/home/zoltanas/workspace/suprask")
│ +sys.path.insert(0, str(ROOT / "agents"))
│  spec = importlib.util.spec_from_file_location("suprask_run", ROOT / "agents/run.py")
│  run = importlib.util.module_from_spec(spec)
│  sys.modules["suprask_run"] = run
│ profiles/deepseek41flash/cache/scratch/probe_push_gate2.py
│ @@ -0,0 +1,56 @@
│ +#!/usr/bin/env python3
│ +"""Zondas #56655 antras bandymas: laukiančių commit'ų imitacija.
│ +
│ +Branche nėra neišstumtų commit'ų, tad `push_backlog()` grįžta pirmiau, negu
│ +pasiekia vartus. Čia `git` pakeičiamas taip, kad `rev-list` rodytų vieną
│ +laukiančią commit'ą, o `push`/`merge` būtų tik registruojami — taip matuojama
│ +būtent vartų šaka.
│ +"""
│ +import importlib.util
│ +import subprocess
│ +import sys
│ +from pathlib import Path
│ +from unittest import mock
│ +
│ +ROOT = Path("/home/zoltanas/workspace/suprask")
│ +sys.path.insert(0, str(ROOT / "agents"))
│ +spec = importlib.util.spec_from_file_location("suprask_run", ROOT / "agents/run.py")
│ +run = impor

… PRALEISTA 15764 SIMBOLIŲ IŠ 33764 (įrankių išklotinės) — visa ataskaita: agents/work/publikavimo-agentas/00856/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

6-12-12 CI darbas „Tikrinti turinį“ krito prie commit'o `554162d4`, o `gh run view --log-failed` parodė vieną priežastį: `scripts/probe_ll299_flex_etikete.py` → `ModuleNotFoundError: No module named 'playwright'`, `##[error]Process completed with exit code 1`. Žingsnis „Zondai (be tinklo)“ yra `for f in scripts/probe_*.py; do python3 "$f"; done` su `bash -e`, todėl ciklas sustojo **ties pirmu failu**, kurio vardas prasideda `probe_ll…`; visi tolesni zondai (`probe_lock_wait.py`, `probe_lost_grades.py`, `probe_own_commits.py`, `probe_path_order.py`, `probe_view_503.py`, `probe_publish_sets.py` …) tame CI nebuvo paleisti nė karto. CI rodo vieną raudoną eilutę be informacijos, kurių vartų nebeturiu.
│  - **Priežastis:** trys dalys, kurių kiekviena atskirai atrodo nekalta. (1) `probe_ll299_flex_etikete.py` importavo `playwright` **module lygmenyje**, o 25 kiti naršyklės zondai tą patį importą daro `try/except` viduje ir atsako `PRALEISTA` + rc 0 — vienas failas iškrito iš sutarties. (2) Zondo vardo rūšiavimas (`ll299` prieš `lock…`, `lost…`) nulėmė, kad jis krenta beveik ciklo pradžioje. (3) Tos pačios klasės antras atvejis: `probe_provider_quota.py` Z19/Z19a lygino neigiamą kontrolę su `git show HEAD:agents/run.py`, o pataisa `b7b0609d` jau buvo `HEAD` istorijoje — zondas tapo raudonas **visam laikui**, nes jo negalima atidaryti jokiu teisingu veiksmu (LL-159/160). Kai pirmas toks zondas krenta, likę vartai ne tik nepaleidžiami — jie ir nebepastebimi.
│  - **Taisyklė:** (1) Zondas, kuriam reikia naršyklės ar kito neprivalomo įrankio, importuoja jį `try/except` viduje ir be jo atsako `PRALEISTA` + rc 0, įvardydamas, ko nemato — kitaip jis tyliai raudonas CI ir tyliai žalias lokaliai. (2) Neigiama kontrolė niekada nesilygina su `HEAD`: bazė užšaldoma ties konkrečiu commit'u prieš pataisą, o jei jo nėra (sekli klonas) — tai pasakoma ir kontrolė neįskaitoma, o ne laikoma praėjusia. (3) Ciklas, kuris sustoja ties pirmu nepavykusiu žingsniu, turi pasakyti, kiek žingsnių liko nepaleista, arba bėgti per visus ir grąžinti suvestinę — „nepraėjo“ be „kiek nebuvo paleista“ yra LL-37 toje pačioje vietoje.
│ -- **Patikra:** `bash -e -c 'for f in scripts/probe_*.py; do python3 "$f" || { echo "KRITO: $f"; exit 1; }; done'` → `CI zondų ciklas: visi praėjo` (prieš taisymą: krito `probe_ll299_flex_etikete.py` su `ModuleNotFoundError`); `python3 scripts/probe_provider_quota.py` → **29/29** (prieš taisymą 27/29, Z19 ir Z19a raudoni), o Z19 bazė patikrinta atskirai: `git show b7b0609d^:agents/run.py | grep -c "QUOTA_MARKERS\|run_with_quota_watch"` → **0**, `git show b7b0609d:agents/run.py` → žymės yra. CI įrodymas: `gh run list --workflow="Tikrinti turinį" --limit 5` → `failure` 2026-12-12 04:15 (`554162d4`), 2026-12-11 19:08 (`b7b0609d`), 2026-12-11 12:04 (`d7a021b7`); `gh run view 48929735547 --log-failed` → `ModuleNotFoundError: No module named 'playwright'`.
│ +- **Patikra:** `bash -e -c 'for f in scripts/probe_*.py; do python3 "$f" || { echo "KRITO: $f"; exit 1; }; done'` → `CI zondų ciklas: visi praėjo` (prieš taisymą: krito `probe_ll299_flex_etikete.py` su `ModuleNotFoundError`); `python3 scripts/probe_provider_quota.py` → **29/29** (prieš taisymą **lokaliai** 27/29 — Z19 ir Z19a raudoni; CI prie šio zondo net nepriėjo, nes ciklas krito prie `ll299`), o Z19 bazė patikrinta atskirai: `git show b7b0609d^:agents/run.py | grep -c "QUOTA_MARKERS\|run_with_quota_watch"` → **0**, `git show b7b0609d:agents/run.py` → žymės yra. CI įrodymas: `gh run list --workflow="Tikrinti turinį" --limit 5` → `failure` 2026-12-12 04:15 (`554162d4`), 2026-12-11 19:08 (`b7b0609d`), 2026-12-11 12:04 (`d7a021b7`); `gh run view 48929735547 --log-failed` → vienintelė priežastis `ModuleNotFoundError: No module named 'playwright'` (kiti du paleidimai logu netikrinti — žinoma tik jų baigtis).
│ research/wiki/changelog.md
│ @@ -12,8 +12,9 @@
│  - **Įgyvendinta #56655 (`agents/run.py`): `push_backlog()` nebestumia be vartų.** Iki šiol publikavimo agentas savo darbo pradžioje imdavo `git rev-list origin/main..HEAD` ir tiesiog `push`'indavo — jei kuris paleidimas buvo atmestas jau PO modelio commit'o arba commit'as liko iš nutrūkusio paleidimo, jis vis tiek atsidurdavo `main` ir gyvoje svetainėje. Dabar prieš `merge`/`push` paleidžiami **tie patys** validatorial, kuriuos bėgiklis naudoja savo darbui (`run_checks()`), ir tik tam, ką tikrai išstums šis `push` (`git diff --name-only origin/main..HEAD`): turinys → `validate_content.py`, garsas → `check_audio.py`, kalba → `check_language.py --grade N --strict`, dokumentų skaičiai → `check_docs_facts.py`, sąsaja/iliustracijos → `check_ui.py`/`check_art.py`, sistema → `check_agents.py`. Krentant vartams **nei merge, nei push neįvyksta**, o grąžinama `NEIŠSTUMTA …` su nepavykusio varto eilute ir trimis laukiančiais commit'ais — sprendžia žmogus arba kūrusysis vaidmuo. Vartai sąmoningai nemutuoja darbo medžio (`allow_audio_repair=False`): sugeneruoti mp3, kurių niekas nesukomituotų, reikštų `push` be jų.
│  - **Zondas:** naujas `scripts/probe_backlog_gate.py` (be tinklo, **0,11 s**, įsijungia į CI ciklą `for f in scripts/probe_*.py`): S1 failų sąrašas imamas iš `origin/main..HEAD`, S2 docs-only → „validatoriai nereikalingi“, **S3 neigiamas** (vartai krenta → `push` 0, `merge` 0, pranešimas `NEIŠSTUMTA` su priežastimi ir commit'u), **S4 teigiama kontrolė** (vartai praeina → `push` 1, `merge` 1), S5 tuščias backlog'as → `backlog'o nėra`. Be S4 zondas rodytų tik tai, kad funkcija apskritai niekada nestumia (LL-28). `python3 scripts/probe_backlog_gate.py` → rc 0, 11/11.
│  - **Eilės higiena — #89758 uždarytas su įrodymu, ne vykdytas antrą kartą.** Šis paleidimas gavo #89758 kaip atvirą (`status='new'`), nors darbą atliko #847 (commit `554162d4`: `watch_http()`, `name_http_failures()`, `is_transient()`, `retried`/`retriedFrom`), o #847 savo ataskaitoje numerio nedeklaravo. Patikrinta elgsena (ne statusas), eilutė uždaryta ranka su `note = „jau įgyvendinta commit 554162d4 …“`, kad eilė nebeduotų to paties darbo trečią kartą. Nauja pamoka **LL-302**.
│ +- **Rastas ir ištaisytas CI raudonumas: pirmas raudonas zondas nutraukdavo visą ciklą (LL-303).** `gh run list --workflow="Tikrinti turinį"` → `failure` prie `554162d4` (2026-12-12 04:15); `gh run view 48929735547 --log-failed` parodė vienintelę priežastį: `scripts/probe_ll299_flex_etikete.py` → `ModuleNotFoundError: No module named 'playwright'`. CI žingsnis „Zondai (be tinklo)“ yra `for f in scripts/probe_*.py; do python3 "$f"; done` su `bash -e`, tad ciklas sustojo ties `probe_ll…`, o **visi tolesni zondai** (`lock_wait`, `lost_grades`, `own_commits`, `path_order`, `view_503`, `publish_sets` …) tame CI nebuvo paleisti nė karto: vienas failas, importavęs `playwright` module lygmenyje (25 kiti tai daro `try/except` viduje), atėmė visą zondų sluoksnį. Taisyta sutarties laikymusi, ne apeinant: `probe_ll299_flex_etikete.py` be playwright atsako `PRALEISTA` ir grąžina 0. Antras tos pačios klasės atvejis — `probe_provider_quota.py` Z19/Z19a lygino neigiamą kontrolę su `git show HEAD:agents/run.py`, o pataisa `b7b0609d` jau buvo `HEAD` istorijoje, tad zondas buvo raudonas **visam laikui** ir jo negalėjo atidaryti joks teisingas veiksmas; bazė užšaldyta ties `b7b0609d^` (patikrinta: `grep -c` → 0), o sekliame klone tai pasakoma žodžiu ir kontrolė neįskaitoma. Po taisymo: `bash -e -c 'for f in scripts/probe_*.py; do python3 "$f" || exit 1; done'` → **visi praėjo**; `probe_provider_quota.py` → **29/29** (buvo 27/29). Tai vienintelė vieta šiame bėgime, kur liesta ne savo vaidmens failams (`scripts/probe_*`), ir tik todėl, kad raudonas CI yra publikavimo vartų, ne turinio, defektas.
│  - **Skaičiai:** modulių **108**, užduočių **482**, simuliacijų **108**, garso įrašų **8454** (351,5 MB) — nuo #847 nepakito; šis bėgimas turinio nelietė.
│ -- **Failai:** `agents/run.py`, `scripts/probe_backlog_gate.py` (naujas), `research/wiki/guidelines/pamokos.md` (LL-302), šis įrašas. `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/workflows/**` — **neliesti**; joks modulio ID nepernumeruotas, nieko nešalinta, jokio `git push` (bėgiklio darbas).
│ +- **Failai:** `agents/run.py`, `scripts/probe_backlog_gate.py` (naujas), `scripts/probe_ll299_flex_etikete.py`, `scripts/probe_provider_quota.py`, `research/wiki/guidelines/pamokos.md` (LL-302, LL-303), šis įrašas. `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `.github/workflows/**` — **neliesti**; joks modulio ID nepernumeruotas, nieko nešalinta, jokio `git push` (bėgiklio darbas).
│
│  ## 2026-12-12 (06:14) — Tikrintojas #847: 0 klaidų visuose vartuose · įgyvendintas #89758 (503 įvardijamas ir pakartojamas)
│
Darbas baigtas. Ataskaita:

**ĮGYVENDINTA: #56655**

PUBLIKAVIMO PATIKRA (#856)

check_published.py (numatytasis režimas, rc 0):
  Repozitorija: 108 moduliai
  Paskelbta:    108 moduliai   (grade-01: repo 108, gyvai 108)
  Neišstumta:   0 commit'ų (unpushed_commits 0, behind_commits 0, deploy_pending false)
  verdict: ok True, label `sutampa`, reasons []
  Baitai: visi moduliai + 19 svetainės kodo failų + 8586 publikuojami failai — sutampa
  Garsas: 8454/8454 pasiekiami, 8454/8454 dydis = Content-Length, vardų maišas = baitų maišas
  Versija: gyva = repo = 53d472c1; kodo nuorodos su ?v= 3/3, JS importai 25/25, shell_version_unstamped []
  Seka: 108 žingsnių, path_unpinned [], path_reordered [] — vaiko „Tęsk nuo čia“ nepajudėtas

HTTP (realūs moduliai, ne kontroliniai):
  200  content/lt/grade-01/matematika/04-skaiciu-tiese.json
  200  content/lt/grade-01/lietuviu-kalba/17-kalbos-srautas.json
  200  content/lt/grade-01/pasaulio-pazinimas/40-as-ir-mano-seima.json
  (kontrolė: technologijos katalogo nėra — 99-x.json → 404, matavimas skiria 200 nuo 404)

SPRENDIMAS: **sutampa** (repo 108 / paskelbta 108; nieko netrūksta, nieko nedingo, mišrios versijos nėra)

KĄ PAKEIČIAU

1. agents/run.py — įgyvendintas #56655: `push_backlog()` nebestumia į `main` be vartų. Prieš merge/push paleidžiami tie patys validatorial kaip bėgiklio darbe (`run_checks()`) ir tik tam, ką tikrai išstums šis push (`git diff --name-only origin/main..HEAD`). Vartams kritus — nei merge, nei push, o grąžinama `NEIŠSTUMTA …` su nepavykusio varto eilute ir laukiančiais commit'ais. Garso taisymas vartuose išjungtas sąmoningai (sugeneruoti mp3, kurių niekas nesukomituotų, reikštų push be jų).
2. scripts/probe_backlog_gate.py (naujas) — 11/11, be tinklo, 0,11 s: S1 failų sąrašas, S2 docs-only, S3 neigiamas (push 0, merge 0), S4 teigiama kontrolė (push 1, merge 1), S5 tuščias backlog'as. Įsijungia į CI ciklą be workflow pakeitimo.
3. Dviejų raudonų CI vartų taisymas (vienintelė vieta, kur liesti ne savo vaidmens failai — raudonas CI yra publikavimo vartų defektas):
   - scripts/probe_ll299_flex_etikete.py importavo playwright module lygmenyje, tad CI žingsnyje `bash -e` ciklas krisdavo ties juo ir **visi tolesni zondai nebuvo paleisti nė karto** (patvirtinta `gh run view 48929735547 --log-failed`). Dabar atsako PRALEISTA + rc 0, kaip 25 kiti naršyklės zondai.
   - scripts/probe_provider_quota.py Z19/Z19a lygino neigiamą kontrolę su `git show HEAD:…`, o pataisa jau buvo HEAD istorijoje → raudona visam laikui. Bazė užšaldyta ties b7b0609d^; zondas 29/29 (buvo 27/29).
4. research/wiki/changelog.md — įrašas su visais išmatuotais skaičiais; research/wiki/guidelines/pamokos.md — LL-302 ir LL-303.
5. agents/runs.db: #89758 uždarytas su įrodymu (buvo atviras, nors #847 jau įgyvendino, commit 554162d4) — kad eilė nebeduotų to paties darbo trečią kartą.

PATIKRA
  check_published.py (pilnas) rc 0 · --path-order rc 0 · --scope rc 0
  validate_content.py 0 klaidų 0 įspėjimų · check_registry.py --grade 1 PROBLEMŲ 0 (108/482/108/108)
  check_agents.py rc 0 · check_docs_facts.py rc 0
  CI zondų ciklas (bash -e, kaip CI) — visi praėjo; naujieji vartai praeina ir savo paties commit'ui, tad publikavimo neužblokuos

Nedariau `git push` (bėgiklio darbas), neliečiau content/, assets/, docs/, AGENTS.md, .github/. Joks modulio ID nepernumeruotas, nieko nešalinta.

## klaidos

```
session_id: local-b9b148bb33ba4b76f7ddd96b7e2934263cee2a3acb96930b79d03d1ae3527592
```
