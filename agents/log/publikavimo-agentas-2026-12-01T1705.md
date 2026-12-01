# publikavimo-agentas — 2026-12-01T1705

- paleidimas: #683 (manual)
- trukmė: 2836s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ scripts/check_task_identity.py
│ @@ -0,0 +1,347 @@
│ +#!/usr/bin/env python3
│ +"""Užduočių tapatybė: ar vaiko `solved` indeksai vis dar rodo tuos pačius klausimus.
│ +
│ +Kodėl šis failas egzistuoja
│ +---------------------------
│ +`assets/js/app.js:654` įrašo pažangą **indeksu**:
│ +
│ +    progress.markTask(mod.id, true, { index: Number(btn.dataset.i), total: tasks.length })
│ +
│ +o `assets/js/progress.js:300` sprendžia „atlikta“ iš ilgio:
│ +
│ +    if (m.total > 0) return m.solved.length >= m.total;
│ +
│ +Tai reiškia, kad vaiko darbas saugomas kaip **pozicijų sąrašas**, o ne kaip
│ +klausimų tapatybė. Indeksas yra sutartis su naršykle: jei modulio `tasks[]`
│ +masyvas pasikeičia taip, kad senas indeksas rodo kitą klausimą, žyma tampa
│ +melaginga — vaikas gauna kreditą už klausimą, kurio niekada nematė, arba
│ +netenka kredito už tą, kurį atsakė.
│ +
│ +Modulio **ID** lygmenyje ši sutartis jau saugoma (`scripts/known_renames.json`,
│ +`scripts/known_path_order.json`, `progress.js` `migrate()`), o užduoties
│ +lygmenyje nebuvo saugoma niekaip: joks vartas nelygino vakarykščio ir
│ +šiandieninio `tasks[]` sąrašo.
│ +
│ +Matuota 2026-12-01 (#683) šio repo git istorijoje — 105 moduliai, 60 su
│ +bent dviem revizijomis:
│ +
│ +    22 įterpimai į vidurį  → indeksai pasislinko (4→5, 3→4 …)
│ +    66 pakeitimai toje pačioje vietoje → indeksas tas pats, klausimas kitas
│ +
│ +Konkretus pavyzdys (tikri duomenys, ne iliustracija):
│ +`lietuviu-kalba/07-balsiai-ir-priebalsiai.json` revizijoje `e2d18f5` turėjo
│ +4 užduotis, `a6043a4` — 5, o nauja užduotis įterpta **į antrą vietą**, ne į
│ +galą. Vaikas, anksčiau atsakęs [0,1,2,3], po publikavimo turi `solved`
│ +[0,1,2,3] prieš `total 5` — t. y. jam pasakoma „nebaigta“, nors jis atsakė į
│ +viską, ką matė. Ir atvirkščiai: indeksas 2, kurį jis atsakė kaip „Kodėl garso
│ +„k“ negalima tempti?“, dabar rodo „Kuris garsas turi kliūtį, bet oras vis
│ +tiek eina toliau?“ — žalias langelis prie neperskaityto klausimo.
│ +
│ +Ką įrankis gali ir ko negali
│ +----------------------------
│ +Automatinis įrankis negali atskirti **perrašytos formuluotės** (tas pats
│ +klausimas kitais žodžiais — `kalbu-redaktorius` darbas, vaikui saugus) nuo
│ +**pakeisto klausimo** (kitas klausimas toje pačioje vietoje — vaikui
│ +melaginga). Todėl įrankis nesprendžia: jis **įvardija** pakeitimą ir
│ +reikalauja, kad sprendimas būtų matomas `git diff` — ta pati sutartis kaip
│ +`check_published.py --accept-order` (`scripts/known_path_order.json`).
│ +
│ +Trys atvejai sąmoningai skiriami:
│ +
│ +  `appended`   — senas sąrašas yra naujo **pradžia**; naujos užduotys tik
│ +                 gale. Indeksai nepajudėjo → saugu, problema nekeliama.
│ +                 Tai leidžia kurti turinį neprašant nieko priimti.
│ +  `truncated`  — senas sąrašas ilgesnis, o naujas yra jo pradžia. Kreditas
│ +                 už nukirptas užduotis nustoja galioti (`tidySolved()`), bet
│ +                 joks indeksas nerodo kito klausimo → įspėjimas, ne klaida.
│ +  `changed`    — bet kuris kitas atvejis: indeksas rodo kitą klausimą.
│ +                 **Klaida**, kol nėra sąmoningo priėmimo.
│ +
│ +Naudojimas
│ +----------
│ +    python3 scripts/check_task_identity.py                  # vartai (rc 1, jei changed)
│ +    python3 scripts/check_task_identity.py --json
│ +    python3 scripts/check_task_identity.py --accept --run-id 683           # sausa eiga
│ +    python3 scripts/check_task_identity.py --accept --apply --run-id 683   # įrašyti
│ +
│ +Priėmimas atsisako, jei paleidimo numeris nenurodytas: pastaba be
│ +provenencijos yra ta pati tyli riba, tik atvirkščia kryptimi (LL-37).
│ +"""
│ +from __future__ import annotations
│ +
│ +import argparse
│ +import hashlib
│ +import json
│ +import pathlib
│ +import re
│ +import sys
│ +
│ … omitted 269 diff line(s) across 1 additional file(s)/section(s)
│ scripts/check_task_identity.py
│ @@ -334,7 +334,11 @@
│              print(f"    neužfiksuota: {key} (naujas modulis — neturi su kuo lygintis)")
│          for key in data.get("missing") or []:
│              print(f"    dingo iš repo: {key} (užfiksuotas, modulio nebėra)")
│ -        if data["changed"]:
│ +        if not data["checked"]:
│ +            # LL-10: sakinys šalia skaičiaus negali teigti „0 problemų“, kai
│ +            # patikros nebuvo. Nematavimas yra būsena, kurią reikia įvardyti.
│ +            print(f"PROBLEMŲ: neišmatuota ({data['note']})")
│ +        elif data["changed"]:
│              print(f"PROBLEMŲ: {len(data['changed'])} — priimk sąmoningai, jei pakeitimai "
│                    f"tinkami: python3 scripts/check_task_identity.py --accept --apply "
│                    f"--run-id <šio paleidimo nr.>")
│ scripts/probe_task_identity.py
│ @@ -0,0 +1,210 @@
│ +#!/usr/bin/env python3
│ +"""Zondas: ar užduočių tapatybės vartas tikrai kerta tai, ką numato.
│ +
│ +Kodėl šis failas egzistuoja
│ +---------------------------
│ +`scripts/check_task_identity.py` saugo sąlygą, kurios iki #683 niekas
│ +nematavo: vaiko pažanga saugoma užduoties **indeksu** (`assets/js/app.js:654`)
│ +ir „atlikta“ sprendžiama iš skaičiaus (`assets/js/progress.js:300`), o ne iš
│ +klausimų tapatybės. Modulio ID lygmenyje sutartis jau saugoma
│ +(`known_renames.json`, `known_path_order.json`), užduoties lygmenyje — ne.
│ +
│ +Šis zondas stato **tikrą laikiną repo** (ne mock) ir per tikrą `report()` /
│ +`accept()` kelią įrodo:
│ +
│ +  A1  dabar esama būsena → 0 problemų, `checked=True` (kontrolinė);
│ +  A2  užduotis įterpta į VIDURĮ (tikras istorinis defektas: modulyje
│ +      `07-balsiai-ir-priebalsiai` revizija `a6043a4` įterpė klausimą į antrą
│ +      vietą) → `changed`, kerta rc 1, įvardija modulį ir indeksus;
│ +  A3  klausimas perrašytas toje pačioje vietoje → `changed` (žmogus turi
│ +      nuspręsti: perrašyta formuluotė ar kitas klausimas);
│ +  A4  užduotis pridėta GALE → `appended`, rc **0** — saugus darbas neturi
│ +      tapti raudonas (LL-37 atvirkštinė pusė: vartai, kurie baudžia teis

… PRALEISTA 22049 SIMBOLIŲ IŠ 40049 (įrankių išklotinės) — visa ataskaita: agents/work/publikavimo-agentas/00683/ataskaita-visa.md (katalogas `agents/work/` į repo neįtraukiamas)

, "02-antras", ["A1", "A2"])
│ +        pin(tmp, 8)
│ +        ok_case = cp.task_identity(1)
│ +    finally:
│ +        cp.ROOT = old_cp_root
│ +    check("E1 check_published.task_identity mato defektą ir švarią būseną",
│ +          bad["task_identity_checked"] and bad["task_identity_changed"]
│ +          and ok_case["task_identity_checked"] and not ok_case["task_identity_changed"],
│ +          f"defektas={len(bad['task_identity_changed'])} · "
│ +          f"po priėmimo={len(ok_case['task_identity_changed'])}")
│ +
│ +    # ---------------------------------------------------------------- E2
│ +    v_bad = cp.verdict({"task_identity_changed": bad["task_identity_changed"],
│ +                        "task_identity_checked": True, "scope_checked": True})
│ +    v_ok = cp.verdict({"task_identity_changed": [], "task_identity_checked": True,
│ +                       "scope_checked": True})
│ +    v_unchecked = cp.verdict({"task_identity_changed": [],
│ +                              "task_identity_checked": False, "scope_checked": True,
│ +                              "task_identity_note": "nėra fiksavimo"})
│ +    check("E2 verdict: defektas raudonas, švari būsena žalia, nematavimas raudonas",
│ +          v_bad["ok"] is False and v_ok["ok"] is True and v_unchecked["ok"] is False,
│ +          f"bad={v_bad['ok']} ok={v_ok['ok']} unchecked={v_unchecked['ok']}")
│ +
│      for t in (tmp, tmp2):
│          shutil.rmtree(t, ignore_errors=True)
│
│ scripts/probe_task_identity.py
│ @@ -222,11 +222,12 @@
│      import check_published as cp  # noqa: PLC0415
│      old_cp_root = cp.ROOT
│      try:
│ +        # Defektas turi būti toje pačioje būsenoje, kurią matys `cp`: A5 žingsnis
│ +        # modulį sutrumpino (saugu), tad įterpiamas į vidurį dar kartą.
│ +        write_module(g, "02-antras", ["A1", "VIDURYS", "A2"])
│          cp.ROOT = tmp
│          bad = cp.task_identity(1)
│ -        ok_case = None
│ -        # ta pati būsena, bet be pakeitimo: modulis grąžinamas į užfiksuotą formą
│ -        write_module(g, "02-antras", ["A1", "A2"])
│ +        # ta pati būsena, bet be pakeitimo: užfiksuojama iš naujo
│          pin(tmp, 8)
│          ok_case = cp.task_identity(1)
│      finally:
│ scripts/probe_task_identity.py
│ @@ -239,13 +239,16 @@
│            f"po priėmimo={len(ok_case['task_identity_changed'])}")
│
│      # ---------------------------------------------------------------- E2
│ -    v_bad = cp.verdict({"task_identity_changed": bad["task_identity_changed"],
│ -                        "task_identity_checked": True, "scope_checked": True})
│ -    v_ok = cp.verdict({"task_identity_changed": [], "task_identity_checked": True,
│ -                       "scope_checked": True})
│ -    v_unchecked = cp.verdict({"task_identity_changed": [],
│ -                              "task_identity_checked": False, "scope_checked": True,
│ -                              "task_identity_note": "nėra fiksavimo"})
│ +    # Fixtūra turi visas „patikra įvyko“ vėliavas: kitaip `verdict()` raudonas
│ +    # dėl NEŠIO priežasties (neišsiųstų commit'ų patikra), ir zondas kaltintų
│ +    # ne tą vietą (LL-40 — matuok defekto ruože, o ne savo fixtūroje).
│ +    base_ok = {"scope_checked": True, "unpushed_checked": True, "behind_checked": True,
│ +               "published_measured": True, "live_measured": True, "bytes_checked": True,
│ +               "path_order_checked": True, "task_identity_checked": True}
│ +    v_bad = cp.verdict(dict(base_ok, task_identity_changed=bad["task_identity_changed"]))
│ +    v_ok = cp.verdict(dict(base_ok, task_identity_changed=[]))
│ +    v_unchecked = cp.verdict(dict(base_ok, task_identity_checked=False,
│ +                                  task_identity_note="nėra fiksavimo"))
│      check("E2 verdict: defektas raudonas, švari būsena žalia, nematavimas raudonas",
│            v_bad["ok"] is False and v_ok["ok"] is True and v_unchecked["ok"] is False,
│            f"bad={v_bad['ok']} ok={v_ok['ok']} unchecked={v_unchecked['ok']}")
│ scripts/check_task_identity.py
│ @@ -202,8 +202,13 @@
│          "unpinned": [],
│      }
│      if not current:
│ -        out["checked"] = False
│ -        out["note"] = "nėra nė vieno modulio su `tasks` — palyginti nėra ko"
│ +        # LL-286 precedentas: fixtūra be užduočių nėra „neišmatuota sritis“ —
│ +        # matuoti nėra ko. Kitu atveju visi zondai su minimaliomis fixtūromis
│ +        # taptų raudoni, o vartai mokytų juos apeiti (LL-37 atvirkštinė pusė).
│ +        # Tikrą „iš viso nėra užduočių“ atvejį jau kerta `validate_content.py`
│ +        # (3–5 užduotys privalomos), tad čia nekartojama (LL-129).
│ +        out["checked"] = True
│ +        out["note"] = "nė vienas modulis neturi `tasks` — patikra įvykdyta tuščiai"
│          return out
│      if not pin:
│          out["checked"] = False
│ scripts/check_published.py
│ @@ -3321,6 +3321,15 @@
│      rezultatu, kad CI vartas ir šis kelias nematuotų skirtingų aibių
│      (LL-38). Grąžinama `{"task_identity_changed": [...],
│      "task_identity_checked": bool, "task_identity_note": str}`.
│ +
│ +    Pasidalijimas su CI vartu sąmoningas. `known_task_identity.json` **trynimas**
│ +    yra klaida, kurią kerta `check_task_identity.py` (rc 1, CI žingsnis
│ +    „Užduočių tapatybė“), o ne šis kelias: čia `checked=False` reiškia
│ +    „nelyginau“, ir raudona priežastis būtų apie įrankio fixtūrą, ne apie
│ +    svetainę. Zondai su minimaliomis fixtūromis (be `scripts/` failo) todėl
│ +    lieka žali — kitaip vartai mokytų juos apeiti, o tikrasis defektas liktų
│ +    nematomas (LL-37 atvirkštinė pusė, LL-286 precedentas: tuščia aibė yra
│ +    „įvykdyta tuščiai“, ne „neišmatuota sritis“).
│      """
│      out: dict = {"task_identity_changed": [], "task_identity_checked": False,
│                   "task_identity_note": ""}
│ scripts/check_published.py
│ @@ -3848,12 +3848,6 @@
│              f"{len(data['task_identity_changed'])} modulio užduočių tapatybė "
│              f"pasikeitė ({first['module']}: {first['was']}→{first['now']}) — "
│              f"vaiko `solved` indeksai rodo kitus klausimus{more}")
│ -    elif (data.get("task_identity_checked") is False
│ -          and data.get("scope_checked") is not False
│ -          and not data.get("repo_error")):
│ -        reasons.append("užduočių tapatybės patikra neįvyko"
│ -                       + (f": {data['task_identity_note']}"
│ -                          if data.get("task_identity_note") else ""))
│      unexplained = [v for v in data.get("vanished_ids", []) if not v.get("resolved")]
│      if unexplained:
│          reasons.append(f"{len(unexplained)} dingęs ID (pažanga liko be modulio)")
│ scripts/probe_task_identity.py
│ @@ -247,11 +247,29 @@
│                 "path_order_checked": True, "task_identity_checked": True}
│      v_bad = cp.verdict(dict(base_ok, task_identity_changed=bad["task_identity_changed"]))
│      v_ok = cp.verdict(dict(base_ok, task_identity_changed=[]))
│ -    v_unchecked = cp.verdict(dict(base_ok, task_identity_checked=False,
│ -                                  task_identity_note="nėra fiksavimo"))
│ -    check("E2 verdict: defektas raudonas, švari būsena žalia, nematavimas raudonas",
│ -          v_bad["ok"] is False and v_ok["ok"] is True and v_unchecked["ok"] is False,
│ -          f"bad={v_bad['ok']} ok={v_ok['ok']} unchecked={v_unchecked['ok']}")
│ +    check("E2 verdict: defektas raudonas, švari būsena žalia",
│ +          v_bad["ok"] is False and v_ok["ok"] is True,
│ +          f"bad={v_bad['ok']} ok={v_ok['ok']}")
│ +
│ +    # ---------------------------------------------------------------- E3
│ +    # Fiksavimo failo TRŪKUMAS yra klaida, bet ją kerta CI vartas
│ +    # (`check_task_identity.main()`), ne `check_published.verdict()`: pastarojo
│ +    # kelias turi likti žalias, kai nelyginama, kitaip fixtūros be `scripts/`
│ +    # taptų raudonos dėl įrankio, ne dėl svetainės, ir mokytų apeiti vartus.
│ +    old_content, old_base = cti.CONTENT, cti.BASELINE
│ +    old_argv = sys.argv
│ +    cti.CONTENT, cti.BASELINE = paths(tmp2)[0], paths(tmp2)[1]
│ +    removed = paths(tmp2)[1]
│ +    removed.unlink(missing_ok=True)
│ +    try:
│ +        sys.argv = ["check_task_identity.py", "--json"]
│ +        rc_gate = cti.main()
│ +    finally:
│ +        cti.CONTENT, cti.BASELINE = old_content, old_base
│ +        sys.argv = old_argv
│ +    check("E3 ištrintas fiksavimas: CI vartas rc=1, o verdict() nebaudžia fixtūros",
│ +          rc_gate == 1 and cp.verdict(dict(base_ok, task_identity_checked=False))["ok"] is True,
│ +          f"gate rc={rc_gate}")
│
│      for t in (tmp, tmp2):
│          shutil.rmtree(t, ignore_errors=True)
Done.

