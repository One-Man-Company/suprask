#!/usr/bin/env python3
"""Vartas: teisingas užduoties variantas turi būti tai, ką vaikas MATO ekrane.

Kodėl šis failas egzistuoja (pasiūlymas #60736)
----------------------------------------------
Modulis `05-plakatas-ir-informacija` turi **vieną** plakatą „Saugus kelias į
mokyklą“ su penkiomis dalimis, o pirmoji ir ketvirtoji užduotys klausė apie
kitą plakatą, kurio ekrane nėra: „Plauk rankas 20 sekundžių“ su piešiniu „su
muilo putomis“, tris konteinerius ir gaisro gesintuvą. Pasirinkimai dar
pavadino plakato dalis, kurių šis modelis neturi — „Užrašas po pavadinimu“,
„Plakato pavadinimas“, „Antraštėje“, „Po plakatu“. Vaikas, kuriam plakatas
akivaizdžiai priešais, ieškojo muilo putų ir gesintuvo, nerado ir darė
išvadą, kad klydo jis, nors klydo užduotis (LL-166 šeima, LL-250).

Ką tikrina (be tinklo, be naršyklės)
------------------------------------
  T1  Kiekvienos užduoties `zone` ir `miss` raktai yra tikros plakato zonos.
  T2  **Teisingas variantas yra ekrane.** Jis turi būti atpažįstamas kaip
      plakato teksto dalis (pavadinimas, zonos užrašas, zonos `text`, zonos
      `alt`, simuliacijos klausimo `label`) — arba būti bendras teiginys apie
      modelį, prasidedantis „Kad“ / „Kai“ / „Jei“. Trečio kelio nėra: jei
      atsakymo ekrane nėra, jo nėra ir vaikui.
  T3  Užduotis, kuri mini plakatą („plakate“, „plakato“, „šis plakatas“),
      negali siųsti ieškoti kitur: jos teisingas variantas privalo būti šio
      plakato tekste. Taip pagaunamas „Gaisro gesintuvo plakate…“.

Naudojimas:
    python3 scripts/probe_plakatas_uzduotys.py      # 0 — visi lūkesčiai išpildyti
"""

from __future__ import annotations

import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
MODULES = sorted(ROOT.glob("content/lt/grade-*/**/*.json"))

# Bendri teiginiai apie modelį, o ne apie ekrano dalį. Jie vertina nuostatą
# („piešinys tik puošia plakatą“), todėl atsakymo ekrane ieškoti nereikia.
GENERAL_PREFIX = ("kad ", "kai ", "jei ")

POSTER_TRIGGER = re.compile(r"\bplakat\w*", re.I)

results: list[tuple[str, bool, str]] = []


def check(name: str, ok: bool, detail: str = "") -> None:
    results.append((name, ok, detail))
    print(f"{'OK  ' if ok else 'KLAIDA'} {name} — {detail}")


def norm(text: str) -> str:
    text = str(text).lower().replace("−", "-").replace("–", "-").replace("—", "-")
    text = re.sub(r"[„“\"'‘’]", "", text)
    return re.sub(r"\s+", " ", text).strip(" .,:;!?")


def plakatas_modules() -> list[tuple[pathlib.Path, dict]]:
    out = []
    for path in MODULES:
        if path.name in ("index.json", "path.json"):
            continue
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        sim = data.get("sim") or {}
        if isinstance(sim, dict) and sim.get("component") == "plakatas-ir-informacija":
            out.append((path, data))
    return out


def screen_texts(data: dict) -> list[str]:
    """Viskas, ką plakatas rodo ar taria: pavadinimas, zonos, klausimai."""
    poster = (((data.get("sim") or {}).get("config") or {}).get("poster") or {})
    texts = [poster.get("title") or ""]
    for zone in poster.get("zones") or []:
        if not isinstance(zone, dict):
            continue
        for key in ("label", "text", "alt"):
            if zone.get(key):
                texts.append(str(zone[key]))
    for q in poster.get("questions") or []:
        if isinstance(q, dict) and q.get("label"):
            texts.append(str(q["label"]))
    return [norm(t) for t in texts if str(t).strip()]


