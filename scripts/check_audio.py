#!/usr/bin/env python3
"""
Tikrina, ar kiekvienas tekstas, kurį vaikas gali išgirsti, turi garso įrašą.

Kodėl tai būtina: jei įrašo nėra, `speech.js` nebegroja nieko (arba, senesnėse
versijose, skaitydavo svetimos kalbos balsu). Todėl trūkstamas įrašas yra
klaida, o ne įspėjimas.

Patikra ilgai ėjo tik viena kryptimi: manifestas → diskas. Atvirkštinė kryptis
(diskas → manifestas) nebuvo tikrinama, todėl diske ir git istorijoje likę
įrašai, kurių niekas nebegroja, buvo nematomi, o žinutė „Garsas pilnas“ skambėjo
taip, lyg būtų panaudotas kiekvienas failas. Šiandien (2026-11-09):
500 tekstų = 1000 įrašų, diske 1014 mp3, t. y. 14 našlaičių. Našlaitis nėra
klaida (vaikui nieko netrūksta ir CI neturi kristi dėl istorijos), bet skaičius
turi būti pasakytas teisingai, o failus turi būti galima pašalinti sąmoningai.

2026-11-16 (#316, LL-100) paaiškėjo, kad trūko ir TREČIOS patikros: manifestas
gali nurodyti įrašą, kurio failo nėra — jei to teksto šiandien niekas nekalba,
jis nepateko nė į vieną aibę (`missing` eina per kalbamus tekstus, `orphans` —
per diską). Tada įrankis rašė „naudojama 1140 iš 1138 mp3“ ir grąžino nulį, o
`check_published.py` tą pačią dieną buvo raudonas dėl tų pačių failų. Todėl
dabar `refs - disk` yra KLAIDA, o skaičius „naudojama“ skaičiuoja tik tuos
įrašus, kurių failas tikrai yra.

Naudojimas:
    python3 scripts/check_audio.py            # tikrina, grąžina 1 jei trūksta
    python3 scripts/check_audio.py --list      # išvardija trūkstamus, be failo ir našlaičius
    python3 scripts/check_audio.py --json      # dashboard'ui / būsenos generatoriui
    python3 scripts/check_audio.py --prune     # šalina manifeste neminimus mp3
    python3 scripts/check_audio.py --no-engine # sąmoningai praleidžia 22 050 Hz patikrą
                                               # (išvestis sako „NEIŠMATUOTA“, ne „Piper“)

Pastaba (2026-12-15, LL-175 šeima): jei `ffprobe` nėra arba jis grąžina rc≠0,
vartas nebepraneša „visi iš Piper balso“ — jis sako „22 050 Hz patikra
neatlikta“ ir grąžina 1. Anksčiau tokia būsena buvo tyli žalia.
"""

from __future__ import annotations

import argparse
import array
import json
import os
import pathlib
import shutil
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import generate_audio  # noqa: E402

AUDIO = ROOT / "assets" / "audio" / "lt"

# Įrankių paieška. Bėgiklio `suprask-agent@.service` PATH'as siauras
# (`~/.local/bin` ir sisteminiai katalogai), o `ffmpeg`/`ffprobe` gyvena
# Hermes įrankių kataloge `~/.hermes/tools/ffmpeg-*/bin`. Todėl 2026-12-16
# (#946) publikavimo vartai (`push_backlog` → `run_checks` → šis failas)
# krito kiekvieną kartą: „22 050 Hz patikra neatlikta — nėra ffprobe“,
# nors įrašai sveiki. Paieška nepraleidžia patikros: nerastas įrankis
# vis tiek yra KLAIDA (LL-175, #914).
TOOL_DIRS: tuple[pathlib.Path, ...] = (
    pathlib.Path.home() / ".hermes" / "tools",
    pathlib.Path.home() / ".local" / "bin",
)


def tool_path(name: str) -> str:
    """Įrankio kelias: pirmiausia PATH, paskui žinomi įrankių katalogai."""
    found = shutil.which(name)
    if found:
        return found
    for base in TOOL_DIRS:
        direct = base / name
        if direct.is_file() and os.access(direct, os.X_OK):
            return str(direct)
        for cand in sorted(base.glob(f"*/bin/{name}")):
            if cand.is_file() and os.access(cand, os.X_OK):
                return str(cand)
    return ""


def referenced(manifest: dict) -> set[str]:
    """Įrašai, kuriuos manifestas realiai nurodo (abi variantai)."""
    refs: set[str] = set()
    for entry in manifest.values():
        if not isinstance(entry, dict):
            continue
        for variant in ("n", "s"):
            rel = entry.get(variant)
            if rel:
                refs.add(rel)
    return refs


