#!/usr/bin/env python3
"""Zondas: kalbos srauto modelis tikrai groja be žodžio ribos pauzės.

Kodėl šis failas egzistuoja (LL-03, LL-17, LL-33)
-------------------------------------------------
`content/lt/grade-01/lietuviu-kalba/17-kalbos-srautas.json` teigia, kad
kalboje tarp žodžių nėra girdimos pauzės, todėl žodžio ribą parodo prasmė.
Tas teiginys yra apie **garsą**, o ne apie sąsają: `check_view.py` pamatuoja,
kad simuliacija įsikėlė ir tekstas telpa, bet negali pasakyti, ar juosta, kurią
vaikas girdi, tikrai vientisa. Todėl trys defektai liktų nematomi:

  * LL-33 — paaiškinimas įrašytas pagal pirmą pavyzdį: jei juosta būtų
    suklijuota iš atskirų žodžių įrašų, ji turėtų ilgas pauzes, o modulis
    teigtų priešingai, negu girdisi;
  * LL-03 — modelis ieško duomens, kurio modulyje nėra: jei `config.sentences`
    neturi sakinio, kurio komponentas reikalauja, simuliacija tyliai virsta
    klaidos dėžute;
  * LL-17 — sėkmės sąlyga tikrina praeitį: pažanga turi būti įrašoma
    išsprendus VISAS juostas, ne pirmą.

Ką tikrina (be naršyklės, be tinklo)
------------------------------------
  T1  Kiekvienos juostos tekstas turi abu garso įrašus manifests.
  T2  Kiekviena juosta išsprendžiama: yra vieta, po kurios ABI dalys yra
      žodžiai iš `config.words`.
  T3  Juostos garse nėra žodžio ribos pauzės: ilgiausia vidinė tyla
      < 60 ms abiem tempais (matuota: 30–35 ms).
  T4  Neigiama kontrolė: suklijuoti atskiri žodžių įrašai duoda ≥ 200 ms
      vidinę tylą — įrodo, kad matuoklis skirtumą mato, o T3 nėra tuščia.
  T5  Komponento reikalaujami `sentences` raktai tikrai yra modulyje
      (vienkryptė `validate_content.check_sim_config` patikra to nepagauna).

Ką tikrina naršyklėje (jei yra playwright ir atsako serveris)
------------------------------------------------------------
  T6  Neteisinga vieta lieka neišspręsta, teisinga — išsprendžiama.
  T7  Pažyma „atlikta“ atsiranda tik išsprendus visas juostas.

Naudojimas:
    python3 scripts/probe_kalbos_srautas.py
    .venv/bin/python scripts/probe_kalbos_srautas.py --base http://127.0.0.1:8987/

Be `ffmpeg` T3/T4 neįmanomi, o be playwright/serverio — T6/T7; tada
sakoma PRALEISTA ir grąžinama 0, nes CI ciklas `for f in scripts/probe_*.py`
eina per visus zondus paprastu `python3` (LL-37: praleidimas sakomas žodžiu).
"""

from __future__ import annotations

import argparse
import array
import json
import math
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
MODULE = ROOT / "content" / "lt" / "grade-01" / "lietuviu-kalba" / "17-kalbos-srautas.json"
SIMS = ROOT / "assets" / "js" / "sims" / "calba.js"
AUDIO = ROOT / "assets" / "audio" / "lt"
ROUTE = "#/modulis/1/lietuviu-kalba/17-kalbos-srautas"

# Žodžio ribos pauzė yra ≥ 150–200 ms; 60 ms yra saugi riba tarp „srauto
# mikropauzės“ (matuota 0–35 ms) ir „tarp žodžių girdimos tylos“.
BOUNDARY_MS = 60
NEGATIVE_MS = 200
SILENCE_DB = -45
WINDOW_S = 0.005


def skip(reason: str) -> None:
    print(f"PRALEISTA: {reason}", file=sys.stderr)


def pcm(path: pathlib.Path, rate: int = 16000) -> array.array:
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-f", "s16le", "-ac", "1", "-ar", str(rate), "-"],
        capture_output=True,
    ).stdout
    samples = array.array("h")
    samples.frombytes(raw)
    return samples


def max_inner_silence_ms(path: pathlib.Path) -> float:
    """Ilgiausia tyla TARP pirmo ir paskutinio girdimo garso (be pradžios/pabaigos)."""
    samples = pcm(path)
    n = int(16000 * WINDOW_S)
    env = []
    for i in range(0, len(samples) - n, n):
        seg = samples[i:i + n]
        rms = math.sqrt(sum(v * v for v in seg) / n)
        env.append(20 * math.log10(rms / 32768) if rms > 0 else -120)
    loud = [i for i, v in enumerate(env) if v > SILENCE_DB]
    if not loud:
        return 0.0
    longest = 0
    run = 0
    for v in env[loud[0]:loud[-1] + 1]:
        if v <= SILENCE_DB:
            run += 1
        else:
            longest = max(longest, run)
            run = 0
    return longest * WINDOW_S * 1000


