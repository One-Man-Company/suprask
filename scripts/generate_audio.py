#!/usr/bin/env python3
"""
Generuoja lietuvišką garsą SUPRASK platformai (neural TTS, ne naršyklės balsas).

Kiekvienas tekstas → `assets/audio/lt/<variantas>/<sha256-prefix>.mp3`.
Failai idempotentiški: jei failas jau yra, jis negeneruojamas dar kartą.

Naudojimas:
    .venv/bin/python scripts/generate_audio.py                # viskas, balsas Ona
    .venv/bin/python scripts/generate_audio.py --voice leonas
    .venv/bin/python scripts/generate_audio.py --only-missing  # numatyta
    .venv/bin/python scripts/generate_audio.py --prune         # pašalinti našlaičius

Reikalavimai: `edge-tts` (nemokamas, be rakto). Žr. docs/ARCHITEKTURA.md.
"""

from __future__ import annotations

import argparse
import asyncio
import hashlib
import json
import os
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content" / "lt"
AUDIO = ROOT / "assets" / "audio" / "lt"
MANIFEST = AUDIO / "manifest.json"

VOICES = {"ona": "lt-LT-OnaNeural", "leonas": "lt-LT-LeonasNeural"}
# n = įprastas tempas, s = lėtas. Abu variantai generuojami KIEKVIENAM tekstui —
# tai ne sakinys ir jo skaidymas skiemenimis, o tas pats tekstas dviem tempais.
# −4 % ir −12 % (Piper: 0,72× ir 0,58×) skamba natūraliau nei −6 %/−16 %, o vaikui vis dar aiškiau už įprastą tempą.
RATES = {"n": "-4%", "s": "-12%"}  # n = įprastas tempas, s = lėtas (tas pats tekstas)

# --------------------------------------------------------------------------
# Piper (lt_LT-reginute1) — PAGRINDINIS variklis.
#
# Kodėl ne debesų balsas: lietuvių kalboje kirtis yra leksinis („kártis" ir
# „kartìs" skiriasi), o debesų varikliai kirtį SPĖLIOJA. Piper balsas
# sugeneruotas iš Vilniaus universiteto LIEPA studijinio korpuso ir turi
# 189 262 žodžių formų kirčio žodyną — kirtis imamas iš žodyno, ne spėjamas.
# Tai vienintelis laisvai prieinamas balsas, kuris lietuvių kalbai kirtį
# nustato iš esmės teisingai (žr. docs/ARCHITEKTURA.md, „Garsas").
# Licencija: balsas CC BY 4.0 (atribucija būtina), kodas MIT.
# --------------------------------------------------------------------------
PIPER_DIR = pathlib.Path(os.environ.get("SUPRASK_PIPER_DIR") or (pathlib.Path.home() / "workspace" / ".tools" / "piper-lt"))
PIPER_MODEL = PIPER_DIR / "lt_LT-reginute1-medium.onnx"
# Recepto `length_scale` tempo beveik nekeičia (jis normalizuoja trukmę iki tikslo),
# todėl tempą valdome tiksliai, jau sugeneruotą garsą sulėtindami `atempo` filtru:
# 1.0 = kaip yra, 0.72 = 28 % lėčiau, 0.58 = 42 % lėčiau (aukštis išlieka).
# Abu tempai sugeneruoti visiems tekstams; simuliacija pasirenka pagal tai, kokio
# tempo prašo (`speech.js`: rate <= 0.85 → `s`), o ne pagal teksto tipą.
# Lėtinama grandine po 0,8–0,85 — vienas didelis `atempo` žemiau 0,75 skamba
# metaliniu garsu.
LENGTH_SCALE = 1.05
TEMPO = {"n": 0.72, "s": 0.58}

# Pauzė pradžioje ir pabaigoje: be jos pirmas priebalsis nuskamba „nukirptas".
LEAD_IN_MS = 150
TAIL_PAD_S = 0.06