def on_disk() -> set[str]:
    return {str(p.relative_to(AUDIO)) for p in AUDIO.glob("*/*.mp3")}


def _pcm(path: pathlib.Path, rate: int = 8000) -> array.array:
    """Įrašo signalas kaip 16 bitų PCM (8 kHz — pakanka balsui atpažinti)."""
    out = subprocess.run(
        [tool_path("ffmpeg") or "ffmpeg", "-v", "error", "-i", str(path), "-f", "s16le", "-ac", "1",
         "-ar", str(rate), "-"], capture_output=True,
    ).stdout
    samples = array.array("h")
    samples.frombytes(out)
    return samples


def _voice_weights(mix: array.array, parts: list[array.array]) -> list[float] | None:
    """Kiek kiekvienas balsas prisideda prie mišinio (mažiausi kvadratai).

    Kodėl ne koreliacija: sumaišyti du balsai vienas kitam netrukdo, bet
    koreliacija su VIENU iš jų krenta (mišinyje jo yra tik pusė signalo, o
    MP3 kodavimas dar prideda delsą). Šis matavimas to nedaro: ieškoma
    koeficientų, su kuriais mišinys = Σ bᵢ·replikaᵢ. Jei įrašas tikrai
    dvibalsis, abu koeficientai teigiami ir palyginami; jei jame vienas balsas,
    antro koeficientas išnyksta (matuota: 0,085 / 0,116 prieš 1,00 / 0,00).
    """
    n = min([len(mix)] + [len(p) for p in parts])
    if n < 800:
        return None
    M = [float(v) for v in mix[:n]]
    P = [[float(v) for v in p[:n]] for p in parts]
    k = len(P)
    gram = [[sum(P[i][j] * P[l][j] for j in range(n)) for l in range(k)] for i in range(k)]
    rhs = [sum(P[i][j] * M[j] for j in range(n)) for i in range(k)]
    # Gaussas su daline vyraujančia (k = 2–3, tad kaina nereikšminga).
    for col in range(k):
        pivot = max(range(col, k), key=lambda r: abs(gram[r][col]))
        if abs(gram[pivot][col]) < 1e-9:
            return None
        gram[col], gram[pivot] = gram[pivot], gram[col]
        rhs[col], rhs[pivot] = rhs[pivot], rhs[col]
        for r in range(k):
            if r == col:
                continue
            factor = gram[r][col] / gram[col][col]
            for c in range(col, k):
                gram[r][c] -= factor * gram[col][c]
            rhs[r] -= factor * rhs[col]
    return [rhs[i] / gram[i][i] for i in range(k)]