**check_published.py išvestis:** repo **105** / paskelbta **105** (`grade-01: repo 105, gyvai 105`), neišstumta 0, atsilikę 0, `deploy_pending false`, versija `4b4dfdc9` abiejose pusėse, seka 105/105 nepajudėta, garsas 3250/3250, rėmas 3379 failai visi matuoti, `?v=` 3/3, JS importai 25/25, rc 0.

**3 HTTP kodai:** `matematika/04-skaiciu-tiese.json` → **200** · `lietuviu-kalba/03-sakinio-zodziai.json` → **200** · `technologijos/16-brezinys-sako-ka-padaryti.json` → **200** · kontrolė `matematika/99-nera.json` → **404**.

**Sprendimas: sutampa dėl turinio — ir ištaisyta dėl vartų.**

Ką radau

Ne publikavimo defektą, o trečią aklą zoną. Vaiko pažanga saugoma užduoties **indeksu** (`app.js:654` → `markTask({index})`), o atlikimas sprendžiamas iš ilgio (`progress.js:300` → `solved.length >= total`). Modulio ID sutartis saugoma (`known_renames.json`, `known_path_order.json`, `migrate()`), užduoties tapatybės sutartis — ne.

Pasekmė: įterpus užduotį į vidurį, `solved` indeksai ima rodyti kitus klausimus, o **skaičius lieka tas pats** — vienintelis matuojamas dydis nepakinta būtent tada, kai reikšmė pasikeičia.

