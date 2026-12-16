#!/usr/bin/env python3
"""Zondas `check_audio.py` 22 050 Hz patikros būsenoms — be tinklo, < 5 s (CI ciklas).

Kodėl (LL-175 šeima, 2026-12-15): `check()` 22 050 Hz ciklą vykdė tik jei
`shutil.which("ffprobe")` rado įrankį, o `ffprobe` išėjimą skaitė vien iš
`stdout`. Be ffprobe (arba jam grąžinus rc≠0) ciklas liko tuščias,
`wrong_engine` — tuščias, o išvestis vis tiek sakė „visi iš Piper balso“ ir
grąžino 0. Tai tas pats tylios žalios modelis kaip LL-175: įrankio nebuvimas
programoje virto „0 radinių“.

Zondas tikrina keturias būsenas ir dvi neigiamas puses:

  P1  ffprobe nėra → `ok` False, `engine_unmeasured` mini ffprobe,
      `engine_probed` False (ne tyli žalia).
  P2  ffprobe yra, visi 22 050 → `ok` True, `engine_checked` = įrašų
      skaičius, `engine_probed` True.
  P3  ffprobe grąžina rc=128 (neperskaitė) → `ok` False, `engine_failed`
      neliestas, `engine_probed` False.
  P4  ffprobe grąžina tuščią stdout su rc=0 → `ok` False (ne „0 radinių“).
  P5  CLI be ffprobe (PATH be įrankio) → rc 1, išvestyje „neatlikta“,
      nėra „visi iš Piper balso“.
  P6  CLI `--no-engine` → rc 0, išvestyje „NEIŠMATUOTA“, nėra
      „visi iš Piper balso“ (sąmoningas praleidimas lieka matomas žodžiais).

Naudojimas:
    python3 scripts/probe_audio_engine_unmeasured.py   # 0 — visi lūkesčiai
"""

from __future__ import annotations

import os
import pathlib
import subprocess
import sys
import types

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import check_audio as ca  # noqa: E402

results: list[tuple[str, bool, str]] = []


def check(name: str, ok: bool, detail: str = "") -> None:
    results.append((name, ok, detail))
    print(f"{'OK  ' if ok else 'KLAIDA'} {name} — {detail}")


def fake_proc(rc: int, out: str) -> object:
    return types.SimpleNamespace(returncode=rc, stdout=out, stderr="")


orig_run = subprocess.run


def fake_subprocess(rc: int, out: str) -> object:
    """Pakeičia tik `ffprobe` kvietimus; `ffmpeg` (dvibalsių signalas) lieka tikras."""
    def run(*a, **k):
        argv = a[0] if a else k.get("args")
        if isinstance(argv, (list, tuple)) and argv and os.path.basename(str(argv[0])) == "ffprobe":
            return fake_proc(rc, out)
        return orig_run(*a, **k)
    return types.SimpleNamespace(run=run)


# P1: ffprobe nėra (PATH ir žinomi įrankių katalogai tušti).
orig_shutil, orig_subprocess = ca.shutil, ca.subprocess
orig_dirs = ca.TOOL_DIRS
try:
    ca.shutil = types.SimpleNamespace(which=lambda _name: None)
    ca.TOOL_DIRS = ()
    d = ca.check(probe_engine=True)
    check("P1 be ffprobe: ok False",
          d["ok"] is False, f"ok={d['ok']}")
    check("P1 be ffprobe: engine_unmeasured mini ffprobe",
          "ffprobe" in (d["engine_unmeasured"] or ""),
          f"engine_unmeasured={d['engine_unmeasured']!r}")
    check("P1 be ffprobe: engine_probed False",
          d["engine_probed"] is False, f"engine_probed={d['engine_probed']}")
finally:
    ca.shutil, ca.subprocess = orig_shutil, orig_subprocess
    ca.TOOL_DIRS = orig_dirs

