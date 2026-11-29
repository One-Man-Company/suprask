#!/usr/bin/env python3
"""Zondas: ar `check_language.has_question_signal()` mato klausimą, o ne vieną
baltąjį sąrašą žodžių (pasiūlymas #52082).

Būsena iki šio zondo: vartas ieškojo `kiek|kur|kaip|kodėl|kuo|kada|kas|ar` ir
liepiamųjų formų. Todėl:
  - natūralus pirmoko klausimas „Ką darysi toliau?“ buvo **raudonas** (nors
    klausiamasis žodis yra pirmas), o kūrėjas jį perrašė į prastesnį
    „Kaip darysi toliau?“ — kad vartai būtų žali;
  - tas pats „Ko trūksta piešinyje?“ / „Kam reikia vandens?“ / „Kokia spalva?“;
  - o sakinys, kuriame „ką“ yra šalutinio sakinio dalis („Žinau, ką jis daro.“),
    lieka žalias, nors tai teiginys, ne užduotis.
Tai LL-40 atvirkštinė pusė: vartas matuoja savo kodą, o ne tai, ką vaikas skaito.

Kiekvienas lūkesnis turi neigiamą kontrolę; be tinklo, < 0,1 s.
"""
from __future__ import annotations

import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import check_language as cl  # noqa: E402

results: list[tuple[str, bool, str]] = []


def check(name: str, ok: bool, detail: str = "") -> None:
    results.append((name, ok, detail))
    print(f"{'OK  ' if ok else 'KLAIDA'} {name}" + (f" — {detail}" if detail else ""))


# Senasis vartas — tik tam, kad būtų matuojamas defektas, o ne įsivaizduojamas
# (neigiama kontrolė A grupei).
OLD = re.compile(
    r"\b(kiek\w*|kur\w*|kaip\w*|kodėl|kuo|kada|į\s+ką|apie\s+ką|"
    r"už\s+ką|su\s+kuo|iš\s+kur|įdėk|pasakyk|parodyk|suskaičiuok|"
    r"pridėk|atnešk|sudėliok|sugrupuok|pavadink|parašyk|pažymėk|surask|"
    r"priskirk|palygink|apskaičiuok|paskaičiuok|pasirink|nuspalvink|apibrauk|kas|ar)\b",
    re.I,
)

# A — natūralūs klausimai, kuriuos senasis vartas atmetė. Turi būti tylu.
NATURAL = [
    "Ką darysi toliau?",
    "Ką jis pasako apie rasą?",
    "Ko trūksta piešinyje?",
    "Kam reikia vandens?",
    "Kokia spalva?",
    "Kokį skaičių girdi?",
    "Kokie daiktai telpa į dėžę?",
    "Kurią kortelę rinksies?",
    "Kuris paveikslėlis rodo rytą?",
    "Kelintas tai paveikslėlis?",
    "Su kuo draugauja Lapė?",
    "Dėl ko lapas nukrenta?",
    "Iš ko padaryta kėdė?",
    "Kiek obuolių?",
    "Ar tai vaisius?",
    "Kur gyvena voverė?",
]
for q in NATURAL:
    check(f"A klausiamasis praleistas: {q!r}", cl.has_question_signal(q),
          "" if cl.has_question_signal(q) else "vartas nematytų klausimo")

check("A1 senasis vartas BENT VIENĄ natūralų klausimą atmetė (defektas realus)",
      any(not OLD.search(q) for q in NATURAL),
      f"senasis atmetė {sum(1 for q in NATURAL if not OLD.search(q))} iš {len(NATURAL)}")

# B — liepiamosios formos (ne klausimai, bet užduotis). Turi būti tylu.
ACTION = [
    "Pasakyk, ką girdi.",
    "Ieva pradeda pokalbį. Pasakyk, ką tuo metu daro Matas.",
    "Jau radai užrašą 10 + 8 = 18. Pasirink, ką daryti toliau.",
    "Sudėliok kiaušinius į dėžę.",
]
for q in ACTION:
    check(f"B veiksmas praleistas: {q!r}", cl.has_question_signal(q))

# C — neigiama kontrolė: teiginys be klausiamojo turi būti PAGAUTAS.
STATEMENTS = [
    "Tai yra piešinys.",
    "Žinau, ką jis daro.",
    "Obuolys raudonas.",
    "Lapė bėga per mišką.",
]
for q in STATEMENTS:
    check(f"C teiginys pagautas: {q!r}", not cl.has_question_signal(q))

# D — integracija: `check_module()` turi rašyti `warn` už teiginį ir tylėti už
# natūralaus klausimo. Be šios dalies zondas matuotų pagalbinę funkciją, o ne
# vartą, kurį paleidžia CI.
BASE = {
    "id": "01-zondas", "grade": 1, "strand": "x", "title": "Zondas",
    "subtitle": "Viena eilutė", "minutes": 9,
    "outcomes": ["Skiriu a ir b."],
    "concept": {"title": "Sąvoka", "big_idea": "Viena mintis.", "steps": ["Pirmas.", "Antras."]},
    "tasks": [{"q": "", "options": ["a", "b", "c"], "answer": 1, "hint": "h", "why": "w"}],
    "reflect": "Klausimas?",
    "teacher": {"goal": "g", "prompt": "p", "offline": "o", "misconceptions": ["m"]},
    "sources": ["s"], "svietimas1": ["1"],
}


def issues_for(q: str) -> list[dict]:
    import copy
    import json
    import tempfile
    data = copy.deepcopy(BASE)
    data["tasks"][0]["q"] = q
    tmp = pathlib.Path(tempfile.mkdtemp(prefix="zondas_k_")) / "m.json"
    tmp.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    saved_root = cl.ROOT
    try:
        # `check_module()` atseka failo kelią nuo `ROOT`; zondo failas yra
        # laikiname kataloge, todėl rėmas perjungiamas (ne failas repo viduje).
        cl.ROOT = tmp.parent
        out: list[dict] = []
        cl.check_module(tmp, out)
    finally:
        cl.ROOT = saved_root
        tmp.unlink()
        tmp.parent.rmdir()
    return [i for i in out if i.get("issue") == "neaiškus klausimas"]


check("D1 natūralus klausimas „Ką darysi toliau?“ — 0 įspėjimų",
      not issues_for("Ką darysi toliau?"))
check("D2 teiginys „Tai yra piešinys.“ — 1 įspėjimas",
      len(issues_for("Tai yra piešinys.")) == 1,
      f"{len(issues_for('Tai yra piešinys.'))} įspėjimų")

failed = [n for n, ok, _ in results if not ok]
print()
print(f"{len(results) - len(failed)}/{len(results)} lūkesnių išsipildė"
      + (f"; nepraėjo: {', '.join(failed)}" if failed else ""))
raise SystemExit(0 if not failed else 1)