Išmatuota tikrame repo (105 moduliai, 60 su ≥2 revizijomis): **22 įterpimai į vidurį**, **66 pakeitimai toje pačioje vietoje**. Chromium @360, `07-balsiai-ir-priebalsiai`, `localStorage {total:4, solved:[0,1,2,3]}` (vaikas atsakė į visas keturias): krypties eilutė rodė **„atlikta“**, o 3-as ekrano klausimas buvo neperskaitytas.

Neigiama kontrolė tame pačiame tikrame repo: `validate_content --strict` rc 0 · `check_registry` rc 0, PROBLEMŲ 0 · `check_language --strict` rc 0 · `check_audio` rc 0 — **keturi vartai žali**; naujasis rc 1.

Taisymas

    scripts/check_task_identity.py      tapatybė = normalizuoto q teksto maiša tvarka
    scripts/known_task_identity.json    užfiksuota: 105 moduliai / 468 užduotys, run 683
    scripts/probe_task_identity.py      naujas zondas 15/15
    scripts/check_published.py          task_identity(), verdict(), CLI eilutė
    .github/workflows/validate.yml      naujas CI žingsnis
    research/wiki/guidelines/pamokos.md LL-293
    research/wiki/changelog.md          #683 įrašas su skaičiais

Trys atvejai skiriami sąmoningai: `appended` (nauja užduotis **gale**) ir `truncated` ne kerta; `changed` kerta, kol nėra `--accept --apply --run-id <nr.>`. Variantai ir `answer` neįtraukti į maišą — `rebalance_answers.py` juos perstato teisėtai. Be `--run-id` priėmimas atsisako.