# P2: ffprobe yra, visi 22 050 Hz (subprocess.run – vietinis stub, ne tikras ffprobe).
try:
    ca.subprocess = fake_subprocess(0, "22050\n")
    d = ca.check(probe_engine=True)
    check("P2 22 050 Hz: ok True", d["ok"] is True,
          f"ok={d['ok']}, engine_failed={len(d['engine_failed'])}, mix={len(d['mix_problems'])}")
    check("P2 22 050 Hz: engine_checked = visi įrašai",
          d["engine_checked"] == d["used"] and d["engine_checked"] > 0,
          f"checked={d['engine_checked']}, used={d['used']}")
    check("P2 22 050 Hz: engine_probed True",
          d["engine_probed"] is True, f"engine_probed={d['engine_probed']}")
finally:
    ca.shutil, ca.subprocess = orig_shutil, orig_subprocess

# P3: ffprobe grąžina rc=128 (kolekcija sumažinta iki 5 tekstų — greitis < 5 s;
# tikrinama būsena, ne tekstų kiekis).
small = list(ca.generate_audio.collect())[:5]
small_ga = types.SimpleNamespace(
    collect=lambda: small, spoken_literals=lambda: [],
    mix_declarations=lambda: [])
orig_ga = ca.generate_audio
try:
    ca.generate_audio = small_ga
    ca.subprocess = fake_subprocess(128, "")
    d = ca.check(probe_engine=True)
    check("P3 ffprobe rc=128: ok False", d["ok"] is False, f"ok={d['ok']}")
    check("P3 ffprobe rc=128: engine_failed pildomas, engine_probed False",
          bool(d["engine_failed"]) and d["engine_probed"] is False,
          f"failed={len(d['engine_failed'])}, probed={d['engine_probed']}")
finally:
    ca.shutil, ca.subprocess, ca.generate_audio = orig_shutil, orig_subprocess, orig_ga

# P4: ffprobe rc=0, bet tuščia stdout (ta pati sumažinta kolekcija).
try:
    ca.generate_audio = small_ga
    ca.subprocess = fake_subprocess(0, "")
    d = ca.check(probe_engine=True)
    check("P4 tuščia ffprobe išvestis: ok False", d["ok"] is False,
          f"ok={d['ok']}, failed={len(d['engine_failed'])}")
finally:
    ca.shutil, ca.subprocess, ca.generate_audio = orig_shutil, orig_subprocess, orig_ga

# P5: CLI be ffprobe (realus paleidimas, PATH be ffmpeg ir tuščias HOME,
# kad nei PATH, nei ~/.hermes/tools neturėtų įrankio).
env = dict(os.environ)
env["PATH"] = "/nonexistent"
env["HOME"] = "/nonexistent"
p = subprocess.run([sys.executable, str(HERE / "check_audio.py")],
                   capture_output=True, text=True, env=env)
out = (p.stdout or "") + (p.stderr or "")
check("P5 CLI be ffprobe: rc 1", p.returncode == 1, f"rc={p.returncode}")
check("P5 CLI be ffprobe: 'neatlikta' išvestyje",
      "neatlikta" in out, f"eilutė={out.strip().splitlines()[:1]}")
check("P5 CLI be ffprobe: nėra 'visi iš Piper balso'",
      "visi iš Piper balso" not in out, "senas teiginys dingęs")

# P6: CLI --no-engine – sąmoningas praleidimas, bet matomas.
p = subprocess.run([sys.executable, str(HERE / "check_audio.py"), "--no-engine"],
                   capture_output=True, text=True)
out = (p.stdout or "") + (p.stderr or "")
check("P6 CLI --no-engine: rc 0", p.returncode == 0, f"rc={p.returncode}")
check("P6 CLI --no-engine: sako NEIŠMATUOTA",
      "NEIŠMATUOTA" in out, f"eilutė={out.strip().splitlines()[:1]}")
check("P6 CLI --no-engine: nėra 'visi iš Piper balso'",
      "visi iš Piper balso" not in out, "senas teiginys dingęs")

krito = sum(1 for _, ok, _ in results if not ok)
print(f"\n{len(results) - krito}/{len(results)} · {krito} problemų")
if krito:
    print("Taisymas: scripts/check_audio.py 22 050 Hz patikros būsenos.")
sys.exit(0 if krito == 0 else 1)
