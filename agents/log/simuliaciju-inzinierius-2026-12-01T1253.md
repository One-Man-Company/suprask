# simuliaciju-inzinierius — 2026-12-01T1253

- paleidimas: #675 (manual)
- trukmė: 3345s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ profiles/deepseek41flash/cache/scratch/sweep_load.py
│ @@ -0,0 +1,52 @@
│ +import asyncio, json, pathlib, sys
│ +from playwright.async_api import async_playwright
│ +
│ +BASE = "http://127.0.0.1:8791/"
│ +ROOT = pathlib.Path("/home/zoltanas/workspace/suprask")
│ +CHROME = str(pathlib.Path.home() / ".local/bin/google-chrome")
│ +
│ +
│ +def routes():
│ +    idx = json.load(open(ROOT / "content/lt/grade-01/index.json"))
│ +    for s in idx["strands"]:
│ +        for m in s["modules"]:
│ +            yield s["id"], m["id"], m.get("sim")
│ +
│ +
│ +async def main():
│ +    async with async_playwright() as p:
│ +        b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
│ +        pg = await b.new_page(viewport={"width": 360, "height": 780})
│ +        errs = []
│ +
│ +        def on_err(e):
│ +            errs.append(str(e))
│ +
│ +        pg.on("pageerror", on_err)
│ +        pg.on("console", lambda m: errs.append("console:" + m.text) if m.type == "error" else None)
│ +        bad = []
│ +        for strand, mid, sim in routes():
│ +            errs.clear()
│ +            await pg.goto(f"{BASE}#/modulis/1/{strand}/{mid}", wait_until="networkidle")
│ +            await pg.wait_for_timeout(250)
│ +            info = await pg.evaluate(
│ +                """()=>{
│ +                  const st=document.querySelector('#sim-stage');
│ +                  const err=document.querySelector('.error-box');
│ +                  const btns=[...document.querySelectorAll('#sim-stage button, #sim-controls button')];
│ +                  return {stage: st?st.innerHTML.length:0,
│ +                          error: err?err.textContent.trim():null,
│ +                          btns: btns.length,
│ +                          readout: (document.querySelector('#sim-readout')||{}).textContent||''};
│ +                }"""
│ +            )
│ +            if errs or info["error"] or info["stage"] < 40:
│ +                bad.append((strand, mid, sim, info, list(errs)))
│ +        print(f"maršrutai: {sum(1 for _ in routes())} · su problema: {len(bad)}")
│ +        for r in bad:
│ +            print(r[0], r[1], r[2])
│ +            print("   ", r[3], r[4][:4])
│ +        await b.close()
│ +
│ +
│ +asyncio.run(main())
│ profiles/deepseek41flash/cache/scratch/sweep_click.py
│ @@ -0,0 +1,88 @@
│ +import asyncio, json, pathlib
│ +from playwright.async_api import async_playwright
│ +
│ +BASE = "http://127.0.0.1:8791/"
│ +ROOT = pathlib.Path("/home/zoltanas/workspace/suprask")
│ +CHROME = str(pathlib.Path.home() / ".local/bin/google-chrome")
│ +
│ +
│ +def routes():
│ +    idx = json.load(open(ROOT / "content/lt/grade-01/index.json"))
│ +    for s in idx["strands"]:
│ +        for m in s["modules"]:
│ +            yield s["id"], m["id"]
│ +
│ +
│ +CLICK_ALL = r"""
│ +async () => {
│ +  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
│ +  const out = { clicks: 0, smallTargets: [], overflow: [], readouts: new Set() };
│ +  const rd = () => (document.querySelector("#sim-readout") || {}).textContent || "";
│ +  const clickables = () => [...document.querySelectorAll(
│ +     "#sim-controls button:not([disabled]), #sim-stage button:not([disabled]), " +
│ +     "#sim-stage [role=button][tabindex]")];
│ +  for (let round = 0; round < 3; round += 1) {
│ +    const btns = clickables();
│ +    if (!btns.length) break;
│ +    for (const b of btns.slice(0, 8)) {
│ +      const r = b.getBoundingClientRect();
│ +      if (r.width > 0 && (r.height < 44 || r.width < 24)) {
│ +        out.smallTargets.push({ txt: (b.textContent || "").trim().slice(0, 22),
│ +                                w: Math.round(r.width), h: Math.round(r.height) });
│ +      }
│ +      try { b.click(); } catch (e) { out.clickErr = String(e); }
│ +      out.clicks += 1;
│ +      await sleep(90);
│ +      const doc = document.documentElement;
│ +      const over = doc.scrollWidth - doc.clientWidth;
│ +      if (over > 0) out.overflow.push({ after: (b.textContent || "").trim().slice(0, 20), over });
│ +      out.readouts.add(rd());
│ +    }
│ +    await sleep(150);
│ +  }
│ +  out.readoutCount = out.readouts.size;
│ +  out.readouts = [...out.readouts].slice(0, 4);
│ +  return out;
│ +}
│ +"""
│ +
│ +
│ +async def main():
│ +    async with async_playwright() as p:
│ +        b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
│ +        pg = await b.new_page(viewport={"width": 360, "height": 780})
│ +        errs = []
│ +        pg.on("pageerror", lambda e: errs.append(str(e)))
│ +        pg.on("console", lambda m: errs.append("console:" + m.text) if m.type == "error" else None)
│ +        rows = []
│ +        for strand, mid in routes():
│ +            errs.clear()
│ +            await pg.goto(f"{BASE}#/modulis/1/{strand}/{mid}", wait_until="networkidle")
│ +            await pg.wait_for_timeout(200)
│ +            res = await pg.evaluate(CLICK_ALL)
│ +            await pg.wait_for_timeout(400)
│ +            rows.append((f"{strand}/{mid}", res, list(errs)))
│ +        print("=== konsolės klaidos")
│ +        for rid, res, e in rows:
│ +            if e:
│ +                print(" ", rid, e[:3])
│ +        print("=== horizontali slinktis po paspaudimo")
│ +        for rid, res, e in rows:
│ +            if res.get("overflow"):
│ +                print(" ", rid, res["overflow"][:3])
│ +        print("=== maži taikiniai (<44 px aukščio)")
│ +        for rid, res, e in rows:
│ +            if res.get("smallTargets"):
│ +                print(" ", rid, res["smallTargets"][:4])
│ +        print("=== readout nepasikeitė po paspaudimų")
│ +        for rid, res, e in rows:
│ … omitted 10 diff line(s) across 1 additional file(s)/section(s)
│ profiles/deepseek41flash/cache/scratch/m_dalijimasis.py
│ @@ -0,0 +1,52 @@
│ +import asyncio, json
│ +from playwright.async_api import async_playwright
│ +
│ +BASE = "http://127.0.0.1:8791/"
│ +CHROME = "/home/zoltanas/.local/bin/google-chrome"
│ +ROUTE = "#/modulis/1/zaidimu-teori