def atempo_chain(target: float) -> list[str]:
    """Skaido lėtinimą į kelis švelnius žingsnius (kokybei)."""
    steps: list[str] = []
    remaining = target
    while remaining < 0.999:
        step = 0.85
        if remaining / step < 0.78:
            step = 0.80
        if remaining / step > 0.999:
            step = remaining
        steps.append(f"atempo={step:.4f}")
        remaining /= step
        if len(steps) > 5:
            break
    return steps
RATES_PIPER = {k: TEMPO[k] for k in TEMPO}
_PIPER = None

# Simuliacijų ir sąsajos tekstai, kurių nėra modulių JSON (jie gyvena JS kode)
EXTRA = [
    # lietuvių abėcėlės raidės (pavieniai ženklai tariami kaip raidės)
    *list("AĄBCČDEĘĖFGHIĮYJKLMNOPRSTUŲŪVZŽ"),
    *list("aąbcčdeęėfghiįyjklmnoprstuųūvzž"),
    # skaičiai
    *[str(i) for i in range(0, 101)],
    # dinaminiai simuliacijų tekstai (šablonai JS kode)
    *[f"Diena {i}" for i in range(1, 31)],
    *[f"{i} blokus" for i in range(1, 21)],
    # metų laikai
    "Pavasaris", "Vasara", "Ruduo", "Žiema",
    "Sniegas tirpsta, paukščiai grįžta, medžiai žydi.",
    "Šilta, daug lapų, obuoliai noksta, bitės dūzgia.",
    "Lapai gelsta ir krinta. Paukščiai ruošiasi skrydžiui.",
    "Šalta, sniegas, medžiai be lapų, vanduo užšąla.",
    # figūros
    "Trikampis", "Keturkampis", "Apskritimas", "Kvadratas",
    # augalas
    "Sėkla dar nemirkusi", "Daigas", "Jaunas augalas", "Augalas su lapais", "Žydi!",
    # gyvūnai
    "Karvė", "Lapė", "Kiškis", "Varnas", "Antis", "Pelėda", "Ešerys", "Karosas", "Ryklys", "Delfinas",
    "Žinduoliai", "Paukščiai", "Žuvys",
    # žaidimų teorija
    "Akmenėlis", "Žirklės", "Popierius",
    "Laimėjai", "Pralaimėjai", "Lygiosios",
    "Sąžininga!", "Tiltas pastatytas — perėjo abu!",
    # grįžtamasis ryšys ir sąsaja
    "Dešimt. Puiku!", "Visos figūros savo vietose. Puiku!",
    "Teisingai!", "Puiku!", "Pabandyk dar kartą.", "Paklausyk dar kartą.",
    "Pabandyk pats", "Pasitikrink", "Ką suprasi", "Pagalvok ir pasakyk",
    "Garsas įjungtas", "Garsas išjungtas", "Skaityk kartu", "Kitas žodis",
    "Spausk paveikslėlį ir paklausyk žodžio.",
    "Kiek trūksta iki 10?", "Pilnas dešimtukas!",
    "Kuris elementas eina toliau?",
    "Kiek savo blokų duosi draugui?",
    "Spausk dalis: pirmas spausdinimas — tau, antras — draugui.",
]