def check_mixes(manifest: dict) -> list[str]:
    """Dvibalsiai įrašai: ar būsena „abu kalba kartu“ tikrai girdima.

    Kodėl tai vartai, o ne generatoriaus smulkmena (LL-225, #64266). Modelis
    „Kartu“ privalo groti abi replikas TĄ PAČIĄ akimirką, o platformos garso
    kanalas turi **vieną** `<audio>` elementą (LL-145). Todėl tą būseną gali
    perduoti tik specialiai sulietas įrašas. Trys tylieji būdai jį sugadinti:

      (a) deklaracijos nėra — tada `api.speak` prašo teksto, kurio manifests
          neturi, ir vaikas girdi naršyklės balsą arba tylą;
      (b) mišinys yra VIENO balso įrašas (vieno iš replikų) — failas yra,
          trukmė panaši, o antro balso jame nėra nė karto;
      (c) mišinys nukirptas trumpiau už ilgiausią repliką.

    Visus tris iki šiol `check_audio.py` laikė „pilnu“, nes failas egzistavo.
    (b) neišgauna trukmė: vienos replikos įrašas gali būti trumpesnis už
    dviejų sumą ir vis tiek atrodyti kaip mišinys. Todėl, kai yra ffmpeg,
    tikrinamas TURINYS — mišinyje turi būti girdimas kiekvienas balsas.
    """
    problems: list[str] = []
    try:
        decls = generate_audio.mix_declarations()
    except Exception:  # noqa: BLE001
        return ["nepavyko perskaityti `together_audio` deklaracijų"]

    # (a) Statinė dalis: deklaracija turi egzistuoti, o jos dalys turi būti
    # BŪTENT tos replikos, kurios yra modulio pokalbyje.
    for path in sorted((ROOT / "content").glob("lt/grade-*/**/*.json")):
        if path.name == "index.json":
            continue
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        cfg = (data.get("sim") or {}).get("config") or {}
        lines = cfg.get("word") if isinstance(cfg, dict) else None
        if not isinstance(lines, dict):
            continue
        declared = {item["key"] for item in decls if item["where"].endswith(
            path.relative_to(ROOT).as_posix())}
        known = {t for ts in lines.values() if isinstance(ts, list) for t in ts}
        n = min((len(ts) for ts in lines.values() if isinstance(ts, list)), default=0)
        if n < 2:
            continue
        if len(declared) < n:
            problems.append(
                f"{path.relative_to(ROOT).as_posix()}: „together_audio“ turi "
                f"{len(declared)} poras, o pokalbyje {n} — likusios akimirkos "
                f"„Kartu“ režime liktų be garso (LL-225)")
        for item in decls:
            if not item["where"].endswith(path.relative_to(ROOT).as_posix()):
                continue
            if item["key"] in known:
                problems.append(f"{item['where']}: mišinio raktas „{item['key']}“ "
                                "yra vienos replikos tekstas — jis nebūtų dvibalsis")
            for part in item["parts"]:
                if part not in known:
                    problems.append(f"{item['where']}: mišinio dalis „{part}“ "
                                    "nėra modulio pokalbio replika")

    if not decls or not tool_path("ffmpeg"):
        return problems
    for item in decls:
        entry = manifest.get(item["key"])
        if not isinstance(entry, dict):
            problems.append(f"{item['where']}: „{item['key']}“ — nėra garso įrašo")
            continue
        for variant in ("n", "s"):
            rel = entry.get(variant)
            if not rel or not (AUDIO / rel).exists():
                problems.append(f"{item['where']}: „{item['key']}“ [{variant}] — nėra failo")
                continue
            part_rel = [(manifest.get(p) or {}).get(variant) for p in item["parts"]]
            if not all(r and (AUDIO / r).exists() for r in part_rel):
                problems.append(f"{item['where']}: „{item['key']}“ [{variant}] — "
                                "trūksta bent vienos replikos įrašo")
                continue
            known_rel = [r for r in part_rel if r]
            mix = _pcm(AUDIO / rel)
            parts = [_pcm(AUDIO / r) for r in known_rel]
            if not mix:
                problems.append(f"{item['where']}: „{item['key']}“ [{variant}] — failas nesiskaitomas")
                continue
            # (b) Turinys: mišinyje turi būti girdimi VISI balsai. Kiekvieno
            # balso indėlis matuojamas mažiausiais kvadratais, o ne
            # koreliacija: dviejų balsų suma nė su vienu iš jų nekoreliuoja
            # stipriai (0,17), nors abu jame yra. Ribos išmatuotos: tikras
            # mišinys duoda 0,085 ir 0,116, o vieno balso įrašas — 1,00 ir
            # 0,00, tad 0,02 yra saugi riba tarp jų.
            weights = _voice_weights(mix, parts)
            if weights is None:
                problems.append(f"{item['where']}: „{item['key']}“ [{variant}] — "
                                "signalo nepavyko išmatuoti")
                continue
            silent = [item["parts"][i] for i, w in enumerate(weights) if w < 0.02]
            if silent:
                problems.append(
                    f"{item['where']}: „{item['key']}“ [{variant}] — mišinyje "
                    f"negirdimas balsas ({', '.join(silent)}); indėliai "
                    f"{['%.3f' % w for w in weights]} (LL-225)")
                continue
            # (c) Nukirpimas: mišinys neturi būti trumpesnis už ilgiausią repliką.
            def dur(p: pathlib.Path) -> float:
                out = subprocess.run(
                    [tool_path("ffprobe") or "ffprobe", "-v", "error",
                     "-show_entries", "format=duration",
                     "-of", "csv=p=0", str(p)], capture_output=True, text=True,
                ).stdout.strip()
                try:
                    return float(out)
                except ValueError:
                    return 0.0

            mix_d = dur(AUDIO / rel)
            longest = max(dur(AUDIO / r) for r in known_rel)
            if mix_d and longest and mix_d < longest * 0.85:
                problems.append(
                    f"{item['where']}: „{item['key']}“ [{variant}] — mišinys "
                    f"{mix_d:.2f} s trumpesnis už ilgiausią repliką {longest:.2f} s: "
                    "viena replika nukirpta")
    return problems