… PRALEISTA 72217 SIMBOLIŲ IŠ 90217 (įrankių išklotinės) — visa ataskaita: agents/work/simuliaciju-inzinierius/00675/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

ir piešinį (LL-280).
│ -- **Įrodyta, ne docstringu.** `scripts/probe_pagalbos_tvarka.py` **31 → 37 lūkščiai**, visi žali: trys žingsniai per ~270 ms įrašomi visi (`#pg-order` turi du „·“), pasiekiamas `.sim-goal`, kiekvienas žingsnis atsakytas skirtingu sakiniu, greita ir lėta tvarka duoda **identišką** `#pg-order` eilutę. **Neigiama kontrolė** (LL-281 — `page.route` atsakymo kelyje, ne `git` istorijoje): `if (raf) snapSafe();` → `if (raf) return;` duoda tvarką `'1. Nueiti į saugią vietą'`, `sim-goal=0`, pabaigą „Pirma nuėjai nuo stiklo.“ — t. y. būtent tą simptomą, kuris buvo matuotas prieš taisymą. Kontrolė praneša „pakeitimas pritaikytas“ ir krenta, jei `str.replace()` neberastų eilutės.
│ +- **Įrodyta, ne docstringu.** `scripts/probe_pagalbos_tvarka.py` **31 → 39 lūkščiai**, visi žali: trys žingsniai per ~270 ms įrašomi visi (`#pg-order` turi du „·“), pasiekiamas `.sim-goal`, kiekvienas žingsnis atsakytas skirtingu sakiniu, greita ir lėta tvarka duoda **identišką** `#pg-order` eilutę, o `prefers-reduced-motion` režime judesio nėra, bet sprendimas įrašytas per tą patį kadrą ir trys žingsniai vis tiek įveikiami. **Neigiama kontrolė** (LL-281 — `page.route` atsakymo kelyje, ne `git` istorijoje): `if (raf) snapSafe();` → `if (raf) return;` duoda tvarką `'1. Nueiti į saugią vietą'`, `sim-goal=0`, pabaigą „Pirma nuėjai nuo stiklo.“ — t. y. būtent tą simptomą, kuris buvo matuotas prieš taisymą. Kontrolė praneša „pakeitimas pritaikytas“ ir krenta, jei `str.replace()` neberastų eilutės. Vienas lūkštis **pirmą kartą krito** dėl mano paties formuluotės (`„saugi“ in readout`, o sakinys yra „Pirma nuėjai nuo stiklo.“) — pakeistas į palyginimą su `sim.config.sentences` raktais, kad tekstas nebūtų antrą kartą rašomas zonde (LL-21).
│  - **Ta pati klasė kitoje simuliacijoje (ne šio darbo, nes vienas paleidimas — viena simuliacija).** `25-traumu-prevencija` (`traumos-priezastis`) turi tą patį modelį: `chooseCause()` / `chooseGuess()` / `walk()` turi `if (animating || …) return`, kortelės animacijos metu lieka `disabled = false`. Išmatuota Chromium @360: per 700 ms ėjimą bakstelėjus antrą kliūtį, `aria-pressed` nepajuda, `#sim-readout` lieka „Ar šis ėjimas baigsis saugiai?“, o po animacijos — „Kliudė.“ su pirmąja kliūtimi. Formuluotė ir įrodymas — `agents/proposals/2026-12-01-simuliaciju-inzinierius-animacija-nepraryja-paspaudimo.json`.
│  - **Vartai (tikra išvestis).** `validate_content.py` (visi) **0 klaidų, 0 įspėjimų** · `validate --grade 1 --strict` 0/0 · `check_ui.py` 12 failų, **0/0** · `check_language --grade 1` 104 moduliai, **0 klaidų, 0 įspėjimų**, 69 pastabos · `check_audio` **1610 tekstų, 3220/3220** · `check_registry --grade 1` index 104 / failai 104 / užduotys 463 / sim 104 / našlaičiai 0, **PROBLEMŲ 0** · `check_docs_facts` 0/0 · `check_lessons` **288** (nauja LL-288) · `check_art` 10 failų · `curriculum_backlog --check` 47 pozicijos, 0 be modulio · `check_view --module 43-pagalba-… --viewports desktop,phone,small --sim-font-strict` **3 patikros, problemos 0** · tas pats modulis `--text-scale 200` **0 problemų** ir `--viewports tiny` (320 px) **0 problemų** · `probe_pagalbos_tvarka.py` **37/37**, 0 konsolės klaidų.
│  - **360 px ekrane.** Slinktis **0 px** @360, @390 ir @320; trys žingsnių mygtukai **56 px** aukščio ir 301 px pločio, „Iš naujo“ 48 px (≥ 48), taikiniai nekinta po veiksmo; scenos užrašai `stiklas` / `saugi vieta` / `suaugęs` / `112` — **15,1 px** @360 ir @390 (≥ 14), o @320 — 13,2 px, t. y. žemiau 14 px ribos; tai **pastaba, ne vartas**, nes standartas 320 px nereikalauja (`check_view --viewports tiny` tai ir pasako žodžiu, o ne nutyli). `--text-scale 200` — 0 problemų. 0 konsolės klaidų visuose trijuose pločiuose.
│ research/wiki/changelog.md
│ @@ -9,7 +9,7 @@
│  - **Taisymas.** Sprendimas atskirtas nuo piešinio: `let safe` įrašomas tą pačią akimirką (`safe = true`), piešinys tik nupiešia judesį (`walkToSafe()`), o `drawnSafe()` skaito `childX` — tik tam, ką mato akis ir ką pasako `aria-label` / `data-child-zone`. Paspaudimas per judesį nebe atmetamas: `snapSafe()` jį **pasiveja** (nutraukia `requestAnimationFrame`, pastato vaiką į saugią vietą ir perpiešia), o žingsnis įskaitomas. `sceneLabel()` dabar turi **tris** būsenas — „stovi prie stiklo“, „eina į saugią vietą“, „saugioje vietoje“ — nes dviejų būsenų aprašymas judesio metu būtų neteisingas (LL-25). „Iš naujo“ grąžina ir `safe`, ir piešinį (LL-280).
│  - **Įrodyta, ne docstringu.** `scripts/probe_pagalbos_tvarka.py` **31 → 39 lūkščiai**, visi žali: trys žingsniai per ~270 ms įrašomi visi (`#pg-order` turi du „·“), pasiekiamas `.sim-goal`, kiekvienas žingsnis atsakytas skirtingu sakiniu, greita ir lėta tvarka duoda **identišką** `#pg-order` eilutę, o `prefers-reduced-motion` režime judesio nėra, bet sprendimas įrašytas per tą patį kadrą ir trys žingsniai vis tiek įveikiami. **Neigiama kontrolė** (LL-281 — `page.route` atsakymo kelyje, ne `git` istorijoje): `if (raf) snapSafe();` → `if (raf) return;` duoda tvarką `'1. Nueiti į saugią vietą'`, `sim-goal=0`, pabaigą „Pirma nuėjai nuo stiklo.“ — t. y. būtent tą simptomą, kuris buvo matuotas prieš taisymą. Kontrolė praneša „pakeitimas pritaikytas“ ir krenta, jei `str.replace()` neberastų eilutės. Vienas lūkštis **pirmą kartą krito** dėl mano paties formuluotės (`„saugi“ in readout`, o sakinys yra „Pirma nuėjai nuo stiklo.“) — pakeistas į palyginimą su `sim.config.sentences` raktais, kad tekstas nebūtų antrą kartą rašomas zonde (LL-21).
│  - **Ta pati klasė kitoje simuliacijoje (ne šio darbo, nes vienas paleidimas — viena simuliacija).** `25-traumu-prevencija` (`traumos-priezastis`) turi tą patį modelį: `chooseCause()` / `chooseGuess()` / `walk()` turi `if (animating || …) return`, kortelės animacijos metu lieka `disabled = false`. Išmatuota Chromium @360: per 700 ms ėjimą bakstelėjus antrą kliūtį, `aria-pressed` nepajuda, `#sim-readout` lieka „Ar šis ėjimas baigsis saugiai?“, o po animacijos — „Kliudė.“ su pirmąja kliūtimi. Formuluotė ir įrodymas — `agents/proposals/2026-12-01-simuliaciju-inzinierius-animacija-nepraryja-paspaudimo.json`.
│ -- **Vartai (tikra išvestis).** `validate_content.py` (visi) **0 klaidų, 0 įspėjimų** · `validate --grade 1 --strict` 0/0 · `check_ui.py` 12 failų, **0/0** · `check_language --grade 1` 104 moduliai, **0 klaidų, 0 įspėjimų**, 69 pastabos · `check_audio` **1610 tekstų, 3220/3220** · `check_registry --grade 1` index 104 / failai 104 / užduotys 463 / sim 104 / našlaičiai 0, **PROBLEMŲ 0** · `check_docs_facts` 0/0 · `check_lessons` **288** (nauja LL-288) · `check_art` 10 failų · `curriculum_backlog --check` 47 pozicijos, 0 be modulio · `check_view --module 43-pagalba-… --viewports desktop,phone,small --sim-font-strict` **3 patikros, problemos 0** · tas pats modulis `--text-scale 200` **0 problemų** ir `--viewports tiny` (320 px) **0 problemų** · `probe_pagalbos_tvarka.py` **37/37**, 0 konsolės klaidų.
│ +- **Vartai (tikra išvestis).** `validate_content.py` (visi) **0 klaidų, 0 įspėjimų** · `validate --grade 1 --strict` 0/0 · `check_ui.py` 12 failų, **0/0** · `check_language --grade 1` 104 moduliai, **0 klaidų, 0 įspėjimų**, 69 pastabos · `check_audio` **1610 tekstų, 3220/3220** · `check_registry --grade 1` index 104 / failai 104 / užduotys 463 / sim 104 / našlaičiai 0, **PROBLEMŲ 0** · `check_docs_facts` 0/0 · `check_lessons` **288** (nauja LL-288) · `check_art` 10 failų · `curriculum_backlog --check` 47 pozicijos, 0 be modulio · `check_view --module 43-pagalba-… --viewports desktop,phone,small --sim-font-strict` **3 patikros, problemos 0** · tas pats modulis `--text-scale 200` **0 problemų** · `probe_pagalbos_tvarka.py` **39/39**, 0 konsolės klaidų · visi `scripts/probe_*.py` (70 failų) **rc 0**.
│  - **360 px ekrane.** Slinktis **0 px** @360, @390 ir @320; trys žingsnių mygtukai **56 px** aukščio ir 301 px pločio, „Iš naujo“ 48 px (≥ 48), taikiniai nekinta po veiksmo; scenos užrašai `stiklas` / `saugi vieta` / `suaugęs` / `112` — **15,1 px** @360 ir @390 (≥ 14), o @320 — 13,2 px, t. y. žemiau 14 px ribos; tai **pastaba, ne vartas**, nes standartas 320 px nereikalauja (`check_view --viewports tiny` tai ir pasako žodžiu, o ne nutyli). `--text-scale 200` — 0 problemų. 0 konsolės klaidų visuose trijuose pločiuose.
│  - **Failai:** `assets/js/sims/pasaulis.js`, `scripts/probe_pagalbos_tvarka.py`, `research/wiki/guidelines/pamokos.md` (LL-288), `agents/proposals/2026-12-01-simuliaciju-inzinierius-animacija-nepraryja-paspaudimo.json` (naujas), šis įrašas. Turinio JSON, garso įrašai, `docs/**`, `AGENTS.md` — **neliesti**; modulių 104, garso 3220/3220, naujų tekstų nėra, tad `generate_audio` nereikėjo. Commit ir publikavimą atlieka bėgiklis.
│
I fixed one simulation, measured the defect in a real browser, and left the evidence in the repo.

