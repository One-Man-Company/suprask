#!/usr/bin/env python3
"""Zondas `check_audio.check_mixes()` — be tinklo, < 5 s (CI ciklas).

Kodėl atskiras zondas (LL-36). #64266 įrodė defektą rankiniu Chromium zondas:
režime „Kartu“ grojo **vienas** įrašas ir tas pats paaiškinimas, o ne dvibalsis
pokalbis. Bet įrodymas, kurio nepaleidžia niekas, supūva tyliai — o naršyklės
zondas (`scripts/probe_pokalbio_eile.py`) CI neturi nei playwright, nei Chrome.
Todėl duomenų pusė tikrinama čia:

  A. Sveika būsena → 0 problemų.
  B. Rakto nėra manifests → „nėra garso įrašo“.
  C. Mišinys = VIENO balso įrašas (vienos replikos) → „negirdimas balsas“.
     Būtent šis defektas nematomas trukmei: failas trumpesnis už dviejų sumą,
     tad senoji trukmės taisyklė jį praleido (matuota: koreliacijos 1,00 / 0,18).
  D. Mišinys nukirptas trumpiau už ilgiausią repliką → „viena replika nukirpta“.
  E. Deklaracijų mažiau negu pokalbio akimirkų → likusios liktų be garso.
  F. Atkūrus sveiką manifestą → vėl 0 problemų.

Zondas dirba su laikinu manifestu (repo failų nekeičia), o trukmės ir signalai
matuojami tikrais ffmpeg/ffprobe, kaip ir `check_audio.py`.

Naudojimas:
    python3 scripts/probe_pokalbio_mix.py        # 0 — visi lūkesčiai išpildyti
"""

from __future__ import annotations

import json
import pathlib
import shutil
import subprocess
import sys

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))

import check_audio as ca  # noqa: E402
import generate_audio as ga  # noqa: E402

AUDIO = ROOT / "assets" / "audio" / "lt"
MANIFEST = AUDIO / "manifest.json"

results: list[tuple[str, bool, str]] = []


def check(name: str, ok: bool, detail: str = "") -> None:
    results.append((name, ok, detail))
    print(f"{'OK  ' if ok else 'KLAIDA'} {name} — {detail}")


def duration(rel: str) -> float:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "csv=p=0", str(AUDIO / rel)], capture_output=True, text=True,
    ).stdout.strip()
    try:
        return float(out)
    except ValueError:
        return 0.0


def main() -> int:
    if not shutil.which("ffprobe") or not shutil.which("ffmpeg"):
        print("PRALEISTA: nėra ffmpeg/ffprobe — garso turinys neišmatuojamas "
              "(pasakoma žodžiu, ne nutylima — LL-37)")
        return 0

    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    decls = ga.mix_declarations()
    check("modulis deklaruoja dvibalses poras", bool(decls), f"{len(decls)} poros")
    if not decls:
        return 1
    item = decls[0]
    key = item["key"]

    # A. Sveika būsena.
    problems = ca.check_mixes(manifest)
    check("A sveikas manifestas → 0 problemų", problems == [], f"{problems}")

    mix_d = duration(manifest[key]["n"])
    part_d = [duration(manifest[p]["n"]) for p in item["parts"]]
    summed = sum(part_d)
    check("A mišinys trumpesnis už dalių sumą (du balsai vienu metu)",
          bool(summed) and mix_d < summed * 0.75,
          f"mišinys {mix_d:.2f} s, suma {summed:.2f} s, "
          f"santykis {mix_d / summed:.2f}")

    # B. Rakto nėra.
    broken = {k: v for k, v in manifest.items() if k != key}
    problems = ca.check_mixes(broken)
    check("B trūkstamas raktas → „nėra garso įrašo“",
          any("nėra garso įrašo" in p for p in problems), f"{problems[:1]}")

    # C. Vieno balso įrašas kaip mišinys — #64266 defektas.
    fake = json.loads(json.dumps(manifest))
    fake[key]["n"] = manifest[item["parts"][0]]["n"]
    problems = ca.check_mixes(fake)
    check("C vieno balso įrašas kaip mišinys → „negirdimas balsas“",
          any("negirdimas balsas" in p for p in problems), f"{problems[:1]}")

    # D. Nukirptas mišinys.
    shortest = min((manifest[p]["n"] for p in item["parts"]), key=duration)
    short = json.loads(json.dumps(manifest))
    short[key]["n"] = shortest
    problems = ca.check_mixes(short)
    check("D nukirptas mišinys → „viena replika nukirpta“ arba „negirdimas balsas“",
          any(("nukirpta" in p or "negirdimas balsas" in p) for p in problems),
          f"{problems[:1]}")

    # E. Per mažai deklaracijų — viena akimirka liktų be garso.
    module = ROOT / "content/lt/grade-01/lietuviu-kalba/16-pokalbio-eile.json"
    src = json.loads(module.read_text(encoding="utf-8"))
    pairs = len(src["sim"]["config"]["word"]["a"])
    check("E deklaracijų ne mažiau negu pokalbio akimirkų",
          len(decls) >= pairs, f"{len(decls)} poros, {pairs} akimirkos")

    # F. Atkūrimas.
    problems = ca.check_mixes(json.loads(MANIFEST.read_text(encoding="utf-8")))
    check("F manifestas po zondo nepakitęs → 0 problemų", problems == [], f"{problems}")

    ok = all(r[1] for r in results)
    print(f"\nRezultatas: {sum(r[1] for r in results)}/{len(results)} lūkesčių išsipildė")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