def run(modules: list[tuple[str, dict]]) -> list[str]:
    """Grąžina problemas. Išskirta, kad neigiama kontrolė galėtų ją paleisti."""
    problems: list[str] = []
    for where, data in modules:
        poster = (((data.get("sim") or {}).get("config") or {}).get("poster") or {})
        zones = {z.get("id") for z in poster.get("zones") or [] if isinstance(z, dict)}
        screen = screen_texts(data)
        for i, task in enumerate(data.get("tasks") or [], 1):
            if not isinstance(task, dict):
                continue
            q = str(task.get("q") or "")
            options = [str(o) for o in task.get("options") or []]
            ans = task.get("answer")
            if not isinstance(ans, int) or not (0 <= ans < len(options)):
                problems.append(f"{where}: {i} užduotis be galiojančio `answer` (T2)")
                continue
            correct = norm(options[ans])

            # T2: teisingas variantas yra ekrane arba yra bendras teiginys.
            on_screen = bool(correct) and any(correct in s or s in correct for s in screen if s)
            general = correct.startswith(GENERAL_PREFIX)
            if not on_screen and not general:
                problems.append(
                    f"{where}: {i} užduoties teisingo varianto „{options[ans]}“ nėra plakate "
                    "— vaikas jo negali rasti (T2)"
                )

            # T3: „plakate“ reiškia ŠĮ plakatą, ne kitą. Bendras teiginys apie
            # modelį („Kad…“) čia netinka: jei klausimas rodo į plakatą, atsakymas
            # turi būti tame plakate, o ne nuostatos aprašymas.
            if POSTER_TRIGGER.search(q) and not on_screen:
                problems.append(
                    f"{where}: {i} užduotis mini plakatą, o teisingas variantas „{options[ans]}“ "
                    "yra ne šiame plakate (T3)"
                )
        for i, q in enumerate(poster.get("questions") or [], 1):
            if not isinstance(q, dict):
                continue
            if q.get("zone") not in zones:
                problems.append(f"{where}: sim klausimas {i} rodo į neegzistuojančią zoną {q.get('zone')!r} (T1)")
            for key in (q.get("miss") or {}):
                if key not in zones:
                    problems.append(f"{where}: sim klausimo {i} `miss` mini neegzistuojančią zoną {key!r} (T1)")
    return problems


def main() -> int:
    modules = [(p.relative_to(ROOT).as_posix(), d) for p, d in plakatas_modules()]
    check("rasta modulių su „plakatas-ir-informacija“", bool(modules),
          f"{len(modules)}: " + ", ".join(w for w, _ in modules))

    problems = run(modules)
    check("užduočių atsakymai yra tame pačiame plakate, kurį vaikas mato", not problems,
          "; ".join(problems[:4]) if problems else "0 problemų")

    if modules:
        where, data = modules[0]
        clone = json.loads(json.dumps(data))
        # Neigiama kontrolė: užduotis apie kitą plakatą, kurio ekrane nėra.
        # Būtent taip ir buvo (pasiūlymas #60736, JSON:114 ir :147).
        clone["tasks"][0]["q"] = "Gaisro gesintuvo plakate yra ir užrašas, ir piešinys. Kur ieškosi, kaip laikyti gesintuvą?"
        clone["tasks"][0]["options"] = ["Antraštėje", "Piešinyje", "Po plakatu"]
        clone["tasks"][0]["answer"] = 1
        bad = run([(where, clone)])
        check("neigiama kontrolė: užduotis apie gesintuvo plakatą — raudona",
              len(bad) >= 1, f"{len(bad)} problemų")

        # Neigiama kontrolė: pasirinkimas, pavadinantis plakato dalį, kurios nėra
        # („Užrašas po pavadinimu“ — plakate jokio pavadinimo nėra).
        clone = json.loads(json.dumps(data))
        clone["tasks"][0]["options"] = ["Piešinys su muilo putomis", "Užrašas po pavadinimu", "Plakato pavadinimas"]
        clone["tasks"][0]["answer"] = 1
        bad = run([(where, clone)])
        check("neigiama kontrolė: „Užrašas po pavadinimu“ — raudona",
              any("nėra plakate" in p for p in bad), f"{len(bad)} problemų")

        # Neigiama kontrolė: sim klausimas rodo į zoną, kurios plakatas neturi.
        clone = json.loads(json.dumps(data))
        clone["sim"]["config"]["poster"]["questions"][0]["zone"] = "uzrasas-gesintuvas"
        bad = run([(where, clone)])
        check("neigiama kontrolė: klausimas į neegzistuojančią zoną — raudona",
              any("neegzistuojančią zoną" in p for p in bad), f"{len(bad)} problemų")

    ok = all(r[1] for r in results)
    print(f"\nRezultatas: {sum(r[1] for r in results)}/{len(results)} lūkesčių išsipildė")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
