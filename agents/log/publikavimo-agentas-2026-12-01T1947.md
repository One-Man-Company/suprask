# publikavimo-agentas — 2026-12-01T1947

- paleidimas: #685 (manual)
- trukmė: 2425s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ scripts/probe_pervadinimo_zema.py
│ @@ -0,0 +1,354 @@
│ +#!/usr/bin/env python3
│ +"""Zondas: ar `check_published.py` teiginys „žyma perkeliama“ yra išmatuotas.
│ +
│ +Kodėl šis failas egzistuoja (LL-295)
│ +------------------------------------
│ +`check_published.py` pranešime apie priimtą pervadinimą rašo:
│ +
│ +    Pervadinti ID, priimta ir užregistruota (1):
│ +      - grade-01 03-sakinio-tvarka → 03-sakinio-zodziai (žyma perkeliama —
│ +        index.json „03-sakinio-zodziai“ turi renamed_from, progress.js migruoja)
│ +
│ +Tai teiginys apie **vaiko darbą** — kad jo išspręstos užduotys ir simuliacijos
│ +tikslas atsidurs po nauju ID. Bet jį pagrindžia tik `alias_ok`, o tas laukas
│ +lygina DU DUOMENŲ FAILUS (`index.json` `renamed_from` ir
│ +`scripts/known_renames.json`) ir **neįvykdo nė vienos `progress.js` eilutės**.
│ +Matuota 2026-12-01 (#685): `vanished()` (`check_published.py:1374`) nuskaito
│ +`renamed_from_map()` ir `known_renames()`, palygina — ir tiek. Jei kas nors
│ +išimtų `if (migrate(data)) changed = true;` iš `progress.js:219` `read()`,
│ +vartai toliau rašytų „žyma perkeliama“, nors žyma liktų našlaite. Tai LL-36
│ +atvejis: įrodymas, kurio faile nebeliko.
│ +
│ +Antra pusė ta pati: `probe_pazangos_forma.py` `renameMap()` pakiša tuščiu
│ +žemėlapiu (tyčia — kad K1–K9 formos lūkesčiai nuo pervadinimų nepriklausytų,
│ +žr. `run()` komentarą). Todėl vienintelis zondas, liečiantis `progress.js`,
│ +pervadinimų kelią **išjungia**. `check_route_alias.py` matuoja seno ADRESO
│ +maršrutą naršyklėje (tai `app.js` → `successorOf()`), o ne žymos perkėlimą
│ +(`progress.js` → `migrate()`). Tai du skirtingi mechanizmai, ir antrasis
│ +nebuvo matuojamas niekur.
│ +
│ +Ką tikrina
│ +----------
│ +Dinaminė dalis vykdo TIKRĄ `assets/js/progress.js` ir TIKRĄ
│ +`assets/js/registry.js` (`node`, be tinklo). `registry.js` ima indeksą per
│ +`fetch`, o tas pakeistas skaityti iš disko — todėl `renameMap()` susidaro iš
│ +**tikro** `content/lt/grade-01/index.json`, o ne iš išgalvoto pavyzdžio
│ +(LL-36 dvasia: zondas neturi sutapti su savimi).
│ +
│ +  P1  `renameMap()` turi LYGIAI tas pačias poras, kiek jų yra repo indeksuose
│ +      (`renamed_from`) — nei mažiau, nei išgalvotų;
│ +  P2  senas ID → naujas: `read()` perkelia įrašą, seno rakto NEBĖRA,
│ +      `solved`/`total`/`seen`/`simDone` nepakinta (T3.5 — darbas nelaimimas);
│ +  P3  perkėlus `isDone(naujas)` ir `isDone(senas)` abu sako „atlikta“ —
│ +      senas adresas ir senas ID sąraše veda į tą patį įrašą;
│ +  P4  `count([naujas])` skaičiuoja VIENĄ modulį, ne du (perkėlimas, ne
│ +      kopijavimas — kitaip vienas pervadinimas padvigubintų skaitliuką);
│ +  P5  antras `read()` įrašo nebeatstoja (migracija ne ciklas, `updated`
│ +      nesisuka kiekvieną skaitymą);
│ +  P6  kai yra IR senas, IR naujas raktas, imamas didesnis skaičius ir sąjunga
│ +      indeksų, o ne suma (`mergeOld()`);
│ +  P7  grandinė A→B→C (`loadGradeIndex(2)` su sintetiniu indeksu) sprendžiama
│ +      iki galo vienu `read()`;
│ +  P8  ciklas A→B→A nesukelia amžino ciklo ir nepraranda įrašo;
│ +  P9  NEIGIAMOS KONTROLĖS:
│ +      N1 — `progress.js` kopija be `migrate()` kvietimo `read()` (`:219`)
│ +           turi kirsti P2/P3 (kitaip zondas matuoja ne perkėlimą);
│ +      N2 — tuščias `renameMap()` (būsena iki indekso įkėlimo) turi kirsti P2
│ +           — t. y. P2 iš tikrųjų priklauso nuo indekso `renamed_from`.
│ +
│ +Be `node` — `PRALEISTA` ir rc 0, bet tai pasakoma žodžiu, o ne nutylima
│ +(LL-37). Zondas veikia be tinklo ir trunka < 5 s, tad įsijungia į CI ciklą
│ +`for f in scripts/probe_*.py` be workflow pakeitimo.
│ +
│ +Naudojimas:
│ +    python3 scripts/probe_pervadinimo_zema.py          # 0 — žyma tikrai keliama
│ +    python3 scripts/probe_pervadinimo_zema.py --json
│ +"""
│ +
│ +from __future__ import annotations
│ +
│ +import argparse
│ +import json
│ +import pathlib
│ +import shutil
│ +import subprocess
│ +import sys
│ +import tempfile
│ +
│ +ROOT = pathlib.Path(__file__).resolve().parent.parent
│ … omitted 276 diff line(s) across 1 additional file(s)/section(s)
│ scripts/probe_pervadinimo_zema.py
│ @@ -166,13 +166,12 @@
│  /* --- P1: žemėlapis atitinka repo indeksą -------------------------------- */
│  await reg.loadGradeIndex(1);
│  const map = reg.renameMap();
│ -const declared = JSON.parse(process.argv[2] === "--declared" ? "{}" : (globalThis.__declared || "{}"));
│  const pairs = [...map.entries()].sort();
│  check("P1 `renameMap()` lygus indekso `renamed_from` poroms",
│    pairs.length > 0 && JSON.stringify(pairs) === JSON.stringify(globalThis.__want || []),
│    `žemėlapis ${JSON.stringify(pairs)}`);
│
│ -const [OLD, NEW] = Object.entries(JSON.parse(globalThis.__declared || "{}")).sort()[0] || ["", ""];
│ +const [OLD, NEW] = Object.entries(globalThis.__declared || {}).sort()[0] || ["", ""];
│
│  /* --- P2: perkėlimas, ne kopijavimas ------------------------------------- */
│  seed({ [OLD]: { seen: 3, attempts: 5, total: 4, solved: [0, 1, 2, 3], last: "2026-11-13T10:00:00.000Z", simDone: true } });
│ scripts/probe_pervadinimo_zema.py
│ @@ -235,7 +235,7 @@
│    cycleErr || `raktai ${JSON.stringify(cycleKeys)}`);
│
│  /* --- P9 N2: tuščias žemėlapis turi kirsti P2 ---------------------------- */
│ -if (mode === "nomap") {
│ +if (globalThis.__nomap) {
│    store.clear();
│    seed({ [OLD]: { seen: 3, attempts: 5, total: 4, solved: [0, 1, 2, 3], last: null, simDone: true } });
│    const r2 = prog.read();
│ scripts/probe_pervadinimo_zema.py
│ @@ -99,6 +99,7 @@
│  import path from "node:path";
│
│  const [progressUrl, registryUrl, root, mode] = process.argv.slice(2);
│ +void mode;
│  const out = [];
│  const check = (name, ok, detail) => out.push({ name, ok: !!ok, detail: String(detail) });
│
│ scripts/probe_pervadinimo_zema.py
│ @@ -255,16 +255,18 @@
│          tmpdir = pathlib.Path(tmp)
│          harness = tmpdir / "harness.mjs"
│          harness.write_text(HARNESS, encoding="utf-8")
│ -        # `__want` — tiksliai tos poros, kur

… PRALEISTA 9260 SIMBOLIŲ IŠ 27260 (įrankių išklotinės) — visa ataskaita: agents/work/publikavimo-agentas/00685/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

lse, "ok": False, "cases": [],
│ +                "detail": f"grade-{grade:02d} indekse nėra `renamed_from`"}
│ +    node = shutil.which("node")
│ +    if not node:
│ +        return {"measured": False, "ok": False, "cases": [],
│ +                "detail": "nėra `node` — migracijos įvykdyti negalima"}
│ +    cases = run(node, declared, PROGRESS, REGISTRY)
│ +    bad = [r for r in cases if not r["ok"]]
│ +    if any(r["name"] == "įkėlimas" for r in cases):
│ +        return {"measured": False, "ok": False, "cases": cases,
│ +                "detail": "modulis neužsikrovė: " + (cases[0]["detail"][:160])}
│ +    return {
│ +        "measured": True,
│ +        "ok": not bad,
│ +        "cases": cases,
│ +        "detail": ("perkėlimas įvykdytas: " + ", ".join(r["name"].split()[0] for r in cases)
│ +                   if not bad else
│ +                   "krito: " + ", ".join(r["name"].split()[0] for r in bad)),
│ +    }
│ +
│ +
│  def main() -> int:
│      ap = argparse.ArgumentParser()
│      ap.add_argument("--json", action="store_true")
│ scripts/check_published.py
│ @@ -1369,6 +1369,33 @@
│                        "resolved": num in accepted,
│                        "reason": (accepted.get(num) or {}).get("reason", "")})
│      return {"items": items, "note": note, "checked": checked}
│ +
│ +
│ +def rename_migration(grade: int) -> dict:
│ +    """Ar naršyklė **tikrai** perkelia žymą po pervadinimo (LL-295).
│ +
│ +    `vanished()` žemiau palygina du duomenų failus: `index.json`
│ +    `renamed_from` ir `scripts/known_renames.json`. Iš to iki šiol buvo
│ +    daroma išvada „žyma perkeliama, progress.js migruoja“ — teiginys apie
│ +    vaiko darbą, kurio **nė viena `progress.js` eilutė neįvykdė**. Jei kas
│ +    nors išimtų `if (migrate(data)) changed = true;` iš `progress.js:219`,
│ +    vartai toliau būtų žali, o žyma liktų našlaite (LL-36: įrodymas, kurio
│ +    faile nebeliko).
│ +
│ +    Matavimas gyvena `scripts/probe_pervadinimo_zema.py::verify()` — viename
│ +    šaltinyje, nes tą patį kelią tikrina ir CI zondų ciklas. Dvi kopijos
│ +    išsiskirtų taip tyliai, kaip anksčiau išsiskyrė importų raštai (LL-260).
│ +
│ +    `measured=False` reiškia „neišmatuota“ (nėra `node`, nėra `renamed_from`,
│ +    modulis neužsikrovė), o ne „žalia“. Grąžinama visada, nes pranešimas
│ +    privalo skirti tris būsenas: įvykdyta / krito / nematuota.
│ +    """
│ +    try:
│ +        import probe_pervadinimo_zema as probe  # noqa: PLC0415
│ +    except ImportError as exc:  # pragma: no cover — failo nėra
│ +        return {"measured": False, "ok": False,
│ +                "detail": f"zondo modulis neįkeltas ({type(exc).__name__})"}
│ +    return probe.verify(grade)
│
│
│  def vanished(grade: int, current_ids: list[str]) -> dict:
│ scripts/check_published.py
│ @@ -3210,6 +3210,11 @@
│      out["vanished_ids"] = gone["items"]
│      out["history_note"] = gone["note"]
│      out["history_checked"] = gone["checked"]
│ +    # Ar naršyklė TIKRAI perkelia žymą — vykdoma, o ne palyginama (LL-295).
│ +    # Tik tada, kai yra ką perkelti: be `renamed_from` vykdyti nėra ko, ir
│ +    # `measured=False` būtų klaidinantis (tuščia aibė, ne neišmatuota sritis).
│ +    if any(v.get("alias_ok") for v in out["vanished_ids"]):
│ +        out["rename_migration"] = rename_migration(grade)
│
│      try:
│          local_seq = list(json.loads((CONTENT / gd / "path.json").read_text(encoding="utf-8")).get("sequence", []))
│ scripts/check_published.py
│ @@ -4369,11 +4369,19 @@
│          print(f"Pervadinti ID, priimta ir užregistruota ({len(accepted)}):")
│          for v in accepted:
│              succ = v["successor"]
│ -            if v.get("alias_ok"):
│ -                # Teiginys apie vaiko pažangą — iš duomenų, ne iš atminties:
│ -                # `index.json` `renamed_from` + `progress.js` migracija (LL-21).
│ +            # Trys būsenos, ne dvi (LL-295). `alias_ok` yra palyginimas
│ +            # DUOMENŲ FAILŲ, o ne įvykdyta migracija; todėl tekstas apie
│ +            # vaiko žymą remiasi `rename_migration` matavimu, o ne tuo, kad
│ +            # sutampa du JSON failai.
│ +            mig = v.get("migration") or {}
│ +            if v.get("alias_ok") and mig.get("ok"):
│                  state = (f"žyma perkeliama — index.json „{succ}“ turi "
│ -                         f"renamed_from, progress.js migruoja")
│ +                         f"renamed_from, o migracija įvykdyta ({mig.get('detail', '')})")
│ +            elif v.get("alias_ok"):
│ +                state = (f"DĖMESIO: žyma NEPERKELTA — index.json „{succ}“ turi "
│ +                         f"renamed_from, bet migracija "
│ +                         f"{'krito' if mig.get('measured') else 'neišmatuota'}"
│ +                         f"{': ' + mig['detail'] if mig.get('detail') else ''}")
│              elif v.get("alias"):
│                  state = (f"DĖMESIO: žyma NEBUS perkelta — index.json rodo į "
│                           f"„{v['alias']}“, o known_renames.json — į „{succ}“")
│ scripts/check_published.py
│ @@ -3214,7 +3214,13 @@
│      # Tik tada, kai yra ką perkelti: be `renamed_from` vykdyti nėra ko, ir
│      # `measured=False` būtų klaidinantis (tuščia aibė, ne neišmatuota sritis).
│      if any(v.get("alias_ok") for v in out["vanished_ids"]):
│ -        out["rename_migration"] = rename_migration(grade)
│ +        mig = rename_migration(grade)
│ +        out["rename_migration"] = mig
│ +        # Kiekvienam priimtam įrašui pridedama ta pati matavimo būsena, kad
│ +        # pranešimas galėtų kalbėti apie TĄ įrašą, o ne apskritai (LL-21).
│ +        for v in out["vanished_ids"]:
│ +            if v.get("alias_ok"):
│ +                v["migration"] = mig
│
│      try:
│          local_seq = list(json.loads((CONTENT / gd / "path.json").read_text(encoding="utf-8")).get("sequence", []))
│ scripts/check_published.py
│ @@ -3916,6 +3916,17 @@
│                if v.get("resolved") and not v.get("alias_ok")]
│      if orphan:
│          reasons.append(f"{len(orphan)} pervadintas ID be alias (žyma liktų našlaite)")
│ +    # Migracija išmatuota ir krito — tai nebe „mechanizmo nėra“, o lūžęs
│ +    # mechanizmas: `renamed_from` yra, o `progress.js` žymos neperkelia.
│ +    # Iki #685 ši būsena buvo nematoma, nes vartai tikrino du JSON failus
│ +    # (LL-295, LL-36).
│ +    mig_bad = [g for g in (data.get("grades") or [])
│ +               if (g.get("rename_migration") or {}).get("measured")
│ +               and not (g.get("rename_migration") or {}).get("ok")]
│ +    if mig_bad:
│ +        items = ", ".join(f"grade-{g['grade']:02d}: {g['rename_migration'].get('detail', '')}"
│ +                          for g in mig_bad)
│ +        reasons.append(f"pervadinimo migracija krito ({items})")
│      if data.get("history_unchecked"):
│          # Įvardijama ir klasė: be jos priežastis nesiunčia prie failo, o
│          # „neįvyko“ be vietos yra tas pats kaip „nežinau kur“ (LL-21).
│ scripts/check_published.py
│ @@ -4395,10 +4395,17 @@
│                  state = (f"žyma perkeliama — index.json „{succ}“ turi "
│                           f"renamed_from, o migracija įvykdyta ({mig.get('detail', '')})")
│              elif v.get("alias_ok"):
│ -                state = (f"DĖMESIO: žyma NEPERKELTA — index.json „{succ}“ turi "
│ -                         f"renamed_from, bet migracija "
│ -                         f"{'krito' if mig.get('measured') else 'neišmatuota'}"
│ -                         f"{': ' + mig['detail'] if mig.get('detail') else ''}")
│ +                # Skirti „krito“ nuo „neišmatuota“: pirmasis yra faktas,
│ +                # antrasis — ne (LL-37). „NEPERKELTA“ be matavimo būtų
│ +                # teiginys apie vaiko darbą, kurio niekas nepatikrino.
│ +                if mig.get("measured"):
│ +                    state = (f"DĖMESIO: žyma NEPERKELTA — index.json „{succ}“ turi "
│ +                             f"renamed_from, bet migracija krito"
│ +                             f"{': ' + mig['detail'] if mig.get('detail') else ''}")
│ +                else:
│ +                    state = (f"NEPATIKRINTA: ar žyma perkeliama — index.json "
│ +                             f"„{succ}“ turi renamed_from, bet migracijos įvykdyti "
│ +                             f"nepavyko ({mig.get('detail') or 'priežastis neįvardyta'})")
│              elif v.get("alias"):
│                  state = (f"DĖMESIO: žyma NEBUS perkelta — index.json rodo į "
│                           f"„{v['alias']}“, o known_renames.json — į „{succ}“")
Everything verified. Final report.

