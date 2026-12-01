#!/usr/bin/env python3
"""Užduočių blokas „Pasitikrink“: ar jis turi balsą (LL-292, #78275).

Kodėl šis failas egzistuoja
--------------------------
2026-12-01 kūrėjas rado, kad 468 užduočių klausimų, 468 užuominų ir 467
paaiškinimų manifeste neturėjo **nė vieno** garso įrašo, nors 1–2 klasei
gairės skaitymo naštą vadina „labai maža, garsas + vaizdas“
(`docs/SVIETIMAS-1-GAIRES.md:89`). Tuo pačiu metu `check_audio.py` rašė
„✔ Garsas pilnas“, o `check_view.py` — „problemos: 0“: pirmas vartas ėjo per
tą patį rinktuvą, kuris gamina įrašus, antras matavo tik geometriją. Vaikas,
kuris dar neskaito, negalėjo įveikti nė vieno modulio, nes vienintelė atlikimo
sąlyga yra atsakytos užduotys.

Todėl zondas matuoja dvi puses atskirai:

  T1–T4  SĄSAJA — `assets/js/app.js` `mountTasks()` tikrai stato garsiakalbio
         mygtukus (klausimui ir kiekvienam variantui), įkelia garsą iš anksto,
         taria grįžtamąjį ryšį ir perkelia į jį fokusą (LL-32);
  T5     PADENGTIS — kiekvienas RODOMAS užduoties tekstas (imamas iš
         `content/lt/grade-*/` JSON, ne iš generatoriaus rinktuvo) turi įrašą
         `assets/audio/lt/manifest.json` abiem tempais;
  T6     IŠDĖSTYMAS — garsiakalbio taikinys remiasi `var(--tap)`, o variantas
         su mygtuku išlieka atskiroje eilutėje;
  T7     NEIGIAMA KONTROLĖ — tas pats T1–T4 tikrinimas senajam `mountTasks()`
         (be `speak`/`prime`/`data-listen`) privalo kristi, kitaip zondas
         nematuoja nieko.

Vykdoma be tinklo, be naršyklės ir be `node`, todėl CI ciklas
`for f in scripts/probe_*.py` ją paleidžia be workflow pakeitimo.

Naudojimas:
    python3 scripts/probe_uzduociu_garsas.py
"""

from __future__ import annotations

import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
APP = ROOT / "assets" / "js" / "app.js"
CSS = ROOT / "assets" / "css" / "main.css"
MANIFEST = ROOT / "assets" / "audio" / "lt" / "manifest.json"
CONTENT = ROOT / "content" / "lt"


def mount_tasks_source(source: str) -> str:
    """Iškerpa `mountTasks()` kūną (nuo parašo iki sekančios `}` eilutėje)."""
    match = re.search(r"function mountTasks\(mod\) \{(.*?)\n\}", source, re.S)
    return match.group(1) if match else ""


def check_js(source: str) -> list[dict]:
    body = mount_tasks_source(source)
    return [
        {"name": "T1 klausimo garsiakalbis",
         "ok": bool(re.search(r'data-listen="q"', body)) and "Paklausyk klausimo" in body,
         "detail": "data-listen=\"q\" + aria-label" if body else "mountTasks nerastas"},
        {"name": "T2 varianto garsiakalbis",
         "ok": bool(re.search(r'data-listen="o"', body)) and "Paklausyk varianto" in body,
         "detail": "kiekvienas variantas turi savo mygtuką"},
        {"name": "T3 garsas įkeliamas iš anksto",
         "ok": bool(re.search(r"\bprime\(", body)),
         "detail": "prime(...) mountTasks kūne"},
        {"name": "T4 tarimas ir fokusas",
         "ok": body.count("speak(") >= 2 and 'tabindex="-1"' in body and ".focus(" in body,
         "detail": f"speak × {body.count('speak(')} · tabindex · focus"},
    ]


def displayed_tasks() -> tuple[int, list[str]]:
    """Rodomi užduočių tekstai — iš turinio JSON, ne iš generatoriaus."""
    seen: set[str] = set()
    for path in sorted(CONTENT.glob("grade-*/**/*.json")):
        if path.name == "index.json":
            continue
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            continue
        for task in data.get("tasks") or []:
            if not isinstance(task, dict):
                continue
            values = [task.get("q"), task.get("hint")]
            if isinstance(task.get("why"), str) and task["why"].strip():
                values.append("Teisingai! " + task["why"].strip())
            values += list(task.get("options") or [])
            for value in values:
                if isinstance(value, str) and value.strip():
                    seen.add(value.strip())
    return len(seen), sorted(seen)


def main() -> int:
    source = APP.read_text(encoding="utf-8")
    css = CSS.read_text(encoding="utf-8")
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))

    results = check_js(source)

    total, texts = displayed_tasks()
    missing = [t for t in texts if not isinstance(manifest.get(t), dict)]
    no_variant = [t for t in texts
                  if isinstance(manifest.get(t), dict)
                  and not all((manifest[t] or {}).get(v) for v in ("n", "s"))]
    results.append({
        "name": "T5 rodoma = įrašyta",
        "ok": not missing and not no_variant,
        "detail": f"{total - len(missing)}/{total} rodomų tekstų turi įrašą"
                  + (f" · trūksta: {missing[:2]}" if missing else "")
                  + (f" · be varianto: {no_variant[:2]}" if no_variant else ""),
    })

    listen_rule = re.search(r"\.listen \{(.*?)\}", css, re.S)
    results.append({
        "name": "T6 taikinys ir eilutė",
        "ok": bool(listen_rule) and "var(--tap)" in listen_rule.group(1) and ".choice-row" in css,
        "detail": "min-width: var(--tap) + .choice-row",
    })

    # T7: sena versija neturi nei mygtukų, nei balso — T1–T4 privalo kristi.
    old = re.sub(r'\s*data-listen="[qo]"', "", source)
    old = re.sub(r"\n\s*prime\([^\n]*\n", "\n", old)
    old = re.sub(r"\n\s*speak\(fb\.textContent[^\n]*\n", "\n", old)
    old_results = check_js(old)
    old_ok = sum(1 for r in old_results if r["ok"])
    results.append({
        "name": "T7 neigiama kontrolė",
        "ok": old_ok <= 1,
        "detail": f"sena versija: {old_ok}/4 lūkesčių (turi būti ≤1)",
    })

    for r in results:
        print(f"{'OK  ' if r['ok'] else 'KLAIDA'} {r['name']} — {r['detail']}")
    bad = [r for r in results if not r["ok"]]
    print(f"\n{len(results) - len(bad)}/{len(results)} lūkesčių išsipildė"
          + (f", {len(bad)} krito" if bad else ""))
    return 0 if not bad else 1


if __name__ == "__main__":
    sys.exit(main())