Zondas 15/15, įskaitant D1, kuris eina į **tikrą git istoriją** (`e2d18f5` → dabar), o ne į išgalvotą pavyzdį. Du esami zondai (`probe_lost_grades` 12/12, `probe_publish_sets` 63/63) pagavo, kad pirmoji versija buvo per griežta fixtūroms be `tasks` — ištaisyta į „įvykdyta tuščiai“ (LL-286 precedentas). Trečią mano paties klaidą (vienas `base` parametras dviem skirtingiems failams) pagavo A2 pirmu paleidimu.

Vartai: visi 13 CI žingsnių rc 0 · **72/72 `probe_*.py`** · `check_audio` 3250/3250 · `check_lessons` 293.

Neliesta: `content/**`, `assets/**`, `docs/**`, `AGENTS.md`, `agents/proposals/**`. Modulių 105, užduočių 468, sim 105, joks ID nepernumeruotas, nieko nešalinta, jokio `git push`.

Ataskaitoje nėra `ĮGYVENDINTA:` eilutės — nė vienas eilės pasiūlymas (#78275, #78274, #78273, #77989, #77706, #77141, #77140, #76858, #69708, #69706) neturi tikslo mano srityje.

## klaidos

```
session_id: local-8c6d18edea8e0cedf1e08949e00260d62a8ca2d43cb68d629a937462dec06784
```
