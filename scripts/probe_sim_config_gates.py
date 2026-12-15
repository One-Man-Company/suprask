#!/usr/bin/env python3
"""Zondas #29003 ir #24447: ar validate_content mato skiemenų invariantą ir
„zone/miss“ dangą, o sveikas config praeina be klaidų.

Be tinklo, < 0,1 s; įsijungia į CI `probe_*.py` ciklą.

#29003: `sim.config.words[].syllables` reikšmė gali būti bet kokia. Gyvumo
patikra tikrina tik rakto panaudojimą, garso vartai — ar įrašas yra, o ar
„mo“ + „kyk“ + „la“ duoda „mokykla“, netikrino niekas (LL-108, LL-123).

#24447: `sim.config.poster.questions[].miss` gali neaprašyti dalies zonų, o
kode esantis atsarginis bendras sakinys neleido klaidai tapti matoma
(LL-117). Kiekvienas lūkesnis turi ir neigiamą kontrolę: defektas privalo
būti pagautas, švarus įrašas — ne.
"""
from __future__ import annotations

import copy
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import validate_content as vc  # noqa: E402

fails: list[str] = []
runs = 0


def check(name: str, ok: bool, detail: str = "") -> None:
    global runs
    runs += 1
    print(("✔" if ok else "✗"), name, ("— " + detail if detail else ""))
    if not ok:
        fails.append(name)


def errors_for(kind: str, cfg: dict, comp: str) -> list[str]:
    rep = vc.Report()
    vc.check_sim_config("content/lt/grade-01/lietuviu-kalba/x.json", comp, cfg, rep)
    return list(rep.errors)


REAL_WORDS = json.loads(
    (ROOT / "content/lt/grade-01/lietuviu-kalba/02-skiemenu-jungimas.json").read_text(encoding="utf-8")
)["sim"]["config"]
REAL_POSTER = json.loads(
    (ROOT / "content/lt/grade-01/lietuviu-kalba/05-plakatas-ir-informacija.json").read_text(encoding="utf-8")
)["sim"]["config"]

# --- #29003: skiemenų invariantas ----------------------------------------
# S1 — tikras modulis praeina (teigiama kontrolė).
errs = errors_for("words", copy.deepcopy(REAL_WORDS), "skiemenu-jungimas")
check("S1 tikras 02-skiemenu-jungimas be klaidų", not errs, f"{len(errs)} klaidų")


def words_cfg(word: str, syllables: list[str]) -> dict:
    return {"words": [{"word": word, "syllables": syllables}]}


# S2 — skiemenys nesudaro žodžio (ne tas pats žodis, LL-123 atvirkštinė kryptis).
errs = errors_for("words", words_cfg("mokykla", ["mo", "ki", "la"]), "skiemenu-jungimas")
check("S2 skiemenys „mo+ki+la“ ≠ „mokykla“", any("#29003" in e and "sudaro" in e for e in errs),
      errs[0][:120] if errs else "klaidų 0")

# S3 — skiemuo be balsio („m“ nėra skiemuo, nors sujungus žodis sutampa).
errs = errors_for("words", words_cfg("mokykla", ["m", "okykla"]), "skiemenu-jungimas")
check("S3 skiemuo „m“ be balsio", any("nėra balsio" in e or "ne skiemuo" in e for e in errs),
      errs[0][:120] if errs else "klaidų 0")

# S4 — didžiųjų raidžių skirtumas neturi kelti klaidos.
errs = errors_for("words", words_cfg("Mama", ["ma", "ma"]), "skiemenu-jungimas")
check("S4 „Mama“ ir „ma+ma“ — švaru", not errs, f"{len(errs)} klaidų")

# S5 — tuščias skiemenų sąrašas gaudomas.
errs = errors_for("words", words_cfg("mama", []), "skiemenu-jungimas")
check("S5 tuščias syllables sąrašas", any("ne tuščias" in e for e in errs),
      errs[0][:120] if errs else "klaidų 0")