def sha(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()[:16]


def walk_strings(obj, keys: set[str]):
    """Renka tekstus iš modulio JSON pagal raktų pavadinimus.

    Svarbu: reikšmė po raktu gali būti ne tik eilutė, bet ir sąrašas žodynų
    (pvz. `words: [{word, syllables}]`). Anksčiau tokie įrašai būdavo
    praleidžiami — dėl to dalis skiemenų ir žodžių neturėjo įrašo.
    """
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k in keys:
                yield from _all_strings(v)
            else:
                yield from walk_strings(v, keys)
    elif isinstance(obj, list):
        for v in obj:
            yield from walk_strings(v, keys)


def _all_strings(v):
    """Visos eilutės bet kokiame įdėtame darinyje."""
    if isinstance(v, str):
        yield v
    elif isinstance(v, list):
        for x in v:
            yield from _all_strings(x)
    elif isinstance(v, dict):
        for x in v.values():
            yield from _all_strings(x)


SPEAK_LITERAL = re.compile(
    r"""api\.speak\(\s*(?:"([^"\\\n]{2,120})"|'([^'\\\n]{2,120})'|`([^`\\$\n]{2,120})`)"""
)
# Atsarginis tekstas: `api.speak(S.pradek || "Bakstelėk figūrą.")`. Toks sakinys
# tariamas tada, kai config reikšmės nėra, todėl jis taip pat yra vaikui
# girdimas tekstas (proposal #4808). Skiriamas nuo `api.speak(line("tiese"))`,
# kur „tiese“ yra config raktas, o ne sakinys.
SPEAK_FALLBACK = re.compile(r"""api\.speak\([^;\n]{0,160}?\|\|\s*"([^"\\\n]{2,120})"\s*\)""")


def spoken_literals() -> set[str]:
    """Sakiniai, kuriuos simuliacija taria tiesiogine eilute, o ne iš `sim.config`.

    Kodėl tai reikia rinkti: `collect()` iki šiol ėmė tekstus TIK iš modulių JSON
    (`sim.config` raktų) ir `EXTRA`. Simuliacijų kode likę `api.speak("…")`
    sakiniai nebuvo renkami, todėl jų niekas nesugeneruodavo ir `check_audio.py`
    jų nematė — vaikas paspaudęs mygtuką negirdėdavo nieko, o vartai sakydavo
    „Garsas pilnas“. Šiandien (2026-11-13) toks buvo „Visi taikiniai pasiekti!“
    (matematika.js) — sėkmės pranešimas, kuris tyliai iškrisdavo.

    Imamos tik statinės eilutės: šablonai su `${…}` ir kintamieji (`String(x)`)
    praleidžiami, nes jų teksto iš anksto sugeneruoti negalima. Tai žinoma
    riba: kintamas tekstas lieka naršyklės balsui (arba tyla) ir į šį vartų
    sąrašą nepatenka.
    """
    texts: set[str] = set()
    for path in sorted((ROOT / "assets" / "js" / "sims").glob("*.js")):
        src = path.read_text(encoding="utf-8")
        for match in SPEAK_LITERAL.finditer(src):
            literal = next((g for g in match.groups() if g), "")
            if literal.strip():
                texts.add(literal.strip())
        for match in SPEAK_FALLBACK.finditer(src):
            if match.group(1).strip():
                texts.add(match.group(1).strip())
    return texts


def mix_declarations() -> list[dict]:
    """Vienu metu tariamos poros, kurias deklaruoja pats modulis.

    Kodėl tai modulio duomenys, o ne generatoriaus sąrašas: vaikas girdi porą
    tik todėl, kad modelis „Kartu“ ją groja, o groti gali tik tas tekstas, kurio
    raktą simuliacija žino. Todėl raktas ir dalys įvardijami **vienoje** vietoje
    (`sim.config.together_audio`), iš kur juos ima ir generatorius, ir
    simuliacija — kitu atveju abi pusės susidėtų raktą savo taisykle ir
    išsiskirtų tyliai (vaikas girdėtų tylą arba paaiškinimą, o ne abu balsus).

    Įrašo forma (modulio JSON):
        "together_audio": [
          { "key": "Labas, Matas! · Labas, Ieva!",
            "parts": ["Labas, Matas!", "Labas, Ieva!"] }, … ]

    `key` yra manifestinis raktas, kurį simuliacija perduoda `api.speak`; jo
    tekstas vaikui nerodomas, bet jį perskaito vartai ir perklausos įrankis, tad
    jis rašomas skaitomai (abi replikos su skyrikliu), o ne kaip `kartu-1`.
    """
    out: list[dict] = []
    for path in sorted(CONTENT.glob("grade-*/**/*.json")):
        if path.name == "index.json":
            continue
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        config = (data.get("sim") or {}).get("config") or {}
        items = config.get("together_audio") if isinstance(config, dict) else None
        if not isinstance(items, list):
            continue
        for item in items:
            if not isinstance(item, dict):
                continue
            key = str(item.get("key") or "").strip()
            parts = [str(p).strip() for p in (item.get("parts") or []) if str(p).strip()]
            if key and len(parts) >= 2:
                out.append({"key": key, "parts": parts,
                            "where": path.relative_to(ROOT).as_posix()})
    return out


def collect() -> list[str]:
    texts: set[str] = set(EXTRA)
    texts |= spoken_literals()
    # Porų raktai taip pat privalo turėti įrašą: tai tekstai, kuriuos
    # simuliacija perduoda `api.speak` (nors pats įrašas yra sumaišytas).
    texts |= {item["key"] for item in mix_declarations()}
    keys = {"word", "syllables", "words", "sentences", "label"}
    for path in sorted(CONTENT.glob("grade-*/**/*.json")):
        if path.name == "index.json":
            continue
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            continue
        config = (data.get("sim") or {}).get("config") or {}
        for t in walk_strings(config, keys):
            if t and len(t) <= 120:
                texts.add(t.strip())
        # „sentences“ yra sąrašas sąrašų — visas sakinys sujungiamas atskirai
        for sent in config.get("sentences") or []:
            if isinstance(sent, list) and all(isinstance(w, str) for w in sent):
                texts.add(" ".join(sent).strip())
        # Užduočių blokas „Pasitikrink“ irgi kalbamas (`assets/js/app.js`,
        # `mountTasks`): 1–2 klasei skaitymo našta „labai maža, garsas +
        # vaizdas“ (gairių 5 skyrius), o iki šiol šios eilutės manifeste
        # neturėjo nė vieno įrašo — vaikas, dar neskaitantis, negalėjo
        # atsakyti nė į vieną klausimą. Surenkama LYGIAI ta forma, kokia
        # rodoma ir tariama: klausimas, variantai, užuomina ir grįžtamasis
        # ryšys su priekiu „Teisingai! “ (tai vienas sakinys ekrane, tad ir
        # vienas įrašas).
        for task in data.get("tasks") or []:
            if not isinstance(task, dict):
                continue
            for key in ("q", "hint"):
                value = task.get(key)
                if isinstance(value, str) and value.strip() and len(value.strip()) <= 400:
                    texts.add(value.strip())
            for option in task.get("options") or []:
                if isinstance(option, str) and option.strip() and len(option.strip()) <= 400:
                    texts.add(option.strip())
            why = task.get("why")
            if isinstance(why, str) and why.strip():
                texts.add(f"Teisingai! {why.strip()}")
    return sorted(t for t in texts if t.strip())


async def synth(voice: str, text: str, rate: str, out: pathlib.Path) -> bool:
    import edge_tts

    for attempt in range(3):
        try:
            comm = edge_tts.Communicate(text, voice, rate=rate)
            await comm.save(str(out))
            if out.exists() and out.stat().st_size > 800:
                return True
        except Exception as exc:  # noqa: BLE001
            if attempt == 2:
                print(f"  FAIL {text!r}: {exc}")
        await asyncio.sleep(1.2 * (attempt + 1))
    return False



OVERRIDES_PATH = ROOT / "content" / "audio-overrides.json"


class _OverridePhonemizer:
    """Leidžia konkrečiam tekstui nurodyti tikslią IPA.

    Reikia, nes automatinis kirčio dėjimas ne visada sutampa su kirčio žodynu
    (`lt_kirciai.tsv`): pvz. „žuvis" gauna kirtį pirmame skiemenyje, nors
    žodyne jis antrame.
    """

    def __init__(self, base):
        self.base = base
        try:
            data = json.loads(OVERRIDES_PATH.read_text(encoding="utf-8"))
            self.map = {k: v for k, v in data.items() if not k.startswith("_") and isinstance(v, str)}
        except (OSError, json.JSONDecodeError):
            self.map = {}

    def phonemize_sentence(self, text: str) -> str:
        exact = self.map.get(text.strip())
        if exact:
            return exact
        return self.base.phonemize_sentence(text)


def piper_synth(text: str, tempo: float, out: pathlib.Path) -> bool:
    """Sintetizuoja vieną tekstą lokaliniu Piper balsu ir įrašo MP3."""
    global _PIPER
    if _PIPER is None:
        if not PIPER_MODEL.exists():
            print(f"KLAIDA: nėra Piper balso modelio: {PIPER_MODEL}")
            print("Žr. docs/ARCHITEKTURA.md → „Garsas“ (kaip atsisiųsti balsą).")
            return False
        sys.path.insert(0, str(PIPER_DIR))
        from piper import PiperVoice  # type: ignore
        from phonemize_lithuanian import LithuanianPhonemizer  # type: ignore
        from synth_reginute import ReginuteSynth, i_int16  # type: ignore

        _PIPER = (PiperVoice.load(str(PIPER_MODEL)), _OverridePhonemizer(LithuanianPhonemizer()), ReginuteSynth, i_int16)

    voice, phonemizer, Synth, i16 = _PIPER
    import wave

    wav = out.with_suffix(".wav")
    try:
        audio = Synth(voice, phonemizer, length_scale=LENGTH_SCALE).synthesize(text)
        with wave.open(str(wav), "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(voice.config.sample_rate)
            w.writeframes(i16(audio))
        # Tvarka svarbi: pauzės pridedamos PRIEŠ lėtinimą — kitaip mp3 kodavimas
        # gauna „backward in time" laiko žymes ir failas gali būti sugadintas.
        chain = [f"apad=pad_dur={TAIL_PAD_S}", f"adelay={LEAD_IN_MS}|{LEAD_IN_MS}"]
        if tempo and abs(tempo - 1.0) > 0.001:
            chain += atempo_chain(tempo)
        filters = ["-filter:a", ",".join(chain)]
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", str(wav), *filters, "-codec:a", "libmp3lame",
             "-b:a", "64k", "-ar", "22050", "-ac", "1", str(out)],
            check=True,
        )
        return out.exists() and out.stat().st_size > 800
    except Exception as exc:  # noqa: BLE001
        print(f"  FAIL {text!r}: {exc}")
        return False
    finally:
        wav.unlink(missing_ok=True)


