# sistemos-architektas — 2026-12-17T2022

- paleidimas: #975 (manual)
- trukmė: 725s
- modelio išėjimas: 0 (pirminis statusas: ok)
- galutinis sprendimas: `agents/runs.db` laukas `status` ir `detail`
- modelis: hermes:deepseek41flash

## Ataskaita

│ scripts/check_view.py
│ @@ -155,12 +155,66 @@
│      // ataskaitoje matytųsi tikrasis kaltininkas, o ne jo tėvai.
│      offenders.sort((a, b) => (b.bleed - a.bleed) || (a.text.length - b.text.length));
│    }
│ +  // Žodis, perlaužtas viduryje (#38781): `scrollWidth` matuoja puslapio
│ +  // slinktį, o ne tai, ar žodis liko sveikas. 2026-11-23 išmatuota: `min-width:0`
│ +  // pašalino 21 px slinktį, bet mygtuke „Į spalvotus“ žodis „spalvotus“ lūžo į
│ +  // tris eilutes — senasis matuoklis sakė „0 problemų“ (LL-55 šeima).
│ +  // Kiekvieno MATOMO valdiklio kiekvienas žodis apvyniojamas Range'u ir
│ +  // skaičiuojamos jo eilutės pagal rect viršūnes; vienas žodis dviejose
│ +  // eilutėse yra diagnostika su elemento selektoriumi ir žodžiu.
│ +  const brokenWords = [];
│ +  const selOf = (el) => {
│ +    const cls = typeof el.className === 'string' ? el.className : (el.getAttribute('class') || '');
│ +    return el.tagName.toLowerCase() + (cls ? '.' + cls.trim().split(/\s+/).slice(0, 2).join('.') : '');
│ +  };
│ +  const hiddenBySelfOrAncestor = (el) => {
│ +    let n = el;
│ +    while (n && n !== document.body) {
│ +      if (n.getAttribute && n.getAttribute('aria-hidden') === 'true') return true;
│ +      const st = getComputedStyle(n);
│ +      if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) return true;
│ +      n = n.parentElement;
│ +    }
│ +    return false;
│ +  };
│ +  for (const el of document.querySelectorAll('button, label, a, [role="button"]')) {
│ +    if (hiddenBySelfOrAncestor(el) || !el.getClientRects().length) continue;
│ +    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
│ +    let node;
│ +    while ((node = walker.nextNode())) {
│ +      const txt = node.textContent || '';
│ +      if (!txt.trim()) continue;
│ +      const re = /\S+/g;
│ +      let m;
│ +      while ((m = re.exec(txt))) {
│ +        const range = document.createRange();
│ +        range.setStart(node, m.index);
│ +        range.setEnd(node, m.index + m[0].length);
│ +        const rects = [...range.getClientRects()].filter(r => r.width > 0.5 && r.height > 0.5);
│ +        const tops = [];
│ +        for (const r of rects) {
│ +          if (!tops.some(t => Math.abs(t - r.top) < 2)) tops.push(r.top);
│ +        }
│ +        if (tops.length > 1) {
│ +          brokenWords.push({
│ +            sel: selOf(el),
│ +            word: m[0].slice(0, 28),
│ +            lines: tops.length,
│ +            text: txt.trim().slice(0, 48),
│ +          });
│ +        }
│ +      }
│ +    }
│ +  }
│ +  brokenWords.sort((a, b) => (b.lines - a.lines) || (a.word.length - b.word.length));
│    return {
│      width: vw,
│      scrollWidth: document.documentElement.scrollWidth,
│      overflow: over,
│      rootFont: parseFloat(getComputedStyle(document.documentElement).fontSize) || 0,
│      offenders: offenders.slice(0, 4),
│ +    brokenWordCount: brokenWords.length,
│ +    brokenWords: brokenWords.slice(0, 8),
│    };
│  }
│  """
│ scripts/check_view.py
│ @@ -962,6 +962,9 @@
│      font_low.sort(key=lambda r: r["simFonts"]["min"])
│      font_bad = font_low if args.sim_font_strict else []
│      scaled_bad = [r for r in scaled if not r.get("ok")]
│ +    # Žodis, perlaužtas viduryje (#38781) — `--text-scale` diagnostika:
│ +    # slinkties matuoklis jo nemato, todėl rodomas atskirai ir nekeičia `ok`.
│ +    scaled_broken = [r for r in scaled if r.get("brokenWordCount")]
│      # Šaknies šriftas, kuris nepakilo, reiškia, kad matavimas buvo apie nieką.
│      # Tai atskiriama nuo „telpa“ (LL-37), nes kitaip žalias rezultatas
│      # reikštų priešingai, nei rodo.
│ scripts/check_view.py
│ @@ -1035,6 +1035,12 @@
│              "text_scale": args.text_scale or None,
│              "scaled_checked": len(scaled) if args.text_scale else None,
│              "scaled_problems": scaled_bad if args.text_scale else None,
│ +            "scaled_broken_words": (
│ +                [{"route": r["route"], "viewport": r["viewport"],
│ +                  "count": r["brokenWordCount"], "worst": (r.get("brokenWords") or [{}])[0]}
│ +                 for r in scaled_broken]
│ +                if args.text_scale else None
│ +            ),
│              "scaled_unapplied": [r["route"] for r in scale_unapplied] if args.text_scale else None,
│              "all": results,
│              "scaled_all": scaled if args.text_scale else None,
│ scripts/check_view.py
│ @@ -1174,6 +1174,16 @@
│                  for e in (r.get("errors") or [])[:1]:
│                      bits.append(e[:60])
│                  print(f"  ✗ {r['route']} @{r['viewport']}px: " + "; ".join(bits))
│ +            if scaled_broken:
│ +                print(f"  · žodis perlaužtas viduryje (diagnostika, ne vartas): "
│ +                      f"{len(scaled_broken)} patikros")
│ +                for r in scaled_broken[:10]:
│ +                    w = (r.get("brokenWords") or [{}])[0]
│ +                    print(f"      {w.get('sel', '?')} „{w.get('word', '')}“ "
│ +                          f"({w.get('lines', '?')} eilutės) {r['route']} @{r['viewport']}px")
│ +                if len(scaled_broken) > 10:
│ +                    print(f"      … ir dar {len(scaled_broken) - 10} "
│ +                          f"(visi — --json scaled_broken_words)")
│              if not scaled_bad:
│                  print("  ✔ Tekstas telpa ir 200 % dydžiu.")
│
│ scripts/probe_view_broken_word.py
│ @@ -0,0 +1,178 @@
│ +#!/usr/bin/env python3
│ +"""Zondas: ar `check_view.py --text-scale` mato žodį, perlaužtą viduryje (#38781).
│ +
│ +Tikrina, kad 200 % teksto režime matuoklis nemato tik puslapio slinkties, bet
│ +ir vieno žodžio eilučių skaičių valdiklyje:
│ +
│ +  A. Sintetinė fixtūra — siauras mygtukas laužo žodį į kelias eilutes, o
│ +     platus mygtukas jo nelaužo (teigiama ir neigiama kontrolė).
│ +  B. Paslėptas (`aria-hidden`) ir neskaitomas (ne valdiklis) mazgas neimamas.
│ +  C. Tikras 1 klasės modulis vietiniame serveryje: `check_scaled()` rezultate
│ +     yra `brokenWordCount` / `brokenWords`, o įpurškus siaurą mygtuką matavimas
│ +     jį pagaura (senasis matuoklis, kuris matavo tik `scrollWidth`, to negalėtų).
│ +  D. Senosios formos rezultatas (be `brokenWordCount`) neturi naujo lauko —
│ +     įrodo, kad zondas tikrina naują signalą, ne bet kokį rezultatą.
│ +
│ +Naudojimas:
│ +    .venv/bin/python scripts/probe_view_broken_word.py          # rc 0 = OK
│ +    .venv/bin/python scripts/probe_view_broken_word.py --keep   # palieka serverį
│ +"""
│ +from __future__ import annotations
│ +
│ +import argparse
│ +import functools
│ +import http.server
│ +import os
│ +import pathlib
│ +import sys
│ +import threading
│ +
│ +ROOT = pathlib.Path(__file__).resolve().parent.parent
│ +sys.path.insert(0, str(ROOT / "scripts"))
│ +
│ +import check_view  # noqa: E402
│ +
│ +VIEWPORT = {"width": 360, "height": 780}
│ +ROUTE = "technologijos/06-drabuziu-prieziura"
│ +
│ +FIXTURE = """
│ +<!doctype html><html><body>
│ +  <div style="width:60px">
│ +    <button id="narrow" style="font-size:16px;width:44px;overflow-wrap:anywhere">spalvotus</button>
│ +  </div>
│ +  <div style="width:600px">
│ +    <button id="wide" style="font-size:16px;width:500px">spalvotus</button>
│ +  </div>
│ +  <div style="width:60px">
│ +    <button id="hidden" aria-hidden="true"
│ +            style="font-size:16px;width:44px;overflow-wrap:anywhere">spalvotus</button>
│ +  </div>
│ +  <div style="width:60px">
│ +    <p id="para" style="font-size:16px;width:44px;overflow-wrap:anywhere">spalvotus</p>
│ +  </div>
│ +</body></html>
│ +"""
│ +
│ +results: list[tuple[bool, str]] = []
│ +
│ +
│ +def expect(ok: bool, what: str) -> None:
│ +    results.append((bool(ok), what))
│ +    print(f"  {'✔' if ok else '✘'} {what}")
│ +
│ +
│ +def part_a(page) -> None:
│ +    print("\nA. Sintetinė fixtūra: siauras vs platus mygtukas")
│ +    page.set_content(FIXTURE)
│ +    data = page.evaluate(check_view.MEASURE_SCALED)
│ +    expect(data.get("brokenWordCount", 0) >= 1,
│ +           f"siauras mygtukas: perlaužtų žodžių {data.get('brokenWordCount')}")
│ +    words = [w["word"] for w in data.get("brokenWords", [])]
│ +    expect(any("spalvotus" in w for w in words),
│ +           f"įvardytas žodis ({', '.join(words) or '—'})")
│ +    expect(any(w.get("lines", 0) >= 2 for w in data.get("brokenWords", [])),
│ +           "eilučių skaičius ≥ 2")
│ +    expect(any("button" in w.get("sel", "") for w in data.get("brokenWords", [])),
│ +           f"įvardytas selektorius ({data.get('brokenWords', [{}])[0].get('sel', '—')})")
│ +
│ +
│ … omitted 100 diff line(s) across 1 additional file(s)/section(s)
│ docs/KURINIO-STANDARTAS.md
│ @@ -235,7 +235,11 @@
│  realus naudotojas, bet raudoni vartai be pataisymo moko juos apeiti. Režimas
│  spausdina konkretų išlindusį elementą ir jo perteklių pikseliais, o `--json`
│  laukas `scaled_unapplied` pasako, jei šaknies šriftas nepakilo (tada matavimas
│ -būtų apie nieką, o ne apie „telpa“).
│ +būtų apie nieką, o ne apie „telpa“). Papildomai jis matuoja vieno žodžio
│ +eilutes valdikliuose (`Range.getClientRects()`): žodis, perlaužtas viduryje,
│ +rodomas kaip diagnostika `scaled_broken_words` su selektoriumi ir žodžiu
│ +(pvz. `overflow-wrap:anywhere` pašalina slinktį, bet sulaužo žodį — LL-55), ir
│ +`ok` nekeičia, kol defektai nesutvarkyti.
│
│  Validatorius tikrina: JSON validumą, privalomus laukus, ID unikalumą, nuorodų į failus egzistavimą, simuliacijos registravimą, užduočių skaičių, `hint`/`why` buvimą, atsakymų pasiskirstymą, teksto ilgį, diakritiką, draudžiamus žodžius, `renamed_from` vienareikšmiškumą (§7.1) ir jo sutapimą su `scripts/known_renames.json`. Jis taip pat tikrina `sim.config.words[].syllables` invariantą — skiemenys be tarpų turi sudaryti patį žodį, o kiekvienas skiemuo turi būti su balsiu (LL-108) — ir `sim.config` žemėlapį „zone/miss“: jei klausimas turi `zone`, tai `miss` turi aprašyti kiekvieną kitą zoną, o raktai turi egzistuoti `zones[]` sąraše (LL-117).
│
ĮGYVENDINTA: #38781

Mačiau (prieš): 154 paleidimai / 7 d.; pasiūlymai 347 (done 297, new 24, blocked 16, obsolete 10); sisteminių pasiūlymų eilė 19, seniausias #5342 (39 d., daugiapakopis), po jo #24171 (jo siūlomas sąrašas atmestų taisyklingas formas, tai įrodė #69706) ir #38781 (24 d.). `check_view --text-scale` matavo tik `documentElement.scrollWidth` — todėl žodis, perlaužtas `overflow-wrap:anywhere` (pvz. `.choice` mygtukuose 200 % režime), likdavo nematomas, nors slinkties „0 problemų“.

Keičiau:
- `scripts/check_view.py` — `MEASURE_SCALED` kiekvienam matomam valdiklio (`button`, `label`, `a`, `[role="button"]`) žodžiui daro `Range` ir skaičiuoja eilutes pagal `getClientRects()` viršūnes; grąžina `brokenWordCount` ir `brokenWords` (selektorius, žodis, eilučių skaičius, tekstas). `check_scaled()` `ok` nekeičia — tai diagnostika, ne vartas. `--json` gavo `scaled_broken_words`, tekstinė ataskaita — atskirą `·` pastabą su selektoriumi ir žodžiu.
- `scripts/probe_view_broken_word.py` (naujas) — 13 lūkesnių: siauras mygtukas laužo žodį, platus ne, `aria-hidden`/ne valdiklis neimami, tikrame modulyje laukas yra ir įpuršktas defektas pagautas, o slinktis jo nemato; neigiama kontrolė — senos formos rezultate naujo lauko nėra.
- `docs/KURINIO-STANDARTAS.md` §8 — aprašytas `scaled_broken_words` diagnostinis laukas.
- `agents/system-journal.md` — įrašytas šio paleidimo „Mačiau / Keičiau / Kodėl / Patikra“ įrašas.

Patikra:
- `probe_view_broken_word.py` — 13/13, rc 0.
- `check_view.py --module 06-drabuziu-prieziura --viewports small --text-scale 200 --json` prieš vietinį serverį — rc 0, `scaled_broken_words` grąžino 1 įrašą (`count` 12, `button.choice`, „Suknelė“).
- `py_compile` OK; `check_agents.py` rc 0 (įspėjimai 2: sisteminiai >3 d. 18 ir #55248/#42973 tikslas dar nesukurtas); `check_lessons.py` 333; `check_docs_facts.py` 0/0.
- `system_report.py` po: 154 paleidimai; pasiūlymai 347 — done 297, new 24, blocked 16; sisteminių eilė 19 (sumažės uždarius #38781 bėgiklio); visos šešios patikros ✔. `ROLES` neliestas → `gen_timers.py` nereikėjo; dashboard neliestas.

Neišspręsta sąmoningai: #5342 (worktree izoliacija — daugiapakopis, `.venv`/`assets/audio` worktree neturi), #24171 (sąrašas su taisyklingomis formomis), #69708 (`scope.json`) ir #42973 (`AGENTS.md`) — žmogaus sprendimas, #69436/#69706 — kalbos formų šaltinio sprendimas, #44331/#55247/#60488/#128894 — dokumentų normos, likę vartų pjūviai (#41652, #43545, #45721, #47138, #47553, #49670, #60487) — atskiri darbai. Pastebėta, bet neliesta: kalbu-redaktorius 10 failed / 13 paleidimų (providerio žlugimai, ne vaidmens klaida); `.choice` žodžių lūžimas 200 % režime matuotas 06-drabuziu-prieziura, bet tekstas/CSS — ne architekto sritis. `content/`, `assets/js/sims/`, `agents/scope.json`, šaknies `AGENTS.md` neliesti.

## klaidos

```
session_id: local-ffe6f50875166f0ddf8d7cc27c28119d7cf54f21d3b685d5ebe62709c151625c
```