**Sprendimas: `sutampa` — ir `ištaisyta` dėl vartų.**

**`check_published.py` išvestis (tikra, rc 0)**

    Repozitorija: 106 moduliai
    Klasės:       grade-01 (statusas „live“)
    Paskelbta:    106 moduliai
      · grade-01: repo 106, gyvai 106
    neišstumta 0 · atsilikimas 0 · deploy_pending false · versija 20dc6afb abiejose pusėse
    seka 106/106 nepajudėta · garsas 3288/3288 · rėmas 3418 failų, unmeasured 0
    kodo nuorodos su `?v=`: 3/3 · JS importai 25/25 · viena versijos reikšmė

**3 HTTP kodai** (realios užklausos gyvame adrese)

    .../technologijos/16-brezinys-sako-ka-padaryti.json  → 200
    .../lietuviu-kalba/03-sakinio-zodziai.json           → 200
    .../grade-01/index.json                              → 200
    .../muzika/08-takta-sudaro-kirtis.json               → 404 (kontrolė)

**Ką radau**

Ne publikavimo defektą, o ketvirtą aklą zoną — ir ji buvo pačiame pranešime, kurį vartai spausdina kas bėgimą:

    (žyma perkeliama — index.json „03-sakinio-zodziai“ turi renamed_from, progress.js migruoja)

