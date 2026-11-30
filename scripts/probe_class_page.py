#!/usr/bin/env python3
"""Zondas klasės puslapio maršruto logikai — pakartojamas, be tinklo, < 1 s.

Kodėl šis failas egzistuoja (LL-36, LL-182). #659 pridėjo į
`check_navigation.py` penktą žingsnį: `#/klase/1` eilučių ID tvarkos,
žingsnių numerių ir „Pradėk nuo čia“ kortelės patikrą. Tas žingsnis atidaro
TIKRĄ naršyklę (CI neturi nei playwright, nei Chrome), todėl CI jį paleisti
gali tik per gryną logiką — `class_page_check()`.

Bet gryna logika be neigiamų kontrolių gali grąžinti `problems: []` visada ir
visi bėgimai būtų žali. Todėl CI paleidžiamas būtent `--self-test`, kuriame
kiekvienas lūkestis turi atskirą defektą (įterpimas į vidurį, perstatymas,
dublikatas, trūkstamas ID, neteisingas vardiklis, nėra kortelės, kortelė
už maršruto), ir kiekvienas privalo kirsti.

Nuo #667 tas pats `--self-test` tikrina ir **krypčių puslapius**
(`#/klase/1/<kryptis>`, `strand_page_check()`): ten galioja kita taisyklė —
numeris yra viso kelio vieta, ne krypties eilė, o vardiklis yra visas kelias,
ne krypties modulių skaičius. Neigiamos kontrolės S2–S6 būtent tai ir kerta
(numeris 1,2,3 vietoj 1,3,5; vardiklis 3 vietoj 5; svetimas modulis;
atvirkščia tvarka; numerio nėra), o T14 paleidžia taisyklę visoms 9 repo
kryptims su tikru `path.json`.

Naudojimas:
    python3 scripts/probe_class_page.py      # 0 — visi lūkesčiai išsipildė
"""

from __future__ import annotations

import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import check_navigation as nav  # noqa: E402


def main() -> int:
    rc = nav.self_test()
    # Sąlyga, be kurios zondas būtų tuščias: tikrame repo maršrute turi būti
    # bent vienas žingsnis, kitaip T8 „0 problemų“ būtų žalias dėl tuščio
    # sąrašo, o ne dėl teisingos tvarkos (LL-37).
    if not nav.path_sequence():
        print("NE  tikrame path.json nėra nė vieno ID — nėra ko tikrinti")
        return 1
    print(f"Klasės puslapio maršrutas: {len(nav.path_sequence())} ID, "
          f"logika {'OK' if rc == 0 else 'RAUDONA'}")
    return rc


if __name__ == "__main__":
    raise SystemExit(main())