def mix_parts(parts: list[pathlib.Path], out: pathlib.Path) -> bool:
    """Sulieja kelių balsų įrašus į VIENĄ, kurioje abu kalba tuo pačiu metu.

    Kodėl suliejimas, o ne grojimas dviejų failų: `assets/js/speech.js` turi
    vieną `<audio>` elementą (LL-145), tad dvi replikos naršyklėje negroja niekada.
    Modelio būsena „abu kalba kartu“ yra girdima tik tada, kai pats įrašas yra
    dvibalsis (LL-225: klausomasis rezultatas privalo turėti savo garsą).

    Replika pradedama TĄ PAČIĄ akimirką, o ne viena po kitos: būtent taip
    pokalbis virsta neatskiriamu ruožu, ir būtent to vaikas negali atkartoti.
    Kad dviejų balsų suma nesukirptų, kiekvienas temdomas −6 dB ir gale
    uždedamas ribotuvas; be to sumaišytas įrašas tylesnis už vieną balsą, kaip
    ir būna gyvenime.
    """
    if not parts or not all(p.exists() and p.stat().st_size > 800 for p in parts):
        return False
    try:
        head = []
        labels = ""
        for i, p in enumerate(parts):
            head += ["-i", str(p)]
            labels += f"[{i}:a]volume=0.5,adelay=0|0[p{i}];"
        labels += "".join(f"[p{i}]" for i in range(len(parts)))
        filter_complex = f"{labels}amix=inputs={len(parts)}:duration=longest:normalize=0,alimiter=limit=0.95"
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", *head,
             "-filter_complex", filter_complex,
             "-codec:a", "libmp3lame", "-b:a", "64k", "-ar", "22050", "-ac", "1", str(out)],
            check=True,
        )
        return out.exists() and out.stat().st_size > 800
    except Exception as exc:  # noqa: BLE001
        print(f"  FAIL mišinys {out.name!r}: {exc}")
        return False


