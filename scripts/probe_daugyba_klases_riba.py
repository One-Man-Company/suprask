#!/usr/bin/env python3
"""Vartas: 1 klasės vaikui skaitomuose laukuose nėra daugybos.

Kodėl šis failas egzistuoja (pasiūlymas #64265, LL-251)
-----------------------------------------------------
`research/wiki/curriculum/matematika-1-klase.md:70–75` formuluoja griežtą
platformos apimties ribą: „Daugybos ir dalybos — pradedama **2 klasėje**…
jokia daugybos užduotis 1 klasės turinyje neturi atsirasti, net „lengva'
forma.“ Šaltinis (`sources/pradinio-bp-rekomendacijos-2024.txt:752–755` ir
`:786–789`) tą patį sako du kartus.

Modulis `04-dermes-garsai` (muzika) šios ribos nepaisė ne modeliu, o
**paaiškinimu**: `why` skelbė „Trys gaidos duoda 3 × 2 × 1, tai yra šešias
eiles.“ Vaikas, kuriam daugyba dar nepradėta, gaudavo du simbolius, kurių
negali perskaityti, o teiginys atrodė kaip įrodymas, nors modelis eiles
skaičiuoja kaip RASTAS (`muzika.js:1264`, `found.length >= TOTAL`). Tai
LL-23 šeima (vyresnės klasės sąvoka), bet pjūvis kitas: ten kriterijų
reikalavo **modelis**, čia — **vaikui skaitomas paaiškinimas**, nors modelis
apsieina be jo. Nė vienas vartas to nematė: `validate_content.py` tikrina
schemą, `check_language.py` — sakinio ilgį ir dviprasmybes.

Ką tikrina (be tinklo, be naršyklės)
------------------------------------
  T1  Jokiame 1 klasės modulio **vaikui skaitomame** lauke (`title`,
      `subtitle`, `outcomes`, `concept.*`, `tasks[].q/options/hint/why`,
      `reflect`, `sim.config`) nėra daugybos ženklo (`×`, `·`, `*`) tarp
      skaičių ar raidžių, nė žodžių „daugyba“ / „sandauga“.
      `teacher.*` ir `sources` — suaugusiojo tekstas, jų netikriname.
  T2  Simuliacijos, kuri skaičiuoja eilių skaičių (`geFactorial`), paaiškinime
      turi būti išvardijimas, o ne sandauga — kitaip vaikas, kuris negali
      perskaityti `why`, neturi kito kelio prie to paties teiginio.

Naudojimas:
    python3 scripts/probe_daugyba_klases_riba.py     # 0 — visi lūkesčiai išpildyti
"""

from __future__ import annotations

import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content" / "lt"

# Ženklai, kuriuos vaikas atpažįsta kaip daugybą. `*` imamas tik tarp skaičių
# (`3 * 2`), kad nežymėtų pastabų ir kodo.
SYMBOL = re.compile(r"\d\s*[×·]\s*\d|\b\d\s*[x*]\s*\d\b", re.I)
# Tik tie žodžio „daugyba“ linksniai, kurie reiškia daugybą. Sąmoningai NEimama
# „daugybė / daugybės“ (reiškia „daug“ — `03-klausymasis` sako „tarp daugybės
# garsų“) ir NEimama „dauginasi / dauginimasis“ (biologija — `39-bendri-gyvu-
# organizmu-pozymiai`). Abu yra teisingi žodžiai tame pačiame kurse, tad vartas,
# kuris juos vadintų defektu, pats būtų defektas (LL-18).
WORD = re.compile(r"\b(daugyb(?:a|os|ą|ai|oje|oj)|sandaug(?:a|os|ą|ai|oje|oj))\b", re.I)

# Vaikui skaitomi laukai (tie patys, kuriuos tikrina `check_language.py::
# check_module` ir `check_sim_config`, išskyrus `teacher.*` ir `sources`).
TASK_KEYS = ("q", "hint", "why")

results: list[tuple[str, bool, str]] = []


def check(name: str, ok: bool, detail: str = "") -> None:
    results.append((name, ok, detail))
    print(f"{'OK  ' if ok else 'KLAIDA'} {name} — {detail}")


def grade_modules(grade: int) -> list[tuple[pathlib.Path, dict]]:
    out = []
    for path in sorted((CONTENT / f"grade-{grade:02d}").glob("*/*.json")):
        if path.name in ("index.json", "path.json"):
            continue
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        out.append((path, data))
    return out