Tai teiginys apie vaiko `localStorage`. Bet jį pagrindė tik `alias_ok`, o tas lygina **du duomenų failus** (`index.json` ↔ `known_renames.json`) ir neįvykdo nė vienos `progress.js` eilutės. Išmatavau: iš `progress.js:219` išėmus `if (migrate(data)) changed = true;`, vartai **toliau rašė „žyma perkeliama“ ir grąžino rc 0** — nors žyma būtų likusi našlaite.

Antra pusė: vienintelis `progress.js` liečiantis zondas (`probe_pazangos_forma.py`) `renameMap()` sąmoningai pakeičia stub'u — taigi būtent tas kelias buvo išjungtas vieninteliame jį liečiančiame zonde. `check_route_alias.py` matuoja kitą mechanizmą (seno **adreso** maršrutą, `app.js:446`), ne žymos perkėlimą.

**Taisymas**

    scripts/probe_pervadinimo_zema.py   naujas zondas 10/10, <1 s, be tinklo
    scripts/check_published.py          rename_migration(), laukas check_grade(), verdict() priežastis,
                                        pranešimo trys būsenos (įvykdyta / krito / nepatikrinta)
    research/wiki/guidelines/pamokos.md LL-295
    research/wiki/changelog.md          #685 įrašas su skaičiais