async def run(voice_key: str, only_missing: bool, prune: bool, workers: int = 4, engine: str = "piper") -> int:
    voice = VOICES[voice_key]
    rates = RATES_PIPER if engine == "piper" else RATES
    texts = collect()
    AUDIO.mkdir(parents=True, exist_ok=True)
    for variant in RATES:
        (AUDIO / variant).mkdir(exist_ok=True)

    manifest: dict[str, dict[str, str]] = {}
    if MANIFEST.exists():
        try:
            manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            manifest = {}

    # Manifeste neturi likti tekstų, kurių platforma nebetaria (pvz. pakeistas
    # žodis), kitaip seni failai amžinai kabo repo ir perklausos sąraše.
    wanted = set(texts)
    for stale in [k for k in manifest if k not in wanted]:
        manifest.pop(stale, None)

    jobs = []
    # Dvibalsių porų raktai generuojami NE balsu, o suliejami iš dalių — todėl
    # įprastas TTS ciklas juos praleidžia. Anksčiau jis būtų perskaitęs raktą
    # kaip sakinį („Labas, Matas! · Labas, Ieva!“), o suliejimo žingsnis, radęs
    # jau esantį failą, praleistų darbą: vaikas „Kartu“ girdėtų vieną balsą,
    # tariantį abi replikas iš eilės — būtent tai, ko modelis neturi rodyti.
    mix_keys = {item["key"] for item in mix_declarations()}
    for text in texts:
        entry = manifest.setdefault(text, {})
        for variant, rate in rates.items():
            prev = entry.get(variant)
            dest = AUDIO / prev if prev else AUDIO / variant / f"{sha(text)}.mp3"
            entry[variant] = str(dest.relative_to(AUDIO))
            if text in mix_keys:
                continue
            if only_missing and dest.exists() and dest.stat().st_size > 800:
                continue
            jobs.append((text, rate, dest))

    if engine == "piper":
        print(f"Balsas: Piper lt_LT-reginute1 (LIEPA) · tekstų: {len(texts)} · generuoti: {len(jobs)}")
        done = failed = 0
        for i, (text, rate, dest) in enumerate(jobs, 1):
            if piper_synth(text, rate, dest):
                done += 1
            else:
                failed += 1
            if i % 25 == 0:
                print(f"  … {i}/{len(jobs)}")
    else:
        print(f"Balsas: {voice} · tekstų: {len(texts)} · generuoti: {len(jobs)}")
        sem = asyncio.Semaphore(workers)
        done = 0
        failed = 0

        async def one(text: str, rate: str, dest: pathlib.Path):
            nonlocal done, failed
            async with sem:
                ok = await synth(voice, text, rate, dest)
                if ok:
                    done += 1
                    if done % 25 == 0:
                        print(f"  … {done}/{len(jobs)}")
                else:
                    failed += 1

        await asyncio.gather(*(one(t, r, d) for t, r, d in jobs))

    # Dvibalsiai įrašai. Suliejama PO to, kai replikos jau sugeneruotos, ir
    # PRIEŠ turinio maišo pervadinimą — tada ir mišinys gauna savo maišą tuo
    # pačiu ciklu, ir vaikas negali gauti pasenusio dvibal sio failo iš CDN.
    mixed_done = mixed_failed = 0
    for item in mix_declarations():
        entry = manifest.setdefault(item["key"], {})
        for variant in rates:
            part_paths = []
            for part in item["parts"]:
                rel = (manifest.get(part) or {}).get(variant)
                if not rel:
                    part_paths = []
                    break
                part_paths.append(AUDIO / rel)
            dest_rel = entry.get(variant)
            dest = AUDIO / dest_rel if dest_rel else AUDIO / variant / f"{sha(item['key'])}.mp3"
            entry[variant] = str(dest.relative_to(AUDIO))
            fresh = dest.exists() and dest.stat().st_size > 800
            # Pasenęs mišinys — kai pasikeitė bent viena dalis, raktas lieka
            # tas pats, tad `--only-missing` jo nepastebėtų ir vaikas girdėtų
            # SENĄ repliką (tas pats defektas kaip LL-106 garso vardui). Todėl
            # mišinys perliejamas, kai bent viena dalis naujesnė už jį.
            if fresh and part_paths and all(p.exists() for p in part_paths):
                fresh = dest.stat().st_mtime >= max(p.stat().st_mtime for p in part_paths)
            if only_missing and fresh:
                continue
            if not part_paths:
                print(f"  FAIL mišinys {item['key']!r}: trūksta replikos įrašo ({variant})")
                mixed_failed += 1
                continue
            if mix_parts(part_paths, dest):
                mixed_done += 1
            else:
                mixed_failed += 1
    if mixed_done or mixed_failed:
        print(f"Dvibalsiai įrašai: sugeneruota {mixed_done}, nepavyko {mixed_failed}")

    # Failo vardas turi TURINIO maišą: `n/<teksto-hash>-<turinio-hash>.mp3`.
    # Taip pasikeitus balsui ar tempui atsiranda naujas URL, ir nei naršyklė,
    # nei GitHub Pages CDN negali atiduoti seno įrašo. (Užklausos `?v=`
    # neveikia: medijos elementas su ja lieka `readyState 0`.)
    renamed = 0
    for text, entry in manifest.items():
        for variant in ("n", "s"):
            rel = entry.get(variant)
            if not rel:
                continue
            path = AUDIO / rel
            if not path.exists():
                continue
            digest = hashlib.sha256(path.read_bytes()).hexdigest()[:8]
            target = path.with_name(f"{sha(text)}-{digest}.mp3")
            if path != target:
                path.replace(target)
                renamed += 1
            entry[variant] = f"{variant}/{target.name}"
    if renamed:
        print(f"Pervadinta pagal turinį: {renamed}")

    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=1, sort_keys=True), encoding="utf-8")

    if prune:
        keep = {str(AUDIO / p) for e in manifest.values() for p in e.values()}
        removed = 0
        for f in AUDIO.glob("*/*.mp3"):
            if str(f) not in keep:
                f.unlink()
                removed += 1
        print(f"Pašalinta našlaičių: {removed}")

    total = sum(f.stat().st_size for f in AUDIO.glob("*/*.mp3"))
    print(f"Baigta: sugeneruota {done}, nepavyko {failed}. Bendra apimtis: {total / 1024 / 1024:.1f} MB")
    return 1 if failed else 0


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--engine", choices=["piper", "edge"], default="piper",
                    help="piper = lokalus lt_LT balsas su kirčio žodynu (numatytas), edge = Azure/Edge debesų balsas")
    ap.add_argument("--voice", choices=sorted(VOICES), default="ona")
    ap.add_argument("--all", action="store_true", help="pergeneruoti ir esamus")
    ap.add_argument("--prune", action="store_true")
    ap.add_argument("--workers", type=int, default=4)
    args = ap.parse_args()
    try:
        return asyncio.run(run(args.voice, not args.all, args.prune, args.workers, args.engine))
    except KeyboardInterrupt:
        return 130


if __name__ == "__main__":
    sys.exit(main())