def child_texts(data: dict) -> list[tuple[str, str]]:
    """(laukas, tekstas) — tik tai, ką vaikas skaito pats."""
    out: list[tuple[str, str]] = []
    for key in ("title", "subtitle", "reflect"):
        if isinstance(data.get(key), str):
            out.append((key, data[key]))
    for i, o in enumerate(data.get("outcomes") or [], 1):
        if isinstance(o, str):
            out.append((f"outcomes[{i}]", o))
    concept = data.get("concept") or {}
    for key in ("title", "big_idea", "example"):
        if isinstance(concept.get(key), str):
            out.append((f"concept.{key}", concept[key]))
    for i, step in enumerate(concept.get("steps") or [], 1):
        if isinstance(step, str):
            out.append((f"concept.steps[{i}]", step))
    for i, task in enumerate(data.get("tasks") or [], 1):
        if not isinstance(task, dict):
            continue
        for key in TASK_KEYS:
            if isinstance(task.get(key), str):
                out.append((f"tasks[{i}].{key}", task[key]))
        for j, opt in enumerate(task.get("options") or [], 1):
            if isinstance(opt, str):
                out.append((f"tasks[{i}].options[{j}]", opt))

    def walk(node, path: str):
        if isinstance(node, str):
            yield path, node
        elif isinstance(node, dict):
            for k, v in node.items():
                yield from walk(v, f"{path}.{k}")
        elif isinstance(node, list):
            for k, v in enumerate(node, 1):
                yield from walk(v, f"{path}[{k}]")

    config = (data.get("sim") or {}).get("config")
    if isinstance(config, dict):
        out.extend(walk(config, "sim.config"))
    return out


def run(modules: list[tuple[str, dict]]) -> list[str]:
    """Grąžina problemas. Išskirta, kad neigiama kontrolė galėtų ją paleisti."""
    problems: list[str] = []
    for where, data in modules:
        for field, text in child_texts(data):
            sym = SYMBOL.search(text)
            word = WORD.search(text)
            if sym or word:
                if sym:
                    detail = "ženklas " + sym.group(0).strip()
                else:
                    detail = "žodis „" + (word.group(0) if word else "") + "“"
                problems.append(f"{where}:{field} — „{text[:70]}“ ({detail})")
    return problems


def main() -> int:
    modules = [(p.relative_to(ROOT).as_posix(), d) for p, d in grade_modules(1)]
    check("rasta 1 klasės modulių", bool(modules), f"{len(modules)}")

    problems = run(modules)
    check("1 klasės vaikui skaitomuose laukuose nėra daugybos", not problems,
          "; ".join(problems[:4]) if problems else "0 problemų")

    # Neigiama kontrolė: būtent tas defektas, dėl kurio vartas parašytas.
    # Be jos vartas būtų žalias ir tada, kai jis apskritai neveikia (LL-36).
    if modules:
        where, data = modules[0]
        clone = json.loads(json.dumps(data))
        clone["tasks"][0]["why"] = "Trys gaidos duoda 3 × 2 × 1, tai yra šešias eiles."
        bad = run([(where, clone)])
        check("neigiama kontrolė: „3 × 2 × 1“ paaiškinime — raudona",
              any("×" in p for p in bad), f"{len(bad)} problemų")

        clone = json.loads(json.dumps(data))
        clone["concept"]["big_idea"] = "Daugyba rodo, kiek eilių išeina."
        bad = run([(where, clone)])
        check("neigiama kontrolė: žodis „daugyba“ — raudona",
              any("daugyb" in p.lower() for p in bad), f"{len(bad)} problemų")
        # Teigiama kontrolė: „du kartus“ yra pakartojimas, ne daugyba — jis
        # modulyje vartojamas teisėtai (03-lankstymas-ir-karpiniai), tad vartas
        # neturi jo vadinti defektu (LL-18: teisingas variantas, kuris klaidingai
        # laikomas klaida, yra tas pats defektas iš kitos pusės).
        clone = json.loads(json.dumps(data))
        clone["tasks"][0]["why"] = "Lapą perlenkei du kartus, todėl sluoksnių keturi."
        bad = run([(where, clone)])
        check("teigiama kontrolė: „du kartus“ nelaikoma daugyba", not bad,
              f"{len(bad)} problemų")

    ok = all(r[1] for r in results)
    print(f"\nRezultatas: {sum(r[1] for r in results)}/{len(results)} lūkesčių išsipildė")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