## Defect (measured, not inferred)

Module `43-pagalba-prasideda-nuo-saugios-vietos`, sim `pagalbos-tvarka`. The model's safety condition was `isSafe = () => childX > (PG_HAZARD_X + PG_SAFE_X) / 2` — `childX` is the **animation position**, not the decision. `choose()` also had `if (animating || …) return`.

Chromium @360, three steps tapped 90 ms apart (inside the 700 ms walk animation):

```
#pg-order   "1. Nueiti į saugią vietą"        ← one record out of three
#sim-readout "Kieme sudužo stiklas. Ką darysi pirma?"   ← never changed
.sim-goal    0
```

Two taps vanished silently — no sound, no text, no state mark. The previous probe (950 ms between taps) could not see this **by construction**: it slept longer than the model's window. This is LL-17 in a new cut (condition reads what is being drawn, not what was decided) plus the reverse of LL-04 (control looks live, tap swallowed).

## Fix (`assets/js/sims/pasaulis.js`)

Decision split from drawing: `let safe` is written the instant the child taps (`safe = true`); `walkToSafe()` only animates; `drawnSafe()` reads `childX` solely for what the eye sees and what `aria-label` / `data-child-zone` say. A tap during the walk is no longer dropped — `snapSafe()` makes the picture catch up. `sceneLabel()` now has three states (by the glass / walking / safe), because two states would be false mid-walk. "Iš naujo" resets both `safe` and the picture (LL-280).

