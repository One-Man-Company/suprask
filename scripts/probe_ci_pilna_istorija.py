#!/usr/bin/env python3
"""Zondas: ar CI klonas lieka PILNAS, t. y. ar istoriniai zondai ten matuojami.

Kodėl šis failas egzistuoja
---------------------------
`scripts/probe_task_identity.py` D1 ir `scripts/probe_provider_quota.py`
neigiama kontrolė lygina DABARTĮ su ISTORINE revizija (`git show <rev>:…`).
`actions/checkout@v4` be `fetch-depth` atsisiunčia vieną commit'ą, todėl abu
zondai seklioje kopijoje sąžiningai atsako `PRALEISTA` ir grąžina 0 (LL-303
taisyklė 1). Taip CI lieka ŽALIAS, nors istorinis sluoksnis neišmatuotas, o
žurnale tėra `::notice::` eilutė — matomumas be varto (LL-310, LL-37).

Matuota 2026-12-13 švariame klone (tas pats repo, tas pats HEAD):
  · `git clone --depth 1` → `.git` 187 MB, `probe_task_identity` `14/14
    (+1 praleista)`, D1 `PRALEISTA … revizijos e2d18f5 nėra`;
  · `git clone` (pilnas) → `.git` 215 MB, `probe_task_identity` `15/15`,
    D1 `OK … kind=changed, moved=2`; tame pačiame zondų rinkinyje nematuotų
    36 → 35, krito 0 — vienintelis pokytis yra D1.
Kaina (+28 MB, ~1 s) mažesnė už vieną `playwright install chromium` žingsnį,
todėl sprendimas: checkout ima pilną istoriją (`with: fetch-depth: 0`).

Ką zondas tikrina
-----------------
  K1  `.github/workflows/validate.yml` turi `actions/checkout` žingsnį —
      be jo šis zondas neturi ko matuoti ir turi tai pasakyti, o ne tylėti;
  K2  kiekvienas checkout žingsnis turi `fetch-depth: 0` — vienintelė sąlyga,
      dėl kurios D1 ir `probe_provider_quota` neigiama kontrolė CI matuojami;
  K3  neigiama kontrolė: tas pats skaitytuvas tekste be `fetch-depth`
      grąžina `None` — be šios kontrolės K2 galėjo praeiti ir tada, kai
      skaitytuvas neranda nieko (LL-28, LL-37);
  K4  neigiama kontrolė: `fetch-depth: 1` (ir `'1'` kabutėse) atpažįstamas
      kaip NE pilna istorija — kitaip bet kokia reikšmė atrodytų tinkama
      (LL-38: vartas, nuslinkęs nuo standarto).

Naudojimas:
    python3 scripts/probe_ci_pilna_istorija.py    # 0 — visi lūkesčiai išsipildė
    (be tinklo, be git, < 0,1 s; įsijungia į CI ciklą `for f in scripts/probe_*.py`)
"""
from __future__ import annotations

import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
WORKFLOW = ROOT / ".github" / "workflows" / "validate.yml"

# Žingsnio pradžia 6 įtraukos lygyje (kaip `jobs.<job>.steps`), o `fetch-depth`
# gali būti su kabutėmis ar be jų — YAML abi formas laiko tekstu.
STEP_START = re.compile(r"^      - ")
CHECKOUT = re.compile(r"^      - uses: actions/checkout@(\S+)\s*$")
FETCH_DEPTH = re.compile(r"""^\s+fetch-depth:\s*(['"]?)(\d+)\1\s*$""")

results: list[tuple[str, bool, str]] = []


def check(name: str, ok: bool, detail: str = "") -> None:
    results.append((name, ok, detail))
    print(f"{'OK    ' if ok else 'KLAIDA'} {name}" + (f" — {detail}" if detail else ""))


def checkout_steps(text: str) -> list[dict]:
    """Visi `actions/checkout` žingsniai: versija, `fetch-depth` ir eilutė.

    Blokas baigiasi ties kita 6 įtraukos žingsnio eilute, todėl `run:` scenarijus,
    kuriame minimas `fetch-depth`, į šią patikrą nepatenka.
    """
    lines = text.splitlines()
    starts = [i for i, line in enumerate(lines) if STEP_START.match(line)]
    found: list[dict] = []
    for pos, start in enumerate(starts):
        m = CHECKOUT.match(lines[start])
        if not m:
            continue
        end = starts[pos + 1] if pos + 1 < len(starts) else len(lines)
        depth = None
        for line in lines[start:end]:
            d = FETCH_DEPTH.match(line)
            if d:
                depth = int(d.group(2))
                break
        found.append({"version": m.group(1), "fetch_depth": depth,
                      "line": start + 1})
    return found


def main() -> int:
    text = WORKFLOW.read_text(encoding="utf-8")
    steps = checkout_steps(text)

    # ------------------------------------------------------------------ K1
    check("K1 validate.yml turi `actions/checkout` žingsnį", bool(steps),
          f"{len(steps)} žingsnis (-iai)" if steps else "nerastas — nėra ko matuoti")

    # ------------------------------------------------------------------ K2
    pilni = [s for s in steps if s["fetch_depth"] == 0]
    check("K2 checkout ima pilną git istoriją (`fetch-depth: 0`)",
          bool(steps) and len(pilni) == len(steps),
          ", ".join(f"checkout@{s['version']} fetch-depth={s['fetch_depth']} "
                    f"(eilutė {s['line']})" for s in steps))

    # ------------------------------------------------------------------ K3
    be_gylio = "steps:\n      - uses: actions/checkout@v4\n\n      - run: echo\n"
    r3 = checkout_steps(be_gylio)
    check("K3 neigiama kontrolė: be `fetch-depth` → nerasta (None)",
          len(r3) == 1 and r3[0]["fetch_depth"] is None,
          f"fetch_depth={r3[0]['fetch_depth'] if r3 else 'žingsnis nerastas'}")

    # ------------------------------------------------------------------ K4
    for reiksme, laukta in (("1", 1), ("'1'", 1)):
        tekstas = ("steps:\n      - uses: actions/checkout@v4\n        with:\n"
                   f"          fetch-depth: {reiksme}\n")
        r4 = checkout_steps(tekstas)
        gauta = r4[0]["fetch_depth"] if r4 else None
        check(f"K4 neigiama kontrolė: `fetch-depth: {reiksme}` ≠ 0",
              gauta == laukta and gauta != 0, f"perskaityta {gauta}")

    failed = [n for n, ok, _ in results if not ok]
    print(f"\n{len(results) - len(failed)}/{len(results)}")
    if failed:
        print("Taisymas: `.github/workflows/validate.yml` → checkout žingsnyje "
              "`with: fetch-depth: 0`. Be jo istoriniai zondai CI atsako "
              "`PRALEISTA` ir tai lieka tik `::notice::` eilutė.")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