Zondas vykdo **tikrą** `progress.js` ir **tikrą** `registry.js` (`node`; `fetch` skaito iš disko, tad `renameMap()` susidaro iš tikro `grade-01/index.json`, o ne iš išgalvoto pavyzdžio): P1 žemėlapis = indekso poroms · P2 perkėlimas be seno rakto, dydžiai nepakinta · P3 abu ID `isDone` · P4 abu ID = vienas modulis · P5 antras `read()` nebeatstoja įrašo · P6 senas+naujas → didesnis skaičius ir sąjunga · P7 grandinė a-1→b-2→c-3 · P8 ciklas x-1↔y-2. **Dvi neigiamos kontrolės:** N1 kopija be `migrate()` krenta 5 lūkesčius; N2 tuščias `renameMap()` krenta P2.

Vartų lygmenyje — neigiama kontrolė tame pačiame tikrame repo: išėmus eilutę → `SPRENDIMAS: nepublikuota — pervadinimo migracija krito (grade-01: krito: P2, P3, P4, P6, P7)`, **rc 1**, `verdict ok False`; grąžinus baitas į baitą — rc 0 (patikrinta `git status`).

**Vartai:** 12 žingsnių rc 0 · **74/74 `probe_*.py`** · `check_audio` 1644 tekstai / 3288/3288 · `check_lessons` **295** · `check_task_identity` 106 moduliai · 473 užduotys · problemų 0.

Neliesta: `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `agents/proposals/**`. Joks ID nepernumeruotas, nieko nešalinta, jokio `git push`.

Ataskaitoje nėra `ĮGYVENDINTA:` eilutės — nė vienas eilės pasiūlymas (#78275, #78274, #78273, #77989, #77706, #77141, #77140, #69708, #69706, #69436) neturi tikslo mano srityje.

## klaidos

```
session_id: local-27ea22196cf0ba0d29f84ddde58f7af0d8d6cb0b0308dae33ca6149df74ff7d8
```