def displayed_task_texts() -> set[str]:
    """Užduočių tekstai, kuriuos `mountTasks()` (assets/js/app.js) rodo ir taria.

    Aibė imama tiesiai iš turinio JSON, o NE iš `generate_audio.collect()`.
    Skirtumas principinis (#680, LL-292): vartas, kuris tikrina tą patį
    rinktuvą, kuris gamina įrašus, atsako tik į klausimą „ar rinktuvas sutinka
    su savimi“. 2026-12-01 būtent taip atsitiko: 468 klausimai, 468 užuominos
    ir 467 paaiškinimai neturėjo nė vieno įrašo, o „Garsas pilnas“ skambėjo
    žaliai, nes rinktuvas jų nė nežiūrėjo. Todėl sąrašas čia sudaromas iš to,
    kas patenka į ekraną, ir lyginamas su manifestu atskirai.
    """
    out: set[str] = set()
    for path in sorted((ROOT / "content" / "lt").glob("grade-*/**/*.json")):
        if path.name == "index.json":
            continue
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            continue
        for task in data.get("tasks") or []:
            if not isinstance(task, dict):
                continue
            q = task.get("q")
            if isinstance(q, str) and q.strip():
                out.add(q.strip())
            hint = task.get("hint")
            if isinstance(hint, str) and hint.strip():
                out.add(hint.strip())
            for option in task.get("options") or []:
                if isinstance(option, str) and option.strip():
                    out.add(option.strip())
            why = task.get("why")
            if isinstance(why, str) and why.strip():
                out.add(f"Teisingai! {why.strip()}")
    return out