# S6 — sąrašas be `syllables` (kitas komponentas) netrikdomas.
errs = errors_for("other", {"words": ["katė", "šuo"]}, "skiemenu-jungimas")
check("S6 string sąrašas be syllables — nesaliuoja neigiamos kontrolės", not errs,
      f"{len(errs)} klaidų")

# --- #24447: zone/miss danga ---------------------------------------------
# Z1 — tikras 05-plakatas praeina (teigiama kontrolė).
errs = errors_for("poster", copy.deepcopy(REAL_POSTER), "plakatas-ir-informacija")
check("Z1 tikras 05-plakatas-ir-informacija be klaidų", not errs, f"{len(errs)} klaidų")


def poster_cfg(miss_for_q1: dict | None = None, *, zone: str = "uzrasas-atsvaitas",
               qzone: str | None = None) -> dict:
    cfg = copy.deepcopy(REAL_POSTER)
    q = cfg["poster"]["questions"][0]
    q["zone"] = qzone if qzone is not None else zone
    if miss_for_q1 is None:
        miss_for_q1 = {k: "paaiškinimas" for k in ("piesinys-atsvaitas", "uzrasas-dviratis",
                                                   "piesinys-dviratis", "uzrasas-gatva")}
    q["miss"] = miss_for_q1
    return cfg


# Z2 — trūksta vieno `miss` įrašo (LL-117 atvejis).
errs = errors_for("poster", poster_cfg({"piesinys-atsvaitas": "x", "uzrasas-dviratis": "x",
                                        "piesinys-dviratis": "x"}), "plakatas-ir-informacija")
check("Z2 miss neaprašo „uzrasas-gatva“", any("neaprašo" in e and "uzrasas-gatva" in e for e in errs),
      errs[0][:140] if errs else "klaidų 0")

# Z3 — `miss` turi raktą, kurio nėra `zones[]`.
errs = errors_for("poster", poster_cfg({"piesinys-atsvaitas": "x", "uzrasas-dviratis": "x",
                                        "piesinys-dviratis": "x", "uzrasas-gatva": "x",
                                        "nezinoma": "x"}), "plakatas-ir-informacija")
check("Z3 miss turi nežinomą raktą", any("ne iš" in e and "nezinoma" in e for e in errs),
      errs[0][:140] if errs else "klaidų 0")

# Z4 — `miss` aprašo ir pačią `zone` (turi būti atmetama kaip perteklinė).
errs = errors_for("poster", poster_cfg({"piesinys-atsvaitas": "x", "uzrasas-dviratis": "x",
                                        "piesinys-dviratis": "x", "uzrasas-gatva": "x",
                                        "uzrasas-atsvaitas": "x"}), "plakatas-ir-informacija")
check("Z4 miss turi pačios zone raktą", any("ne iš" in e and "uzrasas-atsvaitas" in e for e in errs),
      errs[0][:140] if errs else "klaidų 0")

# Z5 — `zone` neegzistuoja `zones[]` sąraše.
errs = errors_for("poster", poster_cfg(qzone="nera-tokios"), "plakatas-ir-informacija")
check("Z5 zone nėra zones[]", any("nėra" in e and "nera-tokios" in e for e in errs),
      errs[0][:140] if errs else "klaidų 0")

# Z6 — klausimas turi `zone`, bet neturi `miss`.
cfg = poster_cfg()
del cfg["poster"]["questions"][0]["miss"]
errs = errors_for("poster", cfg, "plakatas-ir-informacija")
check("Z6 klausimas be miss žemėlapio", any("neturi" in e and "miss" in e for e in errs),
      errs[0][:140] if errs else "klaidų 0")

# Z7 — klausimas be `zone` netikrinamas (kita komponento forma).
cfg = poster_cfg()
del cfg["poster"]["questions"][0]["zone"]
cfg["poster"]["questions"][0]["miss"] = {}
errs = errors_for("poster", cfg, "plakatas-ir-informacija")
check("Z7 klausimas be zone neliečiamas", not errs, f"{len(errs)} klaidų")

print(f"\nZondas: {fails} nepavykę lūkesčiai iš {runs}")
sys.exit(1 if fails else 0)