def required_keys() -> list[str]:
    """Komponento `required = [...]` sąrašas (kalbos-srautas modelio)."""
    body = SIMS.read_text(encoding="utf-8")
    block = body[body.find("const kalbosSrautas = {"):]
    m = re.search(r"const required = \[(.*?)\];", block, re.S)
    if not m:
        return []
    return re.findall(r'"([a-zA-Z]+)"', m.group(1))


def cuts(stream: str, words: set[str]) -> list[int]:
    return [i for i in range(1, len(stream)) if stream[:i] in words and stream[i:] in words]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="", help="serverio adresas T6/T7 (be jo jie praleidžiami)")
    args = ap.parse_args()

    data = json.loads(MODULE.read_text(encoding="utf-8"))
    cfg = data["sim"]["config"]
    words = set(cfg["words"])
    manifest = json.loads((AUDIO / "manifest.json").read_text(encoding="utf-8"))
    problems: list[str] = []
    skipped: list[str] = []

    # T1 — kiekviena juosta turi abu įrašus.
    for tape in cfg["tapes"]:
        entry = manifest.get(tape["label"])
        if not entry or not all(entry.get(v) and (AUDIO / entry[v]).exists() for v in ("n", "s")):
            problems.append(f"T1: „{tape['label']}“ neturi abiejų garso įrašų manifests")

    # T2 — kiekviena juosta išsprendžiama.
    for tape in cfg["tapes"]:
        stream = tape["label"].replace(" ", "")
        found = cuts(stream, words)
        if not found:
            problems.append(f"T2: „{tape['label']}“ neturi vietos, po kurios abi dalys būtų žodžiai")
        else:
            print(f"  T2 „{stream}“ → {[stream[:i] + '|' + stream[i:] for i in found]}")

    # T3 — juosta vientisa; T4 — neigiama kontrolė.
    if not shutil.which("ffmpeg"):
        skip("nėra ffmpeg — T3/T4 (juostos vientisumas) neišmatuoti")
        skipped += ["T3", "T4"]
    else:
        for tape in cfg["tapes"]:
            for variant in ("n", "s"):
                rel = manifest[tape["label"]][variant]
                gap = max_inner_silence_ms(AUDIO / rel)
                print(f"  T3 „{tape['label']}“ [{variant}] ilgiausia vidinė tyla {gap:.0f} ms")
                if gap >= BOUNDARY_MS:
                    problems.append(
                        f"T3: „{tape['label']}“ [{variant}] turi {gap:.0f} ms tylą — tai žodžio ribos "
                        f"pauzė, kurios modulis neigia (riba {BOUNDARY_MS} ms)")

        with tempfile.TemporaryDirectory() as tmp:
            first = next((t for t in cfg["tapes"] if " " in t["label"]), None)
            if first:
                parts = first["label"].split()
                if all(w in words for w in parts):
                    paths = [AUDIO / manifest[w]["n"] for w in parts]
                    out = pathlib.Path(tmp) / "concat.mp3"
                    inputs = [x for p in paths for x in ("-i", str(p))]
                    subprocess.run(
                        ["ffmpeg", "-v", "error", "-y", *inputs,
                         "-filter_complex", f"[0:a][1:a]concat=n={len(paths)}:v=0:a=1",
                         "-codec:a", "libmp3lame", "-b:a", "64k", "-ar", "22050", "-ac", "1", str(out)],
                        check=False,
                    )
                    if out.exists():
                        gap = max_inner_silence_ms(out)
                        print(f"  T4 suklijuoti atskiri žodžiai „{'+'.join(parts)}“ → {gap:.0f} ms")
                        if gap < NEGATIVE_MS:
                            problems.append(
                                f"T4: suklijuotas įrašas duoda tik {gap:.0f} ms tylą — matuoklis "
                                f"žodžio ribos pauzės nemato, tad T3 nieko neįrodo")

    # T5 — komponento reikalaujami raktai tikrai yra modulyje.
    have = set(cfg.get("sentences") or {})
    missing = [k for k in required_keys() if k not in have]
    if not required_keys():
        problems.append("T5: komponento `required` sąrašo nepavyko perskaityti — patikra tuščia")
    elif missing:
        problems.append(
            f"T5: komponentas reikalauja „sentences“ raktų, kurių modulyje nėra: {', '.join(missing)} "
            "— simuliacija virsta klaidos dėžute, o `validate_content` lieka žalias")

    # T6/T7 — elgsena naršyklėje.
    if not args.base:
        skip("nėra --base — T6/T7 (neteisingos vietos atmetimas, pažanga) neišmatuoti")
        skipped += ["T6", "T7"]
    else:
        try:
            from playwright.sync_api import sync_playwright
        except ImportError:
            skip("nėra playwright — T6/T7 neišmatuoti")
            skipped += ["T6", "T7"]
        else:
            try:
                urllib.request.urlopen(args.base, timeout=5).read(1)
            except Exception:  # noqa: BLE001
                skip(f"serveris {args.base} neatsiliepia — T6/T7 neišmatuoti")
                skipped += ["T6", "T7"]
            else:
                chrome = pathlib.Path.home() / ".local" / "bin" / "google-chrome"
                launch: dict[str, object] = {"args": ["--no-sandbox"]}
                if chrome.exists():
                    launch["executable_path"] = str(chrome)
                with sync_playwright() as pw:
                    browser = pw.chromium.launch(**launch)  # type: ignore[arg-type]
                    page = browser.new_context(viewport={"width": 360, "height": 780}).new_page()
                    errors: list[str] = []
                    page.on("pageerror", lambda e: errors.append(str(e)[:160]))
                    page.goto(args.base.rstrip("/") + "/" + ROUTE, wait_until="domcontentloaded")
                    page.wait_for_selector("#ks-tape")
                    stream = page.inner_text("#ks-tape").replace("\n", "")
                    good = cuts(stream, words)
                    bad = [i for i in range(1, len(stream)) if i not in good]
                    # T6 — neteisinga vieta.
                    if bad:
                        page.click(f'#ks-tape button[data-i="{bad[0]}"]')
                        page.wait_for_timeout(120)
                        st = page.inner_text("#ks-status")
                        done = page.query_selector_all("#ks-dots .ks-dot.done")
                        print(f"  T6 neteisinga vieta {bad[0]} → „{st}“, pažymėta {len(done)}")
                        if st.startswith("Dvi dalys") or done:
                            problems.append(f"T6: neteisinga vieta {bad[0]} priimta kaip teisinga")
                    # T6 — teisinga vieta.
                    if good:
                        page.click(f'#ks-tape button[data-i="{good[0]}"]')
                        page.wait_for_timeout(120)
                        st = page.inner_text("#ks-status")
                        print(f"  T6 teisinga vieta {good[0]} → „{st}“")
                        if not st.startswith("Dvi dalys"):
                            problems.append(f"T6: teisinga vieta {good[0]} nepriimta („{st}“)")
                    # T7 — pažanga tik po visų juostų.
                    total = len(cfg["tapes"])
                    done_now = len(page.query_selector_all("#ks-dots .ks-dot.done"))
                    if total > 1 and done_now >= total:
                        problems.append("T7: pažyma „atlikta“ atsirado neišsprendus visų juostų")
                    if errors:
                        problems.append("T7: puslapio klaidos: " + "; ".join(errors[:3]))
                    # T8 — taikinys: 6 raidžių juosta 360 px ekrane ≥ 48 px.
                    # Be šio matavimo juosta gali būti teisinga pedagogiškai ir
                    # nepaspaudžiama pirštu (LL-06 šeima; matuota: 8 raidžių
                    # juosta davė 27 px taikinį).
                    page.goto(args.base.rstrip("/") + "/" + ROUTE, wait_until="domcontentloaded")
                    page.wait_for_selector("#ks-tape button.ks-letter")
                    widths = page.eval_on_selector_all(
                        "#ks-tape button.ks-letter",
                        "els => els.map(e => Math.round(e.getBoundingClientRect().width))")
                    narrowest = min(widths) if widths else 0
                    print(f"  T8 siauriausias raidės taikinys {narrowest} px (riba 48 px)")
                    if narrowest < 48:
                        problems.append(
                            f"T8: raidės taikinys {narrowest} px < 48 px — vaikas nepataikys "
                            "(360 px ekranas)")
                    browser.close()

    if problems:
        print(f"NEPAVYKO ({len(problems)}):")
        for p in problems:
            print("  ✘ " + p)
        return 1

    # Praleidimas sakomas ir sėkmės eilutėje: kitaip „✔ … 0 problemų“ atrodo
    # kaip pilnas matavimas, nors du lūkesčiai nebuvo tikrinti (LL-37).
    measured = [s for s in ("T1", "T2", "T3", "T4", "T5") if s not in skipped]
    print(
        f"✔ Kalbos srautas: {len(cfg['tapes'])} juostos, {len(words)} žodžiai, "
        f"be naršyklės išmatuota {len(measured)}/5 ({', '.join(measured)}), 0 problemų."
    )
    if skipped:
        print(f"  Neišmatuota: {', '.join(skipped)} — žr. PRALEISTA eilutes.", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