def check(probe_engine: bool = True) -> dict:
    manifest_path = AUDIO / "manifest.json"
    if not manifest_path.exists():
        return {"ok": False, "fatal": "nėra assets/audio/lt/manifest.json"}

    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    texts = generate_audio.collect()
    literals = generate_audio.spoken_literals()
    refs = referenced(manifest)
    disk = on_disk()

    missing: list[str] = []
    for text in texts:
        entry = manifest.get(text)
        if not entry:
            missing.append(text)
            continue
        for variant in ("n", "s"):
            rel = entry.get(variant)
            if not rel or not (AUDIO / rel).exists():
                missing.append(f"{text} [{variant}]")

    # Vienas variklis visame korpuse. Skirtingų variklių mišinys atsiranda
    # tyliai (pvz. senas įrašas nepakeičiamas, nes failas jau yra), o vaikas
    # tada girdi du skirtingus balsus. Piper balsas — 22 050 Hz.
    #
    # 2026-12-15 (LL-175 ta pati šeima): iki šiol be `ffprobe` (ar kai
    # `ffprobe` grąžindavo rc≠0) ciklas liko tuščias, `wrong_engine` — tuščias,
    # o žinutė vis tiek sakė „visi iš Piper balso“. Kitaip tariant, vartas
    # skelbė išmatavimą, kurio neatliko. Dabar trys būsenos: išmatuota
    # (`engine_checked`), nepavyko (`engine_failed`) arba nebuvo įrankio /
    # sąmoningai praleista (`engine_unmeasured` su priežastimi); nė viena iš
    # pastarųjų nebėra tyli žalia.
    wrong_engine: list[str] = []
    engine_checked = 0
    engine_failed: list[str] = []
    engine_skip = ""
    if probe_engine:
        ffprobe_bin = tool_path("ffprobe")
        if not ffprobe_bin:
            engine_skip = "nėra ffprobe"
        else:
            for text in texts:
                entry = manifest.get(text) or {}
                for variant in ("n", "s"):
                    rel = entry.get(variant)
                    if not rel:
                        continue
                    path = AUDIO / rel
                    if not path.exists():
                        continue
                    proc = subprocess.run(
                        [ffprobe_bin, "-v", "error", "-select_streams", "a:0",
                         "-show_entries", "stream=sample_rate", "-of", "csv=p=0", str(path)],
                        capture_output=True, text=True,
                    )
                    out = proc.stdout.strip()
                    if proc.returncode != 0:
                        engine_failed.append(
                            f"{text} [{variant}] → ffprobe rc {proc.returncode}")
                        continue
                    if not out:
                        engine_failed.append(f"{text} [{variant}] → tuščia ffprobe išvestis")
                        continue
                    engine_checked += 1
                    if out != "22050":
                        wrong_engine.append(f"{text} [{variant}] → {out} Hz")
    else:
        engine_skip = "praleista su --no-engine"

    engine_unmeasured = ""
    if probe_engine:
        if engine_skip:
            engine_unmeasured = engine_skip
        elif engine_failed:
            engine_unmeasured = f"ffprobe nepavyko perskaityti {len(engine_failed)} įrašų"
        elif engine_checked == 0:
            engine_unmeasured = "nė vienas failas neišmatuotas"
    engine_probed = engine_checked > 0 and not engine_failed and not engine_unmeasured

    orphans = sorted(disk - refs)
    # Penkta kryptis: RODOMA, bet netariama. `missing` eina per rinktuvą, tad
    # tekstas, kurio rinktuvas neima (būtent taip atsitiko su užduotimis,
    # LL-292), į jį nepatenka ir vartai lieka žali. Čia aibė imama iš ekrano
    # šaltinio (`mountTasks()` → JSON `tasks[]`) ir lyginama su manifestu.
    displayed = displayed_task_texts()
    task_gap = sorted(t for t in displayed if not isinstance(manifest.get(t), dict))
    # Ketvirta kryptis: dvibalsiai įrašai. `missing` tikrina, ar TEKSTAS turi
    # įrašą; čia klausiama, ar įrašas tikrai yra dvibalsis (LL-225, #64266).
    mix_problems = check_mixes(manifest)
    # Trečia kryptis: manifestas → diskas, bet nepriklausomai nuo to, ar tekstas
    # šiandien kalbamas. `missing` ciklas to nepagama: jis eina per
    # generate_audio.collect(), tad įrašas, kurio tekstas nebekalbamas ir kurio
    # failo nėra, anksčiau nepatekdavo nė į vieną aibę (LL-100, #20119).
    dangling = sorted(refs - disk)
    # „naudojama“ — tik tie manifestą nurodantys įrašai, kurie tikrai yra diske;
    # kitaip skaičius gali viršyti mp3 skaičių („1140 iš 1138“, #316).
    used = len(refs & disk)

    return {
        "ok": (not missing and not wrong_engine and not dangling and not mix_problems
               and not task_gap and not engine_failed and not engine_unmeasured),
        "texts": len(texts),
        "literals": len(literals),
        "referenced": len(refs),
        "used": used,
        "on_disk": len(disk),
        "orphans": orphans,
        "dangling": dangling,
        "missing": missing,
        "wrong_engine": wrong_engine,
        "engine_checked": engine_checked,
        "engine_failed": engine_failed,
        "engine_skip": engine_skip,
        "engine_unmeasured": engine_unmeasured,
        "engine_probed": engine_probed,
        "mix_problems": mix_problems,
        "displayed_tasks": len(displayed),
        "task_gap": task_gap,
    }


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--list", action="store_true", help="išvardija trūkstamus ir našlaičius")
    ap.add_argument("--json", action="store_true", help="mašininė išvestis")
    ap.add_argument("--prune", action="store_true",
                    help="pašalina mp3, kurių manifestas nenurodo (tik našlaičius)")
    ap.add_argument("--no-engine", action="store_true", help="praleidžia ffprobe patikrą")
    args = ap.parse_args()

    data = check(probe_engine=not args.no_engine)
    if data.get("fatal"):
        print(f"KLAIDA: {data['fatal']}")
        return 1

    pruned: list[str] = []
    if args.prune and data["orphans"]:
        for rel in data["orphans"]:
            (AUDIO / rel).unlink(missing_ok=True)
            pruned.append(rel)
        data["pruned"] = pruned
        data["orphans"] = []
        data["on_disk"] = len(on_disk())

    if args.json:
        print(json.dumps(data, ensure_ascii=False))
        return 0 if data["ok"] else 1

    if (data["missing"] or data["wrong_engine"] or data["dangling"] or data["mix_problems"]
            or data.get("task_gap") or data.get("engine_failed") or data.get("engine_unmeasured")):
        if data.get("engine_unmeasured"):
            print(f"KLAIDA: 22 050 Hz (Piper balso) patikra neatlikta — {data['engine_unmeasured']}.")
            print("  Įdiek ffmpeg/ffprobe arba, jei Hz tikrinti sąmoningai nereikia, "
                  "paleisk su --no-engine (tada išvestis sakys „neišmatuota“).")
        if data.get("engine_failed"):
            print(f"KLAIDA: {len(data['engine_failed'])} įrašų ffprobe nepavyko perskaityti:")
            for m in data["engine_failed"][:20]:
                print("  -", m)
        if data.get("task_gap"):
            print(f"KLAIDA: {len(data['task_gap'])} rodomų užduočių tekstų neturi garso įrašo "
                  f"(rodoma, bet netariama; LL-292):")
            for t in data["task_gap"][:20]:
                print("  -", t)
            print("  Užduočių tekstus renka generate_audio.collect() iš `tasks[]`; "
                  "sugeneruok: env -u PYTHONPATH .venv/bin/python scripts/generate_audio.py --engine piper")
        if data["missing"]:
            print(f"KLAIDA: {len(data['missing'])} tekstų be garso įrašo:")
            for m in data["missing"][:40]:
                print("  -", m)
        if data["dangling"]:
            # Manifestas žada failą, kurio nėra. Vaikas šiandien gal ir negirdi
            # nieko blogo (tekstas nekalbamas), bet manifestas meluoja, o grąžinus
            # tą patį tekstą į modulį vaikas išgirstų tylą (LL-100).
            print(f"KLAIDA: {len(data['dangling'])} manifesto įrašų nurodo failą, "
                  f"kurio nėra diske (refs − disk):")
            for d in (data["dangling"] if args.list else data["dangling"][:20]):
                print("  -", d)
            if not args.list and len(data["dangling"]) > 20:
                print(f"  … ir dar {len(data['dangling']) - 20} (--list išvardija visus)")
            print(f"  Manifestas: {data['referenced']} įrašų, diske: {data['on_disk']} mp3.")
        if data["wrong_engine"]:
            print(f"KLAIDA: {len(data['wrong_engine'])} įrašų ne iš Piper balso (laukta 22 050 Hz):")
            for m in data["wrong_engine"][:20]:
                print("  -", m)
        if data["mix_problems"]:
            # Dvibalsis įrašas, kuris iš tikrųjų yra vienas balsas: failas yra,
            # tekstas yra, o būsena „abu kalba kartu“ negroja. Šios klasės
            # nematė nė viena ankstesnė patikra (LL-225, #64266).
            print(f"KLAIDA: {len(data['mix_problems'])} dvibalsių įrašų su defektu:")
            for m in data["mix_problems"]:
                print("  -", m)
            print("  Perliek: env -u PYTHONPATH .venv/bin/python scripts/generate_audio.py --all")
        print("\nSugeneruok iš naujo: .venv/bin/python scripts/generate_audio.py --all")
        if data["dangling"]:
            print("Jei tekstas iš tikrųjų nebekalbamas — pašalink jo įrašą iš "
                  "assets/audio/lt/manifest.json (failo neatkūrus).")
        return 1

    used = data["used"]
    total = data["on_disk"]
    if data["engine_probed"]:
        engine = f"visi iš Piper balso (22 050 Hz, ffprobe patikrinti {data['engine_checked']} įrašai)"
    else:
        # Sąmoningai praleista (`--no-engine`) nėra išmatavimas: sakinys
        # nesako „visi iš Piper balso“, o įvardija, kas nepatikrinta (LL-37).
        engine = f"22 050 Hz NEIŠMATUOTA ({data['engine_skip'] or 'nepatikrinta'})"
    print(f"✔ Garsas pilnas: {data['texts']} tekstų (iš jų {data['literals']} — tiesioginės "
          f"api.speak eilutės simuliacijų kode), {used} įrašų, {engine}, "
          f"naudojama {used} iš {total} mp3.")
    gap = data.get("displayed_tasks", 0)
    print(f"✔ Užduočių blokas: {gap} rodomų tekstų (klausimai, variantai, užuominos, "
          f"grįžtamasis ryšys) — visi turi įrašą (LL-292).")
    # Abi aibės lygios — tada teiginys „naudojama visi“ yra teisingas, o ne
    # apvalintas (LL-100: manifestas tikrinamas abiem kryptimis).
    if used != data["referenced"]:
        print(f"  (manifeste {data['referenced']} nuorodų, iš jų {used} turi failą)")

    if data["orphans"]:
        print(f"ĮSPĖJIMAS: {len(data['orphans'])} našlaičių — failai, kurių manifestas nebemini "
              f"(niekas jų negroja):")
        for o in (data["orphans"] if args.list else data["orphans"][:6]):
            print("  -", o)
        if not args.list and len(data["orphans"]) > 6:
            print(f"  … ir dar {len(data['orphans']) - 6} (--list išvardija visus)")
        print("Pašalinti sąmoningai: python3 scripts/check_audio.py --prune")
    if pruned:
        print(f"Pašalinta našlaičių: {len(pruned)}; liko {data['on_disk']} mp3.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
