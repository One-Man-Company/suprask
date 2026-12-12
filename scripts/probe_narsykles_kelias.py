#!/usr/bin/env python3
"""Zondas: ar kiekvienas naršyklės zondas NARŠYKLĖS KELIĄ tikrina, o ne krinta.

Kodėl šis failas egzistuoja (pasiūlymas #95557, LL-303 taisyklė 1)
------------------------------------------------------------------
Zondai, kuriems reikia naršyklės, kelią ima `CHROME_BIN` arba
`~/.local/bin/google-chrome`, ir iki šiol trys iš jų tą kelią perdavė
`chromium.launch(executable_path=…)` net nepatikrinę, ar jis yra:

  · `probe_ll299_flex_etikete.py`
  · `probe_svarstykles_elgsena.py`
  · `probe_plakatas_uzduotys_ekranas.py`
  (o `probe_view_walk.py` turėjo kietą autoriaus mašinos kelią — LL-304)

Kai to kelio nėra, playwright meta
`BrowserType.launch: … executable doesn't exist at …`, t. y. zondas
pranešamas kaip KRITĘS (rc 1). CI tai atrodo kaip svetainės gedimas, o ne
nematuota būsena, ir vienas toks „kritimas“ sustabdo visą vartų grandinę
(LL-303). Kiti tos pačios šeimos zondai, pvz. `probe_blizgi_medziaga.py`,
elgiasi teisingai: `if not pathlib.Path(chrome).exists(): return skip(…)`.

Ką zondas tikrina
-----------------
  A1  kiekviename `scripts/probe_*.py`, kuris kviečia `chromium.launch`,
      `executable_path` nėra kietas teksto literalas (LL-304);
  A2  jei `executable_path` perduodamas, modulyje yra `exists()` patikra,
      kuri įvardija TĄ PATĮ kintamąjį ir yra PRIEŠ `launch()` eilutę;
  A3  modulis leidžia kelią pakeisti per `CHROME_BIN` (be to CI negali
      nurodyti savo naršyklės);
  A4  sąrašas netuščias (≥ 20 failų) — kitaip tyliai „praeitų“ nieko
      nematęs (LL-37);
  N1  neigiama kontrolė: kietas literalas be patikros → randamas defektas;
  N2  neigiama kontrolė: `exists()` patikra PO `launch()` → randamas defektas;
  N3  neigiama kontrolė: `executable_path` be `CHROME_BIN` → randamas defektas;
  N4  teigiama kontrolė: taisyklingas šaltinis → 0 defektų (be jos N1–N3
      rodytų tik tai, kad funkcija visada ką nors randa, LL-28).

Be tinklo, be naršyklės, < 1 s. CI ciklas `for f in scripts/probe_*.py`
jį paleidžia automatiškai.
"""
from __future__ import annotations

import ast
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
MIN_FAILAI = 20

failures: list[str] = []
ok = 0


def check(name: str, passed: bool, detail: str = "") -> None:
    global ok
    if passed:
        ok += 1
        print(f"OK   {name}" + (f" — {detail}" if detail else ""))
    else:
        failures.append(name)
        print(f"KLAIDA {name}" + (f" — {detail}" if detail else ""))


def launch_calls(tree: ast.AST) -> list[ast.Call]:
    """`chromium.launch(...)` kvietimai (bet kokia grandinė iki `.launch`)."""
    found = []
    for node in ast.walk(tree):
        if not isinstance(node, ast.Call) or not isinstance(node.func, ast.Attribute):
            continue
        if node.func.attr != "launch":
            continue
        if "chromium" in ast.unparse(node.func.value):
            found.append(node)
    return found


def _guard_names(node: ast.AST) -> set[str]:
    """`if not pathlib.Path(chrome).exists()` → {'pathlib.Path(chrome)'}."""
    guards = set()
    for sub in ast.walk(node):
        if (isinstance(sub, ast.Call) and isinstance(sub.func, ast.Attribute)
                and sub.func.attr == "exists"):
            guards.add(ast.unparse(sub.func.value))
    return guards