## Verification (real output)

```
validate_content.py                 → 0 klaidų, 0 įspėjimų
validate --grade 1 --strict         → 0 klaidų, 0 įspėjimų
check_ui.py                         → 12 failų, 0 klaidų, 0 įspėjimų
check_language --grade 1 --strict   → 104 moduliai, 0 klaidų, 0 įspėjimų
check_audio.py                      → 1610 tekstų, 3220/3220
check_registry --grade 1            → index 104 / failai 104 / sim 104, PROBLEMŲ 0
check_lessons.py                    → 288 įrašai
check_view --module 43-… (3 widths, --sim-font-strict) → 3 patikros, problemos 0
check_view --text-scale 200 → 0 · visa 1 klasė → 312 patikrų, problemos 0
probe_pagalbos_tvarka.py            → 39/39, 0 konsolės klaidų
probe_*.py (70 failų)               → rc 0 visiems
```

`probe_pagalbos_tvarka.py` grew 31 → 39 expectations, including the fast-tap case, a **negative control** in the answer path (`page.route`, not `git`: `if (raf) snapSafe();` → `if (raf) return;` reproduces exactly the symptom — one record, `sim-goal 0`), and a `prefers-reduced-motion` case.

## 360 px

Scroll **0 px** @360, @390, @320. Step buttons 56×301 px, "Iš naujo" 48 px. Scene captions 15.1 px @360/@390 (≥14), 13.2 px @320 — recorded as a note, not a gate, since the standard doesn't require 320. 0 console errors.

## Left for other runs

- `25-traumu-prevencija` (`traumos-priezastis`) has the identical pattern — measured: a card tapped mid-walk leaves `aria-pressed` unchanged and the second choice is lost. One run, one simulation, so it's a proposal: `agents/proposals/2026-12-01-simuliaciju-inzinierius-animacija-nepraryja-paspaudimo.json` (also covers `ledo-formos` / `sukamas-ratas`).
- New lesson **LL-288** in `research/wiki/guidelines/pamokos.md`; changelog entry added.

Changes are in the working tree — commit and publish are the runner's job.

## klaidos

```
session_id: local-6e539cebf53bbdb4141cdac385de9b42dcebbdcca94808797c1a3bbac3a12774
```