def audit_source(source: str) -> list[str]:
    """Grąžina defektų sąrašą (tuščias = šaltinis tvarkingas)."""
    problems: list[str] = []
    try:
        tree = ast.parse(source)
    except SyntaxError as exc:
        return [f"šaltinis nesuprastas: {exc}"]
    calls = launch_calls(tree)
    if not calls:
        return problems
    guards: list[tuple[int, str]] = []
    for node in ast.walk(tree):
        if isinstance(node, ast.If):
            for guard in _guard_names(node.test):
                guards.append((node.lineno, guard))
    # `launch()` funkcijos viduje vykdomas tada, kai funkcija iškviečiama, o
    # ne ten, kur parašytas: `probe_zyma_be_korteles.py` tikrina kelią prieš
    # iškvietimą (eilutė 431), o pats `launch()` yra pagalbinėje funkcijoje
    # (eilutė 350). Todėl eilutės tvarka reikalinga tik modulio lygmenyje
    # (LL-35: sąrašas matuojamas kaip tekstas, o ne kaip elgsena).
    funkciju_ribos = [
        (node.lineno, node.end_lineno or node.lineno)
        for node in ast.walk(tree)
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef))
    ]

    def funkcijos_viduje(linija: int) -> bool:
        return any(pradzia <= linija <= pabaiga for pradzia, pabaiga in funkciju_ribos)

    for call in calls:
        kw = next((k for k in call.keywords if k.arg == "executable_path"), None)
        if kw is None:
            continue  # playwright komplektinė naršyklė — kelio problema negalima
        if isinstance(kw.value, ast.Constant) and isinstance(kw.value.value, str):
            problems.append(f"kietas kelias `{kw.value.value}` (LL-304)")
            continue
        expr = ast.unparse(kw.value)
        names = {n.id for n in ast.walk(kw.value) if isinstance(n, ast.Name)}
        if funkcijos_viduje(call.lineno):
            pries = [g for _, g in guards]
        else:
            pries = [g for linija, g in guards if linija < call.lineno]
        if not any(expr in g or (names and any(n in g for n in names)) for g in pries):
            problems.append(f"`executable_path={expr}` be `exists()` patikros prieš launch")
        if "CHROME_BIN" not in source:
            problems.append("kelias neperimamas iš CHROME_BIN")
    return problems


def main() -> int:
    files = sorted(ROOT.glob("scripts/probe_*.py"))
    scanned = 0
    for path in files:
        if path.name == pathlib.Path(__file__).name:
            continue
        source = path.read_text(encoding="utf-8")
        try:
            tree = ast.parse(source)
        except SyntaxError as exc:
            check(f"{path.name}: perskaitomas", False, str(exc))
            continue
        if not launch_calls(tree):
            continue
        scanned += 1
        problems = audit_source(source)
        check(f"{path.name}: naršyklės kelias tikrinamas", not problems,
              "; ".join(problems) if problems else f"{len(launch_calls(tree))} launch")

    check("A4 sąrašas netuščias (nenuskaityta tyliai)", scanned >= MIN_FAILAI,
          f"nuskaityta {scanned} naršyklės zondų (riba ≥ {MIN_FAILAI})")

    # N1: kietas literalas be patikros.
    n1 = audit_source(
        "from playwright.sync_api import sync_playwright\n"
        "with sync_playwright() as p:\n"
        "    p.chromium.launch(executable_path='/home/kitas/.local/bin/google-chrome')\n")
    check("N1 kietas literalas be `exists()` randamas", any("kietas" in p for p in n1),
          f"defektai {n1}")

    # N2: patikra PO launch, ne prieš.
    n2 = audit_source(
        "import pathlib, os\n"
        "chrome = os.environ.get('CHROME_BIN') or '/x/bin/google-chrome'\n"
        "p.chromium.launch(executable_path=chrome)\n"
        "if not pathlib.Path(chrome).exists():\n"
        "    pass\n")
    check("N2 patikra PO `launch()` skaitoma kaip defektas", bool(n2), f"defektai {n2}")

    # N3: kelias perduodamas, bet CHROME_BIN nenaudojamas.
    n3 = audit_source(
        "import pathlib\n"
        "chrome = str(pathlib.Path.home() / '.local/bin/google-chrome')\n"
        "if not pathlib.Path(chrome).exists():\n"
        "    pass\n"
        "p.chromium.launch(executable_path=chrome)\n")
    check("N3 kelias be `CHROME_BIN` randamas", any("CHROME_BIN" in p for p in n3),
          f"defektai {n3}")

    # N4: teigiama kontrolė — taisyklingas šaltinis neturi būti kaltinamas.
    n4 = audit_source(
        "import os, pathlib\n"
        "chrome = os.environ.get('CHROME_BIN') or str(pathlib.Path.home() / '.local/bin/google-chrome')\n"
        "if not pathlib.Path(chrome).exists():\n"
        "    return 0\n"
        "p.chromium.launch(executable_path=chrome, args=['--no-sandbox'])\n")
    check("N4 taisyklingas šaltinis → 0 defektų", n4 == [], f"defektai {n4}")

    # N5: `launch()` pagalbinėje funkcijoje, o patikra prieš iškvietimą —
    # toks šaltinis (kaip `probe_zyma_be_korteles.py`) turi likti švarus.
    n5 = audit_source(
        "import os, pathlib\n"
        "def collect(pw, chrome):\n"
        "    return pw.chromium.launch(executable_path=chrome)\n"
        "chrome = os.environ.get('CHROME_BIN')\n"
        "if not pathlib.Path(chrome).exists():\n"
        "    return 0\n"
        "collect(None, chrome)\n")
    check("N5 patikra prieš pagalbinės funkcijos iškvietimą → 0 defektų",
          n5 == [], f"defektai {n5}")

    print(f"\n{ok}/{ok + len(failures)} lūkesčių išsipildė")
    return 0 if not failures else 1


if __name__ == "__main__":
    sys.exit(main())
